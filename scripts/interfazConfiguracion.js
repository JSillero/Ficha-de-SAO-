// scripts/interfazConfiguracion.js
// Ventana Configuración (#modalConfiguracion, menú de opciones): volumen de cada tipo de sonido (sonidos.js) y cómo
// se ven los nombres largos de la cabecera y las letras de los repetidos (preferencias.js). Son preferencias de este
// navegador, no del personaje: se aplican al momento y Aceptar solo cierra.

import { CATEGORIAS_SONIDO, getVolumen, setVolumen, probarCategoria } from "./sonidos.js";
import { MODOS_NOMBRE, getPreferencias, setPreferencia } from "./preferencias.js";
import { escaparHtml } from "./html.js";
import { crearFichas, pintarIconos } from "./formularioSao.js";

const el = (id) => document.getElementById(id);
let sincronizarModo = null;

export function inicializarConfiguracion() {
    const ventana = el("modalConfiguracion");
    if (!ventana) return;

    // Volumen: un deslizador por categoría (mismas clases que los % de la dificultad)
    const deslizadores = el("deslizadoresVolumen");
    deslizadores.innerHTML = CATEGORIAS_SONIDO.map(c => `
        <label class="deslizador-dificultad">
            <span class="nombre">${escaparHtml(c.etiqueta)}</span>
            <input type="range" min="0" max="100" step="5" data-volumen="${c.clave}" aria-label="Volumen de ${escaparHtml(c.etiqueta.toLowerCase())}">
            <span class="pct" data-volumen-texto="${c.clave}"></span>
        </label>`).join("");
    deslizadores.addEventListener("input", (e) => {
        const categoria = e.target.dataset?.volumen;
        if (!categoria) return;
        setVolumen(categoria, e.target.value);
        pintarVolumenes();
    });
    // Al soltar, suena el ejemplo de esa categoría con el volumen nuevo
    deslizadores.addEventListener("change", (e) => {
        if (e.target.dataset?.volumen) probarCategoria(e.target.dataset.volumen);
    });

    // Nombres largos: fichas sobre un select oculto
    const select = el("modoNombresHud");
    select.innerHTML = MODOS_NOMBRE.map(m => `<option value="${m.clave}">${escaparHtml(m.etiqueta)}</option>`).join("");
    sincronizarModo = crearFichas(select);
    select.addEventListener("change", () => {
        setPreferencia("nombresLargos", select.value);
        pintarExplicacion();
    });

    el("letrasRepetidosHud").addEventListener("change", (e) => setPreferencia("letrasRepetidos", e.target.checked));
    pintarIconos(ventana);
}

function pintarVolumenes() {
    CATEGORIAS_SONIDO.forEach(({ clave }) => {
        const valor = getVolumen(clave);
        const input = document.querySelector(`#deslizadoresVolumen [data-volumen="${clave}"]`);
        if (input && Number(input.value) !== valor) input.value = String(valor);
        const texto = document.querySelector(`#deslizadoresVolumen [data-volumen-texto="${clave}"]`);
        if (texto) texto.textContent = `${valor} %`;
    });
}

function pintarExplicacion() {
    const modo = MODOS_NOMBRE.find(m => m.clave === getPreferencias().nombresLargos);
    el("explicacionNombresHud").textContent = modo?.ejemplo ?? "";
}

export function abrirConfiguracion() {
    const ventana = el("modalConfiguracion");
    if (!ventana) return;
    const { nombresLargos, letrasRepetidos } = getPreferencias();
    pintarVolumenes();
    el("modoNombresHud").value = nombresLargos;
    sincronizarModo?.();
    pintarExplicacion();
    el("letrasRepetidosHud").checked = letrasRepetidos;
    ventana.dataset.sinSonidoAbrir = "1"; // ya ha sonado el click del menú
    bootstrap.Modal.getOrCreateInstance(ventana).show();
}
