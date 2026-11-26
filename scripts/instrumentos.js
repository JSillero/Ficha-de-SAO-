// scripts/instrumentos.js
// Instrumentos musicales (06-equipo-y-objetos.md §2 ter). Sin DOM.
// Un instrumento se lleva en una mano (instrumento) o en las dos (instrumento_grande), no ataca y no admite pociones.
// Su "ataque" es una tirada para convencer con Carisma a varios objetivos a la vez:
//   dado (medio a una mano, alto a dos, combinado con las demás fuentes de ventaja) + Inteligencia + Carisma.
// Cuantos más objetivos (Equipamiento.objetivos), mejor el instrumento. La tirada se compara con la Perspicacia de
// cada objetivo, no con su Defensa (no lleva daño, así que recibirGolpe no la mira). La resolución la lleva el máster.
// Los NPC no tienen habilidades: tiran el dado del instrumento + su acierto, como con un arma.

import { ARMAS, esInstrumento } from "./equipamiento.js";
import { combinarModos } from "./dados.js";
import { dadoArmaNpc, aciertoNpc } from "./ataque.js";

/** Objetivos a los que puede convencer a la vez (al menos 1) */
export const objetivosInstrumento = (item) => Math.max(1, Math.floor(Number(item?.objetivos) || 1));

/** Contexto de la tirada para los modificadores de ventaja y crítico fácil (PJ.getModoTirada) */
export function contextoInstrumento(pj, tipo) {
    if (pj.esNpc) return { arma: tipo };
    return { arma: tipo, habilidad: "comunicacion", caracteristica: "inteligencia" };
}

/**
 * Valores de la tirada de un instrumento (o null si el equipo no es un instrumento).
 * @param {number|number[]} modosExtra modo del panel y demás fuentes (0 desventaja, 1 normal, 2 ventaja)
 */
export function prepararInstrumento(pj, item, modosExtra = [1]) {
    if (!esInstrumento(item)) return null;
    const arma = ARMAS[item.tipo];
    const nombre = item.nombre?.trim() || arma.etiqueta;
    const objetivos = objetivosInstrumento(item);
    // No va contra la Defensa: cada objetivo la compara con su Perspicacia (01-personaje-y-atributos.md §4.1)
    const notas = [`Puede convencer hasta ${objetivos} objetivo${objetivos === 1 ? "" : "s"} a la vez`,
        "Contra la Perspicacia de cada objetivo (no la Defensa)"];
    if (pj.esNpc) {
        const { modo, bonificador } = combinarModos(dadoArmaNpc(item), ...[].concat(modosExtra));
        return { nombre, tipo: item.tipo, modo, bonificador, objetivos, notas,
            valorHabilidad: aciertoNpc(pj, item), etiquetaHabilidad: "Acierto", valorCaracteristica: 0, etiquetaCaracteristica: null };
    }
    // El dado del instrumento es una fuente de ventaja más (a dos manos, dado alto)
    const { modo, bonificador } = combinarModos(arma.dado, ...[].concat(modosExtra));
    return {
        nombre, tipo: item.tipo, modo, bonificador, objetivos, notas,
        valorHabilidad: Math.max(0, Number(pj.getGenerico("comunicacion")) || 0),
        etiquetaHabilidad: "Carisma",
        valorCaracteristica: Number(pj.inteligencia) || 0,
        etiquetaCaracteristica: "Inteligencia"
    };
}
