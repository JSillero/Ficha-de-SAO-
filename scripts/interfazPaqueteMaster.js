/* Importar y exportar del máster: ventanas (#modalExportarMaster, #modalImportarMaster). Lo de los datos está en
 * paqueteMaster.js. Se abre desde el menú de opciones (Máster → Exportar / Importar) y los botones de importar de los
 * compendios y del historial abren la misma vista previa con solo su apartado (importarConVistaPrevia).
 *
 * Además, Exportar grupo… (#modalExportarGrupo): protagonistas y personajes del máster para el generador de contenido.
 *
 * Las filas de NPC, objetos y artes llevan su destino: la campaña de la sala o General (ficha en cada fila y «Todo:»
 * por apartado; sin sala, todo a General y no se ve). Las artes van a la biblioteca del máster (compendioObjetos.js).
 *
 * ctx (desde interfaz.js): artesSala(), aviso, crearVentanaHija,
 *   candidatosGrupo() (candidatosExportarGrupo de interfazMaster.js), pedirFichasJugadores([{ jugador, id }]),
 *   abrirEditorObjeto(origen, indice, opciones), abrirEditorArte(arte, origen, opciones), abrirPerfilImportando(json,
 *   { alTerminar, alCerrar }), trasImportar: { npc, objetos, artes, recetas, personajes(ids) },
 *   y para la vista previa iconoObjeto(objeto), detalleObjeto(objeto, pj|null), etiquetaTipoEquipo(tipo, equipo),
 *   etiquetaTipoObjeto(objeto), detalleArte(arte), entradasApoyo(apoyo) → [{ texto, penalizacion }] */
import { escaparHtml } from "./html.js";
import { iconoSao, tieneIconoSao } from "./iconos.js";
import { reproducir } from "./sonidos.js";
import { cargarObjeto } from "./objetos.js";
import { cargarArte, textoRequisito } from "./artes.js";
import { cargarReceta } from "./historialCreaciones.js";
import { APARTADOS, CON_CAMPANA, contarApartados, crearPaquete, leerFichero, filasImportacion, crearFila, aplicarImportacion } from "./paqueteMaster.js";
import { getCampanaActual, nombreCampana } from "./campanas.js";
import { metaPropio } from "./compendioObjetos.js";
import { crearFicheroGrupo, nombreFicheroGrupo } from "./exportarGrupo.js";

let ctx = null;
let hija = null; // crearVentanaHija de #modalImportarMaster
const el = (id) => document.getElementById(id);
const modal = (id) => bootstrap.Modal.getOrCreateInstance(el(id));

/* Exportar ____________________________________________________________________________ */

