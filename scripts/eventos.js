/* Eventos de pop-up: los pop-ups que se comparten en la sala (tiradas, daño de artes, artes) son datos JSON
 * y se pintan con la misma función tanto si son propios como si llegan de otro jugador.
 *
 * Evento: { version, tipo, jugador, instancia, personaje, oculto, hora, datos }
 * - tipo: "tirada" | "danno" (dados.js), "arte" | "pasiva" | "objeto" | "reliquia" | "recibido" | "consumido"
 *   (aquí: título + líneas de texto) y "oferta" (comida o poción ofrecida a un personaje).
 * - jugador: id del usuario; instancia: la pestaña que lo emite (instancia.js). Un usuario puede tener varios
 *   personajes en pestañas distintas: se descartan solo los de la misma pestaña.
 * - personaje: nombre del personaje; es lo único que se muestra (el nombre de usuario solo sale en la gestión de sala).
 * - oculto: el máster ha ocultado este personaje (no se le puede ofrecer nada).
 * - Detalle de tiradas y daño: solo lo ven completo el máster y los integrantes del grupo de quien lo emite (si no
 *   es un NPC o jefe); el resto ve el resultado sin el cálculo ni la vida que le queda o su máximo (resumirEvento).
 * - Eventos privados (solicitudes de amistad, invitaciones de grupo y sus respuestas): emitirPrivado los envía
 *   sin pintarlos y solo los atiende el destinatario (datos.para = su instancia) con su manejador.
 * - datos: solo texto plano y números; el pintor lo escapa todo, porque puede venir de otro jugador.
 *
 * Sin conexión no hay publicador: emitirEvento solo pinta. La capa online llama a configurarOrigen y
 * setPublicador al entrar en una sala y pasa los eventos que llegan a recibirEvento. */
import { mostrarPopup } from "./popups.js";
import { escaparHtml } from "./html.js";
import { iconoSao } from "./iconos.js";
import { getInstancia } from "./instancia.js";
import { reproducir } from "./sonidos.js";

export const VERSION_EVENTO = 2;

/* Sonidos que un evento puede pedir con datos.sonido al pintarse en las fichas de los demás (p. ej. el cristal
   al romperse). Solo los de esta lista, porque el dato viene de otro jugador; si no pide ninguno, "notificacion". */
const SONIDOS_EVENTO = ["cristal", "muerte"];
const SONIDO_EVENTO_AJENO = "notificacion";

/* tipo → pintar(datos) que devuelve { popup: HTMLElement, titulo: string, tipoPopup: "tirada" | "info" } */
const pintores = {};

/* tipo → manejar(evento) de los eventos privados (solo se llama en el destinatario) */
const manejadores = {};

/* tipo → alRecibir(evento) de los eventos con pop-up que además hacen algo al llegar (p. ej. "derrota": la EXP) */
const alRecibirPublico = {};
export function registrarAlRecibir(tipo, alRecibir) {
    alRecibirPublico[tipo] = alRecibir;
}

/* Quién emite: jugador (id de usuario) y nombre del personaje. personaje, oculto y esMaster pueden ser
   funciones (cambian con el tiempo). esMaster: si esta ficha es la del máster de la sala (lo ve todo completo).
   enMiGrupo(instancia): si ese personaje está en tu grupo (ves completas sus tiradas).
   instancia(): con la que se emite (la de la pestaña; en modo máster, la del personaje de la ficha, "m-<id>").
   esPropia(instancia): si es de esta pestaña (no se pinta lo propio y se atienden los privados dirigidos a ella;
   en modo máster, cualquiera de sus personajes). */
const origen = {
    jugador: null, personaje: "", oculto: false, esMaster: false, enMiGrupo: () => false, esNpc: () => false,
    instancia: () => getInstancia(), esPropia: (instancia) => instancia === getInstancia(),
    idPersonaje: () => null
};

/* Modo máster: sus propios pop-ups también se pueden recibir (en el personaje que tenga en pantalla) */
let golpesPropiosAplicables = () => false;
/* Modo máster: pulsar el pop-up de una tirada de habilidad (datos.habilidad) abre la ventana de dificultad
   (interfazDificultad.js). fn(evento); null = nada */
let alPulsarTiradaHabilidad = null;
export function setAlPulsarTiradaHabilidad(fn) { alPulsarTiradaHabilidad = typeof fn === "function" ? fn : null; }
export function setGolpesPropiosAplicables(fn) {
    golpesPropiosAplicables = fn;
}
const instanciaPropia = () => origen.instancia() || getInstancia();
/** Instancia con la que emite esta pestaña ahora (en modo máster, la del personaje de la ficha, "m-<id>") */
export const instanciaEmisora = () => instanciaPropia();
const esInstanciaPropia = (instancia) => Boolean(instancia) && (instancia === getInstancia() || origen.esPropia(instancia));
/** ¿Esa instancia es de esta pestaña? (en modo máster, cualquiera de sus personajes) */
export const esDeEstaPestana = esInstanciaPropia;
/* Golpes con objetivo (golpe.objetivo, p. ej. la transfusión) y eventos con datos.soloPara (lista de instancias):
   esObjetivoPropio(instancia) dice si ese personaje es de esta pestaña. La interfaz lo amplía con los personajes de
   la sesión del máster aunque no haya sala (setObjetivoPropio) */
