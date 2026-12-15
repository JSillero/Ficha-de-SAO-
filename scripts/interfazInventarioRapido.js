/* Inventario rápido del máster (#modalInventarioRapido; solo en modo máster, también en modo lectura: .ventana-master).
 * Reglas en inventarioRapido.js (sin DOM). Hasta MAX_PANELES paneles: personajes del máster, NPC (de la sesión o
 * plantillas del compendio), personajes de jugadores de la sala y el panel compartido (objetos comunes y catálogo
 * de artes), siempre el primero. Una barra de pestañas para todos (Objetos / Artes / Valores).
 * Arrastrar con pointer events (ratón y táctil, un solo código): sin Ctrl una unidad, con Ctrl la pila; en táctil
 * se mantiene pulsado y va siempre la pila. Al empezar se prueban todos los destinos (motivoSoltar) y se resaltan.
 * Nada se guarda hasta Aceptar (guardar()); cerrar con cambios pregunta.
 * ctx (inicializarInventarioRapido, desde interfaz.js): personajes() → [{ clave, nombre, tipo, conectado }],
 *   npcs() → { sesion, plantillas: [{ clave, nombre, piso }] }, cargarPaneles(claves) → Promise<Map(clave →
 *   { fuente, ref, nombre, json, bloqueo } | { error })>, comun() → { objetos, artes, haySala },
 *   categoriasCatalogo(), guardarPanel(panel, apartados), enviarJugadores(cambios), guardarComun(comun),
 *   iconoObjeto, detalleObjeto, detalleArte, abrirCrearObjeto, abrirEditorArte, confirmar, aviso. */
import PJ from "./PJ.js";
import { iconoSao } from "./iconos.js";
import { escaparHtml } from "./html.js";
import { reproducir } from "./sonidos.js";
import { prepararFormularioSao } from "./formularioSao.js";
import * as IR from "./inventarioRapido.js";
import { CATEGORIAS_OBJETO } from "./compendioObjetos.js";
import { ranurasUsadas, puedeTenerOniricas, etiquetaCategoria } from "./artes.js";
import { capacidadInventario } from "./objetos.js";
import { cinturonesPuestos } from "./cinturon.js";
import { parteNpc } from "./npc.js";

const CLAVE_LOCAL = "fichaSAO.inventarioRapido";
const ESPERA_TACTIL_MS = 350;
const ESPERA_PESTANA_MS = 500;
const PESTANAS = { objetos: ["Objetos", "inventario"], artes: ["Artes", "artes"], valores: ["Valores", "regeneracion"] };

let ctx = null;
let estado = IR.crearEstado();
let pestana = "objetos";
let dar = false;
let elegido = null;        // dirección del hueco elegido (− / + / borrar)
let cargando = false;
let permitirCerrar = false;
let pista = "";
let prefs = leerPrefs();

const el = (id) => document.getElementById(id);
const ventana = () => el("modalInventarioRapido");
const modal = () => bootstrap.Modal.getOrCreateInstance(ventana());

/* Preferencias (paneles abiertos, filtros y apartados plegados) ___________________ */

function leerPrefs() {
    const base = {
        pestana: "objetos", paneles: ["comun"], plegados: [],
        objetos: { vista: "visibles", piso: 0, busqueda: "", categoria: "todo" },
        artes: { origen: "todo", busqueda: "", categoria: "todo" }
    };
    try {
        const guardadas = JSON.parse(localStorage.getItem(CLAVE_LOCAL));
        if (!guardadas || typeof guardadas !== "object") return base;
        return {
            pestana: PESTANAS[guardadas.pestana] ? guardadas.pestana : base.pestana,
            paneles: Array.isArray(guardadas.paneles) ? guardadas.paneles.map(String).slice(0, IR.MAX_PANELES) : base.paneles,
            plegados: Array.isArray(guardadas.plegados) ? guardadas.plegados.map(String).slice(0, 100) : [],
            objetos: { ...base.objetos, ...(guardadas.objetos ?? {}), busqueda: "" },
            artes: { ...base.artes, ...(guardadas.artes ?? {}), busqueda: "" }
        };
    } catch {
        return base;
    }
}

function guardarPrefs() {
    prefs.pestana = pestana;
    prefs.paneles = [...(estado.comun ? ["comun"] : []), ...estado.paneles.map(p => p.clave)];
    try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(prefs)); } catch { /* sin espacio: no pasa nada */ }
}

/* Direcciones de hueco en el DOM ____________________________________________________ */

function atributosDir(dir) {
    return [
        `data-panel="${escaparHtml(dir.panel)}"`, `data-zona="${dir.zona}"`,
        dir.indice !== undefined ? `data-indice="${dir.indice}"` : "",
        dir.ranura ? `data-ranura="${escaparHtml(dir.ranura)}"` : "",
        dir.id ? `data-id="${escaparHtml(dir.id)}"` : ""
    ].filter(Boolean).join(" ");
}

function dirDe(nodo) {
    const d = nodo.dataset;
    const dir = { panel: d.panel, zona: d.zona };
    if (d.indice !== undefined) dir.indice = Number(d.indice);
    if (d.ranura) dir.ranura = d.ranura;
    if (d.id) dir.id = d.id;
    // En las listas compartidas, soltar en cualquier parte es soltar en la lista
    if (nodo.classList.contains("ir-soltar")) delete dir.id;
    return dir;
}

const mismaDir = (a, b) => Boolean(a && b) && a.panel === b.panel && a.zona === b.zona && a.indice === b.indice
    && (a.ranura ?? null) === (b.ranura ?? null) && (a.id ?? null) === (b.id ?? null);

/* Casillas ____________________________________________________________________________ */

function iconoArte(arte) {
    return arte.onirica ? "onirica" : arte.tipo === "activa" ? "arteActiva" : "artePasiva";
}

