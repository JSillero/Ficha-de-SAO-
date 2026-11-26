/* Importar y exportar del máster, sin DOM (ventanas en interfazPaqueteMaster.js).
 *
 * Un solo fichero con lo que se elija: { tipo: "paqueteMasterSAO", version, apartados: { npc, objetos, recetas, artes,
 * personajes } }, cada apartado una lista de entradas sueltas:
 * - npc: plantillas del compendio de NPC ({ id, json }, compendio.js)
 * - objetos: objetos comunes ({ id, piso, oculto?, json }, compendioObjetos.js; oculto = solo lo ve el máster)
 * - recetas: historial de creaciones (historialCreaciones.js)
 * - artes: catálogo de artes de la sala ({ id, categoria, arte })
 * - personajes: personajes del máster que no son NPC ni mascotas ({ json }, personajesMaster.js); solo aquí
 * Al importar se leen también los ficheros antiguos de cada compendio y del historial. Cada entrada pasa a una fila
 * de la vista previa ({ apartado, datos, nombre, detalle, existe, decision }) y se aplica con su decisión:
 * "sustituir" (la que ya existe), "nuevo" o "descartar". */
import PJ, { nuevoIdPersonaje } from "./PJ.js";
import * as compendio from "./compendio.js";
import * as compendioObjetos from "./compendioObjetos.js";
import * as historial from "./historialCreaciones.js";
import * as master from "./personajesMaster.js";
import { cargarArte, categoriaPorDefecto, normalizarCategoria, etiquetaCategoria } from "./artes.js";
import { TIPOS_CREACION } from "./creacion.js";
import { ARMAS } from "./equipamiento.js";

export const TIPO_PAQUETE = "paqueteMasterSAO";
export const VERSION_PAQUETE = 1;

/* Apartados en el orden en que se muestran */
export const APARTADOS = {
    npc: { etiqueta: "NPC del compendio", icono: "compendio" },
    objetos: { etiqueta: "Objetos comunes", icono: "inventario" },
    recetas: { etiqueta: "Historial de creaciones", icono: "material" },
    artes: { etiqueta: "Catálogo de artes de la sala", icono: "artes" },
    personajes: { etiqueta: "Personajes", icono: "personaje" }
};

const normalizar = (texto) => String(texto ?? "").trim().toLocaleLowerCase();

/* Exportar ____________________________________________________________________________ */

/* Personajes del máster que van al fichero: los que no son NPC (ni jefes ni pesadillas) ni mascotas */
function personajesExportables() {
    return master.todos().map(({ id }) => {
        const json = master.datosPersonaje(id)?.json;
        if (!json) return null;
        try {
            const datos = JSON.parse(json);
            return datos.esNpc || datos.esMascota ? null : { json };
        } catch {
            return null;
        }
    }).filter(Boolean);
}

/* Artes de la sala para el fichero (artesSala de interfaz.js: [{ id, arte, categoria }]) */
const artesExportables = (artesSala) => (artesSala ?? []).map(({ id, arte, categoria }) =>
    ({ id, categoria: normalizarCategoria(categoria), arte: { ...arte } }));

/** Cuántas entradas tiene cada apartado (para la ventana de exportar) */
export function contarApartados({ artesSala = [] } = {}) {
    return {
        npc: compendio.entradasExportar().length,
        objetos: compendioObjetos.entradasExportar().length,
        recetas: historial.entradasExportar().length,
        artes: (artesSala ?? []).length,
        personajes: personajesExportables().length
    };
}

/** Texto del fichero con los apartados elegidos (lista de claves de APARTADOS) */
export function crearPaquete(elegidos, { artesSala = [] } = {}) {
    const fuentes = {
        npc: () => compendio.entradasExportar(),
        objetos: () => compendioObjetos.entradasExportar(),
        recetas: () => historial.entradasExportar(),
        artes: () => artesExportables(artesSala),
        personajes: personajesExportables
    };
    const apartados = Object.fromEntries(elegidos.filter(clave => fuentes[clave]).map(clave => [clave, fuentes[clave]()]));
    return JSON.stringify({ tipo: TIPO_PAQUETE, version: VERSION_PAQUETE, apartados });
}

