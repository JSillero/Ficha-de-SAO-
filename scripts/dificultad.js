/* Dificultad de las tiradas de habilidad para el máster (sin DOM). La ventana está en interfazDificultad.js.
 *
 * Con el nivel máximo del piso (pisos.js) y el % de cada habilidad (configurable por el máster, en local):
 * - Habilidad media = máximo de habilidad del nivel × %.
 * - Normal = media + 4 (característica media) + 5,5 (media del dado medio).
 * - Casi imposible = máximo de habilidad + 6 + 10 + 1: sin bonificadores no se llega ni sacando un 10.
 * - El hueco entre Normal y Casi imposible se parte en tres escalones iguales, y el mismo escalón se usa hacia abajo
 *   (Fácil, Trivial).
 * Los % por defecto salen de la guía de equilibrio: Combate 78 % (perfil del grupo), Atletismo 75 % (86 % invertido
 * menos la penalización de una armadura ligera, porque sus tiradas la restan) y el resto 65 % (perfil realista).
 *
 * También el resumen de habilidades que cada personaje (no NPC) publica para el panel del máster
 * (habilidadesTirada / cargarHabilidadesTirada) y la tirada media de cada una. */
import { rangoPiso, maxHabilidadNivel, PISO_MAXIMO } from "./pisos.js";
import { mediaDado, combinarModos } from "./dados.js";

/* Característica con la que se tira cada habilidad (también la usa interfaz.js) */
export const CARACTERISTICA_HABILIDAD = {
    atletismo: "fortaleza",
    combate: "reflejos",
    percepcion: "inteligencia",
    subterfugio: "reflejos",
    comunicacion: "inteligencia",
    cultura: "voluntad",
    profesion: "voluntad",
    sacro: "voluntad"
};

/* Habilidades que se tiran (Sacro no: abre la ventana de magia) */
export const HABILIDADES_TIRADA = [
    { clave: "atletismo", etiqueta: "Atletismo" },
    { clave: "combate", etiqueta: "Combate" },
    { clave: "percepcion", etiqueta: "Percepción" },
    { clave: "subterfugio", etiqueta: "Sigilo" },
    { clave: "comunicacion", etiqueta: "Carisma" },
    { clave: "cultura", etiqueta: "Cultura" },
    { clave: "profesion", etiqueta: "Profesión" }
];
const CLAVES_TIRADA = HABILIDADES_TIRADA.map(h => h.clave);
export const esHabilidadTirada = (clave) => CLAVES_TIRADA.includes(clave);
export const etiquetaHabilidad = (clave) => HABILIDADES_TIRADA.find(h => h.clave === clave)?.etiqueta ?? clave;

export const ABREVIATURA_CARACTERISTICA = { fortaleza: "FOR", reflejos: "REF", voluntad: "VOL", inteligencia: "INT" };
export const ETIQUETA_CARACTERISTICA = { fortaleza: "Fortaleza", reflejos: "Reflejos", voluntad: "Voluntad", inteligencia: "Inteligencia" };

export const DIFICULTADES = [
    { clave: "trivial", etiqueta: "Trivial", corta: "Triv." },
    { clave: "facil", etiqueta: "Fácil", corta: "Fácil" },
    { clave: "normal", etiqueta: "Normal", corta: "Norm." },
    { clave: "dificil", etiqueta: "Difícil", corta: "Dif." },
    { clave: "muyDificil", etiqueta: "Muy difícil", corta: "M. dif." },
    { clave: "casiImposible", etiqueta: "Casi imposible", corta: "Casi imp." }
];

export const CARACTERISTICA_MEDIA = 4;
export const CARACTERISTICA_ALTA = 6;
const DADO_MAXIMO = 10;

export const PORCENTAJES_POR_DEFECTO = Object.freeze({
    atletismo: 75, combate: 78, percepcion: 65, subterfugio: 65, comunicacion: 65, cultura: 65, profesion: 65
});

const pctValido = (n, porDefecto) => {
    const v = Math.trunc(Number(n));
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : porDefecto;
};

/** % por habilidad (0-100, enteros); lo que falte o no valga, el de por defecto */
export function cargarConfigDificultad(datos) {
    const fuente = datos && typeof datos === "object" ? datos : {};
    return Object.fromEntries(CLAVES_TIRADA.map(clave => [clave, pctValido(fuente[clave] ?? PORCENTAJES_POR_DEFECTO[clave], PORCENTAJES_POR_DEFECTO[clave])]));
}

export const pisoValido = (piso) => Math.min(PISO_MAXIMO, Math.max(1, Math.trunc(Number(piso)) || 1));

/**
 * Tabla de dificultad de una habilidad en un piso.
 * @returns {{ piso, min, max, maxHab, media, valores: number[], filas: { clave, etiqueta, valor }[] }}
 */
export function tablaDificultad(piso, habilidad, porcentajes = PORCENTAJES_POR_DEFECTO) {
    const p = pisoValido(piso);
    const { min, max } = rangoPiso(p);
    const maxHab = maxHabilidadNivel(max);
    const pct = cargarConfigDificultad(porcentajes)[habilidad] ?? 65;
    const media = Math.round(maxHab * pct / 100);
    const normal = Math.round(media + CARACTERISTICA_MEDIA + mediaDado(1));
    const casiImposible = maxHab + CARACTERISTICA_ALTA + DADO_MAXIMO + 1;
    const paso = (casiImposible - normal) / 3;
    const valores = [-2, -1, 0, 1, 2].map(k => Math.max(1, Math.round(normal + k * paso)));
    valores.push(casiImposible);
    return { piso: p, min, max, maxHab, media, valores,
        filas: DIFICULTADES.map((d, i) => ({ clave: d.clave, etiqueta: d.etiqueta, valor: valores[i] })) };
}

