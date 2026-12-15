/* Personajes del máster (modo ?master), sin DOM. Es la caché del modo máster, en localStorage:
 *   "fichaSAO.master" (índice, pequeño):
 *     { activo, activos: { <sesión>: id }, personajes: { <idPersonaje>: { idNube, resumen, campana? } },
 *       sesiones: { <código de sala o "local">: [id] } }
 *   "fichaSAO.master.pj.<idPersonaje>" (uno por personaje): { json, guardada, nube }
 * - json: la ficha tal como está; guardada: la última copia guardada o cargada (aviso de cambios sin guardar);
 *   nube: la última copia subida a la nube (se suben solo los que han cambiado); idNube: su id en la nube.
 * - resumen: lo que pinta la cabecera, calculado al guardar (así no hay que cargar cada ficha).
 * - sesiones: qué personajes están en la cabecera. "local" sin sala propia; con ella, el código de la sala. Cada sesión
 *   tiene los suyos: al cambiar de sesión no se arrastra nada (salvo "llevar" al entrar en una sala).
 * - activo: el de la ficha; activos: el último usado en cada sesión (sin él, de antes: activo es el de "local").
 * Cada personaje va en su propia clave para que escribir el activo (en cada cambio) no reescriba los demás.
 * Echar un personaje de la sesión no lo borra: sigue guardado y se puede volver a añadir.
 * - campana: la campaña (campanas.js) de la sala en la que se usó; va en el índice y no en la ficha, así no cambia el
 *   JSON del personaje. Sin ella, de antes de las campañas: se le pone la de la sala al entrar en ella con él. */
import PJ from "./PJ.js";
import { ESTADOS_INFO, estaActivo } from "./estados.js";
import { esJefe, barrasJefe } from "./jefes.js";
import { esPesadilla } from "./npc.js";

const CLAVE = "fichaSAO.master";
const clavePj = (id) => `${CLAVE}.pj.${id}`;
export const SESION_LOCAL = "local";

let indice = null;
let claveSesion = SESION_LOCAL;
let campanaSesion = null; // campaña de la sala de la sesión (null en la local)

function leer() {
    if (indice) return indice;
    try {
        indice = JSON.parse(localStorage.getItem(CLAVE)) ?? null;
    } catch {
        indice = null;
    }
    if (!indice || typeof indice !== "object") indice = {};
    if (!indice.personajes || typeof indice.personajes !== "object") indice.personajes = {};
    if (!indice.sesiones || typeof indice.sesiones !== "object") indice.sesiones = {};
    // Sin personajes que ya no existen
    for (const [clave, ids] of Object.entries(indice.sesiones)) {
        indice.sesiones[clave] = Array.isArray(ids) ? [...new Set(ids)].filter(id => indice.personajes[id]) : [];
    }
    if (!indice.personajes[indice.activo]) indice.activo = null;
    if (!indice.activos || typeof indice.activos !== "object") {
        indice.activos = indice.activo ? { [SESION_LOCAL]: indice.activo } : {};
    }
    for (const [clave, id] of Object.entries(indice.activos)) {
        if (!indice.personajes[id]) delete indice.activos[clave];
    }
    return indice;
}

/* Escribe una clave. Devuelve false si el navegador no tiene sitio (o no hay almacenamiento). */
function escribirClave(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
        return true;
    } catch (error) {
        console.warn("No se pudieron guardar los personajes del máster en el navegador:", error);
        return false;
    }
}
const escribirIndice = () => escribirClave(CLAVE, leer());

function leerPj(id) {
    try {
        const datos = JSON.parse(localStorage.getItem(clavePj(id)));
        return datos && typeof datos === "object" ? datos : {};
    } catch {
        return {};
    }
}

const sesion = () => {
    const d = leer();
    if (!Array.isArray(d.sesiones[claveSesion])) d.sesiones[claveSesion] = [];
    return d.sesiones[claveSesion];
};

