/* Interfaz de la parte online: ventanas de cuenta, sala, personajes en la nube y social (amigos, grupo,
 * solicitudes y barras del grupo en la cabecera).
 * La lógica de red está en online/servicio.js; aquí solo hay DOM. interfaz.js llama a inicializarOnline
 * con lo que necesita de la ficha (contexto) y añade las opciones al menú de opciones. */
import * as servicio from "./online/servicio.js";
import { EMULADOR } from "./online/config.js";
import { configurarOrigen, setPublicador, recibirEvento, emitirPrivado, registrarManejador, PARA_TODOS } from "./eventos.js";
import { escaparHtml } from "./html.js";
import { iconoSao } from "./iconos.js";
import { ESTADOS_INFO, estiloColor } from "./estados.js";
import { reproducir } from "./sonidos.js";
import { getPreferencias, alCambiarPreferencias, prefijoComun, nombresVisibles } from "./preferencias.js";
import { getInstancia, instanciaLista, instanciaDePersonaje, recordarInstanciaPersonaje } from "./instancia.js";
import { cargarResumenFicha } from "./resumenFicha.js";
import { textoRangoPiso } from "./pisos.js";

/**
 * @typedef {Object} ContextoOnline
 * @property {boolean} [modoMaster]          en master no se recuerda el personaje de la nube abierto
 * @property {() => object} personaje          la instancia de PJ actual
 * @property {(datos: object, opciones?: { idNube?: string }) => (void|Promise)} cargarFicha  carga un JSON ya parseado
 *           (como el de un fichero); en modo máster lo añade a sus personajes
 * @property {(pregunta: { titulo: string, texto: string }) => Promise<boolean>} confirmar  ventana sí / no (confirmarSao)
 * @property {object} [master]  modo máster (interfazMaster.js): pendientesDeNube() y marcarSubido(id, idNube, json)
 * @property {() => void} marcarGuardado
 * @property {() => boolean} hayCambiosSinGuardar
 * @property {(titulo: string, lineas: string[]) => void} aviso  pop-up informativo (texto plano)
 * @property {(estado: object) => void} alCambiarEstado
 * @property {(artes: object[]) => void} alCambiarArtesSala
 * @property {(personajes: object[]) => void} [alCambiarPersonajes]  personajes conectados (para ofrecer objetos)
 * @property {() => void} actualizar            repinta la ficha (actualizarTodo) tras cambiar los amigos
 * @property {(grupo: object|null) => void} [alCambiarGrupo]  tu grupo (para el menú Social)
 * @property {() => object} resumenPropio       tu ficha resumida (resumenFicha.js), para enviarla a un compañero
 * @property {() => void} [abrirPerfil]         tu perfil (al pulsar tu fila del grupo en la cabecera)
 * @property {(titulo: string, contenido: object|string) => void} mostrarFichaResumen  ventana de la ficha resumida
 */
/** @type {ContextoOnline} */
let ctx;
/* Personaje de la nube que hay cargado (para guardar encima), o null.
   Se recuerda con la ficha (salvo en modo master): en sessionStorage (propio de cada pestaña, para tener
   varios personajes a la vez) y en localStorage (el último, para una pestaña nueva). */
const CLAVE_ID_NUBE = "fichaSAO.idNube";
let idPersonajeNube = null;

function cambiarIdNube(id) {
    idPersonajeNube = id;
    if (ctx?.modoMaster) return;
    for (const almacen of [sessionStorage, localStorage]) {
        try { id ? almacen.setItem(CLAVE_ID_NUBE, id) : almacen.removeItem(CLAVE_ID_NUBE); } catch { /* sin almacenamiento */ }
    }
}

function leerIdNube() {
    for (const almacen of [sessionStorage, localStorage]) {
        try {
            const id = almacen.getItem(CLAVE_ID_NUBE);
            if (id) return id;
        } catch { /* sin almacenamiento */ }
    }
    return null;
}
let ocupado = false;

/* Inactividad: se comprueba en local (sin peticiones) al volver a la pestaña y cada tanto */
const MINUTOS_COMPROBAR_INACTIVIDAD = 10;
/* Cambio de nombre del personaje: se publica en la sala tras este rato sin cambios (una escritura, no una por tecla) */
const RETARDO_NOMBRE_MS = 3000;
let temporizadorNombre = null;
let ultimoIdAvisado = null;

const el = (id) => document.getElementById(id);
const formatoFecha = new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short" });

export const getEstadoOnline = () => servicio.getEstado();
/** ¿Esta sesión es la del máster de la sala en la que está? */
export const soyMasterDeSala = () => servicio.soyMasterSala();
/** ¿El evento lo ha enviado el máster de la sala? (p. ej. el resultado de una creación de objeto) */
export function esDelMasterDeSala(evento) {
    const sala = servicio.getEstado().sala;
    return Boolean(sala?.master) && evento?.jugador === sala.master;
}
/** Personajes de la sala a los que se puede ofrecer algo: [{ jugador, instancia, nombre }]
 *  (sin el de esta pestaña ni los ocultos) */
export const getPersonajesSala = () => servicio.getPersonajesSala()
    .filter(p => !esDeEstaPestana(p.instancia) && !p.oculto && !p.mascota); // las mascotas solo las ve su grupo
/* ¿Es un personaje de esta pestaña? (en modo máster, cualquiera de los suyos) */
const esDeEstaPestana = (instancia) => instancia === getInstancia() || servicio.esInstanciaPropia(instancia);
export const setIdPersonajeNube = (id) => cambiarIdNube(id);
/** Todos los personajes conectados de la sala, también los de esta pestaña (en modo máster, sus "m-<id>") y los ocultos */
export const getTodosPersonajesSala = () => servicio.getPersonajesSala();

/**
 * ¿Se puede usar este nombre en la sala? Devuelve el motivo si no, o null. Los nombres son únicos en la sala:
 * uno de otro usuario (aunque esté desconectado) no se puede usar; uno tuyo sí (se sobrescribe). Sin sala, libre.
 */
export function motivoNombreNoDisponible(nombre) {
    return servicio.getEstado().sala ? servicio.motivoNombre(nombre) : null;
}

/** La ficha avisa de su personaje (nombre e idPersonaje, en cada actualizarTodo); solo se publica si cambia, con retardo */
export function avisarNombrePersonaje(nombre, id) {
    clearTimeout(temporizadorNombre);
    // Cambiar de personaje (modo máster) se aplica ya: los eventos y el grupo van con el personaje de la ficha
    if (id !== ultimoIdAvisado) {
        ultimoIdAvisado = id;
        // Un jugador lleva cada personaje con su instancia de siempre (así sigue en su grupo al volver); el máster
        // actúa con "m-<id>" y la pestaña no cambia de instancia
        if (ctx?.modoMaster) servicio.configurarPersonaje({ id });
        else usarInstanciaDelPersonaje();
    }
    temporizadorNombre = setTimeout(() => servicio.configurarPersonaje({ nombre, id }), RETARDO_NOMBRE_MS);
}

/* Instancia del personaje en la nube ___________________________________________
 * La instancia con la que un jugador lleva a su personaje en las salas (y por la que está en su grupo) se guarda
 * también en su documento de la nube (campo instancia), así sigue en el grupo desde otro navegador o dispositivo.
 * La de la nube manda sobre la del navegador. Se lee al cargar de la nube y al iniciar sesión con un personaje de
 * la nube abierto (una lectura), y se escribe solo si la nube aún no tiene ninguna (una escritura) o al guardar. */
const instanciasNube = new Map(); // idNube → { idPersonaje, instancia | null }: lo último leído o escrito
let instanciaNubeLista = Promise.resolve();

/* Apunta lo que dice la nube de un personaje (json = texto de la ficha) */
function apuntarInstanciaNube(idNube, json, instancia) {
    let idPersonaje = null;
    try { idPersonaje = JSON.parse(json)?.idPersonaje ?? null; } catch { /* ficha ilegible */ }
    instanciasNube.set(idNube, { idPersonaje, instancia: instancia || null });
    if (idPersonaje && instancia) recordarInstanciaPersonaje(idPersonaje, instancia);
}

/* Instancia que hay que guardar con la ficha en ese documento: la que ya tiene si es de este personaje; si no, la actual */
function instanciaParaGuardar(idNube, idPersonaje) {
    const conocida = idNube ? instanciasNube.get(idNube) : null;
    return conocida?.idPersonaje === idPersonaje && conocida.instancia ? conocida.instancia : getInstancia();
}

/* El personaje de la ficha pasa a su instancia (la de la nube o la de la última vez) y, si es de la nube y allí aún
   no hay ninguna, se apunta */
async function usarInstanciaDelPersonaje() {
    const id = ctx?.personaje().idPersonaje ?? ultimoIdAvisado;
    const instancia = await instanciaDePersonaje(id);
    if (id !== (ctx?.personaje().idPersonaje ?? ultimoIdAvisado)) return;
    servicio.configurarPersonaje({ instancia, id });
    const idNube = idPersonajeNube;
    const conocida = idNube ? instanciasNube.get(idNube) : null;
    if (ctx?.modoMaster || !conocida || conocida.idPersonaje !== id || conocida.instancia || !servicio.getEstado().usuario) return;
    instanciasNube.set(idNube, { idPersonaje: id, instancia });
    try {
        await servicio.guardarInstanciaPersonaje(idNube, instancia);
    } catch (error) {
        instanciasNube.set(idNube, conocida);
        console.warn("No se pudo guardar la instancia del personaje en la nube:", error);
    }
}

/* Con sesión y un personaje de la nube abierto: lee su instancia de la nube y la usa (antes de entrar en una sala) */
function comprobarInstanciaNube() {
    instanciaNubeLista = (async () => {
        const idNube = idPersonajeNube;
        if (ctx.modoMaster || !idNube || !servicio.getEstado().usuario) return;
        try {
            const { json, instancia } = await servicio.leerPersonajeNube(idNube);
            apuntarInstanciaNube(idNube, json, instancia);
        } catch (error) {
            console.warn("No se pudo leer la instancia del personaje de la nube:", error);
            return;
        }
        if (idNube === idPersonajeNube) await usarInstanciaDelPersonaje();
    })();
    return instanciaNubeLista;
}

/**
 * Modo máster en su sala: lo que necesita la cabecera, o null si no lleva la sala como máster.
 * { uid, registro: { uid: { id: { nombre } } }, estados: { id: {...} }, conectados: Set("uid|id") }
 */
/* Modo máster: personajes de jugadores que no respondieron al pedirles la ficha (pedirFichaJugador). Cuentan como
   desconectados hasta que den señales de vida: un evento suyo, una respuesta tardía o su entrada de la sala reescrita
   (otra instancia u otro "visto", p. ej. al volver a entrar). "jugador|id" → { instancia, visto } */
const sinRespuesta = new Map();
function marcarSinRespuesta(jugador, id, instancia) {
    const entrada = servicio.getPersonajesSala().find(p => p.jugador === jugador && p.id === id);
    sinRespuesta.set(`${jugador}|${id}`, { instancia, visto: entrada?.visto ?? null });
}
function sigueSinResponder(p) {
    const clave = `${p.jugador}|${p.id}`;
    const marca = sinRespuesta.get(clave);
    if (!marca) return false;
    if (marca.instancia === p.instancia && marca.visto === (p.visto ?? null)) return true;
    sinRespuesta.delete(clave);
    return false;
}
/** Ha llegado algo de esta instancia: si estaba marcada como sin respuesta, vuelve a contar como conectada */
function senalDeVida(instancia) {
    if (!instancia || !sinRespuesta.size) return;
    let cambia = false;
    for (const [clave, marca] of sinRespuesta) {
        if (marca.instancia === instancia) { sinRespuesta.delete(clave); cambia = true; }
    }
    if (cambia) ctx.alCambiarPersonajes?.(servicio.getPersonajesSala());
}

export function getSalaMaster() {
    const { usuario, sala } = servicio.getEstado();
    if (!ctx?.modoMaster || !usuario || !sala || sala.master !== usuario.uid) return null;
    return {
        uid: usuario.uid,
        registro: servicio.getRegistroSala(),
        estados: servicio.getEstadosSala(),
        conectados: new Set(servicio.getPersonajesSala().filter(p => p.id && !sigueSinResponder(p)).map(p => `${p.jugador}|${p.id}`)),
        ocultos: new Set(sala.ocultos ?? [])
    };
}
/** Modo máster: oculta o muestra un personaje (como en la ventana de la sala) */
export const ocultarPersonajeSala = (jugador, nombre, ocultar) => servicio.cambiarOculto(jugador, nombre, ocultar);
export const claveOcultoSala = (jugador, nombre) => servicio.claveOculto(jugador, nombre);
/** ¿El máster ha ocultado a este personaje tuyo (por su nombre)? Los ocultos no empiezan turno a la vez ni lo provocan. */
export function estaOcultoEnSala(nombre) {
    const { usuario, sala } = servicio.getEstado();
    return Boolean(usuario && sala) && (sala.ocultos ?? []).includes(servicio.claveOculto(usuario.uid, nombre));
}
export const publicarPersonajesMaster = (lista) => servicio.publicarPersonajesMaster(lista)
    .catch(error => console.warn("No se pudieron poner tus personajes en la sala:", error));
export const echarPersonajeSala = (jugador, id) => servicio.echarPersonaje(jugador, id);
/** Motivo por el que un nombre no puede estar en la sala según un registro (el de la sala si no se pasa) */
export const motivoNombreSala = (nombre, registro) => servicio.motivoNombre(nombre, registro);
export const mensajeErrorOnline = (error) => servicio.mensajeError(error);
/* Compendio de NPC del máster (lo gestiona interfazMaster.js con compendio.js) */
export const leerCompendioNube = () => servicio.leerCompendio("npc");
export const guardarCompendioNube = (cambios) => servicio.guardarPaginasCompendio(cambios, "npc");
/* Objetos comunes (interfazCompendioObjetos.js): el máster lee y sube el suyo; los jugadores leen el del máster de
   su sala (siNoEs: si no ha cambiado desde la copia que tienen, solo se lee el índice) */
