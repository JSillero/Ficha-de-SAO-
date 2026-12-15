// scripts/artes.js
// Artes: carga y normalización de los datos, requisitos, memoria de artes, equipar y usar.
// No toca el DOM. Los datos siguen data/artes.schema.json (el catálogo está en data/artes.json):
// así otro sistema (un backend, por ejemplo) puede leer las artes sin ejecutar este código.
//
// Ciclos de módulos: PJ.js importa este módulo y este importa zonas.js, objetos.js, ataque.js...
// Es seguro porque nada de lo importado se usa al cargarse, solo dentro de funciones.

import { ARMAS, TIPOS_DOS_MANOS, TIPOS_ESCUDO, TIPOS_ARMA_CAC, ELEMENTOS, cargarValoresElementales, tipoArmaduraDe } from "./equipamiento.js";
import { MANOS, partesDeMano } from "./turno.js";
import { esZonaSegura, MOTIVOS_ZONA } from "./zonas.js";
import { gastarEstricto } from "./objetos.js";
import { pisoPorRequisitos } from "./pisos.js";
import { calcularDannoAtaque, dannoElementalArma } from "./ataque.js";
import { cargarEstadosAlAcertar, anadirEstadosAlGolpe } from "./estadosAlAcertar.js";
import { partesExtra, partesDeEquipoNpc, PARTE_DE_MANO, esPesadilla } from "./npc.js";
import { cargarApoyo } from "./apoyo.js";

/* Ranura del arma con la que se usa un arte: una mano, o en un NPC "parte:<id>" (sus partes que no son brazos) */
const itemDeRanura = (pj, ranura) => (ranura?.startsWith("parte:")
    ? partesExtra(pj).find(parte => parte.id === ranura.slice(6))?.equipo ?? null
    : pj[ranura]);
// Las armas de fuego no sirven para las artes de arma; los instrumentos sí (sin sumar daño de arma)
const esArmaDeAtaque = (item) => Boolean(ARMAS[item?.tipo]) && !ARMAS[item.tipo].escudo && !ARMAS[item.tipo].fuego;
const esInstrumentoItem = (item) => Boolean(ARMAS[item?.tipo]?.instrumento);

export const VERSION_FORMATO_ARTES = 1;
export const URL_CATALOGO_ARTES = "./data/artes.json";

/* Grupos del catálogo, en el orden en que se muestran. "propia" = creada por el jugador. */
export const GRUPOS_ARTE = {
    cuchillo: "Cuchillo", lanza: "Lanza", estoque: "Estoque", espadon: "Espadón", espada: "Espada",
    hacha: "Hacha", martillo: "Martillo de guerra", escudo: "Escudo", instrumento: "Instrumento",
    armadura_pesada: "Armadura pesada", armadura_media: "Armadura media", armadura_ligera: "Armadura ligera",
    armadura_ropa: "Ropa", armadura_real: "Armadura real", profesion: "Profesión",
    atletismo: "Atletismo", percepcion: "Percepción", sigilo: "Sigilo", carisma: "Carisma", cultura: "Cultura",
    gritos: "Gritos (rocas dragón)", underworld: "Underworld (guardianes)", ocultas: "Artes ocultas",
    sin_catalogar: "Sin catalogar", propia: "Propias"
};

/* Categorías del catálogo de la sala ____________________________________________
   Un arte compartida lleva una categoría: una clave de GRUPOS_ARTE o un texto libre (categoría nueva, que existe
   mientras alguna arte la use). Si no la tiene, la de por defecto (categoriaPorDefecto). */

export const CATEGORIA_SIN_CATALOGAR = "sin_catalogar";
export const MAX_CARACTERES_CATEGORIA = 40;

/* Grupo de cada tipo de arma (los que no tienen, como el garrote, no cuentan) */
const GRUPO_DE_ARMA = { martillo_guerra: "martillo", gran_escudo: "escudo", instrumento_grande: "instrumento" };
const grupoDeArma = (tipo) => {
    const grupo = GRUPO_DE_ARMA[tipo] ?? tipo;
    return GRUPOS_ARTE[grupo] && !["propia", CATEGORIA_SIN_CATALOGAR].includes(grupo) ? grupo : null;
};
/* Grupo de cada habilidad (Combate y Sacro no tienen) */
const GRUPO_DE_HABILIDAD = {
    atletismo: "atletismo", percepcion: "percepcion", subterfugio: "sigilo", comunicacion: "carisma",
    cultura: "cultura", profesion: "profesion"
};

/**
 * Categoría por defecto de un arte: el arma con la que se usa (si el uso es un arma), si no el requisito de arma,
 * de escudo, de armadura (por tipo) o la habilidad requerida de mayor valor; si nada, Sin catalogar.
 */
export function categoriaPorDefecto(arte) {
    const primera = (tipos) => (tipos ?? []).map(grupoDeArma).find(Boolean) ?? null;
    if (arte?.tipo === "activa" && arte.uso?.tipo === "arma") {
        const grupo = primera(arte.uso.armas);
        if (grupo) return grupo;
    }
    const requisitos = Array.isArray(arte?.requisitos) ? arte.requisitos : [];
    const deTipo = (tipo) => requisitos.filter(req => req.tipo === tipo);
    for (const req of deTipo("arma")) {
        const grupo = primera(req.tipos);
        if (grupo) return grupo;
    }
    if (deTipo("escudo").length) return "escudo";
    const armadura = deTipo("armadura").flatMap(req => req.tipos ?? []).find(t => GRUPOS_ARTE[`armadura_${t}`]);
    if (armadura) return `armadura_${armadura}`;
    const habilidad = deTipo("habilidad").filter(req => GRUPO_DE_HABILIDAD[req.clave])
        .sort((x, y) => (Number(y.valor) || 0) - (Number(x.valor) || 0))[0];
    if (habilidad) return GRUPO_DE_HABILIDAD[habilidad.clave];
    return CATEGORIA_SIN_CATALOGAR;
}