/** Lo que pinta la cabecera de un personaje (vida y PA en fracción, como el grupo) */
export function resumenDe(pj) {
    return {
        nombre: String(pj.nombre ?? "").trim(),
        vida: pj.vidaMax > 0 ? Math.max(0, Math.min(1, pj.vida / pj.vidaMax)) : 0,
        pa: pj.puntosArteMax > 0 ? Math.max(0, Math.min(1, pj.puntosArte / pj.puntosArteMax)) : 0,
        nivel: pj.nivel,
        iniciativa: Number(pj.iniciativa) || 0,
        estados: Object.keys(ESTADOS_INFO).filter(clave => estaActivo(pj, clave)),
        npc: Boolean(pj.esNpc),
        trueque: Boolean(pj.esNpc && pj.permitirTrueque), // NPC que acepta trueques (va al registro de la sala)
        // Franja de la cabecera: notoriedad (personajes) o neutral (NPC); alerta para la ventana de la sala
        notoriedad: Number(pj.notoriedad) || 0,
        neutral: Boolean(pj.esNpc && pj.neutral),
        pesadilla: esPesadilla(pj), // sin franja de color
        alerta: Number(pj.alertaSistema) || 0,
        // Jefe: lo que ven los jugadores en la cabecera (va al registro de la sala, servicio.js). Sin PA
        jefe: esJefe(pj) ? {
            b: barrasJefe(pj).map(v => Math.round(v * 100) / 100),
            n: Number(pj.nivel) || 0,
            e: Object.keys(ESTADOS_INFO).filter(clave => estaActivo(pj, clave)),
            neu: Boolean(pj.neutral),
            i: Math.round((Number(pj.iniciativa) || 0) * 10) / 10
        } : null,
        // NPC normal (ni jefe ni pesadilla): lo que ven los jugadores en su lista de NPC (registro de la sala). Sin PA
        cabecera: pj.esNpc && !esJefe(pj) && !esPesadilla(pj) ? {
            v: pj.vidaMax > 0 ? Math.round(Math.max(0, Math.min(1, pj.vida / pj.vidaMax)) * 100) / 100 : 0,
            n: Number(pj.nivel) || 0,
            e: Object.keys(ESTADOS_INFO).filter(clave => estaActivo(pj, clave)),
            neu: Boolean(pj.neutral),
            i: Math.round((Number(pj.iniciativa) || 0) * 10) / 10
        } : null
    };
}

/* Resumen de un JSON guardado (para personajes añadidos sin pasar por la ficha) */
function resumenDeJson(json) {
    const pj = new PJ();
    pj.cargarJSON(JSON.parse(json));
    return resumenDe(pj);
}

/**
 * Sesión actual: "local" o el código de una sala propia. No arrastra el personaje de la ficha: cada sesión tiene los
 * suyos. llevar: añade a esta sesión los de la local (los mismos personajes, no copias).
 * Devuelve el que debe ir en la ficha (el último usado en esta sesión, o el primero), o null si está vacía.
 */
export function setClaveSesion(clave, { llevar = false } = {}) {
    claveSesion = clave || SESION_LOCAL;
    const d = leer();
    if (llevar && claveSesion !== SESION_LOCAL) {
        const antes = sesion().length;
        (d.sesiones[SESION_LOCAL] ?? []).forEach(id => { if (!sesion().includes(id)) sesion().push(id); });
        if (sesion().length !== antes) escribirIndice();
    }
    return elegidoEnSesion();
}

/** El que debe ir en la ficha en la sesión actual: el último usado en ella, o el primero; null si está vacía */
export function elegidoEnSesion() {
    const ultimo = leer().activos[claveSesion];
    return ultimo && enSesion(ultimo) ? ultimo : (sesion()[0] ?? null);
}
export const getClaveSesion = () => claveSesion;

export const getActivo = () => leer().activo;
export const existe = (id) => Boolean(leer().personajes[id]);
export const idsEnSesion = () => [...sesion()];
export const enSesion = (id) => sesion().includes(id);

/** Un personaje completo: { id, json, guardada, nube, idNube, resumen }, o null */
export function datosPersonaje(id) {
    const entrada = leer().personajes[id];
    return entrada ? { id, ...entrada, ...leerPj(id) } : null;
}

/** Todos los personajes guardados (sin las fichas): [{ id, idNube, resumen }] */
export const todos = () => Object.entries(leer().personajes).map(([id, p]) => ({ id, ...p }));

/** Guardados que no están en la sesión actual (para volver a añadirlos), por nombre.
 *  campana: solo los de esa campaña (y los que aún no tienen); undefined = todos */