/* Una casilla: con objeto, arte o vacía (vacio = icono atenuado del hueco; mas = hueco «+») */
function casilla(dir, { objeto = null, arte = null, etiqueta = "", icono = null, mas = false, extra = "", clase = "" } = {}) {
    const lleno = Boolean(objeto || arte);
    const nombre = objeto?.nombre || arte?.nombre || "";
    const titulo = objeto ? `${nombre}${objeto.cantidad > 1 ? ` ×${objeto.cantidad}` : ""} · ${ctx.detalleObjeto(objeto)}`
        : arte ? `${nombre} · ${ctx.detalleArte(arte)}` : etiqueta || (mas ? "Hueco libre" : "Vacío");
    const glifo = objeto ? ctx.iconoObjeto(objeto) : arte ? iconoArte(arte) : icono;
    const cantidad = objeto?.cantidad > 1 ? `<span class="ir-cantidad">${objeto.cantidad}</span>`
        : arte?.ranuras > 1 && arte.equipada && !arte.onirica ? `<span class="ir-cantidad">${arte.ranuras}</span>` : "";
    const elegida = mismaDir(elegido, dir) ? " elegido" : "";
    return `<div class="ir-hueco${lleno ? " lleno" : " vacio"}${mas ? " mas" : ""}${elegida}${clase ? ` ${clase}` : ""}" ${atributosDir(dir)}
        ${lleno ? 'data-lleno="1" tabindex="0"' : ""} title="${escaparHtml(titulo)}" aria-label="${escaparHtml(titulo)}">
        <span class="ir-icono">${mas && !lleno ? '<span class="ir-mas">+</span>' : glifo ? iconoSao(glifo) : ""}</span>${cantidad}${extra}
        <span class="ir-nombre">${escaparHtml(lleno ? nombre : etiqueta)}</span>
    </div>`;
}

function seccion(titulo, contenido, { clave = null, contador = "" } = {}) {
    const plegada = clave && prefs.plegados.includes(clave);
    return `<details class="ir-seccion"${clave ? ` data-plegable="${escaparHtml(clave)}"` : ""}${plegada ? "" : " open"}>
        <summary>${escaparHtml(titulo)}${contador ? ` <span class="contador-objetos">${escaparHtml(contador)}</span>` : ""}</summary>
        <div class="ir-rejilla">${contenido}</div>
    </details>`;
}

/* Tarjetas de personaje ________________________________________________________________ */

const ETIQUETA_RANURA = { manoDerecha: "Mano derecha", manoIzquierda: "Mano izquierda", equipoArmadura: "Armadura" };
const ICONO_RANURA = { manoDerecha: "espada", manoIzquierda: "escudo", equipoArmadura: "armadura" };

function etiquetaRanura(pj, ranura) {
    if (ETIQUETA_RANURA[ranura]) return ETIQUETA_RANURA[ranura];
    if (ranura.startsWith("parte:")) return parteNpc(pj, ranura.slice(6))?.nombre ?? "Parte";
    return `Accesorio ${Number(ranura.slice("accesorio-".length)) + 1}`;
}

function htmlObjetos(panel) {
    const { pj, clave } = panel;
    const equipo = IR.ranurasEquipo(pj).map(ranura => {
        const puesto = IR.equipoPuesto(pj, ranura);
        const dir = { panel: clave, zona: "equipo", ranura };
        return casilla(dir, {
            objeto: puesto ? IR.objetoEnHueco(estado, dir) : null, etiqueta: etiquetaRanura(pj, ranura),
            icono: ICONO_RANURA[ranura] ?? (ranura.startsWith("parte:") ? "puno" : "accesorio"),
            mas: pj.esNpc && ranura.startsWith("accesorio-") && !puesto
        });
    }).join("");
    let html = seccion("Equipo", equipo, { clave: `${clave}|equipo` });

    for (const { ranura, equipo: cinturon } of cinturonesPuestos(pj)) {
        const huecos = cinturon.cinturon.objetos.map((objeto, indice) =>
            casilla({ panel: clave, zona: "cinturon", ranura, indice }, { objeto, icono: "cinturon" })).join("");
        html += seccion(`Cinturón: ${cinturon.nombre || "sin nombre"}`, huecos, { clave: `${clave}|${ranura}` });
    }

    const capacidad = capacidadInventario(pj);
    const largo = pj.esNpc ? Math.max(pj.inventario.length, pj.inventario.filter(Boolean).length + 1) : Math.max(capacidad, pj.inventario.length);
    const ocupados = pj.inventario.filter(Boolean).length;
    const inventario = Array.from({ length: largo }, (_, indice) => casilla({ panel: clave, zona: "inventario", indice },
        { objeto: pj.inventario[indice] ?? null, icono: "inventario", clase: !pj.esNpc && indice >= capacidad ? "sobrante" : "" })).join("");
    html += seccion("Inventario", inventario, { clave: `${clave}|inventario`, contador: pj.esNpc ? `${ocupados}` : `${ocupados}/${capacidad}` });

    if (!pj.esNpc) {
        const baul = pj.baul.map((objeto, indice) => casilla({ panel: clave, zona: "baul", indice }, { objeto }))
            .concat(casilla({ panel: clave, zona: "baul", indice: pj.baul.length }, { mas: true })).join("");
        html += seccion("Baúl", baul, { clave: `${clave}|baul`, contador: `${pj.baul.length}` });
        const claves = pj.objetosClave.map((objeto, indice) => casilla({ panel: clave, zona: "clave", indice },
            { objeto: { ...objeto, tipo: "clave", cantidad: 1 }, icono: "llave" }))
            .concat(casilla({ panel: clave, zona: "clave", indice: pj.objetosClave.length }, { mas: true })).join("");
        html += seccion("Objetos clave", claves, { clave: `${clave}|clave`, contador: `${pj.objetosClave.length}` });
    }
    return html;
}

function htmlArtes(panel) {
    const { pj, clave } = panel;
    const lista = (zona, conMas) => {
        const artes = IR.artesDeZona(pj, zona);
        return artes.map((arte, indice) => casilla({ panel: clave, zona, indice }, { arte })).join("")
            + (conMas ? casilla({ panel: clave, zona, indice: artes.length }, { mas: true }) : "");
    };
    if (pj.esNpc) return seccion("Artes", lista("artesNpc", true), { clave: `${clave}|artesNpc`, contador: `${pj.artes.length}` });
    const usadas = ranurasUsadas(pj);
    const total = Number(pj.espaciosArte) || 0;
    const memoria = IR.artesDeZona(pj, "memoria");
    const libres = Math.max(0, total - usadas);
    const huecosMemoria = memoria.map((arte, indice) => casilla({ panel: clave, zona: "memoria", indice }, { arte })).join("")
        + Array.from({ length: libres }, (_, k) => casilla({ panel: clave, zona: "memoria", indice: memoria.length + k }, { icono: "artes", etiqueta: "" })).join("")
        + (libres ? "" : casilla({ panel: clave, zona: "memoria", indice: memoria.length }, { mas: true, etiqueta: "Sin memoria libre" }));
    let html = seccion("Memoria de artes", huecosMemoria, { clave: `${clave}|memoria`, contador: `${usadas}/${total}` });
    html += seccion("Sin equipar", lista("sinEquipar", true), { clave: `${clave}|sinEquipar` });
    if (puedeTenerOniricas(pj) || IR.artesDeZona(pj, "oniricas").length) {
        html += seccion("Habilidades oníricas", lista("oniricas", puedeTenerOniricas(pj)), { clave: `${clave}|oniricas` });
    }
    return html;
}