export const leerObjetosComunesNube = (dueno = null, siNoEs = null) => servicio.leerCompendio("objetos", dueno, siNoEs);
export const guardarObjetosComunesNube = (cambios) => servicio.guardarPaginasCompendio(cambios, "objetos");
/* Historial de creaciones del máster (interfazCreacion.js con historialCreaciones.js): solo lo lee y escribe él */
export const leerHistorialCreacionesNube = (siNoEs = null) => servicio.leerCompendio("creaciones", null, siNoEs);
export const guardarHistorialCreacionesNube = (cambios) => servicio.guardarPaginasCompendio(cambios, "creaciones");
/** uid del máster de la sala en la que estás (null sin sala) */
export const masterDeLaSala = () => servicio.getEstado().sala?.master ?? null;
export const usuarioOnline = () => servicio.getEstado().usuario?.uid ?? null;
export const haySesionOnline = () => Boolean(servicio.getEstado().usuario);
export const alCambiarSesionOnline = (cb) => servicio.alCambiarEstado(cb);

export async function inicializarOnline(contexto) {
    ctx = contexto;
    // ?emulador: franja para no confundir el emulador local con la nube real
    document.getElementById("avisoEmulador").hidden = !EMULADOR;
    // Modo máster: en su sala entran sus personajes de la sesión, no la pestaña
    if (ctx.modoMaster && ctx.master?.proveedorSala) servicio.configurarMaster(ctx.master.proveedorSala);
    if (!ctx.modoMaster) idPersonajeNube = leerIdNube();
    inicializarCuenta();
    inicializarSala();
    inicializarPersonajesNube();

    servicio.alCambiarEstado(estado => {
        // Los pop-ups que se emitan llevan el nombre del personaje (no el del usuario); con sala, se envían
        configurarOrigen({ jugador: estado.usuario?.uid ?? null, oculto: servicio.personajeLocalOculto,
            // Lo ve todo solo la pestaña del máster en modo máster: una de jugador con la misma cuenta, como un jugador
            esMaster: servicio.esMasterEnSala, enMiGrupo: (otra) => servicio.enMiGrupo(otra),
            // NPC y jefes del máster (registro de la sala): sus pop-ups siempre resumidos para los jugadores
            esNpc: (otra) => servicio.getPersonajesSala().some(p => p.instancia === otra && p.npc && !p.mascota), // una mascota, como un compañero
            // Con la mascota en la ficha, sus pop-ups salen con su instancia
            instancia: servicio.instanciaEventos, esPropia: servicio.esInstanciaPropia });
        setPublicador(estado.sala ? servicio.publicarEvento : null);
        if (!estado.usuario && idPersonajeNube) cambiarIdNube(null);
        pintarCuenta();
        pintarSala();
        ctx.alCambiarEstado(estado);
    });
    servicio.alRecibirEvento(evento => {
        senalDeVida(evento?.instancia);
        recibirEvento(evento);
    });
    servicio.alCambiarArtesSala(artes => ctx.alCambiarArtesSala(artes));
    servicio.alCambiarPiso(() => pintarPisoSala());
    el("pisoSala").addEventListener("input", alEditarPisoSala);
    servicio.alCambiarPersonajes(lista => {
        ctx.alCambiarPersonajes?.(lista);
        if (el("modalSala").classList.contains("show")) pintarJugadores();
        // Conectados / desconectados del grupo y quién se puede invitar o añadir
        actualizarHudGrupo();
        if (el("modalGrupo").classList.contains("show")) pintarGrupo();
        if (el("modalAnadirAmigo").classList.contains("show")) pintarAnadirAmigo();
    });
    servicio.alCambiarEstadosSala(() => {
        ctx.alCambiarEstadosSala?.();
        // El máster ve la notoriedad y la alerta de cada personaje en la ventana de la sala
        if (el("modalSala").classList.contains("show")) pintarJugadores();
    });
    servicio.alCambiarGrupo(grupo => {
        actualizarHudGrupo();
        if (el("modalGrupo").classList.contains("show")) pintarGrupo();
        ctx.alCambiarGrupo?.(grupo);
    });
    servicio.alSalirGrupo(({ motivo, nombre, propio }) => {
        const quien = propio === false ? nombre || "Tu personaje" : null;
        ctx.aviso("Grupo", [motivo === "echado"
            ? (quien ? `El líder ha sacado a ${quien} del grupo.` : "El líder te ha sacado del grupo.")
            : (quien ? `El grupo de ${quien} se ha disuelto.` : "El grupo se ha disuelto.")]);
    });
    inicializarSocial();
    servicio.alSalirSala(({ motivo, nombre, detalle }) => {
        if (motivo === "expulsado") {
            ctx.aviso("Sala", [`El máster te ha sacado de ${nombre}.`, "Puedes volver a entrar desde Tus salas."]);
        } else if (motivo === "nombre") {
            ctx.aviso("Sala", [`Has salido de ${nombre}: ${detalle}`, "Cambia el nombre de tu personaje para volver a entrar."]);
        } else {
            ctx.aviso("Sala", [`Has salido de ${nombre} por inactividad (${servicio.HORAS_INACTIVIDAD_SALA} h sin hacer nada).`,
                "Puedes volver a entrar desde Tus salas."]);
        }
    });

    // Inactividad (local) y cierre de la pestaña (quita su personaje de la sala)
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") servicio.comprobarInactividad();
    });
    setInterval(() => servicio.comprobarInactividad(), MINUTOS_COMPROBAR_INACTIVIDAD * 60 * 1000);
    window.addEventListener("pagehide", () => servicio.alCerrarPestana());
    // Diagnóstico: con ?debug, fichaProbarDesconexion() en la consola prueba la petición de cerrar la pestaña
    if (new URLSearchParams(location.search).has("debug")) {
        window.fichaProbarDesconexion = () => servicio.probarDesconexion().then(resultado => { console.info(resultado); return resultado; });
    }

    // La instancia de esta pestaña tiene que estar comprobada (pestaña duplicada) antes de entrar en la sala
    // y, para un jugador, ser la de la última vez de su personaje (si sigue libre): así sigue en su grupo
    const idInicial = ctx.personaje().idPersonaje;
    const instancia = ctx.modoMaster ? await instanciaLista : await instanciaDePersonaje(idInicial);
    servicio.configurarPersonaje({ instancia, nombre: ctx.personaje().nombre, id: idInicial });
    // Con la sesión abierta, antes de volver a la sala, la instancia guardada en la nube (otro dispositivo)
    servicio.iniciar({ antesDeEntrar: comprobarInstanciaNube });
}

function abrir(id) {
    const ventana = el(id);
    ventana.dataset.sinSonidoAbrir = "1"; // ya ha sonado el clic del menú
    bootstrap.Modal.getOrCreateInstance(ventana).show();
}

function cerrar(id) {
    bootstrap.Modal.getInstance(el(id))?.hide();
}

/* Ejecuta una operación de red con el aviso de la ventana; evita dobles clics */
async function operar(idAviso, operacion) {
    if (ocupado) return;
    ocupado = true;
    el(idAviso).textContent = "";
    document.body.classList.add("online-ocupado");
    try {
        return await operacion();
    } catch (error) {
        console.warn(error);
        el(idAviso).textContent = servicio.mensajeError(error);
    } finally {
        ocupado = false;
        document.body.classList.remove("online-ocupado");
    }
}

/* Cuenta ______________________________________________________________________ */

let modoRegistro = false;

export function abrirCuenta() {
    el("avisoSesion").textContent = "";
    pintarCuenta();
    abrir("modalCuenta");
}

function pintarCuenta() {
    const { usuario } = servicio.getEstado();
    el("formSesion").hidden = Boolean(usuario);
    el("panelCuenta").hidden = !usuario;
    el("btnAceptarSesion").hidden = Boolean(usuario);
    if (usuario) {
        el("modalCuentaLabel").textContent = "Cuenta";
        el("cuentaNombre").textContent = usuario.nombre;
        el("cuentaEmail").textContent = usuario.email ? `(${usuario.email})` : "";
        el("cuentaNuevoNombre").value = usuario.nombre;
        return;
    }
    const titulo = modoRegistro ? "Crear cuenta" : "Iniciar sesión";
    el("modalCuentaLabel").textContent = titulo;
    el("btnAceptarSesion").title = titulo;
    el("btnAceptarSesion").setAttribute("aria-label", titulo);
    el("btnCambiarModoSesion").textContent = modoRegistro ? "Ya tengo cuenta" : "Crear una cuenta";
    el("btnRecuperarContrasena").hidden = modoRegistro;
    document.querySelectorAll("[data-solo-registro]").forEach(campo => { campo.hidden = !modoRegistro; });
    el("sesionContrasena").autocomplete = modoRegistro ? "new-password" : "current-password";
}

function inicializarCuenta() {
    el("btnCambiarModoSesion").addEventListener("click", () => {
        reproducir("click");
        modoRegistro = !modoRegistro;
        el("avisoSesion").textContent = "";
        pintarCuenta();
    });

    el("formSesion").addEventListener("submit", (e) => {
        e.preventDefault();
        reproducir("click");
        const email = el("sesionEmail").value.trim();
        const contrasena = el("sesionContrasena").value;
        const nombre = el("sesionNombre").value.trim();
        if (modoRegistro && !nombre) {
            el("avisoSesion").textContent = "Escribe tu nombre de jugador.";
            return;
        }
        operar("avisoSesion", async () => {
            if (modoRegistro) await servicio.registrarse(email, contrasena, nombre);
            else await servicio.iniciarSesion(email, contrasena);
            comprobarInstanciaNube(); // las salas esperan a que termine (entrar)
            el("sesionContrasena").value = "";
            cerrar("modalCuenta");
            ctx.aviso("Sesión iniciada", [`Hola, ${servicio.getEstado().usuario.nombre}. Ya puedes entrar en una sala.`]);
        });
    });

    el("btnRecuperarContrasena").addEventListener("click", () => {
        reproducir("click");
        const email = el("sesionEmail").value.trim();
        if (!email) {
            el("avisoSesion").textContent = "Escribe tu correo y vuelve a pulsar.";
            return;
        }
        operar("avisoSesion", async () => {
            await servicio.recuperarContrasena(email);
            el("avisoSesion").textContent = `Te hemos enviado un correo a ${email} para cambiar la contraseña.`;
        });
    });

    el("btnCambiarNombre").addEventListener("click", () => {
        reproducir("click");
        const nombre = el("cuentaNuevoNombre").value.trim();
        if (!nombre) return;
        operar("avisoSesion", () => servicio.cambiarNombre(nombre));
    });

    el("btnCerrarSesion").addEventListener("click", () => {
        reproducir("click");
        operar("avisoSesion", async () => {
            await servicio.cerrarSesion();
            cerrar("modalCuenta");
        });
    });
}

/* Sala ________________________________________________________________________ */

export function abrirSala() {
    el("avisoSala").textContent = "";
    pintarSala();
    pintarMisSalas();
    abrir("modalSala");
    pintarJugadores();
}

function pintarSala() {
    const { sala } = servicio.getEstado();
    el("salaActual").hidden = !sala;
    if (!sala) return;
    el("salaActualNombre").textContent = sala.nombre;
    el("salaActualCodigo").textContent = sala.codigo;
    pintarPisoSala();
    if (el("modalSala").classList.contains("show")) pintarJugadores();
}

/* Piso de la sala: el máster lo cambia con − / + (una escritura tras dejar de pulsar); los demás solo lo ven */
let temporizadorPisoSala = null;
function pintarPisoSala() {
    const { sala, usuario } = servicio.getEstado();
    if (!sala) return;
    const input = el("pisoSala");
    const soyMaster = sala.master === usuario?.uid;
    input.readOnly = !soyMaster;
    if (document.activeElement !== input && !temporizadorPisoSala) input.value = servicio.getPisoSala();
    el("rangoPisoSala").textContent = `Niveles ${textoRangoPiso(Number(input.value) || 1)}`;
    input.dispatchEvent(new Event("change")); // repinta el − / + (actualizarPaso)
}
function alEditarPisoSala() {
    const input = el("pisoSala");
    if (input.readOnly || input.value === "") return;
    const piso = Math.min(100, Math.max(1, Math.trunc(Number(input.value)) || 1));
    el("rangoPisoSala").textContent = `Niveles ${textoRangoPiso(piso)}`;
    clearTimeout(temporizadorPisoSala);
    temporizadorPisoSala = setTimeout(() => {
        temporizadorPisoSala = null;
        servicio.cambiarPisoSala(piso).catch(error => {
            console.warn("No se pudo cambiar el piso de la sala:", error);
            pintarPisoSala();
        });
    }, 700);
}

/* Piso de la sala para la ventana de dificultad del máster (interfazDificultad.js) */
export const pisoSala = () => servicio.getPisoSala();
export const cambiarPisoSala = (piso) => servicio.cambiarPisoSala(piso);
export const alCambiarPisoSala = (cb) => servicio.alCambiarPiso(cb);
/* Campaña y opciones de la sala (interfazCampanas.js): { campana, pisoArtes, ocultarArtesPiso, prueba } */
export const configSala = () => servicio.getConfigSala();
export const cambiarConfigSala = (cambios) => servicio.cambiarConfigSala(cambios);
export const alCambiarConfigSala = (cb) => servicio.alCambiarConfigSala(cb);
/* Antes de salir de la sala con el botón (sala de prueba, interfazCampanas.js): async (sala) → función que se llama
   después de salir, o null */
let antesDeSalirSala = null;
export const setAntesDeSalirSala = (fn) => { antesDeSalirSala = fn; };
export const repintarMisSalas = () => { if (el("modalSala").classList.contains("show")) pintarMisSalas(); };

/* Jugadores conectados y sus personajes. Es el único sitio donde sale el nombre de usuario (se lee de la
 * nube solo aquí, al abrir la ventana, y queda en caché). El máster ve también los ocultos y puede ocultar
 * y mostrar personajes o echar a un jugador; los demás no ven los ocultos. */
