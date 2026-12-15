/* Campañas del máster, sin DOM.
 * - Cada sala tiene su campaña (salas/{codigo}.campana = { id, nombre }, servicio.js) y varias salas pueden compartir
 *   una. Cada NPC del compendio, objeto común y arte de la biblioteca es de una sola campaña o de General
 *   (entrada.campana = id o GENERAL). Lo de General se ve en todas, salvo en las de entrada.ocultaEn.
 * - Una entrada sin campana es de antes de las campañas: cuenta como General hasta que el máster entra por primera
 *   vez en una sala suya y pasa a la campaña de esa sala (migrarEntradas, una sola vez: meta.migrado).
 * - La lista de campañas y las artes fijas (data/artes.json) ocultas por campaña van en el meta del compendio de
 *   objetos comunes (índice de compendiosObjetos/{uid}, almacenPaginado.js): sin documentos nuevos, y los jugadores
 *   lo leen con los objetos comunes. Meta = { campanas: [{ id, nombre }], fijas: { idArte: [idCampaña] }, migrado }.
 * - Campaña actual: la de la sala en la que se está (la pone la interfaz); null sin sala. Lo nuevo (NPC, objetos
 *   comunes, artes del máster) entra en ella, o en General sin sala. */
import { nuevoIdPersonaje } from "./PJ.js";

export const GENERAL = "general";
export const MAX_NOMBRE_CAMPANA = 60;
const MAX_CAMPANAS = 100;

const nuevoIdCampana = () => `camp-${nuevoIdPersonaje()}`;
const texto = (v) => String(v ?? "").trim().slice(0, MAX_NOMBRE_CAMPANA);

/** Meta normalizado (lo que haya de antes o de la nube; nunca null) */
export function normalizarMeta(meta) {
    const m = meta && typeof meta === "object" ? meta : {};
    const vistas = new Set();
    const campanas = (Array.isArray(m.campanas) ? m.campanas : [])
        .map(c => ({ id: texto(c?.id), nombre: texto(c?.nombre) }))
        .filter(c => c.id && c.id !== GENERAL && c.nombre && !vistas.has(c.id) && vistas.add(c.id))
        .slice(0, MAX_CAMPANAS);
    const fijas = {};
    Object.entries(m.fijas && typeof m.fijas === "object" ? m.fijas : {}).forEach(([id, lista]) => {
        const ocultaEn = normalizarOcultaEn(lista);
        if (id && ocultaEn) fijas[String(id).slice(0, 80)] = ocultaEn;
    });
    return { campanas, fijas, migrado: m.migrado === true };
}

/** Lista de campañas en las que se oculta algo de General: [id] sin repetir, o undefined si no hay ninguna */
export function normalizarOcultaEn(lista) {
    if (!Array.isArray(lista)) return undefined;
    const ids = [...new Set(lista.map(texto).filter(id => id && id !== GENERAL))];
    return ids.length ? ids : undefined;
}

/** Campaña guardada en una entrada: id, GENERAL o undefined (de antes de las campañas) */
export const normalizarCampana = (campana) => (texto(campana) || undefined);

/** Campaña de una entrada (las de antes de las campañas, General) */
export const campanaDe = (entrada) => entrada?.campana || GENERAL;

/** ¿Se ve la entrada en esta campaña? campana null = sin campaña (sin sala): se ve todo */
export function visibleEn(entrada, campana, ocultaEn = entrada?.ocultaEn) {
    if (!campana) return true;
    const suya = campanaDe(entrada);
    if (suya === GENERAL) return !(ocultaEn ?? []).includes(campana);
    return suya === campana;
}

/* Lista y nombres _________________________________________________________________ */

