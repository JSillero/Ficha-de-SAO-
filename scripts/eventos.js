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
    if (!propio) {
        // Quién lo ha lanzado, encima del título (solo el personaje, no el usuario)
        const autor = String(evento.personaje ?? "").trim() || "Otro personaje";
        popup.insertAdjacentHTML("afterbegin", `<div class="popup-jugador">${escaparHtml(autor)}</div>`);
        popup.classList.add("popup-ajeno");
        hacerGolpesAplicables(popup, evento, autor);
        if (esOfertaParaMi(evento)) hacerOfertaConsumible(popup, evento, autor);
    } else if (golpesPropiosAplicables() || golpesDeEvento(evento).some(g => g?.unico === true)) {
        // Modo máster: el golpe de uno de sus personajes se puede recibir en otro (el que tenga en pantalla). Un golpe
        // único (la energía ofrecida con Aligi) lo puede coger también quien lo da
        const autor = String(evento.personaje ?? "").trim() || "Tu personaje";
        hacerGolpesAplicables(popup, evento, autor, idAutorPropio);
    }
    // Apoyo (apoyo.js): mejoras y penalizaciones que se aplica quien pulsa el bloque, en cualquier tipo de evento.
    // Con apoyo el pop-up no se cierra enseguida (como una tirada), para que dé tiempo a pulsarlo
    const conApoyo = anadirBloqueApoyo(popup, evento);
    if (conApoyo) activarApoyo(popup, evento);
    anadirBloqueConvencer(popup, evento, propio);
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

/* Recibir daño desde el pop-up de otro jugador ______________________________
 * Cada bloque de daño (.popup-danno[data-golpe]) es un golpe: al pulsarlo se aplica a tu personaje por
 * separado (la armadura y las resistencias se restan en cada golpe). El clic no cierra el pop-up y cada
 * golpe solo se puede recibir una vez. Quién aplica el daño lo decide la interfaz (setAplicadorDanno). */

/* aplicar(golpe, { autor, titulo, tirada }) → promesa: true si se ha aplicado (false: p. ej. en zona segura) */
let aplicadorDanno = null;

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
const bloquesUnicos = new Map(); // idUnico → bloques pintados de ese golpe
const idUnicoDe = (golpe) => (golpe?.unico === true && typeof golpe.idUnico === "string" && golpe.idUnico ? golpe.idUnico.slice(0, 80) : null);

function ponerCogido(bloque, nombre) {
    if (bloque.classList.contains("aplicado")) return; // es el de quien lo ha cogido
    bloque.classList.remove("aplicable");
    bloque.classList.add("cogido");
    bloque.removeAttribute("role");
    bloque.tabIndex = -1;
    bloque.title = `Ya lo ha cogido ${nombre}`;
    const aviso = bloque.querySelector(".popup-aplicar") ?? bloque.appendChild(Object.assign(document.createElement("div"), { className: "popup-aplicar" }));
    aviso.textContent = `Ya lo ha cogido ${nombre}`;
}

function marcarCogido(id, nombre) {
    if (!id || golpesCogidos.has(id)) return;
    golpesCogidos.set(id, nombre);
    (bloquesUnicos.get(id) ?? []).forEach(bloque => ponerCogido(bloque, nombre));
}

