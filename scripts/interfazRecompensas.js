/* Recompensas del máster (#modalRecompensasMaster, solo en modo máster; también en modo lectura, es .ventana-master).
 * El máster elige a quién (uno o varios personajes: los de la sala, o sin sala los de su sesión) y qué: EXP, Cor,
 * desbloqueos de arte, PA y PV (sin pasar de su máximo) y objetos (del compendio de objetos comunes, también los ocultos, o creados con #modalCrearObjeto
 * sobre un pj falso). Cada destinatario recibe la recompensa entera.
 * Enviar: los personajes del máster se la aplican aquí (no reciben sus propios eventos); para los demás va un solo
 * evento privado "recompensa" ({ para: PARA_TODOS, destinatarios, exp, cor, desbloqueos, pa, pv, objetos }) que aplica la
 * pestaña de cada destinatario (aplicarRecompensa en interfaz.js: los objetos, a su botín, que se abre solo).
 * El borrador se conserva al cerrar la ventana sin enviar.
 * ctx (inicializarRecompensas, desde interfaz.js): candidatos() → [{ instancia, nombre }], preseleccion() → instancia
 *   | null, haySala(), aplicarRecompensa(instancia, datos), iconoObjeto, detalleObjeto, abrirEditorObjeto,
 *   abrirCrearObjeto, aviso(titulo, lineas). */
import { iconoSao } from "./iconos.js";
import { escaparHtml } from "./html.js";
import { reproducir } from "./sonidos.js";
import { emitirPrivado, PARA_TODOS } from "./eventos.js";
import { cargarObjeto, mismoObjeto } from "./objetos.js";
import { abrirCompendioParaElegir } from "./interfazCompendioObjetos.js";
import { prepararFormularioSao, ponerResumen, actualizarPaso } from "./formularioSao.js";

export const MAX_OBJETOS_RECOMPENSA = 50;
export const MAX_PA_PV = 1000;
const MAX_CANTIDAD = 99;

let ctx = null;
const el = (id) => document.getElementById(id);
const ventana = () => el("modalRecompensasMaster");
const modal = () => bootstrap.Modal.getOrCreateInstance(ventana());

let borrador = nuevoBorrador();
function nuevoBorrador() {
    return { para: new Set(), exp: 0, cor: 0, desbloqueos: 0, pa: 0, pv: 0, objetos: [] };
}

const entero = (valor, max) => Math.max(0, Math.min(max, Math.floor(Number(valor) || 0)));

/* Añade un objeto (se apila con uno igual) */
function anadirObjeto(objeto) {
    const nuevo = cargarObjeto(structuredClone(objeto));
    if (!nuevo) return;
    const igual = borrador.objetos.find(o => mismoObjeto(o, nuevo));
    if (igual) igual.cantidad = Math.min(MAX_CANTIDAD, igual.cantidad + (nuevo.cantidad || 1));
    else if (borrador.objetos.length < MAX_OBJETOS_RECOMPENSA) borrador.objetos.push(nuevo);
    else ctx.aviso("Recompensa", [`Como mucho ${MAX_OBJETOS_RECOMPENSA} objetos distintos.`]);
}

/* Pintar _______________________________________________________________________ */

function textoResumen() {
    const partes = [];
    if (borrador.exp) partes.push(`+${borrador.exp} EXP`);
    if (borrador.cor) partes.push(`${borrador.cor} Cor`);
    if (borrador.desbloqueos) partes.push(`${borrador.desbloqueos} desbloqueo${borrador.desbloqueos === 1 ? "" : "s"} de arte`);
    if (borrador.pa) partes.push(`+${borrador.pa} PA`);
    if (borrador.pv) partes.push(`+${borrador.pv} PV`);
    const unidades = borrador.objetos.reduce((n, o) => n + (o.cantidad || 1), 0);
    if (unidades) partes.push(`${unidades} objeto${unidades === 1 ? "" : "s"}`);
    const n = borrador.para.size;
    const para = n ? `Para ${n} personaje${n === 1 ? "" : "s"}` : "Elige a quién";
    return `${para}: ${partes.length ? partes.join(" · ") : "nada todavía"}`;
}

function pintarDestinatarios() {
    const candidatos = ctx.candidatos();
    // Quien ya no está (desconectado, fuera de la sala) deja de estar elegido
    const disponibles = new Set(candidatos.map(c => c.instancia));
    [...borrador.para].forEach(i => { if (!disponibles.has(i)) borrador.para.delete(i); });
    el("destinatariosRecompensa").innerHTML = candidatos.length
        ? candidatos.map(c => `<label class="casilla-tipo"><input type="checkbox" data-instancia="${escaparHtml(c.instancia)}"
            ${borrador.para.has(c.instancia) ? "checked" : ""}> ${escaparHtml(c.nombre || "Sin nombre")}</label>`).join("")
        : `<p class="lista-vacia">${ctx.haySala() ? "No hay personajes conectados en la sala." : "Entra en tu sala o añade personajes a tu sesión."}</p>`;
}

