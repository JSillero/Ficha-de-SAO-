// scripts/sonidos.js
// Sonidos de la ficha. Todo pasa por aquí para que el botón de silencio afecte a todos.

/* Nombre → fichero en sfx/. Los que aún no se usan quedan listos para más adelante. */
const SONIDOS = {
    click: "./sfx/click.mp3",           // subir o bajar habilidades
    menuAbrir: "./sfx/menu_open.mp3",   // abrir una ventana (modal)
    menuCerrar: "./sfx/menu_exit.mp3",  // cerrar una ventana (modal)
    linkStart: "./sfx/link_start.mp3",  // cargar una ficha
    vidaBaja: "./sfx/low_life.wav",     // en bucle con la vida por debajo del 15 %
    cristal: "./sfx/cristal.mp3",
    muerte: "./sfx/dead.mp3",
    mensaje: "./sfx/message.mp3",
    notificacion: "./sfx/notificacion.mp3", // pop-up de otro personaje de la sala
    teletransporte: "./sfx/tp.mp3"
};

/* Categorías con volumen propio (ventana Configuración, interfazConfiguracion.js) */
export const CATEGORIAS_SONIDO = [
    { clave: "notificaciones", etiqueta: "Notificaciones", ejemplo: "notificacion" },
    { clave: "salud", etiqueta: "Salud", ejemplo: "muerte" },
    { clave: "interfaz", etiqueta: "Interfaz", ejemplo: "click" }
];
const CATEGORIA_SONIDO = {
    notificacion: "notificaciones", mensaje: "notificaciones", cristal: "notificaciones",
    vidaBaja: "salud", muerte: "salud",
    click: "interfaz", menuAbrir: "interfaz", menuCerrar: "interfaz", linkStart: "interfaz", teletransporte: "interfaz"
};

const CLAVE_SILENCIO = "fichaSAO.silencio";
const CLAVE_VOLUMEN = "fichaSAO.volumen";
const audios = {};
const buclesActivos = new Set();

let silenciado = false;
// Recordar el silencio es solo una comodidad: si el navegador no deja guardar, empieza con sonido
try { silenciado = localStorage.getItem(CLAVE_SILENCIO) === "1"; } catch { /* sin almacenamiento */ }

/* Volumen de cada categoría (0-100); lo que no se pueda leer queda a 100 */
const volumenes = Object.fromEntries(CATEGORIAS_SONIDO.map(c => [c.clave, 100]));
try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE_VOLUMEN) || "{}");
    CATEGORIAS_SONIDO.forEach(({ clave }) => {
        const v = Number(guardados?.[clave]);
        if (Number.isFinite(v)) volumenes[clave] = Math.max(0, Math.min(100, Math.round(v)));
    });
} catch { /* sin almacenamiento o JSON roto */ }

const volumenDe = nombre => (volumenes[CATEGORIA_SONIDO[nombre]] ?? 100) / 100;

function obtenerAudio(nombre) {
    if (!SONIDOS[nombre]) {
        console.warn("Sonido desconocido:", nombre);
        return null;
    }
    if (!audios[nombre]) {
        audios[nombre] = new Audio(SONIDOS[nombre]);
        audios[nombre].preload = "auto";
    }
    return audios[nombre];
}

/* Precarga los sonidos cortos para que no haya retraso en el primer clic */
export function precargarSonidos() {
    ["click", "menuAbrir", "menuCerrar"].forEach(obtenerAudio);
}

function intentarReproducir(audio) {
    audio.play().catch(e => console.warn("El navegador bloqueó el audio (hace falta interactuar con la página antes).", e));
}

/** Reproduce un sonido una vez. Si ya está sonando (clics rápidos), lanza una copia superpuesta. */
export function reproducir(nombre) {
    if (silenciado || volumenDe(nombre) <= 0) return;
    const base = obtenerAudio(nombre);
    if (!base) return;
    const audio = base.paused ? base : base.cloneNode();
    audio.volume = volumenDe(nombre);
    audio.currentTime = 0;
    intentarReproducir(audio);
}

/** Empieza un sonido en bucle (p. ej. vida baja). Se recuerda aunque esté silenciado. */
export function iniciarBucle(nombre) {
    const audio = obtenerAudio(nombre);
    if (!audio) return;
    audio.loop = true;
    audio.volume = volumenDe(nombre);
    buclesActivos.add(nombre);
    if (!silenciado && audio.paused) intentarReproducir(audio);
}

export function pararBucle(nombre) {
    buclesActivos.delete(nombre);
    const audio = audios[nombre];
    if (audio && !audio.paused) audio.pause();
}

export function estaSilenciado() {
    return silenciado;
}

/** Silencia o reactiva todos los sonidos; los bucles activos se pausan y se reanudan. */
export function setSilenciado(valor) {
    silenciado = Boolean(valor);
    try { localStorage.setItem(CLAVE_SILENCIO, silenciado ? "1" : "0"); } catch { /* sin almacenamiento */ }
    buclesActivos.forEach(nombre => {
        const audio = audios[nombre];
        if (!audio) return;
        if (silenciado) audio.pause();
        else if (audio.paused) intentarReproducir(audio);
    });
}

export function getVolumen(categoria) {
    return volumenes[categoria] ?? 100;
}

/** Cambia el volumen de una categoría (0-100); los bucles activos de esa categoría cambian al momento */
export function setVolumen(categoria, valor) {
    if (!(categoria in volumenes)) return;
    volumenes[categoria] = Math.max(0, Math.min(100, Math.round(Number(valor) || 0)));
    try { localStorage.setItem(CLAVE_VOLUMEN, JSON.stringify(volumenes)); } catch { /* sin almacenamiento */ }
    buclesActivos.forEach(nombre => {
        if (audios[nombre]) audios[nombre].volume = volumenDe(nombre);
    });
}

/** Suena el sonido de ejemplo de una categoría (al soltar su deslizador) */
export function probarCategoria(categoria) {
    const cat = CATEGORIAS_SONIDO.find(c => c.clave === categoria);
    if (cat) reproducir(cat.ejemplo);
}