const ETIQUETAS_VALOR = {
    vida: ["PV", "regeneracion"], puntosArte: ["PA", "artes"], cor: ["Cor", "cor"], experiencia: ["EXP", "recompensa"],
    desbloqueosArteExtra: ["Desbloqueos extra", "desbloqueo"], puntosEgo: ["Ego", "ego"],
    alertaSistema: ["Alerta del sistema", "ver"], notoriedad: ["Notoriedad", "combate"]
};

function campoValor(panel, campo, limite) {
    const [etiqueta, icono] = ETIQUETAS_VALOR[campo];
    const { pj } = panel;
    const sufijo = campo === "vida" ? ` / ${pj.vidaMax}` : campo === "puntosArte" ? ` / ${pj.puntosArteMax}`
        : campo === "experiencia" ? ` / ${pj.experienciaMax} (nivel ${pj.nivel})` : "";
    return `<div class="ranura">
        <span class="ranura-icono" data-icono="${icono}"></span>
        <label class="ranura-etiqueta" for="ir-${escaparHtml(panel.clave)}-${campo}">${etiqueta}${escaparHtml(sufijo)}</label>
        <input type="number" id="ir-${escaparHtml(panel.clave)}-${campo}" data-campo="${campo}" data-panel="${escaparHtml(panel.clave)}"
            value="${Number(pj[campo]) || 0}" min="${limite.min}"${limite.max === null ? "" : ` max="${limite.max}"`} ${panel.bloqueo ? "disabled" : ""}>
    </div>`;
}

function htmlValores(panel) {
    const limites = IR.limitesValores(panel.pj);
    const campos = (lista) => lista.filter(c => limites[c]).map(c => campoValor(panel, c, limites[c])).join("");
    const principales = campos(["vida", "puntosArte", "cor", "experiencia", "desbloqueosArteExtra"]);
    const otros = campos(["puntosEgo", "alertaSistema", "notoriedad"]);
    return `<div class="ir-valores">${principales}</div>
        <h6 class="titulo-ranuras">Ego, alerta y notoriedad</h6>
        <div class="ir-valores">${otros}</div>`;
}

const FUENTES = { ficha: "En la ficha", master: "Personaje del máster", plantilla: "Plantilla del compendio", jugador: "Jugador" };

function htmlTarjetaPersonaje(panel) {
    const cuerpo = pestana === "objetos" ? htmlObjetos(panel) : pestana === "artes" ? htmlArtes(panel) : htmlValores(panel);
    const tocado = Object.keys(IR.apartadosTocados(panel)).length;
    return `<section class="ir-tarjeta${panel.bloqueo ? " bloqueada" : ""}" data-tarjeta="${escaparHtml(panel.clave)}">
        <div class="ir-cabecera">
            <span class="ir-titulo">${escaparHtml(panel.pj.nombre || panel.nombre)}${tocado ? ' <span class="ir-cambiado" title="Con cambios sin guardar">●</span>' : ""}</span>
            <span class="ir-fuente">${escaparHtml(FUENTES[panel.fuente] ?? "")}${panel.pj.esNpc ? ` · NPC${panel.pj.npc?.piso ? ` · piso ${panel.pj.npc.piso}` : ""}` : ` · nivel ${panel.pj.nivel}`}</span>
            <button type="button" class="btn-objeto" data-accion="cerrarPanel" title="Quitar el panel" aria-label="Quitar el panel">${iconoSao("cancelar")}</button>
        </div>
        ${panel.bloqueo ? `<p class="aviso-zona">${escaparHtml(panel.bloqueo)}</p>` : ""}
        <div class="ir-cuerpo">${cuerpo}</div>
    </section>`;
}

/* Panel compartido: objetos comunes y catálogo de artes _______________________________ */

const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function objetosFiltrados() {
    const f = prefs.objetos;
    const busqueda = normalizar(f.busqueda.trim());
    return estado.comun.objetos.filter(e => (f.vista === "todos" || (f.vista === "ocultos") === Boolean(e.oculto))
        && (!f.piso || e.piso === f.piso)
        && (!busqueda || normalizar(e.nombre).includes(busqueda)));
}

function artesFiltradas() {
    const f = prefs.artes;
    const busqueda = normalizar(f.busqueda.trim());
    return estado.comun.artes.filter(e => (f.origen === "todo" || e.origen === f.origen)
        && (!busqueda || normalizar(e.arte.nombre).includes(busqueda)));
}

function fichas(nombre, opciones, actual) {
    return `<div class="fichas-sao" role="radiogroup" data-filtro="${nombre}">${Object.entries(opciones).map(([valor, texto]) =>
        `<button type="button" class="ficha-sao" role="radio" data-valor="${escaparHtml(valor)}" aria-checked="${String(valor) === String(actual)}">${escaparHtml(texto)}</button>`).join("")}</div>`;
}

/* Apartados con su número (solo los que tienen algo) y las listas plegables */
function htmlApartados(tipo, entradas, categoriaDe, etiquetaDe, orden, casillaDe) {
    const f = prefs[tipo];
    const porCategoria = new Map();
    for (const entrada of entradas) {
        const cat = categoriaDe(entrada);
        if (!porCategoria.has(cat)) porCategoria.set(cat, []);
        porCategoria.get(cat).push(entrada);
    }
    const categorias = [...orden.filter(c => porCategoria.has(c)), ...[...porCategoria.keys()].filter(c => !orden.includes(c))];
    if (f.categoria !== "todo" && !porCategoria.has(f.categoria)) f.categoria = "todo";
    const opciones = { todo: `Todo (${entradas.length})`, ...Object.fromEntries(categorias.map(c => [c, `${etiquetaDe(c)} (${porCategoria.get(c).length})`])) };
    const visibles = f.categoria === "todo" ? categorias : [f.categoria];
    const listas = visibles.map(c => seccion(etiquetaDe(c), porCategoria.get(c).map(casillaDe).join(""),
        { clave: `comun|${tipo}|${c}`, contador: `${porCategoria.get(c).length}` })).join("");
    return `${fichas(`${tipo}-categoria`, opciones, f.categoria)}
        <div class="ir-soltar" data-panel="comun" data-zona="${tipo === "objetos" ? "comunes" : "catalogo"}">
            ${listas || `<p class="lista-vacia">${entradas.length ? "" : "Nada con estos filtros."} Suelta aquí para ${tipo === "objetos" ? "copiarlo a los objetos comunes" : "añadirla al catálogo de la sala"}.</p>`}
        </div>`;
}

