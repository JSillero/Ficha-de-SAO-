/* Campañas del máster en la interfaz (reglas en campanas.js; .claude/rules/master.md):
 * - Campaña actual: la de la sala (salas/{codigo}.campana). Se pone en campanas.setCampanaActual y en la sesión de
 *   personajes del máster (setCampanaSesion) al entrar, al salir o cuando el máster la cambia.
 * - Máster en su sala: sincroniza los objetos comunes (meta con la lista de campañas) y el compendio de NPC, crea la
 *   campaña de la sala si no tiene (con el nombre de la sala), corrige su nombre en la sala si se renombró, y la
 *   primera vez pasa a ella lo que no tenía campaña (meta.migrado). Las artes suyas del catálogo de la sala pasan
 *   a la biblioteca (migrarArtesSala, desde alCambiarArtesSala de interfaz.js).
 * - #modalSala (#campanaSala, solo el máster): campaña (fichas + «+ Nueva»), ocultar artes de pisos superiores,
 *   piso más alto de las artes (acordeón) y sala de prueba. Cada cambio = 1 escritura en el documento de la sala.
 * - Sala de prueba: al salir con el botón, confirmación con la lista de lo que se borra de este navegador.
 * ctx (inicializarCampanas, desde interfaz.js): esMaster, aviso(titulo, lineas), confirmar({ titulo, texto, lineas }),
 *   alCambiarCampana() (repinta catálogo y listas), artesSala() (entradas del catálogo de la sala). */
import * as campanas from "./campanas.js";
import * as objetos from "./compendioObjetos.js";
import * as npc from "./compendio.js";
import * as master from "./personajesMaster.js";
import { escaparHtml } from "./html.js";
import { reproducir } from "./sonidos.js";
import { sincronizarObjetosComunes, subirObjetosComunes } from "./interfazCompendioObjetos.js";
import { sincronizarCompendioNpc, subirCompendio } from "./interfazMaster.js";
import { getEstadoOnline, soyMasterDeSala, configSala, cambiarConfigSala, alCambiarConfigSala, alCambiarSesionOnline,
    setAntesDeSalirSala, repintarMisSalas, quitarArtesDeSalaSinAviso, misSalasOnline } from "./interfazOnline.js";

let ctx = null;
const el = (id) => document.getElementById(id);
let codigoPreparado = null; // sala (código) cuya campaña ya se ha preparado en esta sesión
let preparando = null;

/** Campaña de la sala actual para el máster (con su nombre de la biblioteca) o null */
const campanaSala = () => configSala()?.campana ?? null;

/* Campaña actual ________________________________________________________________ */

/* forzar: avisar aunque no cambie la campaña (han cambiado el piso más alto u ocultar artes) */
function aplicarCampanaActual(forzar = false) {
    const { sala } = getEstadoOnline();
    const id = sala ? campanaSala()?.id ?? null : null;
    const cambia = id !== campanas.getCampanaActual();
    campanas.setCampanaActual(id);
    if (ctx.esMaster) master.setCampanaSesion(sala && soyMasterDeSala() ? id : null);
    if (cambia || forzar) ctx.alCambiarCampana();
}

