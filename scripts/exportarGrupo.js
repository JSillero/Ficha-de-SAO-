/* Exportar el grupo para el generador de contenido (skill crear-contenido-sao), sin DOM. Ventana en
 * interfazPaqueteMaster.js (Opciones → Máster → Exportar grupo…).
 *
 * Fichero: { tipo: "grupoSAO", version, fecha, personajes: [{ rol, origen, nombre, json }] }
 *   rol: "protagonista" (el grupo contra el que se equilibra) o "extra" (personajes del máster elegidos a mano, para
 *        compararlos o equilibrarlos con los protagonistas)
 *   origen: "sala" (personaje de un jugador, su ficha completa de la sala) o "master" (del almacén del máster)
 *   json: la ficha entera (toJSONString), como texto
 * Se guarda en contexto-sao/protagonistas/ del repo; .claude/herramientas-sao/estadisticas.mjs lo lee (el más reciente). */
import PJ from "./PJ.js";

export const TIPO_GRUPO = "grupoSAO";
export const VERSION_GRUPO = 1;
export const ROLES_GRUPO = { protagonista: "Protagonista", extra: "Extra" };

/** Ficha normalizada (pasa por cargarJSON) o null si no es un personaje válido; los NPC y mascotas no van */
export function fichaParaGrupo(json) {
    try {
        const pj = new PJ();
        pj.cargarJSON(typeof json === "string" ? JSON.parse(json) : json);
        if (pj.esNpc || pj.esMascota) return null;
        return { nombre: pj.nombre || "Sin nombre", nivel: pj.nivel, json: pj.toJSONString() };
    } catch {
        return null;
    }
}

/**
 * Texto del fichero. entradas: [{ rol, origen, json }]; las que no son personajes válidos se saltan (devuelve cuáles).
 * Un mismo personaje (idPersonaje) solo una vez: gana la primera entrada.
 */
export function crearFicheroGrupo(entradas, fecha = new Date()) {
    const personajes = [];
    const saltados = [];
    const vistos = new Set();
    for (const { rol, origen, json, nombre } of entradas) {
        const ficha = fichaParaGrupo(json);
        if (!ficha) { saltados.push(nombre ?? "Sin nombre"); continue; }
        const id = JSON.parse(ficha.json).idPersonaje;
        if (vistos.has(id)) continue;
        vistos.add(id);
        personajes.push({ rol: ROLES_GRUPO[rol] ? rol : "extra", origen: origen === "sala" ? "sala" : "master", nombre: ficha.nombre, json: ficha.json });
    }
    return { texto: JSON.stringify({ tipo: TIPO_GRUPO, version: VERSION_GRUPO, fecha: fecha.toISOString(), personajes }), personajes, saltados };
}

/** Nombre del fichero que se descarga (con fecha y hora, para que el más reciente se reconozca también por el nombre) */
export function nombreFicheroGrupo(fecha = new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return `grupo-sao-${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}-${p(fecha.getHours())}${p(fecha.getMinutes())}.json`;
}