let objetivoPropioExtra = () => false;
export function setObjetivoPropio(fn) {
    objetivoPropioExtra = fn;
}
const esObjetivoPropio = (instancia) => Boolean(instancia) && (esInstanciaPropia(instancia) || Boolean(objetivoPropioExtra(instancia)));
let publicador = null;

const valor = (v) => typeof v === "function" ? v() : v;

export function registrarPintor(tipo, pintar) {
    pintores[tipo] = pintar;
}

/** Destinatario de un evento sin pop-up para todas las pestañas de la sala (salvo la que lo emite) */
export const PARA_TODOS = "*";

/** Evento privado: manejar(evento) solo se llama en la pestaña destinataria (evento.datos.para), o en todas si
 *  para es PARA_TODOS */
export function registrarManejador(tipo, manejar) {
    manejadores[tipo] = manejar;
}

export function configurarOrigen({ jugador, personaje, oculto, esMaster, enMiGrupo, esNpc, instancia, esPropia, idPersonaje } = {}) {
    if (esNpc !== undefined) origen.esNpc = esNpc;
    if (idPersonaje !== undefined) origen.idPersonaje = idPersonaje;
    if (instancia !== undefined) origen.instancia = instancia;
    if (esPropia !== undefined) origen.esPropia = esPropia;
    if (jugador !== undefined) origen.jugador = jugador;
    if (personaje !== undefined) origen.personaje = personaje;
    if (oculto !== undefined) origen.oculto = oculto;
    if (esMaster !== undefined) origen.esMaster = esMaster;
    if (enMiGrupo !== undefined) origen.enMiGrupo = enMiGrupo;
}

/* como: { instancia, personaje } para emitir en nombre de otro personaje de esta pestaña (modo máster: el que
   recibió una solicitud responde como él, aunque no esté en la ficha) */
const crearEvento = (tipo, datos, como = {}) => ({
    version: VERSION_EVENTO,
    tipo,
    jugador: origen.jugador,
    instancia: como.instancia || instanciaPropia(),
    personaje: String(como.personaje ?? valor(origen.personaje) ?? ""),
    oculto: Boolean(valor(origen.oculto)),
    hora: new Date().toISOString(),
    datos
});

/** Envía un evento privado (sin pintarlo aquí). Devuelve la promesa del envío (falla sin conexión). */
export async function emitirPrivado(tipo, datos, como = {}) {
    if (!publicador) throw new Error("Entra en una sala primero");
    await publicador(crearEvento(tipo, datos, como));
}

/* publicar(evento): lo manda a la sala. null = sin conexión */
export function setPublicador(publicar) {
    publicador = publicar;
}

/** Crea el evento, lo pinta aquí y lo manda a la sala si hay conexión. */
/* Modo lectura (el máster mira la ficha de un jugador): no se emite nada en su nombre */
let emisionBloqueada = () => false;
/** fn() => true mientras no se deban emitir pop-ups */
export function setBloqueoEmision(fn) {
    emisionBloqueada = fn;
}

/* como: { instancia, personaje } para emitirlo en nombre de otro personaje de esta pestaña (modo máster) */
export function emitirEvento(tipo, datos, como = {}) {
    return emitir(tipo, datos, como).evento;
}

/** Como emitirEvento, pero espera a que se haya enviado (p. ej. antes de salir de la sala). Devuelve el evento. */
export async function emitirEventoYEsperar(tipo, datos, como = {}) {
    const { evento, envio } = emitir(tipo, datos, como);
    await envio;
    return evento;
}

/* En modo lectura solo se emite en nombre de un personaje propio (como.instancia), no del de la ficha que se mira,
   o lo que el máster reparte (como.forzar: p. ej. la recompensa de una muerte) */
function emitir(tipo, datos, como) {
    if (emisionBloqueada() && !como.instancia && !como.forzar) return { evento: null, envio: Promise.resolve() };
    const evento = crearEvento(tipo, datos, como);
    // Quién lo ha emitido de esta pestaña (solo aquí, no viaja): para no recibir tu propio golpe en modo máster
    pintarEvento(evento, true, origen.idPersonaje());
    let envio = Promise.resolve();
    if (publicador) {
        try {
            envio = Promise.resolve(publicador(evento)).catch(error => console.warn("No se pudo enviar el evento", error));
        } catch (error) {
            console.warn("No se pudo enviar el evento", error);
        }
    }
    return { evento, envio };
}

/** Evento que llega de la sala. Los de esta misma pestaña ya se pintaron al emitirlos;
 *  los de otras pestañas del mismo usuario (otro personaje) sí se pintan. */