let pintandoJugadores = 0;
async function pintarJugadores() {
    const lista = el("listaJugadoresSala");
    const { sala, usuario } = servicio.getEstado();
    if (!sala || !usuario) return;
    const soyMaster = sala.master === usuario.uid;
    const personajes = servicio.getPersonajesSala().filter(p => soyMaster || ((!p.oculto || p.jugador === usuario.uid) && !p.mascota));
    const porJugador = new Map();
    personajes.forEach(p => porJugador.set(p.jugador, [...(porJugador.get(p.jugador) ?? []), p]));
    if (!porJugador.size) {
        lista.innerHTML = `<p class="lista-vacia">No hay nadie conectado.</p>`;
        return;
    }
    const turno = ++pintandoJugadores;
    let nombres = {};
    try {
        nombres = await servicio.nombresUsuarios([...porJugador.keys()]);
    } catch (error) {
        console.warn(error);
    }
    if (turno !== pintandoJugadores) return; // ha llegado otro cambio mientras tanto

    // Solo el máster: notoriedad y alerta del sistema de cada personaje (no NPC), con − / +. Los suyos, por su ficha;
    // los de los jugadores, por lo último que han publicado en su estado de la sala
    const estadosSala = soyMaster ? servicio.getEstadosSala() : {};
    const valoresDe = (p) => {
        if (servicio.esInstanciaPropia(p.instancia)) {
            const pj = ctx.leerPersonaje?.(p.instancia);
            return { npc: Boolean(pj?.esNpc), notoriedad: Number(pj?.notoriedad) || 0, alerta: Number(pj?.alertaSistema) || 0 };
        }
        const estado = estadosSala[p.id] ?? {};
        return { npc: Boolean(p.npc), notoriedad: Number(estado.notoriedad) || 0, alerta: Number(estado.alerta) || 0 };
    };
    const contador = (p, campo, etiqueta, valor) => `
                <span class="contador-sala" title="${etiqueta}">
                    <span class="texto-online-secundario">${etiqueta}</span>
                    <button type="button" class="paso-boton" data-accion="ajuste" data-campo="${campo}" data-cambio="-1"
                        data-instancia="${escaparHtml(p.instancia)}" ${valor <= 0 ? "disabled" : ""} aria-label="Quitar un punto de ${etiqueta.toLowerCase()}">−</button>
                    <b>${valor}</b>
                    <button type="button" class="paso-boton" data-accion="ajuste" data-campo="${campo}" data-cambio="1"
                        data-instancia="${escaparHtml(p.instancia)}" aria-label="Añadir un punto de ${etiqueta.toLowerCase()}">+</button>
                </span>`;
    const contadores = (p) => {
        if (!soyMaster) return "";
        const v = valoresDe(p);
        if (v.npc) return "";
        return `<span class="contadores-sala">${contador(p, "notoriedad", "Notoriedad", v.notoriedad)}${contador(p, "alerta", "Alerta", v.alerta)}</span>`;
    };
    const filaPersonaje = (p) => `
        <div class="fila-online personaje-sala${p.oculto ? " oculto" : ""}">
            <span class="nombre-online">${escaparHtml(p.nombre || "Sin nombre")}
                <span class="texto-online-secundario">${p.instancia === getInstancia() ? "esta pestaña" : ""}${p.oculto ? `${p.instancia === getInstancia() ? " · " : ""}oculto` : ""}</span>
            </span>
            ${contadores(p)}
            ${soyMaster ? `<button type="button" class="btn-cabecera" data-accion="ocultar" data-jugador="${escaparHtml(p.jugador)}"
                data-nombre="${escaparHtml(p.nombre)}" data-oculto="${p.oculto ? "1" : ""}">${p.oculto ? "Mostrar" : "Ocultar"}</button>` : ""}
        </div>`;
    lista.innerHTML = [...porJugador.entries()]
        .sort(([a], [b]) => (a === sala.master ? -1 : b === sala.master ? 1 : (nombres[a] ?? "").localeCompare(nombres[b] ?? "")))
        .map(([jugador, suyos]) => `
            <div class="jugador-sala">
                <div class="fila-online">
                    <span class="nombre-online">${escaparHtml(nombres[jugador] ?? "Jugador")}
                        <span class="texto-online-secundario">${jugador === sala.master ? "máster" : ""}${jugador === usuario.uid ? `${jugador === sala.master ? " · " : ""}tú` : ""}</span>
                    </span>
                    ${soyMaster && jugador !== usuario.uid ? `<button type="button" class="btn-cabecera btn-online-peligro" data-accion="echar"
                        data-jugador="${escaparHtml(jugador)}" data-nombre="${escaparHtml(nombres[jugador] ?? "Jugador")}">Echar</button>` : ""}
                </div>
                ${suyos.map(filaPersonaje).join("")}
            </div>`).join("");
}

async function pintarMisSalas() {
    const lista = el("listaMisSalas");
    lista.innerHTML = `<p class="lista-vacia">Cargando…</p>`;
    try {
        const salas = await servicio.misSalas();
        const actual = servicio.getEstado().sala?.codigo;
        const { uid } = servicio.getEstado().usuario ?? {};
        lista.innerHTML = salas.length ? salas.map(sala => `
            <div class="fila-online" data-codigo="${escaparHtml(sala.codigo)}">
                <span class="nombre-online">${escaparHtml(sala.nombre)}
                    <span class="texto-online-secundario">${escaparHtml(sala.codigo)}${sala.master === uid ? " · eres el máster" : ""}${
                        sala.master === uid && sala.campana?.nombre ? ` · ${escaparHtml(sala.campana.nombre)}` : ""}${sala.master === uid && sala.prueba ? " · prueba" : ""}</span>
                </span>
                ${sala.codigo === actual
                    ? `<span class="texto-online-secundario">Estás aquí</span>`
                    : `<button type="button" class="btn-cabecera" data-accion="entrar">Entrar</button>`}
            </div>`).join("")
            : `<p class="lista-vacia">Aún no has entrado en ninguna sala.</p>`;
    } catch (error) {
        lista.innerHTML = `<p class="lista-vacia">${escaparHtml(servicio.mensajeError(error))}</p>`;
    }
}

/** Modo máster: ¿llevar a la sala los personajes de la sesión sin sala? (casilla de #modalSala, solo para esta entrada) */
export const llevarPersonajesAlEntrar = () => Boolean(el("salaLlevarPersonajes")?.checked);

function entrar(operacion) {
    operar("avisoSala", async () => {
        await instanciaNubeLista; // con la instancia del personaje ya recuperada de la nube
        let sala;
        try {
            ({ sala } = await operacion());
        } finally {
            el("salaLlevarPersonajes").checked = false;
        }
        el("salaCodigo").value = "";
        el("salaNombreNueva").value = "";
        cerrar("modalSala");
        ctx.aviso("Sala", [`Has entrado en ${sala.nombre} (código ${sala.codigo}).`, "Tus tiradas y artes se verán en la sala."]);
    });
}

function inicializarSala() {
    el("formEntrarSala").addEventListener("submit", (e) => {
        e.preventDefault();
        reproducir("click");
        entrar(() => servicio.entrarSala(el("salaCodigo").value));
    });
    el("formCrearSala").addEventListener("submit", (e) => {
        e.preventDefault();
        reproducir("click");
        const nombre = el("salaNombreNueva").value.trim();
        if (!nombre) {
            el("avisoSala").textContent = "Ponle un nombre a la sala.";
            return;
        }
        entrar(() => servicio.crearSala(nombre));
    });
    el("listaMisSalas").addEventListener("click", (e) => {
        const codigo = e.target.closest('button[data-accion="entrar"]')?.closest("[data-codigo]")?.dataset.codigo;
        if (!codigo) return;
        reproducir("click");
        entrar(() => servicio.entrarSala(codigo));
    });
    el("listaJugadoresSala").addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        if (!boton) return;
        reproducir("click");
        const { jugador, nombre } = boton.dataset;
        if (boton.dataset.accion === "ajuste") {
            // Notoriedad o alerta: los suyos se cambian aquí; los de un jugador, en su pestaña (evento privado)
            const { instancia, campo } = boton.dataset;
            const cambio = Number(boton.dataset.cambio) > 0 ? 1 : -1;
            if (servicio.esInstanciaPropia(instancia)) {
                const clave = campo === "alerta" ? "alertaSistema" : "notoriedad";
                ctx.conPersonaje?.(instancia, pj => { pj[clave] = Math.max(0, (Number(pj[clave]) || 0) + cambio); });
                pintarJugadores();
            } else {
                emitirPrivado("ajusteNotoriedad", { para: instancia, campo, cambio })
                    .catch(error => { el("avisoSala").textContent = servicio.mensajeError(error); });
            }
            return;
        }
        if (boton.dataset.accion === "ocultar") {
            operar("avisoSala", () => servicio.cambiarOculto(jugador, nombre, !boton.dataset.oculto));
        } else if (boton.dataset.accion === "echar") {
            if (!(await ctx.confirmar({ titulo: "Echar de la sala", texto: `¿Echar a ${nombre} de la sala? Podrá volver a entrar.` }))) return;
            operar("avisoSala", () => servicio.expulsar(jugador));
        }
    });
    el("btnSalirSala").addEventListener("click", async () => {
        reproducir("click");
        const sala = servicio.getEstado().sala;
        const despues = antesDeSalirSala && sala ? await antesDeSalirSala(sala) : null;
        servicio.salirSala();
        despues?.();
        pintarMisSalas();
    });
    el("btnCopiarCodigoSala").addEventListener("click", async () => {
        reproducir("click");
        const codigo = servicio.getEstado().sala?.codigo;
        try {
            await navigator.clipboard.writeText(codigo);
            el("avisoSala").textContent = `Código ${codigo} copiado.`;
        } catch {
            el("avisoSala").textContent = `Código: ${codigo}`;
        }
    });
}

/* Personajes en la nube _______________________________________________________ */

export async function guardarEnNube() {
    if (ctx.modoMaster) return guardarMasterEnNube();
    const pj = ctx.personaje();
    await operar("avisoPersonajesNube", async () => {
        let id = idPersonajeNube;
        // Ficha que no viene de la nube: si ya hay uno con el mismo nombre, se puede guardar encima
        if (!id) {
            const mismo = (await servicio.listarPersonajes()).find(p => p.nombre === pj.nombre);
            if (mismo && await ctx.confirmar({
                titulo: "Guardar en la nube",
                texto: `Ya tienes un personaje llamado "${pj.nombre}" en la nube. ¿Guardar encima? Si no, se guarda como uno nuevo.`
            })) {
                id = mismo.id;
            }
        }
        const json = pj.toJSONString();
        // Con la instancia del personaje en las salas (su grupo la necesita en cualquier dispositivo)
        const instancia = instanciaParaGuardar(id, pj.idPersonaje);
        const idNube = await servicio.guardarPersonaje(json, pj.nombre, id, instancia);
        instanciasNube.set(idNube, { idPersonaje: pj.idPersonaje, instancia });
        cambiarIdNube(idNube);
        // En una sala, el máster ve esta versión en modo lectura cuando no estás conectado
        if (servicio.getEstado().sala) servicio.guardarFichaSala(json).catch(error => console.warn("No se pudo dejar tu ficha en la sala:", error));
        ctx.marcarGuardado();
        ctx.aviso("Guardado en la nube", [pj.nombre]);
    });
    const error = el("avisoPersonajesNube").textContent;
    if (error) ctx.aviso("No se pudo guardar en la nube", [error]);
}

/* Modo máster: sube todos sus personajes que han cambiado desde la última vez, cada uno como un personaje de
   la nube normal (una escritura por personaje). Si uno no viene de la nube y ya hay otro con su nombre, pregunta. */
async function guardarMasterEnNube() {
    const master = ctx.master;
    const pendientes = master.pendientesDeNube();
    if (!pendientes.length) {
        ctx.aviso("Guardado en la nube", ["No hay cambios que subir."]);
        return;
    }
    const subidos = [];
    await operar("avisoPersonajesNube", async () => {
        const enNube = await servicio.listarPersonajes();
        for (const p of pendientes) {
            const nombre = p.resumen?.nombre || "Sin nombre";
            let id = p.idNube;
            if (!id) {
                const mismo = enNube.find(n => n.nombre === nombre);
                if (mismo && await ctx.confirmar({
                    titulo: "Guardar en la nube",
                    texto: `Ya tienes un personaje llamado "${nombre}" en la nube. ¿Guardar encima? Si no, se guarda como uno nuevo.`
                })) id = mismo.id;
            }
            master.marcarSubido(p.id, await servicio.guardarPersonaje(p.json, nombre, id), p.json);
            subidos.push(nombre);
        }
    });
    const error = el("avisoPersonajesNube").textContent;
    if (subidos.length) ctx.aviso("Guardado en la nube", subidos);
    if (error) ctx.aviso("No se pudo guardar en la nube", [error]);
}

export function abrirPersonajesNube() {
    el("avisoPersonajesNube").textContent = "";
    pintarPersonajesNube();
    abrir("modalPersonajesNube");
}

async function pintarPersonajesNube() {
    const lista = el("listaPersonajesNube");
    lista.innerHTML = `<p class="lista-vacia">Cargando…</p>`;
    try {
        const personajes = await servicio.listarPersonajes();
        lista.innerHTML = personajes.length ? personajes.map(p => `
            <div class="fila-online" data-id="${escaparHtml(p.id)}">
                <span class="nombre-online">${escaparHtml(p.nombre || "Sin nombre")}
                    <span class="texto-online-secundario">${p.actualizado ? formatoFecha.format(p.actualizado) : ""}${p.id === idPersonajeNube ? " · abierto" : ""}</span>
                </span>
                <button type="button" class="btn-cabecera" data-accion="cargar">Cargar</button>
                <button type="button" class="btn-cabecera btn-online-peligro" data-accion="borrar">Borrar</button>
            </div>`).join("")
            : `<p class="lista-vacia">No tienes personajes en la nube. Usa "Guardar en la nube" en el menú de opciones.</p>`;
    } catch (error) {
        lista.innerHTML = `<p class="lista-vacia">${escaparHtml(servicio.mensajeError(error))}</p>`;
    }
}

