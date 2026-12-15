/* Biblioteca de campañas del máster, sin DOM (ventana en interfazBiblioteca.js; campañas en campanas.js).
 * Se trabaja sobre un borrador y nada se guarda hasta guardar(): mover, copiar, ocultar en campañas, crear, renombrar,
 * borrar (solo vacías) e importar campañas.
 * Borrador = { meta, entradas: [entrada], contador }. entrada = { id, tipo, nombre, piso, campana, ocultaEn, datos,
 *   nuevo?, deSala?, fija?, autor? }:
 * - tipo "npc" (datos = { json }), "objetos" (datos = { json, piso, oculto }) o "artes" (datos = { arte, categoria }).
 * - fija: arte de data/artes.json (siempre en General, no se mueve; su ocultaEn va en meta.fijas).
 * - autor: arte compartida por un jugador en la sala (campaña de la sala; no se oculta). Moverla la pasa a la
 *   biblioteca (deSala = su id, que conserva) y al guardar se quita de la sala; copiarla deja la de la sala.
 * - nuevo: copia o importada (aún sin id en su almacén). */
import * as campanas from "./campanas.js";
import * as compendio from "./compendio.js";
import * as compendioObjetos from "./compendioObjetos.js";
import { cargarArte, categoriaPorDefecto, normalizarCategoria, pisoDeArte, etiquetaCategoria, ETIQUETAS_ARMADURA } from "./artes.js";
import { TIPOS_OBJETO, TIPOS_MATERIAL } from "./objetos.js";
import { ARMAS, TIPO_ACCESORIO, TIPO_RELIQUIA } from "./equipamiento.js";
import { TIPO_PAQUETE, VERSION_PAQUETE } from "./paqueteMaster.js";

export const TIPOS = {
    npc: { etiqueta: "NPC", icono: "compendio" },
    objetos: { etiqueta: "Objetos", icono: "inventario" },
    artes: { etiqueta: "Artes", icono: "artes" }
};
export const MAX_COLUMNAS = 3; // campañas a la vez, además de General
const MAX_DESHACER = 60;

const GENERAL = campanas.GENERAL;
const copia = (x) => JSON.parse(JSON.stringify(x));
const normalizarNombre = (texto) => String(texto ?? "").trim().toLocaleLowerCase();

/* Entradas de cada almacén ________________________________________________________ */

function pisoNpc(json) {
    try { return Number(JSON.parse(json)?.npc?.piso) || null; } catch { return null; }
}
const entradaNpc = (p) => ({ id: p.id, tipo: "npc", nombre: p.nombre || "Sin nombre", piso: p.piso ?? pisoNpc(p.json),
    campana: campanas.campanaDe(p), ocultaEn: p.ocultaEn ?? [], datos: { json: p.json } });
const entradaObjeto = (o) => ({ id: o.id, tipo: "objetos", nombre: o.nombre, piso: o.piso,
    campana: campanas.campanaDe(o), ocultaEn: o.ocultaEn ?? [], datos: { json: JSON.stringify(o.objeto), piso: o.piso, oculto: o.oculto } });
function entradaArte({ id, arte, categoria, campana, ocultaEn }, extra = {}) {
    const cargada = cargarArte({ ...arte, id: /^[a-z0-9-]+$/.test(id) ? id : undefined });
    const { id: _id, idCatalogo: _o, equipada: _e, ...limpia } = cargada;
    return { id, tipo: "artes", nombre: cargada.nombre, piso: pisoDeArte(cargada), campana: campana ?? GENERAL,
        ocultaEn: ocultaEn ?? [], datos: { arte: limpia, categoria: normalizarCategoria(categoria) ?? categoriaPorDefecto(cargada) }, ...extra };
}

/**
 * Borrador con lo que hay ahora (almacenes de este navegador). fijas = artes de data/artes.json;
 * sala = { campana, artes: [{ id, autor, nombreAutor, categoria, arte }] } (las de los jugadores de la sala actual).
 */
