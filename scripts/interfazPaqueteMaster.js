/* Importar y exportar del máster: ventanas (#modalExportarMaster, #modalImportarMaster). Lo de los datos está en
 * paqueteMaster.js. Se abre desde el menú de opciones (Máster → Exportar / Importar) y los botones de importar de los
 * compendios y del historial abren la misma vista previa con solo su apartado (importarConVistaPrevia).
 *
 * ctx (desde interfaz.js): artesSala(), puedeArtes() → motivo|null (estar en tu sala), aviso, crearVentanaHija,
 *   abrirEditorObjeto(origen, indice, opciones), abrirEditorArte(arte, origen, opciones), abrirPerfilImportando(json,
 *   { alTerminar, alCerrar }), guardarArtes(lista) → ids|null, trasImportar: { npc, objetos, recetas, personajes(ids) } */
import { escaparHtml } from "./html.js";
import { iconoSao } from "./iconos.js";
import { reproducir } from "./sonidos.js";
import { cargarObjeto } from "./objetos.js";
import { cargarArte } from "./artes.js";
import { cargarReceta } from "./historialCreaciones.js";
import { APARTADOS, contarApartados, crearPaquete, leerFichero, filasImportacion, crearFila, aplicarImportacion } from "./paqueteMaster.js";

let ctx = null;
let hija = null; // crearVentanaHija de #modalImportarMaster
const el = (id) => document.getElementById(id);
const modal = (id) => bootstrap.Modal.getOrCreateInstance(el(id));

/* Exportar ____________________________________________________________________________ */

export function abrirExportarMaster() {
    const cuantos = contarApartados({ artesSala: ctx.artesSala() });
    const motivoArtes = ctx.puedeArtes();
    el("apartadosExportarMaster").innerHTML = Object.entries(APARTADOS).map(([clave, { etiqueta, icono }]) => {
        const motivo = clave === "artes" && motivoArtes ? motivoArtes : cuantos[clave] ? "" : "No hay nada que exportar";
        return `<div class="ranura"${motivo ? ` title="${escaparHtml(motivo)}"` : ""}>
                <span class="ranura-icono">${iconoSao(icono)}</span>
                <label class="ranura-etiqueta" for="exportar-${clave}">${escaparHtml(etiqueta)} (${cuantos[clave]})</label>
                <input type="checkbox" id="exportar-${clave}" data-apartado="${clave}" ${motivo ? "disabled" : "checked"}>
            </div>`;
    }).join("");
    modal("modalExportarMaster").show();
}

function exportar() {
    const elegidos = [...el("apartadosExportarMaster").querySelectorAll("input[data-apartado]:checked")].map(c => c.dataset.apartado);
    if (!elegidos.length) return ctx.aviso("Exportar", ["Elige al menos un apartado."]);
    const blob = new Blob([crearPaquete(elegidos, { artesSala: ctx.artesSala() })], { type: "application/json" });
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `sao-master-${new Date().toISOString().slice(0, 10)}.json`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    reproducir("click");
    modal("modalExportarMaster").hide();
}

/* Importar: vista previa ______________________________________________________________ */

let filas = [];
const DECISIONES = { sustituir: "Sustituir", nuevo: "Nuevo", descartar: "Descartar" };
const TITULOS_DECISION = {
    sustituir: "Sustituye a la que ya tienes",
    nuevo: "Se añade aparte (los personajes, con otro nombre si coincide)",
    descartar: "No se importa"
};

/** Abre el selector de fichero (dentro del clic) para importar cualquier cosa */
export function elegirFicheroMaster() {
    el("filePaqueteMaster").click();
}

/**
 * Lee un fichero y abre la vista previa. soloApartado: el de la ventana desde la que se importa (npc, objetos,
 * recetas); sin él, todo lo que traiga el fichero.
 */
export async function importarConVistaPrevia(fichero, soloApartado = null) {
    const apartados = leerFichero(await fichero.text(), soloApartado);
    if (!Object.keys(apartados).length) {
        ctx.aviso("Importar", [soloApartado
            ? `El fichero no tiene ${APARTADOS[soloApartado].etiqueta.toLowerCase()}.`
            : "El fichero no tiene nada que importar: elige uno exportado desde Máster → Exportar o desde un compendio."]);
        return;
    }
    filas = filasImportacion(apartados, { artesSala: ctx.artesSala() });
    pintarVistaPrevia();
    // Si se importa desde otra ventana (un compendio, el historial), al cerrar se vuelve a ella (crearVentanaHija)
    if (!el("modalImportarMaster").classList.contains("show")) hija.abrirDesde(document.querySelector(".modal.show"));
}

/* Las artes van al catálogo de la sala: sin estar en tu sala, se descartan */
const artesBloqueadas = () => Boolean(ctx.puedeArtes());

function resumenApartado(lista) {
    const cuenta = (d) => lista.filter(f => f.decision === d).length;
    return [["nuevo", "nuevas"], ["sustituir", "sustituir"], ["descartar", "descartar"]]
        .map(([d, texto]) => (cuenta(d) ? `${cuenta(d)} ${texto}` : "")).filter(Boolean).join(" · ");
}