function inicializarPersonajesNube() {
    el("listaPersonajesNube").addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        const fila = boton?.closest("[data-id]");
        if (!fila) return;
        reproducir("click");
        const { id } = fila.dataset;
        const nombre = fila.querySelector(".nombre-online").firstChild.textContent.trim();

        if (boton.dataset.accion === "cargar") {
            // En modo máster no se pierde nada: el cargado se añade a sus personajes (o sustituye al mismo)
            if (!ctx.modoMaster && ctx.hayCambiosSinGuardar() && !(await ctx.confirmar({
                titulo: "Cargar de la nube",
                texto: "La ficha actual tiene cambios sin guardar. ¿Cargar otro personaje y perderlos?"
            }))) return;
            operar("avisoPersonajesNube", async () => {
                const { json, instancia } = await servicio.leerPersonajeNube(id);
                // Antes de cargar, para que el personaje entre con la instancia de la nube (y siga en su grupo)
                if (!ctx.modoMaster) apuntarInstanciaNube(id, json, instancia);
                // Cerrada del todo antes de cargar (al cargar puede salir una pregunta)
                const ventana = el("modalPersonajesNube");
                await new Promise(resolver => {
                    ventana.addEventListener("hidden.bs.modal", resolver, { once: true });
                    cerrar("modalPersonajesNube");
                });
                await ctx.cargarFicha(JSON.parse(json), { idNube: id });
                cambiarIdNube(id);
                // Ya con su id de la nube: su instancia (y, si la nube aún no tiene, se apunta)
                if (!ctx.modoMaster) await usarInstanciaDelPersonaje();
            });
        } else if (boton.dataset.accion === "borrar") {
            if (!(await ctx.confirmar({ titulo: "Borrar de la nube", texto: `¿Borrar ${nombre} de la nube? No se puede deshacer.` }))) return;
            operar("avisoPersonajesNube", async () => {
                await servicio.borrarPersonaje(id);
                if (id === idPersonajeNube) cambiarIdNube(null);
                await pintarPersonajesNube();
            });
        }
    });
}

/* Catálogo de la sala _________________________________________________________ */

/**
 * Comparte un arte en el catálogo de la sala. Si ya salió de un arte compartida tuya, la actualiza.
 * Devuelve el id del arte en el catálogo, o null si no se pudo (y avisa).
 * @param {object} arte
 * @param {{ id: string, autor: string }[]} artesSala lista actual de la sala
 * @param {string|null} categoria clave de GRUPOS_ARTE o texto libre (artes.js)
 */
export async function compartirArte(arte, artesSala, categoria = null) {
    const { usuario } = servicio.getEstado();
    const propia = artesSala.find(a => a.id === arte.idCatalogo && a.autor === usuario?.uid);
    try {
        const id = await servicio.guardarArteSala(arte, propia?.id ?? null, { categoria });
        ctx.aviso("Arte compartida", [`${arte.nombre} está en el catálogo de la sala.`]);
        return id;
    } catch (error) {
        ctx.aviso("No se pudo compartir", [servicio.mensajeError(error)]);
        return null;
    }
}

/**
 * Edita un arte compartida desde el catálogo (su autor o el máster). Conserva el autor original.
 * @param {{ id: string, autor: string, nombreAutor: string }} entrada la de artesSala
 * @returns {Promise<boolean>} si se guardó
 */
export async function editarArteSala(entrada, arte, categoria = null) {
    try {
        await servicio.guardarArteSala(arte, entrada.id, { categoria, autorOriginal: entrada });
        ctx.aviso("Arte actualizada", [`${arte.nombre} se ha actualizado en el catálogo de la sala.`]);
        return true;
    } catch (error) {
        ctx.aviso("No se pudo guardar", [servicio.mensajeError(error)]);
        return false;
    }
}

/**
 * Guarda varias artes en el catálogo de la sala de una vez (importar del máster, servicio.guardarArtesSala).
 * lista: [{ arte, id, categoria, autorOriginal }]. Devuelve los ids, o null si no se pudo (y avisa).
 */
export async function guardarArtesSalaLote(lista) {
    try {
        return await servicio.guardarArtesSala(lista);
    } catch (error) {
        ctx.aviso("No se pudieron guardar las artes", [servicio.mensajeError(error)]);
        return null;
    }
}

/** Quita varias artes del catálogo de la sala sin avisar (las del máster al pasar a su biblioteca, interfazCampanas.js) */
export async function quitarArtesDeSalaSinAviso(ids) {
    for (const id of ids) await servicio.borrarArteSala(id);
}
/** Salas en las que estás: [{ codigo, nombre, master, campana, prueba }] (1 consulta) */
export const misSalasOnline = () => servicio.misSalas();

export async function quitarArteDeSala(id, nombre) {
    try {
        await servicio.borrarArteSala(id);
        ctx.aviso("Arte quitada de la sala", [nombre]);
    } catch (error) {
        ctx.aviso("No se pudo quitar", [servicio.mensajeError(error)]);
    }
}

/* Social: amigos _____________________________________________________________
 * Los amigos son del personaje (personaje.amigos = [{ jugador, nombre }], se guardan con la ficha) y la amistad
 * es mutua. Solicitudes y respuestas son eventos privados (eventos.js): sin escrituras aparte en la nube. */

const enSala = () => Boolean(servicio.getEstado().sala && servicio.getEstado().usuario);
const AVISO_SIN_SALA = "Entra en una sala (menú de opciones → Online) para usar amigos y grupos.";

/* Personaje de esta pestaña al que va algo (instancia "para" de un evento): en modo máster puede ser uno suyo que
   no está en la ficha (ctx.leerPersonaje / ctx.conPersonaje lo cargan del almacén y lo guardan) */
const personajeDe = (para) => ctx.leerPersonaje?.(para) ?? ctx.personaje();
const esAmigo = (jugador, nombre, para) => personajeDe(para).amigos.some(a => a.jugador === jugador && a.nombre === nombre);
/* Texto " (a X)" cuando va a un personaje del máster que no es el de la ficha */
/* Para emitir la respuesta en nombre del personaje al que iba (instancia y nombre), no del de la ficha */
const como = (para) => (esDeEstaPestana(para) ? { instancia: para, personaje: personajeDe(para).nombre || "" } : {});
const paraQuien = (para) => {
    const pj = personajeDe(para);
    return pj !== ctx.personaje() ? ` (a ${pj.nombre || "Sin nombre"})` : "";
};

function anadirAmigo(jugador, nombre, para) {
    nombre = String(nombre ?? "").trim();
    if (!jugador || !nombre || esAmigo(jugador, nombre, para)) return;
    if (ctx.conPersonaje) ctx.conPersonaje(para, pj => pj.amigos.push({ jugador, nombre }));
    else {
        ctx.personaje().amigos.push({ jugador, nombre });
        ctx.actualizar();
    }
    if (el("modalAmigos").classList.contains("show")) pintarAmigos();
}

export function abrirAmigos() {
    el("avisoAmigos").textContent = "";
    pintarAmigos();
    abrir("modalAmigos");
}

function pintarAmigos() {
    const amigos = ctx.personaje().amigos;
    const conectados = new Set(servicio.getPersonajesSala().map(p => servicio.claveOculto(p.jugador, p.nombre)));
    el("listaAmigos").innerHTML = amigos.length ? amigos.map((amigo, i) => `
        <div class="fila-online${conectados.has(servicio.claveOculto(amigo.jugador, amigo.nombre)) ? "" : " desconectado"}" data-index="${i}">
            <span class="nombre-online">${escaparHtml(amigo.nombre)}</span>
            <button type="button" class="btn-cabecera btn-online-peligro" data-accion="quitar">Quitar</button>
        </div>`).join("")
        : `<p class="lista-vacia">Aún no tienes amigos. Usa Social → Amigos → Añadir amigo.</p>`;
}

export function abrirAnadirAmigo() {
    if (!enSala()) {
        ctx.aviso("Añadir amigo", [AVISO_SIN_SALA]);
        return;
    }
    if (ctx.personaje().esNpc) {
        ctx.aviso("Añadir amigo", ["Los NPC no pueden tener amigos."]);
        return;
    }
    el("avisoAnadirAmigo").textContent = "";
    pintarAnadirAmigo();
    abrir("modalAnadirAmigo");
}

/* Personajes de la sala que se pueden añadir: no ocultos, no esta pestaña, ni NPC (jefes y pesadillas incluidos)
   ni mascotas, y que aún no son amigos */
const enviadas = new Set();
function pintarAnadirAmigo() {
    const candidatos = servicio.getPersonajesSala()
        .filter(p => p.instancia !== servicio.instanciaActual() && p.instancia !== getInstancia()
            && !p.oculto && !p.mascota && !p.npc && !p.jefe && !p.pesadilla && p.nombre && !esAmigo(p.jugador, p.nombre));
    el("listaAnadirAmigo").innerHTML = candidatos.length ? candidatos.map(p => `
        <div class="fila-online" data-instancia="${escaparHtml(p.instancia)}">
            <span class="nombre-online">${escaparHtml(p.nombre)}</span>
            ${enviadas.has(p.instancia)
                ? `<span class="texto-online-secundario">Solicitud enviada</span>`
                : `<button type="button" class="btn-cabecera" data-accion="solicitar">Enviar solicitud</button>`}
        </div>`).join("")
        : `<p class="lista-vacia">No hay nadie más en la sala a quien añadir.</p>`;
}

/* Solicitudes recibidas (amistad o grupo): una ventana cada vez, las demás esperan en cola */
const colaSolicitudes = [];
let solicitudActual = null;

function mostrarSolicitud(solicitud) {
    colaSolicitudes.push(solicitud);
    if (!solicitudActual) siguienteSolicitud();
}

function siguienteSolicitud() {
    solicitudActual = colaSolicitudes.shift() ?? null;
    if (!solicitudActual) return;
    el("modalSolicitudLabel").textContent = solicitudActual.titulo;
    el("textoSolicitud").textContent = solicitudActual.texto;
    el("avisoSolicitud").textContent = "";
    bootstrap.Modal.getOrCreateInstance(el("modalSolicitud")).show();
}

function responderSolicitud(aceptar) {
    const solicitud = solicitudActual;
    if (!solicitud || ocupado) return;
    reproducir("click");
    operar("avisoSolicitud", async () => {
        await (aceptar ? solicitud.aceptar() : solicitud.rechazar());
        solicitud.respondida = true;
        cerrar("modalSolicitud");
    });
}

function inicializarSocial() {
    el("listaAmigos").addEventListener("click", async (e) => {
        const fila = e.target.closest('button[data-accion="quitar"]')?.closest("[data-index]");
        if (!fila) return;
        reproducir("click");
        const amigo = ctx.personaje().amigos[Number(fila.dataset.index)];
        if (!amigo || !(await ctx.confirmar({ titulo: "Quitar amigo", texto: `¿Quitar a ${amigo.nombre} de tus amigos?` }))) return;
        const indice = ctx.personaje().amigos.indexOf(amigo);
        if (indice < 0) return;
        ctx.personaje().amigos.splice(indice, 1);
        ctx.actualizar();
        pintarAmigos();
    });

    el("listaAnadirAmigo").addEventListener("click", (e) => {
        const instancia = e.target.closest('button[data-accion="solicitar"]')?.closest("[data-instancia]")?.dataset.instancia;
        if (!instancia) return;
        reproducir("click");
        const otroPj = servicio.getPersonajesSala().find(p => p.instancia === instancia);
        if (ctx.personaje().esNpc || otroPj?.npc || otroPj?.jefe || otroPj?.pesadilla) {
            el("avisoAnadirAmigo").textContent = "Los NPC no pueden tener amigos.";
            return;
        }
        // Otro personaje del máster: se hacen amigos directamente (un evento propio no le llega a esta pestaña)
        if (esDeEstaPestana(instancia)) {
            const uid = servicio.getEstado().usuario?.uid;
            const yo = ctx.personaje().nombre;
            const otro = personajeDe(instancia).nombre;
            if (!uid || !yo || !otro) return;
            anadirAmigo(uid, otro, servicio.instanciaActual());
            ctx.conPersonaje(instancia, pj => {
                if (!pj.amigos.some(a => a.jugador === uid && a.nombre === yo)) pj.amigos.push({ jugador: uid, nombre: yo });
            });
            ctx.aviso("Amigos", [`${yo} y ${otro} ya son amigos.`]);
            pintarAnadirAmigo();
            return;
        }
        operar("avisoAnadirAmigo", async () => {
            await emitirPrivado("amistad", { para: instancia });
            enviadas.add(instancia);
            pintarAnadirAmigo();
        });
    });

    // Solicitud de amistad recibida: aceptar añade al amigo en los dos lados
    // (en modo máster puede ir a cualquiera de sus personajes: se le aplica a ese, no al de la ficha)
    registrarManejador("amistad", (evento) => {
        const nombre = String(evento.personaje ?? "").trim();
        const para = evento.datos?.para;
        if (!nombre || !evento.jugador) return;
        if (esAmigo(evento.jugador, nombre, para)) {
            // Ya era amigo (p. ej. lo quitó el otro y lo vuelve a pedir): se acepta sin preguntar
            emitirPrivado("amistadRespuesta", { para: evento.instancia, aceptada: true }, como(para)).catch(() => { /* sin conexión */ });
            return;
        }
        const destino = personajeDe(para);
        // Un NPC (o jefe o pesadilla) no tiene amigos: se rechaza sin preguntar
        if (destino?.esNpc) {
            emitirPrivado("amistadRespuesta", { para: evento.instancia, aceptada: false }, como(para)).catch(() => { /* sin conexión */ });
            return;
        }
        mostrarSolicitud({
            titulo: "Solicitud de amistad",
            texto: destino !== ctx.personaje()
                ? `${nombre} quiere ser amigo de ${destino.nombre || "tu personaje"}.`
                : `${nombre} quiere ser tu amigo.`,
            aceptar: async () => {
                await emitirPrivado("amistadRespuesta", { para: evento.instancia, aceptada: true }, como(para));
                anadirAmigo(evento.jugador, nombre, para);
            },
            rechazar: () => emitirPrivado("amistadRespuesta", { para: evento.instancia, aceptada: false }, como(para))
        });
    });

    registrarManejador("amistadRespuesta", (evento) => {
        const nombre = String(evento.personaje ?? "").trim() || "Alguien";
        const para = evento.datos?.para;
        enviadas.delete(evento.instancia);
        if (evento.datos.aceptada === true) {
            anadirAmigo(evento.jugador, nombre, para);
            ctx.aviso("Amigos", [`${nombre} ha aceptado la solicitud de amistad${paraQuien(para)}.`]);
        } else {
            ctx.aviso("Amigos", [`${nombre} ha rechazado la solicitud de amistad${paraQuien(para)}.`]);
        }
        if (el("modalAnadirAmigo").classList.contains("show")) pintarAnadirAmigo();
    });

    // Invitación a un grupo recibida
    registrarManejador("invitacionGrupo", (evento) => {
        const nombre = String(evento.personaje ?? "").trim() || "Alguien";
        const id = String(evento.datos.grupo ?? "");
        const para = evento.datos?.para;
        if (!id) return;
        const responder = (aceptada) => emitirPrivado("invitacionRespuesta", { para: evento.instancia, aceptada }, como(para));
        const destino = personajeDe(para);
        const otro = destino !== ctx.personaje();
        mostrarSolicitud({
            titulo: "Invitación a un grupo",
            texto: otro ? `${nombre} invita a ${destino.nombre || "tu personaje"} a su grupo.` : `${nombre} te invita a su grupo.`,
            aceptar: async () => {
                if (servicio.getGrupo(para)) {
                    const ok = await ctx.confirmar({
                        titulo: "Invitación a un grupo",
                        texto: otro ? `${destino.nombre || "Tu personaje"} ya está en un grupo. ¿Sacarlo y unirlo a este?`
                            : "Ya estás en un grupo. ¿Salir de él y unirte a este?"
                    });
                    if (!ok) return;
                    await servicio.salirDeGrupo({ instancia: para });
                }
                await servicio.unirseAGrupo(id, para);
                await responder(true);
            },
            rechazar: () => responder(false)
        });
    });

    registrarManejador("invitacionRespuesta", (evento) => {
        const nombre = String(evento.personaje ?? "").trim() || "Alguien";
        ctx.aviso("Grupo", [evento.datos.aceptada === true ? `${nombre} se ha unido al grupo.` : `${nombre} ha rechazado la invitación.`]);
    });

    el("btnAceptarSolicitud").addEventListener("click", () => responderSolicitud(true));
    el("btnRechazarSolicitud").addEventListener("click", () => responderSolicitud(false));
    // Cerrar la ventana sin responder (atrás, Escape) cuenta como rechazar
    el("modalSolicitud").addEventListener("hidden.bs.modal", () => {
        const solicitud = solicitudActual;
        if (solicitud && !solicitud.respondida) Promise.resolve(solicitud.rechazar()).catch(() => { /* sin conexión */ });
        siguienteSolicitud();
    });

    inicializarGrupo();
    inicializarJefes();
    inicializarNpcs();
    inicializarFichaResumen();
}