function htmlListaObjetosComunes() {
    return htmlApartados("objetos", objetosFiltrados(), e => e.categoria, c => CATEGORIAS_OBJETO[c] ?? c, Object.keys(CATEGORIAS_OBJETO),
        e => casilla({ panel: "comun", zona: "comunes", id: e.id }, {
            objeto: e.objeto, clase: e.oculto ? "oculto" : "",
            extra: `<span class="ir-piso">${e.piso ? `P${e.piso}` : "—"}</span>
                <button type="button" class="ir-ojo" data-accion="ocultar" data-id="${escaparHtml(e.id)}"
                    title="${e.oculto ? "Oculto a los jugadores: mostrar" : "Visible: ocultar a los jugadores"}"
                    aria-label="${e.oculto ? "Mostrar a los jugadores" : "Ocultar a los jugadores"}">${iconoSao(e.oculto ? "ocultar" : "ver")}</button>`
        }));
}

function htmlListaCatalogo() {
    return htmlApartados("artes", artesFiltradas(), e => e.categoria, etiquetaCategoria, ctx.categoriasCatalogo(),
        e => casilla({ panel: "comun", zona: "catalogo", id: e.id }, {
            arte: e.arte, extra: `<span class="ir-piso">${e.origen === "sala" ? "Sala" : "Base"}</span>`
        }));
}

function htmlTarjetaComun() {
    const comun = estado.comun;
    let cuerpo;
    if (pestana === "objetos") {
        const f = prefs.objetos;
        cuerpo = `<div class="ir-filtros">
                <input type="search" data-busqueda="objetos" placeholder="Buscar" aria-label="Buscar objetos comunes" value="${escaparHtml(f.busqueda)}">
                <button type="button" class="btn-pastilla-sao" data-accion="crearObjeto">+ Crear objeto</button>
            </div>
            <div class="ir-filtros">
                ${fichas("objetos-vista", { visibles: "Visibles", ocultos: "Ocultos", todos: "Todos" }, f.vista)}
                <div class="ir-piso-filtro">
                    <label for="irPisoFiltro">${f.piso ? "Piso" : "Todos los pisos"}</label>
                    <input type="number" id="irPisoFiltro" min="0" max="100" value="${f.piso}" aria-label="Piso (0 = todos)">
                </div>
            </div>
            <div class="ir-lista-comun" data-lista="objetos">${htmlListaObjetosComunes()}</div>`;
    } else if (pestana === "artes") {
        const f = prefs.artes;
        const motivo = comun.haySala ? null : "Entra en tu sala para crear artes en su catálogo.";
        cuerpo = `<div class="ir-filtros">
                <input type="search" data-busqueda="artes" placeholder="Buscar" aria-label="Buscar en el catálogo" value="${escaparHtml(f.busqueda)}">
                <button type="button" class="btn-pastilla-sao" data-accion="crearArte" ${motivo ? `disabled title="${escaparHtml(motivo)}"` : ""}>+ Crear arte</button>
            </div>
            <div class="ir-filtros">${fichas("artes-origen", { todo: "Todo", sala: "De la sala", base: "Base" }, f.origen)}</div>
            ${comun.haySala ? "" : `<p class="aviso-zona">Sin sala: el catálogo solo sirve para sacar artes.</p>`}
            <div class="ir-lista-comun" data-lista="artes">${htmlListaCatalogo()}</div>`;
    } else {
        const abiertos = estado.paneles.filter(p => !p.bloqueo).length;
        const motivo = abiertos ? "" : "disabled title=\"Abre algún personaje\"";
        cuerpo = `<p class="aviso-zona">Para los ${abiertos} personaje${abiertos === 1 ? "" : "s"} abierto${abiertos === 1 ? "" : "s"} que se pueden cambiar.</p>
            <div class="ir-atajos">
                <button type="button" class="btn-pastilla-sao" data-accion="vidaMax" ${motivo}>Vida al máximo</button>
                <button type="button" class="btn-pastilla-sao" data-accion="paMax" ${motivo}>PA al máximo</button>
            </div>
            <div class="ir-valores">
                ${["cor", "experiencia"].map(campo => `<div class="ranura">
                    <span class="ranura-icono" data-icono="${ETIQUETAS_VALOR[campo][1]}"></span>
                    <label class="ranura-etiqueta" for="irTodos-${campo}">${campo === "cor" ? "Cor" : "EXP"} a cada uno</label>
                    <input type="number" id="irTodos-${campo}" min="0" max="10000000" value="0">
                    <button type="button" class="btn-pastilla-sao" data-accion="sumarTodos" data-campo="${campo}" ${motivo}>Dar</button>
                </div>`).join("")}
            </div>`;
    }
    return `<section class="ir-tarjeta comun" data-tarjeta="comun">
        <div class="ir-cabecera">
            <span class="ir-titulo">Objetos comunes y artes</span>
            <span class="ir-fuente">${pestana === "artes" ? "Catálogo de artes" : pestana === "objetos" ? "Objetos comunes" : "Atajos"}</span>
            <button type="button" class="btn-objeto" data-accion="cerrarPanel" title="Quitar el panel" aria-label="Quitar el panel">${iconoSao("cancelar")}</button>
        </div>
        <div class="ir-cuerpo">${cuerpo}</div>
    </section>`;
}

/* Barra: paneles, pestañas, Dar y lo elegido ___________________________________________ */

const panelesAbiertos = () => (estado.comun ? 1 : 0) + estado.paneles.length;