export function crearBorrador({ fijas = [], sala = null } = {}) {
    const meta = compendioObjetos.metaPropio();
    const entradas = [
        ...compendio.listar().map(p => entradaNpc({ ...p, json: compendio.jsonDe(p.id) })).filter(e => e.datos.json),
        ...compendioObjetos.listar("propio").map(entradaObjeto),
        ...compendioObjetos.listarArtes("propio").map(a => entradaArte(a)),
        ...fijas.map(arte => entradaArte({ id: arte.id, arte, categoria: arte.grupo, campana: GENERAL,
            ocultaEn: campanas.ocultaFijaEn(meta, arte.id) }, { fija: true })),
        ...(sala?.campana ? (sala.artes ?? []).filter(a => !compendioObjetos.entradaDe(a.id))
            .map(a => entradaArte({ ...a, campana: sala.campana }, { autor: a.nombreAutor || "un jugador" })) : [])
    ];
    const borrador = { meta, entradas, contador: 0, pila: [] };
    borrador.original = instantanea(borrador);
    return borrador;
}

const instantanea = (b) => JSON.stringify({ meta: b.meta, entradas: b.entradas });
export const hayCambios = (b) => instantanea(b) !== b.original;

/* Deshacer: cada cambio guarda antes el estado */
function antes(b) {
    b.pila.push(instantanea(b));
    if (b.pila.length > MAX_DESHACER) b.pila.shift();
}
export function deshacer(b) {
    const anterior = b.pila.pop();
    if (!anterior) return false;
    Object.assign(b, JSON.parse(anterior));
    return true;
}

/* Consultas _____________________________________________________________________ */

/** Entradas de una columna (campaña o General) y un tipo, por nombre (los números por su valor: «Pan 4» antes que «Pan 39») */
export function columna(b, tipo, campana) {
    return b.entradas.filter(e => e.tipo === tipo && e.campana === campana)
        .sort((x, y) => compararNombres(x.nombre, y.nombre));
}
export const compararNombres = (a, b) => String(a ?? "").localeCompare(String(b ?? ""), "es", { numeric: true, sensitivity: "base" });

/* Tipo y subtipo de una entrada, para filtrar y agrupar: { tipo: { clave, etiqueta }, subtipo: { clave, etiqueta } | null }.
   Objetos: su tipo (Equipamiento, Poción…) y el del equipo (Espada, Pesada…) o el del material.
   NPC: normal, jefe, pesadilla o mascota. Artes: su categoría y activa / pasiva */
const SIN_SUBTIPO = null;
function etiquetaEquipo(equipo) {
    const tipo = equipo?.tipo;
    if (tipo === TIPO_ACCESORIO) return equipo.cinturon ? "Cinturón" : "Accesorio";
    if (tipo === TIPO_RELIQUIA) return "Reliquia";
    return ARMAS[tipo]?.etiqueta ?? ETIQUETAS_ARMADURA[tipo] ?? "Otro";
}
const clasificadas = new WeakMap(); // por e.datos (deshacer crea objetos nuevos, así que no se queda vieja)
export function clasificar(e) {
    if (!clasificadas.has(e.datos)) clasificadas.set(e.datos, clasificarSinCache(e));
    return clasificadas.get(e.datos);
}
function clasificarSinCache(e) {
    if (e.tipo === "objetos") {
        let objeto = null;
        try { objeto = JSON.parse(e.datos.json); } catch { /* sin datos */ }
        const tipo = TIPOS_OBJETO[objeto?.tipo] ? objeto.tipo : "material";
        const subtipo = tipo === "equipo" ? { clave: `equipo-${objeto.equipo?.tipo || "otro"}${objeto.equipo?.cinturon ? "-cinturon" : ""}`, etiqueta: etiquetaEquipo(objeto.equipo) }
            : tipo === "material" ? { clave: `material-${objeto?.subtipo || ""}`, etiqueta: TIPOS_MATERIAL[objeto?.subtipo ?? ""]?.etiqueta ?? "Sin tipo" }
            : SIN_SUBTIPO;
        return { tipo: { clave: tipo, etiqueta: TIPOS_OBJETO[tipo].etiqueta }, subtipo };
    }
    if (e.tipo === "npc") {
        let pj = null;
        try { pj = JSON.parse(e.datos.json); } catch { /* sin datos */ }
        const [clave, etiqueta] = pj?.esMascota ? ["mascota", "Mascotas"] : pj?.esPesadilla ? ["pesadilla", "Pesadillas"]
            : pj?.esJefe ? ["jefe", "Jefes"] : ["normal", "NPC normales"];
        return { tipo: { clave, etiqueta }, subtipo: SIN_SUBTIPO };
    }
    const categoria = e.datos.categoria ?? "";
    const pasiva = e.datos.arte?.tipo === "pasiva";
    return { tipo: { clave: `cat-${categoria}`, etiqueta: etiquetaCategoria(categoria) || "Sin categoría" },
        subtipo: { clave: pasiva ? "pasiva" : "activa", etiqueta: pasiva ? "Pasiva" : "Activa" } };
}