/* Social: grupo ______________________________________________________________
 * Hasta 6 personajes (servicio.js). El líder invita y echa; todos pueden salir. En la cabecera, las barras de
 * los compañeros (sin números); quien no está conectado sale en gris con sus últimos valores. */

let integranteSenalado = null;

const instanciasConectadas = () => new Set(servicio.getPersonajesSala().map(p => p.instancia));

export async function crearGrupo() {
    if (!enSala()) {
        ctx.aviso("Grupo", [AVISO_SIN_SALA]);
        return;
    }
    if (ctx.personaje().esNpc && ctx.personaje().esPesadilla) {
        ctx.aviso("Grupo", ["Las pesadillas no pueden estar en un grupo."]);
        return;
    }
    try {
        await servicio.crearGrupo();
        ctx.aviso("Grupo", ["Grupo creado. Invita a otros personajes desde Social → Grupo → Invitar."]);
    } catch (error) {
        ctx.aviso("No se pudo crear el grupo", [servicio.mensajeError(error)]);
    }
}

/** Muerte de un personaje: sale de su grupo sin preguntar (instancia: en modo máster, la del suyo, "m-<id>") y,
 *  si salirDeSala, también de la sala (un jugador; la ficha se queda en pantalla y puede volver a entrar) */
export async function salirPorMuerte(instancia, { salirDeSala = true } = {}) {
    try {
        if (servicio.getGrupo(instancia)) await servicio.salirDeGrupo(instancia ? { instancia } : {});
    } catch (error) {
        console.warn("No se pudo salir del grupo", error);
    }
    if (salirDeSala && servicio.getEstado().sala) servicio.salirSala();
}

export async function salirGrupo() {
    if (!(await ctx.confirmar({ titulo: "Salir del grupo", texto: "¿Salir del grupo?" }))) return;
    try {
        await servicio.salirDeGrupo();
        ctx.aviso("Grupo", ["Has salido del grupo."]);
    } catch (error) {
        ctx.aviso("No se pudo salir del grupo", [servicio.mensajeError(error)]);
    }
}

/** Abre la ventana del grupo; instancia: integrante a señalar (al pulsar su barra) */
export function abrirGrupo(instancia = null) {
    if (!enSala()) {
        ctx.aviso("Grupo", [AVISO_SIN_SALA]);
        return;
    }
    integranteSenalado = instancia;
    el("avisoGrupo").textContent = "";
    pintarGrupo();
    abrir("modalGrupo");
}

function pintarGrupo() {
    const grupo = servicio.getGrupo();
    const lista = el("listaGrupo");
    const enLinea = instanciasConectadas();
    if (!grupo) {
        lista.innerHTML = `
            <p class="lista-vacia">No estás en ningún grupo.</p>
            <div class="fila-online"><button type="button" class="btn-cabecera" data-accion="crear">Crear grupo</button></div>`;
        el("tituloInvitarGrupo").hidden = true;
        el("listaInvitarGrupo").innerHTML = "";
        return;
    }
    lista.innerHTML = grupo.miembros.map(m => {
        const propio = m.instancia === servicio.instanciaActual();
        const detalles = [m.lider ? "líder" : "", propio ? "tú" : "", enLinea.has(m.instancia) ? "" : "desconectado"].filter(Boolean).join(" · ");
        return `
            <div class="fila-online${m.instancia === integranteSenalado ? " senalada" : ""}${enLinea.has(m.instancia) ? "" : " desconectado"}"
                data-instancia="${escaparHtml(m.instancia)}">
                <span class="nombre-online">${escaparHtml(m.nombre || "Sin nombre")}
                    <span class="texto-online-secundario">${[m.pesadilla ? "" : `LV ${m.nivel}`, escaparHtml(detalles)].filter(Boolean).join(" · ")}</span>
                </span>
                ${propio ? "" : `<button type="button" class="btn-cabecera" data-accion="ficha">Ficha</button>`}
                ${propio ? `<button type="button" class="btn-cabecera btn-online-peligro" data-accion="salir">Salir</button>`
                    : grupo.soyLider ? `<button type="button" class="btn-cabecera btn-online-peligro" data-accion="echar">Echar</button>` : ""}
            </div>`;
    }).join("") + `<p class="texto-online-secundario">${grupo.miembros.length} / 6 integrantes</p>`;

    // Invitar (solo el líder): personajes visibles de la sala que no están en ningún grupo (las pesadillas no salen)
    el("tituloInvitarGrupo").hidden = !grupo.soyLider;
    if (!grupo.soyLider) {
        el("listaInvitarGrupo").innerHTML = "";
        return;
    }
    const lleno = grupo.miembros.length >= 6;
    const candidatos = servicio.getPersonajesSala()
        .filter(p => p.instancia !== servicio.instanciaActual() && p.instancia !== getInstancia() && !p.oculto && !p.grupo && p.nombre && !p.pesadilla
            && !p.mascota && !servicio.esInstanciaPropia(p.instancia));
    el("listaInvitarGrupo").innerHTML = lleno
        ? `<p class="lista-vacia">El grupo está lleno.</p>`
        : candidatos.length ? candidatos.map(p => `
            <div class="fila-online" data-instancia="${escaparHtml(p.instancia)}">
                <span class="nombre-online">${escaparHtml(p.nombre)}</span>
                ${grupo.invitados.includes(p.instancia)
                    ? `<span class="texto-online-secundario">Invitado</span>`
                    : `<button type="button" class="btn-cabecera" data-accion="invitar">Invitar</button>`}
            </div>`).join("")
        : `<p class="lista-vacia">No hay nadie libre en la sala para invitar.</p>`;
}

/* Ficha resumida de un compañero ___________________________________________ */
// Se le pide con el evento privado "pedirFicha" y responde con "fichaResumen" (su resumen, resumenFicha.js).
// Solo responde a integrantes de su grupo. No se guarda nada: cada vez que se abre se vuelve a pedir.
const ESPERA_FICHA_MS = 8000;
/* Petición en curso: { instancia, titulo, temporizador }, o null */
let fichaPedida = null;

function cancelarFichaPedida() {
    clearTimeout(fichaPedida?.temporizador);
    fichaPedida = null;
}

/** Abre la ficha resumida de un compañero de grupo (la pide y la muestra al llegar) */
export function verFichaCompanero(instancia) {
    const miembro = servicio.getGrupo()?.miembros.find(m => m.instancia === instancia);
    if (!miembro || esDeEstaPestana(instancia)) return;
    const titulo = `Ficha de ${miembro.nombre || "Sin nombre"}`;
    cancelarFichaPedida();
    if (!instanciasConectadas().has(instancia)) {
        ctx.mostrarFichaResumen(titulo, "Está desconectado: no puede enviar su ficha.");
        return;
    }
    fichaPedida = {
        instancia, titulo,
        temporizador: setTimeout(() => {
            if (fichaPedida?.instancia !== instancia) return;
            fichaPedida = null;
            ctx.mostrarFichaResumen(titulo, "No ha respondido. Prueba otra vez en un momento.");
        }, ESPERA_FICHA_MS)
    };
    ctx.mostrarFichaResumen(titulo, "Pidiendo la ficha…");
    emitirPrivado("pedirFicha", { para: instancia }).catch(error => {
        cancelarFichaPedida();
        ctx.mostrarFichaResumen(titulo, `No se pudo pedir la ficha: ${servicio.mensajeError(error)}`);
    });
}

/* Fichas completas de jugadores (modo lectura, exportar el grupo e inventario rápido del máster) ______________
 * Un solo evento privado pedirFichaCompleta para todos ({ para: PARA_TODOS, ids }): la pestaña de cada personaje
 * pedido escribe su copia en la sala (fichas/{id}). El máster escucha cada documento solo hasta que llega la copia
 * nueva (1 lectura al empezar y 1 al cambiar; se corta a los 8 s y se queda la última copia). Sin respuesta ni getDoc. */
const ESPERA_FICHA_COMPLETA_MS = 8000;

/**
 * Modo máster: las fichas de varios personajes de jugadores, [{ jugador, id }] → [{ json, actualizado (ms), aviso,
 * sinRespuesta } | { error, sinRespuesta }] en el mismo orden. Quien no responde pasa a contar como desconectado
 * (sinRespuesta) y no se le vuelve a pedir hasta que dé señales de vida: se usa la última copia.
 */
export async function pedirFichasJugadores(lista) {
    const pedidas = lista.map(({ jugador, id }) => {
        const entrada = servicio.getPersonajesSala().find(p => p.jugador === jugador && p.id === id);
        return { jugador, id, instancia: entrada && !sigueSinResponder(entrada) ? entrada.instancia : null, copias: [], parar: null, error: null };
    });
    await new Promise(resolver => {
        let pendientes = pedidas.length;
        let terminado = false;
        const terminar = () => {
            if (terminado) return;
            terminado = true;
            clearTimeout(temporizador);
            pedidas.forEach(p => p.parar?.());
            resolver();
        };
        const listo = (p) => {
            p.parar?.();
            p.parar = null;
            if (--pendientes <= 0) terminar();
        };
        const temporizador = setTimeout(terminar, ESPERA_FICHA_COMPLETA_MS);
        if (!pedidas.length) return terminar();
        for (const p of pedidas) {
            try {
                p.parar = servicio.escucharFichaSala(p.id, (copia) => {
                    // Una copia igual que la anterior no es la nueva
                    if (p.copias.length && copia?.actualizado === p.copias.at(-1)?.actualizado) return;
                    p.copias.push(copia);
                    // Sin pestaña a la que pedir, basta la copia que hay; si no, se espera a la nueva
                    if (!p.instancia || p.copias.length > 1) listo(p);
                }, (error) => { p.error = error; listo(p); });
            } catch (error) {
                p.error = error;
                listo(p);
            }
        }
        const ids = pedidas.filter(p => p.instancia).map(p => p.id);
        if (ids.length) {
            emitirPrivado("pedirFichaCompleta", { para: PARA_TODOS, ids }).catch(() => {
                pedidas.filter(p => p.instancia && p.parar).forEach(listo);
            });
        }
    });
    return pedidas.map(p => {
        const respondio = !p.instancia || p.copias.length > 1;
        if (!respondio) marcarSinRespuesta(p.jugador, p.id, p.instancia);
        const ficha = p.copias.at(-1);
        if (p.error && !ficha) return { error: servicio.mensajeError(p.error), sinRespuesta: !respondio };
        if (!ficha) {
            return { sinRespuesta: !respondio, error: p.instancia
                ? "No ha respondido (cuenta como desconectado) y no hay ninguna copia de su ficha."
                : "No hay ninguna copia de su ficha: su jugador tiene que guardarla en la nube estando en la sala." };
        }
        return { ...ficha, sinRespuesta: !respondio,
            aviso: respondio ? null : "No ha respondido: pasa a contar como desconectado y se muestra la última copia guardada." };
    });
}

/** Modo máster: la ficha de un personaje de un jugador (ver pedirFichasJugadores) */
export async function pedirFichaJugador(jugador, id) {
    return (await pedirFichasJugadores([{ jugador, id }]))[0];
}