function htmlFila(fila, i) {
    const bloqueada = fila.apartado === "artes" && artesBloqueadas();
    const fichas = fila.decisiones.map(d => `<label class="casilla-tipo" title="${TITULOS_DECISION[d]}">
            <input type="radio" name="decision-${i}" value="${d}" ${fila.decision === d ? "checked" : ""} ${bloqueada ? "disabled" : ""}> ${DECISIONES[d]}</label>`).join("");
    // Recetas: cada objeto que da se edita aparte
    const objetosReceta = fila.apartado === "recetas"
        ? `<div class="botones-ranura objetos-receta-importar">${fila.datos.objetos.map((objeto, j) =>
            `<button type="button" class="btn-pastilla-sao" data-accion="editarObjeto" data-objeto="${j}" title="Ver o editar este objeto">${escaparHtml(objeto.nombre)}</button>`).join("")}</div>`
        : "";
    const editar = fila.apartado === "recetas" ? ""
        : `<button type="button" class="btn-objeto" data-accion="editar" title="Ver o editar antes de importar" aria-label="Ver o editar antes de importar" ${bloqueada ? "disabled" : ""}>${iconoSao("editar")}</button>`;
    return `<div class="fila-objeto fila-importar${fila.decision === "descartar" ? " descartada" : ""}" data-fila="${i}">
        <span class="objeto-icono">${iconoSao(APARTADOS[fila.apartado].icono)}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera">
                <span class="objeto-nombre">${escaparHtml(fila.nombre)}</span>
                ${fila.existe ? `<span class="objeto-cantidad marca-existe" title="Ya tienes uno igual o con el mismo nombre">Ya existe</span>` : ""}
            </div>
            <div class="objeto-detalle">${escaparHtml(fila.detalle)}</div>
            ${objetosReceta}
        </div>
        <div class="objeto-acciones">
            <span class="fichas-modo-estado" role="radiogroup" aria-label="Qué hacer">${fichas}</span>
            ${editar}
        </div>
    </div>`;
}

function pintarVistaPrevia() {
    // Las ranuras abiertas se conservan al repintar
    const abiertas = new Set([...el("apartadosImportarMaster").querySelectorAll("details[open]")].map(d => d.dataset.apartado));
    const primeraVez = !el("apartadosImportarMaster").children.length;
    if (artesBloqueadas()) filas.forEach(f => { if (f.apartado === "artes") f.decision = "descartar"; });
    el("apartadosImportarMaster").innerHTML = Object.entries(APARTADOS).map(([clave, { etiqueta, icono }]) => {
        const indices = filas.map((f, i) => (f.apartado === clave ? i : -1)).filter(i => i >= 0);
        if (!indices.length) return "";
        const lista = indices.map(i => filas[i]);
        const bloqueado = clave === "artes" && artesBloqueadas();
        const todos = Object.entries(DECISIONES)
            .filter(([d]) => lista.some(f => f.decisiones.includes(d)))
            .map(([d, texto]) => `<button type="button" class="btn-pastilla-sao" data-todos="${d}" ${bloqueado ? "disabled" : ""}>Todo: ${texto.toLowerCase()}</button>`).join("");
        return `<details class="ranura-desplegable" data-apartado="${clave}"${abiertas.has(clave) || primeraVez ? " open" : ""}>
            <summary><span class="ranura-icono">${iconoSao(icono)}</span><span class="ranura-etiqueta">${escaparHtml(etiqueta)} (${lista.length})</span><span class="ranura-resumen">${escaparHtml(resumenApartado(lista))}</span></summary>
            <div class="ranura-cuerpo">
                ${bloqueado ? `<p class="aviso-zona">${escaparHtml(ctx.puedeArtes())} Se descartarán.</p>` : ""}
                <div class="lista-objetos">${indices.map(i => htmlFila(filas[i], i)).join("")}</div>
                <div class="botones-ranura">${todos}</div>
            </div>
        </details>`;
    }).join("");
    const total = filas.filter(f => f.decision !== "descartar").length;
    el("resumenImportarMaster").textContent = `Se importarán ${total} de ${filas.length}. Revisa cada fila: lo que ya tienes sale marcado y de serie se sustituye.`;
}

/* Rehace una fila tras editar sus datos (nombre, si ya existe), conservando la decisión */
function rehacerFila(i, datos) {
    filas[i] = crearFila(filas[i].apartado, datos, { artesSala: ctx.artesSala(), decision: filas[i].decision });
    pintarVistaPrevia();
}