export function recibirEvento(evento) {
    if (!evento || typeof evento !== "object" || evento.version !== VERSION_EVENTO) return;
    if (esInstanciaPropia(evento.instancia)) return;
    // Privados: solo los atiende su destinatario y no se pintan como pop-up
    if (manejadores[evento.tipo]) {
        if (esInstanciaPropia(evento.datos?.para) || evento.datos?.para === PARA_TODOS) {
            try { manejadores[evento.tipo](evento); } catch (error) { console.warn("Evento privado mal formado", evento, error); }
        }
        return;
    }
    // Solo para los implicados (datos.soloPara): los demás ni lo ven
    if (Array.isArray(evento.datos?.soloPara) && !evento.datos.soloPara.some(i => esObjetivoPropio(String(i)))) return;
    // Fuera de tu grupo ves el resultado, pero no cómo se ha calculado ni la vida que le queda (el máster lo ve
    // todo). De un NPC o jefe tampoco, aunque esté en tu grupo
    const completo = valor(origen.esMaster)
        || (Boolean(origen.enMiGrupo?.(evento.instancia)) && !origen.esNpc?.(evento.instancia));
    if (!completo) evento = resumirEvento(evento);
    pintarEvento(evento, false);
    if (alRecibirPublico[evento.tipo]) {
        try { alRecibirPublico[evento.tipo](evento); } catch (error) { console.warn("Evento mal formado", evento, error); }
    }
}

/* Quita de un texto la vida que queda y la máxima ("PV: 20 → 14", "(PV: 20 → 14)", "Cura 5 PV: 9 → 14",
   "PV máximos −3: ahora 21"); se queda el daño o la curación. "" si la línea solo decía eso */
const CAMBIO_PV = String.raw`-?\d+ → -?\d+`;
export function ocultarVida(texto) {
    return String(texto ?? "")
        .replace(new RegExp(String.raw`\s*\(PV: ${CAMBIO_PV}\)`, "g"), "")
        .replace(new RegExp(String.raw`^PV: ${CAMBIO_PV}$`), "")
        .replace(new RegExp(String.raw`(Cura \d+ PV): ${CAMBIO_PV}`), "$1")
        .replace(/(PV máximos −\d+): ahora -?\d+/, "$1")
        .trim();
}

/* Copia del evento sin el cálculo: sin dados ni sumandos en las tiradas, sin desglose en el daño y sin la vida
   que le queda o su máximo (ocultarVida en las líneas, el título y el subtítulo).
   Se conservan los totales, el daño elemental y el efecto, que hacen falta para recibir el golpe. */
export function resumirEvento(evento) {
    const datos = structuredClone(evento.datos ?? {});
    if (Array.isArray(datos.lineas)) datos.lineas = datos.lineas.map(ocultarVida).filter(Boolean);
    if (typeof datos.titulo === "string") datos.titulo = ocultarVida(datos.titulo);
    if (typeof datos.subtitulo === "string") datos.subtitulo = ocultarVida(datos.subtitulo);
    const sinDesglose = (danno) => danno && typeof danno === "object" ? { ...danno, desglose: [] } : danno;
    if (evento.tipo === "tirada") {
        delete datos.dados;
        delete datos.resultadoDados;
        delete datos.valorHabilidad;
        delete datos.valorCaracteristica;
        delete datos.bonificador;
        datos.danno = sinDesglose(datos.danno) ?? null;
        datos.resumido = true;
    } else if (evento.tipo === "danno" && Array.isArray(datos.golpes)) {
        datos.golpes = datos.golpes.map(sinDesglose);
    }
    return { ...evento, datos };
}

function pintarEvento(evento, propio, idAutorPropio = null) {
    const pintar = pintores[evento.tipo];
    if (!pintar) {
        console.warn(`Evento de tipo desconocido: ${evento.tipo}`);
        return;
    }
    let pintado;
    try {
        pintado = pintar(evento.datos ?? {});
    } catch (error) {
        console.warn("Evento mal formado", evento, error);
        return;
    }
    const { popup, titulo, tipoPopup } = pintado;
    const estado = { propio, idAutorPropio, autor: String(evento.personaje ?? "").trim() || (propio ? "Tu personaje" : "Otro personaje"),
        golpes: new Map(), oferta: { ocupada: false, consumida: false } };
    estadosEvento.set(evento, estado);
    if (!propio) {
        // Quién lo ha lanzado, encima del título (solo el personaje, no el usuario)
        popup.insertAdjacentHTML("afterbegin", `<div class="popup-jugador">${escaparHtml(estado.autor)}</div>`);
        popup.classList.add("popup-ajeno");
    }
    activarGolpes(popup, evento);
    activarOferta(popup, evento);
    // Apoyo (apoyo.js): mejoras y penalizaciones que se aplica quien pulsa el bloque, en cualquier tipo de evento.
    // Con apoyo el pop-up no se cierra enseguida (como una tirada), para que dé tiempo a pulsarlo
    const conApoyo = anadirBloqueApoyo(popup, evento);
    if (conApoyo) activarApoyo(popup, evento);
    if (anadirBloqueConvencer(popup, evento)) activarConvencer(popup, evento);
    if (alPulsarTiradaHabilidad && evento.tipo === "tirada" && typeof evento.datos?.habilidad === "string") {
        const abrir = alPulsarTiradaHabilidad;
        popup.classList.add("abre-dificultad");
        popup.title = "Ver la dificultad";
        popup.addEventListener("click", () => abrir(evento));
    }
    mostrarPopup(popup, { titulo, tipo: conApoyo ? "tirada" : tipoPopup, evento });
    // Los propios ya han sonado al hacer la acción; los de los demás suenan aquí (salvo los que piden silencio,
    // p. ej. la derrota de una pesadilla)
    if (!propio && evento.datos?.silencio !== true) {
        const sonido = evento.datos?.sonido;
        reproducir(SONIDOS_EVENTO.includes(sonido) ? sonido : SONIDO_EVENTO_AJENO);
    }
}

