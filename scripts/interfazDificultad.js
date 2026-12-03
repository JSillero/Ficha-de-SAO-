/* Dificultad de las tiradas de habilidad (solo modo máster; reglas sin DOM en dificultad.js).
 *
 * #modalDificultad: se abre al pulsar el pop-up de una tirada de habilidad (setAlPulsarTiradaHabilidad de eventos.js).
 *   Quién tira y el total, el piso (el de la sala, que se cambia aquí con − / + y se escribe en Firebase al cerrar) y la escalera de las 6 dificultades:
 *   cada tramo acaba en su valor (a la derecha), verde hasta donde llega la tirada y rojo el resto, con una marca en el
 *   total; si iguala o supera Casi imposible, toda la barra en arcoíris. No
 *   envía nada: el máster lo dice en voz alta. Es .ventana-master (funciona en modo lectura).
 * #modalConfigDificultad (Opciones → Máster → Dificultad de tiradas…): un % por habilidad con deslizadores, piso de
 *   ejemplo y la tabla habilidades × dificultades, que cambia en tiempo real. Se guarda en local al aceptar
 *   (fichaSAO.dificultadMaster). El botón "Personajes" de la cabecera abre un panel aparte (otra columna, como el de
 *   protagonistas del perfil del máster) con los personajes de la sala que no son NPC: habilidad + característica,
 *   ventajas y tirada media de cada uno, con las filas niveladas con la tabla (subgrid) y fichas Con / Sin Underworld.
 *
 * Piso: en una sala, el del documento de la sala (servicio.js: getPisoSala / cambiarPisoSala); sin sala, en local
 * (fichaSAO.pisoMaster).
 * ctx (inicializarDificultad, desde interfaz.js): personajes() → personajesDificultad de interfazMaster.js;
 *   haySala(), pisoSala(), cambiarPisoSala(piso) (promesa), alCambiarPisoSala(cb), aviso(titulo, lineas). */
import { escaparHtml } from "./html.js";
import { reproducir } from "./sonidos.js";
import { setAlPulsarTiradaHabilidad } from "./eventos.js";
import { mejorarNumero, actualizarPaso, pintarIconos } from "./formularioSao.js";
import { textoRangoPiso } from "./pisos.js";
import {
    DIFICULTADES, HABILIDADES_TIRADA, PORCENTAJES_POR_DEFECTO, CARACTERISTICA_HABILIDAD, ABREVIATURA_CARACTERISTICA,
    ETIQUETA_CARACTERISTICA, CARACTERISTICA_MEDIA, CARACTERISTICA_ALTA, cargarConfigDificultad, tablaDificultad,
    dificultadAlcanzada, posicionEscalera, tiradaMedia, esHabilidadTirada, etiquetaHabilidad, pisoValido
} from "./dificultad.js";

const CLAVE_CONFIG = "fichaSAO.dificultadMaster";
const CLAVE_PISO_LOCAL = "fichaSAO.pisoMaster";
const CLAVE_PANEL = "fichaSAO.panelPersonajesDificultad";

let ctx = null;
const el = (id) => document.getElementById(id);
const modal = (id) => bootstrap.Modal.getOrCreateInstance(el(id));

function leerLocal(clave) {
    try { return localStorage.getItem(clave); } catch { return null; }
}
function escribirLocal(clave, valor) {
    try { localStorage.setItem(clave, valor); } catch { /* sin almacenamiento */ }
}

/* % guardados (los de por defecto si no hay) */
export function configDificultad() {
    try {
        return cargarConfigDificultad(JSON.parse(leerLocal(CLAVE_CONFIG) ?? "null"));
    } catch {
        return cargarConfigDificultad(null);
    }
}

/* Piso actual: el de la sala o, sin sala, el local */
function pisoActual() {
    if (ctx.haySala()) return pisoValido(ctx.pisoSala());
    return pisoValido(leerLocal(CLAVE_PISO_LOCAL) ?? 1);
}