const sinTildes = (valor) => String(valor ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/** Categoría escrita por alguien: la clave de un grupo si coincide con su clave o su nombre; si no, el texto (nueva); vacía → null */
export function normalizarCategoria(valor) {
    const limpio = String(valor ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_CARACTERES_CATEGORIA);
    if (!limpio) return null;
    const buscado = sinTildes(limpio);
    const fija = Object.entries(GRUPOS_ARTE)
        .find(([clave, etiqueta]) => clave !== "propia" && (clave === buscado || sinTildes(etiqueta) === buscado));
    return fija ? fija[0] : limpio;
}

/** Nombre que se muestra de una categoría */
export const etiquetaCategoria = (categoria) => GRUPOS_ARTE[categoria] ?? String(categoria ?? "");

/* Partes del cuerpo que puede gastar un arte activa ("ninguna" = no gasta acción) */
export const PARTES_USO_ARTE = {
    izquierda: "Brazo izquierdo", derecha: "Brazo derecho", cabeza: "Cabeza", pies: "Piernas", ninguna: "Ninguna"
};

export const TIPOS_REQUISITO = ["nivel", "caracteristica", "habilidad", "armadura", "arma", "escudo", "profesion"];

export const ETIQUETAS_CARACTERISTICA = {
    fortaleza: "Fortaleza", reflejos: "Reflejos", voluntad: "Voluntad", inteligencia: "Inteligencia", aguante: "Aguante"
};
export const ETIQUETAS_HABILIDAD = {
    atletismo: "Atletismo", combate: "Combate", percepcion: "Percepción", subterfugio: "Sigilo",
    comunicacion: "Carisma", cultura: "Cultura", profesion: "Profesión", sacro: "Sacro"
};
export const ETIQUETAS_ARMADURA = { pesada: "Pesada", media: "Media", ligera: "Ligera", ropa: "Ropa", real: "Real" };
/* Oficios (tipoProfesion del PJ) para el requisito de profesión; los mismos que PROFESIONES de resumenFicha.js */
export const ETIQUETAS_PROFESION = { herrero: "Herrero", armero: "Armero", cocinero: "Cocinero", alquimista: "Alquimista" };

/* Carga y normalización ______________________________________________________ */

const entero = (valor, minimo = 0, porDefecto = 0) => {
    const numero = Math.floor(Number(valor));
    return Number.isFinite(numero) ? Math.max(minimo, numero) : porDefecto;
};
const texto = (valor) => String(valor ?? "");
const listaDe = (valor, validos) => (Array.isArray(valor) ? valor : []).map(String).filter(v => validos.includes(v));

let contadorIds = 0;
/** Id nuevo para una copia de un arte en la ficha (o para un arte propia) */
export function nuevoIdArte(base = "arte") {
    const raiz = texto(base).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "arte";
    return `${raiz}-${Date.now().toString(36)}${(contadorIds++).toString(36)}`;
}

/** Requisito normalizado, o null si no es válido */
export function cargarRequisito(datos) {
    if (!datos || typeof datos !== "object") return null;
    const alternativo = Boolean(datos.alternativo);
    switch (datos.tipo) {
        case "nivel":
            return { tipo: "nivel", valor: entero(datos.valor, 1, 1), alternativo };
        case "caracteristica":
            if (!ETIQUETAS_CARACTERISTICA[datos.clave]) return null;
            // El Aguante puede tener ,5 (Voluntad / 2)
            return { tipo: "caracteristica", clave: datos.clave, valor: Math.max(0, Number(datos.valor) || 0), alternativo };
        case "habilidad":
            if (!ETIQUETAS_HABILIDAD[datos.clave]) return null;
            return { tipo: "habilidad", clave: datos.clave, valor: entero(datos.valor), alternativo };
        case "armadura": {
            const tipos = listaDe(datos.tipos, Object.keys(ETIQUETAS_ARMADURA));
            return tipos.length ? { tipo: "armadura", tipos, alternativo } : null;
        }
        case "arma": {
            const tipos = listaDe(datos.tipos, Object.keys(ARMAS).filter(tipo => !ARMAS[tipo].fuego));
            return tipos.length ? { tipo: "arma", tipos, ambasManos: Boolean(datos.ambasManos), alternativo } : null;
        }
        case "escudo": {
            const tipos = listaDe(datos.tipos, ["escudo", "gran_escudo"]);
            return tipos.length ? { tipo: "escudo", tipos, alternativo } : null;
        }
        case "profesion": {
            // Oficio del personaje (tipoProfesion): uno de los de la lista
            const tipos = listaDe(datos.tipos, Object.keys(ETIQUETAS_PROFESION));
            return tipos.length ? { tipo: "profesion", tipos, alternativo } : null;
        }
        default:
            return null;
    }
}

/** Uso de un arte activa; por defecto no gasta acción */
export function cargarUso(datos) {
    if (datos?.tipo === "arma") {
        const armas = listaDe(datos.armas, Object.keys(ARMAS).filter(tipo => !ARMAS[tipo].fuego));
        if (armas.length) return { tipo: "arma", armas, ambasManos: Boolean(datos.ambasManos) };
    }
    const parte = PARTES_USO_ARTE[datos?.parte] ? datos.parte : "ninguna";
    return { tipo: "parte", parte };
}

/* Escudo (escudo.js): propiedades de las artes del catálogo que las tienen. Las copias de las fichas anteriores a estos
   campos las reciben al cargar por su idCatalogo; si el jugador las quita, se guarda el valor apagado */
const ESCUDO_CATALOGO = {
    "bloqueo-de-arte": { bloqueaArte: true },
    "rebota-rebota": { devuelveDanno: true },
    "escudo-pegajoso": { alBloquear: { probabilidad: 33 } },
    "golpe-horizontal": { imbloqueable: true },
    "golpe-horizontal-pesado": { imbloqueable: true }
};

/* Campos de escudo de un arte, solo los que usa:
   - bloqueaArte (activa): para un arte cuerpo a cuerpo al pulsar su daño.
   - devuelveDanno (activa): hasta el siguiente turno, lo que bloquea el escudo vuelve al atacante.
   - imbloqueable (activa): sus golpes no se pueden parar con un arte.
   - alBloquear: { probabilidad } (pasiva): salta al bloquear con el escudo. */
function cargarCamposEscudo(datos, tipo) {
    const previos = ESCUDO_CATALOGO[datos.idCatalogo] ?? {};
    const valor = (campo) => (datos[campo] === undefined ? previos[campo] : datos[campo]);
    const campos = {};
    if (tipo === "pasiva") {
        const datosBloqueo = valor("alBloquear");
        if (datosBloqueo && typeof datosBloqueo === "object") {
            campos.alBloquear = { probabilidad: Math.max(1, Math.min(100, Math.round(Number(datosBloqueo.probabilidad) || 100))) };
        } else if (previos.alBloquear) campos.alBloquear = null;
        return campos;
    }
    for (const campo of ["bloqueaArte", "devuelveDanno", "imbloqueable"]) {
        if (valor(campo) === true) campos[campo] = true;
        else if (previos[campo]) campos[campo] = false;
    }
    return campos;
}

/** ¿Se usa con un escudo? (activas: su arma; pasivas: un requisito de escudo) */
export function esArteDeEscudo(arte) {
    if (arte?.tipo === "pasiva") return (arte.requisitos ?? []).some(req => req.tipo === "escudo");
    return arte?.uso?.tipo === "arma" && arte.uso.armas.some(tipo => TIPOS_ESCUDO.includes(tipo));
}

/**
 * Arte normalizada (catálogo o ficha). Solo guarda los campos de su tipo:
 * las pasivas, modificadores; las activas, coste, uso y daño.
 */
export function cargarArte(datos = {}) {
    const tipo = datos.tipo === "pasiva" ? "pasiva" : "activa";
    const arte = {
        id: /^[a-z0-9-]+$/.test(texto(datos.id)) ? datos.id : nuevoIdArte(datos.nombre),
        idCatalogo: datos.idCatalogo ? texto(datos.idCatalogo) : null,
        equipada: Boolean(datos.equipada),
        nombre: texto(datos.nombre).trim() || "Arte sin nombre",
        tipo,
        grupo: GRUPOS_ARTE[datos.grupo] ? datos.grupo : "propia",
        etiquetas: (Array.isArray(datos.etiquetas) ? datos.etiquetas : []).map(texto).filter(Boolean),
        descripcion: texto(datos.descripcion),
        ranuras: entero(datos.ranuras, 1, 1),
        requisitos: (Array.isArray(datos.requisitos) ? datos.requisitos : []).map(cargarRequisito).filter(Boolean),
        notaRequisitos: texto(datos.notaRequisitos)
    };
    // Habilidad onírica (Underworld): siempre equipada, sin requisitos ni memoria
    if (datos.onirica) Object.assign(arte, { onirica: true, equipada: true, requisitos: [], notaRequisitos: "", ranuras: 1 });
    if (tipo === "pasiva") {
        arte.modificadores = (Array.isArray(datos.modificadores) ? datos.modificadores : [])
            .filter(mod => mod && mod.modificado)
            // Compartir EXP o artes: solo en las oníricas; llevan a quién (con) en vez de un número
            .filter(mod => !esModificadorCompartir(mod.modificado) || arte.onirica)
            .map(mod => esModificadorCompartir(mod.modificado)
                ? { modificado: mod.modificado, numero: 1, con: cargarDestinoCompartir(mod.con) }
                : { modificado: texto(mod.modificado), numero: Math.trunc(Number(mod.numero) || 0) });
    } else {
        Object.assign(arte, {
            costePA: entero(datos.costePA, 0, 1),
            combo: Boolean(datos.combo),
            uso: cargarUso(datos.uso),
            danno: entero(datos.danno),
            dannoElemental: cargarValoresElementales(datos.dannoElemental),
            golpes: entero(datos.golpes, 1, 1), // ataques separados que hace al usarla
            // Estados que provoca cada golpe al acertar, con su probabilidad (estadosAlAcertar.js)
            estadosAlAcertar: cargarEstadosAlAcertar(datos.estadosAlAcertar),

            haceDanno: datos.haceDanno !== false,
            // El daño físico de sus golpes no lo reduce la armadura de quien lo recibe (recibirGolpe)
            atraviesaArmadura: datos.haceDanno !== false && Boolean(datos.atraviesaArmadura),
            // Dado de N caras que se tira al usarla: cada cara cambia lo que hace (arteConCara)
            dado: cargarDadoArte(datos.dado)
        });
    }
    Object.assign(arte, cargarCamposEscudo(datos, tipo));
    // Apoyo (apoyo.js): mejoras o penalizaciones que se aplica quien pulsa el pop-up del arte (activas al usarlas,
    // pasivas al mostrarlas). Solo se guarda si tiene, así las artes antiguas no cambian
    const apoyo = cargarApoyo(datos.apoyo);
    if (apoyo) arte.apoyo = apoyo;
    // Piso fijado a mano (catálogo y biblioteca del máster). Sin él, pisoDeArte lo calcula por requisitos
    const piso = Math.trunc(Number(datos.piso));
    if (piso >= 1 && piso <= 100) arte.piso = piso;
    return arte;
}

/** Piso del arte: el fijado o, si no, el de sus requisitos de habilidad y nivel (pisoPorRequisitos) */
export function pisoDeArte(arte) {
    return arte?.piso >= 1 ? arte.piso : pisoPorRequisitos(arte?.requisitos);
}

/* Artes con dado ______________________________________________________________
   arte.dado = { caras, efectos: [cara × caras] } | null. Al usarla se tira 1dN (tirarDadoArte) y la cara que sale se
   suma al arte (arteConCara): daño extra, golpes, bono CaC multiplicado, atravesar armadura, daño elemental y estados.
   Una cara puede hacer volver a tirar (retirar) y dar PA. */

export const MIN_CARAS_DADO_ARTE = 2;
export const MAX_CARAS_DADO_ARTE = 20;
export const MAX_RETIRADAS_DADO_ARTE = 10; // veces seguidas que se vuelve a tirar como mucho
export const MAX_MULT_BONO_CAC = 5;

/** Una cara del dado de un arte, normalizada */
export function cargarCaraDado(datos = {}) {
    const haceDanno = datos?.haceDanno !== false;
    return {
        nombre: texto(datos?.nombre).trim().slice(0, 60),
        descripcion: texto(datos?.descripcion),
        haceDanno,
        danno: entero(datos?.danno), // daño extra (se suma al del arte)
        golpes: entero(datos?.golpes), // 0 = los del arte
        multBonoCaC: Math.min(MAX_MULT_BONO_CAC, entero(datos?.multBonoCaC, 1, 1)), // el bono CaC cuenta N veces
        atraviesaArmadura: haceDanno && Boolean(datos?.atraviesaArmadura),
        dannoElemental: cargarValoresElementales(datos?.dannoElemental),
        estadosAlAcertar: cargarEstadosAlAcertar(datos?.estadosAlAcertar),
        retirar: Boolean(datos?.retirar), // vuelve a tirar el dado
        pa: entero(datos?.pa) // PA que se ganan al salir
    };
}

/** Dado de un arte: null si no tiene (o tiene menos de 2 caras). El número de caras es el de efectos. */
export function cargarDadoArte(datos) {
    if (!datos || !Array.isArray(datos.efectos) || datos.efectos.length < MIN_CARAS_DADO_ARTE) return null;
    const efectos = datos.efectos.slice(0, MAX_CARAS_DADO_ARTE).map(cargarCaraDado);
    return { caras: efectos.length, efectos };
}

/** Cara vacía para el formulario (hace lo mismo que el arte) */
export const caraDadoVacia = () => cargarCaraDado({});

const sumarValoresElementales = (a, b) =>
    Object.fromEntries(ELEMENTOS.map(elemento => [elemento, (Number(a?.[elemento]) || 0) + (Number(b?.[elemento]) || 0)]));

/** El arte tal como queda con una cara del dado (sin el dado) */
export function arteConCara(arte, cara) {
    return {
        ...arte,
        dado: null,
        haceDanno: arte.haceDanno && cara.haceDanno,
        danno: (Number(arte.danno) || 0) + cara.danno,
        golpes: cara.golpes || arte.golpes,
        multBonoCaC: cara.multBonoCaC,
        atraviesaArmadura: arte.haceDanno && cara.haceDanno && (arte.atraviesaArmadura || cara.atraviesaArmadura),
        dannoElemental: sumarValoresElementales(arte.dannoElemental, cara.dannoElemental),
        estadosAlAcertar: [...(arte.estadosAlAcertar ?? []), ...cara.estadosAlAcertar]
    };
}

/**
 * Tira el dado de un arte: 1dN y, mientras la cara diga que se vuelve a tirar, otra vez (como mucho
 * MAX_RETIRADAS_DADO_ARTE). Los PA de todas las caras que salen se suman.
 * @returns {{ tiradas: number[], cara: object|null, indice: number, paGanados: number }} cara: la última, o null
 *   si se agotan las retiradas y la última también decía volver a tirar
 */
export function tirarDadoArte(arte, azar = Math.random) {
    const efectos = arte?.dado?.efectos ?? [];
    const tiradas = [];
    let paGanados = 0;
    let indice = -1;
    for (let i = 0; i <= MAX_RETIRADAS_DADO_ARTE; i++) {
        indice = Math.floor(azar() * efectos.length);
        tiradas.push(indice + 1);
        paGanados += efectos[indice].pa;
        if (!efectos[indice].retirar) return { tiradas, cara: efectos[indice], indice, paGanados };
    }
    return { tiradas, cara: null, indice, paGanados };
}

/** Nombre de una cara del dado para los textos ("Cara 3" si no tiene) */
export const nombreCara = (cara, indice) => cara?.nombre || `Cara ${indice + 1}`;

/** Artes de la ficha (lista guardada) */
export function cargarArtes(lista) {
    return Array.isArray(lista) ? lista.map(cargarArte) : [];
}

/* Catálogo ____________________________________________________________________ */

/** Catálogo a partir del JSON de data/artes.json. Las artes conservan su id del catálogo. */
export function cargarCatalogo(json) {
    if (json?.version !== VERSION_FORMATO_ARTES) {
        console.warn(`Catálogo de artes con versión ${json?.version}; se esperaba ${VERSION_FORMATO_ARTES}.`);
    }
    return (Array.isArray(json?.artes) ? json.artes : [])
        .map(arte => cargarArte({ ...arte, idCatalogo: null, equipada: false }));
}

/** Descarga el catálogo (necesita servidor: con file:// fetch falla) */
export async function descargarCatalogo(url = URL_CATALOGO_ARTES) {
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error(`No se pudo cargar ${url} (${respuesta.status})`);
    return cargarCatalogo(await respuesta.json());
}

/** Copia de un arte del catálogo para la ficha: id propio, idCatalogo = id original, sin equipar */
export function copiarDelCatalogo(arteCatalogo) {
    const copia = JSON.parse(JSON.stringify(arteCatalogo));
    return cargarArte({ ...copia, id: nuevoIdArte(arteCatalogo.id), idCatalogo: arteCatalogo.id, equipada: false });
}

/* Desbloqueos de arte _________________________________________________________
   Conseguir un arte (del catálogo o creada) cuesta un desbloqueo. Se consiguen de forma natural
   con el nivel y se pueden sumar o quitar a mano (otras fuentes), como el Cor.
   Disponibles = naturales (por nivel) + extra (a mano) − gastados. Así, si el nivel sube o baja,
   los naturales se recalculan solos. */

export const COSTE_DESBLOQUEO_ARTE = 1;

/** Naturales por nivel: uno en el 16, 31, 46 y 61; desde el 61, uno cada 5 niveles (66, 71...) */
export function desbloqueosNaturales(nivel) {
    const n = Number(nivel) || 0;
    if (n >= 61) return 4 + Math.floor((n - 61) / 5);
    if (n >= 16) return Math.floor((n - 1) / 15);
    return 0;
}

export function desbloqueosDisponibles(pj) {
    return desbloqueosNaturales(pj.nivel) + (Number(pj.desbloqueosArteExtra) || 0) - (Number(pj.desbloqueosArteGastados) || 0);
}

const cantidadDesbloqueos = (cantidad) => Math.floor(Number(cantidad) || 0);

export function anadirDesbloqueos(pj, cantidad) {
    const n = cantidadDesbloqueos(cantidad);
    if (n <= 0) return { ok: false, resumen: ["Indica una cantidad mayor que 0."] };
    pj.desbloqueosArteExtra = (Number(pj.desbloqueosArteExtra) || 0) + n;
    return { ok: true, resumen: [`+${n} desbloqueo${n === 1 ? "" : "s"} de arte`, `Disponibles: ${desbloqueosDisponibles(pj)}`] };
}

/** Quita desbloqueos; si no hay bastantes no quita nada (nunca quedan en negativo) */
export function quitarDesbloqueos(pj, cantidad) {
    const n = cantidadDesbloqueos(cantidad);
    if (n <= 0) return { ok: false, resumen: ["Indica una cantidad mayor que 0."] };
    const disponibles = desbloqueosDisponibles(pj);
    if (n > disponibles) return { ok: false, resumen: [`No tienes suficientes desbloqueos de arte (tienes ${Math.max(0, disponibles)}).`] };
    pj.desbloqueosArteExtra = (Number(pj.desbloqueosArteExtra) || 0) - n;
    return { ok: true, resumen: [`−${n} desbloqueo${n === 1 ? "" : "s"} de arte`, `Disponibles: ${desbloqueosDisponibles(pj)}`] };
}

/** Motivo por el que no se puede conseguir un arte nueva, o null */
export function motivoNoConseguirArte(pj) {
    if (pj.esNpc) return null; // los NPC no gastan desbloqueos
    return desbloqueosDisponibles(pj) < COSTE_DESBLOQUEO_ARTE ? "No te quedan desbloqueos de arte." : null;
}

/** Añade un arte nueva a las sin equipar gastando un desbloqueo */
export function conseguirArte(pj, arte) {
    const motivo = motivoNoConseguirArte(pj);
    if (motivo) return { ok: false, resumen: [motivo] };
    if (!pj.esNpc) pj.desbloqueosArteGastados = (Number(pj.desbloqueosArteGastados) || 0) + COSTE_DESBLOQUEO_ARTE;
    pj.artes.push(arte);
    if (pj.esNpc) return { ok: true, resumen: [`${arte.nombre} está en las artes sin equipar.`] };
    return { ok: true, resumen: [`${arte.nombre} está en las artes sin equipar.`, `Desbloqueos de arte: ${desbloqueosDisponibles(pj)}`] };
}

/* Habilidades oníricas (Underworld) ____________________________________________
   Artes activas o pasivas con onirica: true. No gastan desbloqueos ni memoria, no tienen requisitos
   ni catálogo, están siempre equipadas (no se desequipan) y solo cuentan con la casilla Underworld. */

/* Pueden llevar habilidades oníricas los personajes del Underworld y las pesadillas */
export const puedeTenerOniricas = (pj) => Boolean(pj?.esUnderworld || esPesadilla(pj));

/* PA que cuesta un arte o efecto activo (las pesadillas no tienen PA: no les cuesta nada) */
export const costePAPara = (pj, arte) => (esPesadilla(pj) ? 0 : Number(arte?.costePA) || 0);

export function motivoNoCrearOnirica(pj) {
    return puedeTenerOniricas(pj) ? null : "Solo los personajes del Underworld tienen habilidades oníricas.";
}

/** Añade una habilidad onírica (ya equipada) sin gastar desbloqueos */
export function crearOnirica(pj, datos) {
    const motivo = motivoNoCrearOnirica(pj);
    if (motivo) return { ok: false, resumen: [motivo] };
    const arte = cargarArte({ ...datos, onirica: true });
    pj.artes.push(arte);
    pj.calcularCaracteristicas(); // sus modificadores (pasivas) cuentan desde ya
    return { ok: true, arte, resumen: [`${arte.nombre} añadida a las habilidades oníricas.`] };
}

/* Requisitos ___________________________________________________________________ */
// Las características y habilidades se comparan con su valor base (sin modificadores).
// Así los modificadores de las propias artes no pueden activar ni desactivar otras.

const tiposEnManos = (pj) => MANOS.map(mano => pj[mano]?.tipo).filter(Boolean);
const etiquetaArma = (tipo) => ARMAS[tipo]?.etiqueta ?? tipo;
const unirConO = (lista) => lista.length > 1 ? `${lista.slice(0, -1).join(", ")} o ${lista.at(-1)}` : lista[0] ?? "";

/** Valor base que compara un requisito de característica o habilidad */
function valorBase(pj, req) {
    if (req.tipo === "nivel") return Number(pj.nivel) || 0;
    if (req.clave === "aguante") return (Number(pj.fortaleza) || 0) + (Number(pj.voluntad) || 0) / 2;
    // Habilidades: con las del Underworld habilitadas (getBaseHabilidad); sin modificadores
    if (req.tipo === "habilidad" && typeof pj.getBaseHabilidad === "function") return pj.getBaseHabilidad(req.clave);
    return Number(pj[req.clave]) || 0;
}

/** Texto legible de un requisito, p. ej. "Combate 8", "Espada en las dos manos" */
export function textoRequisito(req) {
    switch (req.tipo) {
        case "nivel": return `Nivel ${req.valor}`;
        case "caracteristica": return `${ETIQUETAS_CARACTERISTICA[req.clave]} ${req.valor}`;
        case "habilidad": return `${ETIQUETAS_HABILIDAD[req.clave]} ${req.valor}`;
        case "armadura": return `Armadura ${unirConO(req.tipos.map(t => ETIQUETAS_ARMADURA[t].toLowerCase()))}`;
        case "arma": return `${unirConO(req.tipos.map(etiquetaArma))}${req.ambasManos ? " en las dos manos" : ""}`;
        case "escudo": return unirConO(req.tipos.map(etiquetaArma));
        case "profesion": return unirConO(req.tipos.map(t => ETIQUETAS_PROFESION[t]));
        default: return req.tipo;
    }
}

/** @returns {boolean} si el personaje cumple ese requisito */
export function cumpleRequisito(pj, req) {
    switch (req.tipo) {
        case "nivel":
        case "caracteristica":
        case "habilidad":
            return valorBase(pj, req) >= req.valor;
        case "armadura":
            return req.tipos.includes(tipoArmaduraDe(pj)); // sin armadura cuenta como ropa
        case "arma":
            return req.ambasManos
                ? MANOS.every(mano => req.tipos.includes(pj[mano]?.tipo))
                : tiposEnManos(pj).some(tipo => req.tipos.includes(tipo));
        case "escudo":
            return tiposEnManos(pj).some(tipo => req.tipos.includes(tipo));
        case "profesion":
            return req.tipos.includes(pj.tipoProfesion);
        default:
            return false;
    }
}

/**
 * Estado de los requisitos de un arte: cumple todos los obligatorios y, si hay alternativos,
 * al menos uno de ellos.
 * @returns {{ cumple: boolean, obligatorios: {req, ok, texto}[], alternativos: {req, ok, texto}[] }}
 */
export function estadoRequisitos(pj, arte) {
    // Los NPC no tienen requisitos (no tienen características ni habilidades)
    if (pj.esNpc) return { cumple: true, obligatorios: [], alternativos: [] };
    const evaluar = (req) => ({ req, ok: cumpleRequisito(pj, req), texto: textoRequisito(req) });
    const obligatorios = arte.requisitos.filter(req => !req.alternativo).map(evaluar);
    const alternativos = arte.requisitos.filter(req => req.alternativo).map(evaluar);
    const cumple = obligatorios.every(r => r.ok) && (alternativos.length === 0 || alternativos.some(r => r.ok));
    return { cumple, obligatorios, alternativos };
}

export function cumpleRequisitos(pj, arte) {
    return estadoRequisitos(pj, arte).cumple;
}

/** Por qué no se cumplen los requisitos, o null */
export function motivoRequisitos(pj, arte) {
    const { cumple, obligatorios, alternativos } = estadoRequisitos(pj, arte);
    if (cumple) return null;
    const faltan = obligatorios.filter(r => !r.ok).map(r => r.texto);
    if (alternativos.length && !alternativos.some(r => r.ok)) faltan.push(`uno de: ${unirConO(alternativos.map(r => r.texto))}`);
    return `Requisitos no cumplidos: ${faltan.join(", ")}`;
}

/** Por qué un arte equipada está inactiva, o null. Las oníricas solo dependen de la casilla Underworld */
export function motivoInactiva(pj, arte) {
    if (arte.onirica) return puedeTenerOniricas(pj) ? null : "Solo los personajes del Underworld pueden usar habilidades oníricas";
    return motivoRequisitos(pj, arte);
}

/** Un arte equipada está activa si cumple sus requisitos; si no, queda inactiva pero sigue equipada */
export function arteActiva(pj, arte) {
    return Boolean(arte?.equipada) && !motivoInactiva(pj, arte);
}

/* Compartir (habilidades oníricas, Underworld) ___________________________________
   Dos modificadores que solo se ponen en una onírica pasiva, cada uno con su compañero (con = { id, nombre }, el
   idPersonaje de B): compartirExp (B recibe la misma EXP que tú de muertes y recompensas, sin sumarse a la del grupo)
   y compartirArtes (tienes las artes equipadas de B, sin gastar memoria, mientras los dos estéis en la sala). */
export const MODIFICADORES_COMPARTIR = { compartirExp: "Compartir experiencia", compartirArtes: "Compartir artes" };
export const esModificadorCompartir = (modificado) => Object.hasOwn(MODIFICADORES_COMPARTIR, modificado ?? "");

/** { id, nombre } de un destino de compartir, o null */
export function cargarDestinoCompartir(datos) {
    const id = texto(datos?.id).trim().slice(0, 60);
    return id ? { id, nombre: texto(datos?.nombre).trim().slice(0, 60) } : null;
}

/** A quién comparte pj la EXP o las artes (modificado: "compartirExp" o "compartirArtes"): { id, nombre } de la primera
    onírica activa con ese modificador y un compañero elegido, o null */
export function destinoCompartir(pj, modificado) {
    if (!pj || pj.esNpc || !puedeTenerOniricas(pj)) return null;
    for (const arte of pj.artes || []) {
        if (!arte.onirica || arte.tipo !== "pasiva" || !arteActiva(pj, arte)) continue;
        const mod = (arte.modificadores || []).find(m => m.modificado === modificado && m.con?.id);
        if (mod && mod.con.id !== pj.idPersonaje) return mod.con;
    }
    return null;
}

/* Artes prestadas (compartir artes): las artes equipadas de B que tiene A mientras los dos están en la sala. No se
   guardan en la ficha (solo existen con B conectado): viven aquí, por personaje, y la interfaz las pone y las quita */
const prestadas = new WeakMap();

/** Pone las artes prestadas de un personaje: { de: { id, nombre }, artes } o null para quitarlas */
export function setArtesPrestadas(pj, datos) {
    if (!pj) return;
    if (!datos?.artes?.length) {
        prestadas.delete(pj);
        return;
    }
    const artes = datos.artes.map(arte => ({ ...cargarArte({ ...arte, onirica: false }), equipada: true, prestada: true, idCatalogo: null }))
        .filter(arte => !arte.onirica);
    prestadas.set(pj, { de: cargarDestinoCompartir(datos.de), artes });
}
/** Lista de artes prestadas (vacía si no tiene) */
export const artesPrestadas = (pj) => prestadas.get(pj)?.artes ?? [];
/** De quién son las artes prestadas ({ id, nombre }) o null */
export const duenoPrestadas = (pj) => prestadas.get(pj)?.de ?? null;

/* Copias limpias de las artes equipadas que se prestan (ni oníricas ni prestadas): para enviarlas a quien las copia */
export function artesParaPrestar(pj) {
    return (pj?.artes || []).filter(arte => arte.equipada && !arte.onirica && !arte.prestada)
        .map(arte => {
            const copia = cargarArte(structuredClone(arte));
            delete copia.equipada;
            return copia;
        });
}

/** Modificadores que aportan las artes pasivas equipadas y activas a un atributo (lo usa PJ.getModificador). Cuentan
    también las prestadas (compartir artes), si cumple sus requisitos */
export function modificadorArtes(pj, atributo) {
    if (esModificadorCompartir(atributo)) return 0;
    return [...(pj.artes || []), ...artesPrestadas(pj)]
        .filter(arte => arte.tipo === "pasiva" && arteActiva(pj, arte))
        .reduce((suma, arte) => suma + arte.modificadores
            .reduce((s, mod) => s + (mod.modificado === atributo ? Number(mod.numero) || 0 : 0), 0), 0);
}

/* Memoria de artes: equipar y desequipar _______________________________________ */

export function artesEquipadas(pj) {
    return (pj.artes || []).filter(arte => arte.equipada);
}

/** Equipadas que ocupan memoria de artes (todas menos las oníricas) */
export function artesEnMemoria(pj) {
    return artesEquipadas(pj).filter(arte => !arte.onirica);
}

export function ranurasUsadas(pj) {
    return artesEnMemoria(pj).reduce((suma, arte) => suma + arte.ranuras, 0);
}

export function ranurasLibres(pj) {
    if (pj.esNpc) return Infinity; // los NPC no tienen límite de memoria
    return (Number(pj.espaciosArte) || 0) - ranurasUsadas(pj);
}

export function motivoNoEquiparArte(pj, arte) {
    if (arte.equipada) return "Ya está equipada.";
    const requisitos = motivoRequisitos(pj, arte);
    if (requisitos) return requisitos + ".";
    const libres = ranurasLibres(pj);
    if (arte.ranuras > libres) {
        return `No queda memoria de artes: ocupa ${arte.ranuras} y ${libres === 1 ? "queda 1 libre" : `quedan ${Math.max(0, libres)} libres`}.`;
    }
    if (!esZonaSegura(pj)) return MOTIVOS_ZONA.artes + ".";
    return null;
}

/**
 * Si las artes equipadas ocupan más memoria de la que hay (p. ej. al bajar Cultura o nivel),
 * desequipa la última equipada hasta que quepan. No depende de la zona: es forzoso.
 * @returns {object[]} las artes desequipadas (vacío si cabían)
 */
export function ajustarMemoriaArtes(pj) {
    const desequipadas = [];
    if (pj.esNpc) return desequipadas;
    // Desequipar una pasiva puede quitar memoria (modificador "espacios"): se recalcula cada vez
    while (ranurasUsadas(pj) > (Number(pj.espaciosArte) || 0)) {
        const ultima = artesEnMemoria(pj).at(-1);
        if (!ultima) break;
        ultima.equipada = false;
        desequipadas.push(ultima);
        pj.calcularCaracteristicas();
    }
    return desequipadas;
}

export function motivoNoDesequiparArte(pj, arte) {
    if (pj.esNpc) return "Los NPC llevan todas sus artes equipadas.";
    if (arte.onirica) return "Las habilidades oníricas no se pueden desequipar.";
    if (!arte.equipada) return "No está equipada.";
    if (!esZonaSegura(pj)) return MOTIVOS_ZONA.artes + ".";
    return null;
}

export function equiparArte(pj, arte) {
    const motivo = motivoNoEquiparArte(pj, arte);
    if (motivo) return { ok: false, resumen: [motivo] };
    arte.equipada = true;
    // Al final de la lista: las equipadas quedan en orden de equipado, o en el que elija el jugador
    // arrastrándolas (la última es la primera que se desequipa si falta memoria, ver ajustarMemoriaArtes)
    const indice = pj.artes.indexOf(arte);
    if (indice !== -1) pj.artes.push(...pj.artes.splice(indice, 1));
    pj.calcularCaracteristicas(); // los modificadores de las pasivas cuentan desde ya
    return { ok: true, resumen: [`${arte.nombre} equipada (memoria ${ranurasUsadas(pj)} / ${pj.espaciosArte})`] };
}

export function desequiparArte(pj, arte) {
    const motivo = motivoNoDesequiparArte(pj, arte);
    if (motivo) return { ok: false, resumen: [motivo] };
    arte.equipada = false;
    pj.calcularCaracteristicas();
    return { ok: true, resumen: [`${arte.nombre} guardada en las artes sin equipar`] };
}

/* Usar un arte activa __________________________________________________________ */

/** Mano con la que se usa un arte de arma (null si no hay arma de esos tipos).
    Un NPC puede usarla con el arma de cualquier parte: primero una de los tipos del arte; si no, cualquiera. */
export function manoDeArte(pj, arte) {
    if (arte.uso?.tipo !== "arma") return null;
    if (pj.esNpc) {
        const ranuras = [...MANOS, ...partesExtra(pj).map(parte => `parte:${parte.id}`)]
            .filter(ranura => {
                const item = itemDeRanura(pj, ranura);
                // Un escudo solo cuenta en las artes que se usan con él
                return esArmaDeAtaque(item) || (TIPOS_ESCUDO.includes(item?.tipo) && arte.uso.armas.includes(item.tipo));
            });
        if (arte.uso.ambasManos) return MANOS.every(mano => ranuras.includes(mano)) ? "manoDerecha" : null;
        return ranuras.find(ranura => arte.uso.armas.includes(itemDeRanura(pj, ranura).tipo)) ?? ranuras[0] ?? null;
    }
    const tiene = (mano) => arte.uso.armas.includes(pj[mano]?.tipo);
    if (arte.uso.ambasManos) return MANOS.every(tiene) ? "manoDerecha" : null;
    return MANOS.find(tiene) ?? null;
}

/** Acciones que gasta: ninguna si es combo o no usa parte; la de su parte; o la del brazo del arma
    (los dos si el arma es a dos manos o el arte usa las dos manos) */
export function partesDeArte(pj, arte) {
    if (arte.combo) return [];
    if (arte.uso.tipo === "parte") return arte.uso.parte === "ninguna" ? [] : [arte.uso.parte];
    const mano = manoDeArte(pj, arte);
    if (!mano) return [];
    if (arte.uso.ambasManos) return ["izquierda", "derecha"];
    if (pj.esNpc) return partesDeEquipoNpc(pj, mano.startsWith("parte:") ? mano.slice(6) : PARTE_DE_MANO[mano]);
    return partesDeMano(mano, TIPOS_DOS_MANOS.includes(pj[mano]?.tipo));
}

export function motivoNoUsarArte(pj, arte) {
    if (arte.tipo === "pasiva") return "Las artes pasivas no se usan: su efecto está siempre activo.";
    if (!arte.equipada) return "Equípala para poder usarla.";
    const inactiva = motivoInactiva(pj, arte);
    if (inactiva) return `Inactiva. ${inactiva}.`;
    if (arte.uso.tipo === "arma" && !manoDeArte(pj, arte)) {
        return `Necesitas ${unirConO(arte.uso.armas.map(etiquetaArma))}${arte.uso.ambasManos ? " en las dos manos" : " equipado"}.`;
    }
    const coste = costePAPara(pj, arte);
    if ((Number(pj.puntosArte) || 0) < coste) return `Faltan PA: cuesta ${coste} y tienes ${pj.puntosArte}.`;
    return null;
}

/** Suma dos listas de daño elemental [{ tipo, cantidad, ... }] por elemento */
function sumarElementales(...listas) {
    const total = cargarValoresElementales();
    listas.flat().forEach(({ tipo, cantidad }) => { total[tipo] += cantidad; });
    return dannoElementalArma({ dannoElemental: total });
}

/**
 * Mano de cada golpe: la del arma; si el arte usa las dos manos, los golpes alternan
 * entre la derecha y la izquierda (Tajo X: un golpe con cada arma).
 */
function manosDeGolpes(pj, arte, mano) {
    if (!mano) return Array(arte.golpes).fill(null);
    if (!arte.uso.ambasManos) return Array(arte.golpes).fill(mano);
    return Array.from({ length: arte.golpes }, (_, i) => (i % 2 === 0 ? "manoDerecha" : "manoIzquierda"));
}

/**
 * Daño de un arte, sin tirar dados: una entrada por golpe, o null si no hace daño.
 * Cada golpe: { etiqueta, total, desglose, notas, elemental }.
 * - Con arma: daño del arma + bonificador CaC (como un ataque sin crítico) + daño del arte,
 *   y el daño elemental del arma más el del arte. La poción aplicada solo cuenta en el primer
 *   golpe de esa arma.
 * - Sin arma: solo el daño (y el daño elemental) del arte.
 * - Sin daño físico (haceDanno false): un solo golpe con el daño elemental y los efectos al acertar del arte (sin
 *   el arma); null si no tiene ninguno de los dos.
 */
export function calcularDannoArte(pj, arte, mano = manoDeArte(pj, arte)) {
    if (arte.tipo !== "activa") return null;
    const elementalArte = dannoElementalArma(arte);
    if (!arte.haceDanno) {
        if (!elementalArte.length && !arte.estadosAlAcertar?.length) return null;
        return [anadirEstadosAlGolpe({ etiqueta: "", total: 0, desglose: [], notas: [], elemental: elementalArte },
            arte.estadosAlAcertar, arte.nombre)];
    }
    const conPocion = new Set();

    const golpes = manosDeGolpes(pj, arte, mano).map((manoGolpe, i) => {
        const prefijo = arte.golpes > 1 ? `Golpe ${i + 1}` : "";
        // Cara del dado con el bonificador CaC varias veces (arteConCara): sin arma cuenta esas veces; con arma, las
        // que pasan de la que ya suma el ataque
        const multBono = Number(arte.multBonoCaC) || 1;
        const bono = pj.esNpc ? 0 : Math.floor(Math.max(0, Number(pj.dFisico) || 0));
        if (!manoGolpe) {
            const bonoSinArma = multBono > 1 ? bono * multBono : 0;
            return anadirEstadosAlGolpe({
                etiqueta: prefijo, total: arte.danno + bonoSinArma, notas: [], elemental: elementalArte,
                desglose: [...(arte.danno > 0 ? [`${arte.danno} (Arte)`] : []), ...(bonoSinArma > 0 ? [`${bonoSinArma} (Bonif. CaC ×${multBono})`] : [])]
            }, arte.estadosAlAcertar, arte.nombre);
        }
        let item = itemDeRanura(pj, manoGolpe);
        // Instrumento: no tiene daño de arma ni suma el bonificador CaC; solo cuenta el daño del arte
        if (esInstrumentoItem(item)) {
            return anadirEstadosAlGolpe({
                etiqueta: prefijo, total: arte.danno, notas: [], elemental: elementalArte,
                desglose: arte.danno > 0 ? [`${arte.danno} (Arte)`] : []
            }, arte.estadosAlAcertar, arte.nombre);
        }
        if (conPocion.has(manoGolpe)) item = { ...item, pocionAplicada: null };
        else if (item?.pocionAplicada) conPocion.add(manoGolpe);
        const ataque = calcularDannoAtaque(pj, item, false);
        const bonoExtra = multBono > 1 ? bono * (multBono - 1) : 0;
        if (bonoExtra > 0) {
            ataque.total += bonoExtra;
            ataque.desglose = [...ataque.desglose, `${bonoExtra} (Bonif. CaC ×${multBono})`];
        }
        const nombreArma = item?.nombre?.trim() || ARMAS[item?.tipo]?.etiqueta || "";
        // Estados del arma (ya tirados en calcularDannoAtaque) y del arte, cada golpe por separado
        return anadirEstadosAlGolpe({
            etiqueta: [prefijo, arte.uso.ambasManos ? nombreArma : ""].filter(Boolean).join(" · "),
            total: ataque.total + arte.danno,
            desglose: arte.danno > 0 ? [...ataque.desglose, `${arte.danno} (Arte)`] : ataque.desglose,
            notas: ataque.notas,
            elemental: sumarElementales(ataque.elemental, elementalArte),
            // Poción del arma (solo en el primer golpe de esa arma): se aplica a quien lo reciba
            efecto: ataque.efecto
        }, arte.estadosAlAcertar, arte.nombre);
    });

    if (golpes.every(golpe => golpe.total <= 0 && golpe.elemental.length === 0 && !golpe.efecto)) return null;
    if (arte.atraviesaArmadura) golpes.forEach(golpe => {
        golpe.atraviesaArmadura = true;
        if (golpe.total > 0) golpe.notas = [...(golpe.notas ?? []), "Atraviesa armadura"];
    });
    return golpes;
}

/* ¿Golpea cuerpo a cuerpo? Con un arma de ese tipo o, sin arma, con los brazos o las piernas (una voz o un gesto no) */
function esCuerpoACuerpo(pj, arte, mano) {
    if (arte.uso.tipo === "arma") return TIPOS_ARMA_CAC.includes(itemDeRanura(pj, mano)?.tipo);
    return ["izquierda", "derecha", "pies"].includes(arte.uso.parte);
}

/* Texto de lo que ha salido en el dado de un arte: "d4: 4 → 2 · Lanza láser: …" */
function textoDado(arte, dado) {
    const tiradas = dado.tiradas.join(" → ");
    if (!dado.cara) return `d${arte.dado.caras}: ${tiradas} · Ha vuelto a tirar ${MAX_RETIRADAS_DADO_ARTE} veces seguidas: no hace nada`;
    const descripcion = dado.cara.descripcion.trim();
    return `d${arte.dado.caras}: ${tiradas} · ${nombreCara(dado.cara, dado.indice)}${descripcion ? `: ${descripcion}` : ""}`;
}

/**
 * Usa un arte activa: gasta las acciones (gastar(partes, descripcion), como los objetos) y los PA.
 * @param {{ sinAccion?: boolean }} opciones sinAccion: no gasta acción (parar un arte con el escudo levantado)
 * @returns {{ ok: boolean, resumen: string[], danno?: object[]|null, arte?: object }} danno: un elemento por golpe
 */
export function usarArte(pj, arte, gastar = gastarEstricto(pj), { sinAccion = false } = {}) {
    const motivo = motivoNoUsarArte(pj, arte);
    if (motivo) return { ok: false, resumen: [motivo] };

    const partes = sinAccion ? [] : partesDeArte(pj, arte);
    if (partes.length && !gastar(partes, `Usar ${arte.nombre}`)) return { ok: false, resumen: ["Sin acciones para usarla."] };

    // Arte con dado: se tira antes de nada y la cara que sale decide lo que hace (arteConCara)
    const dado = arte.dado ? tirarDadoArte(arte) : null;
    const arteUsada = !dado ? arte : dado.cara ? arteConCara(arte, dado.cara) : null;

    const mano = manoDeArte(pj, arte);
    const danno = arteUsada ? calcularDannoArte(pj, arteUsada, mano) : null;
    // Para quien lo recibe (escudo.js): si lo puede parar con un arte
    danno?.forEach(golpe => Object.assign(golpe, {
        arte: true, cuerpoACuerpo: esCuerpoACuerpo(pj, arte, mano), ...(arte.imbloqueable ? { imbloqueable: true } : {})
    }));
    // Rebota rebota: hasta el siguiente turno, el escudo devuelve lo que bloquee
    if (arte.devuelveDanno) pj.devuelveDanno = arte.nombre;
    // Como en un ataque normal, la poción aplicada a cada arma usada se gasta en su primer golpe
    if (danno && arteUsada.haceDanno) new Set(manosDeGolpes(pj, arteUsada, mano)).forEach(m => {
        const item = m ? itemDeRanura(pj, m) : null;
        if (item?.pocionAplicada) item.pocionAplicada = null;
    });

    const coste = costePAPara(pj, arte);
    pj.puntosArte = Math.max(0, (Number(pj.puntosArte) || 0) - coste);
    // Con dado, la descripción es la de la cara que sale (la del arte describe todas)
    const resumen = [dado ? textoDado(arte, dado) : (arte.descripcion.trim() || "(El arte no tiene descripción)")];
    // Se comparte en la sala: de un NPC (o jefe) no se dice cuántos PA le quedan
    if (coste > 0) resumen.push(pj.esNpc ? `−${coste} PA` : `−${coste} PA (quedan ${pj.puntosArte})`);
    if (dado?.paGanados > 0 && costePAPara(pj, { costePA: 1 }) > 0) {
        const antes = pj.puntosArte;
        pj.puntosArte = Math.min(Math.max(antes, Number(pj.puntosArteMax) || 0), antes + dado.paGanados);
        resumen.push(pj.esNpc ? `+${pj.puntosArte - antes} PA` : `+${pj.puntosArte - antes} PA (quedan ${pj.puntosArte})`);
    }
    if (arte.combo) resumen.push("Combo: no gasta acción");
    return { ok: true, resumen, danno, arte, dado };
}