/* Partes pulsables y su estado ______________________________________________
 * Lo que se ha hecho con cada parte (golpe recibido o bloqueado, oferta consumida…) se guarda por evento, no en el
 * bloque: el pop-up y su copia del historial comparten estado y se pintan a la vez. Cada activar*(contenedor, evento)
 * sirve para los dos. */
const estadosEvento = new WeakMap(); // evento → { propio, idAutorPropio, autor, golpes, oferta }
const repintadores = new Set(); // { bloque, pintar, visto }

/** Repinta las partes pulsables a la vista (al cambiar el escudo o el personaje de la ficha, un golpe pasa de
 *  Recibir a Bloquear). Lo llama actualizarTodo() */
export function repintarAvisos() {
    for (const dato of repintadores) {
        if (dato.bloque.isConnected) dato.visto = true;
        else if (dato.visto) { repintadores.delete(dato); continue; }
        dato.pintar();
    }
}
function alRepintar(bloque, pintar) {
    repintadores.add({ bloque, pintar, visto: false });
    pintar();
}

/** Copia de un pop-up en el historial: se puede pulsar lo que no se haya usado */
export function activarEnHistorial(contenedor, evento) {
    if (!evento) return;
    activarGolpes(contenedor, evento);
    activarOferta(contenedor, evento);
    activarConvencer(contenedor, evento);
    activarApoyo(contenedor, evento);
}

/* Texto con icono de una parte pulsable */
function ponerTextoAplicar(bloque, icono, texto) {
    let aviso = bloque.querySelector(".popup-aplicar");
    if (!aviso) aviso = bloque.appendChild(Object.assign(document.createElement("div"), { className: "popup-aplicar" }));
    const html = `${iconoSao(icono)}<span>${escaparHtml(texto)}</span>`;
    if (aviso._html !== html) { aviso.innerHTML = html; aviso._html = html; }
}
function ponerPulsable(bloque, pulsable) {
    bloque.classList.toggle("aplicable", pulsable);
    if (pulsable) bloque.setAttribute("role", "button");
    else bloque.removeAttribute("role");
    bloque.tabIndex = pulsable ? 0 : -1;
}
function alPulsar(bloque, pulsar) {
    const hacer = (e) => {
        if (!bloque.classList.contains("aplicable")) return; // ya usado: el clic cierra el pop-up como el resto
        e.stopPropagation(); // no cierra el pop-up
        pulsar();
    };
    bloque.addEventListener("click", hacer);
    bloque.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hacer(e); }
    });
}

/* Recibir daño desde el pop-up de otro jugador ______________________________
 * Cada bloque de daño (.popup-danno[data-golpe]) es un golpe: al pulsarlo se aplica a tu personaje por
 * separado (la armadura y las resistencias se restan en cada golpe). El clic no cierra el pop-up y cada
 * golpe solo se puede recibir una vez. Quién aplica el daño lo decide la interfaz (setAplicadorDanno). */

/* aplicar(golpe, { autor, titulo, tirada, origen, objetivo, arte }) → promesa: true si se ha aplicado, "bloqueado" si
   lo ha parado el escudo, "arteBloqueada" si se ha parado el arte entera con otra, false si no se ha hecho nada (p. ej.
   en zona segura). arte: { golpes } del arte si ese personaje aún no ha recibido ninguno; null si no */
let aplicadorDanno = null;
/* evaluar(golpe, { tirada, objetivo, origen }) → "recibir" | "bloquear" | "curar": qué pasaría al pulsarlo ahora */
let evaluadorGolpe = () => "recibir";
export function setEvaluadorGolpe(evaluar) {
    evaluadorGolpe = evaluar;
}
const PARTES_GOLPE = {
    recibir: ["fisico", "Recibir este golpe"],
    bloquear: ["escudo", "Bloquear"],
    curar: ["regeneracion", "Recibir la cura"]
};

export function setAplicadorDanno(aplicar) {
    aplicadorDanno = aplicar;
}

/* Golpes de un evento: el daño de una tirada de ataque o los golpes de un arte */
export function golpesDeEvento(evento) {
    const datos = evento?.datos ?? {};
    if (evento?.tipo === "tirada") return datos.danno ? [datos.danno] : [];
    if (evento?.tipo === "danno") return Array.isArray(datos.golpes) ? datos.golpes : [];
    return [];
}

/* Golpes que solo puede recibir uno (golpe.unico con golpe.idUnico; p. ej. la energía ofrecida con Aligi): quien lo
   coge avisa a toda la sala con el privado "golpeCogido" y en los demás el bloque deja de poder pulsarse */
const golpesCogidos = new Map(); // idUnico → nombre de quien lo ha cogido
const idUnicoDe = (golpe) => (golpe?.unico === true && typeof golpe.idUnico === "string" && golpe.idUnico ? golpe.idUnico.slice(0, 80) : null);