/* Máster: la sala tiene campaña, el nombre está al día y lo antiguo ya tiene campaña */
async function prepararCampanaSala() {
    const { sala } = getEstadoOnline();
    // Hasta que llega el documento de la sala no se sabe su campaña (alCambiarConfigSala vuelve a llamar)
    if (!ctx.esMaster || !sala || !soyMasterDeSala() || !configSala().cargada || codigoPreparado === sala.codigo) return;
    if (preparando) return preparando;
    preparando = (async () => {
        const codigo = sala.codigo;
        const [okObjetos, okNpc] = await Promise.all([sincronizarObjetosComunes(), sincronizarCompendioNpc()]);
        if (!okObjetos || !okNpc || getEstadoOnline().sala?.codigo !== codigo) return; // sin nube: se reintenta al volver
        let meta = objetos.metaPropio();
        const antes = JSON.stringify(meta);
        // Una campaña que ya no está en la lista (se borró en la biblioteca) cuenta como ninguna: la sala pasa a una
        // con su nombre
        let campana = campanaSala();
        if (campana && !campanas.listar(meta).some(c => c.id === campana.id)) campana = null;
        if (!campana) {
            const existente = campanas.campanaPorNombre(sala.nombre, meta);
            if (existente) campana = existente;
            else ({ meta, campana } = campanas.conCampanaNueva(meta, sala.nombre));
        }
        const nombre = campanas.nombreCampana(campana.id, meta);
        if (!meta.migrado) {
            const n = npc.migrarSinCampana(campana.id) + objetos.migrarSinCampana(campana.id);
            meta = { ...meta, migrado: true };
            if (n) ctx.aviso("Campañas", [`Lo que tenías en la biblioteca (${n}) pasa a la campaña ${nombre}.`,
                "Puedes moverlo a General o a otra campaña desde la biblioteca."]);
        }
        if (JSON.stringify(meta) !== antes) objetos.setMetaPropio(meta);
        const sinCambios = campanaSala()?.id === campana.id && campanaSala()?.nombre === nombre;
        if (!sinCambios) await cambiarConfigSala({ campana: { id: campana.id, nombre } });
        codigoPreparado = codigo;
        await Promise.all([subirObjetosComunes(), subirCompendio()]);
    })().catch(error => console.warn("No se pudo preparar la campaña de la sala:", error))
        .finally(() => { preparando = null; aplicarCampanaActual(); pintarCampanaSala(); });
    return preparando;
}

/** Tras guardar la biblioteca: vuelve a comprobar la campaña de la sala (renombrada o borrada) */
export function refrescarCampanaSala() {
    codigoPreparado = null;
    return prepararCampanaSala();
}

/* Máster: sus artes del catálogo de la sala pasan a la biblioteca con la campaña de la sala (mismo id, así las fichas
   que las tienen siguen reconociéndolas) y se quitan de la sala. Una vez por arte: después ya no están en la sala */
let migrandoArtes = false;
export async function migrarArtesSala() {
    const { sala, usuario } = getEstadoOnline();
    if (!ctx?.esMaster || !sala || !soyMasterDeSala() || migrandoArtes) return;
    const suyas = ctx.artesSala().filter(a => a.autor === usuario?.uid);
    if (!suyas.length) return;
    await prepararCampanaSala();
    const campana = campanaSala()?.id;
    if (!campana || codigoPreparado !== sala.codigo) return;
    migrandoArtes = true;
    try {
        suyas.forEach(({ id, arte, categoria }) => {
            if (!objetos.entradaDe(id)) objetos.anadirArte(arte, { categoria, campana, id });
        });
        await subirObjetosComunes();
        if (objetos.info().pendiente) return; // no se ha podido subir: se quedan en la sala hasta la próxima vez
        await quitarArtesDeSalaSinAviso(suyas.map(a => a.id));
        ctx.alCambiarCampana();
    } finally {
        migrandoArtes = false;
    }
}

/* Ventana de la sala _____________________________________________________________ */