export const fueraDeSesion = (campana = undefined) => todos()
    .filter(p => !enSesion(p.id) && (campana === undefined || !p.campana || p.campana === campana))
    .sort((a, b) => (a.resumen?.nombre ?? "").localeCompare(b.resumen?.nombre ?? ""));

const normalizarNombre = (nombre) => String(nombre ?? "").trim().toLocaleLowerCase();

/** Otro personaje del máster con este nombre, o null (los nombres son únicos; sin distinguir mayúsculas).
    Los NPC pueden repetir nombre: ni se comprueban ni cuentan. */
export function nombreUsado(nombre, salvoId = null) {
    const buscado = normalizarNombre(nombre);
    if (!buscado) return null;
    return todos().find(p => p.id !== salvoId && !p.resumen?.npc && normalizarNombre(p.resumen?.nombre) === buscado) ?? null;
}

/* Nombre sin el número final ("Rata 2" → "Rata") */
const baseNpc = (nombre) => String(nombre ?? "").trim().replace(/\s+\d+$/, "").trim();

/**
 * Nombre para un NPC que entra en la sesión: si otro NPC de la sesión ya usa ese nombre (o el mismo con número),
 * los numera: el que se llama exactamente así pasa a «Base 1» (se guarda aquí) y el nuevo recibe el siguiente número
 * libre («Base 2»...). Devuelve { nombre, renombrado: { id, antes, despues } | null }. Sin coincidencias, el nombre.
 */
export function numerarNpc(nombre) {
    const base = baseNpc(nombre) || String(nombre ?? "").trim();
    if (!base) return { nombre, renombrado: null };
    const clave = normalizarNombre(base);
    const npcs = idsEnSesion().map(id => ({ id, resumen: leer().personajes[id]?.resumen })).filter(p => p.resumen?.npc);
    const delMismoTipo = npcs.filter(p => normalizarNombre(baseNpc(p.resumen.nombre)) === clave);
    if (!delMismoTipo.length) return { nombre, renombrado: null };
    const usados = new Set(delMismoTipo.map(p => normalizarNombre(p.resumen.nombre)));
    const libre = () => {
        let n = 1;
        while (usados.has(normalizarNombre(`${base} ${n}`))) n++;
        usados.add(normalizarNombre(`${base} ${n}`));
        return `${base} ${n}`;
    };
    let renombrado = null;
    const sinNumero = delMismoTipo.find(p => normalizarNombre(p.resumen.nombre) === clave);
    if (sinNumero) {
        const despues = libre();
        const datos = datosPersonaje(sinNumero.id);
        try {
            const pj = JSON.parse(datos.json);
            pj.nombre = despues;
            guardar(sinNumero.id, { json: JSON.stringify(pj), resumen: { ...sinNumero.resumen, nombre: despues } });
            renombrado = { id: sinNumero.id, antes: sinNumero.resumen.nombre, despues };
        } catch { /* ficha ilegible: se deja como está */ }
    }
    return { nombre: libre(), renombrado };
}

/**
 * Guarda (o crea) un personaje. campos: { json?, guardada?, nube?, idNube?, resumen? }; lo que no se pasa se
 * conserva. Sin resumen, se calcula del json si cambia. Devuelve false si no cabe en el navegador.
 */
export function guardar(id, campos) {
    const d = leer();
    const antes = d.personajes[id];
    let ok = true;
    if (["json", "guardada", "nube"].some(campo => campos[campo] !== undefined) || !antes) {
        const previo = antes ? leerPj(id) : {};
        const ficha = {
            json: campos.json ?? previo.json ?? null,
            guardada: campos.guardada !== undefined ? campos.guardada : (previo.guardada ?? null),
            nube: campos.nube !== undefined ? campos.nube : (previo.nube ?? null)
        };
        ok = escribirClave(clavePj(id), ficha);
        if (!campos.resumen && (campos.json !== undefined || !antes?.resumen) && ficha.json) {
            campos = { ...campos, resumen: resumenDeJson(ficha.json) };
        }
    }
    const campana = campos.campana !== undefined ? campos.campana : (antes ? antes.campana : campanaSesion);
    d.personajes[id] = {
        idNube: campos.idNube !== undefined ? campos.idNube : (antes?.idNube ?? null),
        resumen: campos.resumen ?? antes?.resumen ?? null,
        ...(campana ? { campana } : {})
    };
    return escribirIndice() && ok;
}