function pintarObjetos() {
    const lista = el("listaObjetosRecompensa");
    lista.innerHTML = borrador.objetos.length ? borrador.objetos.map((objeto, i) => `
        <div class="fila-objeto" data-index="${i}">
            <span class="objeto-icono">${iconoSao(ctx.iconoObjeto(objeto))}</span>
            <div class="objeto-info">
                <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre || "Sin nombre")}</span></div>
                <div class="objeto-detalle">${escaparHtml(ctx.detalleObjeto(objeto))}</div>
            </div>
            <div class="objeto-acciones">
                <input type="number" class="cantidad-recompensa" min="1" max="${MAX_CANTIDAD}" value="${objeto.cantidad || 1}" aria-label="Cantidad">
                <button type="button" class="btn-objeto" data-accion="editar" title="Editar" aria-label="Editar">${iconoSao("editar")}</button>
                <button type="button" class="btn-objeto" data-accion="descartar" title="Quitar" aria-label="Quitar">${iconoSao("descartar")}</button>
            </div>
        </div>`).join("")
        : `<p class="lista-vacia">Sin objetos.</p>`;
    prepararFormularioSao(lista); // − / + de las cantidades
    const unidades = borrador.objetos.reduce((n, o) => n + (o.cantidad || 1), 0);
    ponerResumen(el("detallesObjetosRecompensa"), unidades ? `${unidades} (${borrador.objetos.length} distintos)` : "");
}

function pintarResumen() {
    el("resumenRecompensa").textContent = textoResumen();
    const motivo = !borrador.para.size ? "Elige a quién darla"
        : !(borrador.exp || borrador.cor || borrador.desbloqueos || borrador.pa || borrador.pv || borrador.objetos.length) ? "La recompensa está vacía" : "";
    const enviar = el("btnEnviarRecompensa");
    enviar.disabled = Boolean(motivo);
    enviar.title = motivo || "Enviar";
    enviar.setAttribute("aria-label", motivo || "Enviar");
}

function pintar() {
    el("expRecompensa").value = borrador.exp;
    el("corRecompensa").value = borrador.cor;
    el("desbloqueosRecompensa").value = borrador.desbloqueos;
    el("paRecompensa").value = borrador.pa;
    el("pvRecompensa").value = borrador.pv;
    ["expRecompensa", "corRecompensa", "desbloqueosRecompensa", "paRecompensa", "pvRecompensa"].forEach(id => actualizarPaso(el(id)));
    pintarDestinatarios();
    pintarObjetos();
    pintarResumen();
}

/** Abre la ventana (menú del inventario del máster) */
export function abrirRecompensasMaster() {
    if (!ctx) return;
    // Sin nadie elegido todavía: el personaje que se mira o el de la ficha
    const pre = ctx.preseleccion();
    if (!borrador.para.size && pre && ctx.candidatos().some(c => c.instancia === pre)) borrador.para.add(pre);
    pintar();
    modal().show();
}

/* Formulario de objetos sobre un pj falso: al terminar, lo creado o editado pasa al borrador */
function abrirFormulario(indice = null) {
    const objeto = indice === null ? null : borrador.objetos[indice];
    const pjFalso = { baul: objeto ? [structuredClone(objeto)] : [], inventario: [], calcularCaracteristicas: () => {} };
    const opciones = {
        pj: pjFalso, origen: ventana(), libre: true,
        alTerminar: () => {
            const resultado = pjFalso.baul[0];
            if (!resultado) return;
            if (indice === null) anadirObjeto(resultado);
            else borrador.objetos[indice] = cargarObjeto(resultado) ?? borrador.objetos[indice];
        }
    };
    ventana().dataset.haciaHija = "1";
    if (objeto) ctx.abrirEditorObjeto("baul", 0, opciones);
    else ctx.abrirCrearObjeto("baul", opciones);
}

/* Enviar _______________________________________________________________________ */