/* Importar ____________________________________________________________________________ */

/* Cada apartado se valida con el lector de su propio fichero (una sola página con todas las entradas) */
const leerNpc = (lista) => compendio.leerImportacion({ tipo: compendio.TIPO_EXPORTAR, paginas: [lista] });
const leerObjetos = (lista) => compendioObjetos.leerImportacion({ tipo: compendioObjetos.TIPO_EXPORTAR, paginas: [lista] });
const leerRecetas = (lista) => historial.leerImportacion({ tipo: historial.TIPO_EXPORTAR, paginas: [lista] });
function leerArtes(lista) {
    return lista.map(datos => {
        if (!datos?.arte || typeof datos.arte !== "object") return null;
        const arte = cargarArte({ ...datos.arte, idCatalogo: null, equipada: false });
        return { id: typeof datos.id === "string" ? datos.id : null, categoria: normalizarCategoria(datos.categoria), arte };
    }).filter(Boolean);
}
function leerPersonajes(lista) {
    return lista.map(datos => {
        try {
            const pj = new PJ();
            pj.cargarJSON(typeof datos?.json === "string" ? JSON.parse(datos.json) : datos);
            return pj.esNpc || pj.esMascota ? null : { json: pj.toJSONString() };
        } catch {
            return null;
        }
    }).filter(Boolean);
}
const LECTORES = { npc: leerNpc, objetos: leerObjetos, recetas: leerRecetas, artes: leerArtes, personajes: leerPersonajes };

/**
 * Lo que trae un fichero, por apartado ({ npc: [...], ... }; solo los que tienen algo). Acepta el paquete del máster,
 * los ficheros antiguos (compendio de NPC o la ficha de un NPC, objetos comunes, historial) y, con `soloApartado`,
 * se queda con ese apartado. Devuelve {} si no hay nada que importar.
 */
export function leerFichero(texto, soloApartado = null) {
    let datos;
    try { datos = JSON.parse(texto); } catch { return {}; }
    let apartados = {};
    if (datos?.tipo === TIPO_PAQUETE && datos.apartados && typeof datos.apartados === "object") {
        Object.entries(LECTORES).forEach(([clave, leer]) => {
            if (Array.isArray(datos.apartados[clave])) apartados[clave] = leer(datos.apartados[clave]);
        });
    } else if (datos?.tipo === compendioObjetos.TIPO_EXPORTAR) {
        apartados.objetos = compendioObjetos.leerImportacion(datos);
    } else if (datos?.tipo === historial.TIPO_EXPORTAR) {
        apartados.recetas = historial.leerImportacion(datos);
    } else {
        // Compendio de NPC exportado o la ficha de un NPC suelta
        apartados.npc = compendio.leerImportacion(datos);
    }
    if (soloApartado) apartados = { [soloApartado]: apartados[soloApartado] ?? [] };
    return Object.fromEntries(Object.entries(apartados).filter(([, lista]) => lista?.length));
}

/* Resumen en una línea de un personaje o NPC (la fila no crece: para ver más se edita): PV, Defensa, arma principal,
   artes y objetos. Se carga en un PJ temporal para que los valores sean los calculados */
function resumenPersonaje(datosPj) {
    const pj = new PJ();
    pj.cargarJSON(datosPj);
    const arma = [pj.manoDerecha, pj.manoIzquierda].find(equipo => ARMAS[equipo?.tipo]);
    const objetos = (pj.inventario ?? []).filter(Boolean).length + (pj.baul ?? []).length;
    const fases = pj.esJefe ? pj.npc?.fases?.length ?? 1 : 0;
    return [
        `PV ${Math.floor(Number(pj.vidaMax) || 0)}`,
        `Def ${Math.floor(Number(pj.defensa) || 0)}`,
        fases > 1 ? `${fases} fases` : "",
        arma ? (arma.nombre?.trim() || ARMAS[arma.tipo].etiqueta) : "Sin arma",
        `${(pj.artes ?? []).length} artes`,
        `${objetos} objetos`
    ].filter(Boolean).join(" · ");
}