function pintarBarra() {
    const lleno = panelesAbiertos() >= IR.MAX_PANELES;
    const motivoLleno = `Como mucho ${IR.MAX_PANELES} paneles: quita alguno.`;
    const chip = (clave, texto, abierto, titulo = "") => `<button type="button" class="ficha-sao" role="checkbox" data-abrir="${escaparHtml(clave)}"
        aria-checked="${abierto}" ${!abierto && lleno ? `disabled title="${escaparHtml(motivoLleno)}"` : titulo ? `title="${escaparHtml(titulo)}"` : ""}>${escaparHtml(texto)}</button>`;
    const abiertas = new Set(estado.paneles.map(p => p.clave));
    const personajes = ctx.personajes();
    const npcAbiertos = estado.paneles.filter(p => p.pj.esNpc);
    el("irPaneles").innerHTML = chip("comun", "Objetos comunes y artes", Boolean(estado.comun))
        + personajes.map(p => chip(p.clave, p.nombre, abiertas.has(p.clave), p.tipo === "jugador" ? (p.conectado ? "Jugador conectado" : "Jugador desconectado: solo se puede mirar") : "")).join("")
        + npcAbiertos.map(p => chip(p.clave, p.pj.nombre || p.nombre, true, "Quitar el panel")).join("")
        + `<button type="button" class="btn-pastilla-sao" data-accion="elegirNpc" ${lleno ? `disabled title="${escaparHtml(motivoLleno)}"` : ""}>+ NPC</button>`;
    el("irPestanas").innerHTML = Object.entries(PESTANAS).map(([clave, [texto, icono]]) =>
        `<button type="button" class="ficha-sao" role="radio" data-pestana="${clave}" aria-checked="${clave === pestana}"><span class="ficha-icono">${iconoSao(icono)}</span><span>${texto}</span></button>`).join("");
    el("irDar").setAttribute("aria-checked", String(dar));
    pintarElegido();
    const deshacerBtn = el("btnDeshacerInventarioRapido");
    deshacerBtn.disabled = !IR.puedeDeshacer(estado);
    el("irPista").textContent = pista || (cargando ? "Cargando…" : "Arrastra para mover: sin Ctrl una unidad, con Ctrl la pila entera. En táctil, mantén pulsado.");
}

function pintarElegido() {
    const caja = el("irSeleccion");
    const objeto = elegido && !["memoria", "sinEquipar", "oniricas", "artesNpc", "catalogo", "comunes"].includes(elegido.zona) ? IR.objetoEnHueco(estado, elegido) : null;
    const arte = elegido && ["memoria", "sinEquipar", "oniricas", "artesNpc"].includes(elegido.zona) ? IR.arteEnHueco(estado, elegido) : null;
    const panel = elegido && IR.panelDe(estado, elegido.panel);
    if (!(objeto || arte) || !panel || panel.bloqueo) {
        caja.hidden = true;
        caja.innerHTML = "";
        return;
    }
    const tope = objeto ? IR.topeCantidad(estado, elegido) : 1;
    const cantidad = objeto && tope > 1 ? `
        <button type="button" class="btn-objeto" data-accion="menos" title="Una menos" aria-label="Una menos" ${objeto.cantidad <= 1 ? "disabled" : ""}><span class="ir-signo">−</span></button>
        <span class="ir-cantidad-elegida">${objeto.cantidad}</span>
        <button type="button" class="btn-objeto" data-accion="mas" title="Una más" aria-label="Una más" ${objeto.cantidad >= tope ? "disabled" : ""}><span class="ir-signo">+</span></button>` : "";
    caja.hidden = false;
    caja.innerHTML = `<span class="ir-elegido-nombre">${escaparHtml((objeto ?? arte).nombre || "Sin nombre")}</span>${cantidad}
        <button type="button" class="btn-objeto" data-accion="borrar" title="Quitar (Supr)" aria-label="Quitar">${iconoSao("descartar")}</button>`;
}

function pintarTarjetas() {
    const tarjetas = [...(estado.comun ? [htmlTarjetaComun()] : []), ...estado.paneles.map(htmlTarjetaPersonaje)];
    const contenedor = el("irTarjetas");
    contenedor.dataset.paneles = String(Math.max(1, tarjetas.length));
    ventana().querySelector(".modal-dialog").dataset.paneles = String(Math.max(1, tarjetas.length));
    // Los − / + de los números y los iconos los pone el observador de prepararFormularioSao (inicializar)
    contenedor.innerHTML = tarjetas.length ? tarjetas.join("")
        : `<p class="lista-vacia">Elige arriba los personajes o el panel de objetos comunes y artes.</p>`;
    contenedor.querySelectorAll(".ir-tarjeta").forEach(tarjeta => observadorTarjetas.observe(tarjeta));
    ajustarTopes();
}

/* Tarjetas que bajan con la rueda: cada una es sticky con top = lo que le sobra respecto a lo que se ve (0 si cabe,
   negativo si es más alta). Así, la que ya se ha visto entera baja con las demás y se puede usar sin volver a subir */
const MARGEN_TOPE = 8;
function ajustarTopes() {
    const cuerpo = ventana().querySelector(".modal-body");
    const visible = cuerpo.clientHeight - MARGEN_TOPE;
    el("irTarjetas").querySelectorAll(".ir-tarjeta").forEach(tarjeta => {
        tarjeta.style.setProperty("--tope", `${Math.min(0, visible - tarjeta.offsetHeight)}px`);
    });
}
const observadorTarjetas = new ResizeObserver(() => ajustarTopes());

function pintar() {
    pintarBarra();
    pintarTarjetas();
}

/* Solo la lista del panel compartido (al escribir en el buscador, para no perder el foco) */
function pintarListaComun() {
    const lista = el("irTarjetas").querySelector(".ir-lista-comun");
    if (!lista) return;
    lista.innerHTML = lista.dataset.lista === "objetos" ? htmlListaObjetosComunes() : htmlListaCatalogo();
}

/* Abrir y quitar paneles ________________________________________________________________ */

async function abrirPaneles(claves) {
    const nuevas = claves.filter(c => c !== "comun" && !IR.panelDe(estado, c)).slice(0, IR.MAX_PANELES - panelesAbiertos());
    if (claves.includes("comun") && !estado.comun) IR.ponerComun(estado, ctx.comun());
    if (!nuevas.length) return pintar();
    cargando = true;
    pintarBarra();
    try {
        const datos = await ctx.cargarPaneles(nuevas);
        const errores = [];
        for (const clave of nuevas) {
            const d = datos.get(clave);
            if (!d || d.error) { if (d?.error) errores.push(`${d.nombre ?? "Personaje"}: ${d.error}`); continue; }
            if (IR.panelDe(estado, clave) || panelesAbiertos() >= IR.MAX_PANELES) continue;
            const panel = IR.anadirPanelPersonaje(estado, { clave, ...d });
            if (!panel.bloqueo && d.fuente === "jugador") panel.bloqueo = IR.motivoNoGuardarJugador(panel.pj);
        }
        if (errores.length) ctx.aviso("Inventario rápido", errores);
    } finally {
        cargando = false;
    }
    guardarPrefs();
    pintar();
}