/* En una sala, el piso que se cambia en la ventana de la tirada solo se apunta: se escribe en Firebase una sola vez,
   al cerrarla (enviarPisoPendiente), y solo si es distinto del de la sala */
let pisoPendiente = null;
function cambiarPiso(piso) {
    const p = pisoValido(piso);
    if (!ctx.haySala()) {
        escribirLocal(CLAVE_PISO_LOCAL, String(p));
        return;
    }
    pisoPendiente = p;
}
function enviarPisoPendiente() {
    const destino = pisoPendiente;
    pisoPendiente = null;
    if (destino === null || !ctx.haySala() || destino === pisoValido(ctx.pisoSala())) return;
    ctx.cambiarPisoSala(destino).catch(error => {
        console.warn("No se pudo cambiar el piso de la sala:", error);
        ctx.aviso("Piso de la sala", ["No se ha podido guardar el piso en la sala."]);
    });
}
/* El piso que se ve: el que se está escribiendo, si hay */
const pisoVisible = () => pisoPendiente ?? pisoActual();

/* Ventana de la tirada _______________________________________________________________ */

let tirada = null; // { personaje, habilidad, total, detalle }

function abrirTirada(evento) {
    const datos = evento?.datos ?? {};
    if (!esHabilidadTirada(datos.habilidad)) return;
    tirada = {
        personaje: String(evento.personaje ?? "").trim().slice(0, 60) || "Personaje",
        habilidad: datos.habilidad,
        total: Math.trunc(Number(datos.total)) || 0,
        habilidadValor: Math.trunc(Number(datos.valorHabilidad)) || 0,
        caracteristicaValor: Math.trunc(Number(datos.valorCaracteristica)) || 0
    };
    pintarTirada();
    modal("modalDificultad").show();
}

function pintarTirada() {
    if (!tirada) return;
    const piso = pisoVisible();
    const tabla = tablaDificultad(piso, tirada.habilidad, configDificultad());
    const caract = CARACTERISTICA_HABILIDAD[tirada.habilidad];
    const nombreHab = etiquetaHabilidad(tirada.habilidad);
    el("quienDificultad").textContent = `${tirada.personaje} · ${nombreHab}`;
    el("detalleDificultad").textContent = `${nombreHab} ${tirada.habilidadValor} + ${ETIQUETA_CARACTERISTICA[caract]} ${tirada.caracteristicaValor}`;
    el("totalDificultad").textContent = tirada.total;

    const input = el("pisoDificultad");
    if (document.activeElement !== input) input.value = piso;
    actualizarPaso(input);
    el("rangoPisoDificultad").textContent = `Niveles ${textoRangoPiso(piso)}`;
    el("resumenDificultad").innerHTML = `${escaparHtml(nombreHab)} media <b>${tabla.media}</b> · máximo <b>${tabla.maxHab}</b>
        · característica media <b>${CARACTERISTICA_MEDIA}</b> (${CARACTERISTICA_ALTA} en casi imposible)`;

    const supera = (v) => (tirada.total >= v ? "supera" : "no-supera");
    // Verde hasta donde llega la tirada (relleno), rojo el resto; desde Casi imposible, toda la barra en arcoíris
    const pos = posicionEscalera(tirada.total, tabla.valores) / 100;
    const barra = el("barraDificultad");
    barra.classList.toggle("arcoiris", tirada.total >= tabla.valores[5]);
    barra.style.setProperty("--pos", pos);
    barra.innerHTML = `<div class="relleno-dificultad"></div>` + tabla.filas.map(f =>
        `<div class="escalon-dificultad ${supera(f.valor)}" title="${escaparHtml(f.etiqueta)}: ${f.valor}">${escaparHtml(f.etiqueta)}</div>`).join("");
    el("valoresDificultad").innerHTML = tabla.filas.map(f => `<span>${f.valor}</span>`).join("");
    const marca = el("marcaDificultad");
    marca.style.setProperty("--pos", pos);
    marca.querySelector("b").textContent = tirada.total;
    const alcanzada = dificultadAlcanzada(tirada.total, tabla.valores);
    el("leyendaDificultad").innerHTML = alcanzada < 0 ? "No llega ni a Trivial"
        : `Supera hasta <b>${escaparHtml(DIFICULTADES[alcanzada].etiqueta)}</b>`;
}