/* Icono del tipo de personaje (fila de la vista previa) */
const iconoPersonaje = (pj) => pj.esJefe ? "jefe" : pj.esPesadilla ? "sonarDespierto" : pj.esMascota ? "cristalMascota"
    : pj.esNpc ? "compendio" : "personaje";

/* Nombre y detalle de una entrada para la fila de la vista previa. Personajes y NPC llevan además su icono y una
   línea de resumen; los iconos y detalles de objetos y artes los pone la interfaz */
function describir(apartado, datos) {
    try {
        if (apartado === "npc" || apartado === "personajes") {
            const pj = JSON.parse(datos.json);
            const tipo = pj.esJefe ? "Jefe" : pj.esPesadilla ? "Pesadilla" : pj.esMascota ? "Mascota" : pj.esNpc ? "NPC" : "Personaje";
            const nivel = pj.esPesadilla ? "" : `LV ${pj.nivel}`;
            const piso = pj.npc?.piso ? `Piso ${pj.npc.piso}` : "";
            let resumen = "";
            try { resumen = resumenPersonaje(pj); } catch { resumen = ""; }
            return { nombre: pj.nombre || "Sin nombre", detalle: [tipo, nivel, piso].filter(Boolean).join(" · "), icono: iconoPersonaje(pj), resumen };
        }
        if (apartado === "objetos") {
            const objeto = JSON.parse(datos.json);
            const categoria = compendioObjetos.CATEGORIAS_OBJETO[compendioObjetos.categoriaObjeto(objeto)] ?? "";
            return { nombre: objeto.nombre, detalle: [categoria, datos.piso ? `Piso ${datos.piso}` : "Sin piso"].join(" · ") };
        }
        if (apartado === "recetas") {
            const materiales = datos.materiales.map(m => `${m.cantidad} × ${m.nombre}`).join(", ");
            return { nombre: datos.objetos.map(o => o.nombre).join(", ") || "Receta",
                detalle: `${TIPOS_CREACION[datos.tipo]?.etiqueta ?? datos.tipo} · ${materiales}` };
        }
        if (apartado === "artes") {
            const arte = datos.arte;
            return { nombre: arte.nombre, detalle: `${arte.tipo === "pasiva" ? "Pasiva" : `Activa · ${arte.costePA} PA`} · ${etiquetaCategoria(datos.categoria ?? categoriaPorDefecto(arte))}` };
        }
    } catch { /* datos raros: sin descripción */ }
    return { nombre: "Sin nombre", detalle: "" };
}

/* La entrada que ya existe y que se sustituiría (id, o la entrada de la sala en las artes), o null */
function existente(apartado, datos, artesSala) {
    if (apartado === "npc") {
        if (compendio.existe(datos.id)) return datos.id;
        try { return compendio.idPorNombre(JSON.parse(datos.json).nombre); } catch { return null; }
    }
    if (apartado === "objetos") {
        if (compendioObjetos.existe(datos.id)) return datos.id;
        try { return compendioObjetos.idPorNombre(JSON.parse(datos.json).nombre); } catch { return null; }
    }
    if (apartado === "recetas") return historial.buscarReceta(datos.clave)?.id ?? null;
    if (apartado === "artes") {
        return (artesSala ?? []).find(a => a.id === datos.id) ?? (artesSala ?? []).find(a => normalizar(a.arte?.nombre) === normalizar(datos.arte.nombre)) ?? null;
    }
    if (apartado === "personajes") {
        try {
            const pj = JSON.parse(datos.json);
            if (master.existe(pj.idPersonaje)) return pj.idPersonaje;
            return master.nombreUsado(pj.nombre)?.id ?? null;
        } catch { return null; }
    }
    return null;
}

/** Una fila de la vista previa (también para rehacerla tras editar sus datos, conservando la decisión) */
export function crearFila(apartado, datos, { artesSala = [], decision = null } = {}) {
    const existe = existente(apartado, datos, artesSala);
    // Objetos: oculto a los jugadores como venga en el fichero; si no lo trae y sustituye a uno oculto, oculto
    if (apartado === "objetos" && typeof datos.oculto !== "boolean") {
        datos = { ...datos, oculto: datos.oculto === true || Boolean(existe && compendioObjetos.estaOculto(existe)) };
    }
    // Una receta repetida no se puede añadir aparte (tendría la misma clave): solo sustituir o descartar
    const decisiones = existe ? (apartado === "recetas" ? ["sustituir", "descartar"] : ["sustituir", "nuevo", "descartar"]) : ["nuevo", "descartar"];
    return { apartado, datos, ...describir(apartado, datos), existe, decisiones,
        decision: decisiones.includes(decision) ? decision : decisiones[0] };
}

