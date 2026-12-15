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

/** Máximo de una habilidad a un nivel (.claude/03-progresion.md §4): sube 1 por nivel hasta la decena y salta a ella
 *  a partir del resto 10 (nivel 15 → 10, 20 → 20, 38 → 28, 45 → 30). Lo usa PJ.getMaxHabilidad */
export function maxHabilidadNivel(nivel) {
    const n = Math.max(0, Math.trunc(Number(nivel)) || 0);
    const decenas = Math.trunc(n / 15);
    const resto = n % 15;
    return resto >= 10 ? (decenas + 1) * 10 : decenas * 10 + resto;
}

/* EXP de un enemigo de un piso inferior (03-progresion.md §2): quien está en un piso superior al del enemigo (por su
   nivel, pisoDeNivel) solo recibe EXP_PISO_INFERIOR. Así no se pasa al nivel del piso siguiente farmeando enemigos
   del piso de abajo */
export const EXP_PISO_INFERIOR = 1;
/** ¿El enemigo de ese piso es de un piso inferior al del personaje de ese nivel? (pisoEnemigo null = no se sabe) */
export const esPisoInferior = (pisoEnemigo, nivelReceptor) =>
    Number.isFinite(pisoEnemigo) && pisoEnemigo >= 1 && pisoEnemigo < pisoDeNivel(nivelReceptor);
/** EXP que recibe un personaje de ese nivel por un enemigo de ese piso */
export function expSegunPiso(exp, pisoEnemigo, nivelReceptor) {
    return exp > 0 && esPisoInferior(pisoEnemigo, nivelReceptor) ? Math.min(exp, EXP_PISO_INFERIOR) : exp;
}

/** Primer piso en el que una habilidad puede llegar a ese valor (máximo del último nivel del piso) */
export function pisoDeHabilidad(valor) {
    const v = Math.max(0, Math.trunc(Number(valor)) || 0);
    for (let piso = 1; piso <= PISO_MAXIMO; piso++) if (maxHabilidadNivel(rangoPiso(piso).max) >= v) return piso;
    return PISO_MAXIMO;
}

/* Piso de un arte por sus requisitos (artes.pisoDeArte): solo cuentan los de habilidad y nivel (las características
   no). Los obligatorios, el mayor; de los alternativos, el menor. Sin ninguno, piso 1 */
export function pisoPorRequisitos(requisitos) {
    const pisoDe = (r) => r?.tipo === "habilidad" ? pisoDeHabilidad(r.valor) : r?.tipo === "nivel" ? pisoDeNivel(r.valor) : null;
    const lista = Array.isArray(requisitos) ? requisitos : [];
    const fijos = lista.filter(r => !r?.alternativo).map(pisoDe).filter(Number.isFinite);
    const alternativos = lista.filter(r => r?.alternativo).map(pisoDe).filter(Number.isFinite);
    return Math.max(1, ...fijos, alternativos.length ? Math.min(...alternativos) : 1);
}