/* Ventana de configuración ___________________________________________________________ */

let borrador = null;      // % que se editan (se guardan al aceptar)
let pisoEjemplo = 1;
let conUw = true;
let panelAbierto = false;
let previo = {};          // valores de la tabla, para que brillen los que cambian

export function abrirConfigDificultad() {
    borrador = configDificultad();
    pisoEjemplo = pisoActual();
    panelAbierto = leerLocal(CLAVE_PANEL) === "1";
    previo = {};
    pintarDeslizadores();
    pintarConfig();
    modal("modalConfigDificultad").show();
}

function pintarDeslizadores() {
    el("deslizadoresDificultad").innerHTML = HABILIDADES_TIRADA.map(h => `
        <label class="deslizador-dificultad">
            <span class="nombre">${escaparHtml(h.etiqueta)}</span>
            <input type="range" min="0" max="100" step="1" value="${borrador[h.clave]}" data-pct="${h.clave}"
                aria-label="${escaparHtml(h.etiqueta)}: % del máximo de habilidad">
            <span class="pct" data-pct-texto="${h.clave}">${borrador[h.clave]} %</span>
        </label>`).join("");
}

/* Todo lo que depende de los %, el piso o el panel (no los deslizadores: así no se sustituyen mientras se arrastran) */
function pintarConfig() {
    HABILIDADES_TIRADA.forEach(h => {
        const texto = el("deslizadoresDificultad").querySelector(`[data-pct-texto="${h.clave}"]`);
        if (texto) texto.textContent = `${borrador[h.clave]} %`;
    });
    const input = el("pisoEjemploDificultad");
    if (document.activeElement !== input) input.value = pisoEjemplo;
    actualizarPaso(input);
    const tablas = Object.fromEntries(HABILIDADES_TIRADA.map(h => [h.clave, tablaDificultad(pisoEjemplo, h.clave, borrador)]));
    const { maxHab } = tablas.atletismo;
    el("rangoPisoEjemplo").textContent = `Niveles ${textoRangoPiso(pisoEjemplo)}`;
    el("resumenConfigDificultad").innerHTML = `Máximo de habilidad en el piso ${pisoEjemplo}: <b>${maxHab}</b>
        · casi imposible = máximo + ${CARACTERISTICA_ALTA} + 10 + 1`;

    const celda = (id, valor) => {
        const cambia = previo[id] !== undefined && previo[id] !== valor;
        previo[id] = valor;
        return `<td${cambia ? ' class="cambia"' : ""}>${valor}</td>`;
    };
    const filas = HABILIDADES_TIRADA.map(h => {
        const t = tablas[h.clave];
        return `<tr><th scope="row">${escaparHtml(h.etiqueta)}</th>${celda(`${h.clave}-m`, t.media)}${t.valores.map((v, i) => celda(`${h.clave}-${i}`, v)).join("")}</tr>`;
    }).join("");
    el("tablaConfigDificultad").innerHTML = `<table class="tabla-dificultad">
        <thead><tr><th scope="col">Habilidad</th><th scope="col">Media</th>${DIFICULTADES.map(d => `<th scope="col" title="${escaparHtml(d.etiqueta)}">${escaparHtml(d.corta)}</th>`).join("")}</tr></thead>
        <tbody>${filas}</tbody></table>`;

    const ventana = el("modalConfigDificultad");
    ventana.classList.toggle("con-personajes", panelAbierto);
    el("btnPersonajesDificultad").setAttribute("aria-expanded", String(panelAbierto));
    el("panelPersonajesDificultad").hidden = !panelAbierto;
    if (panelAbierto) pintarPanel(tablas);
}

