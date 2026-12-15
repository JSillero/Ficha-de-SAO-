/* Biblioteca de campañas del máster: ventana #modalBiblioteca (reglas en biblioteca.js; campañas en campanas.js).
 * Columnas: General (siempre) y hasta MAX_COLUMNAS campañas a la vez (fichas de arriba); pestañas NPC / Objetos /
 * Artes. Arrastrar una fila a otra columna la mueve; con Ctrl o la ficha «Copiar», la copia. El ojo de las filas de
 * General despliega «Oculta en…». Cabecera de cada columna: exportar, renombrar y borrar (solo vacías). Todo es un
 * borrador hasta Guardar (deshacer con el botón o Ctrl+Z); cerrar con cambios pregunta.
 * Se abre desde Opciones → Máster → Biblioteca y con el botón Biblioteca del compendio de NPC y de los objetos comunes.
 * ctx (inicializarBiblioteca, desde interfaz.js): crearVentanaHija, confirmar, aviso, fijas() (data/artes.json),
 *   artesSala() (las del catálogo de la sala), iconoObjeto(objeto), trasGuardar({ npc, objetos }) (repinta y sube),
 *   quitarArtesSala(ids). */
import * as B from "./biblioteca.js";
import { GENERAL, getCampanaActual } from "./campanas.js";
import { leerFichero } from "./paqueteMaster.js";
import { iconoSao } from "./iconos.js";
import { escaparHtml } from "./html.js";
import { reproducir } from "./sonidos.js";
import { prepararFormularioSao, mejorarNumero, actualizarPaso } from "./formularioSao.js";
import { sincronizarObjetosComunes } from "./interfazCompendioObjetos.js";
import { sincronizarCompendioNpc } from "./interfazMaster.js";
import { refrescarCampanaSala } from "./interfazCampanas.js";

let ctx = null;
let borrador = null;
let permitirCerrar = false;
let copiar = false;
let editando = null; // campaña que se está renombrando
const abiertos = new Set(); // filas de General con «Oculta en…» desplegado
const CLAVE_PREFS = "fichaSAO.biblioteca";
const ESPERA_TACTIL_MS = 350;
const el = (id) => document.getElementById(id);
const ventana = () => el("modalBiblioteca");
const modal = () => bootstrap.Modal.getOrCreateInstance(ventana());
let abierta = false; // ya ha terminado de abrirse (Bootstrap ignora hide() mientras se abre)
/* Cierra la ventana sin preguntar; si aún se está abriendo, al terminar */
function cerrarSinPreguntar() {
    permitirCerrar = true;
    if (abierta) modal().hide();
    else ventana().addEventListener("shown.bs.modal", () => modal().hide(), { once: true });
}
/* Columnas que bajan con la rueda (como las tarjetas del inventario rápido): cada una es sticky con top = lo que le
   sobra respecto a lo que se ve (0 si cabe, negativo si es más alta). La que ya se ha visto entera baja con las demás
   y su cabecera queda a la vista para soltar en ella */
const MARGEN_TOPE = 8;
function ajustarTopes() {
    const cuerpo = ventana().querySelector(".modal-body");
    const visible = cuerpo.clientHeight - MARGEN_TOPE;
    el("bibColumnas").querySelectorAll(".bib-columna").forEach(col => {
        col.style.setProperty("--tope", `${Math.min(0, visible - col.offsetHeight)}px`);
    });
}
const observadorColumnas = new ResizeObserver(() => ajustarTopes());
let hijaExportar = null;
let hijaImportar = null;

/* Preferencias: columnas a la vista, pestaña, filtros de cada pestaña (tipo, subtipo y piso) y grupos plegados
   (por pestaña, piso y tipo: iguales en todas las columnas) */