/** Filas de la vista previa a partir de lo leído (leerFichero) */
export function filasImportacion(apartados, opciones = {}) {
    return Object.keys(APARTADOS).flatMap(apartado => (apartados[apartado] ?? []).map(datos => crearFila(apartado, datos, opciones)));
}

/* Nombre libre para un personaje que entra como nuevo: "Nombre (2)", "Nombre (3)"… */
function nombreLibre(nombre) {
    if (!master.nombreUsado(nombre)) return nombre;
    for (let n = 2; n < 1000; n++) {
        const candidato = `${nombre} (${n})`.slice(0, 60);
        if (!master.nombreUsado(candidato)) return candidato;
    }
    return `${nombre} (${Date.now().toString(36)})`.slice(0, 60);
}

/**
 * Aplica las filas (sus decisiones). Las artes van todas juntas a guardarArtes(lista) (escritura por lotes en la sala).
 * @returns {Promise<{ hechos: object, personajes: string[], fallos: string[] }>} hechos: por apartado { nuevos,
 *   sustituidos }; personajes: ids de los personajes cambiados (para recargar la ficha si es uno de ellos)
 */
export async function aplicarImportacion(filas, { guardarArtes = null } = {}) {
    const hechos = Object.fromEntries(Object.keys(APARTADOS).map(clave => [clave, { nuevos: 0, sustituidos: 0 }]));
    const fallos = [];
    const personajes = [];
    const artes = [];
    const contar = (fila, ok) => {
        if (ok) hechos[fila.apartado][fila.decision === "sustituir" ? "sustituidos" : "nuevos"]++;
        else fallos.push(`${APARTADOS[fila.apartado].etiqueta}: ${fila.nombre}`);
    };
    filas.filter(fila => fila.decision !== "descartar").forEach(fila => {
        const { apartado, datos, decision, existe } = fila;
        const sustituir = decision === "sustituir" && existe;
        if (apartado === "npc") {
            contar(fila, sustituir ? compendio.sustituirImportada(existe, datos.json) : Boolean(compendio.anadirImportada(datos.json)));
        } else if (apartado === "objetos") {
            const objeto = JSON.parse(datos.json);
            const oculto = datos.oculto === true;
            contar(fila, sustituir ? compendioObjetos.guardarObjeto(existe, objeto, datos.piso, oculto) : Boolean(compendioObjetos.anadirObjeto(objeto, datos.piso, oculto)));
        } else if (apartado === "recetas") {
            contar(fila, sustituir ? historial.sustituirImportada(existe, datos) : Boolean(historial.anadirImportada(datos)));
        } else if (apartado === "artes") {
            const categoria = datos.categoria ?? categoriaPorDefecto(datos.arte);
            artes.push({ fila, arte: datos.arte, categoria, id: sustituir ? existe.id : null, autorOriginal: sustituir ? existe : null });
        } else if (apartado === "personajes") {
            const pj = new PJ();
            pj.cargarJSON(JSON.parse(datos.json));
            if (sustituir) pj.idPersonaje = existe;
            else if (existe || master.existe(pj.idPersonaje)) {
                pj.idPersonaje = nuevoIdPersonaje();
                pj.nombre = nombreLibre(pj.nombre);
            }
            const json = pj.toJSONString();
            const ok = master.guardar(pj.idPersonaje, { json, guardada: json });
            if (ok) personajes.push(pj.idPersonaje);
            contar(fila, ok);
        }
    });
    if (artes.length) {
        const ids = guardarArtes ? await guardarArtes(artes.map(({ arte, categoria, id, autorOriginal }) => ({ arte, categoria, id, autorOriginal }))) : null;
        artes.forEach(({ fila }) => contar(fila, Boolean(ids)));
    }
    return { hechos, personajes, fallos };
}