/* Valores de un personaje según Con / Sin Underworld y su marca bajo el nombre */
function valoresDe(p) {
    const hab = p.hab;
    if (conUw) {
        if (!p.uw && hab.conUw) return { valores: hab.conUw, marca: "UW sin habilitar" };
        return { valores: hab.valores, marca: p.uw ? "UW" : "" };
    }
    if (p.uw && hab.sinUw) return { valores: hab.sinUw, marca: "sin UW" };
    return { valores: hab.valores, marca: p.uw ? "UW (sin datos sin UW)" : "" };
}

const cifra = (n) => (Math.round(n * 10) / 10).toLocaleString("es-ES");
function marcaModo(niveles) {
    if (niveles > 0) return `<span class="modo-tirada ventaja" title="Ventaja${niveles > 1 ? ` ×${niveles}` : ""}">▲${niveles > 1 ? niveles : ""}</span>`;
    if (niveles < 0) return `<span class="modo-tirada desventaja" title="Desventaja${niveles < -1 ? ` ×${-niveles}` : ""}">▼${niveles < -1 ? -niveles : ""}</span>`;
    return "";
}

function pintarPanel(tablas) {
    const panel = el("panelPersonajesDificultad");
    const lista = ctx.personajes().filter(p => p.hab);
    const hayUw = lista.some(p => p.uw || p.hab.conUw);
    const fichas = !hayUw ? "" : `<div class="fichas-sao" role="radiogroup" aria-label="Habilidades del Underworld">
            <button type="button" class="ficha-sao" role="radio" data-con-uw="1" aria-checked="${conUw}">Con Underworld</button>
            <button type="button" class="ficha-sao" role="radio" data-con-uw="0" aria-checked="${!conUw}">Sin Underworld</button>
        </div>`;
    const cabecera = `<div class="panel-dificultad-cabecera">
        <h3 class="panel-protagonistas-titulo">Personajes de la sala <small>${lista.length}</small></h3>
        <p class="panel-protagonistas-nota">Habilidad + característica · ≈ tirada media</p>${fichas}</div>`;
    if (!lista.length) {
        panel.innerHTML = `${cabecera}<p class="lista-vacia panel-dificultad-tabla">${ctx.haySala()
            ? "No hay personajes de jugadores con datos (se publican al cambiar su ficha) ni personajes tuyos en la sesión."
            : "No estás en una sala y no tienes personajes en la sesión."}</p>`;
        return;
    }
    const mostrados = lista.map(p => ({ ...p, ...valoresDe(p) }));
    const cab = mostrados.map(p => `<th scope="col" class="${p.conectado ? "" : "desconectado"}" title="${escaparHtml(p.nombre)} (${p.origen === "Máster" ? "tuyo" : p.conectado ? "conectado" : "desconectado"})">
        ${escaparHtml(p.nombre)}<small>LV ${p.nivel}</small>${p.marca ? `<span class="marca-uw">${escaparHtml(p.marca)}</span>` : ""}</th>`).join("");
    const filas = HABILIDADES_TIRADA.map(h => {
        const datos = mostrados.map(p => {
            const valor = Number(p.valores[h.clave]) || 0;
            const niveles = Number(p.hab.modos?.[h.clave]) || 0;
            return { valor, niveles, media: tiradaMedia(valor, niveles) };
        });
        const maximo = Math.max(...datos.map(d => d.valor));
        const valores = tablas[h.clave].valores;
        const celdas = datos.map(d => {
            const alcanzada = dificultadAlcanzada(d.media, valores);
            const titulo = `Tirada media ${cifra(d.media)}: ${alcanzada < 0 ? "no llega a Trivial" : `llega a ${DIFICULTADES[alcanzada].etiqueta}`}`;
            return `<td class="${d.valor === maximo && maximo > 0 && datos.length > 1 ? "maximo" : ""}" title="${escaparHtml(titulo)}">
                <span class="valor-p">${d.valor}${marcaModo(d.niveles)}</span><span class="media-p">≈ ${cifra(d.media)}</span></td>`;
        }).join("");
        const media = (campo) => datos.reduce((s, d) => s + d[campo], 0) / datos.length;
        return `<tr><th scope="row">${escaparHtml(h.etiqueta)} <small>+${ABREVIATURA_CARACTERISTICA[CARACTERISTICA_HABILIDAD[h.clave]]}</small></th>${celdas}
            <td class="media"><span class="valor-p">${cifra(media("valor"))}</span><span class="media-p">≈ ${cifra(media("media"))}</span></td></tr>`;
    }).join("");
    panel.innerHTML = `${cabecera}
        <div class="tabla-protagonistas-marco panel-dificultad-tabla">
            <table class="tabla-protagonistas tabla-dificultad">
                <thead><tr><th scope="col"></th>${cab}<th scope="col" class="media">Media</th></tr></thead>
                <tbody>${filas}</tbody>
            </table>
        </div>
        <p class="panel-protagonistas-nota panel-dificultad-nota">La tirada media suma la media del dado según sus ventajas (▲)
            y desventajas (▼) de modificadores y equipo. En dorado, el más alto de cada fila. Al pasar el ratón, la
            dificultad a la que llega en el piso de ejemplo.</p>`;
}