const filtroVacio = () => ({ tipo: "todo", subtipo: "todo", piso: 0 });
function leerFiltro(f) {
    const piso = Math.trunc(Number(f?.piso));
    return { tipo: typeof f?.tipo === "string" ? f.tipo : "todo", subtipo: typeof f?.subtipo === "string" ? f.subtipo : "todo",
        piso: piso >= 1 && piso <= 100 ? piso : 0 };
}
function leerPrefs() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(CLAVE_PREFS)); } catch { /* sin almacenamiento o dañado */ }
    return {
        visibles: Array.isArray(p?.visibles) ? p.visibles.map(String) : [],
        tipo: B.TIPOS[p?.tipo] ? p.tipo : "npc",
        filtros: Object.fromEntries(Object.keys(B.TIPOS).map(t => [t, leerFiltro(p?.filtros?.[t])])),
        plegados: Array.isArray(p?.plegados) ? p.plegados.map(String).slice(0, 300) : []
    };
}
const prefs = leerPrefs();
function guardarPrefs() {
    try { localStorage.setItem(CLAVE_PREFS, JSON.stringify(prefs)); } catch { /* sin almacenamiento */ }
}

/* Pintar ___________________________________________________________________________ */

function iconoEntrada(e) {
    if (e.tipo === "npc") return "compendio";
    if (e.tipo === "artes") return e.datos.arte.tipo === "pasiva" ? "artePasiva" : "arteActiva";
    try { return ctx.iconoObjeto(JSON.parse(e.datos.json)); } catch { return "inventario"; }
}

function filaEntrada(e, columna) {
    const campanas = B.listaCampanas(borrador);
    const enGeneral = columna === GENERAL;
    const ocultas = e.ocultaEn.filter(c => campanas.some(x => x.id === c));
    const ojo = enGeneral && campanas.length
        ? `<button type="button" class="btn-objeto" data-accion="ojo" aria-expanded="${abiertos.has(e.id)}"
            title="${escaparHtml(ocultas.length ? `Oculta en ${ocultas.map(c => B.nombre(borrador, c)).join(", ")}` : "Se ve en todas las campañas")}"
            aria-label="Oculta en campañas">${iconoSao(ocultas.length ? "ocultar" : "ver")}</button>`
        : "";
    const titulo = e.fija ? "Arte fija del catálogo: siempre en General" : "Arrastra para mover; con Ctrl, copiar";
    const subtipo = e.tipo === "objetos" ? B.clasificar(e).subtipo?.etiqueta : "";
    const marcas = [
        subtipo,
        e.fija ? "Fija" : "",
        e.autor ? `De ${e.autor}` : "",
        e.tipo === "objetos" && e.datos.oculto ? "Oculto" : ""
    ].filter(Boolean).map(m => `<span class="objeto-cantidad">${escaparHtml(m)}</span>`).join("");
    const desplegable = enGeneral && abiertos.has(e.id)
        ? `<div class="fichas-sao bib-oculta" data-id="${escaparHtml(e.id)}" aria-label="Se ve en">${campanas.map(c => {
            const oculta = e.ocultaEn.includes(c.id);
            return `<button type="button" class="ficha-sao" role="switch" data-accion="oculta" data-campana="${escaparHtml(c.id)}"
                aria-checked="${!oculta}" title="${escaparHtml(oculta ? `Oculta en ${c.nombre}: pulsa para mostrar` : `Se ve en ${c.nombre}: pulsa para ocultar`)}">${escaparHtml(c.nombre)}</button>`;
        }).join("")}</div>`
        : "";
    return `<div class="fila-objeto fila-biblioteca${e.fija ? " fija" : ""}" data-id="${escaparHtml(e.id)}" title="${titulo}">
            <span class="objeto-icono">${iconoSao(iconoEntrada(e))}</span>
            <div class="objeto-info"><div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(e.nombre)}</span>${marcas}</div></div>
            <div class="objeto-acciones">${ojo}</div>
        </div>${desplegable}`;
}

