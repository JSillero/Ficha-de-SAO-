// scripts/preferencias.js
// Preferencias de este navegador (no van en el personaje): cómo se ven los nombres largos de la cabecera y las letras
// A, B de los nombres repetidos. Las cambia la ventana Configuración (interfazConfiguracion.js). Sin DOM.

const CLAVE = "fichaSAO.preferencias";

/* Modos para los nombres que no caben en su fila de la cabecera (ajustarNombresHud de interfazOnline.js) */
export const MODOS_NOMBRE = [
    { clave: "desplazar", etiqueta: "Desplazar el nombre", ejemplo: "Si no cabe, el nombre se mueve de lado a lado para leerlo entero." },
    { clave: "iniciales", etiqueta: "Iniciales del principio común", ejemplo: "Lo que comparten varios se reduce a iniciales: «C.A. de brasa»." },
    { clave: "medio", etiqueta: "Cortar por el medio", ejemplo: "Se ve el principio y el final: «Cucar…de brasa»." }
];

const POR_DEFECTO = { nombresLargos: "medio", letrasRepetidos: true };

const preferencias = { ...POR_DEFECTO };
try {
    const leidas = JSON.parse(localStorage.getItem(CLAVE) || "{}");
    if (MODOS_NOMBRE.some(m => m.clave === leidas?.nombresLargos)) preferencias.nombresLargos = leidas.nombresLargos;
    if (typeof leidas?.letrasRepetidos === "boolean") preferencias.letrasRepetidos = leidas.letrasRepetidos;
} catch { /* sin almacenamiento o JSON roto: las de por defecto */ }

const oyentes = new Set();

export function getPreferencias() {
    return { ...preferencias };
}

/** Cambia una preferencia (se ignora un valor no válido), la recuerda y avisa a los oyentes */
export function setPreferencia(clave, valor) {
    if (clave === "nombresLargos" && !MODOS_NOMBRE.some(m => m.clave === valor)) return;
    if (clave === "letrasRepetidos") valor = Boolean(valor);
    if (!(clave in POR_DEFECTO) || preferencias[clave] === valor) return;
    preferencias[clave] = valor;
    try { localStorage.setItem(CLAVE, JSON.stringify(preferencias)); } catch { /* sin almacenamiento */ }
    oyentes.forEach(fn => fn(getPreferencias()));
}

export function alCambiarPreferencias(fn) {
    oyentes.add(fn);
}

/** Palabras iniciales que comparten más nombres de la lista (al menos dos; a igualdad, las más largas), o [].
 *  Con «X de brasa», «X de escarcha» y «X lumínica» da «X», no «X de» */
export function prefijoComun(nombres) {
    const palabras = nombres.map(n => String(n ?? "").trim().split(/\s+/).filter(Boolean));
    const empiezaPor = (lista, prefijo) => prefijo.length <= lista.length && prefijo.every((p, i) => lista[i] === p);
    let mejor = [], cuantos = 0;
    for (let a = 0; a < palabras.length; a++) {
        for (let b = a + 1; b < palabras.length; b++) {
            const x = palabras[a], y = palabras[b];
            let i = 0;
            while (i < x.length && i < y.length && x[i] === y[i]) i++;
            if (!i) continue;
            const prefijo = x.slice(0, i);
            const n = palabras.filter(lista => empiezaPor(lista, prefijo)).length;
            if (n > cuantos || (n === cuantos && i > mejor.length)) {
                mejor = prefijo;
                cuantos = n;
            }
        }
    }
    return mejor;
}

/** «Rata 2» → { base: "Rata", numero: 2 }; sin número final, { base: nombre, numero: null }. Es el número que pone
 *  numerarNpc (personajesMaster.js) al meter en la sesión otro NPC con el mismo nombre */
export function separarNumero(nombre) {
    const texto = String(nombre ?? "").trim();
    const m = texto.match(/^(.*\S)\s+(\d+)$/);
    return m && Number(m[2]) > 0 ? { base: m[1], numero: Number(m[2]) } : { base: texto, numero: null };
}

/**
 * Nombre que se ve y letra de cada fila de una lista de la cabecera: filas = [{ clave, nombre, npc }] → Map clave →
 * { nombre, letra }. Sin letras, el nombre tal cual. Con letras:
 * - un NPC numerado («Rata 2») se ve sin el número y con su letra (1 → A, 2 → B…): el número es único en la
 *   sesión, así que el máster y los jugadores ven la misma letra aunque haya alguno oculto;
 * - los que aún se repiten (mismo nombre sin número) reciben las letras libres por orden de clave, así no cambian
 *   al reordenar por iniciativa.
 */
export function nombresVisibles(filas, conLetras = true) {
    const resultado = new Map();
    if (!conLetras) {
        filas.forEach(f => resultado.set(String(f.clave ?? ""), { nombre: String(f.nombre ?? ""), letra: "" }));
        return resultado;
    }
    const grupos = new Map(); // nombre visible → [{ clave, letra }]
    filas.forEach(f => {
        const clave = String(f.clave ?? "");
        const { base, numero } = f.npc ? separarNumero(f.nombre) : { base: String(f.nombre ?? "").trim(), numero: null };
        const entrada = { clave, letra: numero ? letraDe(numero - 1) : "" };
        resultado.set(clave, { nombre: base, letra: entrada.letra });
        if (!grupos.has(base)) grupos.set(base, []);
        grupos.get(base).push(entrada);
    });
    grupos.forEach((entradas, base) => {
        const sinLetra = entradas.filter(e => !e.letra).sort((a, b) => a.clave.localeCompare(b.clave));
        if (!base || entradas.length < 2 || !sinLetra.length) return;
        const usadas = new Set(entradas.map(e => e.letra).filter(Boolean));
        let i = 0;
        sinLetra.forEach(e => {
            while (usadas.has(letraDe(i))) i++;
            const letra = letraDe(i++);
            resultado.set(e.clave, { nombre: base, letra });
        });
    });
    return resultado;
}

/* A…Z, después AA, AB… */
function letraDe(i) {
    let texto = "";
    i += 1;
    while (i > 0) {
        const resto = (i - 1) % 26;
        texto = String.fromCharCode(65 + resto) + texto;
        i = Math.floor((i - 1) / 26);
    }
    return texto;
}
