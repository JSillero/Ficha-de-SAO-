// scripts/apoyo.js
// Apoyo: mejoras y penalizaciones que se aplican al pulsarlas en un pop-up (08-artes.md, "Apoyo"). Sin DOM.
// Lo llevan las artes (activas y pasivas, `arte.apoyo`) y los cristales (`objeto.apoyo`). Quien usa el arte o el
// cristal emite el pop-up con el bloque; cada personaje que lo pulsa se lo aplica (los aliados las mejoras, los
// enemigos las penalizaciones). Nunca es permanente: dura unos turnos o hasta el descanso corto. Lo que es por área
// dura 1 turno y cada uno lo aplica cuando quiere (el bloque se puede pulsar también desde el historial de avisos).
//
// apoyo = { area, estados: [{ clave, valor, turnos, descansoCorto }], modificadores: [{ modificado, numero, turnos,
//           descansoCorto }] }   (turnos 0 + descansoCorto = hasta el descanso corto)

import Modificador, { numeroModificador, TURNOS_PERMANENTE } from "./modificador.js";
import { ESTADOS_INFO, activarEstado, noSeCura, esEstadoNegativo } from "./estados.js";
import { esPesadilla } from "./npc.js";

export const MAX_ESTADOS_APOYO = 4;
export const MAX_MODIFICADORES_APOYO = 6;
export const MAX_TURNOS_APOYO = 99;
/* Lo que es por área dura un turno */
export const TURNOS_APOYO_AREA = 1;

const entero = (valor, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(valor) || 0)));

/* Duración normalizada: área = 1 turno; descanso corto = 0 turnos; si no, de 1 a MAX_TURNOS_APOYO (nunca permanente) */
function duracion(datos, area) {
    if (area) return { turnos: TURNOS_APOYO_AREA, descansoCorto: false };
    if (datos?.descansoCorto === true) return { turnos: 0, descansoCorto: true };
    return { turnos: entero(datos?.turnos, 1, MAX_TURNOS_APOYO), descansoCorto: false };
}

function cargarEstadoApoyo(datos, area) {
    const info = ESTADOS_INFO[datos?.clave];
    if (!info) return null;
    return { clave: datos.clave, valor: info.unidad ? entero(datos.valor, 1, 999) : 1, ...duracion(datos, area) };
}

function cargarModificadorApoyo(datos, area) {
    const modificado = String(datos?.modificado ?? "");
    if (!/^[A-Za-z_]{1,40}$/.test(modificado)) return null;
    const numero = numeroModificador(modificado, datos.numero);
    if (!numero) return null;
    return { modificado, numero, ...duracion(datos, area) };
}

/** Apoyo normalizado (también el que llega de otro jugador en un pop-up), o null si no tiene nada */
export function cargarApoyo(datos) {
    if (!datos || typeof datos !== "object") return null;
    const area = datos.area === true;
    const estados = (Array.isArray(datos.estados) ? datos.estados : []).map(e => cargarEstadoApoyo(e, area)).filter(Boolean)
        .slice(0, MAX_ESTADOS_APOYO);
    const modificadores = (Array.isArray(datos.modificadores) ? datos.modificadores : []).map(m => cargarModificadorApoyo(m, area))
        .filter(Boolean).slice(0, MAX_MODIFICADORES_APOYO);
    if (!estados.length && !modificadores.length) return null;
    return { area, estados, modificadores };
}

/** "2 turnos", "1 turno", "hasta el descanso corto" */
export function textoDuracionApoyo({ turnos, descansoCorto }) {
    if (descansoCorto) return "hasta el descanso corto";
    return `${turnos} turno${turnos === 1 ? "" : "s"}`;
}

/** ¿Es una penalización? (un estado negativo o un modificador que resta) */
export const esPenalizacion = (entrada) => (entrada.modificado !== undefined
    ? entrada.numero < 0
    : esEstadoNegativo(entrada.clave));

/**
 * Cada efecto del apoyo como { texto, penalizacion } para pintarlo (fichas verdes o rojas).
 * @param {(clave: string) => string} etiquetaAtributo nombre de un atributo de modificador (la interfaz lo sabe)
 */
export function entradasApoyo(apoyo, etiquetaAtributo = (clave) => clave) {
    if (!apoyo) return [];
    return [
        ...apoyo.modificadores.map(mod => ({
            texto: `${mod.numero > 0 ? "+" : ""}${mod.numero} ${etiquetaAtributo(mod.modificado)} (${textoDuracionApoyo(mod)})`,
            penalizacion: esPenalizacion(mod)
        })),
        ...apoyo.estados.map(estado => {
            const info = ESTADOS_INFO[estado.clave];
            return { texto: `${info.etiqueta}${info.unidad ? ` ${estado.valor}` : ""} (${textoDuracionApoyo(estado)})`, penalizacion: esPenalizacion(estado) };
        })
    ];
}

/** Resumen en una línea: "Área · +5 Combate (1 turno), Aturdido (1 turno)" */
export function describirApoyo(apoyo, etiquetaAtributo) {
    if (!apoyo) return "";
    const texto = entradasApoyo(apoyo, etiquetaAtributo).map(e => e.texto).join(", ");
    return apoyo.area ? `Área · ${texto}` : texto;
}

/**
 * Aplica el apoyo a un personaje: los estados con su duración y los modificadores como modificadores del personaje
 * (origen "apoyo"; los de descanso corto son permanentes con la marca descansoCorto, que quita el descanso corto).
 * Las pesadillas no lo reciben solo (como los efectos de los golpes). Devuelve las líneas del resumen.
 */
export function aplicarApoyo(pj, apoyo, nombreOrigen = "Apoyo") {
    apoyo = cargarApoyo(apoyo);
    if (!apoyo) return ["Sin efecto"];
    if (esPesadilla(pj)) return ["Sin efecto en una pesadilla (se aplica a mano)"];
    const resumen = [];
    const nombre = String(nombreOrigen || "Apoyo").slice(0, 60);
    for (const mod of apoyo.modificadores) {
        const nuevo = new Modificador(nombre, mod.modificado, mod.numero, mod.descansoCorto ? TURNOS_PERMANENTE : mod.turnos);
        nuevo.origen = "apoyo";
        if (mod.descansoCorto) nuevo.descansoCorto = true;
        pj.modificadores.push(nuevo);
    }
    resumen.push(...entradasApoyo({ ...apoyo, estados: [] }).map(e => e.texto));
    for (const estado of apoyo.estados) {
        // La regeneración no cura a quien no se puede curar, pero el estado se pone igual (lo mira el turno)
        activarEstado(pj, estado.clave, estado.valor, estado.descansoCorto ? TURNOS_PERMANENTE : estado.turnos);
        if (estado.descansoCorto) pj.estados[estado.clave].descansoCorto = true;
        const info = ESTADOS_INFO[estado.clave];
        resumen.push(`${info.etiqueta}${info.unidad ? ` ${estado.valor}` : ""} (${textoDuracionApoyo(estado)})`
            + (estado.clave === "regeneracion" && noSeCura(pj) ? " · no cura (Anticuración)" : ""));
    }
    pj.calcularCaracteristicas();
    return resumen;
}