function cabeceraColumna(campana) {
    const boton = (accion, icono, titulo, motivo = "") => `<button type="button" class="btn-objeto" data-accion="${accion}"
        title="${escaparHtml(motivo || titulo)}" aria-label="${escaparHtml(motivo || titulo)}" ${motivo ? "disabled" : ""}>${iconoSao(icono)}</button>`;
    const exportar = boton("exportar", "guardar", campana === GENERAL ? "Exportar General" : "Exportar la campaña");
    if (campana === GENERAL) {
        return `<div class="ir-cabecera"><span class="ir-titulo">General</span><span class="ir-fuente">En todas las campañas</span>
            <span class="bib-acciones">${exportar}</span></div>`;
    }
    if (editando === campana) {
        return `<div class="ir-cabecera"><input type="text" class="bib-renombrar" maxlength="60" value="${escaparHtml(B.nombre(borrador, campana))}"
            aria-label="Nombre de la campaña"></div>`;
    }
    const n = B.contenido(borrador, campana);
    const actual = campana === getCampanaActual() ? " · esta sala" : "";
    return `<div class="ir-cabecera"><span class="ir-titulo">${escaparHtml(B.nombre(borrador, campana))}</span>
        <span class="ir-fuente">${n} entrada${n === 1 ? "" : "s"}${actual}</span>
        <span class="bib-acciones">${exportar}${boton("renombrar", "editar", "Renombrar")}${boton("borrar", "descartar", "Borrar la campaña", B.motivoBorrar(borrador, campana) ?? "")}</span></div>`;
}

/* Filtros de la pestaña (fichas de tipo y subtipo con los que hay en las columnas a la vista; el piso es un campo fijo
   del HTML para no perder el foco al escribir). Devuelve el filtro, corregido si lo elegido ya no está */
function pintarFiltros(entradas) {
    const f = prefs.filtros[prefs.tipo];
    const tipos = B.tiposPresentes(entradas);
    if (f.tipo !== "todo" && !tipos.some(t => t.clave === f.tipo)) Object.assign(f, { tipo: "todo", subtipo: "todo" });
    const elegido = tipos.find(t => t.clave === f.tipo);
    if (f.subtipo !== "todo" && !elegido?.subtipos.some(s => s.clave === f.subtipo)) f.subtipo = "todo";
    const ficha = (filtro, clave, texto, n) => `<button type="button" class="ficha-sao" role="radio" data-accion="filtro"
        data-filtro="${filtro}" data-valor="${escaparHtml(clave)}" aria-checked="${f[filtro] === clave}">${escaparHtml(texto)} (${n})</button>`;
    el("bibFiltroTipo").innerHTML = ficha("tipo", "todo", "Todo", entradas.length)
        + tipos.map(t => ficha("tipo", t.clave, t.etiqueta, t.n)).join("");
    const subtipos = elegido?.subtipos ?? [];
    el("bibFiltroSubtipo").hidden = subtipos.length < 2;
    el("bibFiltroSubtipo").innerHTML = subtipos.length < 2 ? ""
        : ficha("subtipo", "todo", `Todo ${elegido.etiqueta.toLowerCase()}`, elegido.n) + subtipos.map(s => ficha("subtipo", s.clave, s.etiqueta, s.n)).join("");
    const piso = el("bibPisoFiltro");
    if (document.activeElement !== piso) piso.value = String(f.piso);
    el("formBiblioteca").querySelector('label[for="bibPisoFiltro"]').textContent = f.piso ? "Piso" : "Todos los pisos";
    actualizarPaso(piso);
    return f;
}

/* Grupos plegables de una columna: piso y, dentro, tipo; cada uno por nombre */
const clavePlegado = (...partes) => [prefs.tipo, ...partes].join("|");
function grupo(clave, titulo, n, contenido, clase) {
    const abierto = !prefs.plegados.includes(clave);
    return `<details class="ir-seccion ${clase}" data-plegable="${escaparHtml(clave)}"${abierto ? " open" : ""}>
        <summary>${escaparHtml(titulo)} <span class="contador-objetos">(${n})</span></summary>${contenido}</details>`;
}
function htmlGrupos(entradas, campana) {
    return B.agrupar(entradas).map(({ piso, n, tipos }) => {
        const p = piso ?? "sin";
        return grupo(clavePlegado(`p${p}`), piso ? `Piso ${piso}` : "Sin piso", n, tipos.map(t =>
            grupo(clavePlegado(`p${p}`, t.clave), t.etiqueta, t.entradas.length,
                `<div class="lista-objetos">${t.entradas.map(e => filaEntrada(e, campana)).join("")}</div>`, "bib-tipo")).join(""), "bib-piso");
    }).join("");
}