/**
 * Inventario rápido del máster: sustituye en las fichas de los jugadores los apartados tocados, con un solo evento
 * privado para todos ({ para: PARA_TODOS, cambios: { [idPersonaje]: apartados } }). Sin respuesta.
 */
export function enviarCambiosMaster(cambios) {
    return emitirPrivado("cambiosMaster", { para: PARA_TODOS, cambios }, { personaje: "Máster" });
}

function inicializarFichaCompleta() {
    // Solo responde al máster de la sala y si el personaje pedido es el de esta pestaña (ids; id en las versiones antiguas)
    registrarManejador("pedirFichaCompleta", (evento) => {
        const sala = servicio.getEstado().sala;
        const ids = Array.isArray(evento.datos?.ids) ? evento.datos.ids : [evento.datos?.id];
        if (!sala || evento.jugador !== sala.master || !ids.some(id => servicio.esPersonajeLocal(id))) return;
        servicio.guardarFichaSala(ctx.personaje().toJSONString())
            .catch(error => console.warn("No se pudo enviar tu ficha al máster:", error));
    });
    // Cambios del máster desde su inventario rápido (solo los del personaje de esta pestaña)
    registrarManejador("cambiosMaster", (evento) => {
        const sala = servicio.getEstado().sala;
        const cambios = evento.datos?.cambios;
        if (!sala || evento.jugador !== sala.master || !cambios || typeof cambios !== "object") return;
        const id = Object.keys(cambios).find(clave => servicio.esPersonajeLocal(clave));
        if (id) ctx.aplicarCambiosMaster?.(cambios[id]);
    });
}

function inicializarFichaResumen() {
    inicializarFichaCompleta();
    registrarManejador("pedirFicha", (evento) => {
        const para = evento.datos?.para;
        // Tu mascota: el grupo es el de su dueño
        if (!servicio.enMiGrupo(evento.instancia, String(para ?? "").startsWith("p-") ? servicio.instanciaActual() : para)) return;
        emitirPrivado("fichaResumen", { para: evento.instancia, resumen: ctx.resumenDe ? ctx.resumenDe(para) : ctx.resumenPropio() }, como(para))
            .catch(error => console.warn("No se pudo enviar tu ficha:", error));
    });
    registrarManejador("fichaResumen", (evento) => {
        if (fichaPedida?.instancia !== evento.instancia) return;
        const { titulo } = fichaPedida;
        cancelarFichaPedida();
        ctx.mostrarFichaResumen(titulo, cargarResumenFicha(evento.datos?.resumen) ?? "La ficha recibida no es válida.");
    });
    // Si se cierra la ventana mientras se espera, la respuesta ya no la vuelve a abrir
    el("modalFichaResumen").addEventListener("hidden.bs.modal", cancelarFichaPedida);
}

/** HTML de una fila vacía de la cabecera (grupo o personajes del máster); se rellena con rellenarFilaHud */
export const htmlFilaHud = () => `
            <button type="button" class="hud-grupo-fila">
                <span class="hud-grupo-nombre"><span class="nombre-hud-iniciales" hidden></span><span class="nombre-hud-texto"></span></span>
                <span class="hud-grupo-letra" hidden></span>
                <span class="hud-grupo-barras">
                    <span class="hud-grupo-vida"><span class="sao-track-fill"></span><span class="sao-track-glass"></span></span>
                    <span class="hud-grupo-pa"><span class="sao-arte-fill"></span></span>
                </span>
                <span class="hud-grupo-nivel"></span>
                <span class="hud-grupo-estados"></span>
            </button>`;

/** Color de un NPC agresivo según su nivel menos el de quien lo mira (cursores de SAO, .claude/07 §2): el primer
 *  umbral cuyo máximo no se supera. Configurable: el manual no da cifras */
export const UMBRALES_COLOR_NPC = [
    { hasta: -3, color: "rosa" },             // inferior
    { hasta: 2, color: "roja" },              // igual
    { hasta: 5, color: "purpura" },           // algo superior
    { hasta: 10, color: "purpura-oscuro" },   // muy superior
    { hasta: Infinity, color: "negra" }       // demasiado alto
];

/** Color de la franja de un personaje (cursores de SAO): personajes verde con 0 de notoriedad y naranja con 1 o más;
 *  NPC amarilla si es neutral y, si no, según su nivel frente al de quien mira (observador = { nivel, npc }): roja
 *  si no se sabe o si quien mira es un NPC, jefe o pesadilla. Clases franja-* en hud.css */
export const COLORES_FRANJA = ["verde", "naranja", "amarilla", "roja", "rosa", "purpura", "purpura-oscuro", "negra"];
export function colorFranja({ npc = false, neutral = false, notoriedad = 0, pesadilla = false, nivel = null, observador = null } = {}) {
    if (pesadilla) return null; // las pesadillas no tienen franja
    if (npc) {
        if (neutral) return "amarilla";
        const propio = Number(observador?.nivel);
        const suyo = Number(nivel);
        if (!observador || observador.npc || !Number.isFinite(propio) || nivel === null || nivel === "" || !Number.isFinite(suyo)) return "roja";
        const diferencia = suyo - propio;
        return UMBRALES_COLOR_NPC.find(u => diferencia <= u.hasta).color;
    }
    return (Number(notoriedad) || 0) > 0 ? "naranja" : "verde";
}

/* Quien mira los colores: el personaje de la ficha (en modo máster, el que tenga en pantalla) */
function observadorActual() {
    const pj = ctx?.observador?.() ?? ctx?.personaje?.(); // con la mascota en la ficha, mira su dueño
    return pj ? { nivel: Number(pj.nivel) || 0, npc: Boolean(pj.esNpc) } : null;
}

/** Pone la clase franja-<color> en un elemento (fila de la cabecera o tu HUD), visto desde el personaje de la ficha */
export function ponerFranja(elemento, datos) {
    const color = colorFranja({ observador: observadorActual(), ...datos });
    COLORES_FRANJA.forEach(c => elemento.classList.toggle(`franja-${c}`, c === color));
}

/** Rellena una fila de la cabecera: { nombre, vida, pa (fracciones), nivel, estados, notoriedad, npc, neutral, pesadilla } */
export function rellenarFilaHud(fila, m) {
    ponerFranja(fila, m);
    // El texto lo pone ajustarNombresHud (desde comprobarPlegadoHud) según la preferencia de nombres largos
    fila.dataset.nombre = m.nombre || "Sin nombre";
    fila.dataset.clave = String(m.id ?? m.instancia ?? "");
    fila.dataset.npc = m.npc ? "1" : ""; // el número final de un NPC repetido se cambia por su letra
    if (!fila.title) fila.title = fila.dataset.nombre;
    const vida = fila.querySelector(".sao-track-fill");
    vida.style.width = `${Math.round(m.vida * 100)}%`;
    // Mismos umbrales de color que tu barra (actualizarInformacion en interfaz.js)
    vida.classList.toggle("hp-orange", m.vida < 0.4 && m.vida >= 0.15);
    vida.classList.toggle("hp-red", m.vida < 0.15);
    // A 0 PV o menos la fila entera en rojo (muerte de personajes)
    fila.classList.toggle("muerto", Number(m.vida) <= 0);
    fila.querySelector(".sao-arte-fill").style.width = `${Math.round(m.pa * 100)}%`;
    fila.querySelector(".hud-grupo-nivel").textContent = m.pesadilla ? "" : `LV ${m.nivel}`; // las pesadillas no tienen nivel
    pintarEstadosHud(fila.querySelector(".hud-grupo-estados"), m.estados);
}

/* Iconos de los estados activos de una fila o bloque de la cabecera (solo se rehacen si cambian) */
function pintarEstadosHud(contenedor, claves) {
    const activos = (claves ?? []).filter(clave => ESTADOS_INFO[clave]);
    if (contenedor.dataset.claves === activos.join(",")) return;
    contenedor.dataset.claves = activos.join(",");
    contenedor.innerHTML = activos.map(clave => `
                <span class="hud-grupo-estado icono-activo" style="${estiloColor(ESTADOS_INFO[clave])}" title="${escaparHtml(ESTADOS_INFO[clave].etiqueta)}">${iconoSao(ESTADOS_INFO[clave].icono)}</span>`).join("");
}

/* Jefes _________________________________________________________________________
 * Los jefes visibles de la sala (los pone el máster en el registro, servicio.js) salen a la derecha de la cabecera:
 * nombre, nivel, estados y una barra por fase (la primera fase arriba), sin cifras ni PA. Solo la barra de la última
 * fase se pone naranja y roja. Cuando aparece uno nuevo (el máster lo muestra), los jugadores ven #pantallaWarning. */

/**
 * Barras de vida de las fases de un jefe en un contenedor (fracciones 0-1). Las barras se crean si cambia su número;
 * si no, solo cambian el ancho y el color (así se ve la transición). También para tu HUD con un jefe en la ficha.
 */
export function rellenarBarrasFases(contenedor, barras) {
    if (contenedor.children.length !== barras.length) {
        contenedor.innerHTML = barras.map((_, i) => `
            <span class="sao-track-container barra-fase" data-fase="${i}"><span class="sao-track-fill"></span><span class="sao-track-glass"></span></span>`).join("");
    }
    const ultima = barras.length - 1;
    barras.forEach((valor, i) => {
        const barra = contenedor.children[i];
        const relleno = barra.firstElementChild;
        relleno.style.width = `${Math.round(Math.max(0, Math.min(1, valor)) * 1000) / 10}%`;
        // Mismos umbrales que tu barra, pero solo en la última fase
        relleno.classList.toggle("hp-orange", i === ultima && valor < 0.4 && valor >= 0.15);
        relleno.classList.toggle("hp-red", i === ultima && valor < 0.15);
        barra.classList.toggle("gastada", valor <= 0);
    });
}

const htmlBloqueJefe = () => `
            <div class="bloque-jefe">
                <div class="jefe-cabecera">
                    <span class="jefe-nombre"><span class="nombre-hud-iniciales" hidden></span><span class="nombre-hud-texto"></span></span>
                    <span class="jefe-nivel"></span>
                    <span class="hud-grupo-estados jefe-estados"></span>
                </div>
                <div class="barras-fases"></div>
            </div>`;

function actualizarHudJefes(lista = servicio.getJefesSala()) {
    const hud = el("hudJefes");
    hud.hidden = !lista.length;
    if (!lista.length) {
        hud.classList.remove("abierto");
        return;
    }
    hud.querySelector(".hud-grupo-numero").textContent = String(lista.length);
    const cont = el("hudJefesLista");
    if (cont.children.length !== lista.length) cont.innerHTML = lista.map(htmlBloqueJefe).join("");
    // Turno: parpadea si su Play es el más reciente que se ha visto (como las filas del grupo)
    ultimoTurnoGrupo = Math.max(ultimoTurnoGrupo, ...lista.map(jefe => jefe.turno || 0));
    lista.forEach((jefe, i) => {
        const bloque = cont.children[i];
        bloque.classList.toggle("en-turno", jefe.turno > 0 && jefe.turno >= ultimoTurnoGrupo);
        ponerFranja(bloque, { npc: true, neutral: jefe.neutral, nivel: jefe.nivel });
        bloque.dataset.nombre = jefe.nombre;
        bloque.querySelector(".jefe-nivel").textContent = `LV ${jefe.nivel}`;
        bloque.title = jefe.nombre;
        pintarEstadosHud(bloque.querySelector(".jefe-estados"), jefe.estados);
        rellenarBarrasFases(bloque.querySelector(".barras-fases"), jefe.barras);
    });
    comprobarPlegadoJefes();
}

/* Van junto al grupo o los personajes del máster en .header-derecha, que hace scroll horizontal si no caben todos.
   Solo se pliegan en una pestaña si junto a tu HUD no queda sitio ni para una lista (móvil), como el grupo */
function comprobarPlegadoJefes() {
    const hud = el("hudJefes");
    if (hud.hidden) return;
    const cabecera = el("datosPrincipalesDiv");
    const barra = cabecera.querySelector(".sao-bar-wrapper");
    const libre = cabecera.clientWidth - (barra?.offsetWidth ?? 0) - 30;
    const plegado = libre < ANCHO_MINIMO_GRUPO;
    hud.classList.toggle("plegado", plegado);
    if (!plegado) hud.classList.remove("abierto");
    hud.querySelector(".hud-grupo-pestana").setAttribute("aria-expanded", String(hud.classList.contains("abierto")));
    // Los jefes siempre desplazan el nombre largo (sin letras: no se repiten)
    hud.querySelectorAll(".bloque-jefe").forEach(bloque =>
        ajustarNombre(bloque.querySelector(".jefe-nombre"), bloque.dataset.nombre ?? "", "desplazar", []));
}

/* WARNING: un jefe que no se veía y ahora sí (el máster lo muestra o lo añade sin ocultar). No al entrar en la sala
   (los que ya se veían) ni en modo máster. Varios a la vez, en cola */
let jefesVistos = null; // ids de los jefes visibles en la última lectura de la sala, o null (fuera de una sala)
const colaWarning = [];

function alCambiarJefesSala(lista) {
    actualizarHudJefes(lista);
    if (!servicio.getEstado().sala) {
        jefesVistos = null;
        return;
    }
    if (jefesVistos && !ctx.modoMaster) {
        lista.filter(jefe => !jefesVistos.has(jefe.id)).forEach(jefe => mostrarWarning(jefe.nombre));
    }
    jefesVistos = new Set(lista.map(jefe => jefe.id));
}

function mostrarWarning(nombre) {
    colaWarning.push(nombre);
    if (colaWarning.length === 1) pintarWarning();
}

function pintarWarning() {
    const pantalla = el("pantallaWarning");
    if (!colaWarning.length) {
        pantalla.hidden = true;
        return;
    }
    el("nombreWarning").textContent = colaWarning[0];
    // Se vuelve a poner para que la animación empiece otra vez con cada jefe
    pantalla.hidden = true;
    void pantalla.offsetWidth;
    pantalla.hidden = false;
    reproducir("notificacion");
    el("btnWarning").focus({ preventScroll: true });
}