function marcarCogido(id, nombre) {
    if (!id || golpesCogidos.has(id)) return;
    golpesCogidos.set(id, nombre);
    repintarAvisos();
}

function activarGolpes(contenedor, evento) {
    const meta = estadosEvento.get(evento);
    if (!meta || !aplicadorDanno) return;
    const golpes = golpesDeEvento(evento);
    // Lo propio solo en modo máster (en el personaje que tenga en pantalla). Un golpe único (la energía ofrecida con
    // Aligi) lo puede coger también quien lo da
    if (meta.propio && !golpesPropiosAplicables() && !golpes.some(g => g?.unico === true)) return;
    contenedor.querySelectorAll?.(".popup-danno[data-golpe]").forEach(bloque => {
        const indice = Number(bloque.dataset.golpe);
        if (golpes[indice]) activarGolpe(bloque, evento, meta, golpes, indice);
    });
}

/* Estado de un golpe del evento: ocupado (preguntando), hecho ("Recibido" | "Bloqueado", con un solo receptor) y
   porPersonaje (modo máster: idPersonaje → { nombre, bloqueado }) */
function estadoGolpe(meta, indice) {
    if (!meta.golpes.has(indice)) meta.golpes.set(indice, { ocupado: false, hecho: "", porPersonaje: new Map(), aviso: "" });
    return meta.golpes.get(indice);
}

function activarGolpe(bloque, evento, meta, golpes, indice) {
    const golpe = golpes[indice];
    // Con objetivo (transfusión, daño devuelto): solo lo recibe ese personaje
    const objetivo = typeof golpe.objetivo === "string" && golpe.objetivo ? golpe.objetivo : null;
    if (objetivo && !esObjetivoPropio(objetivo)) return;
    const idUnico = idUnicoDe(golpe);
    const estado = estadoGolpe(meta, indice);
    // Modo máster: el mismo golpe se puede recibir en varios de sus personajes (radio de un hechizo, un espadón
    // que da a más de uno), uno cada vez cambiando el de la ficha. No los que tienen objetivo ni los únicos
    const varios = () => Boolean(golpesPropiosAplicables()) && !objetivo && !idUnico;
    const idActual = () => String(origen.idPersonaje() ?? "");
    const nombreActual = () => String(valor(origen.personaje) || "tu personaje");
    // tirada: total de la tirada de ataque (para compararlo con la Defensa); null si no hubo tirada (artes)
    const tirada = evento.tipo === "tirada" && Number.isFinite(Number(evento.datos?.total)) ? Number(evento.datos.total) : null;
    // origen: quién ha dado el golpe (para saber quién mata a un NPC del máster)
    // idPersonaje: en un pop-up propio del máster, su personaje que lo emitió
    const quien = { jugador: evento.jugador ?? null, instancia: evento.instancia ?? null, nombre: meta.autor, idPersonaje: meta.idAutorPropio };
    const cogidoPor = () => (idUnico && !estado.hecho ? golpesCogidos.get(idUnico) : undefined);
    const textoVarios = () => {
        const lista = (bloqueado) => [...estado.porPersonaje.values()].filter(x => x.bloqueado === bloqueado).map(x => x.nombre).join(", ");
        return [["Recibido", lista(false)], ["Bloqueado", lista(true)]].filter(([, nombres]) => nombres)
            .map(([que, nombres]) => `${que} por ${nombres}`).join(" · ");
    };

    const pintar = () => {
        const cogido = cogidoPor();
        const recibidoVarios = !estado.hecho && estado.porPersonaje.size > 0;
        const usadoPorEste = recibidoVarios && estado.porPersonaje.has(idActual());
        const modo = evaluadorGolpe(golpe, { tirada, objetivo, origen: quien });
        ponerPulsable(bloque, !estado.hecho && !cogido && (!recibidoVarios || varios()));
        bloque.classList.toggle("cogido", Boolean(cogido));
        bloque.classList.toggle("aplicado", Boolean(estado.hecho));
        bloque.classList.toggle("recibido-varios", usadoPorEste);
        bloque.classList.toggle("bloquear", !estado.hecho && !cogido && !usadoPorEste && modo === "bloquear");
        if (cogido) {
            bloque.title = `Ya lo ha cogido ${cogido}`;
            return ponerTextoAplicar(bloque, "fisico", bloque.title);
        }
        if (estado.hecho) {
            bloque.title = estado.hecho === "Bloqueado" ? "Ya has bloqueado este golpe" : "Ya has recibido este golpe";
            return ponerTextoAplicar(bloque, estado.hecho === "Bloqueado" ? "escudo" : "aceptar", estado.hecho);
        }
        if (usadoPorEste) {
            bloque.title = "Cambia de personaje para recibirlo también en otro";
            return ponerTextoAplicar(bloque, "aceptar", estado.aviso || textoVarios());
        }
        const [icono, texto] = PARTES_GOLPE[modo] ?? PARTES_GOLPE.recibir;
        bloque.title = modo === "bloquear" ? "Tu escudo para esta tirada: no recibes el daño y gasta un bloqueo"
            : objetivo ? `Recibirlo en ${String(golpe.nombreObjetivo || "tu personaje")}`
            : (meta.idAutorPropio || varios()) ? "Recibir este golpe en el personaje que tienes en pantalla" : "Recibir este golpe en tu personaje";
        ponerTextoAplicar(bloque, icono, recibidoVarios ? `${texto} · ${textoVarios()}` : texto);
    };

    alPulsar(bloque, async () => {
        if (estado.ocupado || estado.hecho || cogidoPor()) return; // puede estar preguntando: no se recibe dos veces
        const enVarios = varios();
        const id = idActual();
        const nombre = nombreActual();
        if (enVarios && estado.porPersonaje.has(id)) {
            estado.aviso = `${nombre} ya lo ha recibido · cambia de personaje`;
            clearTimeout(estado.temporizador);
            estado.temporizador = setTimeout(() => { estado.aviso = ""; repintarAvisos(); }, 2500);
            return repintarAvisos();
        }
        // Golpes del arte entera, para pararla con otra: solo si este personaje no ha recibido aún ninguno
        const delArte = golpes.map((g, i) => ({ g, i })).filter(({ g }) => g?.arte === true && !g.objetivo && !idUnicoDe(g));
        const usado = ({ i }) => {
            const otro = estadoGolpe(meta, i);
            return Boolean(otro.hecho) || otro.ocupado || otro.porPersonaje.has(id);
        };
        const arte = golpe.arte === true && !delArte.some(usado) ? { golpes: delArte.map(({ g }) => g) } : null;
        estado.ocupado = true;
        let resultado = false;
        try {
            resultado = await aplicadorDanno(golpe, { autor: meta.autor, titulo: evento.datos?.titulo ?? "", tirada, origen: quien, objetivo, arte });
        } finally {
            estado.ocupado = false;
        }
        if (!resultado) return repintarAvisos();
        const bloqueado = resultado !== true;
        const marcados = resultado === "arteBloqueada" ? delArte.map(({ i }) => estadoGolpe(meta, i)) : [estado];
        marcados.forEach(dato => {
            if (enVarios) dato.porPersonaje.set(id, { nombre, bloqueado }); // sigue pulsable para otro personaje
            else dato.hecho = bloqueado ? "Bloqueado" : "Recibido";
        });
        // Golpe único: nadie más lo puede coger (aquí y en el resto de la sala)
        if (idUnico && !enVarios) {
            marcarCogido(idUnico, nombre);
            if (publicador) emitirPrivado("golpeCogido", { para: PARA_TODOS, id: idUnico }).catch(() => {});
        }
        repintarAvisos();
    });
    alRepintar(bloque, pintar);
}