function pintar() {
    if (!borrador) return;
    const campanas = B.listaCampanas(borrador);
    prefs.visibles = prefs.visibles.filter(id => campanas.some(c => c.id === id)).slice(0, B.MAX_COLUMNAS);
    el("bibCampanas").innerHTML = `<button type="button" class="ficha-sao" aria-checked="true" disabled title="General se ve siempre">General</button>`
        + campanas.map(c => {
            const visible = prefs.visibles.includes(c.id);
            const lleno = !visible && prefs.visibles.length >= B.MAX_COLUMNAS;
            return `<button type="button" class="ficha-sao" role="switch" data-accion="ver" data-campana="${escaparHtml(c.id)}" aria-checked="${visible}"
                ${lleno ? `disabled title="Como mucho ${B.MAX_COLUMNAS} campañas a la vez"` : ""}>${escaparHtml(c.nombre)}</button>`;
        }).join("")
        + `<button type="button" class="ficha-sao" data-accion="nueva">+ Campaña</button>`
        + `<button type="button" class="ficha-sao" data-accion="importar">Importar campaña</button>`;
    el("bibTipos").innerHTML = Object.entries(B.TIPOS).map(([clave, { etiqueta, icono }]) =>
        `<button type="button" class="ficha-sao" role="radio" data-accion="tipo" data-tipo="${clave}" aria-checked="${prefs.tipo === clave}">
            <span class="ficha-icono">${iconoSao(icono)}</span><span>${etiqueta}</span></button>`).join("");
    el("bibCopiar").setAttribute("aria-checked", String(copiar));
    const columnas = [GENERAL, ...prefs.visibles];
    el("bibColumnas").dataset.paneles = String(columnas.length);
    el("dialogoBiblioteca").dataset.paneles = String(columnas.length);
    const porColumna = new Map(columnas.map(c => [c, B.columna(borrador, prefs.tipo, c)]));
    const filtro = pintarFiltros([...porColumna.values()].flat());
    el("bibColumnas").innerHTML = columnas.map(campana => {
        const lista = porColumna.get(campana);
        const filtradas = lista.filter(e => B.pasaFiltro(e, filtro));
        const soltar = `Suelta aquí para ${campana === GENERAL ? "que salga en todas las campañas" : "añadirla a esta campaña"}.`;
        const vacia = `<p class="lista-vacia">${lista.length ? "Nada con estos filtros." : "Vacía."} ${soltar}</p>`;
        return `<section class="ir-tarjeta bib-columna" data-campana="${escaparHtml(campana)}">
            ${cabeceraColumna(campana)}
            ${filtradas.length ? htmlGrupos(filtradas, campana) : vacia}
        </section>`;
    }).join("");
    el("bibColumnas").querySelectorAll(".bib-columna").forEach(col => observadorColumnas.observe(col));
    ajustarTopes();
    el("btnDeshacerBiblioteca").disabled = !borrador.pila.length;
    ponerPista("");
    const renombrar = el("bibColumnas").querySelector(".bib-renombrar");
    if (renombrar) {
        renombrar.focus();
        renombrar.select();
    }
}

function ponerPista(texto) {
    const cambios = B.hayCambios(borrador) ? " Hay cambios sin guardar." : "";
    el("bibPista").textContent = texto || `${copiar ? "Soltar copia la entrada (otra independiente)." : "Soltar mueve la entrada; con Ctrl, o con «Copiar», se copia."} En táctil, mantén pulsado.${cambios}`;
}

/* Acciones _________________________________________________________________________ */

function cambio(texto) {
    reproducir("click");
    pintar();
    if (texto) ponerPista(texto);
}

function terminarRenombrar(guardar) {
    const campana = editando;
    if (!campana) return;
    const input = el("bibColumnas").querySelector(".bib-renombrar");
    editando = null;
    const motivo = guardar && input ? B.renombrar(borrador, campana, input.value) : null;
    pintar();
    if (motivo) ponerPista(motivo);
}