function hacerGolpesAplicables(popup, evento, autor, idAutorPropio = null) {
    if (!aplicadorDanno) return;
    const golpes = golpesDeEvento(evento);
    popup.querySelectorAll?.(".popup-danno[data-golpe]").forEach(bloque => {
        const golpe = golpes[Number(bloque.dataset.golpe)];
        if (!golpe) return;
        // Con objetivo (transfusión): solo lo recibe ese personaje, y se le aplica a él aunque no esté en pantalla
        const objetivo = typeof golpe.objetivo === "string" && golpe.objetivo ? golpe.objetivo : null;
        if (objetivo && !esObjetivoPropio(objetivo)) return;
        const idUnico = idUnicoDe(golpe);
        if (idUnico) {
            bloquesUnicos.set(idUnico, [...(bloquesUnicos.get(idUnico) ?? []), bloque]);
            if (golpesCogidos.has(idUnico)) return ponerCogido(bloque, golpesCogidos.get(idUnico));
        }
        // Modo máster: el mismo golpe se puede recibir en varios de sus personajes (radio de un hechizo, un espadón
        // que da a más de uno), uno cada vez cambiando el de la ficha. No los que tienen objetivo ni los únicos
        const varios = Boolean(golpesPropiosAplicables()) && !objetivo && !idUnico;
        const recibidoPor = new Map(); // idPersonaje → nombre (solo con varios)
        bloque.classList.add("aplicable");
        bloque.tabIndex = 0;
        bloque.setAttribute("role", "button");
        bloque.title = objetivo ? `Recibirlo en ${String(golpe.nombreObjetivo || "tu personaje")}`
            : (idAutorPropio || varios) ? "Recibir este golpe en el personaje que tienes en pantalla" : "Recibir este golpe en tu personaje";
        bloque.insertAdjacentHTML("beforeend", `<div class="popup-aplicar">Clic para recibir este golpe</div>`);
        const aviso = bloque.querySelector(".popup-aplicar");
        const textoRecibidos = () => `✓ Recibido por ${[...recibidoPor.values()].join(", ")}`;
        let aplicando = false; // puede estar preguntando: no se recibe dos veces
        const aplicar = async (e) => {
            e.stopPropagation(); // no cierra el pop-up
            if (aplicando || bloque.classList.contains("aplicado") || bloque.classList.contains("cogido")) return;
            const idActual = varios ? String(origen.idPersonaje() ?? "") : "";
            const nombreActual = String(valor(origen.personaje) || "tu personaje");
            if (varios && recibidoPor.has(idActual)) {
                aviso.textContent = `${nombreActual} ya lo ha recibido · cambia de personaje`;
                clearTimeout(bloque._avisoRecibido);
                bloque._avisoRecibido = setTimeout(() => { aviso.textContent = textoRecibidos(); }, 2500);
                return;
            }
            // tirada: total de la tirada de ataque (para compararlo con la Defensa); null si no hubo tirada (artes)
            const tirada = evento.tipo === "tirada" && Number.isFinite(Number(evento.datos?.total)) ? Number(evento.datos.total) : null;
            // origen: quién ha dado el golpe (para saber quién mata a un NPC del máster)
            // idPersonaje: en un pop-up propio del máster, su personaje que lo emitió
            const quien = { jugador: evento.jugador ?? null, instancia: evento.instancia ?? null, nombre: autor, idPersonaje: idAutorPropio };
            aplicando = true;
            try {
                if (!(await aplicadorDanno(golpe, { autor, titulo: evento.datos?.titulo ?? "", tirada, origen: quien, objetivo }))) return;
            } finally {
                aplicando = false;
            }
            if (varios) {
                // Sigue pulsable para otro personaje
                recibidoPor.set(idActual, nombreActual);
                clearTimeout(bloque._avisoRecibido);
                bloque.classList.add("recibido-varios");
                bloque.title = "Cambia de personaje para recibirlo también en otro";
                aviso.textContent = textoRecibidos();
                return;
            }
            bloque.classList.replace("aplicable", "aplicado");
            bloque.removeAttribute("role");
            bloque.title = "Ya has recibido este golpe";
            aviso.textContent = "✓ Recibido";
            // Golpe único: nadie más lo puede coger (aquí y en el resto de la sala)
            if (idUnico) {
                marcarCogido(idUnico, nombreActual);
                if (publicador) emitirPrivado("golpeCogido", { para: PARA_TODOS, id: idUnico }).catch(() => {});
            }
        };
        bloque.addEventListener("click", aplicar);
        bloque.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aplicar(e); }
        });
    });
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
    const bloque = contenedor?.querySelector?.(".popup-apoyo");
    if (!bloque || !aplicadorApoyo || !evento?.datos?.apoyo) return;
    const id = idApoyo(evento);
    const aplicados = apoyosAplicados.get(id) ?? new Map();
    apoyosAplicados.set(id, aplicados);
    bloque.querySelector(".popup-aplicar")?.remove();
    bloque.classList.add("aplicable");
    bloque.tabIndex = 0;
    bloque.setAttribute("role", "button");
    bloque.insertAdjacentHTML("beforeend", `<div class="popup-aplicar"></div>`);
    const aviso = bloque.querySelector(".popup-aplicar");
    const pintarAviso = () => {
        aviso.textContent = aplicados.size
            ? `✓ Aplicado a ${[...aplicados.values()].join(", ")} · clic para aplicarlo a otro`
            : "Clic para aplicártelo";
        bloque.title = "Aplicar este apoyo al personaje que tienes en pantalla";
    };
    pintarAviso();
    const autor = String(evento.personaje ?? "").trim() || "Otro personaje";
    const aplicar = (e) => {
        e.stopPropagation(); // no cierra el pop-up
        const idActual = String(origen.idPersonaje() ?? "propio");
        const nombreActual = String(valor(origen.personaje) || "tu personaje");
        if (aplicados.has(idActual)) {
            aviso.textContent = `${nombreActual} ya lo tiene aplicado`;
            clearTimeout(bloque._aviso);
            bloque._aviso = setTimeout(pintarAviso, 2500);
            return;
        }
        if (!aplicadorApoyo(evento.datos.apoyo, { autor, titulo: String(evento.datos?.titulo ?? "") })) return;
        aplicados.set(idActual, nombreActual);
        bloque.classList.add("aplicado-alguno");
        pintarAviso();
    };
    bloque.addEventListener("click", aplicar);
    bloque.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aplicar(e); }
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

