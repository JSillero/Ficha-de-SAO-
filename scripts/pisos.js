/* Pisos y niveles (.claude/03-progresion.md §1), sin DOM.
 * Piso 1: 1-15, piso 2: 16-30, pisos 3 y 4: 31-45, piso 5: 46-60. Desde el piso 6 cada piso es de un solo nivel
 * (6 → 61, 7 → 62…). */

export const PISO_MAXIMO = 100;

// [piso, nivel mínimo, nivel máximo] de los pisos con rango; los siguientes son de un nivel
export const RANGOS_PISO = [
    [1, 1, 15],
    [2, 16, 30],
    [3, 31, 45],
    [4, 31, 45],
    [5, 46, 60]
];
// Primer piso de un solo nivel y su nivel
export const PRIMER_PISO_UN_NIVEL = 6;
const NIVEL_PRIMER_PISO_UN_NIVEL = 61;

const pisoValido = (piso) => Math.min(PISO_MAXIMO, Math.max(1, Math.trunc(Number(piso)) || 1));

/** Rango de niveles del piso: { min, max } */
export function rangoPiso(piso) {
    const p = pisoValido(piso);
    const fila = RANGOS_PISO.find(([n]) => n === p);
    if (fila) return { min: fila[1], max: fila[2] };
    const nivel = NIVEL_PRIMER_PISO_UN_NIVEL + (p - PRIMER_PISO_UN_NIVEL);
    return { min: nivel, max: nivel };
}

/** Piso que corresponde a un nivel (si dos pisos comparten rango, el primero: 31-45 → piso 3) */
export function pisoDeNivel(nivel) {
    const n = Math.max(1, Math.trunc(Number(nivel)) || 1);
    const fila = RANGOS_PISO.find(([, min, max]) => n >= min && n <= max);
    if (fila) return fila[0];
    return pisoValido(PRIMER_PISO_UN_NIVEL + (n - NIVEL_PRIMER_PISO_UN_NIVEL));
}

/** Nivel medio del piso (redondeado), para un grupo de referencia genérico */
export function nivelMedioPiso(piso) {
    const { min, max } = rangoPiso(piso);
    return Math.round((min + max) / 2);
}

/** Texto del rango: "31-45" o "61" */
export function textoRangoPiso(piso) {
    const { min, max } = rangoPiso(piso);
    return min === max ? String(min) : `${min}-${max}`;
}