function inicializarJefes() {
    const hud = el("hudJefes");
    hud.addEventListener("click", (e) => {
        if (!e.target.closest(".hud-grupo-pestana")) return;
        reproducir("click");
        hud.classList.toggle("abierto");
        comprobarPlegadoJefes();
    });
    document.addEventListener("click", (e) => {
        if (hud.classList.contains("abierto") && !hud.contains(e.target)) {
            hud.classList.remove("abierto");
            comprobarPlegadoJefes();
        }
    });
    new ResizeObserver(() => comprobarPlegadoJefes()).observe(el("datosPrincipalesDiv"));
    el("btnWarning").addEventListener("click", () => {
        colaWarning.shift();
        pintarWarning();
    });
    servicio.alCambiarJefes(alCambiarJefesSala);
}

let ultimoTurnoGrupo = 0;

/** Alguien de la sala (de tu grupo o no) ha empezado su turno a esa hora: los turnos anteriores dejan de parpadear */
export function verTurnoSala(hora) {
    ultimoTurnoGrupo = Math.max(ultimoTurnoGrupo, Number(hora) || 0);
    if (!ctx) return;
    actualizarHudGrupo(); // también la lista de NPC
    actualizarHudJefes(); // un turno nuevo apaga el de los jefes
}

/* NPC de la sala _________________________________________________________________
 * Los NPC normales visibles del máster (ni jefes ni pesadillas) salen para los jugadores a la derecha de los jefes
 * (o en su sitio si no hay): nombre, nivel, vida y estados, sin PA ni cifras, por iniciativa, y parpadean en su
 * turno. Los neutrales no salen, ni los que están en tu grupo (ya salen en él). Pulsarlos no hace nada por ahora.
 * El máster no ve esta lista (los tiene en la suya). Datos: cabecera del registro de la sala (servicio.js). */

/* NPC de la sala por instancia ("m-<id>"), también ocultos: para saber si un miembro del grupo es un NPC */
const npcsPorInstancia = () => new Map(servicio.getNpcsSala().map(n => [n.instancia, n]));

function actualizarHudNpcs() {
    const hud = el("hudNpcs");
    if (!hud) return;
    const enGrupo = new Set((servicio.getGrupo()?.miembros ?? []).map(m => m.instancia));
    const lista = ctx.modoMaster ? [] : servicio.getNpcsSala()
        .filter(n => !n.oculto && !n.neutral && !enGrupo.has(n.instancia))
        .sort((a, b) => b.iniciativa - a.iniciativa || a.nombre.localeCompare(b.nombre));
    hud.hidden = !lista.length;
    if (!lista.length) {
        hud.classList.remove("abierto");
        comprobarPlegadoJefes();
        return;
    }
    hud.querySelector(".hud-grupo-numero").textContent = String(lista.length);
    const cont = el("hudNpcsLista");
    const firma = lista.map(n => n.id).join(",");
    if (cont.dataset.firma !== firma) {
        cont.dataset.firma = firma;
        cont.innerHTML = lista.map(htmlFilaHud).join("");
        [...cont.children].forEach(fila => fila.classList.add("sin-pa", "solo-mirar"));
    }
    // Turno: parpadea si su Play es el más reciente que se ha visto (como el grupo y los jefes)
    ultimoTurnoGrupo = Math.max(ultimoTurnoGrupo, ...lista.map(n => n.turno || 0));
    lista.forEach((n, i) => {
        const fila = cont.children[i];
        fila.classList.toggle("en-turno", n.turno > 0 && n.turno >= ultimoTurnoGrupo);
        fila.title = n.nombre;
        rellenarFilaHud(fila, { ...n, npc: true, pa: 0 });
    });
    comprobarPlegadoHud(hud);
}

function inicializarNpcs() {
    const hud = el("hudNpcs");
    hud.addEventListener("click", (e) => {
        if (!e.target.closest(".hud-grupo-pestana")) return;
        reproducir("click");
        hud.classList.toggle("abierto");
        comprobarPlegadoHud(hud);
    });
    document.addEventListener("click", (e) => {
        if (hud.classList.contains("abierto") && !hud.contains(e.target)) {
            hud.classList.remove("abierto");
            comprobarPlegadoHud(hud);
        }
    });
    new ResizeObserver(() => comprobarPlegadoHud(hud)).observe(el("datosPrincipalesDiv"));
    servicio.alCambiarNpcs(() => actualizarHudGrupo()); // un NPC del grupo cambia de color y la lista se repinta
}

/* Tu vida, PA, nivel, estados, iniciativa y notoriedad al momento (avisarEstadoGrupo), para tu fila del grupo sin
   esperar a que se publiquen */
let estadoPropioHud = null;

/* Barras del grupo en la cabecera: todos sus miembros, tú incluido (con una flecha, como el personaje en pantalla
   del máster), por iniciativa y nombre. Las filas solo se regeneran si cambia el orden.
   El máster no ve aquí los grupos: ve a todos sus personajes en #hudMaster (interfazMaster.js). */
function actualizarHudGrupo() {
    const hud = el("hudGrupo");
    const grupo = servicio.getGrupo();
    const npcs = npcsPorInstancia();
    const personajesSala = new Map(servicio.getPersonajesSala().map(p => [p.instancia, p]));
    const jefes = new Map(servicio.getJefesSala().map(j => [`m-${j.id}`, j]));
    // Tus filas (tú y tu mascota invocada) con los valores al momento; sin grupo, solas si hay mascota
    const locales = ctx.modoMaster ? [] : (ctx.filasLocalesGrupo?.() ?? []);
    const porInstancia = new Map(locales.map(f => [f.instancia, f]));
    const delGrupo = ctx.modoMaster ? [] : (grupo?.miembros ?? []);
    const base = grupo ? [...delGrupo, ...locales.filter(f => !delGrupo.some(m => m.instancia === f.instancia))]
        : (locales.length > 1 ? locales : []);
    const miembros = base.map(m => {
        const local = porInstancia.get(m.instancia);
        if (local) {
            return { ...m, ...local, npc: false, neutral: false, propia: true, lider: Boolean(m.lider) };
        }
        // Un NPC del máster en el grupo: color según su nivel (o amarillo si es neutral)
        const npc = npcs.get(m.instancia);
        const esNpc = !m.mascota && Boolean(npc || personajesSala.get(m.instancia)?.npc); // la mascota, color de su dueño
        return { ...m, npc: esNpc, neutral: npc?.neutral ?? jefes.get(m.instancia)?.neutral ?? false };
    }).sort((a, b) => (Number(b.iniciativa) || 0) - (Number(a.iniciativa) || 0) || (a.nombre || "").localeCompare(b.nombre || ""));
    const hayCompaneros = miembros.length > 1;
    hud.hidden = !hayCompaneros;
    if (!hayCompaneros) {
        hud.classList.remove("abierto");
        actualizarHudNpcs();
        comprobarPlegadoJefes();
        return;
    }
    hud.querySelector(".hud-grupo-numero").textContent = String(miembros.length);
    const lista = el("hudGrupoLista");
    const firma = miembros.map(m => m.instancia).join(",");
    if (lista.dataset.firma !== firma) {
        lista.dataset.firma = firma;
        lista.innerHTML = miembros.map(htmlFilaHud).join("");
    }
    const enLinea = instanciasConectadas();
    // Turno: parpadea quien pulsó Play más tarde (también tú; con la misma iniciativa, varios a la vez)
    // (se recuerda el último visto: si quien lo tenía pasa a zona segura, los anteriores no vuelven a parpadear)
    ultimoTurnoGrupo = Math.max(ultimoTurnoGrupo, ...miembros.map(m => m.turno || 0));
    const ultimoTurno = ultimoTurnoGrupo;
    miembros.forEach((m, i) => {
        const fila = lista.children[i];
        fila.classList.toggle("en-turno", m.turno > 0 && m.turno >= ultimoTurno);
        fila.dataset.instancia = m.instancia;
        // La flecha, en el que está en la ficha (tú o tu mascota)
        const enFicha = Boolean(m.propia && m.enFicha);
        fila.classList.toggle("propia", enFicha);
        fila.classList.toggle("local", Boolean(m.propia));
        fila.classList.toggle("mascota", Boolean(m.mascota));
        fila.setAttribute("aria-current", enFicha ? "true" : "false");
        fila.classList.toggle("desconectado", !m.propia && grupo !== null && !enLinea.has(m.instancia));
        fila.classList.toggle("lider", m.lider);
        const nombre = m.nombre || "Sin nombre";
        fila.title = enFicha ? `${nombre} (en la ficha${m.lider ? ", líder" : ""}): ver su perfil`
            : m.propia ? `Cambiar la ficha a ${nombre}`
            : `${nombre}${m.mascota ? " (mascota)" : ""}${m.lider ? " (líder)" : ""}${enLinea.has(m.instancia) ? "" : " · desconectado"}`;
        rellenarFilaHud(fila, m);
    });
    comprobarPlegadoHud(hud);
    actualizarHudNpcs(); // los NPC de tu grupo no salen en la lista de NPC
}

/** Si no caben las barras a la derecha del HUD, se pliegan en una pestaña. Con más de 3 filas van en
 *  dos columnas (para no hacer la cabecera más alta), que necesitan el doble de sitio */
const ANCHO_MINIMO_GRUPO = 260;
export function comprobarPlegadoHud(hud) {
    if (hud.hidden) return;
    const cabecera = el("datosPrincipalesDiv");
    const barra = cabecera.querySelector(".sao-bar-wrapper");
    const libre = cabecera.clientWidth - (barra?.offsetWidth ?? 0) - 30;
    const filas = hud.querySelectorAll(".hud-grupo-fila").length;
    const dosColumnas = filas > 3;
    hud.classList.toggle("dos-columnas", dosColumnas);
    // En dos columnas el orden va de arriba abajo (primero toda la izquierda): la rejilla necesita el número de filas
    hud.style.setProperty("--filas-hud", String(Math.ceil(filas / 2)));
    const plegado = libre < ANCHO_MINIMO_GRUPO * (dosColumnas ? 2 : 1);
    hud.classList.toggle("plegado", plegado);
    if (!plegado) hud.classList.remove("abierto");
    hud.querySelector(".hud-grupo-pestana").setAttribute("aria-expanded", String(hud.classList.contains("abierto")));
    ajustarNombresHud(hud);
    comprobarPlegadoJefes(); // los jefes caben o no según lo que ocupe esta lista
}

/* Nombres de la cabecera _________________________________________________________
 * Un nombre que no cabe en su fila se ve según la preferencia nombresLargos (ventana Configuración, preferencias.js):
 * "desplazar" (se mueve de lado a lado, clase .desplazar), "iniciales" (las palabras del principio que comparte con
 * otra fila de la lista, en iniciales atenuadas) o "medio" («Cucar…de brasa», medido con un canvas). Con
 * letrasRepetidos, un NPC numerado al meter otro igual en la sesión («Rata 2», numerarNpc) se ve sin el número y con
 * la chapa de su letra (2 → B), y los repetidos sin número reciben letras por id (nombresVisibles).
 * Cada nombre se repinta solo si cambia su firma (nombre, modo, iniciales y ancho). */
const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
const lienzoMedida = document.createElement("canvas").getContext("2d");
const medidasNombre = new Map();
const MAX_MEDIDAS = 500;

function medirTexto(texto, fuente) {
    const clave = `${fuente}|${texto}`;
    let ancho = medidasNombre.get(clave);
    if (ancho === undefined) {
        lienzoMedida.font = fuente;
        ancho = lienzoMedida.measureText(texto).width;
        if (medidasNombre.size >= MAX_MEDIDAS) medidasNombre.clear();
        medidasNombre.set(clave, ancho);
    }
    return ancho;
}

/* «Principio…final»: el final se lleva hasta el 60 % del ancho y el principio lo que quede */
function cortarPorMedio(texto, ancho, fuente) {
    if (medirTexto(texto, fuente) <= ancho) return texto;
    let desde = texto.length;
    while (desde > 1 && medirTexto("…" + texto.slice(desde - 1), fuente) <= ancho * 0.6) desde--;
    const cola = texto.slice(desde).trimStart();
    let n = 0;
    while (n + 1 < desde && medirTexto(texto.slice(0, n + 1).trimEnd() + "…" + cola, fuente) <= ancho) n++;
    return (n ? texto.slice(0, n).trimEnd() : "") + "…" + cola;
}