/** ¿Pasa los filtros? filtro = { tipo: clave | "todo", subtipo: clave | "todo", piso: n (0 = todos) } */
export function pasaFiltro(e, filtro) {
    const { tipo, subtipo } = clasificar(e);
    return (!filtro.piso || e.piso === filtro.piso)
        && (filtro.tipo === "todo" || tipo.clave === filtro.tipo)
        && (filtro.tipo === "todo" || filtro.subtipo === "todo" || subtipo?.clave === filtro.subtipo);
}

/** Tipos y subtipos que hay entre estas entradas, con cuántas: [{ clave, etiqueta, n, subtipos: [{ clave, etiqueta, n }] }]
    por nombre */
export function tiposPresentes(entradas) {
    const tipos = new Map();
    for (const e of entradas) {
        const { tipo, subtipo } = clasificar(e);
        if (!tipos.has(tipo.clave)) tipos.set(tipo.clave, { ...tipo, n: 0, subtipos: new Map() });
        const t = tipos.get(tipo.clave);
        t.n++;
        if (subtipo) {
            if (!t.subtipos.has(subtipo.clave)) t.subtipos.set(subtipo.clave, { ...subtipo, n: 0 });
            t.subtipos.get(subtipo.clave).n++;
        }
    }
    return [...tipos.values()].map(t => ({ ...t, subtipos: [...t.subtipos.values()].sort((a, b) => compararNombres(a.etiqueta, b.etiqueta)) }))
        .sort((a, b) => compararNombres(a.etiqueta, b.etiqueta));
}

/** Entradas agrupadas por piso (de menor a mayor, sin piso al final) y dentro por tipo (por nombre), cada grupo por
    subtipo y luego por nombre: [{ piso, n, tipos: [{ clave, etiqueta, entradas }] }] */
export function agrupar(entradas) {
    const pisos = new Map();
    for (const e of entradas) {
        const piso = e.piso ?? null;
        if (!pisos.has(piso)) pisos.set(piso, new Map());
        const { tipo } = clasificar(e);
        const tipos = pisos.get(piso);
        if (!tipos.has(tipo.clave)) tipos.set(tipo.clave, { ...tipo, entradas: [] });
        tipos.get(tipo.clave).entradas.push(e);
    }
    return [...pisos.entries()].sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity)).map(([piso, tipos]) => {
        const lista = [...tipos.values()].sort((a, b) => compararNombres(a.etiqueta, b.etiqueta));
        lista.forEach(t => t.entradas.sort((x, y) => compararNombres(clasificar(x).subtipo?.etiqueta, clasificar(y).subtipo?.etiqueta)
            || compararNombres(x.nombre, y.nombre)));
        return { piso, n: lista.reduce((suma, t) => suma + t.entradas.length, 0), tipos: lista };
    });
}
/** Cuántas entradas tiene una campaña (de cualquier tipo; las artes de los jugadores en la sala no cuentan) */
export const contenido = (b, campana) => b.entradas.filter(e => e.campana === campana && !e.autor).length;
export const listaCampanas = (b) => campanas.listar(b.meta);
export const nombre = (b, campana) => campanas.nombreCampana(campana, b.meta) ?? "Campaña borrada";
const entrada = (b, id) => b.entradas.find(e => e.id === id) ?? null;