/** Índice de la dificultad más alta que iguala o supera el total (−1 si no llega a Trivial) */
export function dificultadAlcanzada(total, valores) {
    let indice = -1;
    valores.forEach((v, i) => { if (Number(total) >= v) indice = i; });
    return indice;
}

/** Posición (0-100) del total en la escalera de 6 tramos iguales: cada tramo acaba en su valor (a la derecha) y empieza
 *  en el del anterior; Trivial empieza en la mitad de su valor. Igualar un valor llega al final de su tramo. Por debajo
 *  del inicio, 0; desde Casi imposible, 100 */
export function posicionEscalera(total, valores) {
    const bordes = [Math.floor(valores[0] / 2), ...valores];
    const t = Number(total) || 0;
    if (t <= bordes[0]) return 0;
    if (t >= valores[5]) return 100;
    const i = bordes.findIndex((v, k) => k > 0 && t <= v) - 1;
    return (100 / 6) * (i + (t - bordes[i]) / (bordes[i + 1] - bordes[i]));
}

/** Tirada media: valor + media del dado según el nivel de ventaja (negativo = desventaja; combinarModos de dados.js) */
export function tiradaMedia(valor, niveles = 0) {
    const n = Math.trunc(Number(niveles)) || 0;
    const modos = Array.from({ length: Math.min(10, Math.abs(n)) }, () => (n > 0 ? 2 : 0));
    const { modo, bonificador } = combinarModos(...modos);
    return (Number(valor) || 0) + mediaDado(modo) + bonificador;
}

/* Resumen de habilidades para el panel del máster _______________________________________________ */

/* Valor de tirada (habilidad efectiva + característica) con una base de habilidad dada: como getGenerico, con los
   modificadores y la penalización de la armadura en Atletismo, sin bajar de 0 (como dispararTirada en interfaz.js) */
function valorConBase(pj, clave, base) {
    const penalizacion = clave === "atletismo" ? (Number(pj.equipoArmadura?.penalizacionAtletismo) || 0) : 0;
    const habilidad = Math.max(0, base + (parseInt(pj.getModificador(clave)) || 0) - penalizacion);
    return habilidad + (Number(pj[CARACTERISTICA_HABILIDAD[clave]]) || 0);
}

/* Base de una habilidad con las del Underworld sumadas o no (getBaseHabilidad de PJ.js, sin depender de la casilla) */
function baseCon(pj, clave, conUw) {
    const invertido = Number(pj[clave]) || 0;
    const extra = conUw ? Number(pj.habilidadesUnderworld?.[clave]) || 0 : 0;
    if (!extra) return invertido;
    return Math.min(Math.max(invertido, pj.getMaxHabilidad()), invertido + extra);
}

const tieneUwRellenadas = (pj) => Boolean(pj.esUnderworld && Object.values(pj.habilidadesUnderworld ?? {}).some(v => Number(v) > 0));

/**
 * Habilidades de un personaje (no NPC) para el panel de la dificultad del máster.
 * @returns {{ valores, modos, sinUw, conUw } | null}
 *   valores: { clave: habilidad efectiva + característica } como ahora; modos: { clave: niveles de ventaja de sus
 *   modificadores y equipo (getModoTirada) }; sinUw: los valores sin las del Underworld (solo si las tiene activas);
 *   conUw: como serían habilitándolas (solo si las tiene rellenadas sin habilitar)
 */
export function habilidadesTirada(pj) {
    if (!pj || pj.esNpc) return null;
    const activo = pj.tieneUnderworldActivo();
    const valores = {}, modos = {}, sinUw = {}, conUw = {};
    for (const clave of CLAVES_TIRADA) {
        valores[clave] = valorConBase(pj, clave, pj.getBaseHabilidad(clave));
        modos[clave] = pj.getModoTirada({ habilidad: clave, caracteristica: CARACTERISTICA_HABILIDAD[clave] }).niveles;
        sinUw[clave] = valorConBase(pj, clave, baseCon(pj, clave, false));
        conUw[clave] = valorConBase(pj, clave, baseCon(pj, clave, true));
    }
    return {
        valores, modos,
        sinUw: activo ? sinUw : null,
        conUw: !activo && tieneUwRellenadas(pj) ? conUw : null
    };
}

/* Un mapa { clave: número } con las habilidades de tirada (validado: viene de otro jugador) */
function cargarMapa(datos, { entero = true, min = -100, max = 300 } = {}) {
    if (!datos || typeof datos !== "object") return null;
    return Object.fromEntries(CLAVES_TIRADA.map(clave => {
        const n = Number(datos[clave]);
        const v = Number.isFinite(n) ? Math.min(max, Math.max(min, entero ? Math.trunc(n) : n)) : 0;
        return [clave, v];
    }));
}

/** Valida el resumen de habilidades que llega del estado de la sala (o null) */
export function cargarHabilidadesTirada(datos) {
    if (!datos || typeof datos !== "object") return null;
    const valores = cargarMapa(datos.valores, { min: 0 });
    if (!valores) return null;
    return {
        valores,
        modos: cargarMapa(datos.modos, { min: -10, max: 10 }) ?? Object.fromEntries(CLAVES_TIRADA.map(c => [c, 0])),
        sinUw: cargarMapa(datos.sinUw, { min: 0 }),
        conUw: cargarMapa(datos.conUw, { min: 0 })
    };
}