/** Resúmenes de NPC guardados antes de que existiera la cabecera de los jugadores: se recalculan de su ficha */
export function refrescarResumenesAntiguos() {
    const d = leer();
    let cambiado = false;
    for (const [id, p] of Object.entries(d.personajes)) {
        if (!p?.resumen?.npc || "cabecera" in p.resumen) continue;
        const json = leerPj(id).json;
        if (!json) continue;
        try {
            p.resumen = resumenDeJson(json);
            cambiado = true;
        } catch { /* ficha dañada: se queda como estaba */ }
    }
    if (cambiado) escribirIndice();
}

export function setActivo(id) {
    const d = leer();
    if (!d.personajes[id]) return;
    d.activo = id;
    d.activos[claveSesion] = id;
    if (!sesion().includes(id)) sesion().push(id);
    escribirIndice();
}

export function anadirASesion(id) {
    if (!existe(id) || enSesion(id)) return;
    sesion().push(id);
    escribirIndice();
}

/** Motivo por el que no se puede sacar de la sesión, o null */
export function motivoNoQuitar(id) {
    if (!enSesion(id)) return "No está en la sesión";
    if (sesion().length <= 1) return "Es el único personaje de la sesión";
    return null;
}

/** Saca un personaje de la sesión (sigue guardado). No se puede sacar el último. */
export function quitarDeSesion(id) {
    if (motivoNoQuitar(id)) return false;
    sesion().splice(sesion().indexOf(id), 1);
    escribirIndice();
    return true;
}

/* Campañas ___________________________________________________________________ */

/** Campaña de la sala de la sesión (la pone la interfaz). Los de la sesión que no tienen campaña reciben esta */
export function setCampanaSesion(campana) {
    campanaSesion = campana || null;
    if (!campanaSesion) return;
    const d = leer();
    let cambiado = false;
    sesion().forEach(id => {
        if (d.personajes[id] && !d.personajes[id].campana) {
            d.personajes[id].campana = campanaSesion;
            cambiado = true;
        }
    });
    if (cambiado) escribirIndice();
}
export const getCampanaSesion = () => campanaSesion;
export const campanaDe = (id) => leer().personajes[id]?.campana ?? null;
export function setCampana(id, campana) {
    const p = leer().personajes[id];
    if (!p) return;
    if (campana) p.campana = campana; else delete p.campana;
    escribirIndice();
}

/** Personajes de esa sesión que no están en ninguna otra (sala de prueba): [{ id, nombre, activo }] */
export function soloEnSesion(clave) {
    const d = leer();
    const otras = new Set(Object.entries(d.sesiones).filter(([c]) => c !== clave).flatMap(([, ids]) => ids));
    return (d.sesiones[clave] ?? []).filter(id => !otras.has(id))
        .map(id => ({ id, nombre: d.personajes[id]?.resumen?.nombre || "Sin nombre", activo: id === d.activo }));
}

/** Olvida una sesión y borra los personajes que solo estaban en ella (salvo el activo). Devuelve los borrados */
export function borrarSesion(clave) {
    const solos = soloEnSesion(clave);
    const d = leer();
    delete d.sesiones[clave];
    delete d.activos[clave];
    escribirIndice();
    return solos.filter(p => borrar(p.id));
}

/** Borra un personaje guardado (de todas las sesiones). No se puede borrar el activo. */
export function borrar(id) {
    const d = leer();
    if (!d.personajes[id] || d.activo === id) return false;
    delete d.personajes[id];
    for (const ids of Object.values(d.sesiones)) {
        const i = ids.indexOf(id);
        if (i >= 0) ids.splice(i, 1);
    }
    for (const [clave, activo] of Object.entries(d.activos)) {
        if (activo === id) delete d.activos[clave];
    }
    try { localStorage.removeItem(clavePj(id)); } catch { /* sin almacenamiento */ }
    escribirIndice();
    return true;
}

/** Personajes que han cambiado desde la última vez que se subieron a la nube: [{ id, json, nube, idNube, resumen }] */
export const pendientesDeNube = () => todos()
    .map(p => datosPersonaje(p.id))
    .filter(p => p.json && p.json !== p.nube);

/** Personaje guardado con ese id de la nube, o null */
export const porIdNube = (idNube) => (idNube && todos().find(p => p.idNube === idNube)) || null;