async function quitarPanel(clave) {
    if (clave === "comun") {
        if ((estado.comun?.cambiosObjetos.length || estado.comun?.cambiosArtes.length)
            && !await ctx.confirmar({ titulo: "Quitar el panel", texto: "Hay cambios sin guardar en los objetos comunes o el catálogo. ¿Quitarlo y perderlos?" })) return;
        estado.comun = null;
    } else {
        const panel = IR.panelDe(estado, clave);
        if (!panel) return;
        if (Object.keys(IR.apartadosTocados(panel)).length
            && !await ctx.confirmar({ titulo: "Quitar el panel", texto: `${panel.pj.nombre || "Este personaje"} tiene cambios sin guardar. ¿Quitarlo y perderlos?` })) return;
        IR.quitarPanel(estado, clave);
    }
    if (elegido?.panel === clave) elegido = null;
    // Lo de deshacer puede tocar paneles que ya no están: se empieza de nuevo
    estado.deshacer = [];
    guardarPrefs();
    pintar();
}

/* Lista de NPC para añadir (con buscador): los de la sesión y las plantillas del compendio */
function pintarListaNpc() {
    const caja = el("irListaNpc");
    const busqueda = normalizar(el("irBuscarNpc").value.trim());
    const { sesion, plantillas } = ctx.npcs();
    const abiertas = new Set(estado.paneles.map(p => p.clave));
    const filas = (lista) => lista.filter(n => !busqueda || normalizar(n.nombre).includes(busqueda)).map(n => `
        <button type="button" class="ficha-sao" data-abrir="${escaparHtml(n.clave)}" ${abiertas.has(n.clave) ? "disabled title=\"Ya está abierto\"" : ""}>
            ${escaparHtml(n.nombre)}${n.piso ? ` · piso ${n.piso}` : ""}</button>`).join("");
    const deSesion = filas(sesion);
    const dePlantillas = filas(plantillas);
    caja.querySelector(".ir-npc-lista").innerHTML = `
        <h6 class="titulo-ranuras">En la sesión</h6><div class="fichas-sao">${deSesion || '<p class="lista-vacia">Ninguno.</p>'}</div>
        <h6 class="titulo-ranuras">Compendio de NPC</h6><div class="fichas-sao">${dePlantillas || '<p class="lista-vacia">Ninguno.</p>'}</div>`;
}

/* Arrastrar _____________________________________________________________________________ */

let arrastre = null;
let tras = false; // acaba de soltar: el click que viene no elige

function modoActual() {
    return { pila: arrastre?.pila ?? false, dar };
}

function resaltar() {
    if (!arrastre?.activo) return;
    const modo = modoActual();
    arrastre.motivos = new Map();
    // Las casillas de una lista compartida valen lo que la lista: se prueba una vez
    const porLista = new Map();
    for (const nodo of el("irTarjetas").querySelectorAll(".ir-hueco, .ir-soltar")) {
        const dir = dirDe(nodo);
        if (mismaDir(dir, arrastre.dir)) continue;
        const lista = nodo.closest(".ir-soltar");
        if (lista && lista !== nodo && !porLista.has(lista)) porLista.set(lista, IR.motivoSoltar(estado, arrastre.dir, dirDe(lista), modo));
        const motivo = lista ? porLista.get(lista) ?? IR.motivoSoltar(estado, arrastre.dir, dir, modo) : IR.motivoSoltar(estado, arrastre.dir, dir, modo);
        if (lista && !porLista.has(lista)) porLista.set(lista, motivo);
        arrastre.motivos.set(nodo, motivo);
        nodo.classList.toggle("ir-valido", !motivo);
        nodo.classList.toggle("ir-invalido", Boolean(motivo));
    }
}

function limpiarResaltado() {
    el("irTarjetas").querySelectorAll(".ir-valido, .ir-invalido, .ir-encima").forEach(n => n.classList.remove("ir-valido", "ir-invalido", "ir-encima"));
}

function empezarArrastre() {
    if (!arrastre || arrastre.activo) return;
    arrastre.activo = true;
    const fantasma = document.createElement("div");
    fantasma.className = "ir-fantasma";
    fantasma.innerHTML = arrastre.nodo.querySelector(".ir-icono")?.innerHTML ?? "";
    ventana().appendChild(fantasma);
    arrastre.fantasma = fantasma;
    moverFantasma(arrastre.x, arrastre.y);
    ventana().classList.add("ir-arrastrando");
    resaltar();
    if (arrastre.tactil) navigator.vibrate?.(20);
}

function moverFantasma(x, y) {
    if (!arrastre?.fantasma) return;
    // Sigue al dedo o al ratón: la posición solo se puede dar desde aquí
    arrastre.fantasma.style.setProperty("--x", `${x - 22}px`);
    arrastre.fantasma.style.setProperty("--y", `${y - 22}px`);
}

function destinoEn(x, y) {
    const nodo = document.elementFromPoint(x, y);
    return nodo?.closest?.("#irTarjetas .ir-hueco, #irTarjetas .ir-soltar, #irPestanas [data-pestana]") ?? null;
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
    if (!arrastre.tactil && e.ctrlKey !== arrastre.pila) {
        arrastre.pila = e.ctrlKey;
        resaltar();
    }
    moverFantasma(e.clientX, e.clientY);
    const destino = destinoEn(e.clientX, e.clientY);
    if (destino === arrastre.encima) return;
    arrastre.encima?.classList.remove("ir-encima");
    arrastre.encima = destino;
    clearTimeout(arrastre.temporizadorPestana);
    if (!destino) { ponerPista(""); return; }
    if (destino.dataset.pestana) {
        // Sobre una pestaña: al rato se cambia (para llevar un arte de la lista de objetos, etc.)
        arrastre.temporizadorPestana = setTimeout(() => {
            if (pestana === destino.dataset.pestana) return;
            pestana = destino.dataset.pestana;
            pintar();
            resaltar();
        }, ESPERA_PESTANA_MS);
        return;
    }
    destino.classList.add("ir-encima");
    const motivo = arrastre.motivos?.get(destino);
    ponerPista(motivo ?? (motivo === null ? textoSoltar(arrastre.dir, dirDe(destino)) : ""));
}