async function enviar() {
    const destinatarios = [...borrador.para];
    if (!destinatarios.length) return;
    const datos = {
        exp: borrador.exp, cor: borrador.cor, desbloqueos: borrador.desbloqueos, pa: borrador.pa, pv: borrador.pv,
        objetos: borrador.objetos.map(o => structuredClone(o))
    };
    // Compartir EXP (onírica): los compañeros elegidos por los destinatarios reciben también la EXP
    const compartida = datos.exp > 0 ? ctx.expCompartida(destinatarios, datos.exp) : [];
    const compartidaPropia = compartida.filter(e => e.instancia.startsWith("m-"));
    const compartidaAjena = compartida.filter(e => !e.instancia.startsWith("m-"));
    // Los del máster (m-<id>) se aplican aquí; el resto, con un solo evento
    const propios = destinatarios.filter(i => i.startsWith("m-"));
    const ajenos = destinatarios.filter(i => !i.startsWith("m-"));
    const boton = el("btnEnviarRecompensa");
    if (ajenos.length || compartidaAjena.length) {
        boton.disabled = true;
        try {
            await emitirPrivado("recompensa", { para: PARA_TODOS, destinatarios: ajenos, ...datos,
                ...(compartidaAjena.length ? { compartida: compartidaAjena } : {}) }, { personaje: "Máster" });
        } catch (error) {
            console.warn("No se pudo enviar la recompensa", error);
            ctx.aviso("Recompensa", ["No se pudo enviar la recompensa. Comprueba la conexión y vuelve a intentarlo."]);
            pintarResumen();
            return;
        }
    }
    const nombres = new Map(ctx.candidatos().map(c => [c.instancia, c.nombre || "Sin nombre"]));
    reproducir("click");
    borrador = nuevoBorrador();
    modal().hide();
    propios.forEach(instancia => ctx.aplicarRecompensa(instancia, datos));
    ctx.aplicarExpCompartida(compartidaPropia, "recompensa del máster");
    if (ajenos.length) ctx.aviso("Recompensa enviada", [`Para ${ajenos.map(i => nombres.get(i) ?? "un personaje").join(", ")}.`]);
}

export function inicializarRecompensas(contexto) {
    ctx = contexto;
    prepararFormularioSao(el("formRecompensasMaster"));
    const form = el("formRecompensasMaster");
    const leerNumeros = () => {
        borrador.exp = entero(el("expRecompensa").value, 1e7);
        borrador.cor = entero(el("corRecompensa").value, 1e7);
        borrador.desbloqueos = entero(el("desbloqueosRecompensa").value, 20);
        borrador.pa = entero(el("paRecompensa").value, MAX_PA_PV);
        borrador.pv = entero(el("pvRecompensa").value, MAX_PA_PV);
        pintarResumen();
    };
    ["expRecompensa", "corRecompensa", "desbloqueosRecompensa", "paRecompensa", "pvRecompensa"].forEach(id => {
        el(id).addEventListener("input", leerNumeros);
        el(id).addEventListener("change", () => { leerNumeros(); pintar(); });
    });
    el("destinatariosRecompensa").addEventListener("change", (e) => {
        const casilla = e.target.closest("input[data-instancia]");
        if (!casilla) return;
        if (casilla.checked) borrador.para.add(casilla.dataset.instancia);
        else borrador.para.delete(casilla.dataset.instancia);
        pintarResumen();
    });
    const lista = el("listaObjetosRecompensa");
    lista.addEventListener("change", (e) => {
        if (!e.target.matches(".cantidad-recompensa")) return;
        const objeto = borrador.objetos[Number(e.target.closest("[data-index]")?.dataset.index)];
        if (!objeto) return;
        objeto.cantidad = Math.max(1, entero(e.target.value, MAX_CANTIDAD));
        e.target.value = objeto.cantidad;
        pintarResumen();
        ponerResumen(el("detallesObjetosRecompensa"), `${borrador.objetos.reduce((n, o) => n + (o.cantidad || 1), 0)} (${borrador.objetos.length} distintos)`);
    });
    lista.addEventListener("click", (e) => {
        const boton = e.target.closest("button[data-accion]");
        const i = Number(boton?.closest("[data-index]")?.dataset.index);
        if (!boton || !borrador.objetos[i]) return;
        reproducir("click");
        if (boton.dataset.accion === "editar") return abrirFormulario(i);
        borrador.objetos.splice(i, 1);
        pintarObjetos();
        pintarResumen();
    });
    el("btnCompendioRecompensa").addEventListener("click", () => {
        reproducir("click");
        abrirCompendioParaElegir(ventana(), (objeto) => { if (objeto) anadirObjeto(objeto); });
    });
    el("btnCrearObjetoRecompensa").addEventListener("click", () => {
        reproducir("click");
        abrirFormulario();
    });
    el("btnEnviarRecompensa").addEventListener("click", () => { if (!el("btnEnviarRecompensa").disabled) enviar(); });
    // Al volver del compendio o del formulario de objetos se repinta (puede haber objetos nuevos)
    ventana().addEventListener("shown.bs.modal", pintar);
    form.addEventListener("submit", (e) => e.preventDefault());
}