/* Editar una entrada con su formulario (vuelve a la vista previa al terminar o cancelar) */
function editarFila(i, objetoReceta = null) {
    const fila = filas[i];
    const ventana = el("modalImportarMaster");
    if (fila.apartado === "objetos" || fila.apartado === "recetas") {
        const objeto = cargarObjeto(fila.apartado === "objetos" ? JSON.parse(fila.datos.json) : structuredClone(fila.datos.objetos[objetoReceta]));
        const pjFalso = { baul: [objeto], inventario: [], calcularCaracteristicas: () => {} };
        ventana.dataset.haciaHija = "1";
        ctx.abrirEditorObjeto("baul", 0, {
            pj: pjFalso, origen: ventana, libre: true,
            alTerminar: () => {
                const resultado = pjFalso.baul[0];
                if (!resultado) return;
                if (fila.apartado === "objetos") return rehacerFila(i, { ...fila.datos, json: JSON.stringify({ ...resultado, cantidad: 1 }) });
                const objetos = fila.datos.objetos.map((o, j) => (j === objetoReceta ? resultado : o));
                rehacerFila(i, cargarReceta({ ...fila.datos, objetos }) ?? fila.datos);
            }
        });
        return;
    }
    if (fila.apartado === "artes") {
        const arte = cargarArte(structuredClone(fila.datos.arte));
        const pjFalso = { artes: [arte], calcularCaracteristicas: () => {} };
        ctx.abrirEditorArte(arte, ventana, {
            pj: pjFalso, libre: true, sinCompartir: true,
            alTerminar: () => rehacerFila(i, { ...fila.datos, arte: pjFalso.artes[0] })
        });
        return;
    }
    // NPC y personajes: el perfil del máster sobre una copia, sin guardarla en ningún sitio
    ventana.dataset.haciaHija = "1";
    ventana.addEventListener("hidden.bs.modal", () => {
        delete ventana.dataset.haciaHija;
        ctx.abrirPerfilImportando(fila.datos.json, {
            alTerminar: (json) => rehacerFila(i, { ...fila.datos, json }),
            alCerrar: () => modal("modalImportarMaster").show()
        });
    }, { once: true });
    modal("modalImportarMaster").hide();
}

async function importar() {
    if (!filas.some(f => f.decision !== "descartar")) {
        modal("modalImportarMaster").hide();
        return;
    }
    const boton = el("btnImportarMaster");
    boton.disabled = true;
    try {
        const { hechos, personajes, fallos } = await aplicarImportacion(filas, { guardarArtes: ctx.guardarArtes });
        const lineas = Object.entries(hechos)
            .filter(([, h]) => h.nuevos || h.sustituidos)
            .map(([clave, h]) => `${APARTADOS[clave].etiqueta}: ${[h.nuevos ? `${h.nuevos} nuevos` : "", h.sustituidos ? `${h.sustituidos} sustituidos` : ""].filter(Boolean).join(", ")}`);
        if (fallos.length) lineas.push(`No se pudieron importar: ${fallos.join(", ")}`);
        if (hechos.npc.nuevos || hechos.npc.sustituidos) ctx.trasImportar.npc();
        if (hechos.objetos.nuevos || hechos.objetos.sustituidos) ctx.trasImportar.objetos();
        if (hechos.recetas.nuevos || hechos.recetas.sustituidos) ctx.trasImportar.recetas();
        if (personajes.length) ctx.trasImportar.personajes(personajes);
        filas = [];
        reproducir("click");
        modal("modalImportarMaster").hide();
        ctx.aviso("Importar", lineas.length ? lineas : ["No se ha importado nada."]);
    } finally {
        boton.disabled = false;
    }
}

export function inicializarPaqueteMaster(contexto) {
    ctx = contexto;
    hija = ctx.crearVentanaHija(el("modalImportarMaster"));
    el("btnExportarMaster").addEventListener("click", exportar);
    el("btnImportarMaster").addEventListener("click", importar);
    el("filePaqueteMaster").addEventListener("change", (e) => {
        const fichero = e.target.files?.[0];
        e.target.value = "";
        if (fichero) importarConVistaPrevia(fichero);
    });
    const contenedor = el("apartadosImportarMaster");
    contenedor.classList.add("form-sao"); // fichas de Sustituir / Nuevo / Descartar
    contenedor.addEventListener("change", (e) => {
        const radio = e.target.closest('input[type="radio"]');
        const i = Number(radio?.closest("[data-fila]")?.dataset.fila);
        if (!radio || !filas[i]) return;
        filas[i].decision = radio.value;
        pintarVistaPrevia();
    });
    contenedor.addEventListener("click", (e) => {
        const todos = e.target.closest("[data-todos]");
        if (todos && !todos.disabled) {
            reproducir("click");
            const apartado = todos.closest("[data-apartado]").dataset.apartado;
            filas.forEach(f => { if (f.apartado === apartado && f.decisiones.includes(todos.dataset.todos)) f.decision = todos.dataset.todos; });
            pintarVistaPrevia();
            return;
        }
        const boton = e.target.closest("button[data-accion]");
        const i = Number(boton?.closest("[data-fila]")?.dataset.fila);
        if (!boton || boton.disabled || !filas[i]) return;
        reproducir("click");
        editarFila(i, boton.dataset.accion === "editarObjeto" ? Number(boton.dataset.objeto) : null);
    });
}