async function alClic(e) {
    const boton = e.target.closest("button[data-accion]");
    if (!boton || boton.disabled) return;
    const { accion } = boton.dataset;
    const campanaColumna = boton.closest("[data-campana]")?.dataset.campana;
    if (accion === "ver") {
        const id = boton.dataset.campana;
        prefs.visibles = prefs.visibles.includes(id) ? prefs.visibles.filter(c => c !== id) : [...prefs.visibles, id];
        guardarPrefs();
        return cambio();
    }
    if (accion === "filtro") {
        const f = prefs.filtros[prefs.tipo];
        f[boton.dataset.filtro] = boton.dataset.valor;
        if (boton.dataset.filtro === "tipo") f.subtipo = "todo";
        guardarPrefs();
        return pintar();
    }
    if (accion === "tipo") {
        prefs.tipo = boton.dataset.tipo;
        guardarPrefs();
        return cambio();
    }
    if (accion === "nueva") {
        const campana = B.nuevaCampana(borrador);
        prefs.visibles = [...prefs.visibles.slice(-(B.MAX_COLUMNAS - 1)), campana.id];
        editando = campana.id;
        return cambio();
    }
    if (accion === "importar") {
        reproducir("click");
        return el("fileBibliotecaCampana").click();
    }
    if (accion === "ojo") {
        const id = boton.closest("[data-id]").dataset.id;
        if (abiertos.has(id)) abiertos.delete(id); else abiertos.add(id);
        return cambio();
    }
    if (accion === "oculta") {
        B.alternarOculta(borrador, boton.closest("[data-id]").dataset.id, boton.dataset.campana);
        return cambio();
    }
    if (accion === "exportar") return abrirExportar(campanaColumna);
    if (accion === "renombrar") {
        editando = campanaColumna;
        return cambio();
    }
    if (accion === "borrar") {
        reproducir("click");
        const nombre = B.nombre(borrador, campanaColumna);
        const ok = await ctx.confirmar({ titulo: "Borrar campaña",
            texto: `¿Borrar ${nombre}? Está vacía. Las salas que la usaban pasan a una campaña con su nombre al entrar en ellas. Se aplica al guardar.` });
        if (ok && B.borrarCampana(borrador, campanaColumna)) cambio(`${nombre} borrada: se aplica al guardar.`);
    }
}

function deshacerUno() {
    if (!B.deshacer(borrador)) return;
    editando = null;
    cambio("Deshecho.");
}

async function guardar() {
    if (!borrador) return;
    terminarRenombrar(true);
    if (!B.hayCambios(borrador)) return cerrarSinPreguntar();
    const boton = el("btnGuardarBiblioteca");
    boton.disabled = true;
    try {
        const { quitarDeSala, tocados } = B.guardar(borrador);
        ctx.trasGuardar(tocados);
        if (quitarDeSala.length) await ctx.quitarArtesSala(quitarDeSala);
        refrescarCampanaSala(); // por si se ha renombrado o borrado la de la sala
        reproducir("click");
        cerrarSinPreguntar();
        ctx.aviso("Biblioteca", ["Guardado. Con la sesión iniciada, se sube también a tu cuenta."]);
    } finally {
        boton.disabled = false;
    }
}

/* Exportar e importar campañas ____________________________________________________ */

let campanaExportar = null;
function pintarExportar() {
    const conGeneral = el("exportarConGeneral").checked;
    const porTipo = B.entradasCampana(borrador, campanaExportar, conGeneral);
    const cuenta = Object.entries(porTipo).map(([tipo, lista]) => `${lista.length} ${B.TIPOS[tipo].etiqueta.toLowerCase()}`).join(", ");
    el("textoExportarCampana").textContent = `Fichero ${B.nombre(borrador, campanaExportar)}.json con ${cuenta}.`;
}
function abrirExportar(campana) {
    reproducir("click");
    campanaExportar = campana;
    el("modalExportarCampanaLabel").textContent = `Exportar ${B.nombre(borrador, campana)}`;
    el("exportarConGeneral").checked = false;
    el("filaExportarConGeneral").hidden = campana === GENERAL;
    pintarExportar();
    hijaExportar.abrirDesde(ventana());
}
function exportar() {
    const texto = B.exportarCampana(borrador, campanaExportar, el("exportarConGeneral").checked);
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
    enlace.download = `${B.nombre(borrador, campanaExportar).replace(/[\\/:*?"<>|]+/g, "-")}.json`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    reproducir("click");
    bootstrap.Modal.getOrCreateInstance(el("modalExportarCampana")).hide();
}