/* Apoyo: mejoras y penalizaciones al pulsar ___________________________________
 * Un evento con datos.apoyo (apoyo.js: artes activas y pasivas, cristales) lleva un bloque .popup-apoyo. Cada
 * personaje lo pulsa una vez para aplicárselo (en modo máster, uno por personaje cambiando el de la ficha). Lo
 * propio también se puede pulsar (un arte que se aplica a uno mismo o a tu grupo). El mismo bloque se puede pulsar
 * desde el historial de avisos (activarApoyo), así lo de área se aplica cuando cada uno quiera. La interfaz decide
 * qué se aplica y cómo se describe (setAplicadorApoyo), porque el dato viene de otro jugador y hay que validarlo. */

/* aplicar(apoyo, { autor, titulo }) → true si se ha aplicado; entradas(apoyo) → [{ texto, penalizacion }] (validado) */
let aplicadorApoyo = null;
let entradasApoyo = () => [];
export function setAplicadorApoyo(aplicar, entradas) {
    aplicadorApoyo = aplicar;
    entradasApoyo = entradas;
}
/* id del apoyo de un evento → Map(idPersonaje → nombre) de quien ya lo ha aplicado (en la sesión) */
const apoyosAplicados = new Map();
const idApoyo = (evento) => `${evento?.instancia ?? ""}|${evento?.hora ?? ""}|${String(evento?.datos?.titulo ?? "").slice(0, 60)}`;

function anadirBloqueApoyo(popup, evento) {
    const entradas = evento?.datos?.apoyo ? entradasApoyo(evento.datos.apoyo) : [];
    if (!entradas.length) return false;
    const area = evento.datos.apoyo.area === true;
    popup.insertAdjacentHTML("beforeend", `
        <div class="popup-apoyo" data-apoyo="1">
            <div class="popup-apoyo-titulo">${area ? "Apoyo de área · 1 turno" : "Apoyo"}</div>
            <div class="popup-apoyo-fichas">${entradas.map(e =>
                `<span class="ficha-apoyo${e.penalizacion ? " penalizacion" : ""}">${escaparHtml(e.texto)}</span>`).join("")}</div>
        </div>`);
    return true;
}