/** Por qué no se puede soltar esa entrada en esa columna, o null */
export function motivoSoltar(b, id, destino, copiar) {
    const e = entrada(b, id);
    if (!e) return "Ya no está.";
    if (e.fija) return "Las artes fijas del catálogo están siempre en General.";
    if (e.campana === destino) return copiar ? "Ya está en esta columna: cópiala en otra." : "Ya está aquí.";
    if (destino !== GENERAL && !campanas.listar(b.meta).some(c => c.id === destino)) return "Esa campaña ya no existe.";
    return null;
}

/** Mueve o copia una entrada a otra columna. Devuelve el texto de lo hecho, o lanza el motivo */
export function soltar(b, id, destino, copiar) {
    const motivo = motivoSoltar(b, id, destino, copiar);
    if (motivo) throw new Error(motivo);
    antes(b);
    const e = entrada(b, id);
    const donde = nombre(b, destino);
    if (copiar) {
        const { autor: _a, deSala: _d, fija: _f, ...resto } = copia(e);
        b.entradas.push({ ...resto, id: `nuevo-${++b.contador}`, campana: destino, ocultaEn: [], nuevo: true });
        return `Copiado a ${donde}`;
    }
    const deJugador = e.autor;
    e.campana = destino;
    if (destino !== GENERAL) e.ocultaEn = [];
    if (deJugador) {
        delete e.autor;
        e.nuevo = true;
        e.deSala = e.id;
        return `Movida a ${donde}: el arte de ${deJugador} pasa a tu biblioteca`;
    }
    return `Movido a ${donde}`;
}

/** Oculta o muestra una entrada de General en una campaña */
export function alternarOculta(b, id, campana) {
    const e = entrada(b, id);
    if (!e || e.campana !== GENERAL) return false;
    antes(b);
    e.ocultaEn = e.ocultaEn.includes(campana) ? e.ocultaEn.filter(c => c !== campana) : [...e.ocultaEn, campana];
    if (e.fija) b.meta = campanas.conOcultaFija(b.meta, e.id, e.ocultaEn);
    return true;
}

/* Campañas ______________________________________________________________________ */

/** Crea una campaña ("Campaña N" si no se da nombre). Devuelve { id, nombre } */
export function nuevaCampana(b, nombreNuevo = "") {
    antes(b);
    let base = String(nombreNuevo).trim();
    if (!base) {
        let n = 1;
        while (campanas.campanaPorNombre(`Campaña ${n}`, b.meta)) n++;
        base = `Campaña ${n}`;
    }
    const { meta, campana } = campanas.conCampanaNueva(b.meta, base);
    b.meta = meta;
    return campana;
}

/** Renombra una campaña. Devuelve el motivo si no se puede, o null */
export function renombrar(b, id, nombreNuevo) {
    const motivo = campanas.motivoNombreCampana(nombreNuevo, b.meta, id);
    if (motivo) return motivo;
    if (nombre(b, id) === String(nombreNuevo).trim()) return null;
    antes(b);
    b.meta = campanas.conCampanaRenombrada(b.meta, id, nombreNuevo);
    return null;
}

/** Por qué no se puede borrar una campaña, o null (solo las vacías) */
export function motivoBorrar(b, id) {
    const n = contenido(b, id);
    return n ? `Tiene ${n} entrada${n === 1 ? "" : "s"}: vacíala antes de borrarla.` : null;
}
export function borrarCampana(b, id) {
    if (motivoBorrar(b, id)) return false;
    antes(b);
    b.meta = campanas.conCampanaBorrada(b.meta, id);
    b.entradas.forEach(e => { e.ocultaEn = e.ocultaEn.filter(c => c !== id); });
    b.entradas.filter(e => e.autor && e.campana === id).forEach(e => { e.campana = GENERAL; });
    return true;
}