let importacion = null; // { apartados, juntar }
function pintarImportar() {
    const nombre = el("nombreImportarCampana").value.trim();
    const existe = nombre ? B.campanaConNombre(borrador, nombre) : null;
    el("filaModoImportarCampana").hidden = !existe;
    if (existe) {
        el("modoImportarCampana").innerHTML = [["juntar", `Juntar con ${existe.nombre}`], ["nueva", `Crear ${existe.nombre} 2`]]
            .map(([modo, texto]) => `<button type="button" class="ficha-sao" role="radio" data-modo="${modo}"
                aria-checked="${importacion.juntar === (modo === "juntar")}">${escaparHtml(texto)}</button>`).join("");
    }
    const cuenta = Object.keys(B.TIPOS).map(tipo => `${importacion.apartados[tipo]?.length ?? 0} ${B.TIPOS[tipo].etiqueta.toLowerCase()}`).join(", ");
    const repetidas = existe && importacion.juntar ? B.repetidasAlJuntar(borrador, importacion.apartados, existe.id) : 0;
    el("resumenImportarCampana").textContent = `Trae ${cuenta}.${repetidas ? ` ${repetidas} ya ${repetidas === 1 ? "está" : "están"} en la campaña: se ${repetidas === 1 ? "sustituye" : "sustituyen"}.` : existe ? "" : " Se creará una campaña nueva."}`;
    el("btnImportarCampana").disabled = !nombre;
}
async function leerCampana(fichero) {
    const texto = await fichero.text();
    const apartados = leerFichero(texto);
    if (!Object.keys(B.TIPOS).some(tipo => apartados[tipo]?.length)) {
        ctx.aviso("Importar campaña", ["El fichero no tiene NPC, objetos ni artes."]);
        return;
    }
    importacion = { apartados, juntar: true };
    el("nombreImportarCampana").value = B.nombreEnPaquete(texto) ?? fichero.name.replace(/\.json$/i, "").slice(0, 60);
    pintarImportar();
    hijaImportar.abrirDesde(ventana());
}
function importar() {
    const nombre = el("nombreImportarCampana").value.trim();
    if (!nombre || !importacion) return;
    const campana = B.importarCampana(borrador, importacion.apartados, { nombre, juntar: importacion.juntar });
    if (!prefs.visibles.includes(campana.id)) prefs.visibles = [...prefs.visibles.slice(-(B.MAX_COLUMNAS - 1)), campana.id];
    importacion = null;
    reproducir("click");
    bootstrap.Modal.getOrCreateInstance(el("modalImportarCampana")).hide();
    ponerPista(`${campana.nombre} importada: se aplica al guardar.`);
}

/* Arrastrar (ratón y táctil; en táctil se mantiene pulsado) _______________________ */

let arrastre = null;