/** Hace pulsable el bloque de apoyo de un pop-up o de su copia en el historial (el estado se comparte) */
export function activarApoyo(contenedor, evento) {
    const bloque = contenedor?.querySelector?.(".popup-apoyo[data-apoyo]");
    if (!bloque || !aplicadorApoyo || !evento?.datos?.apoyo) return;
    const id = idApoyo(evento);
    const aplicados = apoyosAplicados.get(id) ?? new Map();
    apoyosAplicados.set(id, aplicados);
    const textoAplicados = () => `Aplicado a ${[...aplicados.values()].join(", ")} · pulsa para aplicarlo a otro`;
    let ocupado = "";
    ponerPulsable(bloque, true);
    bloque.title = "Aplicar este apoyo al personaje que tienes en pantalla";
    const autor = String(evento.personaje ?? "").trim() || "Otro personaje";
    alPulsar(bloque, () => {
        const idActual = String(origen.idPersonaje() ?? "propio");
        const nombreActual = String(valor(origen.personaje) || "tu personaje");
        if (aplicados.has(idActual)) {
            ocupado = `${nombreActual} ya lo tiene aplicado`;
            clearTimeout(bloque._aviso);
            bloque._aviso = setTimeout(() => { ocupado = ""; repintarAvisos(); }, 2500);
            return repintarAvisos();
        }
        if (!aplicadorApoyo(evento.datos.apoyo, { autor, titulo: String(evento.datos?.titulo ?? "") })) return;
        aplicados.set(idActual, nombreActual);
        repintarAvisos();
    });
    alRepintar(bloque, () => {
        bloque.classList.toggle("aplicado-alguno", aplicados.size > 0);
        ponerTextoAplicar(bloque, aplicados.size ? "aceptar" : "apoyo", ocupado || (aplicados.size ? textoAplicados() : "Aplicártelo"));
    });
}

/* Convencer: una tirada con datos.convencer (Carisma o un instrumento) lleva un bloque que pulsa quien es objetivo; la
 * interfaz compara el total con su Perspicacia (setAplicadorConvencer) y, si la supera, le pone Convencido. Cada
 * personaje lo pulsa una vez (en modo máster, uno por personaje). Lo propio no, salvo en modo máster. */
let aplicadorConvencer = null; // (total, { autor, titulo, emocion, objetivo (instancia o null) }) → true (convencido), false (no), null (no se ha podido)
export function setAplicadorConvencer(aplicar) {
    aplicadorConvencer = aplicar;
}
const convencidos = new Map(); // id del evento → Map(idPersonaje → texto)

/* Con objetivo (Carisma dirigido a alguien) solo lo pulsa ese personaje: en modo máster se aplica a él aunque no sea el
   que está en la ficha, y si no es de esta pestaña no sale el bloque */
const objetivoConvencer = (evento) => (evento.datos?.objetivoConvencer?.instancia ? {
    instancia: String(evento.datos.objetivoConvencer.instancia),
    nombre: String(evento.datos.objetivoConvencer.nombre ?? "").trim() || "el objetivo"
} : null);

function anadirBloqueConvencer(popup, evento) {
    if (evento?.tipo !== "tirada" || evento.datos?.convencer !== true || !aplicadorConvencer) return false;
    if (estadosEvento.get(evento)?.propio && !golpesPropiosAplicables()) return false;
    if (!Number.isFinite(Number(evento.datos.total))) return false;
    const objetivo = objetivoConvencer(evento);
    if (objetivo && !esObjetivoPropio(objetivo.instancia)) return false;
    popup.insertAdjacentHTML("beforeend", `<div class="popup-apoyo popup-convencer"><div class="popup-apoyo-titulo">Convencer</div></div>`);
    return true;
}

function activarConvencer(contenedor, evento) {
    const bloque = contenedor?.querySelector?.(".popup-convencer");
    if (!bloque || !aplicadorConvencer) return;
    const total = Number(evento.datos.total);
    const objetivo = objetivoConvencer(evento);
    const id = idApoyo(evento);
    const hechos = convencidos.get(id) ?? new Map();
    convencidos.set(id, hechos);
    const autor = String(evento.personaje ?? "").trim() || "Otro personaje";
    const idActual = () => (objetivo ? objetivo.instancia : String(origen.idPersonaje() ?? "propio"));
    let preguntando = false;
    alPulsar(bloque, () => {
        const quien = idActual();
        const nombreActual = objetivo ? objetivo.nombre : String(valor(origen.personaje) || "tu personaje");
        if (hechos.has(quien) || preguntando) return;
        preguntando = true;
        // Puede preguntar con una ventana (no debería dejarse convencer): se espera la respuesta
        const emocion = String(evento.datos?.emocion ?? "").slice(0, 200);
        Promise.resolve(aplicadorConvencer(total, { autor, titulo: String(evento.datos?.titulo ?? ""), emocion, objetivo: objetivo?.instancia ?? null })).then(resultado => {
            if (resultado !== null) hechos.set(quien, `${nombreActual}: ${resultado ? "convencido" : "no"}`);
        }).finally(() => {
            preguntando = false;
            repintarAvisos();
        });
    });
    alRepintar(bloque, () => {
        const hecho = hechos.has(idActual());
        ponerPulsable(bloque, !hecho);
        bloque.classList.toggle("aplicado-alguno", hecho);
        const texto = objetivo ? `Ver si convence a ${objetivo.nombre}` : "Ver si te convence";
        const resultados = [...hechos.values()].join(", ");
        bloque.title = hecho ? "Ya lo has comprobado"
            : objetivo ? `${texto} (contra su Perspicacia)` : "Si eres un objetivo, pulsa para ver si te convence (contra tu Perspicacia)";
        ponerTextoAplicar(bloque, hecho ? "aceptar" : "convencido", hecho ? resultados : resultados ? `${texto} · ${resultados}` : texto);
    });
}