function pintarCampanaSala() {
    const contenedor = el("campanaSala");
    const { sala } = getEstadoOnline();
    const visible = Boolean(ctx.esMaster && sala && soyMasterDeSala());
    contenedor.hidden = !visible;
    if (!visible) return;
    const config = configSala();
    const meta = objetos.metaPropio();
    const actual = config.campana?.id ?? null;
    const lista = campanas.listar(meta);
    if (actual && !lista.some(c => c.id === actual)) lista.push(config.campana);
    el("fichasCampanaSala").innerHTML = lista.map(c => `<button type="button" class="ficha-sao" role="radio"
            data-campana="${escaparHtml(c.id)}" aria-checked="${c.id === actual}">${escaparHtml(c.nombre)}</button>`).join("")
        + `<button type="button" class="ficha-sao" data-accion="nueva" title="Crear una campaña con el nombre de la sala"
            aria-label="Crear una campaña nueva">+ Nueva</button>`;
    el("ocultarArtesPisoSala").checked = config.ocultarArtesPiso;
    el("detallesPisoArtesSala").hidden = !config.ocultarArtesPiso;
    const input = el("pisoArtesSala");
    if (document.activeElement !== input && !temporizadorPisoArtes) input.value = config.pisoArtes;
    pintarResumenPisoArtes();
    el("pruebaSala").checked = config.prueba;
}

function pintarResumenPisoArtes() {
    const piso = Number(el("pisoArtesSala").value) || 1;
    const pisoSala = Math.trunc(Number(el("pisoSala").value)) || 1;
    el("resumenPisoArtesSala").textContent = `Piso ${piso}`;
    el("avisoPisoArtesSala").textContent = piso < pisoSala ? "Más bajo que el de la sala" : "";
    el("pisoArtesSala").dispatchEvent(new Event("change")); // − / + (actualizarPaso)
}

const avisoSala = (texto) => { el("avisoSala").textContent = texto; };
const cambiar = (cambios) => cambiarConfigSala(cambios).catch(error => {
    console.warn("No se pudo cambiar la sala:", error);
    avisoSala("No se pudo guardar el cambio de la sala.");
    pintarCampanaSala();
});

let temporizadorPisoArtes = null;
function inicializarVentanaSala() {
    el("fichasCampanaSala").addEventListener("click", async (e) => {
        const boton = e.target.closest("button");
        if (!boton) return;
        reproducir("click");
        let meta = objetos.metaPropio();
        let campana;
        if (boton.dataset.accion === "nueva") {
            ({ meta, campana } = campanas.conCampanaNueva(meta, getEstadoOnline().sala?.nombre));
            objetos.setMetaPropio(meta);
            subirObjetosComunes();
        } else {
            campana = campanas.listar(meta).find(c => c.id === boton.dataset.campana) ?? campanaSala();
        }
        if (!campana || campana.id === campanaSala()?.id) return pintarCampanaSala();
        await cambiar({ campana: { id: campana.id, nombre: campana.nombre } });
        avisoSala(`La sala usa la campaña ${campana.nombre}.`);
    });
    el("ocultarArtesPisoSala").addEventListener("change", (e) => {
        el("detallesPisoArtesSala").hidden = !e.target.checked;
        cambiar({ ocultarArtesPiso: e.target.checked, pisoArtes: Number(el("pisoArtesSala").value) || configSala().pisoArtes });
    });
    el("pisoArtesSala").addEventListener("input", () => {
        const input = el("pisoArtesSala");
        if (input.value === "") return;
        pintarResumenPisoArtes();
        clearTimeout(temporizadorPisoArtes);
        temporizadorPisoArtes = setTimeout(() => {
            temporizadorPisoArtes = null;
            cambiar({ pisoArtes: input.value });
        }, 700);
    });
    el("pisoSala").addEventListener("input", pintarResumenPisoArtes);
    el("pruebaSala").addEventListener("change", (e) => cambiar({ prueba: e.target.checked }));
    el("modalSala").addEventListener("show.bs.modal", pintarCampanaSala);
}

/* Sala de prueba _________________________________________________________________ */

/* Contenido de una campaña en la biblioteca: { npc, objetos, artes } */
function contenidoDe(campana) {
    return {
        npc: npc.listar().filter(p => p.campana === campana).length,
        objetos: objetos.listar().filter(o => o.campana === campana).length,
        artes: objetos.listarArtes().filter(a => a.campana === campana).length
    };
}
const textoContenido = ({ npc: n, objetos: o, artes: a }) => [
    n && `${n} NPC`, o && `${o} objeto${o === 1 ? "" : "s"}`, a && `${a} arte${a === 1 ? "" : "s"}`
].filter(Boolean).join(", ") || "vacía";