/* Lo que pasará al soltar (la pista mientras se arrastra) */
function textoSoltar(desde, hacia) {
    const deArtes = [...IR.ZONAS_ARTE, "catalogo"].includes(desde.zona);
    if (hacia.zona === "catalogo") return "Soltar: copiar al catálogo de la sala";
    if (hacia.zona === "comunes") return "Soltar: copiar a los objetos comunes (oculto)";
    if (deArtes) return desde.panel === hacia.panel ? "Soltar: mover aquí" : dar && desde.zona !== "catalogo" ? "Soltar: dar (se quita de su sitio)" : "Soltar: copiar";
    if (desde.zona === "clave") return "Soltar: mover aquí";
    return arrastre?.pila ? "Soltar: la pila entera" : "Soltar: una unidad";
}

function ponerPista(texto) {
    pista = texto;
    el("irPista").textContent = texto || "Arrastra para mover: sin Ctrl una unidad, con Ctrl la pila entera. En táctil, mantén pulsado.";
}

async function alSoltar(e) {
    if (!arrastre) return;
    const { activo, dir } = arrastre;
    const destino = activo ? destinoEn(e.clientX, e.clientY) : null;
    const modo = modoActual();
    cancelarArrastre();
    if (!activo) return;
    tras = true;
    setTimeout(() => { tras = false; }, 0);
    if (!destino || destino.dataset.pestana) return;
    const hacia = dirDe(destino);
    if (mismaDir(hacia, dir)) return;
    let r = IR.soltar(estado, dir, hacia, modo);
    if (r.pregunta) {
        const ok = await ctx.confirmar({ titulo: "Nombre repetido", texto: r.pregunta });
        if (!ok) return;
        r = IR.soltar(estado, dir, hacia, { ...modo, sustituir: true });
    }
    if (!r.ok) {
        ponerPista(r.motivo ?? "");
        return;
    }
    reproducir("click");
    elegido = null;
    pista = "";
    pintar();
}

function cancelarArrastre() {
    if (!arrastre) return;
    clearTimeout(arrastre.temporizador);
    clearTimeout(arrastre.temporizadorPestana);
    arrastre.fantasma?.remove();
    ventana().classList.remove("ir-arrastrando");
    limpiarResaltado();
    arrastre = null;
    pista = "";
}

function alPulsar(e) {
    if (e.button > 0 || cargando) return;
    if (e.target.closest("button, input")) return;
    const nodo = e.target.closest(".ir-hueco[data-lleno]");
    if (!nodo) return;
    const dir = dirDe(nodo);
    const panel = dir.panel === "comun" ? estado.comun : IR.panelDe(estado, dir.panel);
    if (!panel) return;
    const tactil = e.pointerType !== "mouse";
    arrastre = { dir, nodo, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, activo: false, tactil, pila: tactil || e.ctrlKey };
    if (tactil) arrastre.temporizador = setTimeout(empezarArrastre, ESPERA_TACTIL_MS);
}

/* Acciones ________________________________________________________________________________ */

function elegir(nodo) {
    if (tras) return;
    const dir = dirDe(nodo);
    elegido = mismaDir(elegido, dir) ? null : dir;
    el("irTarjetas").querySelectorAll(".ir-hueco.elegido").forEach(n => n.classList.remove("elegido"));
    if (elegido) nodo.classList.add("elegido");
    pintarElegido();
}

function trasCambio(hecho) {
    if (!hecho) return;
    reproducir("click");
    pintar();
}

function accionElegido(accion) {
    if (!elegido) return;
    if (accion === "menos") return trasCambio(IR.cambiarCantidad(estado, elegido, -1));
    if (accion === "mas") return trasCambio(IR.cambiarCantidad(estado, elegido, 1));
    if (accion === "borrar") {
        const hecho = IR.borrar(estado, elegido);
        if (hecho) elegido = null;
        trasCambio(hecho);
    }
}

function deshacerUno() {
    if (!IR.deshacer(estado)) return;
    elegido = null;
    reproducir("click");
    pintar();
}

/* Crear con los formularios de la ficha (ventanas hijas) */
function crearObjeto() {
    const pjFalso = { baul: [], inventario: [], calcularCaracteristicas: () => {} };
    ventana().dataset.haciaHija = "1";
    ctx.abrirCrearObjeto("baul", {
        pj: pjFalso, origen: ventana(), libre: true,
        alTerminar: () => { if (pjFalso.baul[0]) IR.anadirComun(estado, pjFalso.baul[0], prefs.objetos.piso || null); }
    });
}

function crearArte() {
    const pjFalso = new PJ();
    ventana().dataset.haciaHija = "1";
    ctx.abrirEditorArte(null, ventana(), {
        pj: pjFalso, libre: true, sinCompartir: true,
        alTerminar: () => { if (pjFalso.artes[0]) IR.anadirArteCatalogo(estado, pjFalso.artes[0]); }
    });
}

async function alClic(e) {
    const boton = e.target.closest("button");
    if (boton?.dataset.abrir) {
        const clave = boton.dataset.abrir;
        const abierto = clave === "comun" ? Boolean(estado.comun) : Boolean(IR.panelDe(estado, clave));
        if (abierto) return quitarPanel(clave);
        el("irListaNpc").hidden = true;
        return abrirPaneles([clave]);
    }
    if (boton?.dataset.pestana) {
        pestana = boton.dataset.pestana;
        elegido = null;
        guardarPrefs();
        return pintar();
    }
    const accion = boton?.dataset.accion;
    if (accion) {
        e.preventDefault();
        if (accion === "cerrarPanel") return quitarPanel(boton.closest("[data-tarjeta]").dataset.tarjeta);
        if (accion === "elegirNpc") {
            const caja = el("irListaNpc");
            caja.hidden = !caja.hidden;
            if (!caja.hidden) { pintarListaNpc(); el("irBuscarNpc").focus(); }
            return;
        }
        if (["menos", "mas", "borrar"].includes(accion)) return accionElegido(accion);
        if (accion === "ocultar") return trasCambio(IR.cambiarOcultoComun(estado, boton.dataset.id));
        if (accion === "crearObjeto") return crearObjeto();
        if (accion === "crearArte") return crearArte();
        if (accion === "vidaMax") return trasCambio(IR.aTodos(estado, "vida"));
        if (accion === "paMax") return trasCambio(IR.aTodos(estado, "puntosArte"));
        if (accion === "sumarTodos") {
            const campo = boton.dataset.campo;
            return trasCambio(IR.sumarATodos(estado, campo, el(`irTodos-${campo}`).value));
        }
        return;
    }
    const filtro = boton?.closest("[data-filtro]");
    if (filtro) {
        const [tipo, campo] = filtro.dataset.filtro.split("-");
        prefs[tipo][campo] = boton.dataset.valor;
        guardarPrefs();
        return pintar();
    }
    const nodo = e.target.closest("#irTarjetas .ir-hueco[data-lleno]");
    if (nodo) elegir(nodo);
}

