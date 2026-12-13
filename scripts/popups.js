/* Pop-ups flotantes (#contenedor-popups-dados): cierre automático e historial de la sesión.
 * - "info": se cierra a los 8 s; con el ratón encima no cuenta, y al salir vuelve a empezar.
 * - "tirada": se queda mientras haya 2 o menos; las que sobran (las más antiguas) se cierran a los 8 s.
 * Se cierran pulsando cualquier parte que no sea un bloque que hace algo (la X se ilumina para avisar, tiradas.css); en
 * pantallas táctiles, solo con la X.
 * Espera: al salir un pop-up con algo que pulsar, y cada vez que la pila se mueve bajo el dedo, los clics no cuentan
 * durante ESPERA_MS (setSinEspera: en modo máster no hay).
 * El historial solo vive en memoria: no se guarda en el JSON del personaje. */

export const DURACION_POPUP_MS = 8000;
/* Tiradas que se quedan en pantalla sin cerrarse solas */
const TIRADAS_FIJAS = 2;
const MAX_HISTORIAL = 200;
export const ESPERA_MS = 200;
/* Partes que hacen algo al pulsarlas (las pone eventos.js) */
const PULSABLES = ".aplicable, .btn-consumir-oferta:not(:disabled)";

let sinEspera = () => false;
/** fn() => true si los pop-ups se pueden pulsar nada más salir */
export function setSinEspera(fn) {
    sinEspera = fn;
}
const soloTactil = () => window.matchMedia("(hover: none)").matches;

const historial = [];
const temporizadores = new WeakMap();
const esperas = new WeakMap(); // pop-up → temporizador de su espera
/* Pop-ups que deben cerrarse solos (y reanudan la cuenta al quitar el ratón) */
const conCuenta = new WeakSet();

/**
 * Muestra un pop-up ya montado y lo apunta en el historial.
 * @param {HTMLElement} popup
 * @param {{ titulo?: string, tipo?: "tirada" | "info", evento?: object }} opciones
 *   evento: el JSON del pop-up si es compartible (eventos.js); se guarda en el historial
 */
export function mostrarPopup(popup, { titulo = "", tipo = "info", evento = null } = {}) {
    const contenedor = document.getElementById("contenedor-popups-dados");
    if (!contenedor) return;
    popup.dataset.tipo = tipo;
    // Durante la espera no llega ningún clic ni tecla a sus partes (fase de captura)
    const parar = (e) => {
        if (!esperas.has(popup) || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        e.stopImmediatePropagation();
    };
    popup.addEventListener("click", parar, true);
    popup.addEventListener("keydown", parar, true);
    popup.addEventListener("click", () => { if (!soloTactil()) cerrarPopup(popup); });
    popup.addEventListener("mouseenter", () => pararCuenta(popup));
    popup.addEventListener("mouseleave", () => { if (conCuenta.has(popup)) iniciarCuenta(popup); });
    historial.push({ hora: new Date(), tipo, titulo, html: popup.innerHTML, clases: popup.className, evento });
    // Después de apuntarlo en el historial, que no lleva X
    popup.insertAdjacentHTML("afterbegin", `<button type="button" class="popup-cerrar" title="Cerrar" aria-label="Cerrar aviso">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg></button>`);
    popup.querySelector(".popup-cerrar").addEventListener("click", (e) => {
        e.stopPropagation(); // en modo máster, pulsar el pop-up puede abrir la dificultad
        cerrarPopup(popup);
    });
    contenedor.appendChild(popup);
    empezarEspera(popup);
    if (historial.length > MAX_HISTORIAL) historial.splice(0, historial.length - MAX_HISTORIAL);
    document.dispatchEvent(new CustomEvent("historialpopups"));

    if (tipo === "tirada") revisarTiradas();
    else programarCierre(popup);
}

function empezarEspera(popup) {
    if (sinEspera() || !popup.querySelector(PULSABLES)) return;
    clearTimeout(esperas.get(popup));
    popup.classList.add("en-espera");
    esperas.set(popup, setTimeout(() => {
        esperas.delete(popup);
        popup.classList.remove("en-espera");
    }, ESPERA_MS));
}

function programarCierre(popup) {
    conCuenta.add(popup);
    if (!popup.matches(":hover")) iniciarCuenta(popup);
}

function iniciarCuenta(popup) {
    pararCuenta(popup);
    temporizadores.set(popup, setTimeout(() => cerrarPopup(popup), DURACION_POPUP_MS));
}

function pararCuenta(popup) {
    clearTimeout(temporizadores.get(popup));
    temporizadores.delete(popup);
}

/* Todas las tiradas menos las más nuevas llevan cuenta atrás; las que vuelven a ser de las
 * más nuevas (porque se ha cerrado otra) dejan de contar */
function revisarTiradas() {
    const tiradas = [...document.querySelectorAll('#contenedor-popups-dados .popup-dado[data-tipo="tirada"]:not(.fade-out)')];
    const sobran = Math.max(0, tiradas.length - TIRADAS_FIJAS);
    tiradas.forEach((popup, i) => {
        if (i < sobran) {
            if (!conCuenta.has(popup)) programarCierre(popup);
        } else {
            conCuenta.delete(popup);
            pararCuenta(popup);
        }
    });
}

export function cerrarPopup(popup) {
    if (popup.classList.contains("fade-out")) return;
    pararCuenta(popup);
    conCuenta.delete(popup);
    popup.classList.add("fade-out");
    if (popup.dataset.tipo === "tirada") revisarTiradas();
    // fade-out es una transición; el setTimeout cubre el caso en que no salte transitionend
    const quitar = () => {
        if (!popup.isConnected) return;
        // Los que están encima bajan a su sitio: vuelven a esperar
        let encima = popup.nextElementSibling;
        popup.remove();
        for (; encima; encima = encima.nextElementSibling) empezarEspera(encima);
    };
    // Solo su propio desvanecido: las transiciones de dentro (la X, los bloques) también burbujean
    popup.addEventListener("transitionend", (e) => { if (e.target === popup && e.propertyName === "opacity") quitar(); });
    setTimeout(quitar, 400);
}

/* Entradas del historial, de más antigua a más nueva */
export function getHistorialPopups() {
    return historial.slice();
}

export function vaciarHistorialPopups() {
    historial.length = 0;
    document.dispatchEvent(new CustomEvent("historialpopups"));
}