function anadirBloqueConvencer(popup, evento, propio) {
    if (evento?.tipo !== "tirada" || evento.datos?.convencer !== true || !aplicadorConvencer) return;
    if (propio && !golpesPropiosAplicables()) return;
    const total = Number(evento.datos.total);
    if (!Number.isFinite(total)) return;
    // Con objetivo (Carisma dirigido a alguien) solo lo pulsa ese personaje: en modo máster se aplica a él aunque no
    // sea el que está en la ficha, y si no es de esta pestaña no sale el bloque
    const objetivo = evento.datos.objetivoConvencer?.instancia ? {
        instancia: String(evento.datos.objetivoConvencer.instancia),
        nombre: String(evento.datos.objetivoConvencer.nombre ?? "").trim() || "el objetivo" } : null;
    if (objetivo && !esObjetivoPropio(objetivo.instancia)) return;
    const textoClic = objetivo ? `Clic: ${objetivo.nombre}` : "Clic si eres un objetivo";
    popup.insertAdjacentHTML("beforeend", `<div class="popup-apoyo popup-convencer aplicable" tabindex="0" role="button"
        title="${objetivo ? `Pulsa para ver si convence a ${escaparHtml(objetivo.nombre)} (contra su Perspicacia)` : "Si eres un objetivo, pulsa para ver si te convence (contra tu Perspicacia)"}">
        <div class="popup-apoyo-titulo">Convencer</div><div class="popup-aplicar">${escaparHtml(textoClic)}</div></div>`);
    const bloque = popup.querySelector(".popup-convencer");
    const aviso = bloque.querySelector(".popup-aplicar");
    const id = idApoyo(evento);
    const hechos = convencidos.get(id) ?? new Map();
    convencidos.set(id, hechos);
    const pintarAviso = () => {
        aviso.textContent = !hechos.size ? textoClic : objetivo ? [...hechos.values()].join(", ")
            : `${[...hechos.values()].join(", ")} · clic si eres otro objetivo`;
    };
    pintarAviso();
    const autor = String(evento.personaje ?? "").trim() || "Otro personaje";
    const aplicar = (e) => {
        e.stopPropagation();
        const idActual = objetivo ? objetivo.instancia : String(origen.idPersonaje() ?? "propio");
        const nombreActual = objetivo ? objetivo.nombre : String(valor(origen.personaje) || "tu personaje");
        if (hechos.size && objetivo) return;
        if (hechos.has(idActual) || bloque.dataset.preguntando) return;
        bloque.dataset.preguntando = "1";
        // Puede preguntar con una ventana (no debería dejarse convencer): se espera la respuesta
        const emocion = String(evento.datos?.emocion ?? "").slice(0, 200);
        Promise.resolve(aplicadorConvencer(total, { autor, titulo: String(evento.datos?.titulo ?? ""), emocion, objetivo: objetivo?.instancia ?? null })).then(resultado => {
            delete bloque.dataset.preguntando;
            if (resultado === null) return;
            hechos.set(idActual, `${nombreActual}: ${resultado ? "convencido" : "no"}`);
            bloque.classList.add("aplicado-alguno");
            pintarAviso();
        });
    };
    bloque.addEventListener("click", aplicar);
    bloque.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aplicar(e); } });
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
 * sin consumir, se pierde, así que al destinatario le sale como tirada (no se cierra solo mientras haya 2 o menos). */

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

function hacerOfertaConsumible(popup, evento, autor) {
    if (!consumidorOferta || !evento.datos?.objeto) return;
    // coger: botín que te ofrece un compañero (va al inventario; si no cabe, se pierde)
    const coger = Boolean(evento.datos.coger);
    const verbo = coger ? "Coger" : evento.datos.objeto.tipo === "comida" ? "Comer" : "Beber";
    popup.insertAdjacentHTML("beforeend", coger
        ? `<button type="button" class="btn-consumir-oferta" title="Va a tu inventario (lo que no cabe se pierde)">Coger</button>`
        : `<button type="button" class="btn-consumir-oferta" title="Gasta la acción de la boca">${verbo} (acción de boca)</button>`);
    const boton = popup.querySelector(".btn-consumir-oferta");
    boton.addEventListener("click", async (e) => {
        e.stopPropagation(); // no cierra el pop-up
        if (boton.disabled) return;
        boton.disabled = true; // puede estar preguntando: no se consume dos veces
        let consumida = false;
        try {
            consumida = await consumidorOferta(evento.datos.objeto, { autor, para: evento.datos.para, coger });
        } finally {
            boton.disabled = consumida;
        }
        if (!consumida) return;
        boton.textContent = coger ? "✓ Cogido" : "✓ Consumida";
    });
}

/* Alguien de la sala ha cogido un golpe único (Aligi): ya no se puede coger aquí */
registrarManejador("golpeCogido", (evento) => marcarCogido(String(evento.datos?.id ?? "").slice(0, 80), String(evento.personaje || "otro personaje")));