/* Exportar e importar campañas ___________________________________________________ */

/* Entrada → lo que va en el paquete del máster (paqueteMaster.js) */
function paraPaquete(e) {
    if (e.tipo === "npc") return { id: e.id, json: e.datos.json };
    if (e.tipo === "objetos") return { id: e.id, piso: e.datos.piso, ...(e.datos.oculto ? { oculto: true } : {}), json: e.datos.json };
    return { id: e.id, categoria: e.datos.categoria, arte: e.datos.arte };
}

/** Lo que se exporta de una campaña: { npc, objetos, artes } (conGeneral: más lo de General que se ve en ella,
 *  sin las artes fijas). Nunca las artes de los jugadores */
export function entradasCampana(b, campana, conGeneral = false) {
    const van = b.entradas.filter(e => !e.fija && !e.autor
        && (e.campana === campana || (conGeneral && campana !== GENERAL && e.campana === GENERAL && !e.ocultaEn.includes(campana))));
    return Object.fromEntries(Object.keys(TIPOS).map(tipo => [tipo, van.filter(e => e.tipo === tipo)]));
}

/** Texto del fichero de una campaña: paquete del máster con campana: { nombre } */
export function exportarCampana(b, campana, conGeneral = false) {
    const porTipo = entradasCampana(b, campana, conGeneral);
    return JSON.stringify({
        tipo: TIPO_PAQUETE, version: VERSION_PAQUETE, campana: { nombre: nombre(b, campana) },
        apartados: Object.fromEntries(Object.entries(porTipo).map(([tipo, lista]) => [tipo, lista.map(paraPaquete)]))
    });
}

/** Nombre de la campaña de un paquete (o null) */
export function nombreEnPaquete(texto) {
    try {
        const datos = JSON.parse(texto);
        return typeof datos?.campana?.nombre === "string" ? datos.campana.nombre.trim().slice(0, campanas.MAX_NOMBRE_CAMPANA) || null : null;
    } catch { return null; }
}

/** Campaña existente con ese nombre ({ id, nombre }) o null */
export const campanaConNombre = (b, nombreBuscado) => campanas.campanaPorNombre(nombreBuscado, b.meta);

/** Cuántas de las que trae ya están (mismo nombre y tipo) en esa campaña: se sustituyen al juntar */
export function repetidasAlJuntar(b, apartados, campana) {
    return Object.keys(TIPOS).reduce((n, tipo) => n + (apartados[tipo] ?? [])
        .filter(datos => b.entradas.some(e => e.tipo === tipo && e.campana === campana && !e.autor
            && normalizarNombre(e.nombre) === normalizarNombre(nombreDeDatos(tipo, datos)))).length, 0);
}

function nombreDeDatos(tipo, datos) {
    try {
        if (tipo === "artes") return datos.arte?.nombre ?? "";
        return JSON.parse(datos.json)?.nombre ?? "";
    } catch { return ""; }
}

/**
 * Importa lo leído de un fichero (paqueteMaster.leerFichero: { npc, objetos, artes }) en una campaña: la de ese
 * nombre (juntar: las de igual nombre y tipo se sustituyen) o una nueva (crear: con número si el nombre ya existe).
 * Devuelve la campaña ({ id, nombre })
 */