/* "arte", "pasiva", "objeto" (comida, poción, cristal) y "reliquia": título, subtítulo opcional y líneas de
 * texto (como los avisos de la ficha, pero sin HTML; los saltos de línea se respetan) */
function pintarLista({ titulo = "", subtitulo = "", lineas = [] }) {
    const popup = document.createElement("div");
    popup.className = "popup-dado";
    popup.innerHTML = `
        <div class="popup-header"><strong class="popup-titulo">${escaparHtml(titulo)}</strong></div>
        ${subtitulo ? `<div class="popup-subtitulo">${escaparHtml(subtitulo)}</div>` : ""}
        <ul class="popup-lista">${[].concat(lineas).map(l => `<li>${escaparHtml(l).replace(/\n/g, "<br>")}</li>`).join("")}</ul>`;
    return { popup, titulo: String(titulo), tipoPopup: "info" };
}
/* "recibido": un jugador ha recibido daño (de un pop-up ajeno o del botón Daño).
   "consumido": un jugador ha consumido la comida o poción que le ofrecieron.
   "borracho": una acción ha fallado por la embriaguez y el personaje ha hecho algo absurdo. */
/* "derrota": un NPC del máster ha muerto (suena datos.sonido = "muerte" en toda la sala; quien recibe EXP o
   recompensa lo aplica con registrarAlRecibir).
   "muertePersonaje": un personaje ha muerto al empezar turno a 0 PV o menos (también suena "muerte") */
["arte", "pasiva", "objeto", "reliquia", "recibido", "consumido", "borracho", "derrota", "muertePersonaje"].forEach(tipo => registrarPintor(tipo, pintarLista));

/* Ofrecer comida o pociones ___________________________________________________
 * "oferta": { titulo, subtitulo, lineas, para (instancia del personaje destinatario), objeto }. Todos ven quién
 * ofrece qué a quién; solo el destinatario tiene el botón para consumirlo (gasta su boca). Si el pop-up se cierra
 * sin consumir, aún se puede desde el historial de avisos (hasta recargar la página). Al destinatario le sale como tirada
 * (no se cierra solo mientras haya 2 o menos). */

/* consumir(objeto, { autor }) → promesa: true si se ha consumido */
let consumidorOferta = null;

export function setConsumidorOferta(consumir) {
    consumidorOferta = consumir;
}

const esParaMi = (datos) => esInstanciaPropia(datos?.para);
const esOfertaParaMi = (evento) => evento.tipo === "oferta" && esParaMi(evento.datos);

registrarPintor("oferta", (datos) => {
    const pintado = pintarLista(datos);
    if (esParaMi(datos)) pintado.tipoPopup = "tirada";
    return pintado;
});

function activarOferta(contenedor, evento) {
    const meta = estadosEvento.get(evento);
    if (!meta || meta.propio || !esOfertaParaMi(evento) || !consumidorOferta || !evento.datos?.objeto) return;
    // coger: botín que te ofrece un compañero (va al inventario; si no cabe, se pierde)
    const coger = Boolean(evento.datos.coger);
    const verbo = coger ? "Coger" : evento.datos.objeto.tipo === "comida" ? "Comer" : "Beber";
    const popup = contenedor.matches(".popup-dado") ? contenedor : contenedor.querySelector(".popup-dado");
    popup.querySelector(".btn-consumir-oferta")?.remove(); // copia del historial: sin sus listeners
    popup.insertAdjacentHTML("beforeend", coger
        ? `<button type="button" class="btn-consumir-oferta" title="Va a tu inventario (lo que no cabe se pierde)"></button>`
        : `<button type="button" class="btn-consumir-oferta" title="Gasta la acción de la boca"></button>`);
    const boton = popup.querySelector(".btn-consumir-oferta");
    const { oferta } = meta;
    boton.addEventListener("click", async (e) => {
        e.stopPropagation(); // no cierra el pop-up
        if (oferta.ocupada || oferta.consumida) return;
        oferta.ocupada = true; // puede estar preguntando: no se consume dos veces
        repintarAvisos();
        try {
            oferta.consumida = Boolean(await consumidorOferta(evento.datos.objeto, { autor: meta.autor, para: evento.datos.para, coger }));
        } finally {
            oferta.ocupada = false;
            repintarAvisos();
        }
    });
    alRepintar(boton, () => {
        boton.disabled = oferta.ocupada || oferta.consumida;
        boton.textContent = oferta.consumida ? (coger ? "✓ Cogido" : "✓ Consumida") : coger ? "Coger" : `${verbo} (acción de boca)`;
    });
}

/* Alguien de la sala ha cogido un golpe único (Aligi): ya no se puede coger aquí */
registrarManejador("golpeCogido", (evento) => marcarCogido(String(evento.datos?.id ?? "").slice(0, 80), String(evento.personaje || "otro personaje")));