function columnaEn(x, y) {
    return document.elementFromPoint(x, y)?.closest?.("#bibColumnas .bib-columna") ?? null;
}
function empezarArrastre() {
    if (!arrastre || arrastre.activo) return;
    arrastre.activo = true;
    const fantasma = document.createElement("div");
    fantasma.className = "ir-fantasma";
    fantasma.innerHTML = arrastre.fila.querySelector(".objeto-icono")?.innerHTML ?? "";
    ventana().appendChild(fantasma);
    arrastre.fantasma = fantasma;
    moverFantasma();
    ventana().classList.add("ir-arrastrando");
    arrastre.fila.classList.add("bib-levantada");
    if (arrastre.tactil) navigator.vibrate?.(20);
    resaltar();
}
function moverFantasma() {
    arrastre?.fantasma?.style.setProperty("--x", `${arrastre.x - 22}px`);
    arrastre?.fantasma?.style.setProperty("--y", `${arrastre.y - 22}px`);
}
const copiaActiva = () => copiar || Boolean(arrastre?.ctrl);
function resaltar() {
    if (!arrastre?.activo) return;
    const encima = columnaEn(arrastre.x, arrastre.y);
    el("bibColumnas").querySelectorAll(".bib-columna").forEach(col => {
        const motivo = B.motivoSoltar(borrador, arrastre.id, col.dataset.campana, copiaActiva());
        col.classList.toggle("ir-valido", !motivo);
        col.classList.toggle("ir-encima", col === encima);
        if (col === encima) {
            const destino = B.nombre(borrador, col.dataset.campana);
            ponerPista(motivo ?? `Soltar: ${copiaActiva() ? "copiar" : "mover"} a ${destino}`);
        }
    });
}
function cancelarArrastre() {
    if (!arrastre) return;
    clearTimeout(arrastre.temporizador);
    arrastre.fantasma?.remove();
    arrastre.fila.classList.remove("bib-levantada");
    ventana().classList.remove("ir-arrastrando");
    el("bibColumnas").querySelectorAll(".ir-valido, .ir-encima").forEach(n => n.classList.remove("ir-valido", "ir-encima"));
    arrastre = null;
}
function alPulsar(e) {
    if (e.button > 0 || !borrador) return;
    if (e.target.closest("button, input")) return;
    const fila = e.target.closest(".fila-biblioteca:not(.fija)");
    if (!fila) return;
    const tactil = e.pointerType !== "mouse";
    arrastre = { id: fila.dataset.id, fila, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, activo: false, tactil, ctrl: e.ctrlKey || e.metaKey };
    if (tactil) arrastre.temporizador = setTimeout(empezarArrastre, ESPERA_TACTIL_MS);
}
function alMover(e) {
    if (!arrastre) return;
    arrastre.x = e.clientX;
    arrastre.y = e.clientY;
    const lejos = Math.hypot(e.clientX - arrastre.x0, e.clientY - arrastre.y0);
    if (!arrastre.activo) {
        if (arrastre.tactil) { if (lejos > 10) cancelarArrastre(); return; }
        if (lejos > 5) empezarArrastre();
        return;
    }
    if (!arrastre.tactil) arrastre.ctrl = e.ctrlKey || e.metaKey;
    moverFantasma();
    resaltar();
}
function alSoltar(e) {
    if (!arrastre) return;
    const { activo, id } = arrastre;
    const columna = activo ? columnaEn(e.clientX, e.clientY) : null;
    const copia = copiaActiva();
    cancelarArrastre();
    if (!columna) return;
    try {
        cambio(B.soltar(borrador, id, columna.dataset.campana, copia));
    } catch (error) {
        ponerPista(error.message);
    }
}

/* Abrir __________________________________________________________________________ */

/** Abre la biblioteca (desde el menú o la ventana de origen, a la que vuelve al cerrar) */
export async function abrirBiblioteca(origen = null) {
    if (!ctx) return;
    permitirCerrar = false;
    editando = null;
    abiertos.clear();
    borrador = null;
    el("bibColumnas").innerHTML = `<p class="lista-vacia">Cargando la biblioteca…</p>`;
    el("bibCampanas").innerHTML = "";
    el("bibTipos").innerHTML = "";
    ctx.ventana.abrirDesde(origen);
    // Con la copia más reciente de la nube (como mucho 1 lectura de cada índice por sesión)
    await Promise.all([sincronizarObjetosComunes(), sincronizarCompendioNpc()]).catch(() => null);
    const sala = getCampanaActual() ? { campana: getCampanaActual(), artes: ctx.artesSala() } : null;
    borrador = B.crearBorrador({ fijas: ctx.fijas(), sala });
    if (!prefs.visibles.length && getCampanaActual()) prefs.visibles = [getCampanaActual()];
    pintar();
}