export const listar = (meta) => normalizarMeta(meta).campanas;
export function nombreCampana(id, meta) {
    if (!id || id === GENERAL) return "General";
    return normalizarMeta(meta).campanas.find(c => c.id === id)?.nombre ?? null;
}
const mismoNombre = (a, b) => texto(a).toLocaleLowerCase() === texto(b).toLocaleLowerCase();
/** Campaña con ese nombre (sin distinguir mayúsculas), o null */
export const campanaPorNombre = (nombre, meta) => normalizarMeta(meta).campanas.find(c => mismoNombre(c.nombre, nombre)) ?? null;

/** Por qué no se puede usar este nombre para una campaña (salvoId: la que se renombra), o null */
export function motivoNombreCampana(nombre, meta, salvoId = null) {
    if (!texto(nombre)) return "Escribe un nombre";
    if (mismoNombre(nombre, "General")) return "General es la campaña de todas";
    const otra = campanaPorNombre(nombre, meta);
    return otra && otra.id !== salvoId ? "Ya hay una campaña con ese nombre" : null;
}

/** Meta con una campaña nueva: { meta, campana }. Si el nombre ya existe, le añade un número ("Aincrad 2") */
export function conCampanaNueva(meta, nombre) {
    const m = normalizarMeta(meta);
    let base = texto(nombre) || "Campaña";
    let final = base;
    for (let n = 2; motivoNombreCampana(final, m); n++) final = `${base.slice(0, MAX_NOMBRE_CAMPANA - 4)} ${n}`;
    const campana = { id: nuevoIdCampana(), nombre: final };
    return { meta: { ...m, campanas: [...m.campanas, campana] }, campana };
}

/** Meta con la campaña de una sala que no está en la lista (borrada en otro navegador o importada): con su id y su
 *  nombre (con número si otra ya lo usa) */
export function conCampanaConId(meta, { id, nombre }) {
    const m = normalizarMeta(meta);
    if (!texto(id) || id === GENERAL || m.campanas.some(c => c.id === id)) return m;
    let final = texto(nombre) || "Campaña";
    for (let n = 2; motivoNombreCampana(final, m); n++) final = `${(texto(nombre) || "Campaña").slice(0, MAX_NOMBRE_CAMPANA - 4)} ${n}`;
    return { ...m, campanas: [...m.campanas, { id: texto(id), nombre: final }] };
}

/** Meta con la campaña renombrada (sin comprobar: motivoNombreCampana antes) */
export function conCampanaRenombrada(meta, id, nombre) {
    const m = normalizarMeta(meta);
    return { ...m, campanas: m.campanas.map(c => (c.id === id ? { ...c, nombre: texto(nombre) } : c)) };
}

/** Meta sin la campaña (ni en las artes fijas ocultas). La campaña tiene que estar vacía: lo comprueba quien llama */
export function conCampanaBorrada(meta, id) {
    const m = normalizarMeta(meta);
    const fijas = {};
    Object.entries(m.fijas).forEach(([arte, lista]) => {
        const resto = normalizarOcultaEn(lista.filter(c => c !== id));
        if (resto) fijas[arte] = resto;
    });
    return { ...m, campanas: m.campanas.filter(c => c.id !== id), fijas };
}

/* Artes fijas (data/artes.json) ocultas por campaña __________________________________ */

export const ocultaFijaEn = (meta, idArte) => normalizarMeta(meta).fijas[idArte] ?? [];
export function conOcultaFija(meta, idArte, ocultaEn) {
    const m = normalizarMeta(meta);
    const fijas = { ...m.fijas };
    const lista = normalizarOcultaEn(ocultaEn);
    if (lista) fijas[idArte] = lista; else delete fijas[idArte];
    return { ...m, fijas };
}

/* Campaña actual ____________________________________________________________________ */

let campanaActual = null;
/** La pone la interfaz al entrar o salir de una sala, o al cambiar su campaña: id o null */
export function setCampanaActual(id) { campanaActual = id || null; }
export const getCampanaActual = () => campanaActual;
/** Campaña para lo nuevo: la actual o, sin sala, General */
export const campanaParaNuevo = () => campanaActual || GENERAL;