const fuenteDe = (elemento) => {
    const cs = getComputedStyle(elemento);
    return `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
};

/* Pinta un nombre en su caja (.hud-grupo-nombre o .jefe-nombre, con .nombre-hud-iniciales y .nombre-hud-texto) */
function ajustarNombre(caja, nombre, modo, prefijo, forzar = false) {
    if (!caja) return;
    const iniciales = caja.querySelector(".nombre-hud-iniciales");
    const texto = caja.querySelector(".nombre-hud-texto");
    if (modo === "desplazar" && sinMovimiento.matches) modo = caja.classList.contains("jefe-nombre") ? "final" : "medio";
    const ancho = caja.clientWidth;
    const firma = `${nombre}|${modo}|${prefijo.join(" ")}|${ancho}`;
    if (!forzar && caja.dataset.firmaNombre === firma) return;
    caja.dataset.firmaNombre = firma;
    texto.classList.remove("desplazar");
    texto.style.setProperty("--desplazar", "");
    texto.style.setProperty("--duracion-desplazar", "");
    iniciales.textContent = "";
    iniciales.hidden = true;
    texto.textContent = nombre;
    // Oculta (plegada y cerrada): se repinta al verse, con su ancho
    if (ancho <= 0 || modo === "final") return;
    const fuente = fuenteDe(texto);
    if (medirTexto(nombre, fuente) <= ancho) return;
    if (modo === "medio") {
        texto.textContent = cortarPorMedio(nombre, ancho - 1, fuente);
    } else if (modo === "iniciales") {
        const palabras = nombre.split(/\s+/);
        if (prefijo.length && palabras.length > prefijo.length && prefijo.every((p, i) => palabras[i] === p)) {
            iniciales.textContent = prefijo.map(p => (p.match(/[\p{L}\p{N}]/u)?.[0] ?? p[0]).toUpperCase() + ".").join("");
            iniciales.hidden = false;
            texto.textContent = palabras.slice(prefijo.length).join(" ");
        }
    } else if (modo === "desplazar") {
        const sobra = Math.ceil(medirTexto(nombre, fuente) - ancho); // el span es inline: su scrollWidth es 0
        if (sobra > 1) {
            texto.classList.add("desplazar");
            texto.style.setProperty("--desplazar", `-${sobra}px`);
            texto.style.setProperty("--duracion-desplazar", `${(3 + sobra / 25).toFixed(1)}s`);
        }
    }
}

/** Nombres y letras de una lista de la cabecera (#hudGrupo, #hudMaster, #hudNpcs); forzar = repintar aunque no cambie */
export function ajustarNombresHud(hud, forzar = false) {
    if (!hud || hud.hidden) return;
    const { nombresLargos, letrasRepetidos: conLetras } = getPreferencias();
    const filas = [...hud.querySelectorAll(".hud-grupo-fila")];
    const datos = filas.map(f => ({ clave: f.dataset.clave ?? "", nombre: f.dataset.nombre ?? "", npc: f.dataset.npc === "1" }));
    // NPC numerados («Rata 2»): sin el número y con su letra; repetidos sin número: letras por clave
    const visibles = nombresVisibles(datos, conLetras);
    const nombres = datos.map(d => visibles.get(d.clave)?.nombre ?? d.nombre);
    const prefijo = nombresLargos === "iniciales" ? prefijoComun(nombres) : [];
    filas.forEach((fila, i) => {
        const letra = visibles.get(datos[i].clave)?.letra ?? "";
        const chapa = fila.querySelector(".hud-grupo-letra");
        if (chapa && chapa.textContent !== letra) {
            chapa.textContent = letra;
            chapa.hidden = !letra;
        }
        // Tampoco en el texto de ayuda: «Rata 2» → «Rata (B)»
        if (letra && nombres[i] !== datos[i].nombre && fila.title.includes(datos[i].nombre)) {
            fila.title = fila.title.replace(datos[i].nombre, `${nombres[i]} (${letra})`);
        }
        ajustarNombre(fila.querySelector(".hud-grupo-nombre"), nombres[i], nombresLargos, prefijo, forzar);
    });
}

/** Nombre de tu HUD (#nombre, un input): con activo (modo máster) se desplaza de lado a lado si no cabe, animando
 *  text-indent (.desplazar en hud.css). Solo cambia si cambian el nombre, el ancho o activo */
export function desplazarNombreHud(input, activo, forzar = false) {
    if (!input) return;
    const ancho = input.clientWidth;
    const firma = `${Boolean(activo)}|${input.value}|${ancho}`;
    if (!forzar && input.dataset.firmaNombre === firma) return;
    input.dataset.firmaNombre = firma;
    const sobra = activo && ancho > 0 ? Math.ceil(medirTexto(input.value, fuenteDe(input)) - ancho) : 0;
    input.classList.toggle("desplazar", sobra > 1);
    input.style.setProperty("--desplazar", sobra > 1 ? `-${sobra}px` : "");
    input.style.setProperty("--duracion-desplazar", sobra > 1 ? `${(3 + sobra / 25).toFixed(1)}s` : "");
}

/* Todas las listas de la cabecera, p. ej. al cambiar la preferencia o al cargar la fuente */
function ajustarTodosLosNombres() {
    ["hudGrupo", "hudMaster", "hudNpcs"].forEach(id => ajustarNombresHud(el(id), true));
    if (ctx?.modoMaster) desplazarNombreHud(el("nombre"), true, true);
    el("hudJefes")?.querySelectorAll(".bloque-jefe").forEach(bloque =>
        ajustarNombre(bloque.querySelector(".jefe-nombre"), bloque.dataset.nombre ?? "", "desplazar", [], true));
}
alCambiarPreferencias(ajustarTodosLosNombres);
sinMovimiento.addEventListener?.("change", ajustarTodosLosNombres);
document.fonts?.ready.then(() => {
    medidasNombre.clear();
    ajustarTodosLosNombres();
});
const comprobarPlegadoGrupo = () => comprobarPlegadoHud(el("hudGrupo"));

function inicializarGrupo() {
    el("listaGrupo").addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        if (!boton) return;
        reproducir("click");
        const fila = boton.closest("[data-instancia]");
        const accion = boton.dataset.accion;
        if (accion === "crear") {
            operar("avisoGrupo", () => servicio.crearGrupo());
        } else if (accion === "salir") {
            if (await ctx.confirmar({ titulo: "Salir del grupo", texto: "¿Salir del grupo?" })) operar("avisoGrupo", () => servicio.salirDeGrupo());
        } else if (accion === "ficha" && fila) {
            // Se cierra el grupo (Bootstrap no apila ventanas) y se abre la ficha
            const instancia = fila.dataset.instancia;
            const modalGrupo = el("modalGrupo");
            modalGrupo.addEventListener("hidden.bs.modal", () => verFichaCompanero(instancia), { once: true });
            bootstrap.Modal.getOrCreateInstance(modalGrupo).hide();
        } else if (accion === "echar" && fila) {
            const nombre = fila.querySelector(".nombre-online").firstChild.textContent.trim();
            if (await ctx.confirmar({ titulo: "Echar del grupo", texto: `¿Echar a ${nombre} del grupo?` })) operar("avisoGrupo", () => servicio.echarDeGrupo(fila.dataset.instancia));
        }
    });

    el("listaInvitarGrupo").addEventListener("click", (e) => {
        const instancia = e.target.closest('button[data-accion="invitar"]')?.closest("[data-instancia]")?.dataset.instancia;
        if (!instancia) return;
        reproducir("click");
        operar("avisoGrupo", async () => {
            const id = await servicio.invitarAGrupo(instancia);
            // Otro personaje del máster: entra directamente (un evento propio no le llega a esta pestaña)
            if (esDeEstaPestana(instancia)) {
                await servicio.unirseAGrupo(id, instancia);
                ctx.aviso("Grupo", [`${personajeDe(instancia).nombre || "Tu personaje"} se ha unido al grupo.`]);
                return;
            }
            await emitirPrivado("invitacionGrupo", { para: instancia, grupo: id });
        });
    });

    // Barras de la cabecera: pulsar una abre el grupo con ese integrante señalado; la pestaña pliega y despliega
    const hud = el("hudGrupo");
    hud.addEventListener("click", (e) => {
        if (e.target.closest(".hud-grupo-pestana")) {
            reproducir("click");
            hud.classList.toggle("abierto");
            comprobarPlegadoGrupo();
            return;
        }
        const fila = e.target.closest(".hud-grupo-fila");
        if (!fila) return;
        reproducir("click");
        hud.classList.remove("abierto");
        // El de la ficha abre su perfil; tu otro personaje (tú o tu mascota) pasa a la ficha; el resto, su ficha resumida
        if (fila.classList.contains("propia")) ctx.abrirPerfil?.();
        else if (fila.classList.contains("local")) ctx.cambiarFicha?.(fila.dataset.instancia);
        else verFichaCompanero(fila.dataset.instancia);
    });
    document.addEventListener("click", (e) => {
        if (hud.classList.contains("abierto") && !hud.contains(e.target)) {
            hud.classList.remove("abierto");
            comprobarPlegadoGrupo();
        }
    });
    new ResizeObserver(() => comprobarPlegadoGrupo()).observe(el("datosPrincipalesDiv"));
}

/* Tu vida, PA, nivel y estados para el grupo: se publican tras un rato sin cambios y solo si cambian */
const RETARDO_ESTADO_GRUPO_MS = 1500;
let temporizadorEstadoGrupo = null;
let estadoGrupoPendiente = null;

/** Modo máster: estado de uno de sus personajes que no está en la ficha (p. ej. al empezar el turno a la vez) */
export function publicarEstadoDe(id, datos) {
    servicio.publicarEstadoGrupo(paraGrupo({ ...datos, id }, datos.npc)).catch(error => console.warn("No se pudo publicar el estado en el grupo:", error));
}

/* Estados que los compañeros de grupo no ven (sí el máster, en el estado de la sala), salvo en un NPC */
const ESTADOS_OCULTOS_AL_GRUPO = ["convencido"];
const paraGrupo = (datos, esNpc) => (esNpc || !Array.isArray(datos.estados) ? datos
    : { ...datos, estados: datos.estados.filter(clave => !ESTADOS_OCULTOS_AL_GRUPO.includes(clave)) });

/** La ficha avisa de su estado (en cada actualizarTodo): { vida, pa (fracciones), nivel, estados }. esNpc: si es un
    NPC, el grupo ve también los estados ocultos (ESTADOS_OCULTOS_AL_GRUPO) */
export function avisarEstadoGrupo(datosCompletos, { esNpc = false } = {}) {
    const datos = datosCompletos;
    const datosGrupo = paraGrupo(datosCompletos, esNpc);
    // Tu fila del grupo y los colores de los NPC (dependen de tu nivel) se repintan ya
    estadoPropioHud = datos;
    if (ctx) {
        actualizarHudGrupo();
        actualizarHudJefes();
    }
    clearTimeout(temporizadorEstadoGrupo);
    // Otro personaje en la ficha (modo máster): lo pendiente del anterior se publica ya, en su grupo
    if (estadoGrupoPendiente && estadoGrupoPendiente.id !== datos.id) {
        servicio.publicarEstadoGrupo(estadoGrupoPendiente).catch(() => { /* sin conexión */ });
    }
    estadoGrupoPendiente = datosGrupo;
    temporizadorEstadoGrupo = setTimeout(() => {
        estadoGrupoPendiente = null;
        servicio.publicarEstadoGrupo(datosGrupo).catch(error => console.warn("No se pudo actualizar tu estado en el grupo:", error));
        // El máster de la sala lo ve en su cabecera (también iniciativa)
        servicio.publicarEstadoSala(datos).catch(error => console.warn("No se pudo publicar tu estado en la sala:", error));
    }, RETARDO_ESTADO_GRUPO_MS);
}

/* La mascota invocada (datosMascotaParaSala en interfaz.js, o null): su presencia en la sala cambia al momento (solo
   si cambia cuál es); su estado, para el grupo y el máster, tras un rato sin cambios y solo si cambia */
let temporizadorMascota = null;
export function avisarEstadoMascota(datos) {
    servicio.configurarMascota(datos ? { id: datos.id, nombre: datos.nombre } : null, Boolean(datos?.enFicha));
    clearTimeout(temporizadorMascota);
    if (!datos) return;
    temporizadorMascota = setTimeout(() => {
        servicio.publicarEstadoMascota(datos).catch(error => console.warn("No se pudo publicar el estado de tu mascota:", error));
    }, RETARDO_ESTADO_GRUPO_MS);
}

/** Grupo de esa instancia (por defecto, el del personaje de la ficha) */
export const getGrupoSala = (instancia) => servicio.getGrupo(instancia);

/* Turnos por anunciar: hora → instancias de esta pestaña que han empezado (o terminado, hora 0) su turno. El turno
   no se escribe en el grupo ni en los estados: viaja en un evento. Quien pulsa Play lo manda en su turnoSala
   (tomarTurnosPorAnunciar); los que empiezan a la vez (misma iniciativa) y los que vuelven a 0 salen juntos, al
   terminar lo que se está haciendo, en un solo evento turnoTambien. */
const turnosPorAnunciar = new Map();
let temporizadorTurnos = null;

/** Tu turno (hora en ms en la que pulsaste Play, o 0) o el de otro personaje de esta pestaña: se apunta y se anuncia */
export function avisarTurno(turno, id) {
    const hora = Math.max(0, Math.trunc(Number(turno) || 0));
    const instancia = servicio.publicarTurno(hora, id);
    if (instancia && servicio.getEstado().sala) {
        if (!turnosPorAnunciar.has(hora)) turnosPorAnunciar.set(hora, new Set());
        turnosPorAnunciar.get(hora).add(instancia);
        clearTimeout(temporizadorTurnos);
        temporizadorTurnos = setTimeout(anunciarTurnos, 0);
    }
    if (ctx) actualizarHudGrupo();
}

/* Instancias que interesan a los demás: en modo máster, las de sus personajes ocultos solo si están en un grupo
   (un oculto no sale en la cabecera de los jugadores) */
function instanciasAnunciables(instancias) {
    if (!ctx?.modoMaster) return [...instancias];
    return [...instancias].filter(instancia => {
        const nombre = ctx.leerPersonaje?.(instancia)?.nombre ?? "";
        return !estaOcultoEnSala(nombre) || Boolean(servicio.getGrupo(instancia));
    });
}

/** Quien pulsa Play: las instancias por anunciar con esa hora (la suya y las que han empezado con ella), para su
 *  turnoSala. Ya no se anuncian aparte. */
export function tomarTurnosPorAnunciar(hora) {
    const instancias = turnosPorAnunciar.get(hora) ?? new Set();
    turnosPorAnunciar.delete(hora);
    return instanciasAnunciables(instancias);
}

function anunciarTurnos() {
    const pendientes = [...turnosPorAnunciar];
    turnosPorAnunciar.clear();
    if (!servicio.getEstado().sala) return;
    for (const [hora, instancias] of pendientes) {
        const lista = instanciasAnunciables(instancias);
        if (!lista.length) continue;
        emitirPrivado("turnoTambien", { para: PARA_TODOS, turno: hora, instancias: lista })
            .catch(error => console.warn("No se pudo avisar del turno a la sala:", error));
    }
}

/** Un evento de turno de otra pestaña (turnoSala o turnoTambien): apunta el turno de sus instancias. Sin lista
 *  (versiones anteriores), el de quien lo emite. */
export function apuntarTurnosDeEvento(evento) {
    const datos = evento?.datos ?? {};
    const instancias = Array.isArray(datos.instancias) ? datos.instancias : [evento?.instancia];
    servicio.apuntarTurnos(evento?.jugador, instancias, datos.turno);
}
registrarManejador("turnoTambien", apuntarTurnosDeEvento);