export function abrirExportarMaster() {
    const cuantos = contarApartados({ artesSala: ctx.artesSala() });
    el("apartadosExportarMaster").innerHTML = Object.entries(APARTADOS).map(([clave, { etiqueta, icono }]) => {
        const motivo = cuantos[clave] ? "" : "No hay nada que exportar";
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

/* Exportar el grupo para el generador (exportarGrupo.js) _______________________________
 * Protagonistas de la sala (su ficha completa se pide al exportar, como el modo lectura) y personajes del máster
 * elegidos a mano, cada uno como parte del grupo o como extra. */

let candidatos = { sala: [], master: [], motivoSala: null };
let exportandoGrupo = false;

function filaCandidato(c, origen) {
    const clave = `${origen}|${c.id}`;
    const detalle = origen === "sala"
        ? [c.conectado ? "Conectado" : "Desconectado: se usa su última copia en la sala"]
        : [c.nivel ? `LV ${c.nivel}` : "", c.protagonista ? "Protagonista" : "", c.enSesion ? "En la sesión" : ""];
    // Los del máster eligen si van en el grupo (protagonista) o como extra; los de la sala siempre son del grupo
    const rol = origen === "master" ? `<span class="fichas-modo-estado" role="radiogroup" aria-label="Papel">
            ${["protagonista", "extra"].map(r => `<label class="casilla-tipo" title="${r === "protagonista" ? "Cuenta como parte del grupo" : "Se exporta aparte, para compararlo con el grupo"}">
                <input type="radio" name="rol-${escaparHtml(c.id)}" value="${r}" ${(c.protagonista ? "protagonista" : "extra") === r ? "checked" : ""}> ${r === "protagonista" ? "Grupo" : "Extra"}</label>`).join("")}
        </span>` : "";
    return `<div class="fila-objeto fila-exportar-grupo" data-candidato="${escaparHtml(clave)}">
        <span class="objeto-icono">${iconoSao(origen === "sala" ? "online" : "personaje")}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(c.nombre)}</span></div>
            <div class="objeto-detalle">${escaparHtml(detalle.filter(Boolean).join(" · "))}</div>
        </div>
        <div class="objeto-acciones">
            ${rol}
            <label title="Exportar"><input type="checkbox" data-elegido ${origen === "sala" || c.protagonista ? "checked" : ""} aria-label="Exportar ${escaparHtml(c.nombre)}"></label>
        </div>
    </div>`;
}

export function abrirExportarGrupo() {
    candidatos = ctx.candidatosGrupo();
    const seccion = (titulo, icono, lista, origen, vacio) => `<details class="ranura-desplegable" open>
        <summary><span class="ranura-icono">${iconoSao(icono)}</span><span class="ranura-etiqueta">${escaparHtml(titulo)} (${lista.length})</span></summary>
        <div class="ranura-cuerpo">
            ${lista.length ? `<div class="lista-objetos">${lista.map(c => filaCandidato(c, origen)).join("")}</div>` : `<p class="lista-vacia">${escaparHtml(vacio)}</p>`}
        </div>
    </details>`;
    el("listaExportarGrupo").innerHTML =
        seccion("Protagonistas de la sala", "online", candidatos.sala, "sala", candidatos.motivoSala ?? "Ningún jugador de la sala tiene un protagonista.")
        + seccion("Tus personajes", "personaje", candidatos.master, "master", "No tienes personajes que no sean NPC.");
    el("estadoExportarGrupo").hidden = true;
    modal("modalExportarGrupo").show();
}

async function exportarGrupo() {
    if (exportandoGrupo) return;
    const elegidas = [...el("listaExportarGrupo").querySelectorAll("[data-candidato]")]
        .filter(fila => fila.querySelector("input[data-elegido]")?.checked);
    if (!elegidas.length) return ctx.aviso("Exportar grupo", ["Elige al menos un personaje."]);
    const boton = el("btnExportarGrupo");
    const estado = el("estadoExportarGrupo");
    exportandoGrupo = true;
    boton.disabled = true;
    const entradas = [];
    const avisos = [];
    try {
        // Las fichas de los jugadores se piden todas a la vez (un solo evento)
        const deSala = elegidas.map(fila => fila.dataset.candidato.split(/\|(.+)/))
            .filter(([origen]) => origen !== "master").map(([, id]) => candidatos.sala.find(p => p.id === id)).filter(Boolean);
        if (deSala.length) {
            estado.hidden = false;
            estado.textContent = `Pidiendo ${deSala.length === 1 ? `la ficha de ${deSala[0].nombre}` : `${deSala.length} fichas`}…`;
        }
        const fichas = new Map((deSala.length ? await ctx.pedirFichasJugadores(deSala) : []).map((ficha, i) => [deSala[i].id, ficha]));
        for (const fila of elegidas) {
            const [origen, id] = fila.dataset.candidato.split(/\|(.+)/);
            if (origen === "master") {
                const c = candidatos.master.find(p => p.id === id);
                const rol = fila.querySelector('input[type="radio"]:checked')?.value ?? "extra";
                if (c) entradas.push({ rol, origen: "master", nombre: c.nombre, json: c.json });
                continue;
            }
            const c = candidatos.sala.find(p => p.id === id);
            if (!c) continue;
            const ficha = fichas.get(c.id);
            if (ficha.error) { avisos.push(`${c.nombre}: ${ficha.error}`); continue; }
            if (ficha.aviso) avisos.push(`${c.nombre}: ${ficha.aviso}`);
            entradas.push({ rol: "protagonista", origen: "sala", nombre: c.nombre, json: ficha.json });
        }
        const fecha = new Date();
        const { texto, personajes, saltados } = crearFicheroGrupo(entradas, fecha);
        saltados.forEach(nombre => avisos.push(`${nombre}: su ficha no es válida y no se ha exportado.`));
        if (!personajes.length) {
            ctx.aviso("Exportar grupo", ["No se ha exportado nada.", ...avisos]);
            return;
        }
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
        enlace.download = nombreFicheroGrupo(fecha);
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
        reproducir("click");
        modal("modalExportarGrupo").hide();
        const grupo = personajes.filter(p => p.rol === "protagonista").length;
        ctx.aviso("Exportar grupo", [`${grupo} en el grupo y ${personajes.length - grupo} extra.`,
            "Guarda el fichero en contexto-sao/protagonistas/ del repo de la ficha.", ...avisos]);
    } finally {
        exportandoGrupo = false;
        boton.disabled = false;
        estado.hidden = true;
    }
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
    filas = filasImportacion(apartados);
    pintarVistaPrevia();
    // Si se importa desde otra ventana (un compendio, el historial), al cerrar se vuelve a ella (crearVentanaHija)
    if (!el("modalImportarMaster").classList.contains("show")) hija.abrirDesde(document.querySelector(".modal.show"));
}

/* Nombre de la campaña de la sala (destino «campana»), o null sin sala */
const nombreCampanaSala = () => (getCampanaActual() ? nombreCampana(getCampanaActual(), metaPropio()) ?? "Esta campaña" : null);

function resumenApartado(lista) {
    const cuenta = (d) => lista.filter(f => f.decision === d).length;
    return [["nuevo", "nuevas"], ["sustituir", "sustituir"], ["descartar", "descartar"]]
        .map(([d, texto]) => (cuenta(d) ? `${cuenta(d)} ${texto}` : "")).filter(Boolean).join(" · ");
}

/* Icono de un arte: el arma con la que se usa o que pide, el escudo, o el de su tipo */
function iconoArte(arte) {
    const armaUso = arte.uso?.tipo === "arma" ? arte.uso.armas?.[0] : null;
    const requisitoArma = (arte.requisitos ?? []).find(req => req.tipo === "arma")?.tipos?.[0];
    const escudo = (arte.requisitos ?? []).some(req => req.tipo === "escudo");
    const arma = [armaUso, requisitoArma].find(tipo => tipo && tieneIconoSao(tipo));
    if (arma) return arma;
    if (escudo) return "escudo";
    return arte.onirica ? "onirica" : arte.tipo === "activa" ? "arteActiva" : "artePasiva";
}

/* Fichas de una fila: los valores del detalle (separados por " · ") en gris y el apoyo en verde (mejora) o rojo
   (penalización). El detalle se calcula sin el apoyo, que va aparte con sus colores */
function fichasDetalle(detalle, apoyo) {
    const fichas = String(detalle ?? "").split(" · ").map(t => t.trim()).filter(Boolean)
        .filter(t => !(apoyo && t === "Sin modificadores"))
        .map(texto => ({ texto, clase: "" }));
    if (apoyo) {
        if (apoyo.area) fichas.push({ texto: "Área · 1 turno", clase: "apoyo" });
        ctx.entradasApoyo(apoyo).forEach(e => fichas.push({ texto: e.texto, clase: e.penalizacion ? "penalizacion" : "apoyo" }));
    }
    return fichas;
}

/* Icono, línea de tipo, fichas, líneas extra y descripción de cada fila: objetos y artes enseñan lo que tienen;
   personajes y NPC, una sola línea de resumen (para ver más se editan). Es la propuesta B de tests/demoImportar.html */
function infoFila(fila) {
    const base = { icono: fila.icono ?? APARTADOS[fila.apartado].icono, tipo: fila.detalle, fichas: [], lineas: [], descripcion: "" };
    try {
        if (fila.apartado === "objetos") {
            const objeto = cargarObjeto(JSON.parse(fila.datos.json));
            const tipo = objeto.tipo === "equipo" ? ctx.etiquetaTipoEquipo(objeto.equipo.tipo, objeto.equipo) : ctx.etiquetaTipoObjeto(objeto);
            const { apoyo, ...sinApoyo } = objeto;
            return { icono: ctx.iconoObjeto(objeto), tipo: `${tipo} · ${fila.detalle}`, lineas: [],
                fichas: fichasDetalle(ctx.detalleObjeto(sinApoyo, null), apoyo), descripcion: objeto.descripcion };
        }
        if (fila.apartado === "artes") {
            const arte = cargarArte(fila.datos.arte);
            const ranuras = arte.ranuras > 1 ? ` · ${arte.ranuras} ranuras` : "";
            const requisitos = (arte.requisitos ?? []).map(textoRequisito).filter(Boolean);
            if (arte.notaRequisitos) requisitos.push(arte.notaRequisitos);
            const { apoyo, ...sinApoyo } = arte;
            return { icono: iconoArte(arte), tipo: `${fila.detalle}${ranuras}`, fichas: fichasDetalle(ctx.detalleArte(sinApoyo), apoyo),
                lineas: requisitos.length ? [`Requisitos: ${requisitos.join(" · ")}`] : [], descripcion: arte.descripcion };
        }
        if (fila.apartado === "npc" || fila.apartado === "personajes") {
            return { ...base, lineas: fila.resumen ? [fila.resumen] : [], resumen: true };
        }
    } catch { /* datos raros: lo básico */ }
    return base;
}

function htmlFila(fila, i) {
    const fichas = fila.decisiones.map(d => `<label class="casilla-tipo" title="${TITULOS_DECISION[d]}">
            <input type="radio" name="decision-${i}" value="${d}" ${fila.decision === d ? "checked" : ""}> ${DECISIONES[d]}</label>`).join("");
    // Recetas: cada objeto que da se edita aparte
    const objetosReceta = fila.apartado === "recetas"
        ? `<div class="botones-ranura objetos-receta-importar">${fila.datos.objetos.map((objeto, j) => {
            let icono = "";
            try { icono = iconoSao(ctx.iconoObjeto(cargarObjeto(objeto))); } catch { icono = ""; }
            return `<button type="button" class="btn-pastilla-sao" data-accion="editarObjeto" data-objeto="${j}" title="Ver o editar este objeto">${icono}${escaparHtml(objeto.nombre)}</button>`;
        }).join("")}</div>`
        : "";
    const info = infoFila(fila);
    // Objetos: interruptor de oculto a los jugadores (el contenedor es .form-sao)
    const oculto = fila.apartado === "objetos"
        ? `<label class="interruptor-oculto" title="Solo lo verá el máster en los objetos comunes">
            <input type="checkbox" data-oculto ${fila.datos.oculto ? "checked" : ""}> Oculto a jugadores</label>`
        : "";
    // Destino: la campaña de la sala o General (pulsar alterna)
    const campana = nombreCampanaSala();
    const destino = campana && fila.destino
        ? `<button type="button" class="ficha-sao ficha-destino" data-accion="destino" aria-pressed="${fila.destino === "campana"}"
            title="Pulsa para cambiar entre ${escaparHtml(campana)} y General">${escaparHtml(fila.destino === "campana" ? campana : "General")}</button>`
        : "";
    const editar = fila.apartado === "recetas" ? ""
        : `<button type="button" class="btn-objeto" data-accion="editar" title="Ver o editar antes de importar" aria-label="Ver o editar antes de importar">${iconoSao("editar")}</button>`;
    return `<div class="fila-objeto fila-importar${fila.decision === "descartar" ? " descartada" : ""}" data-fila="${i}">
        <span class="objeto-icono">${iconoSao(info.icono)}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera">
                <span class="objeto-nombre">${escaparHtml(fila.nombre)}</span>
                ${fila.existe ? `<span class="objeto-cantidad marca-existe" title="Ya tienes uno igual o con el mismo nombre">Ya existe</span>` : ""}
            </div>
            ${info.tipo ? `<div class="objeto-detalle">${escaparHtml(info.tipo)}</div>` : ""}
            ${info.fichas.length ? `<div class="fichas-importar">${info.fichas.map(f =>
                `<span class="ficha-importar${f.clase ? ` ${f.clase}` : ""}">${escaparHtml(f.texto)}</span>`).join("")}</div>` : ""}
            ${info.lineas.map(linea => `<div class="objeto-detalle${info.resumen ? " detalle-una-linea" : ""}" title="${escaparHtml(linea)}">${escaparHtml(linea)}</div>`).join("")}
            ${info.descripcion ? `<div class="objeto-descripcion descripcion-recortada">${escaparHtml(info.descripcion)}</div>` : ""}
            ${objetosReceta}
        </div>
        <div class="objeto-acciones">
            <span class="fichas-modo-estado" role="radiogroup" aria-label="Qué hacer">${fichas}</span>
            ${oculto}
            ${destino}
            ${editar}
        </div>
    </div>`;
}

function pintarVistaPrevia() {
    // Las ranuras abiertas se conservan al repintar
    const abiertas = new Set([...el("apartadosImportarMaster").querySelectorAll("details[open]")].map(d => d.dataset.apartado));
    const primeraVez = !el("apartadosImportarMaster").children.length;
    el("apartadosImportarMaster").innerHTML = Object.entries(APARTADOS).map(([clave, { etiqueta, icono }]) => {
        const indices = filas.map((f, i) => (f.apartado === clave ? i : -1)).filter(i => i >= 0);
        if (!indices.length) return "";
        const lista = indices.map(i => filas[i]);
        const campana = nombreCampanaSala();
        const todos = Object.entries(DECISIONES)
            .filter(([d]) => lista.some(f => f.decisiones.includes(d)))
            .map(([d, texto]) => `<button type="button" class="btn-pastilla-sao" data-todos="${d}">Todo: ${texto.toLowerCase()}</button>`).join("")
            + (clave === "objetos" ? `<button type="button" class="btn-pastilla-sao" data-todos-oculto="1">Todo: oculto</button>
                <button type="button" class="btn-pastilla-sao" data-todos-oculto="0">Todo: visible</button>` : "")
            + (campana && CON_CAMPANA.includes(clave) ? `<button type="button" class="btn-pastilla-sao" data-todos-destino="campana">Todo: ${escaparHtml(campana)}</button>
                <button type="button" class="btn-pastilla-sao" data-todos-destino="general">Todo: General</button>` : "");
        return `<details class="ranura-desplegable" data-apartado="${clave}"${abiertas.has(clave) || primeraVez ? " open" : ""}>
            <summary><span class="ranura-icono">${iconoSao(icono)}</span><span class="ranura-etiqueta">${escaparHtml(etiqueta)} (${lista.length})</span><span class="ranura-resumen">${escaparHtml(resumenApartado(lista))}</span></summary>
            <div class="ranura-cuerpo">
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
    filas[i] = crearFila(filas[i].apartado, datos, { decision: filas[i].decision, destino: filas[i].destino });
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
        const { hechos, personajes, fallos } = await aplicarImportacion(filas);
        const lineas = Object.entries(hechos)
            .filter(([, h]) => h.nuevos || h.sustituidos)
            .map(([clave, h]) => `${APARTADOS[clave].etiqueta}: ${[h.nuevos ? `${h.nuevos} nuevos` : "", h.sustituidos ? `${h.sustituidos} sustituidos` : ""].filter(Boolean).join(", ")}`);
        if (fallos.length) lineas.push(`No se pudieron importar: ${fallos.join(", ")}`);
        if (hechos.npc.nuevos || hechos.npc.sustituidos) ctx.trasImportar.npc();
        if (hechos.objetos.nuevos || hechos.objetos.sustituidos) ctx.trasImportar.objetos();
        if (hechos.artes.nuevos || hechos.artes.sustituidos) ctx.trasImportar.artes();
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
    el("btnExportarGrupo").addEventListener("click", exportarGrupo);
    // Cerrar la ventana mientras se piden las fichas no corta la exportación: el fichero se descarga igual al terminar
    el("listaExportarGrupo").classList.add("form-sao"); // interruptores y fichas Grupo / Extra
    el("btnImportarMaster").addEventListener("click", importar);
    el("filePaqueteMaster").addEventListener("change", (e) => {
        const fichero = e.target.files?.[0];
        e.target.value = "";
        if (fichero) importarConVistaPrevia(fichero);
    });
    const contenedor = el("apartadosImportarMaster");
    contenedor.classList.add("form-sao"); // fichas de Sustituir / Nuevo / Descartar
    contenedor.addEventListener("change", (e) => {
        // Oculto a los jugadores (objetos): sin repintar
        const casilla = e.target.closest("input[data-oculto]");
        if (casilla) {
            const fila = filas[Number(casilla.closest("[data-fila]")?.dataset.fila)];
            if (fila) fila.datos = { ...fila.datos, oculto: casilla.checked };
            return;
        }
        const radio = e.target.closest('input[type="radio"]');
        const i = Number(radio?.closest("[data-fila]")?.dataset.fila);
        if (!radio || !filas[i]) return;
        filas[i].decision = radio.value;
        pintarVistaPrevia();
    });
    contenedor.addEventListener("click", (e) => {
        const todosOculto = e.target.closest("[data-todos-oculto]");
        if (todosOculto) {
            reproducir("click");
            const oculto = todosOculto.dataset.todosOculto === "1";
            filas.forEach(f => { if (f.apartado === "objetos") f.datos = { ...f.datos, oculto }; });
            pintarVistaPrevia();
            return;
        }
        const todosDestino = e.target.closest("[data-todos-destino]");
        if (todosDestino) {
            reproducir("click");
            const apartado = todosDestino.closest("[data-apartado]").dataset.apartado;
            filas.forEach(f => { if (f.apartado === apartado && f.destino) f.destino = todosDestino.dataset.todosDestino; });
            pintarVistaPrevia();
            return;
        }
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
        if (boton.dataset.accion === "destino") {
            filas[i].destino = filas[i].destino === "campana" ? "general" : "campana";
            pintarVistaPrevia();
            return;
        }
        editarFila(i, boton.dataset.accion === "editarObjeto" ? Number(boton.dataset.objeto) : null);
    });
}