function guardarConfig() {
    escribirLocal(CLAVE_CONFIG, JSON.stringify(cargarConfigDificultad(borrador)));
    reproducir("click");
    modal("modalConfigDificultad").hide();
    pintarTirada();
}

/* Inicialización _____________________________________________________________________ */

export function inicializarDificultad(contexto) {
    ctx = contexto;
    setAlPulsarTiradaHabilidad(abrirTirada);
    pintarIconos(el("modalDificultad"));
    pintarIconos(el("modalConfigDificultad"));

    // Ventana de la tirada: el piso (el de la sala) con − / +
    const pisoTirada = el("pisoDificultad");
    mejorarNumero(pisoTirada);
    const alCambiarPisoTirada = () => {
        const piso = pisoValido(pisoTirada.value);
        if (pisoTirada.value !== "" && Number(pisoTirada.value) !== piso) pisoTirada.value = piso;
        cambiarPiso(piso);
        pintarTirada();
    };
    pisoTirada.addEventListener("input", () => { if (pisoTirada.value !== "") alCambiarPisoTirada(); });
    pisoTirada.addEventListener("change", alCambiarPisoTirada);
    // El piso cambiado se manda a la sala al cerrar la ventana, no mientras se pulsa
    el("modalDificultad").addEventListener("hidden.bs.modal", enviarPisoPendiente);
    ctx.alCambiarPisoSala?.(() => {
        if (el("modalDificultad").classList.contains("show")) pintarTirada();
    });

    // Configuración
    const pisoCfg = el("pisoEjemploDificultad");
    mejorarNumero(pisoCfg);
    const alCambiarPisoEjemplo = () => {
        pisoEjemplo = pisoValido(pisoCfg.value);
        pintarConfig();
    };
    pisoCfg.addEventListener("input", () => { if (pisoCfg.value !== "") alCambiarPisoEjemplo(); });
    pisoCfg.addEventListener("change", alCambiarPisoEjemplo);
    el("deslizadoresDificultad").addEventListener("input", (e) => {
        const clave = e.target.dataset?.pct;
        if (!clave) return;
        borrador[clave] = Math.min(100, Math.max(0, Math.trunc(Number(e.target.value)) || 0));
        pintarConfig();
    });
    el("btnRestablecerDificultad").addEventListener("click", () => {
        reproducir("click");
        borrador = cargarConfigDificultad({ ...PORCENTAJES_POR_DEFECTO });
        pintarDeslizadores();
        pintarConfig();
    });
    el("btnPersonajesDificultad").addEventListener("click", () => {
        reproducir("click");
        panelAbierto = !panelAbierto;
        escribirLocal(CLAVE_PANEL, panelAbierto ? "1" : "0");
        pintarConfig();
    });
    el("panelPersonajesDificultad").addEventListener("click", (e) => {
        const ficha = e.target.closest("[data-con-uw]");
        if (!ficha) return;
        reproducir("click");
        conUw = ficha.dataset.conUw === "1";
        pintarConfig();
    });
    el("btnGuardarDificultad").addEventListener("click", guardarConfig);
}