export function importarCampana(b, apartados, { nombre: nombreCampana, juntar = true }) {
    antes(b);
    let campana = campanas.campanaPorNombre(nombreCampana, b.meta);
    if (!campana || !juntar) {
        const r = campanas.conCampanaNueva(b.meta, nombreCampana);
        b.meta = r.meta;
        campana = r.campana;
    }
    Object.keys(TIPOS).forEach(tipo => (apartados[tipo] ?? []).forEach(datos => {
        const nueva = tipo === "npc" ? entradaNpc({ id: "x", nombre: nombreDeDatos(tipo, datos), json: datos.json })
            : tipo === "objetos" ? entradaObjeto({ id: "x", nombre: nombreDeDatos(tipo, datos), piso: datos.piso ?? null,
                oculto: datos.oculto === true, objeto: JSON.parse(datos.json) })
            : entradaArte({ id: "x", arte: datos.arte, categoria: datos.categoria });
        const ya = b.entradas.find(e => e.tipo === tipo && e.campana === campana.id && !e.autor && !e.fija
            && normalizarNombre(e.nombre) === normalizarNombre(nueva.nombre));
        if (ya) {
            Object.assign(ya, { datos: nueva.datos, piso: nueva.piso, cambiado: true });
        } else {
            b.entradas.push({ ...nueva, id: `nuevo-${++b.contador}`, campana: campana.id, ocultaEn: [], nuevo: true });
        }
    }));
    return campana;
}

/* Guardar ________________________________________________________________________ */

/**
 * Pasa el borrador a los almacenes (local; quien llama sube los cambios). Devuelve { quitarDeSala: [id] } (las artes
 * de jugadores movidas a la biblioteca, que hay que quitar de la sala) y { tocados: { npc, objetos } }.
 */
export function guardar(b) {
    const original = JSON.parse(b.original);
    const antesPorId = new Map(original.entradas.filter(e => !e.fija && !e.autor).map(e => [e.id, e]));
    const ahora = b.entradas.filter(e => !e.fija && !e.autor);
    const idsAhora = new Set(ahora.filter(e => !e.nuevo).map(e => e.id));
    const tocados = { npc: false, objetos: false };
    const quitarDeSala = [];
    // Lo que ya no está (no se borra nada desde la biblioteca, pero por si acaso)
    antesPorId.forEach((e, id) => {
        if (idsAhora.has(id)) return;
        if (e.tipo === "npc") compendio.borrarPlantilla(id); else compendioObjetos.borrarEntrada(id);
        tocados[e.tipo === "npc" ? "npc" : "objetos"] = true;
    });
    ahora.forEach(e => {
        const previa = e.nuevo ? null : antesPorId.get(e.id);
        const ocultaEn = e.campana === GENERAL && e.ocultaEn.length ? e.ocultaEn : undefined;
        const cambioDatos = !previa || JSON.stringify(previa.datos) !== JSON.stringify(e.datos);
        const cambioCampana = !previa || previa.campana !== e.campana || JSON.stringify(previa.ocultaEn) !== JSON.stringify(e.ocultaEn);
        if (!cambioDatos && !cambioCampana) return;
        tocados[e.tipo === "npc" ? "npc" : "objetos"] = true;
        if (e.tipo === "npc") {
            const id = previa ? e.id : compendio.anadirImportada(e.datos.json, e.campana);
            if (previa && cambioDatos) compendio.sustituirImportada(id, e.datos.json, e.campana);
            if (id) compendio.cambiarCampana(id, e.campana, ocultaEn);
        } else if (e.tipo === "objetos") {
            const objeto = JSON.parse(e.datos.json);
            const id = previa ? e.id : compendioObjetos.anadirObjeto(objeto, e.datos.piso, e.datos.oculto === true, e.campana);
            if (previa && cambioDatos) compendioObjetos.guardarObjeto(id, objeto, e.datos.piso, e.datos.oculto === true);
            if (id) compendioObjetos.cambiarCampana(id, e.campana, ocultaEn);
        } else {
            const id = previa ? e.id : compendioObjetos.anadirArte(e.datos.arte, { categoria: e.datos.categoria, campana: e.campana, id: e.deSala ?? null });
            if (previa && cambioDatos) compendioObjetos.guardarArte(id, e.datos.arte, { categoria: e.datos.categoria });
            if (id) compendioObjetos.cambiarCampana(id, e.campana, ocultaEn);
            if (id && e.deSala) quitarDeSala.push(e.deSala);
        }
    });
    if (JSON.stringify(original.meta) !== JSON.stringify(b.meta)) {
        compendioObjetos.setMetaPropio(b.meta);
        tocados.objetos = true;
    }
    return { quitarDeSala, tocados };
}