/* Antes de salir con el botón: en una sala de prueba suya pregunta si borrar lo local. Devuelve lo que hay que hacer
   después de salir (la sesión ya es la local), o nada */
async function antesDeSalir(sala) {
    if (!ctx.esMaster || !soyMasterDeSala() || !configSala().prueba) return null;
    const campana = campanaSala();
    const solos = master.soloEnSesion(sala.codigo); // al salir, la ficha vuelve a la sesión sin sala: también se borra el de la pantalla
    let otras = 0;
    try {
        otras = (await misSalasOnline()).filter(s => s.codigo !== sala.codigo && s.campana?.id === campana?.id).length;
    } catch {
        otras = 1; // sin saberlo, la campaña no se borra
    }
    const borrarCampana = Boolean(campana) && !otras;
    const lineas = [
        solos.length ? `Personajes y NPC que solo estaban en esta sala: ${solos.map(p => p.nombre).join(", ")}` : null,
        campana ? (borrarCampana
            ? `La campaña ${campana.nombre} y su contenido (${textoContenido(contenidoDe(campana.id))})`
            : `La campaña ${campana.nombre} se queda: la usa${otras === 1 ? "" : "n"} ${otras} sala${otras === 1 ? "" : "s"} más`) : null,
        "La sesión de esta sala en este navegador"
    ].filter(Boolean);
    const borrar = await ctx.confirmar({ titulo: "Salir de la sala de prueba",
        texto: "Se borrará de este navegador (Cancelar sale de la sala sin borrar nada):", lineas });
    if (!borrar) return null;
    return () => {
        const borrados = master.borrarSesion(sala.codigo);
        if (borrarCampana) borrarContenidoCampana(campana.id);
        ctx.aviso("Sala de prueba", [`Borrado: ${borrados.length} personaje${borrados.length === 1 ? "" : "s"}${borrarCampana ? ` y la campaña ${campana.nombre}` : ""}.`]);
        ctx.alCambiarCampana();
    };
}

function borrarContenidoCampana(campana) {
    npc.listar().filter(p => p.campana === campana).forEach(p => npc.borrarPlantilla(p.id));
    [...objetos.listar(), ...objetos.listarArtes()].filter(e => e.campana === campana).forEach(e => objetos.borrarEntrada(e.id));
    // Lo de General oculto en ella deja de estarlo
    npc.listar().filter(p => p.ocultaEn?.includes(campana)).forEach(p => npc.cambiarCampana(p.id, campanas.GENERAL, p.ocultaEn.filter(c => c !== campana)));
    [...objetos.listar(), ...objetos.listarArtes()].filter(e => e.ocultaEn?.includes(campana))
        .forEach(e => objetos.cambiarCampana(e.id, campanas.GENERAL, e.ocultaEn.filter(c => c !== campana)));
    objetos.setMetaPropio(campanas.conCampanaBorrada(objetos.metaPropio(), campana));
    subirObjetosComunes();
    subirCompendio();
}

/* Inicio __________________________________________________________________________ */

export function inicializarCampanas(contexto) {
    ctx = contexto;
    if (ctx.esMaster) {
        inicializarVentanaSala();
        setAntesDeSalirSala(antesDeSalir);
    }
    let salaAntes = null;
    alCambiarSesionOnline((estado) => {
        const codigo = estado?.usuario ? estado.sala?.codigo ?? null : null;
        if (codigo === salaAntes) return;
        salaAntes = codigo;
        aplicarCampanaActual();
        if (codigo) prepararCampanaSala();
    });
    alCambiarConfigSala(() => {
        aplicarCampanaActual(true);
        prepararCampanaSala();
        if (el("modalSala").classList.contains("show")) pintarCampanaSala();
        repintarMisSalas();
    });
}