function alCambiarCampo(e) {
    const input = e.target;
    if (input.dataset.campo && input.dataset.panel) {
        IR.fijarValor(estado, input.dataset.panel, input.dataset.campo, input.value);
        return pintar(); // también si no cambia: vuelve al valor que vale
    }
    if (input.id === "irPisoFiltro") {
        prefs.objetos.piso = Math.max(0, Math.min(100, Math.trunc(Number(input.value) || 0)));
        guardarPrefs();
        pintar();
    }
}

function alEscribir(e) {
    const tipo = e.target.dataset.busqueda;
    if (tipo) {
        prefs[tipo].busqueda = e.target.value;
        pintarListaComun();
    }
    if (e.target.id === "irBuscarNpc") pintarListaNpc();
}

function alTecla(e) {
    if (e.target.closest("input, textarea")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        return deshacerUno();
    }
    if (!elegido) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); accionElegido("borrar"); }
    else if (e.key === "+") accionElegido("mas");
    else if (e.key === "-") accionElegido("menos");
}

/* Guardar y cerrar ________________________________________________________________________ */

async function guardar() {
    const conCambios = estado.paneles.map(panel => ({ panel, apartados: IR.apartadosTocados(panel) }))
        .filter(({ panel, apartados }) => !panel.bloqueo && Object.keys(apartados).length);
    const boton = el("btnGuardarInventarioRapido");
    boton.disabled = true;
    try {
        // Primero los jugadores (un solo evento): si falla, no se guarda nada
        const jugadores = conCambios.filter(({ panel }) => panel.fuente === "jugador");
        if (jugadores.length) {
            const cambios = Object.fromEntries(jugadores.map(({ panel, apartados }) => [panel.ref, apartados]));
            try {
                await ctx.enviarJugadores(cambios);
            } catch (error) {
                console.warn("No se pudieron enviar los cambios", error);
                ctx.aviso("Inventario rápido", ["No se pudieron enviar los cambios a los jugadores. Comprueba la conexión y vuelve a intentarlo."]);
                return;
            }
        }
        for (const { panel, apartados } of conCambios) {
            if (panel.fuente !== "jugador") ctx.guardarPanel(panel, apartados);
        }
        if (estado.comun) await ctx.guardarComun(estado.comun);
        const nombres = conCambios.map(({ panel }) => panel.pj.nombre || panel.nombre);
        if (nombres.length) ctx.aviso("Inventario rápido", [`Guardado: ${nombres.join(", ")}.`]);
        reproducir("click");
        permitirCerrar = true;
        modal().hide();
    } finally {
        boton.disabled = false;
    }
}

/** Abre la ventana (menú del inventario, modo máster) con los paneles de la última vez */
export async function abrirInventarioRapido() {
    if (!ctx) return;
    estado = IR.crearEstado();
    pestana = prefs.pestana;
    elegido = null;
    permitirCerrar = false;
    pista = "";
    el("irListaNpc").hidden = true;
    const disponibles = new Set([...ctx.personajes().map(p => p.clave), ...ctx.npcs().sesion.map(n => n.clave), ...ctx.npcs().plantillas.map(n => n.clave)]);
    const claves = prefs.paneles.filter(c => c === "comun" || disponibles.has(c));
    pintar();
    modal().show();
    await abrirPaneles(claves.length ? claves : ["comun"]);
}

export function inicializarInventarioRapido(contexto) {
    ctx = contexto;
    const v = ventana();
    prepararFormularioSao(el("formInventarioRapido"));
    observadorTarjetas.observe(v.querySelector(".modal-body"));
    v.addEventListener("click", alClic);
    v.addEventListener("change", alCambiarCampo);
    v.addEventListener("input", alEscribir);
    v.addEventListener("keydown", alTecla);
    el("irTarjetas").addEventListener("pointerdown", alPulsar);
    el("irTarjetas").addEventListener("contextmenu", (e) => { if (e.target.closest(".ir-hueco")) e.preventDefault(); });
    document.addEventListener("pointermove", alMover);
    document.addEventListener("pointerup", alSoltar);
    document.addEventListener("pointercancel", cancelarArrastre);
    // Táctil: mientras se arrastra, la página no se desplaza
    document.addEventListener("touchmove", (e) => { if (arrastre?.activo) e.preventDefault(); }, { passive: false });
    el("irDar").innerHTML = `<span class="ficha-icono">${iconoSao("transfusionDar")}</span><span>Dar</span>`;
    el("irDar").addEventListener("click", () => {
        dar = !dar;
        el("irDar").setAttribute("aria-checked", String(dar));
        reproducir("click");
    });
    el("btnDeshacerInventarioRapido").addEventListener("click", deshacerUno);
    el("btnGuardarInventarioRapido").addEventListener("click", guardar);
    // Apartados plegados: se recuerdan
    v.addEventListener("toggle", (e) => {
        const clave = e.target.dataset?.plegable;
        if (!clave) return;
        prefs.plegados = prefs.plegados.filter(c => c !== clave);
        if (!e.target.open) prefs.plegados.push(clave);
        guardarPrefs();
    }, true);
    // Cerrar con cambios pregunta (no al ir a una ventana hija: confirmar, crear objeto o arte)
    v.addEventListener("hide.bs.modal", (e) => {
        if (permitirCerrar || v.dataset.haciaHija || !IR.hayCambios(estado)) return;
        e.preventDefault();
        ctx.confirmar({ titulo: "Cambios sin guardar", texto: "Hay cambios sin guardar en el inventario rápido. ¿Cerrar y perderlos?" }).then(ok => {
            if (!ok) return;
            permitirCerrar = true;
            modal().hide();
        });
    });
    v.addEventListener("hidden.bs.modal", () => cancelarArrastre());
    // Al volver de una ventana hija (crear objeto o arte), con lo nuevo
    v.addEventListener("shown.bs.modal", () => pintar());
}