export function inicializarBiblioteca(contexto) {
    ctx = contexto;
    const v = ventana();
    ctx.ventana = ctx.crearVentanaHija(v);
    hijaExportar = ctx.crearVentanaHija(el("modalExportarCampana"));
    hijaImportar = ctx.crearVentanaHija(el("modalImportarCampana"));
    prepararFormularioSao(el("modalExportarCampana").querySelector(".form-sao"));
    prepararFormularioSao(el("modalImportarCampana").querySelector(".form-sao"));
    el("formBiblioteca").addEventListener("click", alClic);
    // Filtro de piso (0 = todos)
    const pisoFiltro = el("bibPisoFiltro");
    mejorarNumero(pisoFiltro);
    const alCambiarPiso = () => {
        const n = Math.trunc(Number(pisoFiltro.value));
        prefs.filtros[prefs.tipo].piso = n >= 1 && n <= 100 ? n : 0;
        guardarPrefs();
        if (borrador) pintar();
    };
    pisoFiltro.addEventListener("input", alCambiarPiso);
    pisoFiltro.addEventListener("change", alCambiarPiso);
    // Grupos plegados: se recuerdan y se pliegan igual en todas las columnas (sin repintar, para no mover el scroll)
    el("bibColumnas").addEventListener("toggle", (e) => {
        const clave = e.target.dataset?.plegable;
        if (!clave) return;
        prefs.plegados = prefs.plegados.filter(c => c !== clave);
        if (!e.target.open) prefs.plegados.push(clave);
        guardarPrefs();
        el("bibColumnas").querySelectorAll("details[data-plegable]").forEach(d => {
            if (d.dataset.plegable === clave && d.open !== e.target.open) d.open = e.target.open;
        });
    }, true);
    el("bibCopiar").addEventListener("click", () => {
        copiar = !copiar;
        reproducir("click");
        el("bibCopiar").setAttribute("aria-checked", String(copiar));
        ponerPista("");
    });
    el("bibColumnas").addEventListener("pointerdown", alPulsar);
    el("bibColumnas").addEventListener("contextmenu", (e) => { if (e.target.closest(".fila-biblioteca")) e.preventDefault(); });
    el("bibColumnas").addEventListener("keydown", (e) => {
        if (!e.target.classList.contains("bib-renombrar")) return;
        if (e.key === "Enter") { e.preventDefault(); terminarRenombrar(true); }
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); terminarRenombrar(false); }
    });
    el("bibColumnas").addEventListener("focusout", (e) => { if (e.target.classList.contains("bib-renombrar")) terminarRenombrar(true); });
    document.addEventListener("pointermove", alMover);
    document.addEventListener("pointerup", alSoltar);
    document.addEventListener("pointercancel", cancelarArrastre);
    document.addEventListener("touchmove", (e) => { if (arrastre?.activo) e.preventDefault(); }, { passive: false });
    v.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.target.tagName !== "INPUT") {
            e.preventDefault();
            deshacerUno();
        }
    });
    el("btnDeshacerBiblioteca").addEventListener("click", deshacerUno);
    el("btnGuardarBiblioteca").addEventListener("click", guardar);
    el("fileBibliotecaCampana").addEventListener("change", (e) => {
        const fichero = e.target.files?.[0];
        e.target.value = "";
        if (fichero) leerCampana(fichero);
    });
    el("btnExportarCampana").addEventListener("click", exportar);
    el("exportarConGeneral").addEventListener("change", pintarExportar);
    el("btnImportarCampana").addEventListener("click", importar);
    el("nombreImportarCampana").addEventListener("input", pintarImportar);
    el("modoImportarCampana").addEventListener("click", (e) => {
        const ficha = e.target.closest("[data-modo]");
        if (!ficha) return;
        reproducir("click");
        importacion.juntar = ficha.dataset.modo === "juntar";
        pintarImportar();
    });
    // Cerrar con cambios pregunta (no al ir a una ventana hija)
    v.addEventListener("hide.bs.modal", (e) => {
        if (permitirCerrar || v.dataset.haciaHija || !borrador || !B.hayCambios(borrador)) return;
        e.preventDefault();
        ctx.confirmar({ titulo: "Cambios sin guardar", texto: "Hay cambios sin guardar en la biblioteca. ¿Cerrar y perderlos?" }).then(ok => {
            if (ok) cerrarSinPreguntar();
        });
    });
    v.addEventListener("hidden.bs.modal", () => { abierta = false; cancelarArrastre(); });
    v.addEventListener("shown.bs.modal", () => { abierta = true; pintar(); });
}
