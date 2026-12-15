import Equipamiento, { ARMAS, TIPOS_DOS_MANOS, TIPOS_ESCUDO, TIPOS_ARMADURA, TIPO_ACCESORIO, TIPO_RELIQUIA, ELEMENTOS, DEBILIDADES, MIN_DEBILIDAD, cargarValoresElementales, cargarDebilidades,
    esArmaFuego, TIPOS_ARMA_FUEGO, TIPOS_ARMA_CAC, MAX_DISPAROS, MAX_CARGADOR, tipoArmaduraDe,
    esInstrumento, TIPOS_INSTRUMENTO, MAX_OBJETIVOS_INSTRUMENTO, bloqueosEscudo, bloqueosRestantes, BLOQUEOS_GRAN_ESCUDO, MAX_BLOQUEOS_ESCUDO } from "./equipamiento.js";
import { prepararInstrumento, contextoInstrumento, objetivosInstrumento } from "./instrumentos.js";
import {
    prepararDisparo, calcularDannoDisparo, sacarBala, disparosPosibles, motivoNoDisparar, partesDeArmaFuego, nombreArmaFuego,
    tieneBalasInfinitas, motivoNoRecargar, recargarArma, vaciarCargador, municionDisponible, huecosCargador, textoCargador
} from "./armasFuego.js";
import { esReliquia, usarHabilidadReliquia, motivoNoUsarHabilidad, cargarHabilidadReliquia, equipoDeRanura, partesParaUsar } from "./reliquias.js";
import { partesDeEfecto, motivoNoUsarEfecto, usarEfectoEquipo, pasivasDeEquipo, cargarEfectos } from "./efectosEquipo.js";
import Modificador, { TURNOS_PERMANENTE, numeroModificador, esModificadorDecimal } from "./modificador.js";
import PJ, { HABILIDADES_UNDERWORLD } from "./PJ.js";
import { VALORES_COMBATE, PROFESIONES, crearResumenFicha, estadisticasProtagonista, estadisticasSinUnderworld, estadisticasConUnderworld } from "./resumenFicha.js";
import {
    VALORES_NPC, MAX_TIRADAS_NPC, MAX_PARTES_NPC, cargarTiradaNpc, parteNpc, tieneParte, partesExtra, parteQueOcupa,
    partesDeEquipoNpc, motivoNoQuitarParte, quitarParte, anadirParte, anadirBrazo, esCuerpoPorDefecto, PARTE_DE_MANO, esPesadilla,
    aciertoMaximo, defensaParalisisNpc, DEFENSA_MINIMA_NPC, pisoDeNpc
} from "./npc.js";
import { pasarFaseSiToca, numeroFases, esJefe, barrasJefe, faseActual } from "./jefes.js";
import { tirarFalloEmbriaguez } from "./embriaguez.js";
import {
    ALERTA_MAGIA, ELEMENTOS_SACRO, ELEMENTOS_CRISTAL, golpeConEnergia, golpesOfrecerEnergia, quitarEnergia, energiaEnMano,
    describirEnergia, guardarEnMano, dannoEnergia, PLAYS_ENERGIA, DEDOS_MANO
} from "./sacro.js";
import { inicializarSacro, abrirSacro, actualizarSacro, aplicarResultadoHechizo, aplicarAmbienteSacro, abrirTransfusion, recibirTransfusion } from "./interfazSacro.js";
import { idsEnSesion, todos as todosMaster, datosPersonaje as datosPersonajeMaster, enSesion as enSesionMaster } from "./personajesMaster.js";
import {
    esCristalMascota, pjDeCristal, guardarPjEnCristal, mascotaInvocada, resumenCristal, idMascotaDeCristal, motivoNoInvocar,
    motivoNoGuardar as motivoNoGuardarMascota, invocar as invocarMascota, guardar as guardarMascota, agrietar, descansarMascotas,
    moverMascotas, indiceCristalDe, resumenDePj
} from "./mascotas.js";
import { puedeUsarMagia, minimoTransfusion } from "./sacro.js";
import { inicializarSacroMaster, abrirHechizosMaster, hechizosPendientes, encolarHechizoLocal, cancelarHechizoLocal, pedirAmbienteLocal } from "./interfazSacroMaster.js";
import { cinturonesPuestos, huecosCinturon, motivoNoCinturon, meterEnCinturon, sacarDeCinturon, descartarDeCinturon, anadirACinturon, objetoCinturon, destinoSacar } from "./cinturon.js";
import { sanearHtmlDiario, paginaLlena, anadirPagina, borrarPagina, motivoNoAnadirPagina, MAX_CARACTERES_PAGINA, ETIQUETA_TITULO_DIARIO } from "./diario.js";
import { ejecutarTirada, combinarModos, esCritico, mostrarPopupDanno } from "./dados.js";
import { caracteristicaArma, prepararAtaqueSinArma, calcularDannoSinArma, multPatada, prepararAtaque, prepararAtaqueNpc, aciertoNpc, calcularDannoAtaque, prepararLanzamiento, calcularDannoLanzamiento, calcularDannoLanzamientoArma, describirEfecto } from "./ataque.js";
import {
    TIPOS_OBJETO, TIPOS_MATERIAL, detalleMaterial, MAX_PILA_INVENTARIO, ELEMENTOS_ARROJADIZA, cargarObjeto, anadirAInventario, anadirABaul,
    transferirABaul, transferirAInventario, descartar, comer, beberPocion, aplicarPocionAArma, manosConArma, aplicarPocionAArrojadiza, arrojadizasImbuibles,
    usarCristal, lanzarArrojadiza, manoParaUsar, categoriaEquipo, objetoEn, TIPOS_CINTURON, esCristalElemental, cristalConElemento, manosParaEquipar, motivoNoEquipar, equipar,
    equiparIntercambia, destinosIntercambio, planIntercambio, equiparIntercambiando, equipoEnRanura, nombreEquipo as nombreDeEquipo, hayHuecoLibre,
    motivoNoGuardar, motivoNoBeber, guardarEquipado, ranuraTieneEquipo, getCantidadAccesoriosPorArmadura, ranurasAccesorio, cabenEnInventario,
    anadirCor, gastarCor, anadirEgo, gastarEgo, accesorioVacio, aplicarEfectoEnObjetivo, aplicarEfectosPrevios, escudoLevantado, motivoEscudoInhabilitado, ofrecerObjeto, consumirOfrecido,
    capacidadInventario, ajustarInventario, cargarObjetosClave, motivoNoLanzar, lanzarArma, recogerArma, motivoNoRecoger, destinoRecoger,
    moverEnLista, MAX_HUECOS_CINTURON
} from "./objetos.js";
import { hacerOrdenable } from "./ordenar.js";
import {
    puedeGastarVarias, gastarVarias, gastarTodas, partesDeMano, estaIncapacitado,
    iniciarTurno, gastarAccion, devolverAccion, puedeGastar, accionesRestantes,
    correr, puedeCorrer, puedeMoverse, velocidadMovimiento, velocidadCorrer,
    modoSigiloPorArmadura, puedeEntrarEnSigilo, entrarEnSigilo, salirDeSigilo, parteDisponible, sinEquipo, manoVacia
} from "./turno.js";
import { ESTADOS_INFO, TIPOS_DANNO, aplicarDanno, activarEstado, quitarEstado, estaActivo, estiloColor, CURAR_NEGATIVOS, noSeCura,
    potenciaHemorragia, porcentajeHemorragia, dannoExplosionHemorragia, MAX_POTENCIA_HEMORRAGIA, tomarExplosionesHemorragia, curarAMano } from "./estados.js";
import { cargarEstadoAlAcertar, cargarEstadosAlAcertar, describirEstadosAlAcertar, MAX_ESTADOS_AL_ACERTAR } from "./estadosAlAcertar.js";
import { iconoSao, tieneIconoSao } from "./iconos.js";
import { mostrarPopup, getHistorialPopups, vaciarHistorialPopups, setSinEspera } from "./popups.js";
import { puedeBloquear, bloquearConEscudo, levantarEscudo, golpeDeArteBloqueable, artesParaBloquear, bloquearArte, pasivasAlBloquear, golpeDevuelto } from "./escudo.js";
import { cargarApoyo, aplicarApoyo, entradasApoyo, describirApoyo, MAX_TURNOS_APOYO, MAX_ESTADOS_APOYO, MAX_MODIFICADORES_APOYO } from "./apoyo.js";
import { setAplicadorApoyo, setAplicadorConvencer, setEvaluadorGolpe, activarEnHistorial, repintarAvisos } from "./eventos.js";
import { emitirEvento, emitirEventoYEsperar, emitirPrivado, registrarManejador, PARA_TODOS, configurarOrigen, setAplicadorDanno, setConsumidorOferta, setBloqueoEmision, setGolpesPropiosAplicables, setObjetivoPropio, registrarAlRecibir, esDeEstaPestana, instanciaEmisora } from "./eventos.js";
import { escaparHtml } from "./html.js";
import { getInstancia } from "./instancia.js";
import { inicializarVentanas, abrirCapa, cerrarCapa } from "./ventanas.js";
import {
    inicializarOnline, getEstadoOnline, getPersonajesSala, getTodosPersonajesSala, getSalaMaster, pedirFichasJugadores, enviarCambiosMaster, avisarNombrePersonaje, setIdPersonajeNube, motivoNombreNoDisponible,
    abrirAmigos, abrirAnadirAmigo, abrirGrupo, crearGrupo, salirGrupo, getGrupoSala, avisarEstadoGrupo, avisarEstadoMascota, avisarTurno, tomarTurnosPorAnunciar, apuntarTurnosDeEvento, verTurnoSala, abrirCuenta, abrirSala, abrirPersonajesNube,
    guardarEnNube, compartirArte, editarArteSala, quitarArteDeSala, quitarArtesDeSalaSinAviso, publicarEstadoDe, estaOcultoEnSala, salirPorMuerte, ponerFranja, colorFranja, rellenarBarrasFases,
    esDelMasterDeSala, soyMasterDeSala, guardarArtesSalaLote,
    pisoSala, cambiarPisoSala, alCambiarPisoSala, configSala, desplazarNombreHud
} from "./interfazOnline.js";
import {
    ZONAS, MOTIVOS_ZONA, cambiarZona, esZonaSegura, baulAccesible, puedeRepartirHabilidades, puedeRecibirDanno,
    descansoCorto, descansoLargo
} from "./zonas.js";
import { inicializarMaster, restaurarMaster, guardarActivo as guardarActivoMaster, actualizarHudMaster,
    anadirFichaCargada, abrirPerfilMaster, pendientesDeNube as pendientesMasterDeNube, marcarSubido as marcarSubidoMaster,
    proveedorSala as proveedorSalaMaster, alCambiarSala as alCambiarSalaMaster, estaEnTurno as estaEnTurnoMaster,
    alIniciarTurno as alIniciarTurnoMaster, getUltimoTurno as getUltimoTurnoMaster, htmlUnderworldLectura,
    leerPersonaje as leerPersonajeMaster, conPersonaje as conPersonajeMaster, tamanoPaginaCompendio,
    retirarNpcMuerto, retirarPersonajeMuerto, trasImportarNpc, trasImportarPersonajes, abrirPerfilImportando, candidatosExportarGrupo,
    personajesDificultad, subirCompendio } from "./interfazMaster.js";
import { inicializarDificultad, abrirConfigDificultad } from "./interfazDificultad.js";
import { inicializarConfiguracion, abrirConfiguracion } from "./interfazConfiguracion.js";
import { habilidadesTirada, CARACTERISTICA_HABILIDAD } from "./dificultad.js";
import * as compendio from "./compendio.js";
import * as compendioObjetos from "./compendioObjetos.js";
import { getCampanaActual, ocultaFijaEn, visibleEn } from "./campanas.js";
import { inicializarCampanas, migrarArtesSala } from "./interfazCampanas.js";
import { inicializarBiblioteca, abrirBiblioteca } from "./interfazBiblioteca.js";
import { pisoDeNivel, expSegunPiso, esPisoInferior, EXP_PISO_INFERIOR, pisoPorRequisitos } from "./pisos.js";
import { inicializarCompendioObjetos, anadirAlCompendio, trasImportarObjetos, subirObjetosComunes, refrescarObjetosSala } from "./interfazCompendioObjetos.js";
import { inicializarPaqueteMaster, abrirExportarMaster, abrirExportarGrupo, elegirFicheroMaster, importarConVistaPrevia } from "./interfazPaqueteMaster.js";
import { inicializarTrueque, comprobarTruequeColgado } from "./interfazTrueque.js";
import { inicializarRecompensas, abrirRecompensasMaster, MAX_OBJETOS_RECOMPENSA, MAX_PA_PV } from "./interfazRecompensas.js";
import { inicializarInventarioRapido, abrirInventarioRapido } from "./interfazInventarioRapido.js";
import { aplicarApartados, pjDeJson } from "./inventarioRapido.js";
import { devolverOferta } from "./trueque.js";
import { devolverMateriales } from "./creacion.js";
import { inicializarCreacion, abrirCreacion, abrirCreacionesMaster, creacionesPendientes, abrirHistorialCreaciones,
    exportarHistorialCreaciones, trasImportarRecetas } from "./interfazCreacion.js";
import { pintarIconos, crearFichas, crearRejilla, ponerResumen, prepararFormularioSao } from "./formularioSao.js";
import { reproducir, iniciarBucle, pararBucle, precargarSonidos, estaSilenciado, setSilenciado } from "./sonidos.js";
import { ejecutarDebug, crearPersonajePrueba, validarFicha, comprobarEfectosNuevos, comprobarHemorragia, comprobarResistenciaPct, comprobarVentajaModificadores, comprobarDadoArte, comprobarApoyo, comprobarDificultad, comprobarInventarioRapido, comprobarCampanas } from "./debug.js";
import {
    descargarCatalogo, copiarDelCatalogo, estadoRequisitos, motivoRequisitos, ranurasUsadas, PARTES_USO_ARTE,
    equiparArte, desequiparArte, motivoNoEquiparArte, motivoNoDesequiparArte, usarArte, motivoNoUsarArte, partesDeArte,
    cargarArte, cargarRequisito, cumpleRequisitos, ajustarMemoriaArtes, GRUPOS_ARTE, TIPOS_REQUISITO,
    CATEGORIA_SIN_CATALOGAR, categoriaPorDefecto, normalizarCategoria, etiquetaCategoria,
    desbloqueosDisponibles, desbloqueosNaturales, anadirDesbloqueos, quitarDesbloqueos, motivoNoConseguirArte, conseguirArte,
    esArteDeEscudo, costePAPara, pisoDeArte, motivoInactiva, crearOnirica, motivoNoCrearOnirica, arteActiva, puedeTenerOniricas,
    cargarCaraDado, caraDadoVacia, MIN_CARAS_DADO_ARTE, MAX_CARAS_DADO_ARTE, MAX_RETIRADAS_DADO_ARTE, MAX_MULT_BONO_CAC,
    ETIQUETAS_CARACTERISTICA, ETIQUETAS_HABILIDAD, ETIQUETAS_ARMADURA as ETIQUETAS_TIPO_ARMADURA,
    ETIQUETAS_PROFESION as ETIQUETAS_PROFESION_ARTE,
    MODIFICADORES_COMPARTIR, esModificadorCompartir, destinoCompartir, setArtesPrestadas, artesPrestadas, duenoPrestadas, artesParaPrestar
} from "./artes.js";

let personaje = new PJ(); //objeto que almaacena y define el comportamiento y limites de toda la informacion relevante
/* Mascota en la ficha (bloque "Mascotas en la ficha"): el dueño queda aquí mientras se ve la mascota, o null */
let propietarioPj = null;
// Los pop-ups compartidos llevan el nombre del personaje (eventos.js)
configurarOrigen({ personaje: () => personaje.nombre, idPersonaje: () => personaje.idPersonaje });

/* Modo master (?master en la URL): las tarjetas de equipo se editan libremente, como antes.
   Sin él, el equipo solo se cambia desde el inventario. */
const MODO_MASTER = new URLSearchParams(window.location.search).has("master");
document.body.classList.toggle("modo-master", MODO_MASTER);
/* Informacion */
let inputNombre = document.getElementById("nombre");
const selectProfesion = document.getElementById("tipoProfesion");
let inputNivel = document.getElementById("nivel");
let inputExperiencia = document.getElementById("experiencia");
let inputVida = document.getElementById("vida");
let vidaMaxSpan = document.getElementById("vidaMax");
let arteInp = document.getElementById("arte");
let arteSpan = document.getElementById("arteMax");

/* Elementos Atributos */
let spanFortaleza = document.getElementById("fortaleza");
let spanReflejos = document.getElementById("reflejos");
let spanVoluntad = document.getElementById("voluntad");
let spanMente = document.getElementById("inteligencia");

/* Elementos habilidades */
let atletismoInp = document.getElementById("atletismo")
let combateInp = document.getElementById("combate")
let percepcionInp = document.getElementById("percepcion")
let sigiloInp = document.getElementById("subterfugio")
let carismaInp = document.getElementById("comunicacion")
let culturaInp = document.getElementById("cultura")
let profesionInp = document.getElementById("profesion")
let sacroInp = document.getElementById("sacro")

/* Campos numéricos: todos son enteros (solo el Aguante y la Iniciativa, que no se editan, tienen decimales).
   En fase de captura, así cada campo ya recibe el valor limpio en sus propios listeners.
   Un campo que sí admita decimales puede marcarse con data-decimal. */
const esCampoEntero = (el) => el instanceof HTMLInputElement && el.type === "number" && !el.hasAttribute("data-decimal");

document.addEventListener("keydown", (e) => {
    if (esCampoEntero(e.target) && [".", ",", "e", "E"].includes(e.key)) e.preventDefault();
}, true);

for (const tipo of ["input", "change"]) {
    document.addEventListener(tipo, (e) => {
        const campo = e.target;
        if (!esCampoEntero(campo) || campo.value === "") return;
        const numero = Number(campo.value);
        if (Number.isFinite(numero) && !Number.isInteger(numero)) campo.value = Math.trunc(numero);
    }, true);
}

/* Caracteristicas */

let inputs =document.querySelectorAll('#habilidadesDiv input, #atributosDiv input');

/* Evento generico que introduce nuevos valores en el atributo del objeto personaje dependiendo del id del input que lo contiene */
for (const element of inputs) {
    const validarYActualizar = () => {
        let val = Number(element.value);

        // Si es un input de habilidad, aplicar restricciones de límite máximo y puntos disponibles
        if (element.closest('#habilidadesDiv')) {
            if (!puedeRepartirHabilidades(personaje) || !personaje.puedeUsarHabilidad(element.id)) {
                element.value = personaje[element.id];
                return;
            }
            // Se escribe la suma (Underworld + invertido): el mínimo es la habilidad del Underworld y se guarda lo invertido
            const extra = personaje.getExtraUnderworld(element.id);
            const valorAnterior = personaje.getBaseHabilidad(element.id);
            const maxPermitido = Math.max(valorAnterior, personaje.getMaxHabilidad());
            const disponibles = personaje.getPuntosHabilidadDisponibles();
            const maximoPosible = Math.min(maxPermitido, valorAnterior + disponibles);
            const minimo = Math.min(extra, valorAnterior);

            if (val > maximoPosible) {
                val = maximoPosible;
            } else if (val < minimo || isNaN(val)) {
                val = minimo;
            }
            element.value = val;
            val = Math.max(0, val - extra);
        }

        // Si es un input de atributo/característica, aplicar restricciones de límite máximo (9) y límite total de puntos (22)
        if (element.closest('#atributosDiv')) {
            // Si se introdujo más de un dígito (por ejemplo, al escribir detrás del número existente), conservar el último dígito
            if (element.value.length > 1) {
                element.value = element.value.slice(-1);
            }
            val = Number(element.value);

            const maxPermitido = personaje.getMaxCaracteristicas();
            const valorAnterior = Number(personaje[element.id]) || 0;
            const gastadosOtros = personaje.getPuntosCaracteristicasGastados() - valorAnterior;
            const limiteTotal = personaje.getPuntosCaracteristicasLimite();
            const maximoPosible = Math.min(maxPermitido, limiteTotal - gastadosOtros);

            if (val > maximoPosible) {
                val = maximoPosible;
            } else if (val < 1 || isNaN(val)) {
                val = 1;
            }
            element.value = val;
        }

        personaje[element.id] = val;
        personaje.calcularCaracteristicas();
        actualizarTodo();
    };

    if (element.closest('#atributosDiv')) {
        element.addEventListener('keydown', (e) => {
            if (e.key >= '0' && e.key <= '9' && !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                element.value = e.key;
                validarYActualizar();
            }
        });
    }

    element.addEventListener('focusout', validarYActualizar);
    element.addEventListener('change', validarYActualizar);
    element.addEventListener('input', validarYActualizar);
}

/* Introduccion de datos en textareas y manejo general (solo los que son un campo de texto de PJ) */
const textareas = Array.from(document.getElementsByTagName("textarea")).filter(t => typeof personaje[t.id] === "string");
for (const textarea of textareas) {
    textarea.addEventListener('focusout', function (event) {
        personaje[textarea.id] = event.target.value
        console.log(personaje[textarea.id])
    }
    )
}

/* Eventos para la barra de vida SAO y datos principales */
// El nombre solo se cambia en el perfil (Social → Perfil; en máster, su perfil): pulsarlo lo abre
inputNombre.readOnly = true;
inputNombre.title = "Cambia el nombre en tu perfil";
inputNombre.addEventListener('click', () => {
    reproducir("click");
    abrirPerfilSegunModo();
});

/* Perfil: el tuyo; en modo máster, su perfil editable; en modo lectura, la ficha resumida del jugador */
function abrirPerfilSegunModo() {
    // El máster mirando a un jugador ve además sus habilidades del Underworld (htmlUnderworldLectura)
    if (lectura || viendoMascota()) mostrarFichaResumen(`Ficha de ${personaje.nombre || "Sin nombre"}`, resumenPropio(),
        { underworldMaster: Boolean(lectura) && MODO_MASTER });
    else if (MODO_MASTER) abrirPerfilMaster();
    else abrirPerfil();
}

selectProfesion.addEventListener('change', (e) => {
    personaje.tipoProfesion = e.target.value;
    actualizarTodo();
});

inputNivel.addEventListener('change', (e) => {
    personaje.nivel = Math.trunc(Number(e.target.value) || 0);
    personaje.calcularCaracteristicas();
    actualizarTodo();
});

/* Aviso al intentar subir la vida de una pesadilla fuera del perfil del máster */
function avisarPesadillaNoSeCura() {
    mostrarPopupInfo("No se puede", ["Una pesadilla no se cura: su vida solo sube editándola en el perfil."]);
}

inputVida.addEventListener('change', (e) => {
    const nueva = Math.trunc(Number(e.target.value) || 0);
    // Una pesadilla no se cura: su vida solo sube desde el perfil del máster
    if (esPesadilla(personaje) && nueva > personaje.vida) avisarPesadillaNoSeCura();
    personaje.vida = esPesadilla(personaje) ? Math.min(personaje.vida, nueva) : nueva;
    actualizarTodo();
});

inputExperiencia.addEventListener('change', (e) => {
    personaje.setExp(Number(e.target.value));
    actualizarTodo();
});

arteInp.addEventListener('change', (e) => {
    let val = Number(e.target.value);
    if (val < 0) val = 0;
    if (val > personaje.puntosArteMax) val = personaje.puntosArteMax;
    personaje.puntosArte = val;
    actualizarTodo();
});

document.getElementById('btn-arte-menos').addEventListener('click', () => {
    personaje.puntosArte = Math.max(0, personaje.puntosArte - 1);
    actualizarTodo();
});

document.getElementById('btn-arte-mas').addEventListener('click', () => {
    personaje.puntosArte = Math.min(personaje.puntosArteMax, personaje.puntosArte + 1);
    actualizarTodo();
});

// Asignar listeners a los botones de subir (+)
document.querySelectorAll('.btn-hab-mas').forEach(boton => {
    boton.addEventListener('click', () => {
        const hab = boton.dataset.hab;
        if (!puedeRepartirHabilidades(personaje)) return;
        if (personaje.subirHabilidad(hab)) {
            reproducir("click");
            actualizarTodo();
        }
    });
});
// Asignar listeners a los botones de restar (-)
document.querySelectorAll('.btn-hab-menos').forEach(boton => {
    boton.addEventListener('click', () => {
        const hab = boton.dataset.hab;
        if (!puedeRepartirHabilidades(personaje)) return;
        if (personaje.bajarHabilidad(hab)) {
            reproducir("click");
            actualizarTodo();
        }
    });
});

const track = document.getElementById('sao-hp-track');
const barrasJefeHud = document.getElementById('hpBarrasJefe');
let isDraggingHealth = false;
let barraArrastrada = track; // la de vida o, con un jefe, la de su fase actual

function updateHealthFromMouse(e) {
    const rect = barraArrastrada.getBoundingClientRect();
    let x = e.clientX - rect.left;
    let percentage = x / rect.width;
    
    if (percentage < 0) percentage = 0;
    if (percentage > 1) percentage = 1;

    const nueva = Math.round(percentage * personaje.vidaMax);
    // Una pesadilla no se cura: la barra solo baja su vida (sube desde el perfil del máster)
    personaje.vida = esPesadilla(personaje) ? Math.min(personaje.vida, nueva) : nueva;
    actualizarTodo();
}

// Solo el máster puede cambiar la vida tocando la barra
track.addEventListener('mousedown', (e) => {
    if (!MODO_MASTER) return;
    isDraggingHealth = true;
    barraArrastrada = track;
    updateHealthFromMouse(e);
});
// Jefe: solo se arrastra la barra de la fase actual (las pasadas no vuelven)
barrasJefeHud.addEventListener('mousedown', (e) => {
    if (!MODO_MASTER) return;
    const barra = e.target.closest('.barra-fase.actual');
    if (!barra) return;
    isDraggingHealth = true;
    barraArrastrada = barra;
    updateHealthFromMouse(e);
});

document.addEventListener('mousemove', (e) => {
    if (isDraggingHealth) {
        updateHealthFromMouse(e);
        e.preventDefault(); // Evita la selección de texto no deseada al arrastrar
    }
});

document.addEventListener('mouseup', () => {
    isDraggingHealth = false;
});

/* Lógica de click en la barra de Experiencia para abrir el modal */
const expTrack = document.getElementById('sao-exp-track');

expTrack.addEventListener('click', () => {
    const modalEl = document.getElementById('modalExperiencia');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    document.getElementById('inputModExp').value = 0;
    modal.show();
});


//fixme: aixo es el que s'ha de modificar per a que no nomes puji el nivell
document.getElementById('btnAplicarExp').addEventListener('click', () => {
    let expToModify = Number(document.getElementById('inputModExp').value);
    let newExp = Math.max(0, personaje.experiencia + expToModify); // Evita que la experiencia total sea menor a 0
    personaje.setExp(newExp);
    actualizarTodo();
    
    const modalEl = document.getElementById('modalExperiencia');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
});

/* Sonido (scripts/sonidos.js) ________________________________________________ */

// Cualquier ventana de Bootstrap suena al abrirse y al cerrarse (sus eventos suben hasta document).
// Al pasar de una ventana a otra (p. ej. inventario → crear objeto → inventario) no suenan:
// quien hace el cambio marca la ventana con data-sin-sonido-abrir / data-sin-sonido-cerrar.
document.addEventListener("show.bs.modal", (e) => {
    if (e.target.dataset.sinSonidoAbrir) delete e.target.dataset.sinSonidoAbrir;
    else reproducir("menuAbrir");
});
document.addEventListener("hide.bs.modal", (e) => {
    if (e.target.dataset.sinSonidoCerrar) delete e.target.dataset.sinSonidoCerrar;
    else reproducir("menuCerrar");
});


/* Botones redondos del pie de las ventanas: aceptar (azul) y cancelar (rosa) */
function inicializarBotonesModales() {
    document.querySelectorAll(".btn-modal-sao").forEach(boton => {
        // data-icono: otro glifo (p. ej. deshacer en el inventario rápido)
        boton.innerHTML = iconoSao(boton.dataset.icono || (boton.classList.contains("aceptar") ? "aceptar" : "cancelar"));
    });
}

/* NPC (personaje.esNpc, npc.js): body.modo-npc oculta lo que no tiene (.ficha-personaje) y muestra lo suyo
   (.ficha-npc). Al pasar de personaje a NPC o al revés se rehacen las listas que dependen del tipo. */
let ultimoModoNpc = null;
function aplicarModoNpc() {
    const npc = Boolean(personaje.esNpc);
    document.body.classList.toggle("modo-npc", npc);
    // Pesadilla (npc.js): sin PA ni casilla Neutral (.no-pesadilla)
    document.body.classList.toggle("modo-pesadilla", esPesadilla(personaje));
    // Los NPC no tienen artes sin equipar (también lo hace PJ.calcularNpc; aquí, antes de pintar las listas)
    if (npc) personaje.artes.forEach(arte => { arte.equipada = true; });
    if (npc === ultimoModoNpc) return;
    ultimoModoNpc = npc;
    valoresCombateDiv.innerHTML = "";
    listadoModificadores.innerHTML = "";
    delete listadoModificadores.dataset.html;
    document.querySelectorAll("#divEquipamiento .mods-equipo[data-mods]").forEach(lista => { lista.innerHTML = ""; delete lista.dataset.html; });
}

function actualizarTodo() {
    // Jefe: si la vida de su fase ha bajado de 0, pasa a la siguiente antes de pintar (cambia equipo, artes...)
    if (!lectura) comprobarFaseJefe();
    // Mascota en la ficha a 0 PV o menos: vuelve al cristal agrietado y la ficha pasa al dueño (que repinta)
    if (comprobarMascotaCaida()) return;
    aplicarModoNpc();
    ajustarInventario(personaje); // la capacidad cambia con el equipo, la comida o los modificadores
    comprobarTruequeColgado(); // trueque que se quedó a medias (pestaña cerrada): devuelve lo apartado
    // Compartir artes (onírica): las de tu compañero mientras esté en la sala; y reenviar las tuyas si cambian
    comprobarPrestamoArtes();
    reenviarArtesPrestadas();
    // En modo lectura no se avisa de nada: la ficha no es del máster
    if (!lectura) {
        comprobarMemoriaArtes();
        comprobarDesbloqueosNaturales();
    }
    // Fuera de la zona no segura (zona segura, base o tras descansar) no hay turno
    if (!lectura && personaje.zona !== "noSegura" && turnoDe(personaje.idPersonaje) > 0) {
        turnos.set(personaje.idPersonaje, 0);
        avisarTurno(0, personaje.idPersonaje);
    }
    actualizarInformacion();
    actualizarAtributos();
    actualizarHabilidades();
    actualizarCaracteristicas();
    pintarTiradasNpc();
    actuaizarTextos();
    actualizarEquipamiento();
    pintarBotonPatada();
    pintarPartesNpc();
    actualizarModificadores();
    generarAccesorios();
    parseModificadoresEquipo();
    pintarHabilidadesReliquia();
    pintarEfectosEquipo();
    pintarBotonesExtras();
    pintarArmasLanzadas();
    actualizarObjetos();
    if (document.getElementById("modalBotin").classList.contains("show")) pintarBotin();
    actualizarArtes();
    actualizarArtesPasivas();
    actualizarCatalogoArtes();
    actualizarAcciones();
    actualizarEstados();
    actualizarZona();
    comprobarMuerteNpc();
    comprobarCambios();
    // Modo máster: sus personajes en la cabecera, con el de la ficha al día
    actualizarHudMaster();
    aplicarBloqueoMascota(); // mascota en la ficha: solo actúa en combate
    repintarAvisos(); // un golpe pasa de Recibir a Bloquear según el escudo y el personaje de la ficha
    // Modo lectura: no se publica nada (la ficha es de un jugador) y no se puede tocar nada
    if (lectura) {
        actualizarBrilloTurno();
        aplicarBloqueoLectura();
        return;
    }
    actualizarBrilloTurno();
    // Con la mascota en la ficha, lo del personaje es del dueño (en memoria aparte)
    const dueno = duenoActual();
    // En una sala, la lista de personajes conectados lleva el nombre (solo se envía si cambia)
    avisarNombrePersonaje(dueno.nombre, dueno.idPersonaje);
    // En un grupo, tus compañeros ven tu vida, PA (sin números), nivel y estados (solo se envía si cambia)
    avisarEstadoGrupo(estadoParaGrupo(dueno), { esNpc: Boolean(dueno.esNpc) });
    // La mascota invocada publica el suyo (su entrada del grupo y su estado para el máster)
    avisarEstadoMascota(datosMascotaParaSala());
}

/* Vida, PA, nivel, estados... de un personaje para el grupo y el máster (avisarEstadoGrupo) */
function estadoParaGrupo(pj) {
    return {
        vida: pj.vidaMax > 0 ? pj.vida / pj.vidaMax : 0,
        pv: pj.vida, pvMax: pj.vidaMax, // en números, para la transfusión de los compañeros
        pa: pj.puntosArteMax > 0 ? pj.puntosArte / pj.puntosArteMax : 0,
        nivel: pj.nivel,
        iniciativa: pj.iniciativa, // para el orden en la cabecera del máster
        estados: Object.keys(ESTADOS_INFO).filter(clave => estaActivo(pj, clave)),
        turno: turnoDe(pj.idPersonaje),
        id: pj.idPersonaje, // en modo máster, a qué personaje suyo (y su grupo) va
        // Solo para el máster (estado de la sala, no el grupo): estadísticas si es protagonista y si tiene
        // las habilidades del Underworld habilitadas (aviso al matar un NPC)
        stats: pj.protagonista && !pj.esNpc ? estadisticasProtagonista(pj) : null,
        uw: pj.tieneUnderworldActivo(),
        // Las mismas sin las habilidades del Underworld (panel de protagonistas del máster, para comparar)
        statsSinUw: pj.protagonista && !pj.esNpc ? estadisticasSinUnderworld(pj) : null,
        // Y, si las tiene rellenadas sin habilitar, como serían habilitándolas
        statsConUw: pj.protagonista && !pj.esNpc ? estadisticasConUnderworld(pj) : null,
        // Habilidades de tirada de todo personaje no NPC: panel de personajes de la ventana de dificultad del máster
        hab: habilidadesTirada(pj),
        // Notoriedad: la franja de color (la ven el grupo y el máster); alerta del sistema: solo el máster
        notoriedad: pj.notoriedad,
        alerta: pj.alertaSistema,
        // Cristales de mascota (el máster los ve en su cabecera para revisarlos)
        mascotas: MODO_MASTER ? [] : listaMascotas(pj),
        // Compartir EXP (onírica): a quién (idPersonaje); solo el máster lo lee al repartir
        compartirExp: destinoCompartir(pj, "compartirExp")?.id ?? null
    };
}

/* Botín que te ofrece un compañero: va al inventario; lo que no cabe se pierde */
function cogerOfrecido(datosObjeto, { autor, para }) {
    const objeto = cargarObjeto(datosObjeto);
    if (!objeto) return false;
    const resto = conPersonajeDeInstancia(para, pj => anadirAInventario(pj, objeto)) ?? objeto.cantidad;
    reproducir("click");
    const cogidos = objeto.cantidad - resto;
    const lineas = [cogidos > 0 ? `${objeto.nombre} ×${cogidos} al inventario` : `${objeto.nombre}: no cabe en el inventario`];
    if (resto > 0) lineas.push(`Se pierden ${resto} (no caben)`);
    mostrarPopupInfo(`Botín de ${escaparHtml(autor)}`, lineas.map(escaparHtml));
    actualizarTodo();
    return true;
}

/* Muerte de un NPC (modo máster) ___________________________________________
 * Cuando el NPC de la ficha pasa a 0 PV (por un golpe, el botón Daño, un estado al empezar turno o a mano) se abre
 * #modalMuerteNpc. Si ya estaba a 0 y recibe otro golpe, se vuelve a preguntar; el botón Derrotar la abre a mano.
 * El último que le ha golpeado desde un pop-up queda preseleccionado para la EXP. Al aceptar, su copia sale de la
 * sesión y se borra (retirarNpcMuerto); al cancelar queda a 0 PV. */
let atacanteGolpe = null; // { jugador, instancia, nombre } del golpe que se está aplicando
let golpeAlNpc = false;
let vidaNpcVista = { id: null, vida: null };
let muerteNpcAbierta = null; // { id, atacante } de la ventana abierta
/* La misma ventana sirve para la muerte de un personaje (de un jugador o del máster): el máster elige quién recibe
   una copia de lo que llevaba (muertePjAbierta = { victima, nombre, restos, ultimoGolpe }). Las muertes que llegan
   con la ventana abierta esperan en colaMuertes ({ tipo: "npc", id, atacante } | { tipo: "personaje", datos }). */
let muertePjAbierta = null;
const colaMuertes = [];

/* Jefe en la ficha: pasa de fase con lo que sobra del daño y avisa al máster (jefes.js). Solo muere en la última */
function comprobarFaseJefe() {
    const pasadas = pasarFaseSiToca(personaje);
    if (!pasadas.length) return;
    vidaNpcVista = { id: personaje.idPersonaje, vida: personaje.vida }; // no es una muerte
    avisarCambioFase(personaje, pasadas);
}

function avisarCambioFase(pj, pasadas) {
    const ultima = pasadas[pasadas.length - 1];
    mostrarPopupInfo(escaparHtml(pj.nombre || "Jefe"), [
        escaparHtml(`Pasa a la fase ${ultima + 1} de ${numeroFases(pj)} (${Math.max(0, pj.vida)}/${pj.vidaMax} PV).`)
    ]);
}

function comprobarMuerteNpc() {
    const atacante = atacanteGolpe;
    const golpe = golpeAlNpc;
    atacanteGolpe = null;
    golpeAlNpc = false;
    const id = personaje.idPersonaje;
    const antes = vidaNpcVista.id === id ? vidaNpcVista.vida : null;
    vidaNpcVista = { id, vida: personaje.vida };
    document.getElementById("btnDerrotarNpc").hidden = !(MODO_MASTER && personaje.esNpc && personaje.vida <= 0 && !lectura);
    if (!MODO_MASTER || lectura || !personaje.esNpc || personaje.vida > 0) return;
    if ((antes !== null && antes > 0) || golpe) abrirMuerteNpc(id, golpe ? atacante : null);
}

/* Datos del NPC (el de la ficha o uno de la sesión que no está en ella) */
const npcPorId = (id) => (id === personaje.idPersonaje ? personaje : leerPersonajeMaster(id));

/* Se abre cuando no hay otra ventana a la vista (p. ej. tras cerrarse la de daño) */
function abrirMuerteNpc(id, atacante) {
    const pj = npcPorId(id);
    if (!pj?.esNpc) return;
    if (muertePjAbierta) {
        colaMuertes.push({ tipo: "npc", id, atacante });
        return;
    }
    if (muerteNpcAbierta?.id === id) {
        if (atacante) muerteNpcAbierta.atacante = atacante;
        return;
    }
    muerteNpcAbierta = { id, atacante };
    const mostrar = () => {
        const otra = document.querySelector(".modal.show:not(#modalMuerteNpc)");
        if (otra) {
            otra.addEventListener("hidden.bs.modal", () => setTimeout(mostrar, 50), { once: true });
            return;
        }
        pintarMuerteNpc();
        bootstrap.Modal.getOrCreateInstance(document.getElementById("modalMuerteNpc")).show();
    };
    setTimeout(mostrar, 300);
}

/* Quién recibe la EXP: los personajes conectados de la sala, también los ocultos y los del máster (sus "m-<id>"),
   salvo sus NPC (el que muere incluido) */
function candidatosExp() {
    if (!getEstadoOnline().sala) return [];
    return getTodosPersonajesSala().filter(p => {
        if (!p.instancia?.startsWith("m-")) return true;
        const id = p.id ?? p.instancia.slice(2);
        return id !== muerteNpcAbierta?.id && !npcPorId(id)?.esNpc;
    }).filter(p => p.instancia !== muertePjAbierta?.victima);
}

/* Botones y etiqueta de la ventana según sea la muerte de un NPC o de un personaje */
function textosVentanaMuerte(personajeMuerto) {
    document.getElementById("etiquetaExpMuerteNpc").textContent = personajeMuerto ? "Recompensa para" : "EXP para";
    const titulos = personajeMuerto
        ? { btnCancelarMuerteNpc: "Nadie la recibe", btnAceptarMuerteNpc: "Repartir" }
        : { btnCancelarMuerteNpc: "Todavía no (queda a 0 PV)", btnAceptarMuerteNpc: "Derrotar" };
    Object.entries(titulos).forEach(([id, titulo]) => {
        const boton = document.getElementById(id);
        boton.title = titulo;
        boton.setAttribute("aria-label", titulo);
    });
}

/* Filas de solo lectura de una recompensa: Cor, objetos y objetos clave (y la EXP si la hay) */
function filasRecompensa({ exp = null, cor = 0, objetos = [], objetosClave = [] }) {
    const filas = [
        exp !== null ? `<div class="fila-objeto"><span class="objeto-icono">${iconoSao("artes")}</span><div class="objeto-info"><div class="objeto-cabecera"><span class="objeto-nombre">${exp} EXP</span></div></div></div>` : "",
        cor > 0 ? `<div class="fila-objeto"><span class="objeto-icono">${iconoSao("cor")}</span><div class="objeto-info"><div class="objeto-cabecera"><span class="objeto-nombre">${cor} Cor</span></div></div></div>` : "",
        ...objetos.map(objeto => `<div class="fila-objeto"><span class="objeto-icono">${iconoSao(iconoObjeto(objeto))}</span><div class="objeto-info">
            <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span><span class="objeto-cantidad">×${objeto.cantidad}</span></div></div></div>`),
        ...objetosClave.map(objeto => `<div class="fila-objeto"><span class="objeto-icono">${iconoSao("llave")}</span><div class="objeto-info">
            <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span></div><div class="objeto-detalle">Objeto clave</div></div></div>`)
    ].filter(Boolean);
    return filas.length ? filas.join("") : `<p class="lista-vacia">No lleva nada.</p>`;
}

function pintarMuerteNpc() {
    if (muertePjAbierta) return pintarMuertePersonaje();
    textosVentanaMuerte(false);
    const { id, atacante } = muerteNpcAbierta ?? {};
    const pj = npcPorId(id);
    if (!pj) return;
    const nombre = pj.nombre || "Sin nombre";
    const { expRecompensa, recompensa } = pj.npc;
    document.getElementById("modalMuerteNpcLabel").textContent = `${nombre} ha caído`;
    document.getElementById("textoMuerteNpc").textContent =
        `${nombre} está a 0 PV. Al derrotarlo sale de la sesión y su copia se borra (la plantilla sigue en el compendio).`;
    // Pesadilla: no da EXP ni recompensa ni alerta al sistema; solo se confirma la derrota
    if (esPesadilla(pj)) {
        document.getElementById("selectExpMuerteNpc").value = "";
        document.getElementById("campoExpMuerteNpc").hidden = true;
        document.getElementById("avisoMuerteNpc").textContent = "Las pesadillas no dan EXP ni recompensa.";
        document.getElementById("mitadMuerteNpc").textContent = "";
        document.getElementById("avisoUnderworldMuerteNpc").hidden = true;
        document.getElementById("recompensaMuerteNpc").innerHTML = "";
        return;
    }

    const enSala = Boolean(getEstadoOnline().sala);
    const select = document.getElementById("selectExpMuerteNpc");
    const candidatos = candidatosExp();
    select.innerHTML = `<option value="">Nadie</option>` + candidatos
        .map(p => `<option value="${escaparHtml(p.instancia)}">${escaparHtml(p.nombre || "Sin nombre")}</option>`).join("");
    const preseleccionado = atacante?.armaFuego || atacante?.magia ? null : candidatos.find(p => p.instancia === atacante?.instancia);
    select.value = preseleccionado?.instancia ?? "";
    sincronizarExpMuerteNpc?.(); // la rejilla que viste el select (formularioSao.js)
    // Último golpe de magia (13-sacro.md §10): nadie recibe nada; quien lo dio, +2 de alerta del sistema
    if (atacante?.magia) {
        document.getElementById("campoExpMuerteNpc").hidden = true;
        document.getElementById("avisoMuerteNpc").textContent = avisoMuertePorMagia(atacante, "EXP ni recompensa");
        document.getElementById("mitadMuerteNpc").textContent = "";
        document.getElementById("avisoUnderworldMuerteNpc").hidden = true;
        document.getElementById("recompensaMuerteNpc").innerHTML = filasRecompensa({ exp: expRecompensa, ...recompensa });
        return;
    }
    // Último golpe con arma de fuego: nadie recibe nada (no se elige a quién)
    document.getElementById("campoExpMuerteNpc").hidden = !enSala || Boolean(atacante?.armaFuego);
    if (atacante?.armaFuego) {
        document.getElementById("avisoMuerteNpc").textContent =
            `El último golpe es de un arma de fuego${atacante.nombre ? ` (${atacante.nombre})` : ""}: nadie recibe EXP ni recompensa.`;
        document.getElementById("mitadMuerteNpc").textContent = "";
        document.getElementById("avisoUnderworldMuerteNpc").hidden = true;
        document.getElementById("recompensaMuerteNpc").innerHTML = filasRecompensa({ exp: expRecompensa, ...recompensa });
        return;
    }
    const avisos = [];
    if (!enSala) avisos.push(`Sin sala: reparte a mano la EXP (${expRecompensa}) y la recompensa.`);
    else {
        if (atacante?.idPersonaje) avisos.push(`El último golpe es de ${atacante.nombre}, uno de tus personajes: elige si alguien recibe la EXP.`);
        else if (atacante?.nombre && !preseleccionado) avisos.push(`El último golpe es de ${atacante.nombre}, que no está conectado: elige a quién dar la EXP.`);
        avisos.push("Solo reciben EXP y recompensa los personajes conectados; a los demás dáselo a mano.");
    }
    document.getElementById("avisoMuerteNpc").textContent = avisos.join(" ");
    pintarMitadMuerteNpc();

    document.getElementById("recompensaMuerteNpc").innerHTML = filasRecompensa({ exp: expRecompensa, ...recompensa });
}

/* Aviso de la ventana de muerte cuando el último golpe es de magia */
function avisoMuertePorMagia(atacante, queNo) {
    const quien = candidatosExp().find(p => p.instancia === atacante?.instancia);
    const nombre = atacante?.nombre || "alguien";
    return `El último golpe es de magia (${nombre}): nadie recibe ${queNo}. `
        + (quien ? `${nombre} recibe +${ALERTA_MAGIA} de alerta del sistema.` : `${nombre} no está conectado: súmale a mano la alerta del sistema (+${ALERTA_MAGIA}).`);
}

/* Muerte de un personaje (ventana del máster) ____________________________________
 * Llega el evento "muertePersonaje" de un jugador (o muere uno de sus personajes): el máster elige quién recibe una
 * copia de su Cor, inventario, objetos clave y equipo (por defecto quien dio el último golpe; el muerto no pierde
 * nada). Se reparte con el evento "derrota" (exp 0, muerte: true): Cor y objetos clave directos, objetos al botín. */
function restosDe(pj) {
    const equipados = [pj.manoDerecha, pj.manoIzquierda, pj.equipoArmadura].filter(e => e?.tipo && e.tipo !== "ninguno")
        .concat(pj.accesorios.filter(acc => !accesorioVacio(acc)));
    const unicos = equipados.filter((e, i) => equipados.indexOf(e) === i);
    return {
        cor: cantidadSegura(pj.cor),
        objetos: [
            ...unicos.map(e => ({ ...equipoComoObjeto(e), equipo: { ...JSON.parse(JSON.stringify(e)), enUso: false } })),
            ...pj.inventario.filter(Boolean).map(objeto => JSON.parse(JSON.stringify(objeto)))
        ].slice(0, 50),
        // Sin los cristales de mascota: copiarlos duplicaría la mascota
        objetosClave: pj.objetosClave.filter(objeto => !esCristalMascota(objeto)).map(objeto => ({ ...objeto })).slice(0, 50)
    };
}

/* Datos del evento validados (vienen de otro jugador) */
function cargarDatosMuerte(datos, autor) {
    const restos = datos?.restos ?? {};
    const golpe = datos?.ultimoGolpe;
    return {
        victima: String(datos?.victima ?? ""),
        nombre: String(autor ?? datos?.nombre ?? "").trim().slice(0, 60) || "Sin nombre",
        ultimoGolpe: golpe?.instancia ? { instancia: String(golpe.instancia), nombre: String(golpe.nombre ?? "").slice(0, 60), armaFuego: golpe.armaFuego === true, magia: golpe.magia === true } : null,
        restos: {
            cor: cantidadSegura(restos.cor),
            objetos: (Array.isArray(restos.objetos) ? restos.objetos : []).slice(0, 50).map(cargarObjeto).filter(Boolean),
            objetosClave: cargarObjetosClave(Array.isArray(restos.objetosClave) ? restos.objetosClave.slice(0, 50) : [])
        }
    };
}

function abrirMuertePersonaje(datos) {
    if (muertePjAbierta || muerteNpcAbierta) {
        colaMuertes.push({ tipo: "personaje", datos });
        return;
    }
    muertePjAbierta = datos;
    const mostrar = () => {
        const otra = document.querySelector(".modal.show:not(#modalMuerteNpc)");
        if (otra) {
            otra.addEventListener("hidden.bs.modal", () => setTimeout(mostrar, 50), { once: true });
            return;
        }
        pintarMuerteNpc();
        bootstrap.Modal.getOrCreateInstance(document.getElementById("modalMuerteNpc")).show();
    };
    setTimeout(mostrar, 300);
}

/* La siguiente muerte que esperaba (al cerrarse la ventana) */
function siguienteMuerte() {
    const siguiente = colaMuertes.shift();
    if (!siguiente) return;
    if (siguiente.tipo === "npc") abrirMuerteNpc(siguiente.id, siguiente.atacante);
    else abrirMuertePersonaje(siguiente.datos);
}

function pintarMuertePersonaje() {
    textosVentanaMuerte(true);
    const { nombre, restos, ultimoGolpe } = muertePjAbierta;
    document.getElementById("modalMuerteNpcLabel").textContent = `${nombre} ha muerto`;
    document.getElementById("textoMuerteNpc").textContent =
        `Elige quién recibe una copia de su Cor, su inventario, sus objetos clave y su equipo. ${nombre} no pierde nada.`;
    const enSala = Boolean(getEstadoOnline().sala);
    const select = document.getElementById("selectExpMuerteNpc");
    const candidatos = candidatosExp();
    select.innerHTML = `<option value="">Nadie</option>` + candidatos
        .map(p => `<option value="${escaparHtml(p.instancia)}">${escaparHtml(p.nombre || "Sin nombre")}</option>`).join("");
    const deFuego = Boolean(ultimoGolpe?.armaFuego);
    const deMagia = Boolean(ultimoGolpe?.magia);
    const preseleccionado = deFuego || deMagia ? null : candidatos.find(p => p.instancia === ultimoGolpe?.instancia);
    select.value = preseleccionado?.instancia ?? "";
    sincronizarExpMuerteNpc?.();
    // Último golpe con arma de fuego o de magia: nadie recibe nada
    document.getElementById("campoExpMuerteNpc").hidden = !enSala || deFuego || deMagia;
    document.getElementById("mitadMuerteNpc").textContent = "";
    const avisoUw = document.getElementById("avisoUnderworldMuerteNpc");
    avisoUw.hidden = true;
    avisoUw.textContent = "";
    const avisos = [];
    if (deFuego) avisos.push(`El último golpe es de un arma de fuego${ultimoGolpe.nombre ? ` (${ultimoGolpe.nombre})` : ""}: nadie recibe lo que llevaba.`);
    else if (deMagia) avisos.push(avisoMuertePorMagia(ultimoGolpe, "lo que llevaba"));
    else if (!enSala) avisos.push("Sin sala: repártelo a mano.");
    else if (!ultimoGolpe) avisos.push("Nadie le dio el último golpe desde un pop-up (fue un estado o daño a mano): elige si alguien lo recibe.");
    else if (!preseleccionado) avisos.push(`El último golpe es de ${ultimoGolpe.nombre || "alguien"}, que no puede recibirlo (un NPC o no está conectado): elige si alguien lo recibe.`);
    document.getElementById("avisoMuerteNpc").textContent = avisos.join(" ");
    document.getElementById("recompensaMuerteNpc").innerHTML = filasRecompensa(restos);
}

function aceptarMuertePersonaje() {
    const datos = muertePjAbierta;
    if (!datos) return;
    reproducir("click");
    bootstrap.Modal.getOrCreateInstance(document.getElementById("modalMuerteNpc")).hide();
    // Último golpe de magia: no se reparte nada, pero quien lo dio recibe la alerta
    if (datos.ultimoGolpe?.magia) {
        const atacante = candidatosExp().find(p => p.instancia === datos.ultimoGolpe.instancia) ?? null;
        repartirDerrota({ nombre: datos.nombre, exp: 0, cor: 0, objetos: [], objetosClave: [], para: atacante, companeros: [], muerte: true, magia: true });
        return;
    }
    const instancia = datos.ultimoGolpe?.armaFuego ? "" : document.getElementById("selectExpMuerteNpc").value;
    const para = candidatosExp().find(p => p.instancia === instancia) ?? null;
    if (!para) return;
    repartirDerrota({
        nombre: datos.nombre, exp: 0, ...structuredClone(datos.restos), para, companeros: [], muerte: true,
        alertaSistema: conUnderworldActivo(para)
    });
}

/* El máster recibe la muerte de un personaje de un jugador de su sala */
registrarAlRecibir("muertePersonaje", (evento) => {
    if (!MODO_MASTER || !getSalaMaster()) return;
    abrirMuertePersonaje(cargarDatosMuerte(evento.datos, evento.personaje));
});

/* Compañeros del grupo de quien recibe la EXP (conectados): reciben la mitad */
function companerosExp(instancia) {
    const candidatos = candidatosExp();
    const elegido = candidatos.find(p => p.instancia === instancia);
    if (!elegido?.grupo) return [];
    return candidatos.filter(p => p.grupo === elegido.grupo && p.instancia !== instancia);
}

/* Compartir EXP (onírica, artes.js) ___________________________________________
   Quien la tiene (A) elige a un compañero (B): cuando A recibe EXP de una muerte o de una recompensa, B recibe la
   misma si está conectado en la sala. No se suma a lo que B ya recibe (p. ej. el 50 % del grupo): B se queda con lo
   mayor. Lo calcula el máster al repartir con lo que publica cada jugador (compartirExp de su estado de la sala). */

/* A quién comparte la EXP un candidato (idPersonaje) o null: los del máster, por su ficha; los demás, por su estado */
function destinoExpDe(candidato) {
    if (!candidato) return null;
    if (candidato.instancia?.startsWith("m-")) return destinoCompartir(npcPorId(candidato.id ?? candidato.instancia.slice(2)), "compartirExp")?.id ?? null;
    const id = candidato.id && getSalaMaster()?.estados?.[candidato.id]?.compartirExp;
    return typeof id === "string" && id ? id : null;
}

/** EXP de más por compartir: recibidos = Map(instancia → EXP que recibe). Devuelve Map(instancia de B → lo que le
    falta para llegar a la de A); nada si B ya recibe lo mismo o más. Sin cadenas: lo compartido no se vuelve a compartir */
function expCompartida(recibidos) {
    const candidatos = candidatosExp();
    const idDe = (p) => p.id ?? (p.instancia?.startsWith("m-") ? p.instancia.slice(2) : null);
    const extra = new Map();
    for (const [instancia, cantidad] of recibidos) {
        if (!(cantidad > 0)) continue;
        const idB = destinoExpDe(candidatos.find(p => p.instancia === instancia));
        const b = idB && candidatos.find(p => idDe(p) === idB && p.instancia !== instancia);
        if (!b) continue;
        const falta = cantidad - (recibidos.get(b.instancia) ?? 0);
        if (falta > (extra.get(b.instancia) ?? 0)) extra.set(b.instancia, falta);
    }
    return extra;
}

/* Aplica la EXP compartida a los personajes de esta pestaña (lista [{ instancia, cantidad }] del evento) */
function aplicarExpCompartida(lista, motivo, pisoNpc = null) {
    (Array.isArray(lista) ? lista : []).slice(0, 20).forEach(entrada => {
        const instancia = String(entrada?.instancia ?? "");
        if (!esDeEstaPestana(instancia)) return;
        const pj = leerPersonajeDeInstancia(instancia);
        if (!pj || pj.esNpc) return;
        const cantidad = expSegunPiso(cantidadSegura(entrada?.cantidad), pisoNpc, pj.nivel);
        if (!cantidad) return;
        const nivelAntes = pj.nivel;
        conPersonajeDeInstancia(instancia, (p) => p.setExp((Number(p.experiencia) || 0) + cantidad));
        const despues = leerPersonajeDeInstancia(instancia);
        const lineas = [`+${cantidad} EXP${motivo ? ` (${motivo})` : ""}`];
        if (despues && despues.nivel > nivelAntes) lineas.push(`¡Sube a nivel ${despues.nivel}!`);
        mostrarPopupInfo(`${escaparHtml(despues?.nombre || "Tu personaje")}: EXP`, lineas.map(escaparHtml));
    });
}

/* ¿Tiene este candidato a la EXP las habilidades del Underworld habilitadas? Los del máster, por su ficha guardada;
   los de los jugadores, por lo último que publicaron en su estado de la sala (uw) */
function conUnderworldActivo(candidato) {
    if (!candidato) return false;
    if (candidato.instancia?.startsWith("m-")) {
        return Boolean(npcPorId(candidato.id ?? candidato.instancia.slice(2))?.tieneUnderworldActivo?.());
    }
    return Boolean(candidato.id && getSalaMaster()?.estados?.[candidato.id]?.uw);
}

/* Nivel de un candidato a la EXP: los del máster, por su ficha; los de los jugadores, por su estado de la sala */
function nivelCandidato(candidato) {
    if (candidato?.instancia?.startsWith("m-")) return npcPorId(candidato.id ?? candidato.instancia.slice(2))?.nivel ?? null;
    return candidato?.id ? getSalaMaster()?.estados?.[candidato.id]?.nivel ?? null : null;
}

function pintarMitadMuerteNpc() {
    if (muertePjAbierta) return; // la muerte de un personaje no da EXP
    const pj = npcPorId(muerteNpcAbierta?.id);
    if (esPesadilla(pj)) return; // ni EXP ni alerta
    const instancia = document.getElementById("selectExpMuerteNpc").value;
    const elegido = instancia ? candidatosExp().find(p => p.instancia === instancia) : null;
    const aviso = document.getElementById("avisoUnderworldMuerteNpc");
    aviso.hidden = !conUnderworldActivo(elegido);
    aviso.textContent = aviso.hidden ? ""
        : `${elegido.nombre || "Este personaje"} tiene las habilidades del Underworld habilitadas: al recibir la recompensa se avisará de que el sistema ha sido alertado.`;
    const companeros = instancia ? companerosExp(instancia) : [];
    const mitad = Math.floor((pj?.npc.expRecompensa ?? 0) / 2);
    // Enemigo de un piso inferior al de quien recibe: solo EXP_PISO_INFERIOR (expSegunPiso, se aplica en alDerrota)
    const pisoNpc = pisoDeNpc(pj);
    const inferior = (p) => esPisoInferior(pisoNpc, nivelCandidato(p));
    const nombres = (lista) => lista.map(p => p.nombre || "Sin nombre").join(", ");
    const capados = [elegido, ...companeros].filter(p => p && inferior(p));
    document.getElementById("mitadMuerteNpc").textContent = [
        companeros.length ? `Su grupo recibe ${mitad} EXP cada uno: ${nombres(companeros)}.`
            : instancia ? "No tiene compañeros de grupo conectados." : "",
        capados.length ? `Enemigo de un piso inferior (piso ${pisoNpc}): ${nombres(capados)} solo recibe${capados.length > 1 ? "n" : ""} ${EXP_PISO_INFERIOR} EXP.` : ""
    ].filter(Boolean).join(" ");
}

/* Reparto de la derrota: un evento "derrota" para toda la sala (con el sonido de muerte). Quien mata recibe toda la
   EXP y la recompensa (Cor y objetos clave directos; los objetos, a su botín); sus compañeros de grupo, la mitad de
   la EXP. Lo aplica cada pestaña al recibirlo (alDerrota). Sin sala solo se pinta aquí, para repartirlo a mano. */
function repartirDerrota({ nombre, exp, cor, objetos, objetosClave, para, companeros, alertaSistema = false, muerte = false, armaFuego = false, pesadilla = false, magia = false, pisoNpc = null }) {
    const mitad = Math.floor(exp / 2);
    const lineas = [];
    // Pesadilla: se anuncia la derrota sin dar nada, sin alerta y sin sonido (silencio: tampoco la notificación)
    if (pesadilla) {
        emitirEvento("derrota", {
            titulo: `${nombre} ha sido derrotada`, subtitulo: "Pesadilla",
            lineas: ["Las pesadillas no dan EXP ni recompensa"],
            silencio: true, npc: nombre, atacante: null, exp: 0, grupo: [], mitad: 0, botin: null, alertaSistema: false, pesadilla: true
        }, lectura ? { forzar: true, personaje: "Máster" } : {});
        return;
    }
    // Último golpe con arma de fuego: nadie recibe nada
    if (armaFuego) {
        reproducir("muerte");
        emitirEvento("derrota", {
            titulo: `${nombre} ha sido derrotado`, subtitulo: "Derrota",
            lineas: ["Último golpe con arma de fuego: nadie recibe EXP ni recompensa"],
            sonido: "muerte", npc: nombre, atacante: null, exp: 0, grupo: [], mitad: 0, botin: null, alertaSistema: false, armaFuego: true
        }, lectura ? { forzar: true, personaje: "Máster" } : {});
        return;
    }
    // Último golpe de magia (13-sacro.md §10): nadie recibe nada; quien lo dio (para), +2 de alerta del sistema
    if (magia) {
        if (!muerte) reproducir("muerte");
        const evento = emitirEvento("derrota", {
            titulo: muerte ? `${nombre} ha muerto por magia` : `${nombre} ha sido derrotado`,
            subtitulo: muerte ? "Muerte" : "Derrota",
            lineas: [`Último golpe de magia${para ? ` (${para.nombre || "Sin nombre"})` : ""}: nadie recibe ${muerte ? "lo que llevaba" : "EXP ni recompensa"}`],
            ...(muerte ? { muerte: true } : { sonido: "muerte" }),
            npc: nombre, atacante: para?.instancia ?? null, exp: 0, grupo: [], mitad: 0, botin: null, alertaSistema: false, magia: true
        }, lectura ? { forzar: true, personaje: "Máster" } : {});
        if (evento) alDerrota(evento);
        return;
    }
    // muerte: lo que llevaba un personaje muerto (sin EXP; el sonido ya sonó con su muerte)
    if (para && !muerte) lineas.push(`${para.nombre || "Sin nombre"}: +${exp} EXP`);
    if (para && companeros.length) lineas.push(`Su grupo (+${mitad} EXP): ${companeros.map(p => p.nombre || "Sin nombre").join(", ")}`);
    if (!para) lineas.push(`EXP sin repartir: ${exp}`);
    const botin = [cor > 0 ? `${cor} Cor` : "", ...objetos.map(o => `${o.nombre} ×${o.cantidad}`), ...objetosClave.map(o => o.nombre)].filter(Boolean);
    if (botin.length) lineas.push(`${muerte ? "Lo que llevaba" : "Recompensa"}${para ? ` para ${para.nombre || "Sin nombre"}` : ""}: ${botin.join(", ")}`);
    if (!muerte) reproducir("muerte"); // los demás lo oyen al recibir el evento (datos.sonido)
    // Compartir EXP (onírica): lo que les falta a los compañeros elegidos para llegar a lo que recibe quien la comparte
    const compartida = para && !muerte && exp > 0
        ? [...expCompartida(new Map([[para.instancia, exp], ...companeros.map(p => [p.instancia, mitad])]))]
            .map(([instancia, cantidad]) => ({ instancia, cantidad }))
        : [];
    const evento = emitirEvento("derrota", {
        titulo: muerte ? `Lo que llevaba ${nombre}` : `${nombre} ha sido derrotado`,
        subtitulo: muerte ? "Muerte" : "Derrota",
        lineas,
        ...(muerte ? { muerte: true } : { sonido: "muerte" }),
        npc: nombre,
        atacante: para?.instancia ?? null,
        exp,
        grupo: companeros.map(p => p.instancia),
        mitad,
        botin: para ? { cor, objetos, objetosClave } : null,
        // Habilidades del Underworld habilitadas: solo lo ve quien recibe la recompensa (no va en las líneas públicas)
        alertaSistema: Boolean(para && alertaSistema),
        // Piso del NPC: quien está en un piso superior recibe solo EXP_PISO_INFERIOR (expSegunPiso, en alDerrota)
        ...(Number.isFinite(pisoNpc) ? { pisoNpc } : {}),
        // EXP compartida (no va en las líneas públicas): [{ instancia, cantidad }]
        ...(compartida.length ? { compartida } : {})
    }, lectura ? { forzar: true, personaje: "Máster" } : {}); // en modo lectura no sale con el nombre del jugador
    // Los personajes del máster no reciben sus propios eventos: lo suyo se aplica aquí
    if (evento) alDerrota(evento);
}

/* Al recibir una derrota: si la EXP o la recompensa son para un personaje de esta pestaña, se le aplican */
const cantidadSegura = (valor) => Math.max(0, Math.min(1e7, Math.floor(Number(valor) || 0)));
function alDerrota(evento) {
    const d = evento.datos ?? {};
    if (d.pesadilla === true) return; // una pesadilla no da nada a nadie ni alerta al sistema
    const npc = String(d.npc ?? "un NPC").slice(0, 60);
    const recibir = (instancia, aplicar) => {
        const pj = leerPersonajeDeInstancia(instancia);
        if (!pj) return;
        conPersonajeDeInstancia(instancia, aplicar);
        return pj;
    };
    // Matar con magia: solo +2 de alerta del sistema a quien lo hizo; nada de EXP, botín ni notoriedad
    if (d.magia === true) {
        if (!esDeEstaPestana(d.atacante)) return;
        const pj = recibir(d.atacante, (p) => { if (!p.esNpc) p.alertaSistema = (Number(p.alertaSistema) || 0) + ALERTA_MAGIA; });
        if (pj) mostrarPopupInfo(escaparHtml(`${leerPersonajeDeInstancia(d.atacante)?.nombre || "Tu personaje"} mata con magia a ${npc}`),
            [escaparHtml("Nadie recibe nada por una muerte con magia."), `<span class="alerta-sistema">El sistema ha sido alertado</span>`]);
        return;
    }
    // EXP según el piso del enemigo y el nivel de quien la recibe (un enemigo de un piso inferior da solo 1)
    const pisoNpc = Number.isFinite(d.pisoNpc) ? Math.trunc(d.pisoNpc) : null;
    const expPara = (instancia, cantidad) => expSegunPiso(cantidad, pisoNpc, leerPersonajeDeInstancia(instancia)?.nivel);
    const lineaPiso = (cantidad, recibida) => recibida < cantidad ? [`Enemigo de un piso inferior al tuyo: solo ${recibida} EXP`] : [];
    if (esDeEstaPestana(d.atacante)) {
        const expTotal = cantidadSegura(d.exp);
        const exp = expPara(d.atacante, expTotal);
        const cor = cantidadSegura(d.botin?.cor);
        const objetos = (Array.isArray(d.botin?.objetos) ? d.botin.objetos : []).slice(0, 50).map(cargarObjeto).filter(Boolean);
        const claves = cargarObjetosClave(Array.isArray(d.botin?.objetosClave) ? d.botin.objetosClave.slice(0, 50) : []);
        const nivelAntes = leerPersonajeDeInstancia(d.atacante)?.nivel;
        const pj = recibir(d.atacante, (p) => {
            if (exp > 0) p.setExp((Number(p.experiencia) || 0) + exp);
            if (cor > 0) anadirCor(p, cor);
            p.objetosClave.push(...claves);
            p.botin.push(...objetos);
            const alerta = d.alertaSistema === true || Boolean(p.tieneUnderworldActivo?.());
            // Lo ve también en la ventana de botín mientras le quede algo por recoger
            if (objetos.length && alerta) p.alertaSistemaBotin = true;
            // Alerta del sistema (oculta): matar con las habilidades del Underworld activadas
            if (alerta && !p.esNpc) p.alertaSistema = (Number(p.alertaSistema) || 0) + 1;
            // Matar a un jugador: +3 de notoriedad
            if (d.muerte === true && !p.esNpc) p.notoriedad = (Number(p.notoriedad) || 0) + 3;
        });
        if (pj) {
            const despues = leerPersonajeDeInstancia(d.atacante);
            const lineas = exp > 0 ? [`+${exp} EXP`, ...lineaPiso(expTotal, exp)] : [];
            if (d.muerte === true && !despues?.esNpc) lineas.push(`Notoriedad +3 (ahora ${despues?.notoriedad ?? 3})`);
            if (despues && despues.nivel > nivelAntes) lineas.push(`¡Sube a nivel ${despues.nivel}!`);
            if (cor > 0) lineas.push(`+${cor} Cor`);
            if (claves.length) lineas.push(`Objetos clave: ${claves.map(o => o.nombre).join(", ")}`);
            if (objetos.length) lineas.push(`Botín por recoger: ${objetos.map(o => `${o.nombre} ×${o.cantidad}`).join(", ")}`);
            const lineasHtml = lineas.map(escaparHtml);
            // Ha matado con las habilidades del Underworld habilitadas (lo decide el máster al repartir, o por si
            // acaso el propio personaje)
            if (d.alertaSistema === true || despues?.tieneUnderworldActivo?.()) {
                lineasHtml.push(`<span class="alerta-sistema">El sistema ha sido alertado</span>`);
            }
            const titulo = d.muerte === true ? `${despues?.nombre || "Tu personaje"} recibe lo que llevaba ${npc}` : `${despues?.nombre || "Tu personaje"} derrota a ${npc}`;
            mostrarPopupInfo(escaparHtml(titulo), lineasHtml.length ? lineasHtml : ["No llevaba nada."]);
            if (objetos.length) abrirBotinDe(d.atacante);
        }
    }
    (Array.isArray(d.grupo) ? d.grupo : []).filter(esDeEstaPestana).forEach(instancia => {
        const mitadTotal = cantidadSegura(d.mitad);
        const mitad = expPara(instancia, mitadTotal);
        const nivelAntes = leerPersonajeDeInstancia(instancia)?.nivel;
        if (!recibir(instancia, (p) => p.setExp((Number(p.experiencia) || 0) + mitad))) return;
        const despues = leerPersonajeDeInstancia(instancia);
        const lineas = [`+${mitad} EXP (tu grupo ha derrotado a ${npc})`, ...lineaPiso(mitadTotal, mitad)];
        if (despues && despues.nivel > nivelAntes) lineas.push(`¡Sube a nivel ${despues.nivel}!`);
        mostrarPopupInfo(`${escaparHtml(despues?.nombre || "Tu personaje")}: EXP de grupo`, lineas.map(escaparHtml));
    });
    // EXP compartida (onírica de un compañero): lo que falta para llegar a lo suyo
    aplicarExpCompartida(d.compartida, `derrota de ${npc}`, pisoNpc);
}
registrarAlRecibir("derrota", alDerrota);

/* Compartir artes (onírica, artes.js) ___________________________________________
 * Quien tiene la onírica (A) copia las artes equipadas de su compañero (B) mientras los dos están en la sala: no
 * gastan memoria y siguen los requisitos de A. Sin documentos nuevos: A pide con el privado "pedirArtes" (al entrar B
 * en la sala, al poner la onírica o al cambiar de ficha) y la pestaña de B responde "artesCompartidas" (también cuando
 * cambian sus artes equipadas). B no ve ningún aviso. Las artes prestadas no se guardan en la ficha. */
const MAX_CARACTERES_ARTES_PRESTADAS = 18000; // los eventos de la sala tienen un límite
const MS_REENVIAR_ARTES = 2000;
/* A: lo pedido y lo recibido, por personaje (idA|idB|instancia de B) */
let prestamoArtes = null; // { clave, pedido: ms, de: { id, nombre }, artes: [] | null }
/* B: quién le ha pedido las artes (instancia de A → { yo: instancia de B, enviado: JSON }) */
const pidenMisArtes = new Map();
let temporizadorArtesPrestadas = null;

/* Instancia en la sala del personaje con ese idPersonaje (no NPC), o null */
function instanciaDeId(id) {
    return getTodosPersonajesSala().find(p => p.id === id && !p.npc && !p.mascota)?.instancia ?? null;
}

/* Artes de un personaje listas para enviar, recortadas al límite del evento (sin descripciones si no caben) */
function paqueteArtesPrestadas(pj) {
    let artes = artesParaPrestar(pj);
    if (JSON.stringify(artes).length > MAX_CARACTERES_ARTES_PRESTADAS) artes = artes.map(arte => ({ ...arte, descripcion: "" }));
    while (artes.length && JSON.stringify(artes).length > MAX_CARACTERES_ARTES_PRESTADAS) artes.pop();
    return artes;
}

/* A: pone, pide o quita las artes prestadas del personaje de la ficha según su onírica y si B está en la sala.
   Devuelve si han cambiado (ya recalculadas las características) */
function comprobarPrestamoArtes() {
    if (lectura) return false;
    const antes = JSON.stringify(artesPrestadas(personaje).map(arte => arte.id));
    ponerPrestamoArtes();
    if (JSON.stringify(artesPrestadas(personaje).map(arte => arte.id)) === antes) return false;
    personaje.calcularCaracteristicas();
    return true;
}

function ponerPrestamoArtes() {
    const destino = getEstadoOnline().sala ? destinoCompartir(personaje, "compartirArtes") : null;
    const instanciaB = destino ? instanciaDeId(destino.id) : null;
    if (!destino || !instanciaB) {
        setArtesPrestadas(personaje, null);
        if (!destino) prestamoArtes = null;
        return;
    }
    const clave = `${personaje.idPersonaje}|${destino.id}|${instanciaB}`;
    // B es de esta misma pestaña (personajes del máster): se leen sin eventos
    if (esDeEstaPestana(instanciaB)) {
        const b = leerPersonajeDeInstancia(instanciaB);
        setArtesPrestadas(personaje, b ? { de: { id: destino.id, nombre: b.nombre }, artes: paqueteArtesPrestadas(b) } : null);
        prestamoArtes = { clave, pedido: Date.now(), de: destino, artes: null };
        return;
    }
    if (prestamoArtes?.clave === clave) {
        setArtesPrestadas(personaje, prestamoArtes.artes ? { de: prestamoArtes.de, artes: prestamoArtes.artes } : null);
        return;
    }
    setArtesPrestadas(personaje, null);
    prestamoArtes = { clave, pedido: Date.now(), de: destino, artes: null };
    emitirPrivado("pedirArtes", { para: instanciaB, id: destino.id }).catch(() => { prestamoArtes = null; });
}

/* B: le piden sus artes. Responde con las equipadas de su personaje y se apunta quién las pide para reenviarlas */
registrarManejador("pedirArtes", (evento) => {
    const yo = String(evento.datos?.para ?? "");
    const pj = leerPersonajeDeInstancia(yo);
    if (!pj || pj.esNpc || (evento.datos?.id && evento.datos.id !== pj.idPersonaje)) return;
    const artes = paqueteArtesPrestadas(pj);
    pidenMisArtes.set(evento.instancia, { yo, enviado: JSON.stringify(artes) });
    emitirPrivado("artesCompartidas", { para: evento.instancia, de: { id: pj.idPersonaje, nombre: pj.nombre }, artes },
        { instancia: yo, personaje: pj.nombre }).catch(() => pidenMisArtes.delete(evento.instancia));
});

/* A: llegan las artes de B (validadas al ponerlas con cargarArte) */
registrarManejador("artesCompartidas", (evento) => {
    const de = evento.datos?.de;
    if (!prestamoArtes || typeof de?.id !== "string" || de.id !== prestamoArtes.de?.id) return;
    const artes = (Array.isArray(evento.datos?.artes) ? evento.datos.artes : []).slice(0, 40);
    prestamoArtes.artes = artes;
    prestamoArtes.de = { id: de.id, nombre: String(de.nombre ?? "").slice(0, 60) };
    actualizarTodo();
});

/* B: si cambian las artes equipadas de su personaje, las reenvía (con espera) a quien las copia y sigue en la sala */
function reenviarArtesPrestadas() {
    if (lectura || !pidenMisArtes.size) return;
    clearTimeout(temporizadorArtesPrestadas);
    temporizadorArtesPrestadas = setTimeout(() => {
        const enSala = new Set(getTodosPersonajesSala().map(p => p.instancia));
        for (const [instanciaA, entrada] of pidenMisArtes) {
            if (!enSala.has(instanciaA)) {
                pidenMisArtes.delete(instanciaA);
                continue;
            }
            const pj = leerPersonajeDeInstancia(entrada.yo);
            if (!pj) continue;
            const artes = paqueteArtesPrestadas(pj);
            const json = JSON.stringify(artes);
            if (json === entrada.enviado) continue;
            entrada.enviado = json;
            emitirPrivado("artesCompartidas", { para: instanciaA, de: { id: pj.idPersonaje, nombre: pj.nombre }, artes },
                { instancia: entrada.yo, personaje: pj.nombre }).catch(() => { entrada.enviado = null; });
        }
    }, MS_REENVIAR_ARTES);
}

/* Recompensas del máster (interfazRecompensas.js) ________________________________
 * Se aplican al personaje de esa instancia: EXP (puede subir de nivel), Cor, desbloqueos de arte (desbloqueosArteExtra),
 * PA y PV (hasta su máximo; los PV con curarAMano, también con Anticuración) y los objetos a su botín, que se abre solo. Valida lo recibido: puede venir de la sala. */
/* Cambios del máster desde su inventario rápido (evento cambiosMaster, interfazOnline.js): sustituyen los apartados
   tocados de la ficha de esta pestaña. Un trueque o una creación a medias se cancelan: lo apartado vuelve después,
   encima de lo que ha dejado el máster (él no lo veía). */
function aplicarCambiosMaster(apartados) {
    if (lectura || MODO_MASTER) return;
    const pj = personaje;
    const trueque = pj.trueque;
    const creacion = pj.creacion;
    const hechos = aplicarApartados(pj, apartados);
    if (!hechos.length) return;
    const devuelto = [];
    if (trueque) {
        pj.trueque = null;
        if (trueque.mia) devuelto.push(...devolverOferta(pj, trueque.mia));
        bootstrap.Modal.getInstance(document.getElementById("modalTrueque"))?.hide();
    }
    if (creacion) {
        pj.creacion = null;
        devuelto.push(...devolverMateriales(pj, creacion.materiales));
    }
    pj.calcularCaracteristicas();
    actualizarTodo();
    const cancelado = [trueque ? "tu trueque" : "", creacion ? "tu creación de objeto" : ""].filter(Boolean).join(" y ");
    mostrarPopupInfo("El máster ha cambiado tu ficha", [
        ...(cancelado ? [escaparHtml(`Se ha cancelado ${cancelado}: lo apartado vuelve a tu ficha.`)] : []),
        ...devuelto.map(escaparHtml)
    ]);
}

function aplicarRecompensa(instancia, datos) {
    const exp = cantidadSegura(datos?.exp);
    const cor = cantidadSegura(datos?.cor);
    const desbloqueos = Math.min(20, cantidadSegura(datos?.desbloqueos));
    const pa = Math.min(MAX_PA_PV, cantidadSegura(datos?.pa));
    const pv = Math.min(MAX_PA_PV, cantidadSegura(datos?.pv));
    const objetos = (Array.isArray(datos?.objetos) ? datos.objetos : []).slice(0, MAX_OBJETOS_RECOMPENSA)
        .map(o => { try { return cargarObjeto(o); } catch { return null; } }).filter(Boolean);
    if (!exp && !cor && !desbloqueos && !pa && !pv && !objetos.length) return;
    const antes = leerPersonajeDeInstancia(instancia);
    if (!antes) return;
    const nivelAntes = antes.nivel;
    const lineasPuntos = [];
    conPersonajeDeInstancia(instancia, (p) => {
        if (exp > 0) p.setExp((Number(p.experiencia) || 0) + exp);
        if (cor > 0) anadirCor(p, cor);
        if (desbloqueos > 0) anadirDesbloqueos(p, desbloqueos);
        // Después de la EXP, por si sube de nivel y crece el máximo
        if (pa > 0) {
            const paAntes = Number(p.puntosArte) || 0;
            const maximo = Math.max(paAntes, Number(p.puntosArteMax) || 0);
            p.puntosArte = Math.min(maximo, paAntes + pa);
            lineasPuntos.push(p.puntosArte > paAntes ? `+${p.puntosArte - paAntes} PA: ${paAntes} → ${p.puntosArte}` : "PA ya al máximo");
        }
        if (pv > 0) lineasPuntos.push(...curarAMano(p, pv));
        p.botin.push(...objetos);
    });
    const despues = leerPersonajeDeInstancia(instancia);
    const lineas = [];
    if (exp > 0) lineas.push(`+${exp} EXP`);
    if (despues && despues.nivel > nivelAntes) lineas.push(`¡Sube a nivel ${despues.nivel}!`);
    if (cor > 0) lineas.push(`+${cor} Cor`);
    if (desbloqueos > 0) lineas.push(`+${desbloqueos} desbloqueo${desbloqueos === 1 ? "" : "s"} de arte`);
    lineas.push(...lineasPuntos);
    if (objetos.length) lineas.push(`Botín por recoger: ${objetos.map(o => `${o.nombre} ×${o.cantidad}`).join(", ")}`);
    mostrarPopupInfo(escaparHtml(`${despues?.nombre || "Tu personaje"} recibe una recompensa del máster`), lineas.map(escaparHtml));
    if (objetos.length) abrirBotinDe(instancia);
}

registrarManejador("recompensa", (evento) => {
    if (!esDelMasterDeSala(evento)) return;
    // La pestaña del máster no aplica las recompensas que envía: las de sus personajes ya se aplicaron al enviar
    // (interfazRecompensas.js) y las de los jugadores son para ellos. Sin esto, si el evento le vuelve (o una instancia
    // coincide con la suya), se la llevaba el personaje que tiene en la ficha (leerPersonajeDeInstancia cae en él)
    if (MODO_MASTER && soyMasterDeSala()) return;
    const destinatarios = (Array.isArray(evento.datos?.destinatarios) ? evento.datos.destinatarios : []).slice(0, 50).map(String);
    destinatarios.filter(esDeEstaPestana).forEach(instancia => aplicarRecompensa(instancia, evento.datos));
    // EXP compartida: solo la EXP, a quien no era destinatario
    aplicarExpCompartida((evento.datos?.compartida ?? []).filter(e => !destinatarios.includes(String(e?.instancia))), "recompensa del máster");
});

/* Ventana de botín (#modalBotin) ______________________________________________
 * pj.botin: objetos de la recompensa de un NPC o de un trueque por recoger. Coger (al inventario; lo que no
 * cabe se queda aquí), Guardar en el baúl (solo en la base),
 * Ofrecer a un compañero del grupo conectado (evento "oferta" con coger: true; si no lo coge, se pierde) o
 * Descartar. "Coger todo" mete lo que quepa. Se abre al recibirlo (abrirBotinDe) y desde el menú del inventario.
 * En modo máster puede ser el botín de uno de sus personajes que no está en la ficha (instanciaBotin = "m-<id>"):
 * se lee y se cambia con leerPersonajeDeInstancia / conPersonajeDeInstancia, y lo que ofrece sale en su nombre. */
const listaBotinEl = document.getElementById("listaBotin");
let eleccionBotin = null; // fila que está eligiendo a quién ofrecer
let eleccionUsoBotin = null; // fila que está eligiendo cómo usarse (comer, beber o equipar)

/* Usar directamente un objeto del botín (solo el del personaje de la ficha): comer, beber o equipar, con las mismas
   reglas que desde el inventario (ejecutarUso con la referencia { origen: "botin", indice }; si es el botín de otro
   personaje del máster, usarBotinOtro). null = no se usa así */
function opcionesUsoBotin(objeto, pj = personaje) {
    switch (objeto.tipo) {
        case "comida":
            return [{ accion: "comer", etiqueta: "Comer" + (pj.comidaActiva ? ` (sustituye a ${pj.comidaActiva})` : "") }];
        case "pocion":
            return [{ accion: "beber", etiqueta: "Beber (acción de cabeza)", motivo: motivoNoBeber(pj, objeto) }];
        case "equipo":
            return opcionesEquipar(objeto, "botin", pj);
        default:
            return null;
    }
}
function botonUsarBotin(objeto, pj) {
    const opciones = opcionesUsoBotin(objeto, pj);
    if (!opciones) return "";
    const titulo = objeto.tipo === "comida" ? "Comer" : objeto.tipo === "pocion" ? "Beber" : "Equipar";
    // El de otro personaje del máster se usa sobre él aunque no esté en la ficha (usarBotinOtro), también en lectura
    const motivo = pj === personaje && lectura ? "En la ficha de un jugador no se puede"
        : !opciones.some(o => !o.motivo) ? opciones[0]?.motivo || "No se puede usar ahora" : "";
    return botonObjeto("usarBotin", "usar", motivo || `${titulo}…`, Boolean(motivo));
}
let instanciaBotin = null; // null = el personaje de la ficha

const pjBotin = () => leerPersonajeDeInstancia(instanciaBotin);
/* Aplica un cambio al personaje del botín y lo guarda (el de la ficha repinta con actualizarTodo) */
const conPjBotin = (fn) => conPersonajeDeInstancia(instanciaBotin, fn);

/* Compañeros de grupo conectados a los que se puede ofrecer (no este mismo personaje) */
const companerosBotin = () => (getGrupoSala(instanciaBotin ?? undefined)?.miembros ?? []).filter(m => !esDeEstaPestana(m.instancia));

function pintarBotin() {
    const pj = pjBotin();
    const botin = pj.botin ?? [];
    // El aviso del sistema dura hasta que no queda botín por recoger
    if (!botin.length && pj.alertaSistemaBotin) {
        if (pj === personaje) personaje.alertaSistemaBotin = false;
        else conPjBotin(p => { p.alertaSistemaBotin = false; });
    }
    const otro = pj !== personaje;
    document.getElementById("modalBotin").classList.toggle("botin-otro", otro);
    document.getElementById("avisoUnderworldBotin").hidden = !(botin.length && pj.alertaSistemaBotin);
    document.getElementById("modalBotinLabel").firstChild.textContent = otro ? `Botín de ${pj.nombre || "Sin nombre"} ` : "Botín ";
    document.getElementById("contadorBotin").textContent = `(${botin.length})`;
    document.getElementById("btnCogerTodoBotin").disabled = !botin.length;
    const companeros = companerosBotin();
    pintarLista(listaBotinEl, botin.length ? botin.map((objeto, i) => {
        const tipoInfo = TIPOS_OBJETO[objeto.tipo];
        const cabe = cabenEnInventario(pj, objeto) > 0;
        const eleccion = eleccionBotin === i ? `<div class="objeto-eleccion">
            ${companeros.map(m => `<button type="button" class="btn-eleccion" data-accion="ofrecerA" data-instancia="${escaparHtml(m.instancia)}">Ofrecer a ${escaparHtml(m.nombre || "Sin nombre")}</button>`).join("")}
            <button type="button" class="btn-eleccion cancelar" data-accion="cancelar">Cancelar</button></div>`
            : eleccionUsoBotin === i ? htmlEleccion(opcionesUsoBotin(objeto, pj) ?? []) : "";
        return `<div class="fila-objeto" data-index="${i}">
            <span class="objeto-icono" title="${tipoInfo.etiqueta}">${iconoSao(iconoObjeto(objeto))}</span>
            <div class="objeto-info">
                <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span><span class="objeto-cantidad">×${objeto.cantidad}</span></div>
                <div class="objeto-detalle">${tipoInfo.etiqueta} · ${escaparHtml(detalleObjeto(objeto))}</div>
                ${objeto.descripcion ? `<div class="objeto-descripcion">${escaparHtml(objeto.descripcion)}</div>` : ""}
            </div>
            <div class="objeto-acciones">
                ${botonUsarBotin(objeto, pj)}
                ${botonObjeto("coger", "inventario", cabe ? "Coger (al inventario)" : "No cabe en el inventario", !cabe)}
                ${botonCinturon(objeto, true, pj)}
                ${pj.esNpc ? "" : botonObjeto("baul", "baul", baulAccesible(pj) ? "Guardar en el baúl" : MOTIVOS_ZONA.baul, !baulAccesible(pj))}
                ${botonObjeto("ofrecer", "amigos", companeros.length ? "Ofrecer a un compañero del grupo" : "No tienes compañeros de grupo conectados", !companeros.length)}
                ${botonObjeto("descartar", "descartar", "Descartar")}
            </div>
            ${eleccion}
        </div>`;
    }).join("") : `<p class="lista-vacia">No tienes botín por recoger.</p>`);
}

/* Comer, beber o equipar desde el botín de otro personaje del máster (instanciaBotin), sin abrir su ficha: las mismas
   funciones de objetos.js sobre él (conPersonajeDeInstancia). Gasta sus acciones; si no le quedan, se pregunta antes de
   hacerlo igualmente. La embriaguez se tira con la suya. Lo que comparte la sala sale en su nombre. */
async function usarBotinOtro(indice, opcion) {
    const instancia = instanciaBotin;
    const pj = pjBotin();
    const objeto = pj.botin?.[indice];
    if (!objeto) return;
    const nombre = String(pj.nombre ?? "").trim() || "Alguien";
    const como = { instancia, personaje: nombre };
    const categoria = opcion.accion === "equipar" ? "equipo" : "objeto";
    let fallo = null;
    let resultado;

    if (opcion.accion === "equipar" && opcion.intercambio) {
        // Zona segura o base: sin acciones; lo quitado vuelve a su botín
        const plan = planIntercambio(pj, "botin", indice, opcion.destino);
        if (plan.motivo) return mostrarPopupInfo(escaparHtml(`No se puede: ${objeto.nombre}`), [escaparHtml(plan.motivo)]);
        const nombreRanura = (r) => nombreDeEquipo(equipoEnRanura(pj, r));
        if (plan.quitar.some(r => r !== plan.ranura) || plan.alBaul.length) {
            const texto = [
                `Para equipar ${objeto.nombre}, ${nombre} se quita: ${plan.quitar.map(nombreRanura).join(", ")}. Va${plan.quitar.length === 1 ? "" : "n"} al botín.`,
                plan.alBaul.length ? `Al baúl: ${plan.alBaul.map(nombreRanura).join(", ")}.` : ""
            ].filter(Boolean).join(" ");
            if (!(await confirmarSao({ titulo: "Equipar", texto }))) return;
        }
        resultado = conPersonajeDeInstancia(instancia, p => equiparIntercambiando(p, "botin", indice, opcion.destino));
    } else {
        const ref = { origen: "botin", indice };
        let sinAcciones = false;
        let forzar = false;
        const gastarDe = (p) => (partes) => {
            const ok = partes === "todas" ? gastarTodas(p) : gastarVarias(p, partes);
            if (!ok && !forzar) { sinAcciones = true; return false; }
            fallo = tirarFalloEmbriaguez(p, categoria);
            return !fallo;
        };
        const usar = (p) => {
            switch (opcion.accion) {
                case "comer":
                    // Comer no gasta acciones: la embriaguez se tira aparte
                    fallo = tirarFalloEmbriaguez(p, categoria);
                    if (fallo) return { ok: false, resumen: [] };
                    return comer(p, ref);
                case "beber": return beberPocion(p, ref, gastarDe(p));
                case "equipar": return equipar(p, ref, opcion.mano, gastarDe(p));
                default: return null;
            }
        };
        resultado = conPersonajeDeInstancia(instancia, usar);
        if (sinAcciones) {
            const motivo = estaIncapacitado(pj) ? `${nombre} no puede actuar (paralizado o dormido).` : `A ${nombre} no le quedan acciones para hacerlo.`;
            if (!(await confirmarSao({ titulo: objeto.nombre, texto: `${motivo} ¿Hacerlo igualmente?` }))) return;
            forzar = true;
            resultado = conPersonajeDeInstancia(instancia, usar);
        }
    }
    if (!resultado) return;
    if (fallo) {
        reproducir("mensaje");
        emitirEvento("borracho", {
            titulo: `${nombre} ha hecho algo absurdo`,
            subtitulo: `Embriaguez · intentaba: ${{ comer: "Comer", beber: "Beber", equipar: "Equipar" }[opcion.accion]} ${objeto.nombre}`,
            lineas: [fallo.mensaje, `${Math.round(fallo.probabilidad * 100)} % de fallar (bajo 0: ${fallo.habilidades.join(", ")})`]
        }, como);
        return;
    }
    if (!resultado.resumen?.length) return;
    if (resultado.ok && opcion.accion === "comer" && objeto.modificadores?.length) resultado.resumen.splice(1, 0, textoModificadores(objeto.modificadores));
    const subtitulo = resultado.ok ? SUBTITULOS_USO_COMPARTIDO[opcion.accion] : null;
    if (subtitulo) emitirEvento("objeto", { titulo: `${nombre}: ${objeto.nombre}`, subtitulo, lineas: resultado.resumen }, como);
    else mostrarPopupInfo(escaparHtml(resultado.ok ? `${nombre}: ${objeto.nombre}` : `No se puede: ${objeto.nombre}`), resultado.resumen.map(escaparHtml));
}

/* Abre la ventana (si hay otra a la vista, cuando se cierre) */
function abrirBotin() {
    eleccionBotin = null;
    const ventana = document.getElementById("modalBotin");
    if (ventana.classList.contains("show")) {
        pintarBotin();
        return;
    }
    const otra = document.querySelector(".modal.show");
    if (otra) {
        otra.addEventListener("hidden.bs.modal", () => setTimeout(abrirBotin, 50), { once: true });
        return;
    }
    bootstrap.Modal.getOrCreateInstance(ventana).show();
}

/** El personaje de esa instancia ha recibido botín: se le abre su ventana (en modo máster, también si no está en
 *  la ficha) */
function abrirBotinDe(instancia) {
    const id = idDeInstancia(instancia);
    setTimeout(() => {
        const destino = esElDeLaFicha(id) ? null : instancia;
        // Ya abierta: si es la de ese personaje se repinta; si es la de otro, se abrirá la suya al cerrarla
        if (document.getElementById("modalBotin").classList.contains("show")) {
            if (instanciaBotin === destino) pintarBotin();
            else document.getElementById("modalBotin").addEventListener("hidden.bs.modal", () => abrirBotinDe(instancia), { once: true });
            return;
        }
        instanciaBotin = destino;
        abrirBotin();
    }, 600);
}

/* Mete en el inventario lo que quepa de un objeto del botín; lo que no, se queda */
function cogerDelBotin(pj, indice) {
    const objeto = pj.botin[indice];
    if (!objeto) return 0;
    const resto = anadirAInventario(pj, objeto);
    const cogidos = objeto.cantidad - resto;
    if (resto > 0) objeto.cantidad = resto;
    else pj.botin.splice(indice, 1);
    return cogidos;
}

/* Cerrar el botín con objetos sin recoger: se pregunta y, si se acepta, se pierden. confirmarSao oculta el botín
   (data-hacia-hija) y vuelve a abrirlo al responder; si se aceptó, se cierra entonces */
let cerrandoBotin = false;
let cerrarBotinAlVolver = false;
function avisarAlCerrarBotin() {
    const modal = document.getElementById("modalBotin");
    modal.addEventListener("hide.bs.modal", (e) => {
        if (cerrandoBotin) { cerrandoBotin = false; return; }
        if (modal.dataset.haciaHija || !(pjBotin()?.botin?.length)) return;
        // Mirando la ficha de un jugador (modo lectura): su botín no se toca
        if (lectura && !instanciaBotin) return;
        e.preventDefault();
        const n = pjBotin().botin.length;
        confirmarSao({ titulo: "Botín sin recoger", texto: `Queda${n === 1 ? "" : "n"} ${n} objeto${n === 1 ? "" : "s"} en el botín. Si cierras, se pierde${n === 1 ? "" : "n"}. ¿Cerrar igualmente?` })
            .then(ok => {
                if (!ok) return;
                conPjBotin(pj => { pj.botin = []; pj.alertaSistemaBotin = false; });
                cerrarBotinAlVolver = true;
            });
    });
    modal.addEventListener("shown.bs.modal", () => {
        if (!cerrarBotinAlVolver) return;
        cerrarBotinAlVolver = false;
        cerrandoBotin = true;
        bootstrap.Modal.getInstance(modal)?.hide();
    });
}

function inicializarBotin() {
    avisarAlCerrarBotin();
    listaBotinEl.addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        const indice = Number(boton?.closest(".fila-objeto")?.dataset.index);
        const objeto = pjBotin().botin[indice];
        if (!boton || boton.disabled || !objeto) return;
        reproducir("click");
        const accion = boton.dataset.accion;
        if (accion === "coger") {
            if (!conPjBotin(pj => cogerDelBotin(pj, indice))) mostrarPopupInfo("No cabe", ["Libera un hueco del inventario."]);
        } else if (accion === "cinturon") {
            // Como coger: no gasta acciones; lo que no cabe se queda en el botín
            conPjBotin(pj => {
                const fila = pj.botin[indice];
                if (!fila) return;
                const resto = anadirACinturon(pj, fila);
                if (resto > 0) fila.cantidad = resto;
                else pj.botin.splice(indice, 1);
            });
        } else if (accion === "baul") {
            conPjBotin(pj => {
                if (!baulAccesible(pj) || !pj.botin[indice]) return;
                anadirABaul(pj, pj.botin[indice]);
                pj.botin.splice(indice, 1);
            });
        } else if (accion === "usarBotin") {
            eleccionUsoBotin = eleccionUsoBotin === indice ? null : indice;
            eleccionBotin = null;
        } else if (accion === "elegir") {
            const pj = pjBotin();
            const opcion = (opcionesUsoBotin(objeto, pj) ?? [])[Number(boton.dataset.opcion)];
            eleccionUsoBotin = null;
            if (opcion && !opcion.motivo) {
                if (pj !== personaje) await usarBotinOtro(indice, opcion);
                else if (!lectura) await ejecutarUso({ origen: "botin", indice }, opcion);
            }
        } else if (accion === "ofrecer") {
            eleccionBotin = eleccionBotin === indice ? null : indice;
            eleccionUsoBotin = null;
        } else if (accion === "cancelar") {
            eleccionBotin = null;
            eleccionUsoBotin = null;
        } else if (accion === "ofrecerA") {
            const destino = companerosBotin().find(m => m.instancia === boton.dataset.instancia);
            if (!destino) return;
            eleccionBotin = null;
            const nombre = String(pjBotin().nombre ?? "").trim() || "Alguien";
            const como = instanciaBotin ? { instancia: instanciaBotin, personaje: nombre } : {};
            conPjBotin(pj => { pj.botin.splice(indice, 1); });
            emitirEvento("oferta", {
                titulo: `${nombre} ofrece ${objeto.nombre} ×${objeto.cantidad}`,
                subtitulo: `Botín · para ${destino.nombre || "un compañero"}`,
                lineas: ["Si no lo coges o no te cabe en el inventario, se pierde."],
                para: destino.instancia,
                objeto,
                coger: true
            }, como);
        } else if (accion === "descartar") {
            if (!(await confirmarSao({ titulo: "Descartar botín", texto: `¿Descartar ${objeto.nombre} ×${objeto.cantidad}?` }))) return;
            conPjBotin(pj => {
                const i = pj.botin.findIndex(o => JSON.stringify(o) === JSON.stringify(objeto));
                if (i >= 0) pj.botin.splice(i, 1);
            });
        }
        pintarBotin();
        actualizarTodo();
    });
    document.getElementById("btnCogerTodoBotin").addEventListener("click", () => {
        reproducir("click");
        const queda = conPjBotin(pj => {
            for (let i = pj.botin.length - 1; i >= 0; i--) cogerDelBotin(pj, i);
            return pj.botin.length;
        });
        if (queda) mostrarPopupInfo("Botín", ["No cabe todo: lo que queda sigue en el botín."]);
        pintarBotin();
        actualizarTodo();
    });
    const ventana = document.getElementById("modalBotin");
    ventana.addEventListener("show.bs.modal", () => { eleccionBotin = null; eleccionUsoBotin = null; pintarBotin(); });
    // Al cerrarse vuelve a ser la del personaje de la ficha (la que abre el menú del inventario)
    ventana.addEventListener("hidden.bs.modal", () => { instanciaBotin = null; });
}

let sincronizarExpMuerteNpc = null;

function inicializarMuerteNpc() {
    const modalEl = document.getElementById("modalMuerteNpc");
    // Estilo SAO: "EXP para" como rejilla (sin iconos), sincronizada al rellenarla en abrirMuerteNpc
    prepararFormularioSao(document.getElementById("formMuerteNpc"));
    sincronizarExpMuerteNpc = crearRejilla(document.getElementById("selectExpMuerteNpc"));
    document.getElementById("selectExpMuerteNpc").addEventListener("change", pintarMitadMuerteNpc);
    document.getElementById("formMuerteNpc").addEventListener("submit", (e) => e.preventDefault());
    modalEl.addEventListener("hidden.bs.modal", () => {
        muerteNpcAbierta = null;
        muertePjAbierta = null;
        setTimeout(siguienteMuerte, 300);
    });
    document.getElementById("btnDerrotarNpc").addEventListener("click", () => {
        reproducir("click");
        abrirMuerteNpc(personaje.idPersonaje, null);
    });
    document.getElementById("btnAceptarMuerteNpc").addEventListener("click", () => {
        if (muertePjAbierta) return aceptarMuertePersonaje();
        const datos = muerteNpcAbierta;
        const pj = npcPorId(datos?.id);
        if (!pj) return;
        reproducir("click");
        const deFuego = Boolean(datos.atacante?.armaFuego);
        const deMagia = Boolean(datos.atacante?.magia);
        const pesadilla = esPesadilla(pj);
        const instancia = deFuego || pesadilla ? "" : deMagia ? datos.atacante.instancia : document.getElementById("selectExpMuerteNpc").value;
        const para = candidatosExp().find(p => p.instancia === instancia) ?? null;
        const reparto = pesadilla ? {
            // Pesadilla: no da nada ni alerta al sistema
            nombre: pj.nombre || "Sin nombre", exp: 0, cor: 0, objetos: [], objetosClave: [], para: null, companeros: [], pesadilla: true
        } : deFuego ? {
            // Último golpe con arma de fuego: se anuncia la derrota, pero no se reparte nada
            nombre: pj.nombre || "Sin nombre", exp: 0, cor: 0, objetos: [], objetosClave: [], para: null, companeros: [], armaFuego: true
        } : deMagia ? {
            // Último golpe de magia: no se reparte nada; quien lo dio (para), +2 de alerta del sistema
            nombre: pj.nombre || "Sin nombre", exp: 0, cor: 0, objetos: [], objetosClave: [], para, companeros: [], magia: true
        } : {
            nombre: pj.nombre || "Sin nombre",
            exp: pj.npc.expRecompensa,
            cor: pj.npc.recompensa.cor,
            objetos: structuredClone(pj.npc.recompensa.objetos),
            objetosClave: structuredClone(pj.npc.recompensa.objetosClave),
            para,
            companeros: para ? companerosExp(instancia) : [],
            alertaSistema: conUnderworldActivo(para),
            pisoNpc: pisoDeNpc(pj)
        };
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        const motivo = retirarNpcMuerto(datos.id);
        // Si no se puede quitar no se reparte nada (así no se da dos veces al volver a derrotarlo)
        if (motivo) {
            mostrarPopupInfo("No se puede derrotar", [escaparHtml(`${motivo}: ${reparto.nombre} queda a 0 PV. Añade otro personaje a la sesión y vuelve a derrotarlo.`)]);
            return;
        }
        repartirDerrota(reparto);
    });
}

/* Muerte de personajes ______________________________________________________
 * Un personaje (no un NPC, que tiene su ventana de muerte) que empieza turno a 0 PV o menos en zona no segura no lo
 * empieza: sale la pantalla #pantallaMuerte (You_are_dead.svg). Al pulsarla se emite "muertePersonaje" a la sala
 * (con quién dio el último golpe, personaje.ultimoGolpe) y sale de su grupo y de la sala; la ficha se queda en
 * pantalla y puede volver a entrar. En modo máster sale de la sesión (retirarPersonajeMuerto) y sigue guardado.
 * Varias muertes a la vez (personajes del máster con la misma iniciativa) se muestran una detrás de otra. */
const pantallaMuerteEl = document.getElementById("pantallaMuerte");
const muertesPendientes = []; // instancias por mostrar (null = el personaje de la ficha)

/** ¿Muere al empezar turno? (solo personajes; los NPC tienen su propia muerte) */
const muereAlEmpezarTurno = (pj) => !pj.esNpc && pj.vida <= 0;

function mostrarMuerte(instancia = null) {
    if (muertesPendientes.includes(instancia)) return;
    muertesPendientes.push(instancia);
    if (pantallaMuerteEl.hidden) pintarMuerte();
}

function pintarMuerte() {
    if (!muertesPendientes.length) return;
    const pj = leerPersonajeDeInstancia(muertesPendientes[0]);
    document.getElementById("nombreMuerte").textContent = String(pj.nombre ?? "").trim() || "Sin nombre";
    pantallaMuerteEl.hidden = false;
    reproducir("muerte");
    document.getElementById("btnMuerte").focus();
}

async function alPulsarMuerte() {
    if (!muertesPendientes.length) return;
    const instancia = muertesPendientes.shift();
    pantallaMuerteEl.hidden = true;
    reproducir("click");
    try {
        await morirPersonaje(instancia);
    } catch (error) {
        console.warn("Error al morir", error);
    }
    if (muertesPendientes.length) pintarMuerte();
}

async function morirPersonaje(instanciaMuerte) {
    const idMaster = idDeInstancia(instanciaMuerte);
    const pj = leerPersonajeDeInstancia(instanciaMuerte);
    const nombre = String(pj.nombre ?? "").trim() || "Sin nombre";
    const instancia = MODO_MASTER ? `m-${idMaster ?? pj.idPersonaje}` : instanciaEmisora();
    const enSala = Boolean(getEstadoOnline().sala);
    const ultimo = pj.ultimoGolpe;
    const sinReparto = ultimo?.armaFuego ? " (arma de fuego: nadie recibe nada)" : ultimo?.magia ? " (magia: nadie recibe nada)" : "";
    const lineas = [ultimo?.nombre ? `Último golpe: ${ultimo.nombre}${sinReparto}` : "Último golpe: nadie"];
    if (enSala) lineas.push(MODO_MASTER ? "Sale de su grupo y de la sesión." : "Sale de su grupo y de la sala.");
    // Se espera a que salga el aviso antes de dejar la sala (si no, podría no llegar)
    await emitirEventoYEsperar("muertePersonaje", {
        titulo: `${nombre} ha muerto`,
        subtitulo: "Muerte",
        lineas,
        sonido: "muerte",
        victima: instancia,
        ultimoGolpe: ultimo,
        // Copia de lo que llevaba: el máster decide quién la recibe (no lo pierde)
        restos: restosDe(pj)
    }, MODO_MASTER ? { instancia, personaje: nombre } : {});
    // Los del máster: su pestaña no recibe sus propios eventos, la ventana se abre aquí
    if (MODO_MASTER && enSala) abrirMuertePersonaje(cargarDatosMuerte({ victima: instancia, ultimoGolpe: ultimo, restos: restosDe(pj) }, nombre));
    if (MODO_MASTER) {
        const motivo = await retirarPersonajeMuerto(idMaster ?? pj.idPersonaje);
        if (motivo) mostrarPopupInfo("Sigue en la sesión", [escaparHtml(`${nombre}: ${motivo}. Ha salido de su grupo.`)]);
    } else if (enSala) {
        await salirPorMuerte();
        mostrarPopupInfo("Has muerto", ["Has salido de la sala y de tu grupo. Tu ficha sigue aquí: puedes volver a entrar."]);
    }
}

function inicializarMuerte() {
    document.getElementById("btnMuerte").addEventListener("click", alPulsarMuerte);
    // NPC neutral (ficha, bajo Comportamiento en combate): lo marca el máster; lo quita un golpe de un personaje
    prepararFormularioSao(document.getElementById("fichaNeutralNpc"));
    document.getElementById("npcNeutral").addEventListener("change", (e) => {
        if (!personaje.esNpc || esPesadilla(personaje)) return; // una pesadilla no puede ser neutral
        personaje.neutral = e.target.checked;
        actualizarTodo();
    });
    // NPC que no se deja convencer con Carisma ni con instrumentos (recibirConvencer)
    document.getElementById("npcNoConvencible").addEventListener("change", (e) => {
        if (!personaje.esNpc) return;
        personaje.noConvencible = e.target.checked;
        actualizarTodo();
    });
}

/* Notoriedad y alerta del sistema ____________________________________________
 * Notoriedad (personaje.notoriedad): +1 por cada golpe que deja a un jugador de fuera de tu grupo por debajo del 50 %
 * de su vida (lo detecta la víctima al recibirlo y lo avisa con el evento privado "notoriedad"); +3 al matar a un
 * jugador (a quien elige el máster en la ventana de muerte, alDerrota). Franja verde con 0 y naranja con más.
 * Alerta del sistema (personaje.alertaSistema, oculta): +1 al matar a un NPC o a un jugador con las habilidades del
 * Underworld activadas (alDerrota). El máster cambia las dos desde la ventana de la sala (evento "ajusteNotoriedad"). */

/** ¿El golpe viene de un personaje (no de un NPC)? Por el registro de la sala o, en modo máster, por su ficha */
function golpeDePersonaje(origen) {
    if (!origen?.instancia) return false;
    const entrada = getTodosPersonajesSala().find(p => p.instancia === origen.instancia);
    if (entrada) return !entrada.npc || entrada.mascota; // la notoriedad de una mascota va a su dueño
    if (MODO_MASTER && origen.instancia.startsWith("m-")) {
        const pj = npcPorId(origen.instancia.slice(2));
        return Boolean(pj) && !pj.esNpc;
    }
    return false;
}

/* ¿El golpe lo ha dado una pesadilla? (registro de la sala o, en modo máster, uno de sus personajes) */
function golpeDePesadilla(origen) {
    if (!origen?.instancia) return false;
    const entrada = getTodosPersonajesSala().find(p => p.instancia === origen.instancia);
    if (entrada) return Boolean(entrada.pesadilla);
    if (MODO_MASTER && origen.instancia.startsWith("m-")) {
        const pj = npcPorId(origen.instancia.slice(2));
        return Boolean(pj) && esPesadilla(pj);
    }
    return false;
}

/* +1 de notoriedad al personaje de esta pestaña de esa instancia (atacante) por dejar a la víctima bajo el 50 % */
function sumarNotoriedad(para, victima) {
    // Lo que hace una mascota lo gana su dueño (el personaje de esta pestaña)
    if (!MODO_MASTER && para?.startsWith("p-")) para = getInstancia();
    const pj = leerPersonajeDeInstancia(para);
    if (!pj || pj.esNpc) return;
    conPersonajeDeInstancia(para, p => { p.notoriedad = (Number(p.notoriedad) || 0) + 1; });
    mostrarPopupInfo(escaparHtml(`${pj.nombre || "Tu personaje"}: notoriedad +1`),
        [escaparHtml(`Has dejado a ${victima || "alguien"} por debajo de la mitad de su vida. Notoriedad: ${(Number(pj.notoriedad) || 0) + 1}.`)]);
}

registrarManejador("notoriedad", (evento) => {
    const d = evento.datos ?? {};
    if (d.puntos !== 1) return; // solo el punto del 50 %: el resto lo da el máster
    sumarNotoriedad(d.para, String(evento.personaje ?? "").trim());
});

registrarManejador("ajusteNotoriedad", (evento) => {
    const sala = getEstadoOnline().sala;
    if (!sala || evento.jugador !== sala.master) return; // solo el máster de la sala
    const d = evento.datos ?? {};
    const campo = d.campo === "alerta" ? "alertaSistema" : d.campo === "notoriedad" ? "notoriedad" : null;
    const cambio = Math.sign(Number(d.cambio) || 0);
    if (!campo || !cambio) return;
    const valor = conPersonajeDeInstancia(d.para, p => {
        p[campo] = Math.max(0, (Number(p[campo]) || 0) + cambio);
        return p[campo];
    });
    // La alerta es oculta: el jugador no se entera
    if (campo === "notoriedad" && valor !== undefined) {
        const pj = leerPersonajeDeInstancia(d.para);
        mostrarPopupInfo("Notoriedad", [escaparHtml(`El máster ha cambiado la notoriedad de ${pj?.nombre || "tu personaje"}: ahora ${valor}.`)]);
    }
});

/* Turno ___________________________________________________________________
   Pulsar Play en zona no segura apunta la hora (turnos: idPersonaje → ms) y se publica al momento (grupo y
   máster). Parpadea el fondo del HUD (.en-turno) del personaje con el turno más reciente de los que ves: tu grupo
   (o tú solo); el máster, todos. Quien tenga la misma iniciativa que quien pulsa Play, en cualquier lugar de la
   sala, empieza a la vez, con la misma hora, si está en zona no segura: Play envía el evento sin pop-up turnoSala
   a todas las pestañas (alTurnoSala; los personajes del máster que no están en la ficha, alIniciarTurno de
   interfazMaster.js). Quien empieza así no lo vuelve a enviar.
   No se guarda en la ficha: es solo de la partida en curso. */
const turnos = new Map();
const turnoDe = (id) => turnos.get(id) || 0;
const mismaIniciativa = (a, b) => Math.round((Number(a) || 0) * 10) === Math.round((Number(b) || 0) * 10);

/* ¿Parpadea el HUD? Tu turno es el más reciente de tu grupo (o estás solo y lo has empezado) */
let ultimoTurnoVisto = 0; // si quien tenía el turno pasa a zona segura, los anteriores no vuelven a parpadear
function enTurnoPropio() {
    const propio = turnoDe(personaje.idPersonaje);
    const otros = (getGrupoSala()?.miembros ?? []).filter(m => m.instancia !== getInstancia()).map(m => m.turno || 0);
    ultimoTurnoVisto = Math.max(ultimoTurnoVisto, propio, ...otros);
    return propio > 0 && propio >= ultimoTurnoVisto;
}

function actualizarBrilloTurno() {
    const hud = document.querySelector(".sao-bar-wrapper");
    hud?.classList.toggle("en-turno", MODO_MASTER ? estaEnTurnoMaster() : enTurnoPropio());
}

/* Empieza el turno del personaje de la ficha a esa hora (Play, o a la vez que otro con su misma iniciativa) */
function marcarTurno(turno) {
    turnos.set(personaje.idPersonaje, turno);
    avisarTurno(turno, personaje.idPersonaje);
    verTurnoSala(turno); // tu turno apaga el de los jefes de la cabecera (el tuyo no te llega como evento)
    actualizarBrilloTurno();
}

/* El turno de tus compañeros cambia el parpadeo */
function comprobarTurnoGrupo() {
    actualizarBrilloTurno();
}

/* Play en zona no segura: avisa a toda la sala (sin pop-up) para que empiecen a la vez los de la misma iniciativa.
   Lleva las instancias que han empezado con esta hora en esta pestaña (instancias): así los demás saben de quién es
   el turno sin que se escriba en el grupo ni en los estados. Un oculto no provoca el turno de nadie: su turno sale
   en un turnoTambien (avisarTurno de interfazOnline.js) */
function enviarTurnoSala(hora) {
    if (!getEstadoOnline().sala || estaOcultoEnSala(personaje.nombre)) return;
    emitirPrivado("turnoSala", { para: PARA_TODOS, turno: hora, iniciativa: personaje.iniciativa, nombre: personaje.nombre,
        instancias: tomarTurnosPorAnunciar(hora) })
        .catch(error => console.warn("No se pudo avisar del turno a la sala:", error));
}

/* Alguien de la sala ha pulsado Play: si el personaje de la ficha tiene su misma iniciativa y está en zona no
   segura, empieza a la vez (en modo máster, también sus otros personajes de la sesión) */
function alTurnoSala(evento) {
    const { turno, iniciativa, nombre } = evento.datos ?? {};
    const hora = Math.trunc(Number(turno) || 0);
    if (!hora) return;
    const quien = String(nombre ?? "").slice(0, 60) || "otro personaje";
    apuntarTurnosDeEvento(evento); // de quién es el turno (grupo, cabecera del máster, NPC y jefes)
    // Aunque no sea de tu grupo, su turno apaga los anteriores (el tuyo y los de tus compañeros)
    ultimoTurnoVisto = Math.max(ultimoTurnoVisto, hora);
    verTurnoSala(hora);
    if (MODO_MASTER) alIniciarTurnoMaster(hora, iniciativa, quien);
    empezarTurnoOtroLocal(hora, iniciativa);
    if (lectura || personaje.zona !== "noSegura" || turnoDe(personaje.idPersonaje) === hora
        || !mismaIniciativa(iniciativa, personaje.iniciativa) || estaOcultoEnSala(personaje.nombre)) {
        actualizarBrilloTurno();
        return;
    }
    if (muereAlEmpezarTurno(personaje)) {
        actualizarBrilloTurno();
        mostrarMuerte(null);
        return;
    }
    const resumen = iniciarTurno(personaje);
    turnos.set(personaje.idPersonaje, hora);
    actualizarTodo();
    marcarTurno(hora);
    mostrarPopupInfo("Inicio de turno", [
        `Empiezas a la vez que ${escaparHtml(quien)} (misma iniciativa).`,
        ...resumen.map(escaparHtml)
    ]);
}
registrarManejador("turnoSala", alTurnoSala);

/* Mascotas: el otro personaje de esta pestaña (el dueño con la mascota en la ficha, o la mascota invocada) también
   empieza a la vez si tiene la misma iniciativa y está en zona no segura (los pop-ups propios no llegan) */
function empezarTurnoOtroLocal(hora, iniciativa) {
    if (MODO_MASTER || lectura) return;
    const instancia = viendoMascota() ? getInstancia() : datosMascotaParaSala()?.instancia;
    if (!instancia) return;
    const pj = leerPersonajeDeInstancia(instancia);
    if (!pj || pj === personaje || pj.zona !== "noSegura" || turnoDe(pj.idPersonaje) === hora
        || !mismaIniciativa(iniciativa, pj.iniciativa) || muereAlEmpezarTurno(pj)) return;
    conPersonajeDeInstancia(instancia, p => iniciarTurno(p));
    turnos.set(pj.idPersonaje, hora);
    avisarTurno(hora, pj.idPersonaje);
}

/* Modo lectura (modo máster) _________________________________________________
   El máster mira la ficha de un personaje de un jugador: se carga en la ficha tal y como estaba al pulsarla
   (o la última copia guardada si no está conectado) y no se puede cambiar nada. Se puede navegar por menús
   y ventanas para verlo todo. No se guarda en el almacén del máster, no se publica nada en la sala ni se emiten
   pop-ups. Se sale pulsando uno de sus personajes en la cabecera (abrirFichaMaster). */
let lectura = null; // { jugador, id, nombre, actualizado (ms), aviso }, o null
setBloqueoEmision(() => Boolean(lectura));

/* Pulsables que sí funcionan en modo lectura (navegar, cerrar ventanas, la cabecera del máster) */
const PERMITIDOS_LECTURA = [
    "#hudMaster", "#hudGrupo", "#avisoLectura", "#nombre", "[data-bs-dismiss]", ".btn-modal-sao.cancelar", "summary",
    "#contenedor-popups-dados", "#panelDebug", "#btnInventario", "#btnSocial", "#btnArtes", "#btnOpciones",
    ".navegador-paginas", "#listaArtesPasivas", "#btnSoloModsPropios",
    // Compendio de objetos: añadir los objetos del jugador no cambia su ficha (dar y editar salen desactivados)
    "#modalCompendioObjetos", ".btn-al-compendio", "#btnAbrirCompendioObjetos",
    // Añadir sus artes al catálogo de la sala (botonAlCatalogo)
    ".btn-al-catalogo",
    // Trueque y botín de uno de los personajes del máster que no es la ficha que mira (interfazTrueque.js, pintarBotin)
    "#modalTrueque", "#modalBotin.botin-otro",
    // Abrir el cinturón desde su tarjeta solo para mirarlo (sus botones siguen bloqueados)
    ".accesorio-icono.abre-cinturon",
    // Muerte de uno de sus personajes (interfaz.js, bloque "Muerte de personajes")
    "#pantallaMuerte",
    // Pestaña de los jefes de la sala en la cabecera (interfazOnline.js, actualizarHudJefes)
    "#hudJefes .hud-grupo-pestana",
    // Ventanas del máster (magia, ambiente, creación, historial; y el formulario de objetos o de artes abierto desde
    // ellas sobre un personaje falso): resolver lo que piden los jugadores no cambia la ficha que mira
    ".ventana-master", "#modalConfirmar",
    // Configuración del navegador (volúmenes y nombres de la cabecera): no toca la ficha
    "#modalConfiguracion"
].join(", ");
/* Opciones de los menús de la silueta que cambian algo (las demás solo abren ventanas para mirar) */
const OPCIONES_BLOQUEADAS_LECTURA = new Set([
    "cargar", "guardar", "nueva", "guardarNube", "cargarNube", "anadirAmigo", "crearGrupo", "invitarGrupo", "salirGrupo", "trueque",
    "exportarMaster", "importarMaster"
]);

let ultimoAvisoLectura = 0;
function avisarLectura() {
    if (Date.now() - ultimoAvisoLectura < 3000) return;
    ultimoAvisoLectura = Date.now();
    mostrarPopupInfo("Solo lectura", [`Es la ficha de ${escaparHtml(lectura?.nombre || "un jugador")}: no se puede cambiar nada.`]);
}

/* Bloquea clics (y arrastrar) en todo lo que no sea navegar. Se avisa solo si lo pulsado parece pulsable. */
function bloquearEnLectura(e) {
    if (!lectura || !(e.target instanceof Element)) return;
    const objetivo = e.target;
    const opcion = objetivo.closest(".opcion-menu-sao");
    if (opcion ? !OPCIONES_BLOQUEADAS_LECTURA.has(opcion.dataset.clave) : objetivo.closest(PERMITIDOS_LECTURA)) return;
    if (objetivo.classList.contains("modal")) return; // fondo de una ventana: la cierra
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (e.type === "click" && (objetivo.closest("button, a, label, [data-accion], [role='button']")
        || getComputedStyle(objetivo).cursor === "pointer")) avisarLectura();
}
document.addEventListener("click", bloquearEnLectura, true);
// Arrastrar (vida, ordenar listas) también cambia la ficha
for (const tipo of ["pointerdown", "mousedown", "touchstart", "dblclick"]) {
    document.addEventListener(tipo, (e) => {
        if (lectura && e.target instanceof Element && e.target.closest("#sao-hp-track, #hpBarrasJefe, #sao-exp-track, .lista-objetos")) {
            e.stopPropagation();
            e.stopImmediatePropagation();
        }
    }, { capture: true, passive: true });
}

/* Desactiva los campos (los que ya lo estaban se quedan así al salir) */
function aplicarBloqueoLectura() {
    document.querySelectorAll("input, select, textarea, [contenteditable='true']").forEach(campo => {
        // #nombre es de solo lectura y al pulsarlo abre la ficha resumida (desactivado no recibe el clic)
        if (campo.closest("#nombre, #hudMaster, #panelDebug, #modalCompendioObjetos, #modalTrueque, #modalConfiguracion, .navegador-paginas, .ventana-master")) return;
        if (campo.isContentEditable) {
            campo.dataset.bloqueoLectura = "editable";
            campo.contentEditable = "false";
        } else if (!campo.disabled) {
            campo.dataset.bloqueoLectura = "campo";
            campo.disabled = true;
        }
    });
}

function quitarBloqueoLectura(contenedor = document) {
    contenedor.querySelectorAll("[data-bloqueo-lectura]").forEach(campo => {
        if (campo.dataset.bloqueoLectura === "editable") campo.contentEditable = "true";
        else campo.disabled = false;
        delete campo.dataset.bloqueoLectura;
    });
}

// Una ventana del máster que se abre en modo lectura recupera los campos que se bloquearon mientras estaba cerrada
document.addEventListener("show.bs.modal", (e) => {
    if (lectura && e.target.classList?.contains("ventana-master")) quitarBloqueoLectura(e.target);
});

function pintarAvisoLectura() {
    const aviso = document.getElementById("avisoLectura");
    aviso.hidden = !lectura;
    if (!lectura) return;
    const hora = lectura.actualizado ? new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short" }).format(lectura.actualizado) : null;
    aviso.innerHTML = `<b>Solo lectura:</b> ficha de ${escaparHtml(lectura.nombre || "Sin nombre")}${hora ? ` (versión del ${escaparHtml(hora)})` : ""}.
        Pulsa uno de tus personajes en la cabecera para volver.${lectura.aviso ? ` <span class="aviso-lectura-extra">${escaparHtml(lectura.aviso)}</span>` : ""}`;
}

/** Modo máster: pone en la ficha la de un jugador, en modo lectura (json tal y como llega) */
function abrirFichaLectura(json, info) {
    comprobarCambios(); // guarda el personaje del máster antes de quitarlo de la ficha
    lectura = { ...info };
    document.body.classList.add("modo-lectura");
    personaje.cargarJSON(JSON.parse(json));
    desbloqueosNaturalesVistos = null;
    actualizarTodo();
    pintarAvisoLectura();
}

function salirDeLectura() {
    if (!lectura) return;
    lectura = null;
    document.body.classList.remove("modo-lectura");
    quitarBloqueoLectura();
    pintarAvisoLectura();
}

/* Cambios sin guardar ______________________________________________________
   hayCambiosSinGuardar pasa a true en cuanto la ficha difiere de la última
   guardada o cargada (se compara el JSON, así sirve para cualquier campo, también
   los nuevos). Vuelve a false al guardar o cargar. Si está a true, el navegador
   pide confirmación antes de recargar o cerrar la página. */
let hayCambiosSinGuardar = false;
let fichaGuardada = null; // JSON de la ficha tal y como se guardó o cargó por última vez

/* Caché en el navegador: la ficha y su última copia guardada se escriben en cada
   cambio, y al volver a la página se cargan con cargarJSON (igual que guardar y
   cargar el JSON). Se escribe en sessionStorage, propio de cada pestaña (así se
   pueden tener varios personajes a la vez en pestañas distintas y cada una
   recupera el suyo al recargar), y en localStorage, la última ficha usada, que
   es la que abre una pestaña nueva. En modo master no se usa. Si no hay
   almacenamiento, la ficha funciona igual.
   En modo máster la caché es su almacén de personajes (personajesMaster.js): se guarda el de la ficha. */
const CLAVE_FICHA = "fichaSAO.ficha";
let cacheEscrita = null; // último texto escrito, para no repetir

function leerCache() {
    if (MODO_MASTER) return null;
    for (const almacen of [sessionStorage, localStorage]) {
        try {
            const texto = almacen.getItem(CLAVE_FICHA);
            if (texto) return texto;
        } catch { /* sin almacenamiento */ }
    }
    return null;
}

function escribirCache(ficha) {
    if (fichaGuardada === null) return; // aún arrancando: no pisar la caché
    if (MODO_MASTER) {
        guardarActivoMaster(ficha, fichaGuardada);
        return;
    }
    const texto = JSON.stringify({ ficha, guardada: fichaGuardada });
    if (texto === cacheEscrita) return;
    cacheEscrita = texto;
    for (const almacen of [sessionStorage, localStorage]) {
        try { almacen.setItem(CLAVE_FICHA, texto); } catch { /* sin almacenamiento */ }
    }
}

/* Al arrancar: recupera la ficha de la caché. Devuelve false si no había. */
function restaurarCache() {
    const texto = leerCache();
    if (!texto) return false;
    try {
        const { ficha, guardada } = JSON.parse(texto);
        personaje.cargarJSON(JSON.parse(ficha));
        desbloqueosNaturalesVistos = null; // no avisar de los desbloqueos que ya tenía
        actualizarTodo();
        fichaGuardada = typeof guardada === "string" ? guardada : ficha;
        cacheEscrita = texto;
        comprobarCambios();
        return true;
    } catch (error) {
        console.warn("No se pudo recuperar la ficha guardada en el navegador:", error);
        for (const almacen of [sessionStorage, localStorage]) {
            try { almacen.removeItem(CLAVE_FICHA); } catch { /* sin almacenamiento */ }
        }
        return false;
    }
}

/* Modo máster: pone en la ficha otro de sus personajes (json) con su última copia guardada */
function abrirFichaMaster(json, guardada) {
    salirDeLectura();
    fichaGuardada = guardada ?? "";
    personaje.cargarJSON(JSON.parse(json));
    desbloqueosNaturalesVistos = null; // no avisar de los desbloqueos que ya tenía
    actualizarTodo();
}

function marcarGuardado() {
    fichaGuardada = jsonDeLaFicha();
    hayCambiosSinGuardar = false;
    escribirCache(fichaGuardada);
}

function comprobarCambios() {
    if (fichaGuardada === null || lectura) return; // aún arrancando, o mirando la ficha de un jugador
    const ficha = jsonDeLaFicha();
    hayCambiosSinGuardar = ficha !== fichaGuardada;
    escribirCache(ficha);
}

// Los campos de texto actualizan el personaje sin pasar siempre por actualizarTodo
document.addEventListener("input", comprobarCambios);
document.addEventListener("change", comprobarCambios);
// Red de seguridad (en móvil beforeunload no siempre salta)
window.addEventListener("pagehide", comprobarCambios);

window.addEventListener("beforeunload", (e) => {
    comprobarCambios();
    if (!hayCambiosSinGuardar) return;
    // El navegador muestra su propio aviso ("¿Salir del sitio? Es posible que no se guarden los cambios")
    e.preventDefault();
    e.returnValue = "";
});

function actualizarInformacion() {
    inputNombre.value = personaje.nombre;
    // Máster: el nombre del personaje en pantalla se desplaza si no cabe (como los jefes de la cabecera)
    desplazarNombreHud(inputNombre, MODO_MASTER);
    selectProfesion.value = personaje.tipoProfesion;
    inputNivel.value = personaje.nivel;
    inputExperiencia.value = personaje.experiencia;
    inputVida.value = personaje.vida;
    vidaMaxSpan.innerHTML = personaje.vidaMax;
    arteInp.value = personaje.puntosArte;
    arteSpan.innerHTML = personaje.puntosArteMax;

    /* Actualizar la barra de EXP visual */
    let expSpan = document.getElementById("experienciaMax");
    if (expSpan) expSpan.innerHTML = personaje.experienciaMax;

    let expFill = document.getElementById('exp-bar-fill');
    if (expFill) {
        let expPct = personaje.experienciaMax > 0 ? (personaje.experiencia / personaje.experienciaMax) * 100 : 0;
        expPct = Math.max(0, Math.min(100, expPct));
        expFill.style.width = expPct + '%';
    }

    /* Actualizar la barra de Arte visual */
    let arteFill = document.getElementById('arte-bar-fill');
    if (arteFill) {
        let artePct = personaje.puntosArteMax > 0 ? (personaje.puntosArte / personaje.puntosArteMax) * 100 : 0;
        artePct = Math.max(0, Math.min(100, artePct));
        arteFill.style.width = artePct + '%';
    }

    /* A 0 PV o menos el HUD entero en rojo (los PV pueden ser negativos) */
    const hud = document.querySelector(".sao-bar-wrapper");
    hud?.classList.toggle("muerto", personaje.vida <= 0);
    /* Franja de color: notoriedad (personajes) o neutral (NPC), como en las filas de la cabecera */
    if (hud) ponerFranja(hud, viendoMascota() ? { notoriedad: duenoActual().notoriedad }
        : { npc: personaje.esNpc, neutral: personaje.neutral, notoriedad: personaje.notoriedad, pesadilla: esPesadilla(personaje) });
    document.getElementById("npcNeutral").checked = Boolean(personaje.neutral);
    document.getElementById("npcNoConvencible").checked = Boolean(personaje.noConvencible);

    /* Jefe: una barra por fase (como la ven los jugadores) en vez de la de vida */
    const jefe = esJefe(personaje);
    track.hidden = jefe;
    barrasJefeHud.hidden = !jefe;
    if (jefe) {
        rellenarBarrasFases(barrasJefeHud, barrasJefe(personaje));
        const actual = faseActual(personaje);
        [...barrasJefeHud.children].forEach((barra, i) => {
            barra.classList.toggle("actual", i === actual);
            barra.title = i === actual ? `Fase ${i + 1}: ${personaje.vida}/${personaje.vidaMax} PV` : `Fase ${i + 1}`;
        });
        const ultima = actual === numeroFases(personaje) - 1;
        if (ultima && personaje.vida / Math.max(1, personaje.vidaMax) < 0.15) iniciarBucle("vidaBaja");
        else pararBucle("vidaBaja");
        return;
    }

    /* Actualizar la barra de vida visual */
    let hpFill = document.getElementById('hp-bar-fill');
    if (hpFill) {
        let pct = personaje.vidaMax > 0 ? (personaje.vida / personaje.vidaMax) * 100 : 0;
        pct = Math.max(0, Math.min(100, pct));
        hpFill.style.width = pct + '%';

        hpFill.classList.remove('hp-orange', 'hp-red');
        if (pct < 15) {
            hpFill.classList.add('hp-red');
            iniciarBucle("vidaBaja");
        } else {
            if (pct < 40) {
                hpFill.classList.add('hp-orange');
            }
            pararBucle("vidaBaja");
        }
    }
}

function actualizarAtributos() {

    const disponibles = personaje.getPuntosCaracteristicasDisponibles();
    const totales = personaje.getPuntosCaracteristicasTotales();
    const gastados = personaje.getPuntosCaracteristicasGastados();
    const dispSpanCar = document.getElementById("puntosCarDisponibles");
    const totSpanCar = document.getElementById("puntosCarTotal");
    const contadorCar = document.getElementById("contadorPuntosCar");
    const maxPorCar = personaje.getMaxCaracteristicas();
    const limiteTotal = personaje.getPuntosCaracteristicasLimite();

    if (dispSpanCar) {
        dispSpanCar.innerText = disponibles;
        if (gastados === 19 || gastados === 20) {
            dispSpanCar.style.color = '#ff4d4d'; // Rojo cuando se usan 19 o 20 puntos
        } else if (gastados === 21 || gastados === 22) {
            dispSpanCar.style.color = '#c040fb'; // Morado cuando se usan 21 o 22 puntos
        } else {
            dispSpanCar.style.color = ''; // Color por defecto
        }
    }

    if (totSpanCar) totSpanCar.innerText = totales;
    if (contadorCar) {
        contadorCar.style.display = disponibles === 0 ? 'none' : '';
    }
    
    spanFortaleza.value = personaje.fortaleza;
    spanReflejos.value = personaje.reflejos;
    spanVoluntad.value = personaje.voluntad;
    spanMente.value = personaje.inteligencia;
    


    
    const contenedores = document.querySelectorAll('#atributosDiv > div');
    contenedores.forEach(contenedor => {
        const input = contenedor.querySelector('input');
        if (!input) return;

        // Establecer atributos HTML5 min y max dinámicos según el nivel y el límite total de 22 puntos
        input.min = 1;
        const valorActual = Number(personaje[input.id]) || 0;
        const gastadosOtros = gastados - valorActual;
        const maximoPorPuntos = limiteTotal - gastadosOtros;
        const maxPermitido = Math.min(maxPorCar, maximoPorPuntos);
        input.max = maxPermitido;

        // Si por cambio de nivel o límite el valor actual del personaje supera el nuevo máximo, ajustarlo
        if (personaje[input.id] > maxPermitido) {
            personaje[input.id] = maxPermitido;
            input.value = maxPermitido;
        }

    });
}

function actualizarHabilidades() {
    // Con las habilidades del Underworld se ve la suma (Underworld + invertido); lo invertido es lo que gasta puntos
    atletismoInp.value = personaje.getBaseHabilidad("atletismo");
    combateInp.value = personaje.getBaseHabilidad("combate");
    percepcionInp.value = personaje.getBaseHabilidad("percepcion");
    sigiloInp.value = personaje.getBaseHabilidad("subterfugio");
    carismaInp.value = personaje.getBaseHabilidad("comunicacion");
    culturaInp.value = personaje.getBaseHabilidad("cultura");
    profesionInp.value = personaje.getBaseHabilidad("profesion");
    sacroInp.value = personaje.getBaseHabilidad("sacro");
    // Sacro solo se ve en los personajes del Underworld (casilla del perfil)
    document.getElementById("habSacro").hidden = !personaje.esUnderworld;

    // 2. Actualizar el contador superior
    const disponibles = personaje.getPuntosHabilidadDisponibles();
    const totales = personaje.getPuntosHabilidadTotales();
    const maxPorHab = personaje.getMaxHabilidad();
    const dispSpan = document.getElementById("puntosHabDisponibles");
    const totSpan = document.getElementById("puntosHabTotal");
    if (dispSpan) dispSpan.innerText = disponibles;
    if (totSpan) totSpan.innerText = totales;
    // Fuera de zona segura no se reparten puntos: sin botones y con los campos bloqueados
    const puedeRepartir = puedeRepartirHabilidades(personaje);
    const avisoZona = document.getElementById("avisoZonaHab");
    if (avisoZona) avisoZona.hidden = puedeRepartir || disponibles === 0;
    document.getElementById("habilidadesDiv").classList.toggle("sin-reparto", !puedeRepartir);
    // 3. Controlar la visibilidad de los botones en cada habilidad
    const contenedores = document.querySelectorAll('#habilidadesDiv > div');
    contenedores.forEach(contenedor => {
        const input = contenedor.querySelector('input');
        const btnMenos = contenedor.querySelector('.btn-hab-menos');
        const btnMas = contenedor.querySelector('.btn-hab-mas');
        if (!input) return;

        // Establecer atributos HTML5 min y max dinámicos según el nivel. El mínimo es la habilidad del Underworld
        const extra = personaje.getExtraUnderworld(input.id);
        input.min = Math.min(extra, maxPorHab);
        input.max = maxPorHab;
        input.readOnly = !puedeRepartir;
        input.title = puedeRepartir ? (extra ? `Underworld ${extra} + ${personaje[input.id]} puntos` : "") : MOTIVOS_ZONA.habilidades;

        // Si por cambio de nivel lo invertido supera el nuevo máximo, ajustarlo
        if (personaje[input.id] > maxPorHab) {
            personaje[input.id] = maxPorHab;
            input.value = personaje.getBaseHabilidad(input.id);
        }

        const valorActual = Number(input.value) || 0;
        // Botón '+': solo visible si hay puntos disponibles y no se ha llegado al tope (contando el Underworld)
        if (btnMas) {
            if (puedeRepartir && disponibles > 0 && valorActual < maxPorHab) {
                btnMas.classList.remove('oculto');
            } else {
                btnMas.classList.add('oculto');
            }
        }
        // Botón '-': visible si la habilidad tiene puntos invertidos (> 0); el Underworld no se baja aquí
        if (btnMenos) {
            if (puedeRepartir && (Number(personaje[input.id]) || 0) > 0) {
                btnMenos.classList.remove('oculto');
            } else {
                btnMenos.classList.add('oculto');
            }
        }
    });
    actualizarHabilidadesEfectivas();
}

/* Valor con modificadores, estados y armadura bajo cada habilidad (solo si difiere del base) */
function actualizarHabilidadesEfectivas() {
    document.querySelectorAll('#habilidadesDiv .hab-efectivo').forEach(span => {
        const hab = span.dataset.hab;
        const base = personaje.getBaseHabilidad(hab); // lo que se ve en el campo (con el Underworld)
        const underworld = base - (Number(personaje[hab]) || 0);
        const efectivo = personaje.getGenerico(hab);
        const diferencia = efectivo - base;
        span.classList.toggle('sube', diferencia > 0);
        span.classList.toggle('baja', diferencia < 0);
        if (diferencia === 0) {
            span.textContent = '';
            span.removeAttribute('title');
            return;
        }
        span.textContent = efectivo;

        // Desglose al pasar el ratón
        const estados = personaje.getModificadorEstados(hab);
        const modificadores = personaje.getModificador(hab) - estados;
        const armadura = hab === 'atletismo' ? Number(personaje.equipoArmadura?.penalizacionAtletismo) || 0 : 0;
        const partes = [underworld ? `Base ${base} (Underworld ${underworld})` : `Base ${base}`];
        if (modificadores) partes.push(`modificadores ${conSigno(modificadores)}`);
        if (estados) partes.push(`estados ${conSigno(estados)}`);
        if (armadura) partes.push(`armadura −${armadura}`);
        if (hab === 'atletismo' && base + modificadores + estados - armadura < 0) partes.push('mínimo 0');
        span.title = `${partes.join(', ')} = ${efectivo}`;
    });
}

function actuaizarTextos() {
    for (const textarea of textareas) {
        textarea.value = personaje[textarea.id];
    }
    // Los protagonistas no ven el apartado de notas (Notas y Perfil psicológico): usan el diario.
    // Los textos no se borran: vuelven a verse si se quita la casilla
    document.getElementById("seccionNotas").hidden = Boolean(personaje.protagonista);
}

/* Valores de combate (VALORES_COMBATE en resumenFicha.js) ____________________ */

const valoresCombateDiv = document.getElementById("valoresCombateDiv");

function construirValoresCombate() {
    valoresCombateDiv.innerHTML = VALORES_COMBATE.map(({ clave, etiqueta, icono, ayuda }) => `
        <div class="valor-combate" data-valor="${clave}" title="${ayuda}">
            <span class="valor-icono">${iconoSao(icono)}</span>
            <span class="valor-texto">
                <span class="valor-etiqueta">${etiqueta}</span>
                <span class="valor-numero"></span>
                <span class="valor-nota"></span>
            </span>
        </div>`).join("");
}

/* Números con coma decimal (hasta dos cifras); los derivados que no se redondean pueden tener ,5 (o ,25 el daño mágico) */
function formatearNumero(valor) {
    const numero = Number(valor) || 0;
    return Number.isInteger(numero) ? String(numero) : String(Math.round(numero * 100) / 100).replace(".", ",");
}

/* NPC: cada valor se escribe a mano (personaje.npc); debajo, el valor con modificadores si es distinto.
   La armadura sale de la armadura equipada (solo lectura). */
const VALORES_FICHA_NPC = [
    ...VALORES_NPC,
    { clave: "armadura", etiqueta: "Armadura", icono: "armadura", soloLectura: true, ayuda: "Daño que la armadura resta a cada impacto." }
];

function construirValoresNpc() {
    valoresCombateDiv.innerHTML = VALORES_FICHA_NPC.map(({ clave, etiqueta, icono, ayuda, soloLectura, min }) => `
        <div class="valor-combate valor-npc" data-valor="${clave}" title="${escaparHtml(ayuda ?? etiqueta)}">
            <span class="valor-icono">${iconoSao(icono)}</span>
            <span class="valor-texto">
                <span class="valor-etiqueta">${etiqueta}</span>
                ${soloLectura ? `<span class="valor-numero"></span>`
                    : `<input type="number" class="valor-npc-input" data-npc="${clave}" min="${min}" aria-label="${escaparHtml(etiqueta)}">`}
                <span class="valor-nota"></span>
            </span>
        </div>`).join("");
}

function actualizarValoresNpc() {
    if (!valoresCombateDiv.children.length) construirValoresNpc();
    VALORES_FICHA_NPC.forEach(({ clave, unidad, soloLectura }) => {
        const tarjeta = valoresCombateDiv.querySelector(`[data-valor="${clave}"]`);
        if (!tarjeta) return;
        const efectivo = Number(personaje[clave]) || 0;
        let nota = "";
        if (soloLectura) {
            tarjeta.querySelector(".valor-numero").innerHTML = formatearNumero(efectivo) + (unidad ? ` <small>${unidad}</small>` : "");
        } else {
            const input = tarjeta.querySelector("input");
            if (document.activeElement !== input) input.value = personaje.npc[clave];
            // Con modificadores, estados o escudo el valor efectivo es otro
            if (efectivo !== personaje.npc[clave]) nota = `Efectivo: ${formatearNumero(efectivo)}${unidad ? ` ${unidad}` : ""}`;
        }
        tarjeta.querySelector(".valor-nota").textContent = nota;
        tarjeta.classList.toggle("con-nota", Boolean(nota));
    });
}

function inicializarValoresNpc() {
    valoresCombateDiv.addEventListener("change", (e) => {
        const input = e.target.closest("input[data-npc]");
        if (!input || !personaje.esNpc) return;
        const valor = VALORES_NPC.find(v => v.clave === input.dataset.npc);
        if (!valor) return;
        // Si la vida o los PA estaban al máximo, siguen al máximo
        const vidaLlena = personaje.vida >= personaje.vidaMax && !esPesadilla(personaje); // la pesadilla no se cura
        const paLleno = personaje.puntosArte >= personaje.puntosArteMax;
        const numero = Math.trunc(Number(input.value));
        personaje.npc[valor.clave] = Number.isFinite(numero) ? Math.max(valor.min, numero) : personaje.npc[valor.clave];
        personaje.calcularCaracteristicas();
        personaje.vida = vidaLlena ? personaje.vidaMax : Math.min(personaje.vida, personaje.vidaMax);
        personaje.puntosArte = paLleno ? personaje.puntosArteMax : Math.min(personaje.puntosArte, personaje.puntosArteMax);
        actualizarTodo();
    });
}

/* Tiradas libres del NPC (personaje.npc.tiradas): nombre y valor, se tiran con 3d10 + valor.
   Mismo patrón que las listas: filas regeneradas solo si cambia el número, sin pisar el campo con el foco. */
const tiradasNpcDiv = document.getElementById("tiradasNpcDiv");

function pintarTiradasNpc() {
    if (!personaje.esNpc) return;
    const tiradas = personaje.npc.tiradas;
    document.getElementById("anadirTiradaNpc").disabled = tiradas.length >= MAX_TIRADAS_NPC;
    if (!tiradas.length) {
        tiradasNpcDiv.innerHTML = `<p class="lista-vacia">Sin tiradas. Añade una con el +.</p>`;
        return;
    }
    if (tiradasNpcDiv.querySelectorAll(".fila-tirada-npc").length !== tiradas.length) {
        tiradasNpcDiv.innerHTML = tiradas.map((_, i) => `
            <div class="fila-tirada-npc" data-index="${i}">
                <button type="button" class="btn-objeto" data-accion="tirar" title="Tirar" aria-label="Tirar">${iconoSao("usar")}</button>
                <input type="text" data-campo="nombre" maxlength="60" aria-label="Nombre de la tirada">
                <input type="number" data-campo="valor" min="-99" max="99" aria-label="Valor">
                <button type="button" class="btn-objeto" data-accion="quitar" title="Quitar tirada" aria-label="Quitar tirada">${iconoSao("descartar")}</button>
            </div>`).join("");
    }
    tiradas.forEach((tirada, i) => {
        const fila = tiradasNpcDiv.children[i];
        const nombre = fila.querySelector('[data-campo="nombre"]');
        const valor = fila.querySelector('[data-campo="valor"]');
        if (document.activeElement !== nombre) nombre.value = tirada.nombre;
        if (document.activeElement !== valor) valor.value = tirada.valor;
    });
}

function inicializarTiradasNpc() {
    document.getElementById("anadirTiradaNpc").addEventListener("click", () => {
        if (!personaje.esNpc || personaje.npc.tiradas.length >= MAX_TIRADAS_NPC) return;
        reproducir("click");
        personaje.npc.tiradas.push(cargarTiradaNpc({ nombre: "Tirada", valor: 0 }));
        actualizarTodo();
        tiradasNpcDiv.lastElementChild?.querySelector('[data-campo="nombre"]')?.select();
    });
    tiradasNpcDiv.addEventListener("change", (e) => {
        const campo = e.target.closest("[data-campo]");
        const tirada = personaje.npc.tiradas[Number(campo?.closest("[data-index]")?.dataset.index)];
        if (!tirada) return;
        if (campo.dataset.campo === "nombre") tirada.nombre = campo.value.trim().slice(0, 60) || "Tirada";
        else tirada.valor = cargarTiradaNpc({ valor: campo.value }).valor;
        actualizarTodo();
    });
    tiradasNpcDiv.addEventListener("click", (e) => {
        const boton = e.target.closest("button[data-accion]");
        const indice = Number(boton?.closest("[data-index]")?.dataset.index);
        const tirada = personaje.npc.tiradas[indice];
        if (!tirada) return;
        reproducir("click");
        if (boton.dataset.accion === "quitar") {
            personaje.npc.tiradas.splice(indice, 1);
            actualizarTodo();
            return;
        }
        if (fallaPorEmbriaguez(`Tirada de ${tirada.nombre}`)) return;
        const { modos, criticoFacil } = obtenerConfiguracionTirada();
        ejecutarTirada({
            nombreAccion: tirada.nombre,
            valorHabilidad: tirada.valor,
            etiquetaHabilidad: tirada.nombre,
            valorCaracteristica: 0,
            etiquetaCaracteristica: null,
            criticoFacil,
            ...resolverModoTirada(modos)
        });
    });
}

function actualizarCaracteristicas() {
    if (personaje.esNpc) return actualizarValoresNpc();
    if (!valoresCombateDiv.children.length) construirValoresCombate();

    VALORES_COMBATE.forEach(({ clave, unidad, soloUnderworld }) => {
        const tarjeta = valoresCombateDiv.querySelector(`[data-valor="${clave}"]`);
        if (!tarjeta) return;
        tarjeta.hidden = Boolean(soloUnderworld) && !personaje.esUnderworld;
        tarjeta.querySelector(".valor-numero").innerHTML =
            formatearNumero(personaje[clave]) + (unidad ? ` <small>${unidad}</small>` : "");

        // Notas de contexto: lo que cambia en sigilo o con escudo
        let nota = "";
        if (clave === "vMovimiento" && personaje.enSigilo) nota = `En sigilo: ${velocidadMovimiento(personaje)}`;
        if ((clave === "dFisico" || clave === "dDistancia") && personaje.enSigilo) nota = "Con Sigilo";
        if (clave === "defensa" && personaje.getDefensaEscudos() > 0) nota = `+${personaje.getDefensaEscudos()} escudo`;
        tarjeta.querySelector(".valor-nota").textContent = nota;
        tarjeta.classList.toggle("con-nota", Boolean(nota));
    });
}

/* Carga una ficha ya parseada (de un fichero o de la nube). En modo máster se añade a sus personajes
   (o sustituye al mismo): opciones.idNube es su id en la nube. */
function cargarFicha(jsonData, opciones = {}) {
    if (MODO_MASTER) return anadirFichaCargada(jsonData, opciones);
    olvidarMascotaEnFicha();
    personaje.cargarJSON(jsonData);
    desbloqueosNaturalesVistos = null; // ficha nueva: no avisar de los desbloqueos que ya tenía
    actualizarTodo();
    marcarGuardado(); // recién cargada: no hay cambios que perder
    reproducir("linkStart");
}

/* Funcion de carga */
document.getElementById('fileInput').addEventListener('change', function (event) {
    const file = event.target.files[0]; // Get the selected file
    if (file && file.type === 'application/json') {  // Check if the file is a JSON file
        const reader = new FileReader();

        reader.onload = function (e) {
            try {
                Promise.resolve(cargarFicha(JSON.parse(e.target.result))).catch(error => console.error("No se pudo cargar la ficha:", error));
                setIdPersonajeNube(null); // viene de un fichero, no de la nube
            } catch (error) {
                console.error('Error parsing JSON:', error);
            }
        };

        reader.onerror = function () {
            console.error('Error reading file');
        };

        reader.readAsText(file);  // Read the file as a text string
    } else {
        mostrarPopupInfo("No se puede cargar", ["Elige un archivo adecuado."]);
    }
});




/* Modificadores ___________________________________________________________ */
const listadoModificadores = document.getElementById("listadoModificadores");

/* Borrador del modificador abierto: { indice (null = nuevo), mod (copia) }. Los cambios solo se aplican al pulsar
   Guardar; cerrarlo o abrir otro lo descarta. El nuevo se edita arriba del todo, fuera de las tarjetas. */
let borradorMod = null;
const FUENTE_MOD_NUEVO = "nuevo";
const copiaModificador = (mod) => Object.assign(new Modificador(), JSON.parse(JSON.stringify(mod)));

document.getElementById("anadirMod").addEventListener("click", () => {
    // Por defecto es permanente: dura hasta que el usuario lo edite o lo elimine
    borradorMod = { indice: null, mod: new Modificador("", personaje.esNpc ? "defensa" : "atletismo", 0, TURNOS_PERMANENTE) };
    fuenteModAbierta = FUENTE_MOD_NUEVO;
    actualizarModificadores();
    listadoModificadores.querySelector(".fila-modificador .nombreMod")?.focus();
});

/* Filtro "solo personalizados" (los del +): comodidad de quien mira, se recuerda en este navegador */
const CLAVE_SOLO_MODS_PROPIOS = "fichaSAO.soloModsPropios";
let soloModsPropios = false;
try { soloModsPropios = localStorage.getItem(CLAVE_SOLO_MODS_PROPIOS) === "1"; } catch { /* sin almacenamiento */ }
const btnSoloModsPropios = document.getElementById("btnSoloModsPropios");
function pintarBotonSoloModsPropios() {
    const texto = soloModsPropios ? "Mostrar todos los modificadores" : "Mostrar solo los personalizados";
    btnSoloModsPropios.innerHTML = iconoSao(soloModsPropios ? "ocultar" : "ver");
    btnSoloModsPropios.title = texto;
    btnSoloModsPropios.setAttribute("aria-label", texto);
    btnSoloModsPropios.setAttribute("aria-pressed", String(soloModsPropios));
}
pintarBotonSoloModsPropios();
btnSoloModsPropios.addEventListener("click", () => {
    soloModsPropios = !soloModsPropios;
    try { localStorage.setItem(CLAVE_SOLO_MODS_PROPIOS, soloModsPropios ? "1" : "0"); } catch { /* sin almacenamiento */ }
    reproducir("click");
    pintarBotonSoloModsPropios();
    actualizarModificadores();
});

/* Resistencias en % (resp_<tipo>): la física y la de cada elemento */
const ATRIBUTOS_RESISTENCIA_PCT = [
    ["resp_fisico", "Reducción de daño físico (%)"],
    ...ELEMENTOS.map(elemento => [`resp_${elemento}`, `Resistencia a ${TIPOS_DANNO[elemento].etiqueta.toLowerCase()} (%)`])
];

/* Ventaja (ventaja_<objetivo>, niveles) y crítico fácil (critFacil_<objetivo>) en tiradas (PJ.getModoTirada).
   Objetivos: habilidades, características, "ataque" (todos los ataques) y "arma_<tipo>" */
const OBJETIVOS_TIRADA_HABILIDAD = [["atletismo", "Atletismo"], ["combate", "Combate"], ["percepcion", "Percepción"],
    ["subterfugio", "Sigilo"], ["comunicacion", "Carisma"], ["cultura", "Cultura"], ["profesion", "Profesión"]];
const OBJETIVOS_TIRADA_CARACTERISTICA = [["fortaleza", "Fortaleza"], ["reflejos", "Reflejos"], ["voluntad", "Voluntad"],
    ["inteligencia", "Inteligencia"]];
const OBJETIVOS_TIRADA_ARMA = [["ataque", "Todos los ataques"],
    ...Object.entries(ARMAS).filter(([, arma]) => !arma.escudo).map(([tipo, arma]) => [`arma_${tipo}`, arma.etiqueta]),
    ["arma_puno", "Puñetazo"], ["arma_patada", "Patada"], ["arma_arrojadiza", "Arrojadiza"]];
const atributosTirada = (prefijo, etiqueta, objetivos) =>
    objetivos.map(([objetivo, nombre]) => [`${prefijo}_${objetivo}`, `${etiqueta}: ${nombre.toLowerCase()}`]);
// Grupos plegados en la rejilla (crearRejilla: acordeón cerrado salvo que tenga la opción elegida)
const PLEGADO = { plegado: true };
const OBJETIVOS_TIRADA = [...OBJETIVOS_TIRADA_HABILIDAD, ...OBJETIVOS_TIRADA_CARACTERISTICA, ...OBJETIVOS_TIRADA_ARMA];
const GRUPOS_VENTAJA = [
    ["Ventaja", atributosTirada("ventaja", "Ventaja", OBJETIVOS_TIRADA), PLEGADO],
    ["Crítico fácil", atributosTirada("critFacil", "Crítico fácil", OBJETIVOS_TIRADA), PLEGADO]
];
// Los NPC no tienen habilidades ni características: solo los ataques
const OBJETIVOS_TIRADA_NPC = OBJETIVOS_TIRADA_ARMA.filter(([o]) => !["arma_puno", "arma_patada"].includes(o));
const GRUPOS_VENTAJA_NPC = [
    ["Ventaja", atributosTirada("ventaja", "Ventaja", OBJETIVOS_TIRADA_NPC), PLEGADO],
    ["Crítico fácil", atributosTirada("critFacil", "Crítico fácil", OBJETIVOS_TIRADA_NPC), PLEGADO]
];

/* Atributos que se pueden modificar (valor = nombre que usa PJ.getModificador) */
const GRUPOS_ATRIBUTOS = [
    ["Habilidades", [
        ["atletismo", "Atletismo"], ["combate", "Combate"], ["percepcion", "Percepción"],
        ["subterfugio", "Sigilo"], ["comunicacion", "Carisma"], ["cultura", "Cultura"],
        ["profesion", "Profesión"], ["sacro", "Sacro"]
    ]],
    ["Combate", [
        ["defensa", "Defensa"], ["armadura", "Armadura"], ["iniciativa", "Iniciativa"],
        ["vMovimiento", "Movimiento"], ["dFisico", "Daño CaC"], ["dDistancia", "Daño a distancia"],
        ["dMagico", "Daño mágico"]
    ]],
    ["Otros", [
        ["aguante", "Aguante"], ["vidaMax", "PV máximos"], ["arte", "PA máximos"], ["espacios", "Memoria de artes"],
        ["perspicacia", "Perspicacia"], ["percepcionPasiva", "Percepción pasiva"],
        ["regeneracion", "Regeneración (PV/turno)"], ["inventario", "Huecos de inventario"]
    ]],
    // Se suman a la armadura elemental (PJ.getResistencia)
    ["Resistencias", ELEMENTOS.map(elemento => [`res_${elemento}`, `Resistencia a ${TIPOS_DANNO[elemento].etiqueta.toLowerCase()}`]), PLEGADO],
    // En %, después de la fija o de la armadura (PJ.getResistenciaPct, aplicarDanno)
    ["Resistencias en %", ATRIBUTOS_RESISTENCIA_PCT, PLEGADO],
    // Multiplicador del daño de la explosión de la hemorragia (se suma a ×1, PJ.getVulnerabilidadHemorragia)
    ["Debilidades", [["deb_hemorragia", "Vulnerabilidad a la hemorragia (±×)"]], PLEGADO],
    ...GRUPOS_VENTAJA
];

/* NPC: solo sus valores de combate (no tiene características ni habilidades). "Daño" se suma a sus armas. */
const GRUPOS_ATRIBUTOS_NPC = [
    ["Combate", [
        ["defensa", "Defensa"], ["armadura", "Armadura"], ["iniciativa", "Iniciativa"],
        ["vMovimiento", "Movimiento"], ["dFisico", "Daño"], ["acierto", "Acierto"]
    ]],
    ["Otros", [
        ["aguante", "Aguante"], ["vidaMax", "PV máximos"], ["arte", "PA máximos"],
        ["perspicacia", "Perspicacia"], ["percepcionPasiva", "Percepción pasiva"],
        ["regeneracion", "Regeneración (PV/turno)"]
    ]],
    ["Resistencias", ELEMENTOS.map(elemento => [`res_${elemento}`, `Resistencia a ${TIPOS_DANNO[elemento].etiqueta.toLowerCase()}`]), PLEGADO],
    ["Resistencias en %", ATRIBUTOS_RESISTENCIA_PCT, PLEGADO],
    // Multiplicadores del daño de cada elemento (se suman a los de la armadura, PJ.getDebilidad)
    ["Debilidades", [...ELEMENTOS.map(elemento => [`deb_${elemento}`, `Debilidad a ${TIPOS_DANNO[elemento].etiqueta.toLowerCase()} (×)`]),
        ["deb_hemorragia", "Vulnerabilidad a la hemorragia (±×)"]], PLEGADO],
    ...GRUPOS_VENTAJA_NPC
];
const gruposAtributos = () => personaje.esNpc ? GRUPOS_ATRIBUTOS_NPC : GRUPOS_ATRIBUTOS;

/* Compañeros de grupo a los que se puede compartir EXP o artes (onírica): [{ id, nombre }], sin mascotas ni pesadillas.
   El id (idPersonaje) sale de la lista de la sala (ya en memoria) o, en los del máster, de su instancia "m-<id>" */
function companerosCompartir() {
    const sala = getTodosPersonajesSala();
    return (getGrupoSala()?.miembros ?? [])
        .filter(m => !m.mascota && !m.pesadilla)
        .map(m => ({ id: sala.find(p => p.instancia === m.instancia)?.id ?? (m.instancia?.startsWith("m-") ? m.instancia.slice(2) : null), nombre: m.nombre || "Sin nombre" }))
        .filter(c => c.id && c.id !== duenoActual().idPersonaje);
}

/* Desplegable del compañero de un modificador de compartir: los del grupo y, si no está, el ya elegido */
function opcionesCompartir(con) {
    const lista = companerosCompartir();
    if (con?.id && !lista.some(c => c.id === con.id)) lista.unshift({ id: con.id, nombre: `${con.nombre || "Sin nombre"} (fuera del grupo)` });
    return `<option value="">${lista.length ? "Elige un compañero" : "Sin compañeros de grupo"}</option>`
        + lista.map(c => `<option value="${escaparHtml(c.id)}" ${c.id === con?.id ? "selected" : ""}>${escaparHtml(c.nombre)}</option>`).join("");
}

function opcionesAtributo(seleccionado, { compartir = false } = {}) {
    // Compartir EXP y artes solo se ponen en una onírica (artes.js)
    const grupos = compartir ? [...gruposAtributos(), ["Compartir", Object.entries(MODIFICADORES_COMPARTIR)]] : gruposAtributos();
    const conocido = grupos.some(([, atributos]) => atributos.some(([valor]) => valor === seleccionado));
    // Un atributo que ya no está en la lista (fichas antiguas) se conserva para no perderlo
    const desconocido = !conocido ? `<option selected value="${seleccionado ?? ""}">(${seleccionado || "sin atributo"})</option>` : "";
    // Los poco usados (resistencias, debilidades, ventaja, crítico fácil) salen plegados en la rejilla (crearRejilla)
    return desconocido + grupos.map(([grupo, atributos, opciones]) =>
        `<optgroup label="${grupo}"${opciones?.plegado ? " data-plegado" : ""}>${atributos.map(([valor, etiqueta]) =>
            `<option ${valor === seleccionado ? "selected" : ""} value="${valor}">${etiqueta}</option>`).join("")}</optgroup>`
    ).join("");
}

/* Un único listener por tipo de evento para toda la lista: sigue funcionando aunque se regenere */
/* Los cambios van al borrador (borradorMod) y no se repinta nada mientras se edita: así el clic en Guardar
   no se pierde aunque el campo con el foco dispare su change justo antes */
const modificadorDeEvento = (e) => e.target.closest(".fila-modificador") ? borradorMod?.mod ?? null : null;

listadoModificadores.addEventListener("input", (e) => {
    const mod = modificadorDeEvento(e);
    if (mod && e.target.classList.contains("nombreMod")) mod.nombre = e.target.value;
});

listadoModificadores.addEventListener("change", (e) => {
    const mod = modificadorDeEvento(e);
    if (!mod) return;
    const fila = e.target.closest(".fila-modificador");
    const cantidad = fila.querySelector(".cantidadMod");
    const duracion = fila.querySelector(".duracionMod");
    if (e.target.classList.contains("listValores")) {
        mod.modificado = e.target.value;
        // Las debilidades admiten decimales; el resto, enteros
        const decimal = esModificadorDecimal(mod.modificado);
        cantidad.toggleAttribute("data-decimal", decimal);
        if (decimal) cantidad.step = "0.25"; else cantidad.removeAttribute("step");
        mod.numero = numeroModificador(mod.modificado, cantidad.value);
        cantidad.value = mod.numero;
    }
    if (e.target.classList.contains("cantidadMod")) mod.numero = numeroModificador(mod.modificado, e.target.value);
    if (e.target.classList.contains("duracionMod")) {
        // Un modificador temporal dura al menos 1 turno
        mod.turnos = Math.max(1, parseInt(e.target.value) || 1);
    }
    if (e.target.classList.contains("checkPermanenteMod")) {
        mod.turnos = e.target.checked ? TURNOS_PERMANENTE : Math.max(1, parseInt(duracion.value) || 1);
        duracion.disabled = e.target.checked;
        duracion.value = e.target.checked ? "" : mod.turnos;
    }
    if (e.target.classList.contains("checkDescansoMod")) {
        // Se quita al hacer un descanso corto (la comida siempre lo hace)
        if (e.target.checked) mod.descansoCorto = true;
        else delete mod.descansoCorto;
    }
});

function guardarBorradorMod() {
    if (!borradorMod) return;
    const { indice, mod } = borradorMod;
    if (indice === null) personaje.modificadores.push(mod);
    else personaje.modificadores[indice] = mod;
    borradorMod = null;
    fuenteModAbierta = null;
    personaje.calcularCaracteristicas();
    actualizarTodo();
}

listadoModificadores.addEventListener("click", (e) => {
    // Pulsar una fuente la abre (las tuyas, para editarlas; las demás dicen de dónde vienen) o la cierra (sin guardar)
    const fuente = e.target.closest(".fuente-mod");
    if (fuente) {
        fuenteModAbierta = fuenteModAbierta === fuente.dataset.fuente ? null : fuente.dataset.fuente;
        borradorMod = null; // actualizarModificadores crea el de la fuente abierta si es tuya
        reproducir("click");
        actualizarModificadores();
        listadoModificadores.querySelector(".fila-modificador .nombreMod")?.focus();
        return;
    }
    if (e.target.closest(".guardar-mod")) { guardarBorradorMod(); return; }
    if (!e.target.closest(".quitar-mod")) return;
    // En uno nuevo solo se descarta el borrador
    if (borradorMod?.indice != null) personaje.modificadores.splice(borradorMod.indice, 1);
    borradorMod = null;
    fuenteModAbierta = null;
    personaje.calcularCaracteristicas();
    actualizarTodo();
});
// Intro en el nombre guarda
listadoModificadores.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("nombreMod")) { e.preventDefault(); guardarBorradorMod(); }
});
prepararFormularioSao(listadoModificadores); // − / + y la rejilla del atributo en el editor (formularioSao.js)

/* Modificadores agrupados por atributo, con todo lo que modifica la ficha (lo mismo que suma PJ.getModificador):
   los del personaje (se editan aquí), el equipo, las artes pasivas, los efectos pasivos del equipo y los estados.
   Cada parte es una "fuente": { clave, atributo, numero, nombre, icono, duracion, info, indice (solo las propias) } */
let fuenteModAbierta = null; // clave de la fuente abierta ("p:<índice>" para las propias)

const ICONOS_ATRIBUTO = {
    atletismo: "movimiento", combate: "espada", percepcion: "percepcion", subterfugio: "cegado", comunicacion: "amigos",
    cultura: "diario", profesion: "material", sacro: "onirica", defensa: "escudo", armadura: "armadura",
    iniciativa: "iniciativa", vMovimiento: "movimiento", dFisico: "fisico", dDistancia: "arrojadiza", dMagico: "magia",
    aguante: "aguante", vidaMax: "regeneracion", arte: "artes", espacios: "artesSinEquipar", perspicacia: "perspicacia",
    percepcionPasiva: "percepcion", regeneracion: "regeneracion", inventario: "inventario", acierto: "espada"
};
// Ventaja y crítico fácil: el icono de su objetivo (la habilidad, el arma; "combate" para todos los ataques)
const ICONOS_OBJETIVO_TIRADA = { ataque: "combate", fortaleza: "aguante", reflejos: "iniciativa", voluntad: "perspicacia",
    inteligencia: "magia", otros: "otros" };
function iconoAtributo(atributo) {
    const tirada = String(atributo).match(/^(?:ventaja|critFacil)_(?:arma_)?(.+)$/);
    if (tirada) return ICONOS_OBJETIVO_TIRADA[tirada[1]] ?? ICONOS_ATRIBUTO[tirada[1]] ?? tirada[1];
    return ICONOS_ATRIBUTO[atributo] ?? TIPOS_DANNO[String(atributo).replace(/^(resp|res|deb)_/, "")]?.icono ?? "ajustes";
}
const etiquetaAtributo = (atributo) => gruposAtributos().flatMap(([, lista]) => lista).find(([valor]) => valor === atributo)?.[1]
    ?? ETIQUETAS_ATRIBUTO[atributo] ?? atributo;

function duracionMod(mod) {
    if (mod.origen === "comida" || mod.descansoCorto) return "desc. corto";
    return Modificador.esPermanente(mod) ? "∞" : `${mod.turnos} t`;
}

function fuentesModificadores() {
    const pj = personaje;
    const fuentes = [];
    const nombreEquipo = (equipo) => equipo.nombre?.trim() || etiquetaTipoEquipo(equipo.tipo, equipo);
    // Del personaje (también los de la comida)
    pj.modificadores.forEach((mod, indice) => fuentes.push({
        clave: `p:${indice}`, indice, atributo: mod.modificado, numero: Number(mod.numero) || 0,
        nombre: mod.nombre?.trim() || "Sin nombre", icono: mod.origen === "comida" ? "comida" : "ajustes", duracion: duracionMod(mod)
    }));
    // Del equipo puesto (manos, armadura, accesorios y, en un NPC, sus otras partes)
    const ranuras = [["manoDerecha", "mano derecha"], ["manoIzquierda", "mano izquierda"], ["equipoArmadura", "armadura"]]
        .map(([prop, ranura]) => ({ equipo: pj[prop], ranura, clave: prop }))
        .concat(pj.accesorios.map((equipo, i) => ({ equipo, ranura: `accesorio ${i + 1}`, clave: `accesorio-${i}` })))
        .concat(partesExtra(pj).filter(p => p.equipo?.tipo).map(p => ({ equipo: p.equipo, ranura: p.nombre, clave: `parte-${p.id}` })));
    ranuras.forEach(({ equipo, ranura, clave }) => (equipo?.modificadores ?? []).forEach((mod, i) => fuentes.push({
        clave: `e:${clave}:${i}`, atributo: mod.modificado, numero: Number(mod.numero) || 0,
        nombre: nombreEquipo(equipo), icono: iconoObjeto({ tipo: "equipo", equipo }),
        info: `Viene de ${nombreEquipo(equipo)} (${ranura}). Se cambia en su tarjeta de equipo.`
    })));
    // Artes pasivas activas
    pj.artes.filter(arte => arte.tipo === "pasiva" && arteActiva(pj, arte)).forEach(arte => arte.modificadores.forEach((mod, i) => fuentes.push({
        clave: `a:${arte.id}:${i}`, atributo: mod.modificado, numero: Number(mod.numero) || 0, nombre: arte.nombre,
        icono: arte.onirica ? "onirica" : "artePasiva", info: `Arte pasiva ${arte.nombre}. Se cambia en Artes.`
    })));
    // Efectos pasivos del equipo puesto
    pasivasDeEquipo(pj).forEach(({ equipo, efecto }) => efecto.modificadores.forEach((mod, i) => fuentes.push({
        clave: `f:${efecto.id}:${i}`, atributo: mod.modificado, numero: Number(mod.numero) || 0, nombre: `${efecto.nombre} (efecto)`,
        icono: "artePasiva", info: `Efecto ${efecto.nombre} de ${nombreEquipo(equipo)}. Se cambia en su tarjeta de equipo.`
    })));
    // Estados: lo que resta cada uno por separado (mismo cálculo que PJ.getModificadorEstados, con solo ese estado)
    const atributos = new Set(gruposAtributos().flatMap(([, lista]) => lista.map(([valor]) => valor)));
    Object.keys(ESTADOS_INFO).filter(clave => estaActivo(pj, clave)).forEach(clave => {
        const soloEste = { esNpc: pj.esNpc, estados: { [clave]: pj.estados[clave] } };
        atributos.forEach(atributo => {
            const numero = PJ.prototype.getModificadorEstados.call(soloEste, atributo);
            if (numero) fuentes.push({
                clave: `s:${clave}:${atributo}`, atributo, numero, nombre: ESTADOS_INFO[clave].etiqueta,
                icono: ESTADOS_INFO[clave].icono, duracion: pj.estados[clave].turnos < 0 ? "" : `${pj.estados[clave].turnos} t`,
                info: `Estado ${ESTADOS_INFO[clave].etiqueta} (${pj.estados[clave].valor}). Se cambia en Estados.`
            });
        });
    });
    return fuentes;
}

/* Editor de un modificador propio (las clases son las de siempre: los listeners de arriba las leen) */
function htmlEditorModificador(mod, indice) {
    const permanente = Modificador.esPermanente(mod);
    const deComida = mod.origen === "comida";
    return `<div class="fila-modificador editor-mod" data-index="${indice}">
        <input type="text" class="nombreMod" placeholder="Nombre del modificador" aria-label="Nombre del modificador" value="${escaparHtml(mod.nombre === "nombre" ? "" : (mod.nombre ?? ""))}">
        <div class="fila-mod-campos">
            <select class="listValores" aria-label="Atributo">${opcionesAtributo(mod.modificado)}</select>
            <input type="number" class="cantidadMod" aria-label="Cantidad" title="Cantidad (negativa para restar)" value="${Number(mod.numero) || 0}"
                ${esModificadorDecimal(mod.modificado) ? "data-decimal step=\"0.25\"" : ""}>
        </div>
        <div class="fila-mod-campos">
            <label class="campo-estado">Turnos <input type="number" min="1" class="duracionMod" value="${permanente ? "" : mod.turnos}" ${permanente ? "disabled" : ""}></label>
            <label class="casilla-tipo"><input type="checkbox" class="checkPermanenteMod" ${permanente ? "checked" : ""}> Permanente</label>
            <label class="casilla-tipo" title="Se quita al hacer un descanso corto"><input type="checkbox" class="checkDescansoMod"
                ${deComida || mod.descansoCorto ? "checked" : ""} ${deComida ? "disabled" : ""}> Descanso corto</label>
            <span class="botones-editor-mod">
                <button type="button" class="btn-objeto guardar-mod" title="Guardar modificador" aria-label="Guardar modificador">${iconoSao("aceptar")}</button>
                ${indice === FUENTE_MOD_NUEVO
                    ? `<button type="button" class="btn-objeto quitar-mod" title="Cancelar" aria-label="Cancelar">${iconoSao("cancelar")}</button>`
                    : `<button type="button" class="btn-objeto quitar-mod" title="Eliminar modificador" aria-label="Eliminar modificador">${iconoSao("descartar")}</button>`}
            </span>
        </div>
        ${deComida ? `<span class="pista-mod">De la comida: se quita con el descanso corto</span>` : ""}
    </div>`;
}

function actualizarModificadores() {
    const fuentes = fuentesModificadores();
    // Una tarjeta por atributo, en el orden de la lista de atributos (los desconocidos al final)
    const orden = gruposAtributos().flatMap(([, lista]) => lista.map(([valor]) => valor));
    // Con el filtro, solo las tarjetas con algún personalizado y solo esas fichas (el total sigue siendo el real)
    const visibles = soloModsPropios ? fuentes.filter(f => f.indice !== undefined) : fuentes;
    const atributos = [...new Set(visibles.map(f => f.atributo))]
        .sort((a, b) => (orden.indexOf(a) + 1 || 999) - (orden.indexOf(b) + 1 || 999));
    const nuevo = fuenteModAbierta === FUENTE_MOD_NUEVO;
    if (fuenteModAbierta && !nuevo && !visibles.some(f => f.clave === fuenteModAbierta)) fuenteModAbierta = null;
    // El borrador corresponde a la fuente abierta; si no (se ha cerrado o han cambiado los índices), se rehace
    const abiertaPropia = fuentes.find(f => f.clave === fuenteModAbierta && f.indice !== undefined);
    if (nuevo) {
        if (borradorMod?.indice !== null) { borradorMod = null; fuenteModAbierta = null; }
    } else if (!abiertaPropia) {
        borradorMod = null;
    } else if (borradorMod?.indice !== abiertaPropia.indice) {
        borradorMod = { indice: abiertaPropia.indice, mod: copiaModificador(personaje.modificadores[abiertaPropia.indice]) };
    }
    const conSigno = (n) => (n > 0 ? `+${formatearNumero(n)}` : n < 0 ? `−${formatearNumero(-n)}` : "0");
    const htmlNuevo = fuenteModAbierta === FUENTE_MOD_NUEVO ? htmlEditorModificador(borradorMod.mod, FUENTE_MOD_NUEVO) : "";
    const html = htmlNuevo + (atributos.map(atributo => {
        const total = Math.round(fuentes.filter(f => f.atributo === atributo).reduce((s, f) => s + f.numero, 0) * 100) / 100;
        const propias = visibles.filter(f => f.atributo === atributo);
        const abierta = propias.find(f => f.clave === fuenteModAbierta);
        const detalle = !abierta ? ""
            : abierta.indice !== undefined ? htmlEditorModificador(borradorMod.mod, abierta.indice)
            : `<div class="info-fuente-mod">${escaparHtml(abierta.info)}</div>`;
        return `<div class="grupo-mod">
            <div class="grupo-mod-cabecera"><span class="grupo-mod-icono">${iconoSao(iconoAtributo(atributo))}</span>
                <span class="grupo-mod-nombre">${escaparHtml(etiquetaAtributo(atributo))}</span>
                <span class="grupo-mod-total ${total > 0 ? "positivo" : total < 0 ? "negativo" : ""}">${conSigno(total)}</span></div>
            <div class="fuentes-mod">${propias.map(f => `<button type="button" class="fuente-mod${f.indice !== undefined ? " editable" : ""}"
                data-fuente="${escaparHtml(f.clave)}" aria-expanded="${f.clave === fuenteModAbierta}" title="${escaparHtml(f.info ?? "Pulsa para editarlo")}">
                <span class="fuente-mod-icono">${iconoSao(f.icono)}</span>${escaparHtml(f.nombre)} ${conSigno(f.numero)}${f.duracion ? ` <span class="t">${f.duracion}</span>` : ""}</button>`).join("")}</div>
            ${detalle}
        </div>`;
    }).join("") || (htmlNuevo ? "" : `<p class="lista-vacia">${soloModsPropios ? "No hay modificadores personalizados." : "Sin modificadores."}</p>`));
    // Solo se regenera si cambia algo (así no se pierde el campo con el foco mientras se escribe)
    if (listadoModificadores.dataset.html !== html) {
        listadoModificadores.dataset.html = html;
        listadoModificadores.innerHTML = html;
    }
}

/* Equipo ___________________________________________________________________________________ */
function getPropiedadEquipo(elemento) {
    if (!elemento) return null;
    if (elemento.classList.contains("manoIzquierda")) return "manoIzquierda";
    if (elemento.classList.contains("manoDerecha")) return "manoDerecha";
    if (elemento.classList.contains("equipoArmadura")) return "equipoArmadura";
    return null;
}

function equipamientoTieneContenido(propEquipo) {
    const item = personaje[propEquipo];
    if (!item) return false;
    const tieneNombre = Boolean(item.nombre && item.nombre.trim().length > 0);
    const tieneDanno = Boolean(item.danno && Number(item.danno) !== 0);
    const tienePen = Boolean(item.penalizacionAtletismo && Number(item.penalizacionAtletismo) !== 0);
    const tieneArm = Boolean(item.armadura && Number(item.armadura) !== 0) || Boolean(item.defensa && Number(item.defensa) !== 0)
        || [item.resistencias, item.dannoElemental].some(valores => Object.values(valores || {}).some(valor => Number(valor) > 0));
    const tieneMods = Boolean(Array.isArray(item.modificadores) && item.modificadores.length > 0);
    const tieneHabilidades = Boolean(item.reliquia?.habilidades?.length);
    return tieneNombre || tieneDanno || tienePen || tieneArm || tieneMods || tieneHabilidades;
}

function limpiarContenidoEquipamiento(propEquipo) {
    const item = personaje[propEquipo];
    if (!item) return;
    item.nombre = "";
    item.danno = 0;
    item.penalizacionAtletismo = 0;
    item.armadura = 0;
    item.resistencias = cargarValoresElementales();
    item.debilidades = cargarDebilidades();
    item.dannoElemental = cargarValoresElementales();
    item.defensa = 0;
    item.enUso = false;
    item.modificadores = [];
    item.reliquia = null;
}


const CONFIG_MANOS = [
    { prop: "manoIzquierda", titulo: "Mano izquierda:" },
    { prop: "manoDerecha", titulo: "Mano derecha:" }
];

function construirManosEquipamiento() {
    const grid = document.querySelector(".equipamiento-manos-grid");
    const template = document.getElementById("templateManoEquipamiento");
    if (!grid || !template) return;

    grid.innerHTML = "";
    CONFIG_MANOS.forEach(cfg => {
        const clon = template.content.cloneNode(true);
        const card = clon.querySelector(".equipamiento");
        card.classList.add(cfg.prop);
        const titulo = clon.querySelector(".tituloMano");
        if (titulo) titulo.innerText = cfg.titulo;
        const listaMods = clon.querySelector(".mods-equipo");
        if (listaMods) listaMods.dataset.mods = cfg.prop;
        grid.appendChild(clon);
    });

    const listaModsArmadura = document.querySelector(".equipoArmadura .mods-equipo");
    if (listaModsArmadura) listaModsArmadura.dataset.mods = "equipoArmadura";
}

let cambioEquipoPendiente = null;

function inicializarEquipamiento() {
    const modalEl = document.getElementById("modalConfirmarCambioEquipo");
    const modalInstance = modalEl && window.bootstrap ? bootstrap.Modal.getOrCreateInstance(modalEl) : null;

    const cancelarCambio = () => {
        if (cambioEquipoPendiente) {
            cambioEquipoPendiente.selectElement.value = cambioEquipoPendiente.valorAnterior;
            cambioEquipoPendiente = null;
        }
        if (modalInstance) modalInstance.hide();
    };

    const btnCancelar = document.getElementById("btnCancelarCambioEquipo");
    const btnConfirmar = document.getElementById("btnConfirmarCambioEquipo");

    if (btnCancelar) btnCancelar.addEventListener("click", cancelarCambio);
    if (modalEl) {
        modalEl.addEventListener("hidden.bs.modal", () => {
            if (cambioEquipoPendiente) {
                cambioEquipoPendiente.selectElement.value = cambioEquipoPendiente.valorAnterior;
                cambioEquipoPendiente = null;
            }
        });
    }

    if (btnConfirmar) {
        btnConfirmar.addEventListener("click", () => {
            if (cambioEquipoPendiente) {
                const { selectElement, propEquipo, nuevoTipo } = cambioEquipoPendiente;
                limpiarContenidoEquipamiento(propEquipo);
                selectElement.dataset.valorActual = nuevoTipo;
                personaje[propEquipo].tipo = nuevoTipo;
                cambioEquipoPendiente = null;
                if (modalInstance) modalInstance.hide();
                personaje.calcularCaracteristicas();
                actualizarTodo();
            }
        });
    }

    document.querySelectorAll(".equipamiento").forEach(elemento => {
        const propEquipo = getPropiedadEquipo(elemento);
        if (!propEquipo) return;

        // Sin modo master el equipo no se edita aquí: se equipa y se guarda desde el inventario
        if (!MODO_MASTER) {
            elemento.querySelectorAll(".equipamiento-main-inputs input, .inputNombreEquipo").forEach(input => { input.readOnly = true; });
        }
        const btnGuardar = elemento.querySelector(".btn-guardar-equipo");
        if (btnGuardar) {
            btnGuardar.innerHTML = iconoSao("inventario");
            btnGuardar.addEventListener("click", () => guardarEnInventario(propEquipo));
        }

        const select = elemento.querySelector(".tipoEquipo");
        const inputNombre = elemento.querySelector(".inputNombreEquipo");
        const inputDanno = elemento.querySelector(".inputDannoEquipo");
        const inputDefensa = elemento.querySelector(".inputDefensaEquipo");
        const inputPen = elemento.querySelector(".inputPenalizacionAtletismo");
        const inputArm = elemento.querySelector(".inputValorArmadura");
        const btnUsar = elemento.querySelector(".btn-usar-equipo");

        // Instrumento: objetivos a los que convence a la vez
        elemento.querySelector(".inputObjetivosEquipo")?.addEventListener("change", (e) => {
            personaje[propEquipo].objetivos = Math.max(1, Math.min(MAX_OBJETIVOS_INSTRUMENTO, Math.floor(Number(e.target.value) || 1)));
            actualizarTodo();
        });
        // Escudo grande: ataques que para antes de bajarse
        elemento.querySelector(".inputBloqueosEquipo")?.addEventListener("change", (e) => {
            personaje[propEquipo].bloqueos = Math.max(1, Math.min(MAX_BLOQUEOS_ESCUDO, Math.floor(Number(e.target.value) || 1)));
            actualizarTodo();
        });
        // Solo NPC: acierto y dado del arma
        elemento.querySelector(".inputAciertoEquipo")?.addEventListener("change", (e) => {
            personaje[propEquipo].acierto = Math.trunc(Number(e.target.value) || 0);
            actualizarTodo();
        });
        elemento.querySelector(".selectDadoEquipo")?.addEventListener("change", (e) => {
            personaje[propEquipo].dado = e.target.value === "" ? null : Number(e.target.value);
            actualizarTodo();
        });

        if (select) {
            select.dataset.valorActual = select.value;
            select.addEventListener("change", async (e) => {
                const nuevoTipo = e.target.value;
                const valorAnterior = e.target.dataset.valorActual || "";

                if (propEquipo === "manoIzquierda" || propEquipo === "manoDerecha") {
                    const otraMano = (propEquipo === "manoIzquierda") ? "manoDerecha" : "manoIzquierda";
                    const otroItem = personaje[otraMano];
                    const otroTipo = otroItem?.tipo || "";
                    const otraManoOcupada = Boolean(otroTipo !== "") || equipamientoTieneContenido(otraMano);

                    // Validación de armas a dos manos: solo permitir si no hay nada en la otra mano
                    if (TIPOS_DOS_MANOS.includes(nuevoTipo)) {
                        if (otraManoOcupada) {
                            mostrarPopupInfo("No se puede equipar", ["Solo puedes equipar un equipamiento a dos manos si no hay nada en la otra mano."]);
                            e.target.value = valorAnterior;
                            return;
                        }
                    }

                    // Validación de estoque: solo se puede equipar si la otra mano está vacía o tiene un escudo
                    if (nuevoTipo === "estoque") {
                        if (otraManoOcupada && otroTipo !== "escudo") {
                            mostrarPopupInfo("No se puede equipar", ["El estoque solo se puede equipar si la otra mano está vacía o tiene un escudo."]);
                            e.target.value = valorAnterior;
                            return;
                        }
                    }

                    // Validación si la otra mano ya tiene un estoque: la mano actual solo puede ser vacía o escudo
                    if (otroTipo === "estoque" && nuevoTipo !== "" && nuevoTipo !== "escudo") {
                        mostrarPopupInfo("No se puede equipar", ["Con un estoque equipado en la otra mano, solo puedes equipar un escudo o dejar la mano vacía."]);
                        e.target.value = valorAnterior;
                        return;
                    }
                }

                if (equipamientoTieneContenido(propEquipo)) {
                    cambioEquipoPendiente = {
                        selectElement: e.target,
                        propEquipo: propEquipo,
                        nuevoTipo: nuevoTipo,
                        valorAnterior: valorAnterior
                    };
                    if (modalInstance) {
                        modalInstance.show();
                    } else if (await confirmarSao({ titulo: "Cambiar tipo de equipamiento", texto: "Al cambiar el tipo de equipamiento se borrará el contenido actual asignado a este espacio. ¿Deseas continuar?" })) {
                        limpiarContenidoEquipamiento(propEquipo);
                        e.target.dataset.valorActual = nuevoTipo;
                        personaje[propEquipo].tipo = nuevoTipo;
                        cambioEquipoPendiente = null;
                        personaje.calcularCaracteristicas();
                        actualizarTodo();
                    } else {
                        e.target.value = valorAnterior;
                        cambioEquipoPendiente = null;
                    }
                } else {
                    e.target.dataset.valorActual = nuevoTipo;
                    personaje[propEquipo].tipo = nuevoTipo;
                    personaje[propEquipo].enUso = false;
                    personaje.calcularCaracteristicas();
                    actualizarTodo();
                }
            });
        }

        if (inputNombre) {
            inputNombre.addEventListener("input", (e) => {
                personaje[propEquipo].nombre = e.target.value;
                if (btnUsar) actualizarBotonUsar(btnUsar, propEquipo);
            });
        }

        if (inputDanno) {
            inputDanno.addEventListener("input", (e) => {
                personaje[propEquipo].danno = Number(e.target.value) || 0;
                if (btnUsar) actualizarBotonUsar(btnUsar, propEquipo);
            });
        }

        if (inputDefensa) {
            inputDefensa.addEventListener("input", (e) => {
                personaje[propEquipo].defensa = Number(e.target.value) || 0;
                if (btnUsar) actualizarBotonUsar(btnUsar, propEquipo);
                personaje.calcularCaracteristicas();
                actualizarCaracteristicas();
            });
        }

        if (inputPen) {
            inputPen.addEventListener("input", (e) => {
                personaje[propEquipo].penalizacionAtletismo = Number(e.target.value) || 0;
                personaje.calcularCaracteristicas();
                actualizarCaracteristicas();
            });
        }

        if (inputArm) {
            inputArm.addEventListener("input", (e) => {
                personaje[propEquipo].armadura = Number(e.target.value) || 0;
                personaje.calcularCaracteristicas();
                actualizarCaracteristicas();
            });
        }

        if (btnUsar) {
            btnUsar.addEventListener("click", () => usarEquipo(propEquipo));
        }
        elemento.querySelector(".btn-lanzar-equipo")?.addEventListener("click", () => lanzarEquipo(propEquipo));

    });
}

/* Línea de la tarjeta: estados que provoca el arma al acertar o, en un escudo, los ataques que puede bloquear */
function lineaTarjetaArma(item) {
    const arma = ARMAS[item?.tipo];
    if (!arma) return "";
    if (!arma.escudo) {
        const estados = describirEstadosAlAcertar(item.estadosAlAcertar);
        return estados ? `Al acertar: ${estados}` : "";
    }
    const maximo = bloqueosEscudo(item);
    const lineas = [];
    if (item.enUso && maximo > 1) lineas.push(`Bloqueos: quedan ${bloqueosRestantes(item)} de ${maximo}`);
    else if (maximo > 1) lineas.push(`Bloquea ${maximo} ataques antes de bajarse`);
    if (personaje.devuelveDanno) lineas.push(`${personaje.devuelveDanno}: devuelve el daño que bloquee`);
    return lineas.join(" · ");
}

/* Aviso en la tarjeta del arma cuando tiene una poción aplicada (se gasta en el siguiente golpe) */
function actualizarPocionesArmas() {
    CONFIG_MANOS.forEach(({ prop }) => {
        // Estados que provoca el arma al acertar
        const lineaEstados = document.querySelector(`.${prop}.equipamiento .equipamiento-estados-acertar`);
        if (lineaEstados) {
            const texto = lineaTarjetaArma(personaje[prop]);
            lineaEstados.hidden = !texto;
            if (lineaEstados.textContent !== texto) lineaEstados.textContent = texto;
        }
        const aviso = document.querySelector(`.${prop}.equipamiento .equipamiento-pocion`);
        if (!aviso) return;
        const pocion = personaje[prop]?.pocionAplicada;
        aviso.hidden = !pocion;
        if (!pocion) return;
        const texto = `Poción activa: ${describirEfecto(pocion)}`;
        if (aviso.textContent !== texto) aviso.textContent = texto;
        aviso.title = "Se aplica al objetivo en el siguiente golpe con esta arma";
    });
}

/* Armas de fuego (armasFuego.js) ____________________________________________
 * Bloque .cargador-arma de la tarjeta del arma (manos y partes de un NPC): texto del cargador, una casilla por bala
 * (la potencia en el título), recargar (#modalRecargar) y vaciar. En modo máster, además, disparos, cargador y, en un
 * NPC, balas infinitas con su daño de bala. Listeners delegados en #divEquipamiento (inicializarArmasFuego). */
const MAX_SEGMENTOS_CARGADOR = 30; // con más balas solo se ve el texto

function htmlCargador(item, ranura) {
    const infinitas = tieneBalasInfinitas(personaje, item);
    const balas = item.balas ?? [];
    const segmentos = !infinitas && item.cargador <= MAX_SEGMENTOS_CARGADOR
        ? `<span class="segmentos-estado segmentos-cargador">${Array.from({ length: item.cargador }, (_, i) => {
            const bala = balas[i];
            const titulo = bala ? `${bala.nombre} · potencia ${bala.potencia}` : "Vacía";
            return `<i class="${bala ? "on" : ""}" title="${escaparHtml(titulo)}"></i>`;
        }).join("")}</span>` : "";
    const motivoRecargar = motivoNoRecargar(personaje, ranura);
    const tituloRecargar = motivoRecargar ? `No se puede recargar: ${motivoRecargar}` : "Recargar (gasta la acción de las manos del arma)";
    const tituloVaciar = balas.length ? "Vaciar el cargador (las balas vuelven al inventario)" : "El cargador está vacío";
    const botones = infinitas ? "" : `<span class="cargador-botones">
            <button type="button" class="btn-objeto" data-accion-fuego="recargar" title="${escaparHtml(tituloRecargar)}" aria-label="${escaparHtml(tituloRecargar)}" ${motivoRecargar ? "disabled" : ""}>${iconoSao("recargar")}</button>
            <button type="button" class="btn-objeto" data-accion-fuego="vaciar" title="${tituloVaciar}" aria-label="${tituloVaciar}" ${balas.length ? "" : "disabled"}>${iconoSao("vaciarCargador")}</button>
        </span>`;
    const numero = (campo, etiqueta, valor, min, max = "") => `<div class="campo-numero"><label>${etiqueta}:</label>
        <input type="number" data-campo-fuego="${campo}" min="${min}" ${max ? `max="${max}"` : ""} value="${valor}"></div>`;
    const campos = !MODO_MASTER ? "" : `<div class="campos-cargador">
            ${numero("disparos", "Disparos", item.disparos, 1, MAX_DISPAROS)}
            ${infinitas ? "" : numero("cargador", "Cargador", item.cargador, 1, MAX_CARGADOR)}
            ${personaje.esNpc ? `<label class="campo-numero casilla-cargador">Balas infinitas
                <input type="checkbox" data-campo-fuego="balasInfinitas" ${infinitas ? "checked" : ""}></label>
                ${infinitas ? numero("dannoBala", "Daño de bala", item.dannoBala, 0) : ""}` : ""}
        </div>`;
    return `<div class="cargador-cabecera">
            <span class="cargador-texto">${escaparHtml(textoCargador(personaje, item))}</span>
            ${botones}
        </div>${segmentos}${campos}`;
}

function pintarCargador(contenedor, item, ranura) {
    if (!contenedor) return;
    const visible = esArmaFuego(item);
    contenedor.hidden = !visible;
    if (!visible) {
        if (contenedor.dataset.html) { contenedor.dataset.html = ""; contenedor.innerHTML = ""; }
        return;
    }
    if (contenedor.contains(document.activeElement) && document.activeElement.matches("input")) return; // no pisar lo que se escribe
    const html = htmlCargador(item, ranura);
    if (contenedor.dataset.html !== html) {
        contenedor.dataset.html = html;
        contenedor.innerHTML = html;
    }
}

function inicializarArmasFuego() {
    const div = document.getElementById("divEquipamiento");
    div.addEventListener("click", (e) => {
        const boton = e.target.closest("[data-accion-fuego]");
        if (!boton || boton.disabled) return;
        const ranura = ranuraDeTarjeta(boton);
        reproducir("click");
        if (boton.dataset.accionFuego === "recargar") {
            abrirRecargar(ranura);
            return;
        }
        const resultado = vaciarCargador(personaje, ranura);
        actualizarTodo();
        mostrarPopupInfo(resultado.ok ? "Cargador vaciado" : "No se puede vaciar", resultado.resumen.map(escaparHtml));
    });
    div.addEventListener("change", (e) => {
        const campo = e.target.closest("[data-campo-fuego]");
        if (!campo) return;
        const item = equipoDeRanura(personaje, ranuraDeTarjeta(campo));
        if (!esArmaFuego(item)) return;
        const clave = campo.dataset.campoFuego;
        if (clave === "balasInfinitas") item.balasInfinitas = campo.checked;
        else if (clave === "disparos") item.disparos = Math.max(1, Math.min(MAX_DISPAROS, Math.floor(Number(campo.value) || 1)));
        else if (clave === "dannoBala") item.dannoBala = Math.max(0, Math.floor(Number(campo.value) || 0));
        else if (clave === "cargador") {
            const pedido = Math.max(1, Math.min(MAX_CARGADOR, Math.floor(Number(campo.value) || 1)));
            item.cargador = Math.max(pedido, item.balas.length);
            if (pedido < item.balas.length) mostrarPopupInfo("Cargador", ["Hay más balas cargadas: vacía antes el cargador para hacerlo más pequeño."]);
        }
        campo.blur();
        actualizarTodo();
    });
    inicializarRecargar();
}

/* Ventana de recargar (#modalRecargar): materiales de herrería del inventario, uno elegido, y cuántas balas */
let recarga = null; // { ranura, indice } mientras la ventana está abierta

function pintarRecargar() {
    const item = equipoDeRanura(personaje, recarga?.ranura);
    if (!esArmaFuego(item)) return;
    const huecos = huecosCargador(item);
    const municion = municionDisponible(personaje);
    if (!municion.some(({ indice }) => indice === recarga.indice)) recarga.indice = municion[0]?.indice ?? null;
    document.getElementById("modalRecargarLabel").textContent = `Recargar ${nombreArmaFuego(item)}`;
    document.getElementById("textoRecargar").textContent =
        `Cargador ${item.balas.length}/${item.cargador}: caben ${huecos} bala${huecos === 1 ? "" : "s"}. Cada unidad de un material de herrería es una bala y su potencia es el daño de la bala.`;
    const lista = document.getElementById("listaMunicion");
    lista.innerHTML = municion.map(({ indice, objeto }) => `
        <div class="fila-objeto fila-municion${indice === recarga.indice ? " elegida" : ""}" data-index="${indice}" role="button" tabindex="0"
            aria-pressed="${indice === recarga.indice}">
            <span class="objeto-icono">${iconoSao(iconoObjeto(objeto))}</span>
            <div class="objeto-info">
                <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span><span class="objeto-cantidad">×${objeto.cantidad}</span></div>
                <div class="objeto-detalle">Potencia ${objeto.potencia} (daño de la bala)</div>
            </div>
        </div>`).join("") || `<p class="lista-vacia">No tienes materiales de herrería en el inventario.</p>`;
    const elegido = personaje.inventario[recarga.indice];
    const maximo = Math.max(1, Math.min(huecos, elegido?.cantidad ?? 1));
    const input = document.getElementById("cantidadRecargar");
    input.max = maximo;
    input.value = Math.min(Math.max(1, Number(input.value) || maximo), maximo);
}

function abrirRecargar(ranura) {
    const motivo = motivoNoRecargar(personaje, ranura);
    if (motivo) {
        mostrarPopupInfo("No se puede recargar", [escaparHtml(motivo)]);
        return;
    }
    recarga = { ranura, indice: null };
    document.getElementById("cantidadRecargar").value = "";
    pintarRecargar();
    document.getElementById("avisoRecargar").hidden = true;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("modalRecargar")).show();
}

function inicializarRecargar() {
    const modalEl = document.getElementById("modalRecargar");
    prepararFormularioSao(document.getElementById("formRecargar"));
    document.getElementById("formRecargar").addEventListener("submit", (e) => e.preventDefault());
    const elegir = (fila) => {
        if (!fila || !recarga) return;
        reproducir("click");
        recarga.indice = Number(fila.dataset.index);
        document.getElementById("cantidadRecargar").value = "";
        pintarRecargar();
    };
    const lista = document.getElementById("listaMunicion");
    lista.addEventListener("click", (e) => elegir(e.target.closest(".fila-municion")));
    lista.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(e.target.closest(".fila-municion")); }
    });
    modalEl.addEventListener("hidden.bs.modal", () => { recarga = null; });
    document.getElementById("btnAceptarRecargar").addEventListener("click", async () => {
        if (!recarga) return;
        const aviso = document.getElementById("avisoRecargar");
        if (recarga.indice === null) {
            aviso.textContent = "Elige un material de herrería.";
            aviso.hidden = false;
            return;
        }
        reproducir("click");
        const { ranura, indice } = recarga;
        const cantidad = Number(document.getElementById("cantidadRecargar").value) || 0;
        const { resultado, fallo } = await conEmbriaguez("ataque", () => recargarArma(personaje, ranura, indice, cantidad, gastarAccionesOConfirmar));
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        actualizarTodo();
        if (!fallo) mostrarPopupInfo(resultado.ok ? "Recargado" : "No se puede recargar", resultado.resumen.map(escaparHtml));
    });
}

function actualizarEquipamiento() {
    actualizarPocionesArmas();
    const manosGrid = document.querySelector(".equipamiento-manos-grid");
    const elIzq = document.querySelector(".manoIzquierda.equipamiento");
    const elDer = document.querySelector(".manoDerecha.equipamiento");

    const esDosManosIzq = TIPOS_DOS_MANOS.includes(personaje.manoIzquierda?.tipo);
    const esDosManosDer = TIPOS_DOS_MANOS.includes(personaje.manoDerecha?.tipo);

    if (esDosManosIzq) {
        if (manosGrid) manosGrid.classList.add("dos-manos");
        if (elIzq) {
            elIzq.style.display = "flex";
            const titulo = elIzq.querySelector(".tituloMano");
            if (titulo) titulo.innerText = "Dos manos:";
        }
        if (elDer) elDer.style.display = "none";
    } else if (esDosManosDer) {
        if (manosGrid) manosGrid.classList.add("dos-manos");
        if (elDer) {
            elDer.style.display = "flex";
            const titulo = elDer.querySelector(".tituloMano");
            if (titulo) titulo.innerText = "Dos manos:";
        }
        if (elIzq) elIzq.style.display = "none";
    } else {
        if (manosGrid) manosGrid.classList.remove("dos-manos");
        if (elIzq) {
            elIzq.style.display = "flex";
            const titulo = elIzq.querySelector(".tituloMano");
            if (titulo) titulo.innerText = "Mano izquierda:";
        }
        if (elDer) {
            elDer.style.display = "flex";
            const titulo = elDer.querySelector(".tituloMano");
            if (titulo) titulo.innerText = "Mano derecha:";
        }
    }

    // Deshabilitar opciones no permitidas según el equipamiento de la otra mano
    const tipoIzq = personaje.manoIzquierda?.tipo || "";
    const tipoDer = personaje.manoDerecha?.tipo || "";
    const izqTieneAlgo = Boolean(tipoIzq !== "") || equipamientoTieneContenido("manoIzquierda");
    const derTieneAlgo = Boolean(tipoDer !== "") || equipamientoTieneContenido("manoDerecha");
    const izqEsEstoque = (tipoIzq === "estoque");
    const derEsEstoque = (tipoDer === "estoque");

    // Opciones para Mano Derecha según Mano Izquierda
    if (elDer) {
        const selectDer = elDer.querySelector(".tipoEquipo");
        if (selectDer) {
            Array.from(selectDer.options).forEach(opt => {
                if (izqEsEstoque) {
                    // Si en la mano izquierda hay un estoque, en la derecha solo puede haber vacío o escudo
                    opt.disabled = (opt.value !== "" && opt.value !== "escudo");
                } else {
                    if (TIPOS_DOS_MANOS.includes(opt.value)) {
                        opt.disabled = izqTieneAlgo;
                    } else if (opt.value === "estoque") {
                        // El estoque solo se permite si la otra mano está vacía o tiene un escudo
                        opt.disabled = izqTieneAlgo && (tipoIzq !== "escudo");
                    } else {
                        opt.disabled = false;
                    }
                }
            });
        }
    }

    // Opciones para Mano Izquierda según Mano Derecha
    if (elIzq) {
        const selectIzq = elIzq.querySelector(".tipoEquipo");
        if (selectIzq) {
            Array.from(selectIzq.options).forEach(opt => {
                if (derEsEstoque) {
                    // Si en la mano derecha hay un estoque, en la izquierda solo puede haber vacío o escudo
                    opt.disabled = (opt.value !== "" && opt.value !== "escudo");
                } else {
                    if (TIPOS_DOS_MANOS.includes(opt.value)) {
                        opt.disabled = derTieneAlgo;
                    } else if (opt.value === "estoque") {
                        // El estoque solo se permite si la otra mano está vacía o tiene un escudo
                        opt.disabled = derTieneAlgo && (tipoDer !== "escudo");
                    } else {
                        opt.disabled = false;
                    }
                }
            });
        }
    }

    document.querySelectorAll(".equipamiento").forEach(elemento => {
        const propEquipo = getPropiedadEquipo(elemento);
        if (!propEquipo || !personaje[propEquipo]) return;

        const item = personaje[propEquipo];
        const select = elemento.querySelector(".tipoEquipo");
        const detalles = elemento.querySelector(".equipamiento-detalles");
        const inputNombre = elemento.querySelector(".inputNombreEquipo");
        const inputDanno = elemento.querySelector(".inputDannoEquipo");
        const inputPen = elemento.querySelector(".inputPenalizacionAtletismo");
        const inputArm = elemento.querySelector(".inputValorArmadura");
        const inputDefensa = elemento.querySelector(".inputDefensaEquipo");
        const campoDanno = inputDanno?.closest(".campo-numero");
        const campoDefensa = inputDefensa?.closest(".campo-numero");
        const btnUsar = elemento.querySelector(".btn-usar-equipo");
        const esEscudo = TIPOS_ESCUDO.includes(item.tipo);
        const esReliquiaSinArma = item.tipo === TIPO_RELIQUIA;
        const instrumento = esInstrumento(item);
        // Elegida en el desplegable (modo master): siempre tiene su lista de habilidades
        if (esReliquiaSinArma && !item.reliquia) item.reliquia = { habilidades: [] };

        // Un escudo no tiene daño, solo defensa; una reliquia sin arma no tiene ninguno de los dos ni ataque; un
        // instrumento no tiene daño, sino objetivos
        if (campoDanno) campoDanno.style.display = esEscudo || esReliquiaSinArma || instrumento ? "none" : "";
        const inputObjetivos = elemento.querySelector(".inputObjetivosEquipo");
        inputObjetivos?.closest(".campo-numero")?.toggleAttribute("hidden", !instrumento);
        if (inputObjetivos && document.activeElement !== inputObjetivos) inputObjetivos.value = objetivosInstrumento(item);
        const inputBloqueos = elemento.querySelector(".inputBloqueosEquipo");
        inputBloqueos?.closest(".campo-numero")?.toggleAttribute("hidden", item.tipo !== "gran_escudo");
        if (inputBloqueos && document.activeElement !== inputBloqueos) inputBloqueos.value = bloqueosEscudo(item);
        if (btnUsar) btnUsar.hidden = esReliquiaSinArma || (!ARMAS[item.tipo] && !puedeDarPunetazo(propEquipo));
        if (campoDefensa) campoDefensa.style.display = esEscudo ? "" : "none";
        if (inputDefensa && document.activeElement !== inputDefensa) {
            inputDefensa.value = item.defensa ?? 0;
        }
        if (btnUsar) actualizarBotonUsar(btnUsar, propEquipo);
        actualizarBotonLanzar(elemento, propEquipo);
        pintarEnergiaMano(elemento.querySelector(".energia-mano"), propEquipo);
        pintarBotonTransfusion(elemento.querySelector(".btn-transfusion"), propEquipo);

        if (select) {
            select.value = item.tipo || "";
            select.dataset.valorActual = select.value;
        }

        const tieneTipo = Boolean(item.tipo && item.tipo !== "");
        if (detalles) {
            detalles.style.display = tieneTipo ? "flex" : "none";
        }

        // Sin modo master: el tipo se ve como texto y la tarjeta vacía invita a equipar desde el inventario
        const textoTipo = elemento.querySelector(".tipoEquipoTexto");
        if (textoTipo) {
            const tipoTexto = select?.selectedOptions[0]?.textContent ?? item.tipo;
            // Un arma reliquia lleva " · Reliquia"; una reliquia sin arma ya se llama así
            const marca = esReliquia(item) && item.tipo !== TIPO_RELIQUIA ? "Reliquia" : "";
            textoTipo.textContent = !tieneTipo ? "" : [tipoTexto, marca].filter(Boolean).join(" · ");
        }
        const vacio = elemento.querySelector(".equipamiento-vacio");
        if (vacio) vacio.style.display = (!tieneTipo && !MODO_MASTER) ? "" : "none";
        // Cabecera: el icono del equipo (o el de la ranura, apagado, si está vacía) y el nombre solo si hay algo
        if (inputNombre) inputNombre.hidden = !tieneTipo;
        const icono = elemento.querySelector(".equipamiento-icono");
        if (icono) {
            const clave = tieneTipo ? iconoObjeto({ tipo: "equipo", equipo: item }) : (propEquipo === "equipoArmadura" ? "armadura" : "espada");
            if (icono.dataset.icono !== clave) { icono.dataset.icono = clave; icono.innerHTML = iconoSao(clave); }
            icono.classList.toggle("vacio", !tieneTipo);
        }
        actualizarBotonGuardar(elemento.querySelector(".btn-guardar-equipo"), propEquipo);

        if (inputNombre && document.activeElement !== inputNombre) {
            inputNombre.value = item.nombre || "";
        }
        if (inputDanno && document.activeElement !== inputDanno) {
            inputDanno.value = item.danno ?? 0;
        }
        if (inputPen && document.activeElement !== inputPen) {
            inputPen.value = item.penalizacionAtletismo ?? 0;
        }
        if (inputArm && document.activeElement !== inputArm) {
            inputArm.value = item.armadura ?? 0;
        }
        pintarDescripcionEquipo(elemento.querySelector(".equipamiento-descripcion"), item);

        // NPC: acierto y dado (solo en armas de ataque)
        const inputAcierto = elemento.querySelector(".inputAciertoEquipo");
        const selectDado = elemento.querySelector(".selectDadoEquipo");
        const esArmaAtaque = Boolean(ARMAS[item.tipo]) && !esEscudo && !instrumento;
        inputAcierto?.closest(".campo-numero")?.toggleAttribute("hidden", !esArmaAtaque);
        selectDado?.closest(".campo-numero")?.toggleAttribute("hidden", !esArmaAtaque);
        if (inputAcierto && document.activeElement !== inputAcierto) inputAcierto.value = item.acierto ?? 0;
        if (selectDado && document.activeElement !== selectDado) selectDado.value = item.dado ?? "";
        pintarCargador(elemento.querySelector(".cargador-arma"), item, propEquipo);
    });
    if (personaje.esNpc) ajustarManosNpc();
    actualizarBloquesElementales();
}

/* NPC: cada brazo se ve con el nombre de su parte, y si no tiene esa parte no se ve. Sin el otro brazo no se puede
   llevar un arma a dos manos en este. */
function ajustarManosNpc() {
    [["manoIzquierda", "izquierda", "derecha"], ["manoDerecha", "derecha", "izquierda"]].forEach(([prop, id, otro]) => {
        const tarjeta = document.querySelector(`.${prop}.equipamiento`);
        if (!tarjeta) return;
        const parte = parteNpc(personaje, id);
        if (!parte) {
            tarjeta.style.display = "none";
            return;
        }
        const dosManos = TIPOS_DOS_MANOS.includes(personaje[prop]?.tipo);
        const titulo = tarjeta.querySelector(".tituloMano");
        if (titulo) titulo.innerText = dosManos && tieneParte(personaje, otro) ? `${parte.nombre} (dos manos):` : `${parte.nombre}:`;
        if (!tieneParte(personaje, otro)) {
            tarjeta.querySelectorAll(".tipoEquipo option").forEach(opcion => {
                if (TIPOS_DOS_MANOS.includes(opcion.value)) opcion.disabled = true;
            });
        }
    });
    if (!tieneParte(personaje, "izquierda") || !tieneParte(personaje, "derecha")) {
        document.querySelector(".equipamiento-manos-grid")?.classList.remove("dos-manos");
    }
}

/* Valores elementales del equipo ______________________________________________
   Un campo con el icono de cada elemento. Dos campos de Equipamiento los usan:
   - resistencias (armaduras): restan el daño de ese elemento a cada impacto;
   - dannoElemental (armas): se suma a cada ataque, aparte del físico.
   En las tarjetas (.bloque-elemental[data-elemental]) solo se ven los elementos con valor y el bloque
   entero se oculta si no hay ninguno; en modo master se ven todos para poder editarlos.
   En el formulario de objetos van plegados en un acordeón. */

const TEXTO_ELEMENTAL = {
    resistencias: (etiqueta) => `Resistencia a ${etiqueta}`,
    dannoElemental: (etiqueta) => `Daño de ${etiqueta}`,
    debilidades: (etiqueta, clave) => clave === "hemorragia"
        ? "Vulnerabilidad a la hemorragia (se suma a ×1: 0,5 = ×1,5; −0,5 = ×0,5)"
        : `Debilidad a ${etiqueta} (multiplicador, 0 = ninguna)`
};
/* Claves de cada campo: las debilidades incluyen la hemorragia */
const clavesElementales = (campo) => (campo === "debilidades" ? DEBILIDADES : ELEMENTOS);
/* Las debilidades son multiplicadores con decimales; el resto, enteros */
const cargarElementales = (campo, valores) => (campo === "debilidades" ? cargarDebilidades(valores) : cargarValoresElementales(valores));

/* Campos del formulario de objetos: id del contenedor, del acordeón y prefijo de los inputs */
const FORMULARIO_ELEMENTAL = {
    resistencias: { contenedor: "objetoResistencias", acordeon: "detallesResistenciasObjeto", prefijo: "objetoRes_" },
    dannoElemental: { contenedor: "objetoDannoElemental", acordeon: "detallesDannoElementalObjeto", prefijo: "objetoElem_" },
    debilidades: { contenedor: "objetoDebilidades", acordeon: "detallesDebilidadesObjeto", prefijo: "objetoDeb_" }
};

function campoElemental(campo, elemento, atributosInput = "") {
    const info = TIPOS_DANNO[elemento];
    const nombre = TEXTO_ELEMENTAL[campo](info.etiqueta.toLowerCase(), elemento);
    const minimo = campo === "debilidades" ? MIN_DEBILIDAD[elemento] ?? 0 : 0;
    return `<label class="campo-elemental" title="${nombre}" style="${estiloColor(info)}">
        <span class="icono-elemental">${iconoSao(info.icono)}</span>
        <input type="number" class="sin-paso" min="${minimo}" value="0" data-elemento="${elemento}" aria-label="${nombre}" ${campo === "debilidades" ? 'step="0.25" data-decimal' : ""} ${atributosInput}>
    </label>`;
}

/* El icono se colorea en cuanto el valor pasa de 0 */
function marcarElementalesActivos(contenedor) {
    contenedor.querySelectorAll("input[data-elemento]").forEach(input => {
        input.closest(".campo-elemental").classList.toggle("activa", (Number(input.value) || 0) !== 0);
    });
}

/* ¿La tarjeta muestra ese campo? Resistencias, la armadura; daño elemental, un arma de ataque */
function tarjetaUsaElemental(item, campo) {
    if (campo === "resistencias") return TIPOS_ARMADURA.includes(item?.tipo);
    // Debilidades: la armadura de un NPC
    if (campo === "debilidades") return TIPOS_ARMADURA.includes(item?.tipo) && Boolean(personaje.esNpc);
    return Boolean(ARMAS[item?.tipo]) && !ARMAS[item.tipo].escudo && !ARMAS[item.tipo].instrumento;
}

/* Equipo al que pertenece un bloque elemental: el de la ranura de su tarjeta (manos, armadura o parte de un NPC) */
const equipoDeBloque = (bloque) => equipoDeRanura(personaje, ranuraDeTarjeta(bloque));

function inicializarBloquesElementales() {
    document.querySelectorAll(".equipamiento .bloque-elemental").forEach(bloque => {
        const campo = bloque.dataset.elemental;
        const valores = bloque.querySelector(".valores-elementales");
        valores.innerHTML = clavesElementales(campo).map(elemento => campoElemental(campo, elemento, MODO_MASTER ? "" : "readonly")).join("");
        valores.addEventListener("input", (e) => {
            const elemento = e.target.dataset.elemento;
            const item = equipoDeBloque(bloque);
            if (!elemento || !item) return;
            item[campo] = cargarElementales(campo, { ...item[campo], [elemento]: e.target.value });
            if (campo === "debilidades") personaje.calcularCaracteristicas();
            marcarElementalesActivos(valores);
        });
    });

    for (const [campo, { contenedor, prefijo }] of Object.entries(FORMULARIO_ELEMENTAL)) {
        const elemento = document.getElementById(contenedor);
        elemento.innerHTML = clavesElementales(campo).map(e => campoElemental(campo, e, `id="${prefijo}${e}"`)).join("");
        elemento.addEventListener("input", () => marcarElementalesActivos(elemento));
    }
}

/* Repinta los bloques de todas las tarjetas (también las de las partes de un NPC, que se crean después) */
function actualizarBloquesElementales() {
    document.querySelectorAll(".equipamiento .bloque-elemental").forEach(bloque => {
        const item = equipoDeBloque(bloque);
        const campo = bloque.dataset.elemental;
        let visibles = 0;
        bloque.querySelectorAll("input[data-elemento]").forEach(input => {
            const valor = Number(item?.[campo]?.[input.dataset.elemento]) || 0;
            if (document.activeElement !== input) input.value = valor;
            const campoEl = input.closest(".campo-elemental");
            campoEl.classList.toggle("activa", valor !== 0);
            campoEl.hidden = !(MODO_MASTER || valor !== 0);
            if (!campoEl.hidden) visibles++;
        });
        bloque.hidden = !tarjetaUsaElemental(item, campo) || visibles === 0;
    });
}

/* Formulario de objetos: rellenar, leer y reiniciar los valores elementales */
function rellenarElementalesFormulario(campo, valores) {
    const { contenedor, acordeon, prefijo } = FORMULARIO_ELEMENTAL[campo];
    const claves = clavesElementales(campo);
    claves.forEach(elemento => { document.getElementById(prefijo + elemento).value = valores?.[elemento] || 0; });
    // El acordeón se abre solo si el objeto ya tiene alguno
    document.getElementById(acordeon).open = claves.some(elemento => Number(valores?.[elemento]) !== 0 && valores?.[elemento] != null);
    marcarElementalesActivos(document.getElementById(contenedor));
}

function leerElementalesFormulario(campo) {
    const { prefijo } = FORMULARIO_ELEMENTAL[campo];
    return cargarElementales(campo, Object.fromEntries(
        clavesElementales(campo).map(elemento => [elemento, document.getElementById(prefijo + elemento).value])));
}

/* Estados al acertar (estadosAlAcertar.js) en los formularios de objetos y de artes: un acordeón con una fila por
   estado (estado, potencia, turnos o permanente y probabilidad). acordeon = el <details>, que se abre solo si hay
   alguno. opciones: { probabilidad (columna %), cura (fichas Provoca / Cura; curando se puede elegir "Todos los
   negativos", CURAR_NEGATIVOS), turnos (sin ellos, la comida: dura hasta el descanso corto), permanente (false: sin la
   casilla Permanente, siempre por turnos; la magia de Sacro) }; configurar(opciones) las cambia sin perder las filas.
   Devuelve { rellenar(lista), leer(), configurar(opciones) }. */
function crearEditorEstadosAlAcertar(acordeon, opcionesIniciales = {}) {
    const contenedor = acordeon.querySelector(".editor-estados-acertar");
    const POR_DEFECTO = { probabilidad: true, cura: false, turnos: true, permanente: true };
    let config = { ...POR_DEFECTO, ...opcionesIniciales };
    let estados = [];
    // Cada fila guarda todo ({ clave, valor, turnos, probabilidad, quitar }); leer() da lo que piden las opciones
    const normalizar = (datos) => {
        if (datos?.clave === CURAR_NEGATIVOS) return { clave: CURAR_NEGATIVOS, valor: 1, turnos: 3, probabilidad: 100, quitar: true };
        const estado = cargarEstadoAlAcertar(datos);
        if (!estado) return null;
        if (!config.permanente && estado.turnos === TURNOS_PERMANENTE) estado.turnos = 3;
        return { ...estado, quitar: Boolean(datos.quitar) };
    };
    const opciones = (clave, cura) => (cura ? `<option value="${CURAR_NEGATIVOS}" ${clave === CURAR_NEGATIVOS ? "selected" : ""} title="Salvo oscuridad y embriaguez">Todos los negativos</option>` : "")
        + Object.entries(ESTADOS_INFO)
            .map(([valor, info]) => `<option value="${valor}" ${valor === clave ? "selected" : ""}>${escaparHtml(info.etiqueta)}</option>`).join("");
    const idEditor = `editor-estados-${Math.random().toString(36).slice(2, 8)}`; // nombres de los radios Provoca / Cura
    const pintar = () => {
        contenedor.innerHTML = `
            <ul class="lista-estados-acertar">${estados.map((estado, i) => {
                const permanente = estado.turnos === TURNOS_PERMANENTE;
                const cura = config.cura && estado.quitar;
                const conValor = Boolean(ESTADOS_INFO[estado.clave]?.unidad) && !cura;
                const radio = (valor, texto, marcado, titulo) => `<label class="casilla-tipo" title="${titulo}">
                    <input type="radio" name="${idEditor}-${i}" data-campo="quitar" value="${valor}" ${marcado ? "checked" : ""}> ${texto}</label>`;
                return `<li class="fila-estado-acertar" data-index="${i}">
                    ${config.cura ? `<span class="fichas-modo-estado" role="radiogroup" aria-label="Provoca o cura">
                        ${radio(0, "Provoca", !cura, "El objeto provoca el estado")}${radio(1, "Cura", cura, "El objeto quita el estado")}</span>` : ""}
                    <select data-campo="clave" aria-label="Estado">${opciones(estado.clave, cura)}</select>
                    <label title="${conValor ? escaparHtml(ESTADOS_INFO[estado.clave].unidad) : cura ? "Cura el estado" : "Este estado no tiene potencia"}">${estado.clave === "hemorragia" && !cura ? "Acumula" : "Potencia"}
                        <input type="number" data-campo="valor" min="1" value="${estado.valor}" ${conValor ? "" : "disabled"}></label>
                    ${estado.clave === "hemorragia" && !cura ? `<label title="Al explotar quita el 30 % de los PV máximos más un 10 % por punto (como mucho el 80 %)">Potencia
                        <input type="number" data-campo="potencia" min="0" max="${MAX_POTENCIA_HEMORRAGIA}" value="${estado.potencia || 0}"></label>` : ""}
                    ${config.turnos ? `<label>Turnos <input type="number" data-campo="turnos" min="1" value="${permanente ? 3 : estado.turnos}" ${permanente || cura ? "disabled" : ""}></label>
                    ${config.permanente ? `<label><input type="checkbox" data-campo="permanente" ${permanente ? "checked" : ""} ${cura ? "disabled" : ""}> Permanente</label>` : ""}` : ""}
                    ${config.probabilidad ? `<label title="Probabilidad de que se aplique al acertar">% <input type="number" data-campo="probabilidad" data-incremento="5" min="1" max="100" value="${estado.probabilidad}"></label>` : ""}
                    <button type="button" class="btn-objeto" data-accion="quitar" title="Quitar estado" aria-label="Quitar estado">${iconoSao("descartar")}</button>
                </li>`;
            }).join("")}</ul>
            ${!config.turnos && estados.length ? `<p class="pista-estados-acertar">Duran hasta el descanso corto</p>` : ""}
            ${estados.length < MAX_ESTADOS_AL_ACERTAR ? `<button type="button" class="btn-anadir-ranura" data-accion="anadir" title="Añadir estado" aria-label="Añadir estado">+</button>` : ""}`;
    };
    contenedor.addEventListener("click", (e) => {
        const accion = e.target.closest("[data-accion]")?.dataset.accion;
        if (accion === "anadir") {
            estados.push(normalizar({ clave: "veneno" }));
        } else if (accion === "quitar") {
            estados.splice(Number(e.target.closest("[data-index]").dataset.index), 1);
        } else return;
        reproducir("click");
        pintar();
    });
    contenedor.addEventListener("change", (e) => {
        const fila = e.target.closest("[data-index]");
        const campoEstado = e.target.dataset.campo;
        if (!fila || !campoEstado) return;
        const i = Number(fila.dataset.index);
        const estado = { ...estados[i] };
        if (campoEstado === "clave") Object.assign(estado, { clave: e.target.value, valor: undefined, turnos: undefined });
        else if (campoEstado === "permanente") estado.turnos = e.target.checked ? TURNOS_PERMANENTE : 3;
        else if (campoEstado === "quitar") {
            estado.quitar = e.target.value === "1";
            // "Todos los negativos" solo existe curando
            if (!estado.quitar && estado.clave === CURAR_NEGATIVOS) Object.assign(estado, { clave: "veneno", valor: undefined, turnos: undefined });
        }
        else estado[campoEstado] = e.target.value;
        estados[i] = normalizar(estado) ?? estados[i];
        pintar();
    });
    return {
        rellenar(lista) {
            estados = (Array.isArray(lista) ? structuredClone(lista) : []).map(normalizar).filter(Boolean).slice(0, MAX_ESTADOS_AL_ACERTAR);
            acordeon.open = estados.length > 0;
            pintar();
        },
        configurar(nuevas) {
            const siguiente = { ...POR_DEFECTO, ...nuevas };
            if (JSON.stringify(siguiente) === JSON.stringify(config)) return;
            config = siguiente;
            pintar();
        },
        leer: () => estados.map(({ clave, valor, turnos, probabilidad, quitar, potencia }) => {
            const curar = config.cura && quitar;
            const estado = { clave, valor: curar ? 0 : valor, turnos: !config.turnos || curar ? TURNOS_PERMANENTE : turnos };
            if (!curar && clave === "hemorragia" && potencia > 0) estado.potencia = potencia;
            if (config.probabilidad) estado.probabilidad = probabilidad;
            if (config.cura) estado.quitar = curar;
            return estado;
        })
    };
}

/* Editor del apoyo (apoyo.js) de un arte o un cristal, dentro de su ranura desplegable (.editor-apoyo): por área,
   modificadores y estados, cada uno con su duración (turnos o hasta el descanso corto; nunca permanente). Con "por
   área" todo dura 1 turno. leer() devuelve el apoyo normalizado o null */
function crearEditorApoyo(acordeon) {
    const contenedor = acordeon.querySelector(".editor-apoyo");
    let apoyo = { area: false, estados: [], modificadores: [] };
    const opcionesEstado = (clave) => Object.entries(ESTADOS_INFO)
        .map(([valor, info]) => `<option value="${valor}" ${valor === clave ? "selected" : ""}>${escaparHtml(info.etiqueta)}</option>`).join("");
    const duracion = (entrada) => `
        <label>Turnos <input type="number" data-campo="turnos" min="1" max="${MAX_TURNOS_APOYO}" value="${entrada.turnos || 1}" ${apoyo.area || entrada.descansoCorto ? "disabled" : ""}></label>
        <label class="casilla-tipo" title="Dura hasta el descanso corto"><input type="checkbox" data-campo="descansoCorto" ${entrada.descansoCorto ? "checked" : ""} ${apoyo.area ? "disabled" : ""}> Descanso corto</label>`;
    const quitar = `<button type="button" class="btn-objeto" data-accion="quitar" title="Quitar" aria-label="Quitar">${iconoSao("descartar")}</button>`;
    const pintar = () => {
        const llenos = apoyo.modificadores.length >= MAX_MODIFICADORES_APOYO && apoyo.estados.length >= MAX_ESTADOS_APOYO;
        contenedor.innerHTML = `
            <div class="ranura" title="Dura 1 turno y cada uno lo aplica cuando quiera (también desde el historial de avisos)">
                <span class="ranura-icono" data-icono="apoyo"></span>
                <label class="ranura-etiqueta">Por área (1 turno)</label>
                <input type="checkbox" data-campo="area" ${apoyo.area ? "checked" : ""}>
            </div>
            <p class="pista-form">Lo aplica quien pulse el pop-up: las mejoras los aliados y las penalizaciones los enemigos.</p>
            <ul class="lista-estados-acertar">
                ${apoyo.modificadores.map((mod, i) => `<li class="fila-estado-acertar" data-tipo="mod" data-index="${i}">
                    <select class="listValores" data-campo="modificado" aria-label="Atributo">${opcionesAtributo(mod.modificado)}</select>
                    <input type="number" data-campo="numero" aria-label="Cantidad" value="${mod.numero}">
                    ${duracion(mod)}${quitar}</li>`).join("")}
                ${apoyo.estados.map((estado, i) => {
                    const conValor = Boolean(ESTADOS_INFO[estado.clave]?.unidad);
                    return `<li class="fila-estado-acertar" data-tipo="estado" data-index="${i}">
                        <select data-campo="clave" aria-label="Estado">${opcionesEstado(estado.clave)}</select>
                        <label>Potencia <input type="number" data-campo="valor" min="1" value="${estado.valor || 1}" ${conValor ? "" : "disabled"}></label>
                        ${duracion(estado)}${quitar}</li>`;
                }).join("")}
            </ul>
            ${llenos ? "" : `<div class="botones-ranura">
                ${apoyo.modificadores.length < MAX_MODIFICADORES_APOYO ? `<button type="button" class="btn-pastilla-sao" data-accion="anadirMod">+ Modificador</button>` : ""}
                ${apoyo.estados.length < MAX_ESTADOS_APOYO ? `<button type="button" class="btn-pastilla-sao" data-accion="anadirEstado">+ Estado</button>` : ""}
            </div>`}`;
        pintarIconos(contenedor);
    };
    contenedor.addEventListener("click", (e) => {
        const accion = e.target.closest("[data-accion]")?.dataset.accion;
        if (accion === "anadirMod") apoyo.modificadores.push({ modificado: "combate", numero: 1, turnos: 1, descansoCorto: false });
        else if (accion === "anadirEstado") apoyo.estados.push({ clave: "aturdido", valor: 1, turnos: 1, descansoCorto: false });
        else if (accion === "quitar") {
            const fila = e.target.closest("[data-index]");
            (fila.dataset.tipo === "mod" ? apoyo.modificadores : apoyo.estados).splice(Number(fila.dataset.index), 1);
        } else return;
        reproducir("click");
        pintar();
    });
    contenedor.addEventListener("change", (e) => {
        const campoApoyo = e.target.dataset.campo;
        if (!campoApoyo) return;
        if (campoApoyo === "area") { apoyo.area = e.target.checked; pintar(); return; }
        const fila = e.target.closest("[data-index]");
        if (!fila) return;
        const entrada = (fila.dataset.tipo === "mod" ? apoyo.modificadores : apoyo.estados)[Number(fila.dataset.index)];
        if (campoApoyo === "descansoCorto") entrada.descansoCorto = e.target.checked;
        else if (campoApoyo === "numero") entrada.numero = numeroModificador(entrada.modificado, e.target.value);
        else if (["turnos", "valor"].includes(campoApoyo)) entrada[campoApoyo] = Math.max(1, parseInt(e.target.value) || 1);
        else entrada[campoApoyo] = e.target.value;
        pintar();
    });
    return {
        rellenar(datos) {
            const cargado = cargarApoyo(datos);
            apoyo = cargado ? structuredClone(cargado) : { area: false, estados: [], modificadores: [] };
            // Lo de descanso corto se guarda con 0 turnos: en el editor se propone 1 por si se desmarca
            [...apoyo.estados, ...apoyo.modificadores].forEach(entrada => { if (!entrada.turnos) entrada.turnos = 1; });
            acordeon.open = Boolean(cargado);
            pintar();
        },
        leer: () => cargarApoyo(apoyo)
    };
}

/* Descripción del objeto equipado (la que se le puso al crearlo en el inventario) */
function pintarDescripcionEquipo(parrafo, item) {
    if (!parrafo) return;
    const texto = item?.descripcion?.trim() ?? "";
    parrafo.textContent = texto;
    parrafo.style.display = texto ? "" : "none";
}

/* Botón Usar: atacar con el arma o activar el escudo ____________________________ */

const ETIQUETAS_MANO = { manoIzquierda: "Mano izquierda", manoDerecha: "Mano derecha" };

/* Gasta las acciones necesarias ("todas" = el turno entero); si no se puede, pregunta si hacerlo
   igualmente (p. ej. una reacción o una excepción del máster). Es síncrona (la llaman los módulos de reglas): deja la
   pregunta apuntada y devuelve false; conEmbriaguez pregunta y repite la acción, así que siempre se llama dentro de él */
let preguntaSinAcciones = null; // { titulo, texto } de la acción en curso
let hacerSinAcciones = false;   // ya se ha aceptado hacerla igualmente
function gastarAccionesOConfirmar(partes, descripcion) {
    if (!(partes === "todas" ? gastarTodas(personaje) : gastarVarias(personaje, partes)) && !hacerSinAcciones) {
        const incapacitado = estaIncapacitado(personaje);
        const motivo = incapacitado
            ? "No puedes actuar (paralizado o dormido)."
            : "No te quedan acciones para hacerlo.";
        preguntaSinAcciones = { titulo: incapacitado ? "No puedes actuar" : "Sin acciones", texto: `${motivo} ¿${descripcion} igualmente?` };
        return false;
    }
    // Borracho: la acción se gasta pero sale mal (devuelve false y quien llama no hace nada más)
    return !fallaPorEmbriaguez(descripcion);
}

/* Embriaguez __________________________________________________________________
 * Con habilidades por debajo de 0, cada acción puede fallar (10 % por habilidad, embriaguez.js).
 * Las acciones con coste lo tiran en gastarAccionesOConfirmar; las que no gastan (tiradas, comer,
 * equipar artes) llaman a fallaPorEmbriaguez directamente. falloEmbriaguez avisa a quien llamó de que
 * el "no" viene de aquí, para no enseñar además el aviso normal de "no se puede". */
let falloEmbriaguez = false;
/* Apartado de MENSAJES_BORRACHO de la acción en curso (arte, sigilo, equipo, objeto, ataque o general);
   lo pone quien inicia la acción, porque gastarAccionesOConfirmar solo recibe la descripción */
let categoriaAccion = "general";

function fallaPorEmbriaguez(descripcion, categoria = categoriaAccion) {
    const fallo = tirarFalloEmbriaguez(personaje, categoria);
    if (!fallo) return false;
    falloEmbriaguez = true;
    const nombre = String(personaje.nombre ?? "").trim() || "Alguien";
    reproducir("mensaje");
    emitirEvento("borracho", {
        titulo: `${nombre} ha hecho algo absurdo`,
        subtitulo: `Embriaguez · intentaba: ${descripcion}`,
        lineas: [
            fallo.mensaje,
            `${Math.round(fallo.probabilidad * 100)} % de fallar (bajo 0: ${fallo.habilidades.join(", ")})`
        ]
    });
    return true;
}

/* Ejecuta una acción del apartado indicado y dice si ha fallado por la embriaguez. Si no quedan acciones, pregunta y, si
   se acepta, la ejecuta otra vez desde el principio: la acción no puede cambiar nada antes de gastar */
async function conEmbriaguez(categoria, accion) {
    const intentar = (sinAcciones) => {
        falloEmbriaguez = false;
        categoriaAccion = categoria;
        preguntaSinAcciones = null;
        hacerSinAcciones = sinAcciones;
        try {
            const resultado = accion();
            return { resultado, fallo: falloEmbriaguez, pregunta: preguntaSinAcciones };
        } finally {
            falloEmbriaguez = false;
            categoriaAccion = "general";
            preguntaSinAcciones = null;
            hacerSinAcciones = false;
        }
    };
    const intento = intentar(false);
    if (!intento.pregunta || !(await confirmarSaoYVolver(intento.pregunta))) return intento;
    return intentar(true);
}

/* Acciones que gasta usar lo que hay en una mano (en un NPC, las de su parte; npc.js) */
function partesDeManoEquipo(propEquipo) {
    if (personaje.esNpc) return partesDeEquipoNpc(personaje, PARTE_DE_MANO[propEquipo]);
    return partesDeMano(propEquipo, ARMAS[personaje[propEquipo]?.tipo]?.manos === 2);
}

/* Nombre de la mano para los pop-ups: en un NPC, el de su parte */
const etiquetaMano = (propEquipo) => (personaje.esNpc && parteNpc(personaje, PARTE_DE_MANO[propEquipo])?.nombre) || ETIQUETAS_MANO[propEquipo];

function usarEquipo(propEquipo) {
    const item = personaje[propEquipo];
    const arma = ARMAS[item?.tipo];
    if (!arma) {
        if (puedeDarPunetazo(propEquipo)) atacarSinArma("puno", partesDeMano(propEquipo, false), `Puñetazo · ${etiquetaMano(propEquipo)}`, propEquipo);
        return;
    }
    if (arma.fuego) {
        dispararArma(propEquipo, `Disparo con ${arma.etiqueta.toLowerCase()} · ${arma.manos === 2 ? "Dos manos" : etiquetaMano(propEquipo)}`);
        return;
    }
    if (arma.instrumento) {
        tocarInstrumento(item, partesDeManoEquipo(propEquipo), `${arma.manos === 2 ? "Dos manos" : etiquetaMano(propEquipo)}`);
        return;
    }
    const contexto = contextoAtaque(item.tipo);
    usarItemEquipo(item, partesDeManoEquipo(propEquipo),
        `Ataque con ${arma.etiqueta.toLowerCase()} · ${arma.manos === 2 ? "Dos manos" : etiquetaMano(propEquipo)}`,
        () => prepararAtaque(personaje, propEquipo, obtenerConfiguracionTirada(contexto).modos), contexto);
}

/* Tocar un instrumento (instrumentos.js): tirada de Carisma + Inteligencia (dado medio, alto a dos manos) para
   convencer hasta `objetivos` objetivos a la vez. Gasta las acciones de sus manos; la resolución la lleva el máster */
async function tocarInstrumento(item, partes, subtitulo) {
    const contexto = contextoInstrumento(personaje, item.tipo);
    const { modos, criticoFacil } = obtenerConfiguracionTirada(contexto);
    const tirada = prepararInstrumento(personaje, item, modos);
    if (!tirada) return;
    const { resultado: tocado } = await conEmbriaguez("general", () => gastarAccionesOConfirmar(partes, `Tocar ${tirada.nombre}`));
    if (!tocado) { actualizarTodo(); return; } // borracho o sin acciones
    ejecutarTirada({
        nombreAccion: tirada.nombre,
        subtitulo: `Convencer · ${subtitulo}`,
        valorHabilidad: tirada.valorHabilidad,
        etiquetaHabilidad: tirada.etiquetaHabilidad,
        valorCaracteristica: tirada.valorCaracteristica,
        etiquetaCaracteristica: tirada.etiquetaCaracteristica,
        modoTirada: tirada.modo,
        criticoFacil,
        bonificador: tirada.bonificador,
        etiquetaBonificador: tirada.bonificador > 0 ? "Ventaja extra" : "Desventaja extra",
        etiquetaTotal: "CARISMA",
        notas: tirada.notas,
        convencer: true
    });
    actualizarTodo();
}

/* Puñetazo y patada (05-combate-y-estados.md §1.1): para todos los personajes, no los NPC */
function puedeDarPunetazo(propEquipo) {
    return !personaje.esNpc && MANOS_PUNO.includes(propEquipo) && sinEquipo(personaje, propEquipo);
}
const MANOS_PUNO = ["manoIzquierda", "manoDerecha"];

/* Tirada y daño de un ataque sin arma, gastando esas acciones (la embriaguez puede hacerlo fallar). Un puñetazo suelta
   toda la energía de Sacro de su mano (golpeConEnergia), que se pierde aunque falle */
async function atacarSinArma(tipo, partes, subtitulo, mano = null) {
    const { criticoFacil, modos } = obtenerConfiguracionTirada(contextoAtaque(tipo));
    const ataque = prepararAtaqueSinArma(personaje, tipo, modos);
    if (!ataque) return;
    const { resultado: atacado } = await conEmbriaguez("ataque", () => gastarAccionesOConfirmar(partes, tipo === "patada" ? "Dar una patada" : "Dar un puñetazo"));
    if (!atacado) { actualizarTodo(); return; } // borracho o sin acciones
    ejecutarTirada({
        nombreAccion: ataque.nombre,
        subtitulo,
        valorHabilidad: ataque.valorHabilidad,
        etiquetaHabilidad: ataque.etiquetaHabilidad,
        valorCaracteristica: ataque.valorCaracteristica,
        etiquetaCaracteristica: ataque.etiquetaCaracteristica,
        modoTirada: ataque.modo,
        criticoFacil,
        bonificador: ataque.bonificador,
        etiquetaBonificador: ataque.bonificador > 0 ? "Ventaja extra" : "Desventaja extra",
        etiquetaTotal: "ATAQUE",
        calcularDanno: (resultado) => {
            const golpe = calcularDannoSinArma(personaje, tipo, esCritico(resultado));
            return mano ? golpeConEnergia(personaje, golpe, mano) : golpe;
        }
    });
    if (mano) quitarEnergia(personaje, mano);
    actualizarTodo();
}

/* Energía de Sacro guardada en una mano (13-sacro.md §7): fichas de sus elementos en la tarjeta y "Ofrecer" (sin
   tirada ni bonificador CaC: un pop-up de daño que el otro acepta pulsándolo; gasta la acción de esa mano) */
function pintarEnergiaMano(bloque, mano) {
    if (!bloque) return;
    const energia = energiaEnMano(personaje, mano);
    bloque.hidden = !energia || personaje.esNpc;
    if (bloque.hidden) {
        if (bloque.dataset.firma) { bloque.innerHTML = ""; bloque.dataset.firma = ""; }
        return;
    }
    const firma = JSON.stringify(energia);
    if (bloque.dataset.firma === firma) return;
    bloque.dataset.firma = firma;
    const cuenta = new Map();
    energia.dedos.forEach(dedo => cuenta.set(dedo.elemento, (cuenta.get(dedo.elemento) ?? 0) + 1));
    const danno = dannoEnergia(personaje, mano).map(e => `${e.cantidad} ${e.etiqueta} (${ELEMENTOS_SACRO[e.elemento].textoDanno})`).join(", ");
    const turnos = PLAYS_ENERGIA - energia.plays;
    bloque.innerHTML = [...cuenta].map(([clave, n]) => {
        const info = ELEMENTOS_SACRO[clave];
        return `<span class="energia-elemento icono-activo" style="${estiloColor(info)}" title="${escaparHtml(`${info.que}: daño de ${info.textoDanno}`)}">${iconoSao(info.icono)}${escaparHtml(info.etiqueta)}${n > 1 ? ` ×${n}` : ""}</span>`;
    }).join("")
        + `<span class="energia-aviso">Daño ${escaparHtml(danno)}. ${turnos > 1 ? "Se pierde al segundo Play" : "Se pierde al pulsar Play"} o al descansar.</span>`
        + botonObjeto("ofrecerEnergia", "aligi", "Aligi");
}

/* Transfusión de sangre (13-sacro.md §9): botón en la tarjeta de una mano libre (sin nada equipado ni energía) o de la
   que lleva un arma a dos manos (gasta una de las dos, como el inventario), solo para personajes del Underworld; abre
   #modalTransfusion (interfazSacro.js) */
function pintarBotonTransfusion(boton, mano) {
    if (!boton) return;
    const conDosManos = TIPOS_DOS_MANOS.includes(personaje[mano]?.tipo);
    boton.hidden = personaje.esNpc || !puedeUsarMagia(personaje) || !(manoVacia(personaje, mano) || conDosManos);
    if (boton.hidden) return;
    if (!boton.dataset.icono) {
        boton.dataset.icono = "transfusion";
        boton.innerHTML = iconoSao("transfusion");
        boton.title = "Transfusión de sangre";
        boton.setAttribute("aria-label", "Transfusión de sangre");
    }
}
document.getElementById("divEquipamiento")?.addEventListener("click", (e) => {
    const boton = e.target.closest(".btn-transfusion");
    if (!boton || boton.hidden) return;
    const mano = getPropiedadEquipo(boton.closest(".equipamiento"));
    if (!mano) return;
    reproducir("click");
    abrirTransfusion(mano);
});

const nuevoIdUnico = () => globalThis.crypto?.randomUUID?.() ?? `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
async function ofrecerEnergia(mano) {
    const energia = energiaEnMano(personaje, mano);
    if (!energia) return;
    const descripcion = `Ofrecer ${describirEnergia(energia)}`;
    const { resultado: ofrecida } = await conEmbriaguez("general", () => gastarAccionesOConfirmar(partesDeMano(mano, false), descripcion));
    if (!ofrecida) { actualizarTodo(); return; }
    mostrarPopupDanno({
        titulo: `${personaje.nombre || "Alguien"} ofrece energía`,
        subtitulo: `${describirEnergia(energia)} · ${ETIQUETAS_MANO[mano]}`,
        descripcion: "Sin tirada: quien la recibe la acepta pulsando el bloque (también tú). Solo la puede coger uno.",
        // Golpe único: lo coge el primero que lo pulse, también quien la ofrece (eventos.js, "golpeCogido")
        golpes: golpesOfrecerEnergia(personaje, mano).map(golpe => ({ ...golpe, unico: true, idUnico: nuevoIdUnico() }))
    });
    quitarEnergia(personaje, mano);
    actualizarTodo();
}
document.getElementById("divEquipamiento")?.addEventListener("click", (e) => {
    const boton = e.target.closest('.energia-mano button[data-accion="ofrecerEnergia"]');
    if (!boton) return;
    const mano = getPropiedadEquipo(boton.closest(".equipamiento"));
    if (!mano) return;
    reproducir("click");
    ofrecerEnergia(mano);
});

/* Botón de patada de la tarjeta de armadura: gasta las piernas */
function pintarBotonPatada() {
    const boton = document.querySelector(".equipoArmadura .btn-patada");
    if (!boton) return;
    boton.hidden = personaje.esNpc;
    if (boton.hidden) return;
    if (!boton.dataset.icono) {
        boton.dataset.icono = "patada";
        boton.innerHTML = iconoSao("patada");
    }
    const sinAccion = !puedeGastarVarias(personaje, ["pies"]);
    const titulo = `Dar una patada (bonificador CaC ${Math.max(0, personaje.dFisico)} ×${multPatada(personaje)}; gasta las piernas)${sinAccion ? " · Sin acciones disponibles" : ""}`;
    boton.title = titulo;
    boton.setAttribute("aria-label", titulo);
    boton.classList.toggle("sin-accion", sinAccion);
}

document.querySelector(".equipoArmadura .btn-patada")?.addEventListener("click", () => {
    if (!personaje.esNpc) atacarSinArma("patada", ["pies"], "Patada · Piernas");
});

/* NPC: usar el equipo de una de sus partes que no son brazos (cola, boca...) */
function usarEquipoParte(id) {
    const parte = parteNpc(personaje, id);
    const item = parte?.equipo;
    if (!ARMAS[item?.tipo]) return;
    if (TIPOS_DOS_MANOS.includes(item.tipo) && !item.parteSecundaria) {
        mostrarPopupInfo("No se puede usar", ["Elige la otra parte que ocupa el arma a dos manos."]);
        return;
    }
    if (esArmaFuego(item)) {
        dispararArma(`parte:${id}`, `Disparo con ${parte.nombre.toLowerCase()}`);
        return;
    }
    if (esInstrumento(item)) {
        tocarInstrumento(item, partesDeEquipoNpc(personaje, id), parte.nombre);
        return;
    }
    const contexto = contextoAtaque(item.tipo);
    usarItemEquipo(item, partesDeEquipoNpc(personaje, id), `Ataque con ${parte.nombre.toLowerCase()}`,
        () => prepararAtaqueNpc(personaje, item, obtenerConfiguracionTirada(contexto).modos), contexto);
}

/* Usa un escudo (lo activa o lo guarda) o ataca con un arma, gastando esas acciones */
async function usarItemEquipo(item, partes, subtitulo, preparar, contexto = {}) {
    const arma = ARMAS[item?.tipo];
    if (!arma) return;
    const nombre = item.nombre?.trim() || arma.etiqueta;

    // Escudo: al usarlo suma su defensa hasta tu siguiente turno; volver a pulsar lo guarda
    if (arma.escudo) {
        if (item.enUso) {
            item.enUso = false;
        } else {
            const inhabilitado = motivoEscudoInhabilitado(personaje, item, "levantar");
            if (inhabilitado) return mostrarPopupInfo("No se puede", [escaparHtml(inhabilitado)]);
            const { resultado: usado } = await conEmbriaguez("ataque", () => gastarAccionesOConfirmar(partes, `Usar ${nombre}`));
            if (!usado) { actualizarTodo(); return; } // borracho: la acción se ha gastado igual
            levantarEscudo(personaje, item);
        }
        personaje.calcularCaracteristicas();
        actualizarTodo();
        return;
    }

    const { criticoFacil } = obtenerConfiguracionTirada(contexto);
    const ataque = preparar();
    if (!ataque) return;
    const { resultado: atacado } = await conEmbriaguez("ataque", () => gastarAccionesOConfirmar(partes, `Atacar con ${nombre}`));
    if (!atacado) { actualizarTodo(); return; } // borracho: la acción se ha gastado igual

    ejecutarTirada({
        nombreAccion: ataque.nombre,
        subtitulo,
        valorHabilidad: ataque.valorHabilidad,
        etiquetaHabilidad: ataque.etiquetaHabilidad,
        valorCaracteristica: ataque.valorCaracteristica,
        etiquetaCaracteristica: ataque.etiquetaCaracteristica,
        modoTirada: ataque.modo,
        criticoFacil: criticoFacil,
        bonificador: ataque.bonificador,
        etiquetaBonificador: ataque.bonificador > 0 ? "Ventaja extra" : "Desventaja extra",
        etiquetaTotal: "ATAQUE",
        calcularDanno: (resultado) => calcularDannoAtaque(personaje, item, esCritico(resultado))
    });
    // La poción aplicada al arma se gasta en este ataque
    item.pocionAplicada = null;
    actualizarTodo();
}

/* Disparar un arma de fuego (armasFuego.js) de una mano o de una parte de un NPC ("parte:<id>"): gasta las acciones de
   las manos del arma y hace hasta `disparos` disparos, uno por bala, cada uno con su tirada y su pop-up. Disparar
   saca del sigilo, sin bonus. Los golpes llevan armaFuego (no cuentan para la notoriedad ni dan recompensa al matar) */
async function dispararArma(ranura, subtitulo) {
    const item = equipoDeRanura(personaje, ranura);
    const motivo = motivoNoDisparar(personaje, ranura);
    if (motivo) {
        mostrarPopupInfo("No se puede disparar", [escaparHtml(motivo)]);
        return;
    }
    const nombre = nombreArmaFuego(item);
    const { modos, criticoFacil } = obtenerConfiguracionTirada(contextoAtaque(item.tipo));
    if (!prepararDisparo(personaje, item, modos)) return;
    const { resultado: disparado } = await conEmbriaguez("ataque", () => gastarAccionesOConfirmar(partesDeArmaFuego(personaje, ranura), `Disparar ${nombre}`));
    if (!disparado) { actualizarTodo(); return; } // borracho: la acción se ha gastado igual, pero no sale ninguna bala
    if (personaje.enSigilo) salirDeSigilo(personaje);
    const total = disparosPosibles(personaje, item);
    for (let i = 0; i < total; i++) {
        const bala = sacarBala(personaje, item);
        if (!bala) break;
        const ataque = prepararDisparo(personaje, item, modos);
        ejecutarTirada({
            nombreAccion: ataque.nombre,
            subtitulo: total > 1 ? `${subtitulo} · disparo ${i + 1}/${total}` : subtitulo,
            valorHabilidad: ataque.valorHabilidad,
            etiquetaHabilidad: ataque.etiquetaHabilidad,
            valorCaracteristica: ataque.valorCaracteristica,
            etiquetaCaracteristica: ataque.etiquetaCaracteristica,
            modoTirada: ataque.modo,
            criticoFacil,
            bonificador: ataque.bonificador,
            etiquetaBonificador: ataque.bonificador > 0 ? "Ventaja extra" : "Desventaja extra",
            etiquetaTotal: "DISPARO",
            calcularDanno: (resultado) => calcularDannoDisparo(personaje, item, bala, esCritico(resultado))
        });
    }
    actualizarTodo();
}

/* Lanzar una lanza o un cuchillo: misma tirada que el ataque, daño con el bonificador a distancia.
   Gasta la acción de esa mano (las dos si es a dos manos); el arma sale de la mano a personaje.armasLanzadas
   y se recoge con su icono junto al título de Equipamiento (pintarArmasLanzadas). */
async function lanzarEquipo(propEquipo) {
    const item = personaje[propEquipo];
    const arma = ARMAS[item?.tipo];
    const motivo = motivoNoLanzar(personaje, propEquipo);
    if (motivo) {
        mostrarPopupInfo("No se puede lanzar", [escaparHtml(motivo)]);
        return;
    }
    const nombre = item.nombre?.trim() || arma.etiqueta;
    const { modos, criticoFacil } = obtenerConfiguracionTirada(contextoAtaque(item.tipo));
    const ataque = prepararAtaque(personaje, propEquipo, modos);
    if (!ataque) return;
    const partes = partesDeMano(propEquipo, arma.manos === 2);
    const { resultado: lanzado, fallo } = await conEmbriaguez("ataque", () => gastarAccionesOConfirmar(partes, `Lanzar ${nombre}`));
    // Borracho: la acción se ha gastado, pero el arma no sale de la mano
    if (!lanzado || fallo) { actualizarTodo(); return; }

    // El daño se calcula con el arma tal como está (la poción aplicada va en el golpe)
    const lanzada = { ...item };
    ejecutarTirada({
        nombreAccion: ataque.nombre,
        subtitulo: `Lanzamiento de ${arma.etiqueta.toLowerCase()} · ${arma.manos === 2 ? "Dos manos" : ETIQUETAS_MANO[propEquipo]}`,
        valorHabilidad: ataque.valorHabilidad,
        etiquetaHabilidad: ataque.etiquetaHabilidad,
        valorCaracteristica: ataque.valorCaracteristica,
        etiquetaCaracteristica: ataque.etiquetaCaracteristica,
        modoTirada: ataque.modo,
        criticoFacil,
        bonificador: ataque.bonificador,
        etiquetaBonificador: ataque.bonificador > 0 ? "Ventaja extra" : "Desventaja extra",
        etiquetaTotal: "ATAQUE",
        calcularDanno: (resultado) => calcularDannoLanzamientoArma(personaje, lanzada, esCritico(resultado))
    });
    lanzarArma(personaje, propEquipo);
    actualizarTodo();
}

/* Icono de lanzar de la tarjeta de una mano (solo lanzas y cuchillos; distinto para cada uno) */
const ICONO_LANZAR = { cuchillo: "lanzarCuchillo", lanza: "lanzarLanza" };
const ICONO_RECOGER = { cuchillo: "recogerCuchillo", lanza: "recogerLanza" };

function actualizarBotonLanzar(tarjeta, propEquipo) {
    const boton = tarjeta.querySelector(".btn-lanzar-equipo");
    if (!boton) return;
    const item = personaje[propEquipo];
    const lanzable = Boolean(ARMAS[item?.tipo]?.lanzable);
    boton.hidden = !lanzable;
    if (!lanzable) return;
    if (boton.dataset.icono !== item.tipo) {
        boton.dataset.icono = item.tipo;
        boton.innerHTML = iconoSao(ICONO_LANZAR[item.tipo] ?? "lanzarCuchillo");
    }
    const partes = partesDeMano(propEquipo, ARMAS[item.tipo].manos === 2);
    const sinAccion = !puedeGastarVarias(personaje, partes);
    const nombre = item.nombre?.trim() || ARMAS[item.tipo].etiqueta;
    boton.title = `Lanzar ${nombre} (daño ${Number(item.danno) || 0} + ${Math.max(0, personaje.dDistancia)} a distancia; queda en el suelo hasta recogerla)`
        + (sinAccion ? " · Sin acciones disponibles" : "");
    boton.setAttribute("aria-label", boton.title);
    boton.classList.toggle("sin-accion", sinAccion);
}

/* Iconos de recoger, a la derecha del título de Equipamiento: uno por arma lanzada */
function pintarArmasLanzadas() {
    const caja = document.getElementById("armasLanzadas");
    const armas = personaje.armasLanzadas;
    caja.hidden = !armas.length;
    const html = armas.map(({ mano, equipo }, i) => {
        const nombre = equipo.nombre?.trim() || ARMAS[equipo.tipo].etiqueta;
        const motivo = motivoNoRecoger(personaje, i);
        const destino = destinoRecoger(personaje, i) === "mano" ? `a la ${ETIQUETAS_MANO[mano].toLowerCase()}` : "al inventario";
        const titulo = motivo ? `${nombre} (lanzada): ${motivo}` : `Recoger ${nombre} (va ${destino})`;
        return `<button type="button" class="btn-recoger-arma${motivo ? " sin-accion" : ""}" data-index="${i}"
            title="${escaparHtml(titulo)}" aria-label="${escaparHtml(titulo)}">${iconoSao(ICONO_RECOGER[equipo.tipo] ?? "recogerCuchillo")}</button>`;
    }).join("");
    if (caja.dataset.html !== html) {
        caja.dataset.html = html;
        caja.innerHTML = html;
    }
}

function inicializarArmasLanzadas() {
    document.getElementById("armasLanzadas").addEventListener("click", async (e) => {
        const boton = e.target.closest(".btn-recoger-arma");
        if (!boton) return;
        reproducir("click");
        const indice = Number(boton.dataset.index);
        const { resultado, fallo } = await conEmbriaguez("equipo", () => recogerArma(personaje, indice, gastarAccionesOConfirmar));
        actualizarTodo();
        if (!fallo && !resultado.ok) mostrarPopupInfo("No se puede recoger", resultado.resumen.map(escaparHtml));
    });
}

/** Antes de un descanso: si hay armas lanzadas sin recoger, avisa de que se pierden. false = no descansar */
async function confirmarPerderArmasLanzadas() {
    const armas = personaje.armasLanzadas;
    if (!armas.length) return true;
    const nombres = armas.map(({ equipo }) => equipo.nombre?.trim() || ARMAS[equipo.tipo].etiqueta).join(", ");
    return confirmarSao({ titulo: "Armas sin recoger", texto: `Si descansas sin recogerlas, pierdes: ${nombres}. ¿Descansar igualmente?` });
}

/* Botón Guardar de cada tarjeta: lleva lo equipado al inventario */
function actualizarBotonGuardar(boton, ranura) {
    if (!boton) return;
    const tiene = ranuraTieneEquipo(personaje, ranura);
    boton.style.display = tiene ? "" : "none";
    if (!tiene) return;
    const motivo = motivoNoGuardar(personaje, ranura);
    const coste = esZonaSegura(personaje) ? "en zona segura no gasta acciones"
        : ranura === "equipoArmadura" ? "gasta todas las acciones del turno"
        : ranura.startsWith("accesorio-") ? "gasta la acción de una mano libre" : "gasta la acción de esa mano";
    // En la base, con el inventario lleno, va al baúl (guardarEquipado)
    const destino = baulAccesible(personaje) && !hayHuecoLibre(personaje) ? "Guardar en el baúl (el inventario está lleno)" : "Guardar en el inventario";
    boton.title = motivo ? `No se puede guardar: ${motivo}` : `${destino} (${coste})`;
    boton.setAttribute("aria-label", boton.title);
    boton.classList.toggle("sin-accion", Boolean(motivo));
}

async function guardarEnInventario(ranura) {
    reproducir("click");
    const { resultado, fallo } = await conEmbriaguez("equipo", () => guardarEquipado(personaje, ranura, gastarAccionesOConfirmar));
    actualizarTodo();
    if (fallo) return;
    mostrarPopupInfo(resultado.ok ? "Guardado en el inventario" : "No se puede guardar", resultado.resumen.map(escaparHtml));
}

function actualizarBotonUsar(boton, propEquipo) {
    if (!ARMAS[personaje[propEquipo]?.tipo] && puedeDarPunetazo(propEquipo)) return pintarBotonPuno(boton, propEquipo);
    pintarBotonUsar(boton, personaje[propEquipo], partesDeManoEquipo(propEquipo));
}

/* Botón de usar de una mano vacía: puñetazo */
function pintarBotonPuno(boton, propEquipo) {
    if (boton.dataset.icono !== "puno") {
        boton.dataset.icono = "puno";
        boton.innerHTML = iconoSao("puno");
    }
    const sinAccion = !puedeGastarVarias(personaje, partesDeMano(propEquipo, false));
    const energia = energiaEnMano(personaje, propEquipo);
    const titulo = `Dar un puñetazo (bonificador CaC ${Math.max(0, personaje.dFisico)}${energia ? ` + energía: ${describirEnergia(energia)}` : ""})${sinAccion ? " · Sin acciones disponibles" : ""}`;
    boton.title = titulo;
    boton.setAttribute("aria-label", titulo);
    boton.disabled = false;
    boton.classList.remove("en-uso");
    boton.classList.toggle("sin-accion", sinAccion);
}

/* Icono y texto del botón de usar de un equipo (mano o parte de un NPC) */
function pintarBotonUsar(boton, item, partes) {
    const arma = ARMAS[item?.tipo];
    if (!arma) return;

    // Icono de la habilidad Combate (atacar) o su versión con escudo (usarlo); distinto del icono del arma de la
    // cabecera para no confundirlos. Solo se regenera si cambia
    const icono = arma.escudo ? "usarEscudo" : arma.instrumento ? "tocarInstrumento" : "combate";
    if (boton.dataset.icono !== icono) {
        boton.dataset.icono = icono;
        boton.innerHTML = iconoSao(icono);
    }

    const nombre = item.nombre?.trim() || arma.etiqueta;
    let titulo;
    if (arma.fuego) {
        const disparos = disparosPosibles(personaje, item);
        const bala = tieneBalasInfinitas(personaje, item) ? Number(item.dannoBala) || 0 : null;
        titulo = disparos
            ? `Disparar ${nombre} (${disparos} disparo${disparos === 1 ? "" : "s"}; daño ${Number(item.danno) || 0} + ${bala ?? "la bala"})`
            : `${nombre}: cargador vacío, recarga el arma`;
    } else if (arma.escudo && !item.enUso && motivoEscudoInhabilitado(personaje, item, "levantar")) {
        titulo = `${nombre}: ${motivoEscudoInhabilitado(personaje, item, "levantar")}`;
    } else if (arma.escudo) {
        titulo = item.enUso
            ? `${nombre} en uso: +${item.defensa || 0} de defensa hasta tu siguiente turno. Clic para guardarlo.`
            : `Usar ${nombre}: suma ${item.defensa || 0} a tu defensa hasta tu siguiente turno y ${bloqueosEscudo(item) > 1 ? `bloquea ${bloqueosEscudo(item)} ataques` : "bloquea un ataque"}.`;
    } else if (arma.instrumento) {
        const objetivos = objetivosInstrumento(item);
        titulo = `Tocar ${nombre}: convencer hasta ${objetivos} objetivo${objetivos === 1 ? "" : "s"} (Carisma + Inteligencia, dado ${arma.manos === 2 ? "alto" : "medio"})`;
    } else if (personaje.esNpc) {
        titulo = `Atacar con ${nombre} (acierto ${aciertoNpc(personaje, item)}, daño ${Number(item.danno) || 0})`;
    } else {
        titulo = `Atacar con ${nombre} (daño ${Number(item.danno) || 0} + ${Math.max(0, personaje.dFisico)} de bonificador)`;
    }
    if (!(arma.escudo && item.enUso) && !puedeGastarVarias(personaje, partes)) {
        titulo += " · Sin acciones disponibles";
    }
    boton.title = titulo;
    boton.setAttribute("aria-label", titulo);
    // Arma de fuego sin balas: desactivado, con el motivo en el título
    // Escudo inhabilitado: desactivado (salvo para bajarlo si sigue levantado)
    boton.disabled = (Boolean(arma.fuego) && !disparosPosibles(personaje, item))
        || (!item.enUso && Boolean(motivoEscudoInhabilitado(personaje, item, "levantar")))
        // Levantado e inhabilitado: no se puede guardar
        || (item.enUso && Boolean(motivoEscudoInhabilitado(personaje, item, "guardar")));
    boton.classList.toggle("en-uso", Boolean(arma.escudo && item.enUso));
    boton.classList.toggle("sin-accion", !(arma.escudo && item.enUso) && !puedeGastarVarias(personaje, partes));
}

/* Modificadores de equipo (manos, armadura y accesorios) _____________________ */
// Cada <ul class="mods-equipo" data-mods="..."> apunta a los modificadores de su objeto:
// "manoIzquierda", "manoDerecha", "equipoArmadura" o "accesorio-N".

function listaModsEquipo(clave) {
    if (!clave) return null;
    const objeto = clave.startsWith("accesorio-")
        ? personaje.accesorios[Number(clave.slice("accesorio-".length))]
        : personaje[clave];
    if (!objeto) return null;
    if (!Array.isArray(objeto.modificadores)) objeto.modificadores = [];
    return objeto.modificadores;
}

function pintarModsEquipo(ul) {
    const lista = listaModsEquipo(ul.dataset.mods);
    if (!lista) return;

    // Sin modo máster no se editan aquí: fichas de solo lectura ("Combate +1", en verde o rojo)
    if (!MODO_MASTER) {
        const html = lista.map(mod => {
            const numero = Number(mod.numero) || 0;
            return `<li class="mod-ficha ${numero > 0 ? "mod-positivo" : numero < 0 ? "mod-negativo" : ""}">${escaparHtml(etiquetaAtributo(mod.modificado))} ${conSigno(numero)}</li>`;
        }).join("");
        if (ul.dataset.html !== html) {
            ul.dataset.html = html;
            ul.innerHTML = html;
        }
        return;
    }

    // Las filas solo se regeneran si cambia el número de modificadores, para no perder el foco
    if (ul.children.length !== lista.length) {
        ul.innerHTML = lista.map((mod, index) => `
            <li class="mod-equipo" data-index="${index}">
                <select class="listValores" aria-label="Atributo">${opcionesAtributo(mod.modificado)}</select>
                <input type="number" class="cantidadMod" aria-label="Cantidad" title="Cantidad (negativa para restar)">
                <button type="button" class="btn-objeto quitar-mod" title="Eliminar modificador" aria-label="Eliminar modificador">${iconoSao("descartar")}</button>
            </li>`).join("");
    }

    lista.forEach((mod, index) => {
        const fila = ul.children[index];
        const select = fila.querySelector(".listValores");
        const inputCantidad = fila.querySelector(".cantidadMod");
        const numero = Number(mod.numero) || 0;
        if (document.activeElement !== select && select.querySelector(`option[value="${mod.modificado}"]`)) select.value = mod.modificado;
        if (document.activeElement !== inputCantidad) inputCantidad.value = numero;
        inputCantidad.toggleAttribute("data-decimal", esModificadorDecimal(mod.modificado)); // las debilidades admiten decimales
        fila.classList.toggle("mod-positivo", numero > 0);
        fila.classList.toggle("mod-negativo", numero < 0);
    });
}

function parseModificadoresEquipo() {
    document.querySelectorAll("#divEquipamiento .mods-equipo[data-mods]").forEach(pintarModsEquipo);
}

/* Un único listener por tipo de evento para toda la sección de equipamiento */
function inicializarModsEquipo() {
    const contenedor = document.getElementById("divEquipamiento");

    contenedor.addEventListener("click", (e) => {
        // Guardar un accesorio (las manos y la armadura tienen su propio listener)
        const guardarAccesorio = e.target.closest(".btn-guardar-equipo[data-ranura]");
        if (guardarAccesorio) {
            guardarEnInventario(guardarAccesorio.dataset.ranura);
            return;
        }

        const botonAnadir = e.target.closest(".btn-anadir-mod-equipo");
        if (botonAnadir) {
            const ul = botonAnadir.closest(".equipamiento, .tarjeta-accesorio")?.querySelector(".mods-equipo[data-mods]");
            const lista = ul && listaModsEquipo(ul.dataset.mods);
            if (!lista) return;
            // Los modificadores de equipo duran mientras se lleve el objeto
            lista.push(new Modificador("", "atletismo", 0, TURNOS_PERMANENTE));
            personaje.calcularCaracteristicas();
            actualizarTodo();
            ul.lastElementChild?.querySelector(".listValores")?.focus();
            return;
        }

        const quitar = e.target.closest(".mods-equipo .quitar-mod");
        if (quitar) {
            const lista = listaModsEquipo(quitar.closest(".mods-equipo").dataset.mods);
            if (!lista) return;
            lista.splice(Number(quitar.closest(".mod-equipo").dataset.index), 1);
            personaje.calcularCaracteristicas();
            actualizarTodo();
        }
    });

    contenedor.addEventListener("change", (e) => {
        const fila = e.target.closest(".mods-equipo .mod-equipo");
        if (!fila) return;
        const mod = listaModsEquipo(fila.closest(".mods-equipo").dataset.mods)?.[Number(fila.dataset.index)];
        if (!mod) return;
        if (e.target.classList.contains("listValores")) mod.modificado = e.target.value;
        if (e.target.classList.contains("cantidadMod")) mod.numero = numeroModificador(mod.modificado, e.target.value);
        personaje.calcularCaracteristicas();
        actualizarTodo();
    });

    // Nombre de los accesorios
    contenedor.addEventListener("input", (e) => {
        if (!e.target.classList.contains("inputNombreAccesorio")) return;
        const accesorio = personaje.accesorios[Number(e.target.closest(".tarjeta-accesorio").dataset.index)];
        if (accesorio) accesorio.nombre = e.target.value;
    });
}

/* Habilidades de reliquia (reglas en reliquias.js) _________________________ */
// Cada .reliquia-habilidades está dentro de la tarjeta de su ranura (mano o reliquia).
// Solo se editan aquí en modo master; si no, solo se usan (se crean en el formulario de objetos).
// Las filas solo se regeneran si cambia cuántas hay.

function filaHabilidadReliquia(indice, conUsar = true, editable = true) {
    const soloLectura = editable ? "" : "readonly";
    return `<li class="habilidad-reliquia" data-index="${indice}">
        <div class="habilidad-fila">
            <input type="text" class="nombreHabilidad" placeholder="Nombre de la habilidad" aria-label="Nombre de la habilidad" ${soloLectura}>
            <label class="habilidad-enfriamiento" title="Turnos de enfriamiento tras usarla">Enfr.
                <input type="number" min="0" class="enfriamientoHabilidad" aria-label="Enfriamiento en turnos" ${soloLectura}></label>
            ${conUsar ? `<button type="button" class="btn-usar-habilidad"></button>` : ""}
            ${!editable ? "" : conUsar
                ? `<button type="button" class="quitar-habilidad" title="Eliminar habilidad" aria-label="Eliminar habilidad">×</button>`
                // En el formulario de objetos (sin usar): icono de descartar, como el resto de filas
                : `<button type="button" class="btn-objeto quitar-habilidad" title="Eliminar habilidad" aria-label="Eliminar habilidad">${iconoSao("descartar")}</button>`}
        </div>
        <textarea class="descripcionHabilidad" rows="2" placeholder="Qué hace (sale como notificación al usarla)" aria-label="Descripción de la habilidad" ${soloLectura}></textarea>
    </li>`;
}

/* Pinta nombre, enfriamiento y descripción de cada fila sin pisar el campo con el foco */
function rellenarFilasHabilidades(ul, habilidades) {
    habilidades.forEach((habilidad, i) => {
        const fila = ul.children[i];
        const campos = [
            [".nombreHabilidad", habilidad.nombre],
            [".enfriamientoHabilidad", habilidad.enfriamiento],
            [".descripcionHabilidad", habilidad.descripcion]
        ];
        for (const [selector, valor] of campos) {
            const campo = fila.querySelector(selector);
            if (document.activeElement !== campo) campo.value = valor;
        }
    });
}

/* Ranura de la tarjeta que contiene el elemento: "manoIzquierda", "manoDerecha" o "accesorio-N" */
function ranuraDeTarjeta(elemento) {
    const accesorio = elemento.closest(".tarjeta-accesorio");
    if (accesorio) return `accesorio-${accesorio.dataset.index}`;
    const parte = elemento.closest(".tarjeta-parte-npc");
    if (parte) return `parte:${parte.dataset.parte}`;
    return getPropiedadEquipo(elemento.closest(".equipamiento"));
}

/* Pastilla de una habilidad de reliquia (en la tarjeta solo se lee y se usa; se edita en Extras), con el estilo de los efectos:
   nombre, enfriamiento en segmentos (llenos = cargado), descripción y Usar con el icono de Atletismo */
function pastillaHabilidadReliquia(ranura, equipo, habilidad, i) {
    const coste = ranura.startsWith("accesorio-") ? "la acción de un brazo"
        : TIPOS_DOS_MANOS.includes(equipo.tipo) ? "las acciones de las dos manos" : "la acción de esa mano";
    const nombre = habilidad.nombre.trim() || "Habilidad";
    const total = Math.max(0, Number(habilidad.enfriamiento) || 0);
    const restante = Math.max(0, Number(habilidad.restante) || 0);
    const texto = !total ? "Sin enfriamiento"
        : restante > 0 ? `Faltan ${restante} turno${restante === 1 ? "" : "s"}` : `Lista · enfriamiento ${total} t`;
    const dibujados = Math.min(MAX_SEGMENTOS_ESTADO, total);
    const llenos = Math.round(dibujados * (total ? (total - restante) / total : 1));
    const segmentos = Array.from({ length: dibujados }, (_, n) => `<i${n < llenos ? ' class="on"' : ""}></i>`).join("");
    // Sin acciones sale atenuado como el de atacar, pero se puede pulsar (pide confirmación)
    const sinAccion = !puedeGastarVarias(personaje, partesParaUsar(personaje, ranura));
    const titulo = motivoNoUsarHabilidad(personaje, ranura, i)
        ?? `Usar ${nombre}: muestra su descripción y gasta ${coste}${sinAccion ? " · Sin acciones disponibles" : ""}`;
    const descripcion = habilidad.descripcion.trim()
        ? `<span class="efecto-descripcion" title="${escaparHtml(habilidad.descripcion)}">${escaparHtml(habilidad.descripcion)}</span>` : "";
    return `<li class="habilidad-reliquia pastilla-reliquia efecto-equipo${restante > 0 ? " en-enfriamiento" : ""}" data-index="${i}">
        <span class="efecto-icono">${iconoSao("reliquia")}</span>
        <span class="efecto-texto"><b>${escaparHtml(nombre)}</b>
            <span class="segmentos-estado">${segmentos}<span class="txt">${texto}</span></span>${descripcion}</span>
        <button type="button" class="btn-usar-habilidad btn-usar-icono${sinAccion ? " sin-accion" : ""}" ${restante > 0 ? "disabled" : ""}
            title="${escaparHtml(titulo)}" aria-label="${escaparHtml(titulo)}">${iconoSao("usarHabilidad")}</button>
    </li>`;
}

function pintarHabilidadesReliquia() {
    document.querySelectorAll("#divEquipamiento .reliquia-habilidades").forEach(caja => {
        const ranura = ranuraDeTarjeta(caja);
        const equipo = equipoDeRanura(personaje, ranura);
        const visible = Boolean(equipo?.tipo) && esReliquia(equipo);
        caja.hidden = !visible;
        if (!visible) return;

        // Pastillas de solo lectura (se editan en Extras, #modalExtrasEquipo); se regeneran solo si cambian
        const habilidades = equipo.reliquia.habilidades;
        const html = `<div class="equipamiento-mods-header"><span>Habilidades de reliquia:</span></div>
            ${habilidades.length
                ? `<ul class="lista-efectos-equipo">${habilidades.map((h, i) => pastillaHabilidadReliquia(ranura, equipo, h, i)).join("")}</ul>`
                : `<p class="lista-vacia">Sin habilidades</p>`}`;
        if (caja.dataset.html !== html) {
            caja.dataset.html = html;
            caja.innerHTML = html;
        }
    });
}

async function usarHabilidad(ranura, indice) {
    const equipo = equipoDeRanura(personaje, ranura);
    const habilidad = equipo?.reliquia?.habilidades?.[indice];
    if (!habilidad) return;
    const { resultado, fallo } = await conEmbriaguez("general", () => usarHabilidadReliquia(personaje, ranura, indice, gastarAccionesOConfirmar));
    actualizarTodo();
    if (fallo) return;
    const nombre = habilidad.nombre.trim() || "Habilidad";
    reproducir(resultado.ok ? "mensaje" : "click");
    const titulo = resultado.ok ? `${nombre} · ${equipo.nombre?.trim() || "Reliquia"}` : `No se puede: ${nombre}`;
    // Usada: se comparte en la sala (texto plano; el pintor respeta los saltos de línea). Si falla, solo aquí
    if (resultado.ok) {
        emitirEvento("reliquia", { titulo, subtitulo: "Reliquia", lineas: resultado.resumen });
        return;
    }
    mostrarPopupInfo(escaparHtml(titulo), resultado.resumen.map(linea => escaparHtml(linea).replace(/\n/g, "<br>")));
}

function inicializarHabilidadesReliquia() {
    const contenedor = document.getElementById("divEquipamiento");
    const datosFila = (elemento) => {
        const ranura = ranuraDeTarjeta(elemento);
        const indice = Number(elemento.closest(".habilidad-reliquia")?.dataset.index);
        return { ranura, indice, habilidad: equipoDeRanura(personaje, ranura)?.reliquia?.habilidades?.[indice] };
    };

    contenedor.addEventListener("click", (e) => {
        const usar = e.target.closest(".btn-usar-habilidad");
        if (usar) {
            const { ranura, indice } = datosFila(usar);
            usarHabilidad(ranura, indice);
        }
    });
}

/* Efectos del equipo (reglas en efectosEquipo.js) ____________________________ */
// Cada .efectos-equipo está en la tarjeta de su ranura (manos, armadura, accesorios). Se crean y
// editan en el formulario de objetos o, con el equipo puesto, en Extras; aquí solo se ven y se usan las activas.

/* Coste de usar un efecto activo, en texto */
function textoCosteEfecto(ranura, efecto) {
    const partes = partesDeEfecto(personaje, ranura);
    const accion = !partes.length ? "" : partes.length > 1 ? "las acciones de las dos manos" : "la acción de esa mano";
    return [efecto.costePA > 0 ? `${efecto.costePA} PA` : "", accion].filter(Boolean).join(" y ") || "nada";
}

/* Línea de un efecto: modificadores (pasivas) o coste y daño (activas) */
function detalleEfecto(efecto) {
    if (efecto.tipo === "pasiva") return textoModificadores(efecto.modificadores) || "";
    const partes = [`${efecto.costePA} PA`];
    if (efecto.haceDanno) {
        if (efecto.danno > 0) partes.push(`Daño +${efecto.danno}`);
        if (efecto.golpes > 1) partes.push(`${efecto.golpes} golpes`);
        if (efecto.atraviesaArmadura) partes.push("Atraviesa armadura");
    }
    // El daño elemental y los efectos al acertar cuentan aunque no haga daño físico
    const elemental = textoElemental(efecto.dannoElemental, "+");
    if (elemental) partes.push(elemental);
    const estados = describirEstadosAlAcertar(efecto.estadosAlAcertar);
    if (estados) partes.push(`Al acertar: ${estados}`);
    return partes.join(" · ");
}

function filaEfectoEquipo(ranura, efecto, i) {
    const detalle = escaparHtml(detalleEfecto(efecto));
    // Se editan y se quitan en Extras (#modalExtrasEquipo), no desde la tarjeta
    const editar = "";
    // Descripción: hasta dos líneas (el resto se corta con …); entera al pasar el ratón
    const descripcion = efecto.descripcion?.trim()
        ? `<span class="efecto-descripcion" title="${escaparHtml(efecto.descripcion)}">${escaparHtml(efecto.descripcion)}</span>` : "";
    if (efecto.tipo === "pasiva") {
        return `<li class="efecto-equipo pasiva" data-index="${i}" role="button" tabindex="0" title="Ver detalle">
            <span class="efecto-icono">${iconoSao("artePasiva")}</span>
            <span class="efecto-texto"><b>${escaparHtml(efecto.nombre)}</b><small>${detalle}</small>${descripcion}</span>
            ${editar}
        </li>`;
    }
    const motivo = motivoNoUsarEfecto(personaje, ranura, i);
    const partes = partesDeEfecto(personaje, ranura);
    const sinAccion = partes.length > 0 && !puedeGastarVarias(personaje, partes);
    const titulo = motivo ?? `Usar ${efecto.nombre}: gasta ${textoCosteEfecto(ranura, efecto)}${sinAccion ? " · Sin acciones disponibles" : ""}`;
    return `<li class="efecto-equipo activa" data-index="${i}">
        <span class="efecto-icono">${iconoSao("arteActiva")}</span>
        <span class="efecto-texto"><b>${escaparHtml(efecto.nombre)}<small> - ${detalle}</small></b>${descripcion}</span>
        <button type="button" class="btn-usar-efecto btn-usar-icono${sinAccion ? " sin-accion" : ""}" ${motivo ? "disabled" : ""} title="${escaparHtml(titulo)}" aria-label="${escaparHtml(titulo)}">${iconoSao("usarHabilidad")}</button>
        ${editar}
    </li>`;
}

function pintarEfectosEquipo() {
    document.querySelectorAll("#divEquipamiento .efectos-equipo").forEach(caja => {
        const ranura = ranuraDeTarjeta(caja);
        const equipo = equipoDeRanura(personaje, ranura);
        const efectos = equipo?.tipo ? equipo.efectos ?? [] : [];
        caja.hidden = !efectos.length;
        const html = efectos.length
            ? `<div class="equipamiento-mods-header"><span>Efectos:</span></div>
               <ul class="lista-efectos-equipo">${efectos.map((efecto, i) => filaEfectoEquipo(ranura, efecto, i)).join("")}</ul>`
            : "";
        // Solo se regenera si cambia (no pierde el foco del botón)
        if (caja.dataset.html !== html) {
            caja.dataset.html = html;
            caja.innerHTML = html;
        }
    });
}

async function usarEfecto(ranura, indice) {
    const efecto = equipoDeRanura(personaje, ranura)?.efectos?.[indice];
    if (!efecto) return;
    // Los que no gastan acción no pasan por gastarAccionesOConfirmar: la embriaguez se tira aparte
    const sinAcciones = partesDeEfecto(personaje, ranura).length === 0;
    const { resultado, fallo } = await conEmbriaguez("arte", () => {
        const usado = usarEfectoEquipo(personaje, ranura, indice, gastarAccionesOConfirmar);
        if (usado.ok && sinAcciones) fallaPorEmbriaguez(`Usar ${efecto.nombre}`);
        return usado;
    });
    actualizarTodo();
    if (!fallo) mostrarPopupArte(efecto, resultado, "Efecto");
}

function inicializarEfectosEquipo() {
    const contenedor = document.getElementById("divEquipamiento");
    const datosFila = (elemento) => {
        const ranura = ranuraDeTarjeta(elemento);
        const indice = Number(elemento.closest(".efecto-equipo")?.dataset.index);
        return { ranura, indice, efecto: equipoDeRanura(personaje, ranura)?.efectos?.[indice] };
    };
    const abrirPasiva = (elemento) => {
        const { efecto } = datosFila(elemento);
        if (!efecto) return;
        reproducir("click");
        mostrarDetalleArte(efecto);
    };
    contenedor.addEventListener("click", async (e) => {
        const usar = e.target.closest(".btn-usar-efecto");
        if (usar) {
            reproducir("click");
            const { ranura, indice } = datosFila(usar);
            usarEfecto(ranura, indice);
            return;
        }
        const pasiva = e.target.closest(".efecto-equipo.pasiva");
        if (pasiva) abrirPasiva(pasiva);
    });
    contenedor.addEventListener("keydown", (e) => {
        const pasiva = e.target.closest(".efecto-equipo.pasiva");
        if (!pasiva || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        abrirPasiva(pasiva);
    });
}

/* Extras del equipo puesto: habilidades de reliquia, efectos y estados al acertar ____________________________
 * Solo en modo máster o en un NPC: el botón .btn-extras-equipo de cada tarjeta (manos, armadura, accesorios y
 * partes del NPC) abre #modalExtrasEquipo, que edita una copia y la aplica al aceptar. Un objeto de tipo reliquia
 * siempre lo es; pueden ser reliquia las armas de ataque y los accesorios; los estados al acertar, solo en armas. */
const puedeEditarExtras = () => MODO_MASTER || personaje.esNpc;
const esArmaDeAtaque = (tipo) => Boolean(ARMAS[tipo]) && !ARMAS[tipo].escudo && !ARMAS[tipo].instrumento;
// Las armas de fuego no pueden ser reliquia ni llevar efectos
const puedeSerReliquia = (tipo) => tipo === TIPO_RELIQUIA || tipo === TIPO_ACCESORIO || (esArmaDeAtaque(tipo) && !esArmaFuego(tipo));

function pintarBotonesExtras() {
    document.querySelectorAll("#divEquipamiento .btn-extras-equipo").forEach(boton => {
        const equipo = equipoDeRanura(personaje, ranuraDeTarjeta(boton));
        boton.hidden = !puedeEditarExtras() || !equipo?.tipo;
        if (boton.hidden) return;
        if (!boton.firstElementChild) boton.innerHTML = iconoSao("ajustes");
        const partes = [puedeSerReliquia(equipo.tipo) ? "reliquia" : "", esArmaFuego(equipo.tipo) ? "" : "efectos", esArmaDeAtaque(equipo.tipo) ? "estados al acertar" : ""].filter(Boolean);
        const titulo = `Extras: ${partes.join(", ")}`;
        boton.title = titulo;
        boton.setAttribute("aria-label", titulo);
    });
}

function inicializarExtrasEquipo() {
    const modalEl = document.getElementById("modalExtrasEquipo");
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const campo = (id) => document.getElementById(id);
    const checkReliquia = campo("extrasEsReliquia");
    const listaHabilidades = campo("extrasListaHabilidades");
    const listaEfectos = campo("extrasListaEfectos");
    const editorEstados = crearEditorEstadosAlAcertar(campo("extrasEstados"));
    // Lo que se edita (copia del equipo de la ranura)
    let ranura = null;
    let tipo = "";
    let habilidades = [];
    let efectos = [];

    const pintarResumenes = () => {
        ponerResumen(campo("extrasHabilidades"), habilidades.length ? `${habilidades.length} habilidad${habilidades.length === 1 ? "" : "es"}` : "Ninguna");
        ponerResumen(campo("extrasEfectos"), efectos.map(efecto => efecto.nombre).join(", ") || "Ninguno");
        ponerResumen(campo("extrasEstados"), describirEstadosAlAcertar(editorEstados.leer()) || "Ninguno");
    };
    const pintar = () => {
        const conReliquia = tipo === TIPO_RELIQUIA || (puedeSerReliquia(tipo) && checkReliquia.checked);
        campo("ranuraExtrasReliquia").hidden = !puedeSerReliquia(tipo);
        checkReliquia.disabled = tipo === TIPO_RELIQUIA;
        checkReliquia.closest(".ranura").title = checkReliquia.disabled ? "Una reliquia siempre lo es" : "Con habilidades que se usan a mano y tienen enfriamiento";
        campo("extrasHabilidades").hidden = !conReliquia;
        campo("extrasEstados").hidden = !esArmaDeAtaque(tipo);
        campo("extrasEfectos").hidden = esArmaFuego(tipo);
        listaHabilidades.innerHTML = habilidades.map((_, i) => filaHabilidadReliquia(i, false)).join("");
        rellenarFilasHabilidades(listaHabilidades, habilidades);
        listaEfectos.innerHTML = efectos.map((efecto, i) => `
            <li class="efecto-objeto" data-index="${i}">
                <span class="efecto-icono">${iconoSao(efecto.tipo === "pasiva" ? "artePasiva" : "arteActiva")}</span>
                <span class="efecto-texto"><b>${escaparHtml(efecto.nombre)}</b>
                    <small>${efecto.tipo === "pasiva" ? "Pasiva · " : "Activa · "}${escaparHtml(detalleEfecto(efecto))}</small></span>
                <button type="button" class="btn-objeto editar-efecto" title="Editar efecto" aria-label="Editar efecto">${iconoSao("editar")}</button>
                <button type="button" class="btn-objeto quitar-mod" title="Eliminar efecto" aria-label="Eliminar efecto">${iconoSao("descartar")}</button>
            </li>`).join("") || `<li class="lista-vacia">Sin efectos.</li>`;
        pintarResumenes();
    };

    // Desde el botón de una tarjeta
    document.getElementById("divEquipamiento").addEventListener("click", (e) => {
        const boton = e.target.closest(".btn-extras-equipo");
        if (!boton || !puedeEditarExtras()) return;
        const equipo = equipoDeRanura(personaje, ranuraDeTarjeta(boton));
        if (!equipo?.tipo) return;
        reproducir("click");
        ranura = ranuraDeTarjeta(boton);
        tipo = equipo.tipo;
        checkReliquia.checked = Boolean(equipo.reliquia) || tipo === TIPO_RELIQUIA;
        habilidades = structuredClone(equipo.reliquia?.habilidades ?? []).map(cargarHabilidadReliquia);
        efectos = cargarEfectos(structuredClone(equipo.efectos ?? []));
        editorEstados.rellenar(equipo.estadosAlAcertar ?? []);
        campo("modalExtrasEquipoLabel").textContent = `Extras: ${equipo.nombre?.trim() || etiquetaTipoEquipo(equipo.tipo, equipo)}`;
        // Las ranuras desplegables que ya tienen algo se abren solas
        campo("extrasHabilidades").open = habilidades.length > 0;
        campo("extrasEfectos").open = efectos.length > 0;
        pintar();
        modal.show();
    });

    checkReliquia.addEventListener("change", pintar);
    campo("extrasAnadirHabilidad").addEventListener("click", () => {
        reproducir("click");
        habilidades.push(cargarHabilidadReliquia({ enfriamiento: 1 }));
        pintar();
        listaHabilidades.lastElementChild?.querySelector(".nombreHabilidad")?.focus();
    });
    listaHabilidades.addEventListener("input", (e) => {
        const habilidad = habilidades[Number(e.target.closest(".habilidad-reliquia")?.dataset.index)];
        if (!habilidad) return;
        if (e.target.classList.contains("nombreHabilidad")) habilidad.nombre = e.target.value;
        if (e.target.classList.contains("descripcionHabilidad")) habilidad.descripcion = e.target.value;
        if (e.target.classList.contains("enfriamientoHabilidad")) {
            habilidad.enfriamiento = Math.max(0, parseInt(e.target.value) || 0);
            habilidad.restante = Math.min(habilidad.restante, habilidad.enfriamiento);
        }
        pintarResumenes();
    });
    listaHabilidades.addEventListener("click", (e) => {
        if (!e.target.closest(".quitar-habilidad")) return;
        habilidades.splice(Number(e.target.closest(".habilidad-reliquia").dataset.index), 1);
        pintar();
    });
    // Efectos: el formulario de artes en modo efecto se abre como ventana hija y vuelve aquí
    campo("extrasAnadirEfecto").addEventListener("click", () => {
        reproducir("click");
        abrirEditorEfecto(null, modalEl, (efecto) => { efectos.push(efecto); pintar(); });
    });
    listaEfectos.addEventListener("click", async (e) => {
        const fila = e.target.closest(".efecto-objeto");
        if (!fila) return;
        const i = Number(fila.dataset.index);
        if (e.target.closest(".quitar-mod")) {
            const efecto = efectos[i];
            if (!(await confirmarSao({ titulo: "Eliminar efecto", texto: `¿Eliminar el efecto ${efecto.nombre}?` }))) return;
            efectos.splice(efectos.indexOf(efecto), 1);
            pintar();
        } else if (e.target.closest(".editar-efecto")) {
            reproducir("click");
            abrirEditorEfecto(efectos[i], modalEl, (efecto) => { efectos[i] = efecto; pintar(); });
        }
    });
    campo("extrasEstados").addEventListener("change", pintarResumenes);
    campo("extrasEstados").addEventListener("click", () => requestAnimationFrame(pintarResumenes));

    campo("btnGuardarExtrasEquipo").addEventListener("click", () => {
        const equipo = ranura ? equipoDeRanura(personaje, ranura) : null;
        if (equipo?.tipo) {
            const conReliquia = tipo === TIPO_RELIQUIA || (puedeSerReliquia(tipo) && checkReliquia.checked);
            equipo.reliquia = conReliquia ? { ...(equipo.reliquia ?? {}), habilidades: habilidades.map(cargarHabilidadReliquia) } : null;
            equipo.efectos = efectos;
            if (esArmaDeAtaque(tipo)) equipo.estadosAlAcertar = editorEstados.leer();
            personaje.calcularCaracteristicas();
        }
        reproducir("click");
        modal.hide();
        actualizarTodo();
    });
    // Al cerrarse de verdad (no al abrir el formulario de efectos encima) se olvida la copia
    modalEl.addEventListener("hidden.bs.modal", () => {
        if (seVaAUnaHija(modalEl)) return;
        ranura = null;
    });
}

/* Accesorios _________________________________________________________________ */
const MAX_ACCESORIOS = 3;
const NOMBRES_ARMADURA = { pesada: "pesada", media: "media", ligera: "ligera", ropa: "de ropa", real: "real" };

function motivoBloqueoAccesorio(tipoArmadura, ranuras) {
    if (ranuras === 0) return `La armadura ${NOMBRES_ARMADURA[tipoArmadura] ?? tipoArmadura} no permite accesorios.`;
    return `La armadura ${NOMBRES_ARMADURA[tipoArmadura] ?? tipoArmadura} solo permite ${ranuras}.`;
}

function generarAccesorios() {
    const contenedor = document.getElementById("listaAccesorios");
    if (!contenedor) return;
    const tipoArmadura = tipoArmaduraDe(personaje); // sin armadura cuenta como ropa
    // Un NPC no tiene límite: siempre tiene una ranura libre más (ranurasAccesorio en objetos.js)
    const ranuras = ranurasAccesorio(personaje);
    const tarjetas = personaje.esNpc ? ranuras : MAX_ACCESORIOS;

    if (!Array.isArray(personaje.accesorios)) personaje.accesorios = [];
    while (personaje.accesorios.length < ranuras) {
        personaje.accesorios.push(new Equipamiento("", "", "accesorio"));
    }
    // Sin cambios respecto a antes: al bajar de ranuras se pierden los accesorios sobrantes (Fase 0, punto 6)
    if (personaje.accesorios.length > ranuras) {
        personaje.accesorios = personaje.accesorios.slice(0, ranuras);
    }

    const contador = document.getElementById("contadorAccesorios");
    if (contador) contador.textContent = personaje.esNpc ? `(${ranuras - 1})` : `(${ranuras} / ${MAX_ACCESORIOS})`;

    // Las tarjetas solo se regeneran si cambian las ranuras o la armadura
    const clave = `${ranuras}|${tipoArmadura}|${personaje.esNpc}`;
    if (contenedor.dataset.clave !== clave) {
        contenedor.dataset.clave = clave;
        contenedor.innerHTML = Array.from({ length: tarjetas }, (_, i) => i < ranuras ? `
            <div class="tarjeta-accesorio" data-index="${i}">
                <div class="accesorio-cabecera">
                    <span class="accesorio-icono">${iconoSao("accesorio")}</span>
                    <div class="equipamiento-titulo">
                        <span class="equipamiento-ranura"><b>Accesorio ${i + 1}</b> <span class="accesorio-marca-reliquia" hidden>Reliquia</span> <span class="accesorio-marca-reliquia accesorio-marca-cinturon" hidden></span>
                            <button type="button" class="btn-objeto btn-extras-equipo" hidden></button>
                            <button type="button" class="btn-guardar-equipo" data-ranura="accesorio-${i}">${iconoSao("inventario")}</button></span>
                        <input type="text" class="inputNombreAccesorio" placeholder="${MODO_MASTER ? `Accesorio ${i + 1}` : "Vacío: equipa desde el inventario"}"
                            aria-label="Nombre del accesorio ${i + 1}" ${MODO_MASTER ? "" : "readonly"}>
                    </div>
                </div>
                <p class="equipamiento-descripcion"></p>
                <!-- Cinturón en modo máster: sus huecos se cambian aquí (no bajan de los ocupados) -->
                <div class="campo-numero campo-huecos-cinturon" hidden>
                    <label>Huecos:</label>
                    <input type="number" class="inputHuecosCinturon" min="1" max="${MAX_HUECOS_CINTURON}" data-index="${i}" aria-label="Huecos del cinturón">
                </div>
                <div class="equipamiento-mods-header">
                    <span>Modificadores:</span>
                    <button type="button" class="btn-anadir-mod-equipo" title="Añadir modificador" aria-label="Añadir modificador">+</button>
                </div>
                <ul class="mods-equipo" data-mods="accesorio-${i}"></ul>
                <div class="reliquia-habilidades" hidden></div>
                <div class="efectos-equipo" hidden></div>
            </div>` : `
            <div class="tarjeta-accesorio bloqueada" aria-disabled="true">
                <div class="accesorio-cabecera">
                    <span class="accesorio-icono">${iconoSao("bloqueado")}</span>
                    <span class="accesorio-bloqueo">Ranura bloqueada</span>
                </div>
                <p class="accesorio-motivo">${motivoBloqueoAccesorio(tipoArmadura, ranuras)}</p>
            </div>`).join("");
    }

    personaje.accesorios.forEach((accesorio, i) => {
        const tarjeta = contenedor.querySelector(`.tarjeta-accesorio[data-index="${i}"]`);
        const input = tarjeta?.querySelector(".inputNombreAccesorio");
        if (input && document.activeElement !== input) input.value = accesorio.nombre || "";
        pintarDescripcionEquipo(tarjeta?.querySelector(".equipamiento-descripcion"), accesorio);
        const marca = tarjeta?.querySelector(".accesorio-marca-reliquia");
        if (marca) marca.hidden = !esReliquia(accesorio);
        // Cinturón: huecos ocupados y su icono (los objetos se ven en #modalCinturon, menú del inventario)
        const marcaCinturon = tarjeta?.querySelector(".accesorio-marca-cinturon");
        if (marcaCinturon) {
            const objetos = accesorio.cinturon?.objetos ?? [];
            marcaCinturon.hidden = !accesorio.cinturon;
            marcaCinturon.textContent = accesorio.cinturon ? `Cinturón ${objetos.filter(Boolean).length}/${objetos.length}` : "";
        }
        const inputHuecos = tarjeta?.querySelector(".inputHuecosCinturon");
        if (inputHuecos) {
            inputHuecos.closest(".campo-numero").hidden = !(MODO_MASTER && accesorio.cinturon);
            if (accesorio.cinturon && document.activeElement !== inputHuecos) inputHuecos.value = accesorio.cinturon.objetos.length;
        }
        const icono = tarjeta?.querySelector(".accesorio-icono");
        const claveIcono = accesorio.cinturon ? "cinturon" : "accesorio";
        if (icono && icono.dataset.icono !== claveIcono) { icono.dataset.icono = claveIcono; icono.innerHTML = iconoSao(claveIcono); }
        // El icono de un cinturón abre su ventana (como la opción del menú del inventario)
        if (icono) {
            const abre = Boolean(accesorio.cinturon) && !accesorioVacio(accesorio);
            icono.classList.toggle("abre-cinturon", abre);
            if (abre) {
                icono.setAttribute("role", "button");
                icono.tabIndex = 0;
                icono.title = "Abrir el cinturón";
                icono.setAttribute("aria-label", "Abrir el cinturón");
            } else {
                ["role", "tabindex", "title", "aria-label"].forEach(atributo => icono.removeAttribute(atributo));
            }
        }
        actualizarBotonGuardar(tarjeta?.querySelector(".btn-guardar-equipo"), `accesorio-${i}`);
    });
}

/* Icono de un cinturón en su tarjeta de accesorio: abre #modalCinturon (clic, Intro o espacio) */
function abrirCinturonDesdeTarjeta(e) {
    const icono = e.target.closest(".accesorio-icono.abre-cinturon");
    if (!icono || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    reproducir("click");
    const ventana = document.getElementById("modalCinturon");
    ventana.dataset.sinSonidoAbrir = "1";
    bootstrap.Modal.getOrCreateInstance(ventana).show();
}
document.getElementById("listaAccesorios")?.addEventListener("click", abrirCinturonDesdeTarjeta);
/* Modo máster: cambiar los huecos de un cinturón puesto. No baja de los ocupados (lo que hay se queda en su sitio) */
document.getElementById("listaAccesorios")?.addEventListener("change", (e) => {
    const input = e.target.closest(".inputHuecosCinturon");
    const cinturon = input && personaje.accesorios[Number(input.dataset.index)]?.cinturon;
    if (!cinturon) return;
    const ocupados = cinturon.objetos.reduce((ultimo, objeto, i) => (objeto ? i + 1 : ultimo), 0);
    const huecos = Math.max(1, ocupados, Math.min(MAX_HUECOS_CINTURON, parseInt(input.value) || 1));
    cinturon.huecos = huecos;
    cinturon.objetos = Array.from({ length: huecos }, (_, i) => cinturon.objetos[i] ?? null);
    input.value = huecos;
    actualizarTodo();
});
document.getElementById("listaAccesorios")?.addEventListener("keydown", abrirCinturonDesdeTarjeta);

/* Partes del cuerpo del NPC (npc.js) ________________________________________
 * Lista de partes (nombre editable y quitar; + en el título de Equipamiento para añadir). Los brazos usan las
 * tarjetas de mano; el resto tiene su tarjeta aquí (#tarjetasPartesNpc) con un arma o un escudo: tipo, nombre,
 * daño, acierto, dado y daño elemental (o defensa). Un arma a dos manos ocupa además la parte que se elija.
 * Las tarjetas se regeneran solo si cambia su estructura (data-firma); los valores se repintan sin pisar el foco. */
const listaPartesNpcEl = document.getElementById("listaPartesNpc");
const tarjetasPartesNpcEl = document.getElementById("tarjetasPartesNpc");
const accionesPartesNpcEl = document.getElementById("accionesPartesNpc");
const NOMBRES_BRAZO = { izquierda: "Brazo izquierdo", derecha: "Brazo derecho" };
/* Icono de cada parte en la lista (las que crea el máster, el de personaje) */
const ICONOS_PARTE_NPC = { izquierda: "fisico", derecha: "fisico", cabeza: "comida", pies: "movimiento" };
const valorFoco = (input, valor) => { if (input && document.activeElement !== input) input.value = valor; };

function pintarPartesNpc() {
    if (!personaje.esNpc) return;
    const partes = personaje.npc.partes;
    document.getElementById("anadirParteNpc").disabled = partes.length >= MAX_PARTES_NPC;
    const firma = partes.map(p => p.id).join(",");
    if (listaPartesNpcEl.dataset.firma !== firma) {
        listaPartesNpcEl.dataset.firma = firma;
        const faltan = Object.keys(NOMBRES_BRAZO).filter(id => !tieneParte(personaje, id));
        // Estilo SAO: cada parte es una pastilla con su icono, el nombre sobre una línea y quitar; volver a añadir
        // un brazo, pastillas con texto debajo (el + del título añade una parte nueva)
        listaPartesNpcEl.innerHTML = `<span class="titulo-partes-npc">Partes del cuerpo</span>
            <div class="partes-npc-pastillas">${partes.map(p => `
                <span class="parte-npc" data-parte="${escaparHtml(p.id)}">
                    <span class="parte-npc-icono">${iconoSao(ICONOS_PARTE_NPC[p.id] ?? "personaje")}</span>
                    <input type="text" class="nombre-parte-npc" maxlength="60" aria-label="Nombre de la parte">
                    <button type="button" class="btn-objeto" data-accion="quitarParte">${iconoSao("descartar")}</button>
                </span>`).join("")}</div>`
            + (faltan.length ? `<div class="botones-ranura">${faltan.map(id =>
                `<button type="button" class="btn-pastilla-sao btn-brazo-npc" data-brazo="${id}">+ ${NOMBRES_BRAZO[id]}</button>`).join("")}</div>` : "");
    }
    partes.forEach(p => {
        const fila = listaPartesNpcEl.querySelector(`[data-parte="${CSS.escape(p.id)}"]`);
        if (!fila) return;
        valorFoco(fila.querySelector("input"), p.nombre);
        const quitar = fila.querySelector("[data-accion='quitarParte']");
        const motivo = motivoNoQuitarParte(personaje, p.id);
        quitar.disabled = Boolean(motivo);
        quitar.title = motivo || `Quitar ${p.nombre}`;
        quitar.setAttribute("aria-label", quitar.title);
    });
    pintarTarjetasPartesNpc();
}

const OPCIONES_TIPO_PARTE = `<option value="">-- Dejar vacío --</option>`
    + Object.entries(ARMAS).map(([tipo, arma]) => `<option value="${tipo}">${escaparHtml(arma.etiqueta)}</option>`).join("");

/* Partes que puede ocupar como segunda parte un arma a dos manos de esta (sin equipo, sin ocupar, no brazos) */
const candidatasSegundaParte = (id) => partesExtra(personaje)
    .filter(p => p.id !== id && !p.equipo?.tipo && (!parteQueOcupa(personaje, p.id) || parteQueOcupa(personaje, p.id) === id));

function htmlTarjetaParte(parte, ocupa) {
    const equipo = parte.equipo;
    const arma = ARMAS[equipo?.tipo];
    // Cabecera (estilo SAO, como las manos): icono, parte y tipo, nombre, desplegable y atacar
    const cabecera = `<div class="equipamiento-tipo-row">
            <span class="equipamiento-icono${arma && !ocupa ? "" : " vacio"}">${iconoSao(arma && !ocupa ? iconoObjeto({ tipo: "equipo", equipo }) : "espada")}</span>
            <div class="equipamiento-titulo">
                <span class="equipamiento-ranura"><b>${escaparHtml(parte.nombre)}:</b>${arma && !ocupa ? ` <span class="tipoEquipoTexto">${escaparHtml(arma.etiqueta)}</span>
                    <button type="button" class="btn-objeto btn-extras-equipo" hidden></button>` : ""}</span>
                ${arma && !ocupa ? `<input type="text" class="inputNombreEquipo" data-campo="nombre" placeholder="Nombre" maxlength="60" aria-label="Nombre del equipo">` : ""}
            </div>
            ${ocupa ? "" : `<select class="tipoEquipo parte-tipo" aria-label="Equipo de ${escaparHtml(parte.nombre)}">${OPCIONES_TIPO_PARTE}</select>`}
            ${arma && !ocupa ? `<span class="acciones-arma"><button type="button" class="btn-usar-equipo" data-accion="usar"></button></span>` : ""}
        </div>`;
    if (ocupa) {
        return cabecera + `<p class="equipamiento-vacio">Ocupada por el arma a dos manos de ${escaparHtml(parteNpc(personaje, ocupa)?.nombre ?? "otra parte")}</p>`;
    }
    if (!arma) return cabecera;
    const numero = (campo, etiqueta, min = "") => `<div class="campo-numero"><label>${etiqueta}:</label>
        <input type="number" data-campo="${campo}" ${min !== "" ? `min="${min}"` : ""}></div>`;
    const segunda = TIPOS_DOS_MANOS.includes(equipo.tipo) ? `<div class="campo-numero"><label>Segunda parte:</label>
        <select data-campo="parteSecundaria"><option value="">-- Elige --</option>${candidatasSegundaParte(parte.id)
            .map(p => `<option value="${escaparHtml(p.id)}">${escaparHtml(p.nombre)}</option>`).join("")}</select></div>` : "";
    const campos = arma.escudo ? numero("defensa", "Defensa", 0) + (equipo.tipo === "gran_escudo" ? numero("bloqueos", "Bloqueos", 1) : "") : numero("danno", "Daño", 0) + numero("acierto", "Acierto")
        + `<div class="campo-numero"><label>Dado:</label><select data-campo="dado"><option value="">Del tipo</option>
            <option value="0">Bajo</option><option value="1">Medio</option><option value="2">Alto</option></select></div>`;
    // Mismo marcado que el daño elemental de las manos (campoElemental; lo repinta actualizarBloquesElementales)
    const elemental = arma.escudo ? "" : `<div class="bloque-elemental" data-elemental="dannoElemental" title="Se suma a cada ataque, aparte del daño físico">
            <span class="subtitulo-elemental">Daño elemental:</span>
            <div class="valores-elementales">${ELEMENTOS.map(elemento => campoElemental("dannoElemental", elemento, MODO_MASTER ? "" : "readonly")).join("")}</div>
        </div>`;
    return cabecera + `<div class="equipamiento-detalles" style="display: flex;">
            <div class="equipamiento-main-inputs">
                ${campos}${segunda}
            </div>
            ${elemental}
            <p class="equipamiento-estados-acertar" hidden></p>
            <div class="cargador-arma" hidden></div>
            <div class="reliquia-habilidades" hidden></div>
            <div class="efectos-equipo" hidden></div>
        </div>`;
}

function pintarTarjetasPartesNpc() {
    const partes = partesExtra(personaje);
    // Una tarjeta por parte; se regenera si cambia su estructura
    const firmas = partes.map(p => {
        const ocupa = parteQueOcupa(personaje, p.id);
        const tipo = p.equipo?.tipo || "";
        const candidatas = TIPOS_DOS_MANOS.includes(tipo) ? candidatasSegundaParte(p.id).map(c => c.id + c.nombre).join() : "";
        return { parte: p, ocupa, firma: [p.id, p.nombre, tipo, ocupa, candidatas].join("|") };
    });
    if (tarjetasPartesNpcEl.children.length !== partes.length
        || firmas.some((f, i) => tarjetasPartesNpcEl.children[i]?.dataset.firma !== f.firma)) {
        tarjetasPartesNpcEl.innerHTML = firmas.map(({ parte, ocupa, firma }) => `
            <div class="equipamiento tarjeta-parte-npc" data-parte="${escaparHtml(parte.id)}" data-firma="${escaparHtml(firma)}">
                ${htmlTarjetaParte(parte, ocupa)}
            </div>`).join("");
    }
    partes.forEach((parte, i) => {
        const tarjeta = tarjetasPartesNpcEl.children[i];
        const equipo = parte.equipo;
        valorFoco(tarjeta.querySelector(".parte-tipo"), equipo?.tipo || "");
        if (!equipo?.tipo) return;
        tarjeta.querySelectorAll("[data-campo]").forEach(campo => {
            const clave = campo.dataset.campo;
            valorFoco(campo, clave === "nombre" ? equipo.nombre ?? "" : clave === "bloqueos" ? bloqueosEscudo(equipo) : (equipo[clave] ?? ""));
        });
        // Estados que provoca el arma al acertar (como en las manos, actualizarPocionesArmas)
        const lineaEstados = tarjeta.querySelector(".equipamiento-estados-acertar");
        if (lineaEstados) {
            const texto = lineaTarjetaArma(equipo);
            lineaEstados.hidden = !texto;
            if (lineaEstados.textContent !== texto) lineaEstados.textContent = texto;
        }
        pintarCargador(tarjeta.querySelector(".cargador-arma"), equipo, `parte:${parte.id}`);
        const usar = tarjeta.querySelector("[data-accion='usar']");
        if (usar) pintarBotonUsar(usar, equipo, partesDeEquipoNpc(personaje, parte.id));
    });    // Daño elemental con los valores del equipo (las tarjetas pueden haberse regenerado ahora mismo)
    actualizarBloquesElementales();
}

/* Casillas de acción por parte (cuando el NPC no tiene el cuerpo de siempre) */
function pintarAccionesNpc() {
    const sinMuneco = Boolean(personaje.esNpc) && !esCuerpoPorDefecto(personaje);
    document.body.classList.toggle("npc-sin-muneco", sinMuneco);
    accionesPartesNpcEl.hidden = !sinMuneco;
    if (!sinMuneco) return;
    const partes = personaje.npc.partes;
    const firma = partes.map(p => p.id + p.nombre).join("|");
    if (accionesPartesNpcEl.dataset.firma !== firma) {
        accionesPartesNpcEl.dataset.firma = firma;
        accionesPartesNpcEl.innerHTML = partes.map(p =>
            `<button type="button" class="accion-parte" data-parte="${escaparHtml(p.id)}">${escaparHtml(p.nombre)}</button>`).join("");
    }
    partes.forEach((p, i) => {
        const boton = accionesPartesNpcEl.children[i];
        const disponible = parteDisponible(personaje, p.id);
        boton.classList.toggle("gris", !disponible);
        boton.classList.toggle("bloqueada", disponible && !puedeGastar(personaje, p.id));
        boton.title = disponible ? `${p.nombre}: gastar su acción` : `${p.nombre}: acción gastada (clic para devolverla)`;
    });
}

function inicializarPartesNpc() {
    document.getElementById("anadirParteNpc").addEventListener("click", () => {
        if (!personaje.esNpc) return;
        reproducir("click");
        if (!anadirParte(personaje)) return;
        personaje.numeroAcciones = Math.min(personaje.numeroAcciones + 1, personaje.npc.partes.length - 1);
        actualizarTodo();
        listaPartesNpcEl.querySelector(".parte-npc:last-of-type input")?.select();
    });
    listaPartesNpcEl.addEventListener("change", (e) => {
        const input = e.target.closest(".nombre-parte-npc");
        const parte = parteNpc(personaje, input?.closest("[data-parte]")?.dataset.parte);
        if (!parte) return;
        parte.nombre = input.value.trim().slice(0, 60) || parte.nombre;
        actualizarTodo();
    });
    listaPartesNpcEl.addEventListener("click", (e) => {
        const brazo = e.target.closest("[data-brazo]")?.dataset.brazo;
        if (brazo) {
            reproducir("click");
            if (anadirBrazo(personaje, brazo)) personaje.numeroAcciones = Math.min(personaje.numeroAcciones + 1, personaje.npc.partes.length - 1);
            actualizarTodo();
            return;
        }
        const quitar = e.target.closest("[data-accion='quitarParte']");
        const id = quitar?.closest("[data-parte]")?.dataset.parte;
        if (!id || quitar.disabled) return;
        reproducir("click");
        quitarParte(personaje, id);
        actualizarTodo();
    });

    tarjetasPartesNpcEl.addEventListener("change", async (e) => {
        const tarjeta = e.target.closest("[data-parte]");
        const parte = parteNpc(personaje, tarjeta?.dataset.parte);
        if (!parte) return;
        if (e.target.matches(".parte-tipo")) {
            const tipo = e.target.value;
            if (!tipo) {
                const nombre = parte.equipo?.nombre?.trim();
                if (nombre && !(await confirmarSao({ titulo: "Quitar equipo", texto: `¿Quitar ${nombre} de ${parte.nombre}?` }))) {
                    actualizarTodo();
                    return;
                }
                parte.equipo = null;
            } else {
                // Cambiar de tipo conserva el nombre, el daño y el acierto
                if (!parte.equipo) parte.equipo = new Equipamiento("", "", tipo);
                parte.equipo.tipo = tipo;
                parte.equipo.enUso = false;
                if (!TIPOS_DOS_MANOS.includes(tipo)) parte.equipo.parteSecundaria = null;
            }
            personaje.calcularCaracteristicas();
            actualizarTodo();
            return;
        }
        const equipo = parte.equipo;
        const campo = e.target.dataset.campo;
        const elemento = e.target.dataset.elemento;
        if (!equipo || (!campo && !elemento)) return; // reliquia y efectos tienen sus propias escuchas
        if (elemento) equipo.dannoElemental = cargarValoresElementales({ ...equipo.dannoElemental, [elemento]: e.target.value });
        else if (campo === "nombre") equipo.nombre = e.target.value.trim().slice(0, 60);
        else if (campo === "dado") equipo.dado = e.target.value === "" ? null : Number(e.target.value);
        else if (campo === "parteSecundaria") equipo.parteSecundaria = e.target.value || null;
        else if (campo === "acierto") equipo.acierto = Math.trunc(Number(e.target.value) || 0);
        else if (campo) equipo[campo] = Math.max(0, Math.trunc(Number(e.target.value) || 0));
        personaje.calcularCaracteristicas();
        actualizarTodo();
    });
    // Daño elemental: se guarda mientras se escribe (si algo repinta la ficha antes del change, no se pierde)
    tarjetasPartesNpcEl.addEventListener("input", (e) => {
        const elemento = e.target.dataset.elemento;
        const equipo = parteNpc(personaje, e.target.closest("[data-parte]")?.dataset.parte)?.equipo;
        if (!elemento || !equipo) return;
        equipo.dannoElemental = cargarValoresElementales({ ...equipo.dannoElemental, [elemento]: e.target.value });
        marcarElementalesActivos(e.target.closest(".valores-elementales"));
    });
    tarjetasPartesNpcEl.addEventListener("click", (e) => {
        const usar = e.target.closest("[data-accion='usar']");
        const id = usar?.closest("[data-parte]")?.dataset.parte;
        if (id) usarEquipoParte(id);
    });
}

/* Sistema de Tiradas de Habilidades _________________________________________ */
// Característica con la que se tira cada habilidad (dificultad.js)
const MAPEO_HABILIDADES_CARACTERISTICAS = CARACTERISTICA_HABILIDAD;

/**
 * Configuración común de las tiradas.
 * - modoTirada: lo elegido en el panel (0 desventaja, 1 normal, 2 ventaja).
 * - modos: todas las fuentes de ventaja/desventaja que afectan al personaje (el panel, aturdido, Soñar despierto y
 *   los modificadores ventaja_<objetivo>). Cada tirada las pasa a combinarModos junto con las suyas (armadura, arma...).
 * - contexto: { habilidad, caracteristica, arma, ataque } de la tirada (o solo la característica, como texto), para
 *   los modificadores de ventaja y crítico fácil (PJ.getModoTirada); con Voluntad y Soñar despierto, una ventaja más.
 */
function obtenerConfiguracionTirada(contexto = {}, pj = personaje) {
    if (typeof contexto === "string" || contexto === null) contexto = { caracteristica: contexto };
    const radioSeleccionado = document.querySelector('input[name="modoTiradaRadio"]:checked');
    const modoTirada = radioSeleccionado ? Number(radioSeleccionado.value) : 1;
    const checkCritico = document.getElementById('checkCriticoFacil');
    const deModificadores = pj.getModoTirada(contexto);
    const criticoFacil = Boolean(checkCritico?.checked) || deModificadores.criticoFacil;
    const modos = [modoTirada, ...deModificadores.modos];
    if (estaActivo(pj, "aturdido")) modos.push(0); // Aturdido: tira con desventaja
    if (contexto.caracteristica === "voluntad" && estaActivo(pj, "sonarDespierto")) modos.push(2); // Soñar despierto: ventaja
    return { modoTirada, modos, criticoFacil };
}

/* Contexto de una tirada de ataque con un arma de tipo `tipo` (también "puno", "patada", "arrojadiza") para los
   modificadores de ventaja y crítico fácil (obtenerConfiguracionTirada) */
function contextoAtaque(tipo, pj = personaje) {
    if (pj.esNpc) return { arma: tipo, ataque: true };
    if (ARMAS[tipo]?.fuego) return { arma: tipo, ataque: true, habilidad: "percepcion", caracteristica: "inteligencia" };
    const caracteristica = tipo === "arrojadiza" ? "reflejos"
        : caracteristicaArma(pj, ["puno", "patada"].includes(tipo) ? "otros" : tipo).clave;
    return { arma: tipo, ataque: true, habilidad: pj.getHabilidadAtaque(), caracteristica };
}

/** Modo y bonificador finales de una tirada ordinaria (habilidad o característica). */
function resolverModoTirada(modos) {
    const { modo, bonificador } = combinarModos(...modos);
    return {
        modoTirada: modo,
        bonificador,
        etiquetaBonificador: bonificador > 0 ? "Ventaja extra" : "Desventaja extra"
    };
}

function inicializarTiradasHabilidades() {
    const contenedores = document.querySelectorAll('#habilidadesDiv > div');
    contenedores.forEach(habDiv => {
        const input = habDiv.querySelector('input');
        const img = habDiv.querySelector('img');
        const titulo = habDiv.querySelector('h3');

        if (!input) return;

        const habilidadId = input.id;
        const caractClave = MAPEO_HABILIDADES_CARACTERISTICAS[habilidadId];
        const nombreAccion = titulo ? titulo.innerText.trim() : habilidadId;

        const dispararTirada = async () => {
            // Carisma: a quién va (o tirada general). Con objetivo, solo la ven él y quien tira
            let objetivo = null;
            let emocion = "";
            if (habilidadId === "comunicacion") {
                const eleccion = await elegirObjetivoCarisma();
                if (eleccion === false) return;
                ({ objetivo, emocion } = eleccion);
            }
            if (fallaPorEmbriaguez(`Tirada de ${nombreAccion}`)) return;
            const { modos, criticoFacil } = obtenerConfiguracionTirada({ habilidad: habilidadId, caracteristica: caractClave });
            // Valor efectivo: incluye modificadores y penalización de armadura (sin bajar de 0)
            const valorHab = Math.max(0, Number(personaje.getGenerico(habilidadId)) || 0);
            const valorCaract = caractClave ? (Number(personaje[caractClave]) || 0) : 0;

            ejecutarTirada({
                nombreAccion: nombreAccion,
                valorHabilidad: valorHab,
                valorCaracteristica: valorCaract,
                criticoFacil: criticoFacil,
                ...resolverModoTirada(modos),
                // Carisma: quien sea el objetivo puede pulsar el pop-up para ver si le convence (recibirConvencer)
                convencer: habilidadId === "comunicacion",
                emocion,
                // El máster pulsa el pop-up para ver la tabla de dificultad del piso (interfazDificultad.js)
                habilidad: habilidadId,
                ...(objetivo && { subtitulo: `Para ${objetivo.nombre || "otro personaje"}`, soloPara: [objetivo.instancia, instanciaEmisora()],
                    objetivoConvencer: { instancia: objetivo.instancia, nombre: objetivo.nombre } })
            });
        };

        const elementos = [img, titulo].filter(Boolean);
        // Profesión: en zona segura o base, un clic abre la creación de objetos y mantener pulsado tira
        if (habilidadId === "profesion") enlazarProfesion(habDiv, elementos, dispararTirada);
        // Sacro no se tira: abre la ventana de magia (interfazSacro.js)
        else if (habilidadId === "sacro") elementos.forEach(elemento => {
            elemento.title = "Magia";
            elemento.addEventListener('click', () => { reproducir("click"); abrirSacro(); });
        });
        else elementos.forEach(elemento => elemento.addEventListener('click', dispararTirada));
    });

    // Tiradas de característica: dado + característica (sin habilidad)
    document.querySelectorAll('.atributo-icono[data-atributo]').forEach(icono => {
        const atributo = icono.dataset.atributo;
        const nombre = icono.alt || atributo;
        icono.title = `Tirada de ${nombre}`;
        icono.addEventListener('click', () => {
            // Cada característica tiene su apartado en MENSAJES_BORRACHO (fortaleza, reflejos, voluntad, inteligencia)
            if (fallaPorEmbriaguez(`Tirada de ${nombre}`, atributo)) return;
            const { modos, criticoFacil } = obtenerConfiguracionTirada(atributo);
            ejecutarTirada({
                nombreAccion: nombre,
                valorHabilidad: 0,
                etiquetaHabilidad: null,
                valorCaracteristica: Number(personaje[atributo]) || 0,
                etiquetaCaracteristica: nombre,
                criticoFacil: criticoFacil,
                ...resolverModoTirada(modos)
            });
        });
    });
}

/* Botón de Profesión (creación de objetos, interfazCreacion.js): en zona segura o en la base, un clic abre
   #modalCreacion y mantenerlo pulsado MS_PULSACION_PROFESION hace la tirada (.pulsando llena un anillo mientras).
   En zona no segura (y en modo lectura) cualquier clic tira, como las demás habilidades. */
const MS_PULSACION_PROFESION = 2000;
function enlazarProfesion(habDiv, elementos, dispararTirada) {
    let temporizador = null;
    let tiradaHecha = false; // la pulsación larga ya ha tirado: el click que sigue no abre la ventana
    const puedeCrear = () => esZonaSegura(personaje) && !lectura;
    const cancelar = () => {
        clearTimeout(temporizador);
        temporizador = null;
        habDiv.classList.remove("pulsando");
    };
    habDiv.classList.add("hab-profesion");
    elementos.forEach(elemento => {
        elemento.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 || !puedeCrear()) return;
            tiradaHecha = false;
            cancelar();
            habDiv.classList.add("pulsando");
            temporizador = setTimeout(() => {
                cancelar();
                tiradaHecha = true;
                dispararTirada();
            }, MS_PULSACION_PROFESION);
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach(tipo => elemento.addEventListener(tipo, cancelar));
        // En móvil la pulsación larga no debe abrir el menú del navegador
        elemento.addEventListener("contextmenu", (e) => { if (puedeCrear()) e.preventDefault(); });
        elemento.addEventListener("click", () => {
            if (tiradaHecha) {
                tiradaHecha = false;
                return;
            }
            if (!puedeCrear()) return dispararTirada();
            reproducir("click");
            abrirCreacion();
        });
    });
}

/* Turno y acciones __________________________________________________________ */

/* Partes de la silueta → tipo de acción en PJ (el torso no gasta acción) */
const PARTES_SILUETA = {
    "cabeza": "cabeza",
    "brazo-der": "derecha",
    "brazo-izq": "izquierda",
    "pierna-izq": "pies",
    "pierna-der": "pies"
};

/* Popup informativo con el mismo estilo que los de dados */
function mostrarPopupInfo(titulo, lineas) {
    const popup = document.createElement("div");
    popup.className = "popup-dado";
    popup.innerHTML = `
        <div class="popup-header"><strong class="popup-titulo">${titulo}</strong></div>
        <ul class="popup-lista">${lineas.map(l => `<li>${l}</li>`).join("")}</ul>`;
    // Se cierra solo a los 8 s (popups.js)
    mostrarPopup(popup, { titulo, tipo: "info" });
}

/* Botón de turno en cada zona: icono (imgs/), texto y lo que hace */
const BOTON_TURNO_POR_ZONA = {
    noSegura: { icono: "turno", titulo: "Inicio de turno", ayuda: "Iniciar turno: aplica estados y resetea las acciones", accion: iniciarTurno },
    segura: { icono: "descanso", titulo: "Descanso corto", ayuda: "Descanso corto: cura 5 turnos de regeneración, termina la comida y los estados y modificadores por turnos (no recarga PA)", accion: descansoCorto },
    base: { icono: "cama", titulo: "Descanso largo", ayuda: "Descanso largo: descanso corto, cura los estados negativos (también oscuridad) y recarga PA y PV", accion: descansoLargo }
};

/* Cambia los dos iconos (normal y _on) de un botón .btn-icono-sao */
function ponerIconoBoton(boton, icono) {
    const [imgOff, imgOn] = boton.querySelectorAll("img");
    if (imgOff.src.endsWith(`/${icono}.svg`)) return;
    imgOff.src = `./imgs/${icono}.svg`;
    imgOn.src = `./imgs/${icono}_on.svg`;
}

function inicializarTurno() {
    // El botón de turno cambia según la zona: Play, descanso corto o descanso largo
    document.getElementById("btnIniciarTurno").addEventListener("click", async () => {
        reproducir("click");
        const boton = BOTON_TURNO_POR_ZONA[personaje.zona] ?? BOTON_TURNO_POR_ZONA.noSegura;
        // Descansar con armas lanzadas sin recoger las pierde: se pide confirmación
        const esDescanso = boton.accion === descansoCorto || boton.accion === descansoLargo;
        if (esDescanso && !(await confirmarPerderArmasLanzadas())) return;
        // Esperando a que el máster resuelva su magia: no sigue con su turno (13-sacro.md §6.4)
        if (boton.accion === iniciarTurno && personaje.hechizo) {
            mostrarPopupInfo("Esperando al máster", [escaparHtml("Tienes una petición de magia sin resolver. Espera al máster o cancélala desde la ventana de Sacro.")]);
            return;
        }
        // A 0 PV o menos no se empieza el turno: se muere
        if (boton.accion === iniciarTurno && muereAlEmpezarTurno(personaje)) {
            mostrarMuerte(null);
            return;
        }
        const resumen = boton.accion(personaje);
        // Las mascotas descansan con su dueño (las agrietadas no)
        if (esDescanso && !viendoMascota()) descansarMascotas(personaje, boton.accion === descansoLargo);
        // Inicio de turno: parpadea el HUD y quienes tengan tu misma iniciativa empiezan a la vez
        if (boton.accion === iniciarTurno) {
            const hora = Math.max(Date.now(), ultimoTurnoVisto + 1, (MODO_MASTER ? getUltimoTurnoMaster() : 0) + 1);
            marcarTurno(hora);
            if (MODO_MASTER && !estaOcultoEnSala(personaje.nombre)) alIniciarTurnoMaster(hora, personaje.iniciativa, personaje.nombre);
            empezarTurnoOtroLocal(hora, personaje.iniciativa); // tu mascota (o tú) con la misma iniciativa
            enviarTurnoSala(hora); // después: lleva también los que han empezado a la vez en esta pestaña
        }
        actualizarTodo();
        mostrarPopupInfo(boton.titulo, resumen.map(escaparHtml));
    });

    // NPC sin el cuerpo de siempre: una casilla por parte (mismo comportamiento que el muñeco)
    accionesPartesNpcEl.addEventListener("click", (e) => {
        const parte = e.target.closest("[data-parte]")?.dataset.parte;
        if (!parte || !personaje.esNpc) return;
        if (parteDisponible(personaje, parte)) gastarAccion(personaje, parte);
        else devolverAccion(personaje, parte);
        actualizarTodo();
    });

    Object.entries(PARTES_SILUETA).forEach(([idSvg, parte]) => {
        const elemento = document.getElementById(idSvg);
        if (!elemento) return;
        elemento.addEventListener("click", () => {
            // Clic en una acción gastada la devuelve (para corregir errores)
            if (personaje[parte]) gastarAccion(personaje, parte);
            else devolverAccion(personaje, parte);
            actualizarTodo();
        });
    });

    // Borracho: la acción de piernas se gasta igual, pero no llega a moverse
    document.getElementById("btnMover").addEventListener("click", () => {
        if (!gastarAccion(personaje, "pies")) return;
        fallaPorEmbriaguez("Moverse", "movimiento");
        actualizarTodo();
    });

    document.getElementById("btnCorrer").addEventListener("click", () => {
        if (!correr(personaje)) return;
        fallaPorEmbriaguez("Correr", "movimiento");
        actualizarTodo();
    });

    document.getElementById("btnSigilo").addEventListener("click", () => {
        if (personaje.enSigilo) {
            salirDeSigilo(personaje);
            actualizarTodo();
            return;
        }
        const modoArmadura = modoSigiloPorArmadura(tipoArmaduraDe(personaje));
        if (modoArmadura === null) {
            mostrarPopupInfo("No se puede", ["Con armadura pesada no se puede entrar en sigilo."]);
            return;
        }
        if (!puedeEntrarEnSigilo(personaje)) return;
        if (fallaPorEmbriaguez("Entrar en sigilo", "sigilo")) return;

        // El dado depende de la armadura; el modo elegido en el panel cuenta como otra fuente
        const { modos, criticoFacil } = obtenerConfiguracionTirada({ habilidad: "subterfugio", caracteristica: "reflejos" });
        const { modo, bonificador } = combinarModos(modoArmadura, ...modos);
        const resultado = ejecutarTirada({
            nombreAccion: "Entrar en sigilo",
            valorHabilidad: Math.max(0, Number(personaje.getGenerico("subterfugio")) || 0),
            valorCaracteristica: Number(personaje.reflejos) || 0,
            modoTirada: modo,
            criticoFacil: criticoFacil,
            bonificador: bonificador,
            etiquetaBonificador: bonificador > 0 ? "Ventaja extra" : "Desventaja extra"
        });
        entrarEnSigilo(personaje, resultado.total);
        actualizarTodo();
    });
}

function actualizarAcciones() {
    const restantes = accionesRestantes(personaje);

    Object.entries(PARTES_SILUETA).forEach(([idSvg, parte]) => {
        const elemento = document.getElementById(idSvg);
        if (!elemento) return;
        const disponible = Boolean(personaje[parte]);
        elemento.classList.toggle("gris", !disponible);
        elemento.classList.toggle("bloqueada", disponible && !puedeGastar(personaje, parte));
    });

    pintarAccionesNpc();

    const contador = document.getElementById("contadorAcciones");
    if (contador) contador.textContent = `(${restantes} / ${personaje.numeroAcciones})`;

    const btnMover = document.getElementById("btnMover");
    const btnCorrer = document.getElementById("btnCorrer");
    const btnSigilo = document.getElementById("btnSigilo");
    document.getElementById("casillasMover").textContent = `(${velocidadMovimiento(personaje)})`;
    document.getElementById("casillasCorrer").textContent = `(${velocidadCorrer(personaje)})`;
    btnMover.disabled = !puedeMoverse(personaje);
    btnCorrer.disabled = !puedeCorrer(personaje);
    btnCorrer.title = personaje.enSigilo ? "No se puede correr en sigilo" : "Gasta las tres acciones del turno";

    btnSigilo.classList.toggle("activo", personaje.enSigilo);
    btnSigilo.textContent = personaje.enSigilo ? "Salir de sigilo" : "Sigilo";
    btnSigilo.disabled = !personaje.enSigilo && !puedeEntrarEnSigilo(personaje);
    btnSigilo.title = modoSigiloPorArmadura(tipoArmaduraDe(personaje)) === null
        ? "Con armadura pesada no se puede entrar en sigilo"
        : "Entrar en sigilo gasta la acción de piernas";

    const avisos = [];
    if (esZonaSegura(personaje)) avisos.push(`${ZONAS[personaje.zona].etiqueta}: las acciones no se gastan`);
    if (personaje.enSigilo) avisos.push(`En sigilo: ${personaje.valorSigilo}`);
    if (estaActivo(personaje, "paralisis")) avisos.push("Paralizado: no puede actuar");
    else if (estaActivo(personaje, "dormido")) avisos.push("Dormido: no puede actuar");
    else if (personaje.numeroAcciones === 0) avisos.push("Sin acciones este turno");
    document.getElementById("estadoTurno").textContent = avisos.join(" · ");
}

/* Estados ___________________________________________________________________ */
const chipsEstados = document.getElementById("chipsEstados");
/* En un NPC los estados restan otros valores (PJ.getModificadorEstados) */
const UNIDADES_ESTADO_NPC = { quemadura: "−Acierto", electrocutado: "−Defensa y Movimiento", deslumbrado: "−Percepción pasiva" };
const listaEstadosActivos = document.getElementById("listaEstadosActivos");
/* Estado que se acaba de activar desde los chips: su pastilla sale abierta (y las demás se cierran) */
let estadoRecienActivado = null;
/* Borradores de las pastillas abiertas: { clave: { valor, turnos, descansoCorto, origen… } } (copia del estado);
   solo se aplican con Guardar */
const borradoresEstado = {};
/* Estado nuevo que se está creando desde los chips (aún sin aplicar): su pastilla sale con el borrador */
let estadoNuevo = null;
/* Segmentos de turnos que se dibujan como mucho */
const MAX_SEGMENTOS_ESTADO = 10;

function inicializarEstados() {
    chipsEstados.innerHTML = Object.entries(ESTADOS_INFO).map(([clave, info]) => `
        <button type="button" class="chip-estado" data-estado="${clave}" style="${estiloColor(info)}"
            title="${info.etiqueta}: ${info.descripcion}" aria-pressed="false">
            <span class="chip-icono">${iconoSao(info.icono)}</span>
            <span class="chip-nombre">${info.etiqueta}</span>
        </button>`
    ).join("");

    // Clic en un chip: si no está activo abre una pastilla nueva con sus valores por defecto (no se aplica hasta
    // Guardar); si ya está activo (o es el nuevo), abre su pastilla para editarlo. Se quita con la papelera
    chipsEstados.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip-estado");
        if (!chip) return;
        const clave = chip.dataset.estado;
        reproducir("click");
        if (!estaActivo(personaje, clave) && estadoNuevo !== clave) {
            if (estadoNuevo) delete borradoresEstado[estadoNuevo]; // solo un estado nuevo a la vez
            estadoNuevo = clave;
            const info = ESTADOS_INFO[clave];
            borradoresEstado[clave] = { valor: info.valorPorDefecto ?? 1, turnos: info.turnos ?? TURNOS_PERMANENTE,
                ...(info.descansoCorto && { descansoCorto: true }) }; // p. ej. Convencido: hasta el descanso corto
        }
        estadoRecienActivado = clave;
        actualizarEstados();
    });
    prepararFormularioSao(listaEstadosActivos); // − / + en el valor y los turnos (formularioSao.js)

    // Los cambios van al borrador de la pastilla (borradoresEstado) y solo se aplican con Guardar. No se repinta
    // nada más que sus campos, así el clic en Guardar no se pierde aunque el campo con el foco dispare su change
    listaEstadosActivos.addEventListener("change", (e) => {
        const fila = e.target.closest(".fila-estado");
        if (!fila) return;
        const clave = fila.dataset.estado;
        const borrador = borradorEstado(clave);
        const inputTurnos = fila.querySelector(".turnosEstado");
        const turnosPorDefecto = Math.max(1, ESTADOS_INFO[clave].turnos);

        if (e.target.classList.contains("valorEstado")) {
            borrador.valor = Math.max(0, parseInt(e.target.value) || 0);
        }
        if (e.target.classList.contains("potenciaEstado")) {
            const potencia = potenciaHemorragia(e.target.value);
            if (potencia > 0) borrador.potencia = potencia; else delete borrador.potencia;
        }
        if (e.target.classList.contains("turnosEstado")) {
            // 0 = último turno (termina al iniciar el siguiente)
            const turnos = parseInt(e.target.value);
            borrador.turnos = Number.isFinite(turnos) ? Math.max(0, turnos) : 1;
        }
        if (e.target.classList.contains("checkPermanenteEstado")) {
            borrador.turnos = e.target.checked
                ? TURNOS_PERMANENTE
                : Math.max(1, parseInt(inputTurnos.value) || turnosPorDefecto);
        }
        if (e.target.classList.contains("checkDescansoEstado")) {
            // Se quita al hacer un descanso corto
            if (e.target.checked) borrador.descansoCorto = true;
            else delete borrador.descansoCorto;
        }
        pintarCamposEstado(fila, borrador);
    });

    listaEstadosActivos.addEventListener("click", (e) => {
        const fila = e.target.closest(".fila-estado");
        if (!fila) return;
        const clave = fila.dataset.estado;
        if (e.target.closest(".guardar-estado")) {
            const borrador = borradoresEstado[clave];
            const nuevo = clave === estadoNuevo;
            delete borradoresEstado[clave];
            if (nuevo) estadoNuevo = null;
            fila.open = false;
            if (borrador) {
                const anterior = personaje.estados[clave];
                if (nuevo) {
                    activarEstado(personaje, clave, borrador.valor, borrador.turnos);
                    if (borrador.potencia > 0) personaje.estados[clave].potencia = borrador.potencia;
                }
                else {
                    // Si cambian los turnos, esa es la nueva duración completa (turnos gastados en gris)
                    if (borrador.turnos !== anterior.turnos) {
                        if (borrador.turnos > 0) borrador.turnosTotales = borrador.turnos;
                        else delete borrador.turnosTotales;
                    }
                    personaje.estados[clave] = borrador;
                }
                if (borrador.descansoCorto) personaje.estados[clave].descansoCorto = true;
                // Un valor de 0 equivale a quitar el estado
                if (borrador.valor === 0) quitarEstado(personaje, clave);
                personaje.calcularCaracteristicas();
            }
            actualizarTodo();
            return;
        }
        if (!e.target.closest(".quitar-estado")) return;
        // En uno nuevo, cancelar: no se había aplicado
        delete borradoresEstado[clave];
        if (clave === estadoNuevo) estadoNuevo = null;
        else quitarEstado(personaje, clave);
        actualizarTodo();
    });

    // Cerrar una pastilla sin guardar descarta su borrador; si era nueva, desaparece (toggle no burbujea: en captura)
    listaEstadosActivos.addEventListener("toggle", (e) => {
        const fila = e.target;
        if (!fila.classList?.contains("fila-estado") || fila.open) return;
        const clave = fila.dataset.estado;
        delete borradoresEstado[clave];
        if (clave === estadoNuevo) {
            estadoNuevo = null;
            actualizarEstados();
            return;
        }
        const estado = personaje.estados[clave];
        if (estado) pintarCamposEstado(fila, estado);
    }, true);
}

function borradorEstado(clave) {
    borradoresEstado[clave] ??= { ...personaje.estados[clave] };
    return borradoresEstado[clave];
}

/* Campos de una pastilla abierta con los datos dados (el estado o su borrador), sin pisar el que tiene el foco */
function pintarCamposEstado(fila, datos) {
    // -1 = permanente; 0 = último turno (termina al iniciar el siguiente)
    const permanente = datos.turnos < 0;
    const inputValor = fila.querySelector(".valorEstado");
    const inputTurnos = fila.querySelector(".turnosEstado");
    if (inputValor && document.activeElement !== inputValor) inputValor.value = datos.valor;
    const inputPotencia = fila.querySelector(".potenciaEstado");
    if (inputPotencia && document.activeElement !== inputPotencia) inputPotencia.value = potenciaHemorragia(datos.potencia);
    if (document.activeElement !== inputTurnos) inputTurnos.value = permanente ? "" : datos.turnos;
    inputTurnos.disabled = permanente;
    fila.querySelector(".checkPermanenteEstado").checked = permanente;
    // El estado de la comida termina con ella (descanso corto): casilla marcada y fija
    const deComida = datos.origen === "comida";
    const checkDescanso = fila.querySelector(".checkDescansoEstado");
    checkDescanso.checked = deComida || Boolean(datos.descansoCorto);
    checkDescanso.disabled = deComida;
}

/* Texto de ayuda bajo cada estado activo con su efecto actual */
function pistaEstado(clave) {
    const valor = Number(personaje.estados[clave]?.valor) || 0;
    const aguante = personaje.aguante;
    switch (clave) {
        case "quemadura": {
            const combate = personaje.getGenerico("combate");
            return `Combate efectivo: ${combate}` + (combate < 0 ? ` → −${-combate} PV por turno` : "");
        }
        case "electrocutado": return `Atletismo efectivo: ${personaje.getGenerico("atletismo")}`;
        case "deslumbrado": return `Percepción efectiva: ${personaje.getGenerico("percepcion")}`;
        case "congelacion": return `Aguante ${aguante}: −1 acción desde ${2 * aguante}, −2 desde ${3 * aguante}, PA desde ${4 * aguante}`;
        case "hemorragia": {
            const potencia = potenciaHemorragia(personaje.estados.hemorragia?.potencia);
            return `Explota al llegar al Aguante (${aguante}): −${dannoExplosionHemorragia(personaje, potencia)} PV (${porcentajeHemorragia(potencia)} %)`;
        }
        case "oscuridad": return `PV máximos: ${personaje.vidaMax}`;
        default: return "";
    }
}

function actualizarEstados() {
    // Aviso en el panel de tiradas: los estados que cambian el modo de todas las tiradas
    const aviso = document.getElementById("avisoModoTirada");
    if (aviso) {
        aviso.textContent = [
            estaActivo(personaje, "aturdido") ? "Aturdido: tiras con desventaja" : "",
            estaActivo(personaje, "sonarDespierto") ? "Soñar despierto: ventaja con Voluntad" : ""
        ].filter(Boolean).join(" · ");
        aviso.style.display = aviso.textContent ? "" : "none";
    }

    chipsEstados.querySelectorAll(".chip-estado").forEach(chip => {
        const activo = estaActivo(personaje, chip.dataset.estado);
        chip.classList.toggle("activo", activo);
        chip.setAttribute("aria-pressed", String(activo));
    });

    // Pastillas (estilo SAO): cerradas muestran icono, nombre, los turnos como segmentos y el valor; abiertas, los
    // campos. Solo se regeneran si cambia qué estados están activos, para no perder el foco (se conservan las abiertas).
    // El estado nuevo (estadoNuevo, aún sin aplicar) sale también, con su borrador
    if (estadoNuevo && (estaActivo(personaje, estadoNuevo) || !borradoresEstado[estadoNuevo])) estadoNuevo = null;
    // La hemorragia que acaba de explotar sigue a la vista mientras dura la animación (aunque haya vuelto a 0)
    const explosion = lectura ? null : tomarExplosionesHemorragia(personaje);
    if (explosion) animacionHemorragia = { ...explosion, hasta: Date.now() + MS_EXPLOSION_HEMORRAGIA };
    const animandoHemorragia = animacionHemorragia && Date.now() < animacionHemorragia.hasta;
    const activos = Object.keys(ESTADOS_INFO).filter(clave => estaActivo(personaje, clave) || clave === estadoNuevo
        || (clave === "hemorragia" && animandoHemorragia));
    const claves = activos.join(",") + (estadoNuevo ? `|nuevo:${estadoNuevo}` : "") + (personaje.esNpc ? "|npc" : "");
    if (listaEstadosActivos.dataset.claves !== claves) {
        listaEstadosActivos.dataset.claves = claves;
        const abiertos = new Set([...listaEstadosActivos.querySelectorAll(".fila-estado[open]")].map(f => f.dataset.estado));
        listaEstadosActivos.innerHTML = activos.map(clave => {
            const info = ESTADOS_INFO[clave];
            const unidad = (personaje.esNpc && UNIDADES_ESTADO_NPC[clave]) || info.unidad;
            const nuevo = clave === estadoNuevo;
            return `
            <details class="fila-estado icono-activo${nuevo ? " nuevo" : ""}" data-estado="${clave}" style="${estiloColor(info)}" title="${info.descripcion}">
                <summary>
                    <span class="fila-icono">${iconoSao(info.icono)}</span>
                    <span class="estado-titulo"><span class="nombre-estado">${info.etiqueta}</span>${CON_UMBRAL.includes(clave)
                        ? `<span class="umbral-estado"><span class="pista-umbral"><span class="rastro"></span><span class="relleno"></span></span></span>` : ""}<span class="segmentos-estado"></span></span>
                    ${unidad ? `<span class="valor-estado"><b></b><small>${unidad}</small></span>` : ""}
                </summary>
                <div class="estado-cuerpo">
                    <div class="estado-campos">
                        ${unidad ? `<label class="campo-estado">Valor <input type="number" min="0" class="valorEstado" aria-label="${unidad}"></label>` : ""}
                        ${info.potencia ? `<label class="campo-estado" title="Al explotar: 30 % de los PV máximos + 10 % por punto (máx. 80 %)">Potencia <input type="number" min="0" max="${MAX_POTENCIA_HEMORRAGIA}" class="potenciaEstado"></label>` : ""}
                        <label class="campo-estado">Turnos <input type="number" min="0" class="turnosEstado"></label>
                    </div>
                    <div class="estado-campos">
                        <label class="casilla-tipo"><input type="checkbox" class="checkPermanenteEstado"> Permanente</label>
                        <label class="casilla-tipo" title="Se quita al hacer un descanso corto"><input type="checkbox" class="checkDescansoEstado"> Descanso corto</label>
                        <span class="botones-estado">
                            <button type="button" class="btn-objeto guardar-estado" title="Guardar" aria-label="Guardar ${info.etiqueta}">${iconoSao("aceptar")}</button>
                            ${nuevo
                                ? `<button type="button" class="btn-objeto quitar-estado" title="Cancelar" aria-label="Cancelar">${iconoSao("cancelar")}</button>`
                                : `<button type="button" class="btn-objeto quitar-estado" title="Quitar" aria-label="Quitar ${info.etiqueta}">${iconoSao("descartar")}</button>`}
                        </span>
                    </div>
                    <span class="pista-estado"></span>
                </div>
            </details>`;
        }).join("");
        // Se conservan las que estaban abiertas
        listaEstadosActivos.querySelectorAll(".fila-estado").forEach(fila => { fila.open = abiertos.has(fila.dataset.estado); });
    }
    // El que se acaba de pulsar en los chips (nuevo o ya activo) sale abierto y los demás se cierran
    if (estadoRecienActivado) {
        listaEstadosActivos.querySelectorAll(".fila-estado").forEach(fila => { fila.open = fila.dataset.estado === estadoRecienActivado; });
        listaEstadosActivos.querySelector(`.fila-estado[data-estado="${estadoRecienActivado}"]`)?.scrollIntoView({ block: "nearest" });
    }
    estadoRecienActivado = null;
    // Los borradores de estados que ya no están activos o de pastillas cerradas se descartan
    const abiertas = new Set([...listaEstadosActivos.querySelectorAll(".fila-estado[open]")].map(f => f.dataset.estado));
    Object.keys(borradoresEstado).forEach(clave => { if (!abiertas.has(clave)) delete borradoresEstado[clave]; });

    listaEstadosActivos.querySelectorAll(".fila-estado").forEach(fila => {
        const clave = fila.dataset.estado;
        // El nuevo aún no existe en el personaje: todo sale de su borrador
        const estado = clave === estadoNuevo ? borradoresEstado[clave] : personaje.estados[clave];
        if (!estado) return;
        // Abierta y a medio editar: los campos muestran el borrador; lo cerrado, el estado de verdad
        pintarCamposEstado(fila, borradoresEstado[clave] ?? estado);
        const permanente = estado.turnos < 0;
        const deComida = estado.origen === "comida";
        const pista = [pistaEstado(clave)];
        if (estado.turnos === 0) pista.push("Último turno: termina al iniciar el siguiente");
        if (deComida) pista.push(`De la comida (${personaje.comidaActiva || "comida"}): se quita con el descanso corto`);
        else if (estado.descansoCorto) pista.push("Se quita con el descanso corto");
        fila.querySelector(".pista-estado").textContent = pista.filter(Boolean).join(" · ");

        // Cerrada: el valor y los turnos como segmentos (llenos = los que quedan) o un texto si no tiene turnos
        const valor = fila.querySelector(".valor-estado b");
        if (valor) valor.textContent = estado.valor + (clave === "hemorragia" && estado.potencia > 0 ? ` · p${estado.potencia}` : "");
        const hastaDescansar = deComida || estado.descansoCorto;
        let segmentos;
        if (permanente) segmentos = `<span class="txt">${hastaDescansar ? "Hasta el descanso corto" : "Permanente"}</span>`;
        else {
            // Tantos segmentos como la duración con la que empezó (turnosTotales; si no la tiene, la de por defecto)
            const inicial = estado.turnosTotales > 0 ? estado.turnosTotales : Math.max(ESTADOS_INFO[clave].turnos, 0);
            const total = Math.min(MAX_SEGMENTOS_ESTADO, Math.max(estado.turnos, inicial, 1));
            const llenos = Math.min(total, estado.turnos);
            const texto = estado.turnos === 0 ? "Último turno" : `${estado.turnos} turno${estado.turnos === 1 ? "" : "s"}`;
            segmentos = Array.from({ length: total }, (_, i) => `<i${i < llenos ? ' class="on"' : ""}></i>`).join("")
                + `<span class="txt">${texto}${hastaDescansar ? " · desc. corto" : ""}</span>`;
        }
        const contenedor = fila.querySelector(".segmentos-estado");
        if (contenedor.innerHTML !== segmentos) contenedor.innerHTML = segmentos;
        pintarUmbralEstado(fila, clave, estado);
    });
    if (explosion) animarExplosionHemorragia(explosion);
}

/* Barra de umbral de los estados (variante A de la demo): sube con el valor hasta lo que hace saltar el efecto, del
   color del estado, y late llena. Dos capas: al subir el rastro (suave) salta y el relleno lo alcanza; al bajar, el
   relleno baja y el rastro se queda un momento detrás. La hemorragia explota al llenarse (animarExplosionHemorragia) */
const CON_UMBRAL = ["hemorragia", "quemadura", "congelacion", "electrocutado", "deslumbrado"];
const MS_EXPLOSION_HEMORRAGIA = 1400;
let animacionHemorragia = null; // { veces, danno, hasta }

/* Valor de algo calculado sin el estado (para saber cuánto le falta al estado para hacer saltar su efecto) */
function sinEstado(clave, calcular) {
    const estado = personaje.estados[clave];
    if (!estado) return calcular();
    const valor = estado.valor;
    estado.valor = 0;
    try { return calcular(); } finally { estado.valor = valor; }
}

/* { umbral, marcas, texto }: lo que tiene que llenar el valor del estado para hacer saltar su efecto */
function umbralEstado(clave, valor) {
    const npc = personaje.esNpc;
    switch (clave) {
        case "hemorragia": return { umbral: Math.max(1, Number(personaje.aguante) || 0), texto: "Aguante: explota" };
        case "quemadura": return npc
            ? { umbral: Math.max(0, aciertoMaximo(personaje)), texto: "Acierto de su mejor arma: desde ahí quita PV" }
            : { umbral: Math.max(0, sinEstado(clave, () => personaje.getGenerico("combate"))), texto: "Combate: desde 0 quita PV cada turno" };
        case "congelacion": {
            const aguante = Math.max(0, Number(personaje.aguante) || 0);
            return { umbral: 4 * aguante, marcas: [2 * aguante, 3 * aguante], texto: "4 × Aguante: quita PA (marcas: −1 y −2 acciones)" };
        }
        case "electrocutado": {
            if (!npc) return { umbral: Math.max(0, sinEstado(clave, () => personaje.getGenerico("atletismo"))), texto: "Atletismo: a 0 paraliza" };
            const sinElectricidad = Math.max(DEFENSA_MINIMA_NPC, (Number(personaje.npc?.defensa) || 0) + personaje.getModificador("defensa") + valor + personaje.getDefensaEscudos());
            return { umbral: Math.max(0, sinElectricidad - defensaParalisisNpc(personaje)), texto: "Defensa: al mínimo paraliza" };
        }
        case "deslumbrado": return npc
            ? { umbral: Math.max(0, (Number(personaje.percepcionPasiva) || 0) + valor), texto: "Percepción pasiva: a 0 ciega" }
            : { umbral: Math.max(0, sinEstado(clave, () => personaje.getGenerico("percepcion"))), texto: "Percepción: a 0 ciega" };
        default: return null;
    }
}

function pintarUmbralEstado(fila, clave, estado) {
    const barra = fila.querySelector(".umbral-estado");
    if (!barra || barra.classList.contains("explotando")) return;
    const valor = Math.max(0, Number(estado.valor) || 0);
    const datos = umbralEstado(clave, valor);
    if (!datos) return;
    // Sin umbral (p. ej. Combate ya a 0): llena
    const pct = datos.umbral > 0 ? Math.min(100, (valor / datos.umbral) * 100) : (valor > 0 ? 100 : 0);
    ponerBarraUmbral(barra, pct);
    barra.classList.toggle("lleno", pct >= 100);
    barra.title = `${valor} / ${datos.umbral} (${datos.texto})`;
    const pista = barra.querySelector(".pista-umbral");
    const marcas = (datos.marcas ?? []).filter(m => datos.umbral > 0 && m < datos.umbral)
        .map(m => `<span class="marca" style="left:${(m / datos.umbral) * 100}%"></span>`).join("");
    pista.querySelectorAll(".marca").forEach(m => m.remove());
    if (marcas) pista.insertAdjacentHTML("beforeend", marcas);
}

/* Mueve las dos capas: la primera vez sin animar (la pastilla acaba de aparecer) */
function ponerBarraUmbral(barra, pct) {
    const antes = barra.dataset.pct === undefined ? null : Number(barra.dataset.pct);
    if (antes === pct) return;
    barra.classList.toggle("sube", antes !== null && pct > antes);
    barra.classList.toggle("baja", antes !== null && pct < antes);
    barra.dataset.pct = pct;
    barra.querySelector(".relleno").style.setProperty("--pct", `${pct}%`);
    barra.querySelector(".rastro").style.setProperty("--pct", `${pct}%`);
}

/* Explosión de la hemorragia: la barra se llena, la pastilla tiembla, destella, saltan gotas y sube el daño; después
   baja a lo que sobra */
function animarExplosionHemorragia({ danno }) {
    const fila = listaEstadosActivos.querySelector('.fila-estado[data-estado="hemorragia"]');
    const barra = fila?.querySelector(".umbral-estado");
    if (!fila || !barra) return;
    barra.classList.add("explotando");
    ponerBarraUmbral(barra, 100);
    setTimeout(() => {
        fila.classList.remove("explota");
        void fila.offsetWidth; // reinicia la animación
        fila.classList.add("explota");
        const pista = barra.querySelector(".pista-umbral").getBoundingClientRect();
        const base = fila.getBoundingClientRect();
        const capa = document.createElement("span");
        capa.className = "gotas-hemorragia";
        for (let i = 0; i < 12; i++) {
            const gota = document.createElement("span");
            gota.className = "gota-hemorragia";
            gota.style.setProperty("--x", `${pista.left - base.left + Math.random() * pista.width}px`);
            gota.style.setProperty("--y", `${pista.top - base.top}px`);
            gota.style.setProperty("--dx", `${Math.random() * 60 - 30}px`);
            gota.style.setProperty("--dy", `${-12 - Math.random() * 28}px`);
            gota.style.setProperty("--retraso", `${Math.random() * 0.12}s`);
            capa.appendChild(gota);
        }
        fila.appendChild(capa);
        const flotante = document.createElement("span");
        flotante.className = "danno-flotante-estado";
        flotante.textContent = `−${danno} PV`;
        (fila.querySelector(".valor-estado") ?? fila.querySelector("summary")).appendChild(flotante);
        setTimeout(() => {
            barra.classList.remove("explotando");
            pintarUmbralEstado(fila, "hemorragia", personaje.estados.hemorragia ?? { valor: 0 });
        }, 520);
        setTimeout(() => {
            capa.remove();
            flotante.remove();
            fila.classList.remove("explota");
            // Si ya no queda hemorragia, la pastilla desaparece al terminar
            if (!estaActivo(personaje, "hemorragia")) actualizarEstados();
        }, MS_EXPLOSION_HEMORRAGIA);
    }, 600);
}

/* Ventana de daño ___________________________________________________________ */
/* Orden en que se aplican los daños marcados a la vez */
const ORDEN_DANNO = ["fisico", "fuego", "electricidad", "hielo", "luz", "oscuridad", "hemorragia"];
const ELEMENTOS_DANNO = ["fuego", "electricidad", "hielo", "luz", "oscuridad"];

/* ¿Todo el golpe cura a ese personaje? (solo Hela, o Morna en un NPC; a las pesadillas no las cura nada) */
function golpeSoloCura(golpe, pj) {
    if (esPesadilla(pj) || Number(golpe.total) > 0 || golpe.efecto || golpe.transfusion) return false;
    const elemental = (Array.isArray(golpe.elemental) ? golpe.elemental : []).filter(e => Number(e?.cantidad) > 0);
    return elemental.length > 0 && elemental.every(e => e.sacro === (pj.esNpc ? "morna" : "hela"));
}

/* Qué pasaría al pulsar un golpe ahora: "recibir", "bloquear" (el escudo para la tirada, escudo.js) o "curar" */
function evaluarGolpe(golpe, { tirada = null, objetivo = null } = {}) {
    if (!objetivo && golpeSoloCura(golpe, personaje)) return "curar";
    if (lectura || objetivo || golpe.unico === true || golpe.esTransfusion === true || !puedeRecibirDanno(personaje)) return "recibir";
    return puedeBloquear(personaje, tirada) ? "bloquear" : "recibir";
}
setEvaluadorGolpe(evaluarGolpe);
setSinEspera(() => MODO_MASTER);

/* ¿Lo ha lanzado alguien de tu grupo? */
const esDeMiGrupo = (origen) => Boolean(origen?.instancia)
    && (getGrupoSala()?.miembros ?? []).some(m => m.instancia === origen.instancia);

/* NPC neutral: deja de serlo cuando le ataca un personaje (aunque el escudo pare el golpe) */
function quitarNeutralidad(golpe, origen, autor) {
    if (!personaje.esNpc || !personaje.neutral || golpe.armaFuego === true || !golpeDePersonaje(origen)) return;
    personaje.neutral = false;
    mostrarPopupInfo("Ya no es neutral", [escaparHtml(`${personaje.nombre || "El NPC"} ha sido atacado por ${autor}.`)]);
}

/* El escudo para una tirada: no entra nada del golpe, solo Escudo inhabilitado si lo trae */
function bloquearGolpe(golpe, { autor, titulo, tirada, origen }) {
    const defensa = Number(personaje.defensa) || 0;
    const lineas = [`Tirada ${tirada} contra Defensa ${defensa}`, ...bloquearConEscudo(personaje, golpe.efecto, tirada)];
    quitarNeutralidad(golpe, origen, autor);
    actualizarTodo();
    const nombre = String(personaje.nombre ?? "").trim() || "Tu personaje";
    const golpeTexto = golpe.etiqueta ? ` (${golpe.etiqueta})` : "";
    emitirEvento("recibido", { titulo: `${nombre} bloquea el golpe`, subtitulo: `${titulo}${golpeTexto} · de ${autor}`, lineas });
    trasBloquear([golpe], origen);
    return "bloqueado";
}

/* Artes que saltan al bloquear (pasivas con alBloquear) y daño que se devuelve al atacante (Rebota rebota) */
function trasBloquear(golpes, origen) {
    pasivasAlBloquear(personaje).forEach(arte => emitirEvento("pasiva", {
        titulo: arte.nombre, subtitulo: "Al bloquear", lineas: [arte.descripcion || "(El arte no tiene descripción)"],
        apoyo: arte.apoyo ? structuredClone(arte.apoyo) : undefined
    }));
    const devuelto = golpeDevuelto(personaje, golpes, origen);
    if (devuelto) mostrarPopupDanno({
        titulo: personaje.devuelveDanno, subtitulo: `Contra ${devuelto.nombreObjetivo}`,
        descripcion: "Devuelve el daño que ha bloqueado el escudo.", golpes: [devuelto]
    });
}

/* Ventana «¿Usar arte?» (#modalBloquearArte): artes con las que se puede parar el arte que te golpea.
   Devuelve el arte elegida, "recibir" o null (cerrada sin elegir) */
let ventanaBloquearArte = null;
let resolverBloquearArte = null;
function elegirArteParaBloquear(artes, { autor, titulo, golpes, companero }) {
    const modalEl = document.getElementById("modalBloquearArte");
    const lista = document.getElementById("listaBloquearArte");
    let elegida = null;
    if (!ventanaBloquearArte) {
        ventanaBloquearArte = crearVentanaHija(modalEl);
        modalEl.addEventListener("hidden.bs.modal", () => {
            const resolver = resolverBloquearArte;
            resolverBloquearArte = null;
            resolver?.();
        });
    }
    resolverBloquearArte?.(); // una pregunta anterior sin responder cuenta como cancelada
    document.getElementById("textoBloquearArte").textContent = [
        `${autor} usa ${titulo || "un arte"}${golpes > 1 ? ` (${golpes} golpes)` : ""}.`,
        companero ? "Es de tu grupo." : "", "Puedes parar el arte entera con una de las tuyas."].filter(Boolean).join(" ");
    const levantado = escudoLevantado(personaje);
    const fila = (valor, icono, nombre, detalle) => `
        <button type="button" class="fila-objeto fila-objetivo-carisma" data-opcion="${valor}">
            <span class="objeto-icono">${iconoSao(icono)}</span>
            <span class="objeto-info"><span class="objeto-nombre">${escaparHtml(nombre)}</span>
                <span class="objeto-detalle">${escaparHtml(detalle)}</span></span>
        </button>`;
    lista.innerHTML = artes.map((arte, i) => fila(i, "escudo", arte.nombre,
        `${costePAPara(personaje, arte)} PA · ${levantado ? "gasta un bloqueo del escudo" : arte.combo ? "no gasta acción" : "gasta la acción del brazo"}`)).join("")
        + fila("recibir", "fisico", "Recibir el golpe", "No usar ningún arte");
    lista.onclick = (e) => {
        const boton = e.target.closest("[data-opcion]");
        if (!boton) return;
        reproducir("click");
        elegida = boton.dataset.opcion === "recibir" ? "recibir" : artes[Number(boton.dataset.opcion)];
        ventanaBloquearArte.cerrar();
    };
    return new Promise(resolve => {
        resolverBloquearArte = () => resolve(elegida);
        const abierta = document.querySelector(".modal.show");
        if (abierta !== modalEl) ventanaBloquearArte.abrirDesde(abierta);
    });
}

/* Golpe de otro jugador recibido al pulsar su pop-up (eventos.js). Cada golpe va por separado: el físico
   resta la armadura y cada elemento su resistencia, igual que con el botón Daño. Antes mira si lo para el escudo
   (tirada) o un arte (arte: los golpes del que te dan, si aún no has recibido ninguno). Devuelve lo que espera
   setAplicadorDanno: true, "bloqueado", "arteBloqueada" o false. */
async function recibirGolpe(golpe, { autor, titulo, tirada = null, origen = null, objetivo = null, arte = null }) {
    // Golpe con objetivo (transfusión) para otro personaje del máster que no está en la ficha: se le aplica a él
    const idObjetivo = idDeInstancia(objetivo);
    if (idObjetivo && !esElDeLaFicha(idObjetivo) && golpe.imbloqueable === true) {
        mostrarPopupInfo("Cambia de personaje", [escaparHtml(`Este golpe es para ${golpe.nombreObjetivo || "otro de tus personajes"}: ponlo en la ficha para recibirlo.`)]);
        return false;
    }
    if (idObjetivo && !esElDeLaFicha(idObjetivo)) return recibirTransfusionFuera(golpe, objetivo, { autor, titulo, tirada, origen });
    // Modo máster: su propio golpe se recibe en otro de sus personajes, no en el que lo ha dado
    if (lectura) {
        mostrarPopupInfo("No se puede", ["Estás viendo la ficha de un jugador: vuelve a uno de tus personajes."]);
        return false;
    }
    // (un golpe único, como la energía ofrecida con Aligi, sí se lo puede dar uno a sí mismo)
    if (origen?.idPersonaje && origen.idPersonaje === personaje.idPersonaje && golpe.unico !== true) {
        mostrarPopupInfo("No se puede", [escaparHtml(`Este golpe lo ha dado ${autor}, que es el personaje que tienes en pantalla. Cambia al que lo recibe.`)]);
        return false;
    }
    // La transfusión sí se puede hacer en zona segura o en la base (deja al menos 1 PV, minimoTransfusion). Lo que cura
    // también: la Hela (la Morna en un NPC, a los que cura la oscuridad), p. ej. la energía de Aligi o un ataque con
    // ella; del resto del golpe no se aplica nada
    let soloCura = false;
    if (!puedeRecibirDanno(personaje) && golpe.esTransfusion !== true) {
        const queCura = personaje.esNpc ? "morna" : "hela";
        const curativas = esPesadilla(personaje) ? []
            : (Array.isArray(golpe.elemental) ? golpe.elemental : []).filter(e => e?.sacro === queCura && Number(e.cantidad) > 0);
        if (!curativas.length) {
            mostrarPopupInfo("No puedes recibir daño", [escaparHtml(MOTIVOS_ZONA.danno)]);
            return false;
        }
        golpe = { ...golpe, total: 0, elemental: curativas, efecto: null, transfusion: null };
        soloCura = true;
    }
    // Poción aplicada al arma o efecto de la arrojadiza: veneno, daño elemental, PV...
    let efecto = golpe.efecto && typeof golpe.efecto === "object" ? golpe.efecto : null;
    const companero = !soloCura && !objetivo && esDeMiGrupo(origen);
    const modo = soloCura ? "curar" : evaluarGolpe(golpe, { tirada, objetivo });
    if (modo === "bloquear") return bloquearGolpe(golpe, { autor, titulo, tirada, origen });
    // Arte cuerpo a cuerpo: se puede parar entera con un arte que bloquee artes
    const artes = modo === "recibir" && arte && golpeDeArteBloqueable(golpe) ? artesParaBloquear(personaje) : [];
    if (artes.length) {
        const elegida = await elegirArteParaBloquear(artes, { autor, titulo, golpes: arte.golpes.length, companero });
        if (!elegida) return false;
        if (elegida !== "recibir") {
            const resultado = bloquearArte(personaje, elegida);
            if (resultado.ok) {
                resultado.resumen.push(`Para ${titulo || "el arte"} de ${autor}`);
                quitarNeutralidad(golpe, origen, autor);
            }
            actualizarTodo();
            mostrarPopupArte(elegida, resultado);
            if (!resultado.ok) return false;
            trasBloquear(arte.golpes, origen);
            return "arteBloqueada";
        }
    } else if (modo !== "curar") {
        // Para dar, el ataque tiene que igualar o superar la Defensa. Daño de un compañero de grupo: se avisa
        const defensa = Number(personaje.defensa) || 0;
        const noLlega = tirada !== null && tirada < defensa;
        const avisos = [
            companero ? `${autor} es de tu grupo.` : "",
            noLlega ? `La tirada (${tirada}) no llega a tu Defensa (${defensa}): este golpe no debería darte.` : ""].filter(Boolean);
        if (avisos.length && !(await confirmarSao({
            titulo: companero ? "Daño de un compañero" : "No llega a tu Defensa", texto: `${avisos.join(" ")} ¿Recibirlo igualmente?` }))) return false;
    }
    const cantidad = (valor) => Math.max(0, Math.floor(Number(valor) || 0));
    const dannos = [];
    if (cantidad(golpe.total) > 0) dannos.push({ tipo: "fisico", cantidad: cantidad(golpe.total) });
    (Array.isArray(golpe.elemental) ? golpe.elemental : []).forEach(({ tipo, cantidad: valor, ignoraArmadura }) => {
        if (ELEMENTOS_DANNO.includes(tipo) && cantidad(valor) > 0) dannos.push({ tipo, cantidad: cantidad(valor) });
        // Magia física (Akva, Metala; Kristala ignora la armadura): un impacto físico aparte (13-sacro.md §4)
        else if (tipo === "fisico" && golpe.magia === true && cantidad(valor) > 0) {
            dannos.push({ tipo, cantidad: cantidad(valor), ignorarArmadura: ignoraArmadura === true });
        }
    });
    // Transfusión de sangre (13-sacro.md §9): quien la acepta pierde hasta esos PV (nunca por debajo de 0) y se avisa a
    // quien los recibe. A una pesadilla no se le pueden quitar
    const transfusion = golpe.transfusion && typeof golpe.transfusion === "object" && golpe.transfusion.para ? golpe.transfusion : null;
    if (transfusion && esPesadilla(personaje)) {
        mostrarPopupInfo("No se puede", ["A las pesadillas no se les pueden quitar PV."]);
        return false;
    }
    if (!dannos.length && !efecto && !transfusion) {
        mostrarPopupInfo("Sin daño", ["Este golpe no hace daño."]);
        return false;
    }
    const vidaAntes = personaje.vida;
    // Soñar despierto: lo que le hace una pesadilla entra doble (tras armadura y resistencias)
    const opcionesDanno = estaActivo(personaje, "sonarDespierto") && golpeDePesadilla(origen)
        ? { multiplicador: 2, notaMultiplicador: "Soñar despierto: daño de pesadilla ×2" } : {};
    // Rotura de armadura y escudo inhabilitado: antes del daño (el golpe ya usa la armadura rota)
    const previos = aplicarEfectosPrevios(personaje, efecto, opcionesDanno);
    efecto = previos.efecto;
    const lineas = [...previos.resumen];
    // Escudo inhabilitado: lo que su potencia supera al escudo (o toda, sin escudo levantado) es daño físico extra
    if (previos.dannoExtra > 0) {
        const fisico = dannos.find(d => d.tipo === "fisico" && !d.ignorarArmadura);
        if (fisico) fisico.cantidad += previos.dannoExtra;
        else dannos.unshift({ tipo: "fisico", cantidad: previos.dannoExtra });
    }
    const conCabeceras = dannos.length + (efecto ? 1 : 0) + (previos.resumen.length ? 1 : 0) > 1;
    lineas.push(...dannos.flatMap(({ tipo, cantidad: valor, ignorarArmadura }) => {
        // Arte o efecto que atraviesa armadura: solo el daño físico se la salta (las resistencias elementales cuentan)
        const resumen = aplicarDanno(personaje, valor, tipo, { ...opcionesDanno, ignorarArmadura: tipo === "fisico" && (golpe.atraviesaArmadura === true || ignorarArmadura === true) });
        return conCabeceras ? [`${TIPOS_DANNO[tipo].etiqueta} ${valor}:`, ...resumen] : resumen;
    }));
    if (efecto) {
        const resumen = aplicarEfectoEnObjetivo(personaje, efecto);
        lineas.push(...(conCabeceras ? [`${String(efecto.nombre || "Poción")}:`, ...resumen] : resumen));
    }
    if (transfusion) {
        const pedidos = Math.max(0, Math.min(999, Math.floor(Number(transfusion.pv) || 0)));
        const perdidos = Math.min(pedidos, Math.max(0, personaje.vida - minimoTransfusion(personaje)));
        const antes = personaje.vida;
        personaje.vida -= perdidos;
        lineas.push(`Transfusión: pierde ${perdidos} PV (PV: ${antes} → ${personaje.vida})`);
        if (perdidos > 0) avisarTransfusion(String(transfusion.para), perdidos, personaje.nombre || "Alguien");
    }
    if (soloCura) lineas.push(`${ZONAS[personaje.zona]?.etiqueta ?? "Zona segura"}: solo se aplica lo que cura`);
    // Arma de fuego (armasFuego.js): el golpe no cuenta para la notoriedad ni quita la neutralidad, y si mata nadie
    // recibe recompensa
    const deFuego = golpe.armaFuego === true;
    // Magia (13-sacro.md §10): no da notoriedad y, si mata, nadie recibe nada (+2 de alerta a quien la lanzó)
    const deMagia = golpe.magia === true;
    const deUnPersonaje = golpeDePersonaje(origen);
    if (!soloCura) quitarNeutralidad(golpe, origen, autor);
    // Notoriedad: el golpe de un personaje de fuera de tu grupo que te deja por debajo de la mitad de la vida.
    // Si la víctima ya tiene notoriedad (cursor naranja), herirla no da puntos: solo matarla (alDerrota)
    const mismoGrupo = esDeMiGrupo(origen);
    if (!personaje.esNpc && deUnPersonaje && !deFuego && !deMagia && !mismoGrupo && !(Number(personaje.notoriedad) > 0) && personaje.vida < vidaAntes
        && personaje.vida < personaje.vidaMax / 2 && getEstadoOnline().sala) {
        // Si el atacante también es de esta pestaña (dos personajes del máster), su propio evento no le llegaría
        if (esDeEstaPestana(origen.instancia)) setTimeout(() => sumarNotoriedad(origen.instancia, personaje.nombre), 0);
        else emitirPrivado("notoriedad", { para: origen.instancia, puntos: 1 }).catch(error => console.warn("No se pudo avisar de la notoriedad", error));
    }
    // Quién ha dado el último golpe (si muere al empezar turno, recibe su recompensa)
    personaje.ultimoGolpe = origen?.instancia
        ? { instancia: origen.instancia, jugador: origen.jugador ?? null, nombre: String(origen.nombre ?? autor).slice(0, 60), armaFuego: deFuego, magia: deMagia }
        : null;
    // NPC: quién ha dado el golpe, por si lo deja a 0 PV (comprobarMuerteNpc, en actualizarTodo)
    atacanteGolpe = { ...(origen ?? { jugador: null, instancia: null, nombre: autor }), armaFuego: deFuego, magia: deMagia };
    golpeAlNpc = true;
    actualizarTodo();
    const golpeTexto = golpe.etiqueta ? ` (${golpe.etiqueta})` : "";
    emitirDannoRecibido(vidaAntes, `${titulo}${golpeTexto} · de ${autor}`, lineas);
    return true;
}
setAplicadorDanno(recibirGolpe);

/* Apoyo (apoyo.js): pulsar el bloque de un pop-up aplica sus mejoras o penalizaciones al personaje de la ficha (no en
   modo lectura). Funciona también en zona segura y en la base, porque no es daño. Se comparte como "recibido" */
function recibirApoyo(datos, { autor, titulo }) {
    if (lectura) {
        mostrarPopupInfo("No se puede", ["Estás viendo la ficha de un jugador: vuelve a uno de tus personajes."]);
        return false;
    }
    const apoyo = cargarApoyo(datos);
    if (!apoyo) return false;
    const lineas = aplicarApoyo(personaje, apoyo, titulo || autor);
    actualizarTodo();
    const nombre = String(personaje.nombre ?? "").trim() || "Tu personaje";
    emitirEvento("recibido", { titulo: `${nombre} recibe ${titulo || "un apoyo"}`, subtitulo: `Apoyo de ${autor}`, lineas });
    return true;
}
const etiquetaAtributoApoyo = (clave) => ETIQUETAS_ATRIBUTO[clave] ?? clave;
setAplicadorApoyo(recibirApoyo, (datos) => entradasApoyo(cargarApoyo(datos), etiquetaAtributoApoyo));

/* Convencer (tiradas de Carisma y de instrumento, datos.convencer): quien es objetivo pulsa el bloque y, si su
   Perspicacia es igual o inferior a la tirada (01-personaje-y-atributos.md §4.1), queda Convencido hasta el descanso
   corto. Si no llega, una ventana avisa de que no debería dejarse convencer (y deja hacerlo igualmente). Un NPC con
   «No puede ser convencido» nunca lo queda.
   El resultado lo ve toda la sala solo si el objetivo es un NPC; si es un personaje, solo él (aquí) y el máster
   (privado "convencidoAviso"). Nunca se dice la Perspicacia a los demás */
async function recibirConvencer(total, { autor, titulo, emocion = "", objetivo = null }) {
    // Con objetivo (Carisma dirigido) se aplica a ese personaje: en modo máster, aunque no sea el de la ficha
    const pj = objetivo ? leerPersonajeDeInstancia(objetivo) : personaje;
    const fuera = Boolean(objetivo) && pj !== personaje;
    if (lectura && !fuera) {
        mostrarPopupInfo("No se puede", ["Estás viendo la ficha de un jugador: vuelve a uno de tus personajes."]);
        return null;
    }
    // (leerPersonajeDeInstancia da el de la ficha si no lo encuentra: que no se aplique a quien no es)
    const idObjetivo = objetivo ? idDeInstancia(objetivo) : null;
    if (!pj || (idObjetivo && pj === personaje && idObjetivo !== personaje.idPersonaje)) {
        mostrarPopupInfo("No se puede", ["No se encuentra el personaje al que va la tirada."]);
        return null;
    }
    const nombre = String(pj.nombre ?? "").trim() || "Tu personaje";
    const perspicacia = Number(pj.perspicacia) || 0;
    let convencido = false;
    let motivo = "";
    if (pj.esNpc && pj.noConvencible) motivo = "No puede ser convencido";
    else if (perspicacia <= total) convencido = true;
    else {
        convencido = await confirmarSao({
            titulo: "No deberías dejarte convencer",
            texto: `La tirada de ${autor} (${total}) no llega a la Perspicacia de ${nombre} (${perspicacia}). ¿Dejarse convencer igualmente?`
        });
        motivo = "La tirada no llega a su Perspicacia";
    }
    if (!fuera && pj !== personaje) return null; // ha cambiado la ficha mientras se preguntaba
    const convencer = (p) => {
        activarEstado(p, "convencido", 1, TURNOS_PERMANENTE);
        p.estados.convencido.descansoCorto = true;
    };
    if (convencido) {
        if (fuera) conPersonajeDeInstancia(objetivo, convencer);
        else { convencer(pj); actualizarTodo(); }
    }
    const aviso = {
        titulo: convencido ? `${nombre} queda convencido` : `${nombre} no se deja convencer`,
        subtitulo: `${titulo || "Carisma"} de ${autor}`,
        // La emoción que quería encender o apagar solo sale si convence
        lineas: convencido ? ["Convencido hasta el descanso corto", ...(emocion ? [`Emoción: ${emocion}`] : [])] : [motivo]
    };
    // Fuera de la ficha (modo máster) el aviso sale en nombre del objetivo
    if (pj.esNpc) emitirEvento("recibido", aviso, fuera ? { instancia: objetivo, personaje: nombre } : {});
    else {
        mostrarPopupInfo(escaparHtml(aviso.titulo), [aviso.subtitulo, ...aviso.lineas].map(escaparHtml));
        // El máster de la sala también lo ve (si no es él mismo quien lo recibe). Solo se envía si está conectado:
        // cada evento cuesta una lectura por pestaña de la sala
        const sala = getEstadoOnline().sala;
        const masterConectado = Boolean(sala?.master) && getTodosPersonajesSala().some(p => p.jugador === sala.master);
        if (!MODO_MASTER && masterConectado) emitirPrivado("convencidoAviso", { para: PARA_TODOS, ...aviso }).catch(() => {});
    }
    return convencido;
}
setAplicadorConvencer(recibirConvencer);
// Solo el máster de la sala atiende el aviso de que un personaje ha quedado (o no) convencido
registrarManejador("convencidoAviso", (evento) => {
    if (!MODO_MASTER || !soyMasterDeSala()) return;
    const datos = evento.datos ?? {};
    mostrarPopupInfo(escaparHtml(String(datos.titulo ?? "")),
        [datos.subtitulo, ...(Array.isArray(datos.lineas) ? datos.lineas : [])].filter(Boolean).map(l => escaparHtml(String(l))));
});

/* Tirada de Carisma sin instrumento (#modalObjetivoCarisma): la emoción que se quiere encender o apagar (obligatoria;
   solo sale en la notificación si convence) y, en una sala, a quién va o si es general. Los objetivos salen de la lista
   de la sala que ya está en memoria (sin lecturas): personajes y NPC visibles; en modo máster, también sus personajes
   de la sesión que no son el de la ficha. Con objetivo, la tirada solo la ven él y quien tira (soloPara).
   Devuelve { objetivo: null (general) | { instancia, nombre }, emocion } o false (cancelada) */
const MAX_CARACTERES_EMOCION = 200;
function candidatosCarisma() {
    const { usuario, sala } = getEstadoOnline();
    if (!usuario || !sala) return [];
    const lista = MODO_MASTER
        ? getTodosPersonajesSala().filter(p => p.instancia !== instanciaEmisora() && !p.mascota)
        : getPersonajesSala();
    return lista.sort((a, b) => Number(a.npc) - Number(b.npc) || String(a.nombre).localeCompare(String(b.nombre)));
}
function elegirObjetivoCarisma() {
    const candidatos = candidatosCarisma();
    const modalEl = document.getElementById("modalObjetivoCarisma");
    const lista = document.getElementById("listaObjetivoCarisma");
    const emocion = document.getElementById("emocionCarisma");
    const aviso = document.getElementById("avisoObjetivoCarisma");
    const fila = (valor, icono, nombre, detalle) => `
        <button type="button" class="fila-objeto fila-objetivo-carisma" data-objetivo="${valor}" aria-pressed="false">
            <span class="objeto-icono">${iconoSao(icono)}</span>
            <span class="objeto-info"><span class="objeto-nombre">${escaparHtml(nombre)}</span>
                <span class="objeto-detalle">${escaparHtml(detalle)}</span></span>
        </button>`;
    lista.innerHTML = fila("", "grupo", "Tirada general", "La ven todos") + candidatos.map((c, i) => fila(i,
        c.pesadilla ? "sonarDespierto" : c.npc ? "compendio" : "personaje", c.nombre || "Sin nombre",
        `${c.pesadilla ? "Pesadilla" : c.npc ? "NPC" : "Personaje"} · solo lo veréis él y tú`)).join("");
    document.getElementById("bloqueObjetivoCarisma").hidden = !candidatos.length;
    let elegidoValor = "";
    const marcar = (valor) => {
        elegidoValor = valor;
        lista.querySelectorAll(".fila-objetivo-carisma").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.objetivo === valor)));
    };
    marcar("");
    lista.onclick = (e) => {
        const boton = e.target.closest(".fila-objetivo-carisma");
        if (!boton) return;
        reproducir("click");
        marcar(boton.dataset.objetivo);
    };
    emocion.value = "";
    aviso.textContent = "";
    return new Promise(resolve => {
        let elegido = false;
        document.getElementById("btnAceptarObjetivoCarisma").onclick = () => {
            const texto = emocion.value.trim().slice(0, MAX_CARACTERES_EMOCION);
            if (!texto) {
                aviso.textContent = "Escribe qué emoción quieres encender o apagar.";
                emocion.focus();
                return;
            }
            elegido = { objetivo: elegidoValor === "" ? null : candidatos[Number(elegidoValor)], emocion: texto };
            bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        };
        modalEl.addEventListener("shown.bs.modal", () => emocion.focus(), { once: true });
        modalEl.addEventListener("hidden.bs.modal", () => resolve(elegido), { once: true });
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
    });
}
setObjetivoPropio(esObjetivoPropio);

/* ¿Ese personaje es de esta pestaña? (también los de la sesión del máster aunque no haya sala) */
function esObjetivoPropio(instancia) {
    return esDeEstaPestana(instancia) || instancia === instanciaEmisora() || (MODO_MASTER && idsEnSesion().some(id => `m-${id}` === instancia))
        || (!MODO_MASTER && Boolean(instancia) && instancia === datosMascotaParaSala()?.instancia); // tu mascota invocada
}

/* Lo que pierde alguien en una transfusión va a quien la recibe: aquí si es de esta pestaña, si no por privado */
function avisarTransfusion(para, perdidos, quien) {
    if (esObjetivoPropio(para)) setTimeout(() => recibirTransfusion(para, perdidos, quien), 0);
    else emitirPrivado("transfusion", { para, pv: perdidos, de: quien }).catch(error => console.warn("No se pudo enviar la transfusión", error));
}

/* Modo máster: transfusión (quitar PV o la cura de "dar") recibida por uno de sus personajes que no está en la ficha.
   Mismas comprobaciones que recibirGolpe, pero sobre ese personaje (conPersonajeDeInstancia lo guarda y publica) */
async function recibirTransfusionFuera(golpe, instancia, { autor, titulo, tirada, origen }) {
    const pj = leerPersonajeDeInstancia(instancia);
    if (!pj || pj === personaje) {
        mostrarPopupInfo("No se puede", ["No se encuentra el personaje que lo recibe."]);
        return false;
    }
    const nombre = String(pj.nombre ?? "").trim() || "Tu personaje";
    if (!puedeRecibirDanno(pj) && golpe.esTransfusion !== true) {
        mostrarPopupInfo("No puede recibir daño", [escaparHtml(MOTIVOS_ZONA.danno)]);
        return false;
    }
    const defensa = Number(pj.defensa) || 0;
    if (tirada !== null && tirada < defensa
        && !(await confirmarSao({ titulo: "No llega a la Defensa", texto: `La tirada de ${autor} (${tirada}) no llega a la Defensa de ${nombre} (${defensa}): no debería darle. ¿Recibirlo igualmente?` }))) {
        return false;
    }
    const efecto = golpe.efecto && typeof golpe.efecto === "object" ? golpe.efecto : null;
    const transfusion = golpe.transfusion && typeof golpe.transfusion === "object" && golpe.transfusion.para ? golpe.transfusion : null;
    if (transfusion && esPesadilla(pj)) {
        mostrarPopupInfo("No se puede", ["A las pesadillas no se les pueden quitar PV."]);
        return false;
    }
    if (!efecto && !transfusion) return false;
    const vidaAntes = pj.vida;
    const lineas = [];
    let perdidos = 0;
    conPersonajeDeInstancia(instancia, x => {
        if (efecto) lineas.push(...aplicarEfectoEnObjetivo(x, efecto));
        if (transfusion) {
            const pedidos = Math.max(0, Math.min(999, Math.floor(Number(transfusion.pv) || 0)));
            perdidos = Math.min(pedidos, Math.max(0, x.vida - minimoTransfusion(x)));
            const antes = x.vida;
            x.vida -= perdidos;
            lineas.push(`Transfusión: pierde ${perdidos} PV (PV: ${antes} → ${x.vida})`);
        }
        x.ultimoGolpe = origen?.instancia
            ? { instancia: origen.instancia, jugador: origen.jugador ?? null, nombre: String(origen.nombre ?? autor).slice(0, 60), armaFuego: false, magia: golpe.magia === true }
            : null;
    });
    if (transfusion && perdidos > 0) avisarTransfusion(String(transfusion.para), perdidos, nombre);
    const despues = leerPersonajeDeInstancia(instancia)?.vida ?? vidaAntes;
    const golpeTexto = golpe.etiqueta ? ` (${golpe.etiqueta})` : "";
    emitirEvento("recibido", {
        titulo: vidaAntes - despues > 0 ? `${nombre} recibe ${vidaAntes - despues} de daño` : `${nombre} recibe el golpe`,
        subtitulo: `${titulo}${golpeTexto} · de ${autor}`,
        lineas
    }, { instancia, personaje: nombre });
    actualizarTodo();
    return true;
}
// Modo máster: sus pop-ups también se pueden recibir, en el personaje que tenga en pantalla
// Con una mascota invocada, el jugador puede recibir un golpe en cada uno de sus dos personajes (como el máster)
setGolpesPropiosAplicables(() => MODO_MASTER || (!lectura && mascotaInvocada(duenoActual()) >= 0));

/* Comida o poción que te ofrece otro jugador (pop-up "oferta"): gasta la boca y avisa a toda la sala */
async function consumirOferta(datosObjeto, { autor, para, coger = false }) {
    if (coger) return cogerOfrecido(datosObjeto, { autor, para });
    // Modo máster: si va a otro de sus personajes, se le aplica a ese (gasta su boca) y se guarda en local
    if (!esElDeLaFicha(idDeInstancia(para))) {
        const resultado = conPersonajeDeInstancia(para, pj => consumirOfrecido(pj, datosObjeto));
        if (!resultado?.ok) {
            mostrarPopupInfo("No puede consumirlo", (resultado?.resumen ?? ["No se encuentra el personaje."]).map(escaparHtml));
            return false;
        }
        reproducir("click");
        const pj = leerPersonajeDeInstancia(para);
        emitirEvento("consumido", {
            titulo: `${String(pj.nombre ?? "").trim() || "Alguien"} consume ${resultado.objeto.nombre}`,
            subtitulo: `Ofrecida por ${autor}`,
            lineas: resultado.resumen
        });
        return true;
    }
    const { resultado, fallo } = await conEmbriaguez("objeto", () => consumirOfrecido(personaje, datosObjeto, gastarAccionesOConfirmar));
    actualizarTodo();
    if (fallo) return true; // la oferta se pierde: se la ha tirado por encima
    if (!resultado.ok) {
        mostrarPopupInfo("No puedes consumirlo", resultado.resumen.map(escaparHtml));
        return false;
    }
    reproducir("click");
    const nombre = String(personaje.nombre ?? "").trim() || "Alguien";
    emitirEvento("consumido", {
        titulo: `${nombre} consume ${resultado.objeto.nombre}`,
        subtitulo: `Ofrecida por ${autor}`,
        lineas: resultado.resumen
    });
    return true;
}
setConsumidorOferta(consumirOferta);

/* Aviso de daño recibido, compartido en la sala: "Kirito recibe 4 de daño" (PV perdidos) */
function emitirDannoRecibido(vidaAntes, subtitulo, lineas) {
    const nombre = String(personaje.nombre ?? "").trim() || "Tu personaje";
    const perdidos = vidaAntes - personaje.vida;
    emitirEvento("recibido", {
        titulo: perdidos > 0 ? `${nombre} recibe ${perdidos} de daño` : perdidos < 0 ? `${nombre} recupera ${-perdidos} PV` : `${nombre} recibe el golpe`,
        subtitulo,
        lineas
    });
}

function inicializarDanno() {
    const modalEl = document.getElementById("modalDanno");
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const subElemental = document.getElementById("dannoSubElemental");
    const cantidadesEl = document.getElementById("dannoCantidades");
    const preview = document.getElementById("previewDanno");

    // Icono y color de cada opción de tipo de daño
    modalEl.querySelectorAll(".opcion-danno").forEach(opcion => {
        const info = TIPOS_DANNO[opcion.querySelector("input").value];
        if (!info) return;
        opcion.setAttribute("style", estiloColor(info));
        opcion.insertAdjacentHTML("afterbegin", `<span class="opcion-icono">${iconoSao(info.icono)}</span>`);
    });

    // Una fila de cantidad por tipo final; solo se ven las de los tipos marcados
    cantidadesEl.innerHTML = ORDEN_DANNO.map(tipo => {
        const info = TIPOS_DANNO[tipo];
        return `
        <div class="fila-cantidad-danno" data-tipo="${tipo}" style="${estiloColor(info)}" hidden>
            <span class="opcion-icono">${iconoSao(info.icono)}</span>
            <label class="nombre-danno" for="cantidadDanno-${tipo}">${info.etiqueta}</label>
            <input type="number" class="cantidad-danno" id="cantidadDanno-${tipo}" placeholder="0" title="Un número negativo cura">
            ${tipo === "fisico" ? `<label class="danno-check"><input type="checkbox" id="checkIgnorarArmadura"> Ignorar armadura</label>` : ""}
        </div>`;
    }).join("");
    const checkIgnorar = document.getElementById("checkIgnorarArmadura");
    const fila = (tipo) => cantidadesEl.querySelector(`.fila-cantidad-danno[data-tipo="${tipo}"]`);
    const marcado = (nombre, valor) => Boolean(modalEl.querySelector(`input[name="${nombre}"][value="${valor}"]`)?.checked);

    /* Tipos finales marcados (los elementos solo si Elemental está marcado) */
    const tiposMarcados = () => ORDEN_DANNO.filter(tipo => ELEMENTOS_DANNO.includes(tipo)
        ? marcado("tipoDanno", "elemental") && marcado("elementoDanno", tipo)
        : marcado("tipoDanno", tipo));

    /* [{ tipo, cantidad }] de los tipos marcados con cantidad distinta de 0, en ORDEN_DANNO (negativa = cura) */
    const leerDannos = () => tiposMarcados()
        .map(tipo => ({ tipo, cantidad: parseInt(fila(tipo).querySelector(".cantidad-danno").value) || 0 }))
        .filter(danno => danno.cantidad !== 0);
    const soloCura = (dannos) => dannos.every(d => d.cantidad < 0);

    /* Aplica todos los daños y devuelve las líneas agrupadas por tipo. Un daño negativo escrito a mano cura esos PV
       hasta la Entereza, también a una pesadilla o con Anticuración (curarAMano de estados.js) */
    const aplicarTodos = (pj, dannos) => dannos.flatMap(({ tipo, cantidad }) => {
        const resumen = cantidad < 0 ? curarAMano(pj, -cantidad)
            : aplicarDanno(pj, cantidad, tipo, { ignorarArmadura: tipo === "fisico" && checkIgnorar.checked });
        return dannos.length > 1 ? [`<b>${TIPOS_DANNO[tipo].etiqueta} ${cantidad}</b>`, ...resumen] : resumen;
    });

    const pintarFilas = () => {
        subElemental.style.display = marcado("tipoDanno", "elemental") ? "" : "none";
        const marcados = tiposMarcados();
        ORDEN_DANNO.forEach(tipo => { fila(tipo).hidden = !marcados.includes(tipo); });
    };

    // La vista previa aplica los daños sobre una copia del personaje
    const actualizarPreview = () => {
        pintarFilas();
        const dannos = leerDannos();
        if (!dannos.length) {
            preview.innerHTML = `<li>${tiposMarcados().length ? "Sin daño" : "Marca al menos un tipo de daño"}</li>`;
            return;
        }
        const copia = new PJ();
        copia.cargarJSON(JSON.parse(personaje.toJSONString()));
        preview.innerHTML = aplicarTodos(copia, dannos)
            .map(linea => linea.startsWith("<b>") ? `<li class="preview-tipo">${linea}</li>` : `<li>${linea}</li>`).join("");
    };

    const enfocarPrimeraCantidad = () => {
        const input = cantidadesEl.querySelector(".fila-cantidad-danno:not([hidden]) .cantidad-danno");
        input?.focus();
        input?.select();
    };

    const aplicar = () => {
        const dannos = leerDannos();
        // En zona segura no se recibe daño, pero sí se puede curar a mano
        if (!dannos.length) return;
        if (!soloCura(dannos) && !puedeRecibirDanno(personaje)) {
            mostrarPopupInfo("No se puede", [escaparHtml(`${MOTIVOS_ZONA.danno}: solo se puede curar (cantidades negativas).`)]);
            return;
        }
        const vidaAntes = personaje.vida;
        // Se comparte en la sala: texto plano (las cabeceras <b>Tipo n</b> pasan a "Tipo n:")
        const resumen = aplicarTodos(personaje, dannos).map(linea => linea.replace(/^<b>(.*)<\/b>$/, "$1:"));
        personaje.ultimoGolpe = null; // daño a mano: no es de nadie
        modal.hide();
        golpeAlNpc = true; // un NPC que ya estaba a 0 vuelve a preguntar si se le derrota (sin atacante)
        actualizarTodo();
        const subtitulo = dannos.map(({ tipo, cantidad }) => `${TIPOS_DANNO[tipo].etiqueta} ${cantidad}`).join(" · ");
        emitirDannoRecibido(vidaAntes, subtitulo, resumen);
    };

    modalEl.addEventListener("change", (e) => {
        // Al marcar Elemental sin ningún elemento, se marca Fuego para no dejarlo vacío
        if (e.target.name === "tipoDanno" && e.target.value === "elemental" && e.target.checked
            && !modalEl.querySelector('input[name="elementoDanno"]:checked')) {
            modalEl.querySelector('input[name="elementoDanno"][value="fuego"]').checked = true;
        }
        actualizarPreview();
        // Al marcar un tipo, el foco va a su cantidad
        const tipo = e.target.name === "elementoDanno" ? e.target.value
            : e.target.name === "tipoDanno" && e.target.value === "elemental" ? tiposMarcados().find(t => ELEMENTOS_DANNO.includes(t))
            : e.target.name === "tipoDanno" ? e.target.value : null;
        if (tipo && e.target.checked) fila(tipo)?.querySelector(".cantidad-danno").focus();
    });
    modalEl.addEventListener("input", actualizarPreview);
    modalEl.addEventListener("shown.bs.modal", enfocarPrimeraCantidad);
    cantidadesEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target.classList.contains("cantidad-danno")) aplicar();
    });
    document.getElementById("btnAplicarDanno").addEventListener("click", aplicar);

    // Al abrir: solo Físico marcado y todas las cantidades vacías
    document.getElementById("btnRecibirDanno").addEventListener("click", () => {
        modalEl.querySelectorAll('input[name="tipoDanno"], input[name="elementoDanno"]').forEach(input => {
            input.checked = input.value === "fisico";
        });
        cantidadesEl.querySelectorAll(".cantidad-danno").forEach(input => { input.value = ""; });
        checkIgnorar.checked = false;
        actualizarPreview();
        modal.show();
    });
}

/* Menús desplegables SAO ____________________________________________________ */
// Filas con icono y texto que salen junto a un botón de la silueta, con la flecha apuntándole.
// Los usan la zona, el inventario y las opciones. Estilos: .menu-sao en secciones.css.

/* Duración de la animación de cierre: filas (0,1 s escalonadas + 0,14 s) y después la flecha */
const DURACION_CIERRE_MENU = 270;
const sinAnimacion = window.matchMedia("(prefers-reduced-motion: reduce)");

/**
 * Convierte un contenedor vacío en un menú desplegable del botón.
 * @param {object} config
 * @param {HTMLElement} config.boton  botón que lo abre y lo cierra
 * @param {HTMLElement} config.menu   contenedor (.menu-sao, hidden)
 * @param {() => Array<{clave, etiqueta, icono, activa?, submenu?}>} config.opciones  filas (se vuelven a leer al abrir y
 *   en actualizar). Una fila con submenu (() => filas) abre un menú secundario a su lado: la fila se queda dorada,
 *   las demás en gris y la flecha blanca pasa al secundario. Pulsar una gris vuelve al menú principal.
 * @param {(clave: string, menu) => void} config.alElegir  qué hacer al elegir una fila, también las de un submenú
 *   (el menú no se cierra solo)
 * @param {"menuitem"|"menuitemradio"} [config.rol]  menuitemradio si una fila es la activa (p. ej. la zona)
 * @returns {{ abrir, cerrar, actualizar }}
 */
function crearMenuSao({ boton, menu, opciones, alElegir, rol = "menuitem" }) {
    let temporizadorCierre = null;
    const cerrando = () => temporizadorCierre !== null;
    const filasDe = (contenedor) => [...contenedor.querySelectorAll(".opcion-menu-sao")];
    const filas = () => filasDe(menu);

    // Menú secundario: se crea al lado del principal (mismo contenedor, para colocarlo igual)
    const sub = document.createElement("div");
    sub.className = "menu-sao menu-sao-sub";
    sub.setAttribute("role", "menu");
    sub.hidden = true;
    menu.after(sub);
    let subClave = null;            // fila del principal cuyo submenú está abierto
    let temporizadorCierreSub = null;
    const opcionDe = (clave) => opciones().find(opcion => opcion.clave === clave);

    // Las filas solo se regeneran si cambia cuántas hay; si no, se actualizan en su sitio
    // (así una actualización a mitad de la animación no la reinicia)
    const pintarFilas = (contenedor, lista, rolFilas) => {
        if (filasDe(contenedor).length !== lista.length) {
            contenedor.innerHTML = lista.map(() => `
                <button type="button" class="opcion-menu-sao" role="${rolFilas}">
                    <span class="opcion-menu-sao-icono"></span>
                    <span class="opcion-menu-sao-nombre"></span>
                </button>`).join("");
        }
        lista.forEach((opcion, i) => {
            const fila = filasDe(contenedor)[i];
            fila.dataset.clave = opcion.clave;
            const icono = fila.querySelector(".opcion-menu-sao-icono");
            if (icono.dataset.icono !== opcion.icono) {
                icono.dataset.icono = opcion.icono;
                icono.innerHTML = iconoSao(opcion.icono);
            }
            fila.querySelector(".opcion-menu-sao-nombre").textContent = opcion.etiqueta;
            fila.classList.toggle("activa", Boolean(opcion.activa));
            fila.classList.toggle("con-submenu", Boolean(opcion.submenu));
            fila.classList.toggle("abierta", Boolean(opcion.submenu) && opcion.clave === subClave);
            if (opcion.submenu) {
                fila.setAttribute("aria-haspopup", "menu");
                fila.setAttribute("aria-expanded", String(opcion.clave === subClave));
            } else {
                fila.removeAttribute("aria-haspopup");
                fila.removeAttribute("aria-expanded");
            }
            if (rolFilas === "menuitemradio") fila.setAttribute("aria-checked", String(Boolean(opcion.activa)));
        });
    };

    const actualizar = () => {
        const lista = opciones();
        pintarFilas(menu, lista, rol);
        if (subClave === null) return;
        const padre = lista.find(opcion => opcion.clave === subClave);
        if (padre?.submenu) pintarFilas(sub, padre.submenu(), "menuitem");
        else cerrarSub({ sonido: false });
    };

    // Sale a la derecha del botón; si no cabe, a la izquierda
    const colocar = () => {
        const wrapper = boton.parentElement.getBoundingClientRect();
        const rect = boton.getBoundingClientRect();
        const separacion = 20; // deja sitio a la flecha
        menu.classList.remove("a-la-izquierda");
        menu.style.top = `${rect.top + rect.height / 2 - wrapper.top}px`;
        menu.style.left = `${rect.right + separacion - wrapper.left}px`;
        if (menu.getBoundingClientRect().right > document.documentElement.clientWidth - 8) {
            menu.classList.add("a-la-izquierda");
            menu.style.left = `${rect.left - separacion - wrapper.left - menu.offsetWidth}px`;
        }
    };

    /* Submenú: a la derecha de su fila (o a la izquierda del principal si este ya está a la izquierda);
       si no cabe en ningún lado (móvil), pegado al borde de la pantalla */
    const colocarSub = () => {
        const fila = filas().find(otra => otra.dataset.clave === subClave);
        if (!fila) return;
        const wrapper = boton.parentElement.getBoundingClientRect();
        const rectFila = fila.getBoundingClientRect();
        const rectMenu = menu.getBoundingClientRect();
        const separacion = 20;
        const ancho = document.documentElement.clientWidth;
        sub.classList.remove("a-la-izquierda");
        sub.style.top = `${rectFila.top + rectFila.height / 2 - wrapper.top}px`;
        let izquierda;
        if (menu.classList.contains("a-la-izquierda")) {
            sub.classList.add("a-la-izquierda");
            izquierda = rectMenu.left - separacion - sub.offsetWidth;
        } else {
            izquierda = rectFila.right + separacion;
        }
        izquierda = Math.min(Math.max(8, izquierda), ancho - 8 - sub.offsetWidth);
        sub.style.left = `${izquierda - wrapper.left}px`;
    };

    /* Fila señalada con el teclado (dorada): la marca .teclado solo la pone el teclado,
       así el foco que se da al abrir con el ratón no la pinta */
    const senalar = (fila, conTeclado, contenedor = menu) => {
        filasDe(contenedor).forEach(otra => otra.classList.toggle("teclado", conTeclado && otra === fila));
        fila?.focus();
    };

    const abrirSub = (clave, conTeclado = false) => {
        const padre = opcionDe(clave);
        if (!padre?.submenu) return;
        clearTimeout(temporizadorCierreSub);
        temporizadorCierreSub = null;
        sub.classList.remove("cerrando");
        const otroAbierto = subClave !== null;
        subClave = clave;
        sub.setAttribute("aria-label", padre.etiqueta);
        if (otroAbierto) sub.innerHTML = ""; // otro submenú: sus filas vuelven a entrar
        menu.classList.add("con-submenu");
        filas().forEach(fila => fila.classList.remove("teclado", "elegida"));
        pintarFilas(menu, opciones(), rol);
        pintarFilas(sub, padre.submenu(), "menuitem");
        sub.hidden = false;
        colocarSub();
        senalar(filasDe(sub).find(fila => fila.classList.contains("activa")) ?? filasDe(sub)[0], conTeclado, sub);
        reproducir("click"); // el sonido de menú es solo para el principal
        abrirCapa(sub, () => cerrarSub({ devolverFoco: true })); // atrás y Escape vuelven al principal
    };

    /* Vuelve al menú principal: las filas del submenú se van y el principal recupera sus colores.
       Suena el click (el sonido de cerrar menú solo suena al cerrar el principal) */
    const cerrarSub = ({ devolverFoco = false, sonido = true } = {}) => {
        if (subClave === null) return;
        const clave = subClave;
        subClave = null;
        cerrarCapa(sub);
        menu.classList.remove("con-submenu");
        pintarFilas(menu, opciones(), rol);
        if (devolverFoco) senalar(filas().find(fila => fila.dataset.clave === clave), true);
        if (sonido) reproducir("click");
        const ocultar = () => {
            temporizadorCierreSub = null;
            sub.classList.remove("cerrando");
            sub.hidden = true;
        };
        if (sinAnimacion.matches) return ocultar();
        sub.classList.add("cerrando");
        temporizadorCierreSub = setTimeout(ocultar, DURACION_CIERRE_MENU);
    };

    const abrir = (conTeclado = false) => {
        // Si se estaba cerrando, se interrumpe y vuelve a entrar
        clearTimeout(temporizadorCierre);
        temporizadorCierre = null;
        menu.classList.remove("cerrando");
        filas().forEach(fila => fila.classList.remove("elegida"));
        actualizar();
        menu.hidden = false;
        boton.setAttribute("aria-expanded", "true");
        colocar();
        senalar(filas().find(fila => fila.classList.contains("activa")) ?? filas()[0], conTeclado);
        reproducir("menuAbrir");
        abrirCapa(menu, () => cerrar()); // atrás y Escape lo cierran (ventanas.js)
    };

    /* Las filas desaparecen una a una (.cerrando) y el menú se oculta al terminar.
       sonido: false cuando lo que se elige ya suena (p. ej. abre una ventana). */
    const cerrar = ({ devolverFoco = false, sonido = true } = {}) => {
        if (menu.hidden || cerrando()) return;
        cerrarSub({ sonido: false });
        cerrarCapa(menu);
        boton.setAttribute("aria-expanded", "false");
        if (devolverFoco) boton.focus();
        if (sonido) reproducir("menuCerrar");
        const ocultar = () => {
            temporizadorCierre = null;
            menu.classList.remove("cerrando");
            menu.hidden = true;
        };
        if (sinAnimacion.matches) return ocultar();
        menu.classList.add("cerrando");
        temporizadorCierre = setTimeout(ocultar, DURACION_CIERRE_MENU);
    };

    const control = { abrir, cerrar, actualizar };

    boton.setAttribute("aria-haspopup", "menu");
    boton.setAttribute("aria-expanded", "false");
    boton.addEventListener("click", (e) => (menu.hidden || cerrando() ? abrir(e.detail === 0) : cerrar()));

    // La fila elegida se queda dorada mientras el menú se cierra; si el menú sigue abierto
    // (p. ej. silenciar), solo destella un momento
    const elegir = (fila) => {
        filasDe(fila.parentElement).forEach(otra => otra.classList.remove("elegida"));
        fila.classList.add("elegida");
        alElegir(fila.dataset.clave, control);
        if (!menu.hidden && !cerrando()) setTimeout(() => fila.classList.remove("elegida"), 180);
    };

    menu.addEventListener("click", (e) => {
        const fila = e.target.closest(".opcion-menu-sao");
        if (!fila) return;
        const clave = fila.dataset.clave;
        // Con un submenú abierto, el resto de filas están en gris: pulsar una vuelve al principal
        if (subClave !== null) {
            cerrarSub({ devolverFoco: e.detail === 0 });
            return;
        }
        if (opcionDe(clave)?.submenu) {
            abrirSub(clave, e.detail === 0);
            return;
        }
        elegir(fila);
    });

    sub.addEventListener("click", (e) => {
        const fila = e.target.closest(".opcion-menu-sao");
        if (fila) elegir(fila);
    });

    // Teclado: flechas para moverse, → abre el submenú y ← vuelve, Escape o Tab para cerrar
    const moverConFlechas = (e, contenedor) => {
        const lista = filasDe(contenedor);
        const actual = lista.indexOf(document.activeElement);
        const paso = e.key === "ArrowDown" ? 1 : -1;
        e.preventDefault();
        senalar(lista[(actual + paso + lista.length) % lista.length], true, contenedor);
    };

    menu.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            moverConFlechas(e, menu);
        } else if (e.key === "ArrowRight" && !menu.classList.contains("a-la-izquierda")
            || e.key === "ArrowLeft" && menu.classList.contains("a-la-izquierda")) {
            const clave = document.activeElement?.dataset?.clave;
            if (opcionDe(clave)?.submenu) {
                e.preventDefault();
                abrirSub(clave, true);
            }
        } else if (e.key === "Escape") {
            e.preventDefault();
            cerrar({ devolverFoco: true });
        } else if (e.key === "Tab") {
            cerrar();
        }
    });

    sub.addEventListener("keydown", (e) => {
        const volver = sub.classList.contains("a-la-izquierda") ? "ArrowRight" : "ArrowLeft";
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            moverConFlechas(e, sub);
        } else if (e.key === volver || e.key === "Escape") {
            e.preventDefault();
            cerrarSub({ devolverFoco: true });
        } else if (e.key === "Tab") {
            cerrar();
        }
    });

    // Clic fuera del menú (y de su submenú) lo cierra
    document.addEventListener("click", (e) => {
        if (!menu.hidden && !menu.contains(e.target) && !sub.contains(e.target) && !boton.contains(e.target)) cerrar();
    });
    window.addEventListener("resize", () => {
        if (menu.hidden) return;
        colocar();
        if (subClave !== null) colocarSub();
    });

    actualizar();
    return control;
}

/* Zona (reglas en zonas.js) _________________________________________________ */
const btnZona = document.getElementById("btnZona");
let menuZona = null;

function inicializarZona() {
    menuZona = crearMenuSao({
        boton: btnZona,
        menu: document.getElementById("menuZona"),
        rol: "menuitemradio",
        opciones: () => Object.entries(ZONAS).map(([clave, zona]) => ({
            clave, etiqueta: zona.etiqueta, icono: zona.icono, activa: clave === personaje.zona
        })),
        alElegir: (clave, menu) => {
            if (cambiarZona(personaje, clave)) reproducir("click");
            if (!viendoMascota()) moverMascotas(personaje, clave); // las mascotas van con su dueño
            menu.cerrar({ devolverFoco: true });
            actualizarTodo();
        }
    });
    actualizarZona();
}

/* Icono del botón, zona marcada en el menú y botones que dependen de la zona */
function actualizarZona() {
    const zona = ZONAS[personaje.zona] ?? ZONAS.noSegura;
    ponerIconoBoton(btnZona, zona.icono);
    btnZona.title = `${zona.etiqueta} (cambiar de zona)`;
    menuZona?.actualizar();

    const btnTurno = document.getElementById("btnIniciarTurno");
    const turno = BOTON_TURNO_POR_ZONA[personaje.zona] ?? BOTON_TURNO_POR_ZONA.noSegura;
    ponerIconoBoton(btnTurno, turno.icono);
    btnTurno.title = turno.ayuda;
    btnTurno.setAttribute("aria-label", turno.titulo);

    const btnDanno = document.getElementById("btnRecibirDanno");
    // En zona segura se abre igual para curar a mano (cantidad negativa)
    btnDanno.title = puedeRecibirDanno(personaje) ? "Recibir daño (negativo = curar)" : `${MOTIVOS_ZONA.danno}: solo curar (cantidad negativa)`;
}

/* Menú del inventario: inventario o baúl de la base ________________________ */
function inicializarMenuInventario() {
    const ventanas = { inventario: "modalInventario", cinturon: "modalCinturon", objetosClave: "modalObjetosClave", baul: "modalBaul", botin: "modalBotin", trueque: "modalTrueque" };
    // Solo con algún cinturón puesto (cinturon.js)
    const cinturon = () => {
        const huecos = huecosCinturon(personaje);
        return huecos.length ? [{ clave: "cinturon", etiqueta: `Cinturón (${huecos.filter(h => h.objeto).length}/${huecos.length})`, icono: "cinturon" }] : [];
    };
    const trueque = { clave: "trueque", etiqueta: "Trueque", icono: "trueque" };
    // Modo máster: mover objetos y artes entre varios personajes a la vez (interfazInventarioRapido.js; también en modo lectura)
    const rapido = () => (MODO_MASTER ? [{ clave: "inventarioRapido", etiqueta: "Inventario rápido", icono: "inventarioRapido" }] : []);
    // Modo máster: peticiones de creación de objetos sin resolver (interfazCreacion.js)
    const creaciones = () => [
        ...(MODO_MASTER && creacionesPendientes() ? [{ clave: "creaciones", etiqueta: `Creaciones pendientes (${creacionesPendientes()})`, icono: "material" }] : []),
        // Peticiones de magia sin resolver (interfazSacroMaster.js)
        ...(MODO_MASTER && hechizosPendientes() ? [{ clave: "magia", etiqueta: `Magia pendiente (${hechizosPendientes()})`, icono: "magia" }] : []),
        // Dar EXP, Cor, desbloqueos u objetos a los jugadores (interfazRecompensas.js; también en modo lectura)
        ...(MODO_MASTER ? [{ clave: "recompensas", etiqueta: "Recompensas", icono: "recompensa" }] : [])
    ];
    crearMenuSao({
        boton: document.getElementById("btnInventario"),
        menu: document.getElementById("menuInventario"),
        // Los NPC solo tienen inventario (sin límite)
        // (y el trueque, si el máster se lo ha permitido)
        opciones: () => personaje.esNpc ? [{ clave: "inventario", etiqueta: "Inventario", icono: "inventario" }, ...(personaje.permitirTrueque ? [trueque] : []), ...rapido(), ...creaciones()] : [
            { clave: "inventario", etiqueta: "Inventario", icono: "inventario" },
            ...cinturon(),
            { clave: "objetosClave", etiqueta: `Objetos clave (${personaje.objetosClave.length})`, icono: "llave" },
            { clave: "baul", etiqueta: "Baúl de la base", icono: "baul" },
            // Solo mientras haya botín de un NPC por recoger
            ...(personaje.botin?.length ? [{ clave: "botin", etiqueta: `Botín (${personaje.botin.length})`, icono: "cor" }] : []),
            trueque,
            ...rapido(),
            ...creaciones()
        ],
        alElegir: (clave, menu) => {
            // Al elegir solo suena el click: ni el cierre del menú ni la apertura de la ventana
            reproducir("click");
            menu.cerrar({ sonido: false });
            if (clave === "creaciones") return abrirCreacionesMaster();
            if (clave === "magia") return abrirHechizosMaster();
            if (clave === "recompensas") return abrirRecompensasMaster();
            if (clave === "inventarioRapido") return abrirInventarioRapido();
            const ventana = document.getElementById(ventanas[clave]);
            ventana.dataset.sinSonidoAbrir = "1";
            bootstrap.Modal.getOrCreateInstance(ventana).show();
        }
    });
}

/* Artes (reglas en artes.js) ________________________________________________
   El botón Artes abre un menú: artes equipadas (#modalArtesEquipadas, un hueco por ranura de memoria)
   o sin equipar (#modalArtesSinEquipar), como el inventario y el baúl.
   Las filas se regeneran solo si cambia su HTML (pintarLista); un listener delegado en cada lista. */

const listaArtesEquipadasEl = document.getElementById("listaArtesEquipadas");
const listaArtesSinEquiparEl = document.getElementById("listaArtesSinEquipar");
const listaOniricasEl = document.getElementById("listaOniricas");
const listaArtesPrestadasEl = document.getElementById("listaArtesPrestadas");

function inicializarArtes() {
    const ventanas = { equipadas: "modalArtesEquipadas", sinEquipar: "modalArtesSinEquipar" };
    crearMenuSao({
        boton: document.getElementById("btnArtes"),
        menu: document.getElementById("menuArtes"),
        // Los NPC no tienen artes sin equipar
        opciones: () => personaje.esNpc ? [{ clave: "equipadas", etiqueta: "Artes", icono: "artes" }] : [
            { clave: "equipadas", etiqueta: "Artes equipadas", icono: "artes" },
            { clave: "sinEquipar", etiqueta: "Artes sin equipar", icono: "artesSinEquipar" }
        ],
        alElegir: (clave, menu) => {
            // Como el inventario: al elegir solo suena el click
            reproducir("click");
            menu.cerrar({ sonido: false });
            const ventana = document.getElementById(ventanas[clave]);
            ventana.dataset.sinSonidoAbrir = "1";
            bootstrap.Modal.getOrCreateInstance(ventana).show();
        }
    });

    [listaArtesEquipadasEl, listaArtesSinEquiparEl, listaOniricasEl, listaArtesPrestadasEl].forEach(lista => lista.addEventListener("click", alPulsarArte));

    // Ordenar arrastrando. Las tres listas salen de personaje.artes: la posición en pantalla
    // se traduce a la del arte que ocupa ese sitio en su grupo (los huecos libres no cuentan)
    const ordenarArtes = (enGrupo) => (desde, hasta) => {
        const grupo = personaje.artes.map((arte, i) => (enGrupo(arte) ? i : -1)).filter(i => i >= 0);
        if (!grupo.length || !grupo.includes(desde)) return;
        const destino = grupo[Math.min(hasta, grupo.length - 1)];
        if (!moverEnLista(personaje.artes, desde, destino)) return;
        reproducir("click");
        actualizarTodo();
    };
    const arrastrable = (fila) => !fila.classList.contains("vacia");
    hacerOrdenable(listaArtesEquipadasEl, { sePuedeArrastrar: arrastrable, alSoltar: ordenarArtes(arte => arte.equipada && !arte.onirica) });
    hacerOrdenable(listaArtesSinEquiparEl, { alSoltar: ordenarArtes(arte => !arte.equipada && !arte.onirica) });
    hacerOrdenable(listaOniricasEl, { alSoltar: ordenarArtes(arte => arte.onirica) });
    // Habilidades oníricas (Underworld): se crean desde las artes equipadas, sin catálogo
    document.getElementById("btnCrearOnirica").addEventListener("click", (e) => {
        const motivo = motivoNoCrearOnirica(personaje);
        if (motivo) {
            mostrarPopupInfo("No se puede", [escaparHtml(motivo)]);
            return;
        }
        reproducir("click");
        abrirEditorOnirica(null, e.target.closest(".modal"));
    });
    inicializarDesbloqueos();

    // Tarjetas de "Artes pasivas" (columna derecha): clic o Enter/Espacio abre su detalle
    const abrirDetallePasiva = (e) => {
        const tarjeta = e.target.closest(".arte-pasiva");
        // Pasiva de un equipo: siempre activa
        if (tarjeta?.dataset.ranura) {
            const efecto = equipoDeRanura(personaje, tarjeta.dataset.ranura)?.efectos?.[Number(tarjeta.dataset.efecto)];
            if (!efecto) return;
            reproducir("click");
            mostrarDetalleArte(efecto);
            return;
        }
        const arte = tarjeta?.hasAttribute("data-prestada") ? artesPrestadas(personaje)[Number(tarjeta.dataset.index)] : personaje.artes[Number(tarjeta?.dataset.index)];
        // Las inactivas (requisitos sin cumplir) no abren notificación
        if (!arte || motivoInactiva(personaje, arte)) return;
        reproducir("click");
        mostrarDetalleArte(arte);
    };
    listaArtesPasivasEl.addEventListener("click", abrirDetallePasiva);
    listaArtesPasivasEl.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        abrirDetallePasiva(e);
    });
}

async function alPulsarArte(e) {
    const boton = e.target.closest("button[data-accion]");
    const fila = boton?.closest(".fila-objeto");
    // Las prestadas (compartir artes) solo se usan
    const arte = fila?.hasAttribute("data-prestada") ? artesPrestadas(personaje)[Number(fila.dataset.index)] : personaje.artes[Number(fila?.dataset.index)];
    if (!boton || boton.disabled || !arte) return;
    if (arte.prestada && boton.dataset.accion !== "usar") return;
    reproducir("click");
    switch (boton.dataset.accion) {
        case "alCatalogo":
            anadirArteAlCatalogo(arte);
            return;
        case "usar": {
            // Las artes que no gastan acciones (combo, uso "ninguna"...) no pasan por gastarAccionesOConfirmar:
            // la embriaguez se tira aparte, después de gastar los PA (se pierden, como las acciones de las demás)
            const sinAcciones = partesDeArte(personaje, arte).length === 0;
            const { resultado, fallo } = await conEmbriaguez("arte", () => {
                const usado = usarArte(personaje, arte, gastarAccionesOConfirmar);
                if (usado.ok && sinAcciones) fallaPorEmbriaguez(`Usar ${arte.nombre}`);
                return usado;
            });
            actualizarTodo();
            if (!fallo) mostrarPopupArte(arte, resultado);
            return;
        }
        case "equipar":
        case "desequipar": {
            if (fallaPorEmbriaguez(`${boton.dataset.accion === "equipar" ? "Equipar" : "Desequipar"} ${arte.nombre}`, "arte")) return;
            const resultado = (boton.dataset.accion === "equipar" ? equiparArte : desequiparArte)(personaje, arte);
            actualizarTodo();
            if (!resultado.ok) mostrarPopupInfo("No se puede", resultado.resumen.map(escaparHtml));
            return;
        }
        case "editar":
            abrirEditorArte(arte, boton.closest(".modal"));
            return;
        case "borrar": {
            const cosa = arte.onirica ? "la habilidad onírica" : "el arte";
            const ok = await confirmarSao({ titulo: "Borrar", texto: `¿Borrar ${cosa} ${arte.nombre}? No se puede deshacer.` });
            if (!ok || !personaje.artes.includes(arte)) return;
            personaje.artes.splice(personaje.artes.indexOf(arte), 1);
            personaje.calcularCaracteristicas();
            actualizarTodo();
            return;
        }
    }
}

/* Notificación al usar un arte: descripción, PA y, si hace daño, el daño (sin tirar dados) */
function mostrarPopupArte(arte, resultado, etiqueta = "Arte") {
    if (!resultado.ok) {
        mostrarPopupInfo(`No se puede usar ${escaparHtml(arte.nombre)}`, resultado.resumen.map(escaparHtml));
        return;
    }
    // resumen = [descripción, PA gastados, combo...]. Se comparte en la sala: texto plano (lo escapa el pintor)
    const [descripcion, ...extras] = resultado.resumen;
    const golpes = resultado.danno;
    // Apoyo del arte (apoyo.js): bloque que se aplica quien lo pulse
    const apoyo = arte.apoyo ? structuredClone(arte.apoyo) : undefined;
    if (!golpes) {
        emitirEvento("arte", { titulo: arte.nombre, subtitulo: etiqueta === "Arte" ? undefined : etiqueta, lineas: [descripcion, ...extras], apoyo });
        return;
    }
    // Hace daño: popup como el de las tiradas, sin dados (el arte no falla); un bloque por golpe
    mostrarPopupDanno({
        titulo: arte.nombre,
        subtitulo: [etiqueta, ...(golpes.length > 1 ? [`${golpes.length} golpes`] : []), ...extras].join(" · "),
        descripcion,
        golpes: structuredClone(golpes),
        apoyo
    });
}

/* Línea de lo que hace el arte: uso, coste y daño (activas) o modificadores (pasivas) */
function detalleArte(arte) {
    // Apoyo (apoyo.js): lo que se aplica quien pulse su pop-up
    const apoyo = arte.apoyo ? `Apoyo: ${describirApoyo(arte.apoyo, etiquetaAtributoApoyo)}` : "";
    const alBloquear = arte.alBloquear ? `Al bloquear (${arte.alBloquear.probabilidad} %)` : "";
    if (arte.tipo === "pasiva") return [textoModificadores(arte.modificadores), alBloquear, apoyo].filter(Boolean).join(" · ") || "Sin modificadores";
    const partes = [];
    const uso = arte.uso.tipo === "arma"
        ? arte.uso.armas.map(tipo => ARMAS[tipo]?.etiqueta ?? tipo).join(" o ") + (arte.uso.ambasManos ? " (las dos manos)" : "")
        : PARTES_USO_ARTE[arte.uso.parte];
    partes.push(arte.combo ? `Usa: ${uso} · combo (no gasta acción)` : `Usa: ${uso}`);
    if (arte.haceDanno) {
        const extra = arte.danno > 0 ? ` + ${arte.danno}` : "";
        if (arte.uso.tipo === "arma") partes.push(`Daño: arma + CaC${extra}`);
        else if (arte.danno > 0) partes.push(`Daño ${arte.danno}`);
        if (arte.golpes > 1) partes.push(`${arte.golpes} golpes`);
        if (arte.atraviesaArmadura) partes.push("Atraviesa armadura");
    }
    if (arte.imbloqueable) partes.push("No se puede bloquear");
    if (arte.bloqueaArte) partes.push("Bloquea artes");
    if (arte.devuelveDanno) partes.push("Devuelve el daño bloqueado");
    // El daño elemental y los efectos al acertar cuentan aunque no haga daño físico
    const elemental = textoElemental(arte.dannoElemental, "+");
    if (elemental) partes.push(elemental);
    const estados = describirEstadosAlAcertar(arte.estadosAlAcertar);
    if (estados) partes.push(`Al acertar: ${estados}`);
    if (arte.dado) partes.push(`Dado d${arte.dado.caras}`);
    if (apoyo) partes.push(apoyo);
    return partes.join(" · ");
}

/* Resumen de lo que hace una cara del dado de un arte (formulario de artes) */
function resumenCaraDado(cara) {
    const partes = [];
    if (cara.nombre) partes.push(cara.nombre);
    if (!cara.haceDanno) partes.push("Sin daño físico");
    else {
        if (cara.danno > 0) partes.push(`+${cara.danno}`);
        if (cara.golpes > 0) partes.push(`${cara.golpes} golpe${cara.golpes === 1 ? "" : "s"}`);
        if (cara.multBonoCaC > 1) partes.push(`CaC ×${cara.multBonoCaC}`);
        if (cara.atraviesaArmadura) partes.push("Atraviesa");
    }
    const elemental = textoElemental(cara.dannoElemental, "+");
    if (elemental) partes.push(elemental);
    if (cara.estadosAlAcertar.length) partes.push(`${cara.estadosAlAcertar.length} efecto${cara.estadosAlAcertar.length === 1 ? "" : "s"}`);
    if (cara.retirar) partes.push("Vuelve a tirar");
    if (cara.pa > 0) partes.push(`+${cara.pa} PA`);
    return partes.join(" · ") || "Como el arte";
}

/* Requisitos con ✓ / ✗; los alternativos van juntos ("Uno de: …") */
function requisitosArteHtml(arte) {
    const { obligatorios, alternativos } = estadoRequisitos(personaje, arte);
    const chip = ({ ok, texto }) => `<span class="req-arte ${ok ? "ok" : "no"}">${ok ? "✓" : "✗"} ${escaparHtml(texto)}</span>`;
    const partes = obligatorios.map(chip);
    if (alternativos.length) {
        const algunoOk = alternativos.some(r => r.ok);
        partes.push(`<span class="req-arte-grupo ${algunoOk ? "ok" : "no"}">Uno de: ${alternativos.map(chip).join("")}</span>`);
    }
    if (arte.notaRequisitos) partes.push(`<span class="req-arte nota" title="No se comprueba: lo valida el máster">${escaparHtml(arte.notaRequisitos)}</span>`);
    return partes.length ? `<div class="arte-requisitos">${partes.join("")}</div>` : "";
}

/**
 * Fila de un arte. En el catálogo (enCatalogo) solo tiene el botón Añadir; motivoAnadir lo bloquea
 * (ya la tiene o no quedan desbloqueos).
 */
function filaArte(arte, indice, { enCatalogo = false, motivoAnadir = null, autor = null, quitable = false, editable = false, piso = null } = {}) {
    const activa = arte.tipo === "activa";
    const inactiva = arte.equipada && motivoInactiva(personaje, arte);
    // piso: catálogo del máster (marca de piso de cada arte, pisoDeArte)
    const coste = [activa ? `${arte.costePA} PA` : "Pasiva",
        arte.onirica ? "Onírica" : arte.prestada ? "Sin memoria" : `${arte.ranuras} ranura${arte.ranuras === 1 ? "" : "s"}`,
        piso ? `Piso ${piso}` : null].filter(Boolean).join(" · ");

    let botones;
    if (arte.prestada) {
        // Prestada (compartir artes): solo se usa; no se edita, borra ni desequipa
        const motivoUsar = activa ? motivoNoUsarArte(personaje, arte) : null;
        botones = activa ? botonObjeto("usar", "usar", motivoUsar || `Usar (${arte.costePA} PA)`, Boolean(motivoUsar)) : "";
    } else if (arte.onirica) {
        // Onírica: siempre equipada (no se desequipa); se edita, se borra y, si es activa, se usa
        const motivoUsar = activa ? motivoNoUsarArte(personaje, arte) : null;
        botones = botonObjeto("editar", "editar", "Editar")
            + botonObjeto("borrar", "descartar", "Borrar")
            + (activa ? botonObjeto("usar", "usar", motivoUsar || `Usar (${arte.costePA} PA)`, Boolean(motivoUsar)) : "");
    } else if (enCatalogo) {
        const textoAnadir = objetivoCatalogo?.pj?.esNpc ? "Añadir (queda equipada)" : "Añadir a las artes sin equipar (gasta 1 desbloqueo de arte)";
        botones = (editable ? botonObjeto("editarSala", "editar", "Editar arte del catálogo") : "")
            + (quitable ? botonObjeto("quitarSala", "descartar", "Quitar del catálogo") : "")
            + botonObjeto("anadir", "artesSinEquipar", motivoAnadir || textoAnadir, Boolean(motivoAnadir));
    } else if (arte.equipada && personaje.esNpc) {
        const motivoUsar = activa ? motivoNoUsarArte(personaje, arte) : null;
        botones = botonObjeto("editar", "editar", "Editar")
            + botonObjeto("borrar", "descartar", "Borrar")
            + (activa ? botonObjeto("usar", "usar", motivoUsar || `Usar (${arte.costePA} PA)`, Boolean(motivoUsar)) : "");
    } else if (arte.equipada) {
        const motivoUsar = activa ? motivoNoUsarArte(personaje, arte) : null;
        const motivoGuardar = motivoNoDesequiparArte(personaje, arte);
        botones = botonObjeto("editar", "editar", "Editar")
            + botonObjeto("desequipar", "cancelar", motivoGuardar || "Desequipar", Boolean(motivoGuardar))
            + (activa ? botonObjeto("usar", "usar", motivoUsar || `Usar (${arte.costePA} PA)`, Boolean(motivoUsar)) : "");
    } else {
        const motivoEquipar = motivoNoEquiparArte(personaje, arte);
        botones = botonObjeto("editar", "editar", "Editar")
            + botonObjeto("borrar", "descartar", "Borrar")
            + botonObjeto("equipar", "artes", motivoEquipar || "Equipar", Boolean(motivoEquipar));
    }

    // Modo máster: añadirla al catálogo de la sala (también de la ficha de un jugador en modo lectura)
    if (MODO_MASTER && !arte.onirica && !arte.prestada && !enCatalogo) botones = botonAlCatalogo() + botones;

    // Equipada, ocupa tantos huecos como ranuras (grid-row: span N en la lista de equipadas)
    const huecos = arte.equipada && !arte.onirica && !arte.prestada && arte.ranuras > 1 ? ` style="--ranuras:${arte.ranuras}"` : "";
    const tipoTexto = `${arte.onirica ? "Onírica " : ""}${activa ? "activa" : "pasiva"}`;
    const icono = arte.onirica ? "onirica" : activa ? "arteActiva" : "artePasiva";
    return `<div class="fila-objeto fila-arte${inactiva ? " inactiva" : ""}" data-index="${indice}"${arte.prestada ? " data-prestada" : ""}${huecos}>
        <span class="objeto-icono" title="${tipoTexto[0].toUpperCase() + tipoTexto.slice(1)}">${iconoSao(icono)}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera">
                <span class="objeto-nombre">${escaparHtml(arte.nombre)}</span>
                <span class="objeto-cantidad">${coste}</span>
            </div>
            <div class="objeto-detalle">${escaparHtml(detalleArte(arte))}</div>
            ${autor ? `<div class="arte-autor">Compartida por ${escaparHtml(autor)}</div>` : ""}
            ${requisitosArteHtml(arte)}
            ${arte.descripcion ? `<div class="objeto-descripcion">${escaparHtml(arte.descripcion)}</div>` : ""}
            ${inactiva ? `<div class="arte-inactiva">Inactiva: ${escaparHtml(inactiva.replace(/^Requisitos no cumplidos: /, "falta "))}</div>` : ""}
        </div>
        <div class="objeto-acciones">${botones}</div>
    </div>`;
}

function actualizarArtes() {
    const conIndice = personaje.artes.map((arte, i) => ({ arte, i }));
    const oniricas = conIndice.filter(({ arte }) => arte.onirica);
    const equipadas = conIndice.filter(({ arte }) => arte.equipada && !arte.onirica);
    const sinEquipar = conIndice.filter(({ arte }) => !arte.equipada && !arte.onirica);

    // Habilidades oníricas: solo con Underworld o en una pesadilla (si no, se guardan pero no se ven)
    const conUnderworld = puedeTenerOniricas(personaje);
    document.getElementById("bloqueOniricas").hidden = !conUnderworld;
    document.getElementById("btnCrearOnirica").hidden = !conUnderworld;
    pintarLista(listaOniricasEl, !conUnderworld ? "" : oniricas.length
        ? oniricas.map(({ arte, i }) => filaArte(arte, i)).join("")
        : `<p class="lista-vacia">Sin habilidades oníricas. Créalas con el botón de arriba: no ocupan memoria ni gastan desbloqueos.</p>`);

    // Equipadas: las artes y después un hueco libre por cada ranura de memoria que quede
    const usadas = ranurasUsadas(personaje);
    // Un NPC no tiene memoria de artes: sin huecos libres
    const libres = personaje.esNpc ? 0 : Math.max(0, personaje.espaciosArte - usadas);
    const huecos = Array.from({ length: libres }, () => `<div class="fila-objeto vacia"><span class="objeto-hueco">Hueco libre</span></div>`);
    const filasEquipadas = [...equipadas.map(({ arte, i }) => filaArte(arte, i)), ...huecos];
    pintarLista(listaArtesEquipadasEl, filasEquipadas.length ? filasEquipadas.join("")
        : personaje.esNpc ? `<p class="lista-vacia">Sin artes. Añádelas del catálogo o créalas con los botones de arriba.</p>`
        : `<p class="lista-vacia">Sin memoria de artes: se consigue a partir del nivel 16.</p>`);

    // Artes de un compañero (compartir artes): no ocupan memoria
    const prestadas = artesPrestadas(personaje);
    document.getElementById("bloquePrestadas").hidden = !prestadas.length;
    document.getElementById("duenoArtesPrestadas").textContent = duenoPrestadas(personaje)?.nombre || "tu compañero";
    pintarLista(listaArtesPrestadasEl, prestadas.map((arte, i) => filaArte(arte, i)).join(""));

    pintarLista(listaArtesSinEquiparEl, sinEquipar.length
        ? sinEquipar.map(({ arte, i }) => filaArte(arte, i)).join("")
        : `<p class="lista-vacia">No tienes artes sin equipar.</p>`);

    document.getElementById("memoriaArtes").textContent = personaje.esNpc ? `(${equipadas.length})` : `(${usadas} / ${personaje.espaciosArte})`;
    document.getElementById("modalArtesEquipadasLabel").firstChild.textContent = personaje.esNpc ? "Artes " : "Artes equipadas ";
    document.getElementById("contadorArtesSinEquipar").textContent = `(${sinEquipar.length})`;

    // Desbloqueos de arte: total y botón de crear (crear gasta uno)
    document.getElementById("cantidadDesbloqueos").textContent = desbloqueosDisponibles(personaje);
    const botonCrear = document.getElementById("btnAbrirCrearArte");
    const sinDesbloqueos = motivoNoConseguirArte(personaje);
    botonCrear.disabled = Boolean(sinDesbloqueos);
    botonCrear.title = sinDesbloqueos || "Crear un arte nueva (gasta 1 desbloqueo de arte)";

    // Avisos: memoria superada (no debería verse: comprobarMemoriaArtes desequipa antes) y zona
    const fueraDeZona = esZonaSegura(personaje) ? "" : MOTIVOS_ZONA.artes + ".";
    const exceso = usadas > personaje.espaciosArte
        ? `Las artes equipadas ocupan ${usadas} de memoria y solo tienes ${personaje.espaciosArte}.` : "";
    pintarAviso("avisoArtesEquipadas", [exceso, fueraDeZona]);
    pintarAviso("avisoArtesSinEquipar", [fueraDeZona]);
}

/* Desbloqueos de arte: añadir o quitar la cantidad del campo (como el Cor) */
function inicializarDesbloqueos() {
    document.querySelector(".barra-desbloqueos .cor-icono").innerHTML = iconoSao("desbloqueo");
    document.getElementById("btnAnadirDesbloqueos").innerHTML = iconoSao("desbloqueoMas");
    document.getElementById("btnQuitarDesbloqueos").innerHTML = iconoSao("desbloqueoMenos");
    const input = document.getElementById("inputDesbloqueos");
    const operar = (operacion) => {
        reproducir("click");
        const resultado = operacion(personaje, input.value);
        if (!resultado.ok) mostrarPopupInfo("Desbloqueos de arte", resultado.resumen.map(escaparHtml));
        actualizarTodo();
    };
    document.getElementById("btnAnadirDesbloqueos").addEventListener("click", () => operar(anadirDesbloqueos));
    document.getElementById("btnQuitarDesbloqueos").addEventListener("click", () => operar(quitarDesbloqueos));
}

/* Al subir de nivel se avisa si se consigue un desbloqueo de arte natural.
   null = aún no se conoce (al cargar una ficha se vuelve a null para no avisar). */
let desbloqueosNaturalesVistos = null;

function comprobarDesbloqueosNaturales() {
    const naturales = desbloqueosNaturales(personaje.nivel);
    if (desbloqueosNaturalesVistos !== null && naturales > desbloqueosNaturalesVistos) {
        const nuevos = naturales - desbloqueosNaturalesVistos;
        mostrarPopupInfo("Desbloqueo de arte", [
            `Nivel ${personaje.nivel}: +${nuevos} desbloqueo${nuevos === 1 ? "" : "s"} de arte.`,
            `Disponibles: ${desbloqueosDisponibles(personaje)}. Úsalos en Artes sin equipar (catálogo o crear arte).`
        ]);
    }
    desbloqueosNaturalesVistos = naturales;
}

/* Notificación de un arte pasiva: solo sus modificadores (si tiene) y su descripción. Se comparte en la sala */
function mostrarDetalleArte(arte) {
    const lineas = [];
    const modificadores = textoModificadores(arte.modificadores);
    if (modificadores) lineas.push(modificadores);
    if (arte.descripcion) lineas.push(arte.descripcion);
    // Apoyo de la pasiva: quien lo pulse se lo aplica (p. ej. un aura)
    emitirEvento("pasiva", { titulo: arte.nombre, lineas, apoyo: arte.apoyo ? structuredClone(arte.apoyo) : undefined });
}

/* Si se pierde memoria de artes (baja Cultura, nivel...), se desequipan las últimas equipadas y se avisa */
function comprobarMemoriaArtes() {
    const desequipadas = ajustarMemoriaArtes(personaje);
    if (!desequipadas.length) return;
    mostrarPopupInfo("Memoria de artes insuficiente", [
        `Tienes ${personaje.espaciosArte} de memoria de artes. Se ha${desequipadas.length === 1 ? "" : "n"} desequipado:`,
        ...desequipadas.map(arte => `<b>${escaparHtml(arte.nombre)}</b> (${arte.ranuras} ranura${arte.ranuras === 1 ? "" : "s"})`),
        desequipadas.length === 1 ? "Está en las artes sin equipar." : "Están en las artes sin equipar."
    ]);
}

/* Apartado "Artes pasivas" (columna derecha, bajo Modificadores): las pasivas equipadas con lo que
   modifican y su descripción. Las inactivas (requisitos sin cumplir) salen atenuadas con el motivo. */
const listaArtesPasivasEl = document.getElementById("listaArtesPasivas");

function actualizarArtesPasivas() {
    // Las oníricas solo salen con Underworld
    const pasivas = [...personaje.artes
        .map((arte, indice) => ({ arte, indice }))
        .filter(({ arte }) => arte.equipada && arte.tipo === "pasiva" && (!arte.onirica || puedeTenerOniricas(personaje))),
        // Las de un compañero (compartir artes), con una etiqueta de quién son
        ...artesPrestadas(personaje).map((arte, indice) => ({ arte, indice })).filter(({ arte }) => arte.tipo === "pasiva")];
    const dueno = duenoPrestadas(personaje)?.nombre || "tu compañero";
    // Las pasivas del equipo puesto también (siempre activas mientras se lleva)
    const deEquipo = pasivasDeEquipo(personaje);
    const visible = pasivas.length + deEquipo.length > 0;
    document.getElementById("tituloArtesPasivas").style.display = visible ? "" : "none";
    listaArtesPasivasEl.style.display = visible ? "" : "none";

    const chips = (mods) => mods.map(mod => {
        const numero = Number(mod.numero) || 0;
        return `<span class="chip-mod-pasiva ${numero < 0 ? "negativo" : "positivo"}">${escaparHtml(textoModificador(mod))}</span>`;
    }).join("");
    const htmlEquipo = deEquipo.map(({ ranura, equipo, efecto }) => {
        const indiceEfecto = equipo.efectos.indexOf(efecto);
        const modificadores = chips(efecto.modificadores);
        return `<div class="arte-pasiva de-equipo" data-ranura="${ranura}" data-efecto="${indiceEfecto}" role="button" tabindex="0"
            title="Ver detalle" aria-label="${escaparHtml(efecto.nombre)}: ver detalle">
            <div class="arte-pasiva-cabecera">
                <span class="arte-pasiva-icono">${iconoSao("artePasiva")}</span>
                <span class="arte-pasiva-nombre">${escaparHtml(efecto.nombre)}</span>
                <span class="arte-pasiva-estado" title="Efecto de equipo">${escaparHtml(equipo.nombre?.trim() || "Equipo")}</span>
            </div>
            ${modificadores ? `<div class="arte-pasiva-mods">${modificadores}</div>` : ""}
            ${efecto.descripcion ? `<div class="arte-pasiva-descripcion">${escaparHtml(efecto.descripcion)}</div>` : ""}
        </div>`;
    }).join("");

    pintarLista(listaArtesPasivasEl, htmlEquipo + pasivas.map(({ arte, indice }) => {
        const motivo = motivoInactiva(personaje, arte);
        const modificadores = arte.modificadores.map(mod => {
            const numero = Number(mod.numero) || 0;
            return `<span class="chip-mod-pasiva ${numero < 0 ? "negativo" : "positivo"}">${escaparHtml(textoModificador(mod))}</span>`;
        }).join("");
        // Activa: al pulsarla se abre su notificación (mostrarDetalleArte). Inactiva: no se puede pulsar
        const pulsable = motivo ? "" : ` role="button" tabindex="0" title="Ver detalle" aria-label="${escaparHtml(arte.nombre)}: ver detalle"`;
        return `<div class="arte-pasiva${motivo ? " inactiva" : ""}" data-index="${indice}"${arte.prestada ? " data-prestada" : ""}${pulsable}>
            <div class="arte-pasiva-cabecera">
                <span class="arte-pasiva-icono">${iconoSao(arte.onirica ? "onirica" : "artePasiva")}</span>
                <span class="arte-pasiva-nombre">${escaparHtml(arte.nombre)}</span>
                ${arte.prestada ? `<span class="arte-pasiva-estado" title="Arte de ${escaparHtml(dueno)} (compartir artes)">De ${escaparHtml(dueno)}</span>` : ""}
                ${motivo ? `<span class="arte-pasiva-estado" title="${escaparHtml(motivo)}">Inactiva</span>`
                    : arte.onirica ? `<span class="arte-pasiva-estado" title="Habilidad onírica">Onírica</span>` : ""}
            </div>
            ${modificadores ? `<div class="arte-pasiva-mods">${modificadores}</div>` : ""}
            ${arte.descripcion ? `<div class="arte-pasiva-descripcion">${escaparHtml(arte.descripcion)}</div>` : ""}
            ${motivo ? `<div class="arte-pasiva-motivo">${escaparHtml(motivo)}</div>` : ""}
        </div>`;
    }).join(""));
}

function pintarAviso(id, textos) {
    const aviso = document.getElementById(id);
    const texto = textos.filter(Boolean).join(" ");
    aviso.textContent = texto;
    aviso.hidden = !texto;
}

/**
 * Ventana que se abre desde otra (p. ej. crear arte desde las artes sin equipar): oculta la de origen
 * y vuelve a ella al cerrarse, sin los sonidos de abrir y cerrar (es un cambio de ventana).
 */
/* ¿La ventana se acaba de ocultar para abrir una hija suya? (consume la marca) */
function seVaAUnaHija(modalEl) {
    if (!modalEl.dataset.haciaHija) return false;
    delete modalEl.dataset.haciaHija;
    return true;
}

function crearVentanaHija(modalEl) {
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    let origen = null;
    modalEl.addEventListener("hide.bs.modal", () => {
        if (origen) modalEl.dataset.sinSonidoCerrar = "1";
    });
    modalEl.addEventListener("hidden.bs.modal", () => {
        if (seVaAUnaHija(modalEl) || !origen) return;
        const anterior = origen;
        origen = null;
        anterior.dataset.sinSonidoAbrir = "1";
        bootstrap.Modal.getOrCreateInstance(anterior).show();
    });
    return {
        abrirDesde(ventanaOrigen) {
            // Sin ventana de origen (p. ej. desde una tarjeta de la ficha): se abre sin más
            if (!ventanaOrigen) {
                origen = null;
                modal.show();
                return;
            }
            origen = ventanaOrigen;
            // La de origen se oculta para abrir esta, no se cierra: no debe volver a la suya
            ventanaOrigen.dataset.haciaHija = "1";
            ventanaOrigen.addEventListener("hidden.bs.modal", () => {
                delete ventanaOrigen.dataset.haciaHija; // por si la de origen no la consulta
                modal.show();
            }, { once: true });
            ventanaOrigen.dataset.sinSonidoCerrar = "1";
            modalEl.dataset.sinSonidoAbrir = "1";
            bootstrap.Modal.getOrCreateInstance(ventanaOrigen).hide();
        },
        cerrar: () => modal.hide()
    };
}

/* Confirmación SAO (#modalConfirmar), en lugar de confirm() ____________________
   Si hay otra ventana abierta, se oculta mientras se pregunta y se vuelve a ella. */
let ventanaConfirmar = null;
let resolverConfirmar = null;

function inicializarConfirmar() {
    const modalEl = document.getElementById("modalConfirmar");
    ventanaConfirmar = crearVentanaHija(modalEl);
    let aceptado = false;
    modalEl.addEventListener("show.bs.modal", () => { aceptado = false; });
    document.getElementById("btnAceptarConfirmar").addEventListener("click", () => {
        aceptado = true;
        reproducir("click");
        ventanaConfirmar.cerrar();
    });
    // Se responde al terminar de cerrarse (después de que crearVentanaHija vuelva a la ventana de origen)
    modalEl.addEventListener("hidden.bs.modal", () => {
        const resolver = resolverConfirmar;
        resolverConfirmar = null;
        resolver?.(aceptado);
    });
}

/**
 * Pregunta sí / no con una ventana SAO.
 * @returns {Promise<boolean>} true si se acepta
 */
function confirmarSao({ titulo = "Confirmar", texto, lineas = [] }) {
    const modalEl = document.getElementById("modalConfirmar");
    resolverConfirmar?.(false); // una pregunta anterior sin responder cuenta como cancelada
    document.getElementById("modalConfirmarLabel").textContent = titulo;
    document.getElementById("textoConfirmar").textContent = texto;
    // lineas: lista debajo del texto (p. ej. lo que se borra al salir de una sala de prueba), texto plano
    const lista = document.getElementById("listaConfirmar");
    lista.hidden = !lineas.length;
    lista.innerHTML = lineas.map(l => `<li>${escaparHtml(l)}</li>`).join("");
    return new Promise(resolve => {
        resolverConfirmar = resolve;
        const origen = document.querySelector(".modal.show");
        if (origen && origen !== modalEl) ventanaConfirmar.abrirDesde(origen);
        else bootstrap.Modal.getOrCreateInstance(modalEl).show();
    });
}

/** Como confirmarSao, pero espera a que la ventana de origen termine de volver: Bootstrap ignora hide() mientras se abre,
 *  y quien pregunta puede querer cerrarla después (el tope es por si no vuelve) */
async function confirmarSaoYVolver(pregunta) {
    const origen = document.querySelector(".modal.show");
    const ok = await confirmarSao(pregunta);
    if (origen) await new Promise(resolve => {
        origen.addEventListener("shown.bs.modal", resolve, { once: true });
        setTimeout(resolve, 1000);
    });
    return ok;
}

/* Crear o editar un arte ______________________________________________________ */

/** Abre el formulario para editar un arte (o para crear una si arte es null); se asigna en inicializarFormularioArte.
 *  opciones (perfil del máster): { pj, alTerminar, libre (crear no gasta desbloqueo) } */
let abrirEditorArte = () => {};
/** Abre el mismo formulario para un efecto de equipo (efecto o null, ventana de origen, alGuardar(efecto)) */
let abrirEditorEfecto = () => {};
/** Abre el mismo formulario para una habilidad onírica (arte o null para crear, ventana de origen) */
let abrirEditorOnirica = () => {};
/** Editar un arte compartida del catálogo de la sala (entrada de artesSala, ventana de origen); en inicializarCrearArte */
let abrirEditorArteSala = () => {};

const ETIQUETAS_TIPO_REQUISITO = {
    nivel: "Nivel", caracteristica: "Característica", habilidad: "Habilidad",
    armadura: "Armadura", arma: "Arma", escudo: "Escudo", profesion: "Profesión"
};
/* Tipos que se pueden elegir en cada requisito de equipo */
const TIPOS_ARMA_ATAQUE = [...TIPOS_ARMA_CAC, ...TIPOS_INSTRUMENTO]; // las artes no usan armas de fuego; sí los instrumentos
const OPCIONES_TIPOS_REQUISITO = {
    armadura: Object.entries(ETIQUETAS_TIPO_ARMADURA),
    arma: TIPOS_ARMA_ATAQUE.map(tipo => [tipo, ARMAS[tipo].etiqueta]),
    escudo: TIPOS_ESCUDO.map(tipo => [tipo, ARMAS[tipo].etiqueta]),
    profesion: Object.entries(ETIQUETAS_PROFESION_ARTE)
};
const REQUISITO_POR_DEFECTO = {
    nivel: { valor: 16 },
    caracteristica: { clave: "fortaleza", valor: 5 },
    habilidad: { clave: "combate", valor: 10 },
    armadura: { tipos: ["ligera"] },
    arma: { tipos: ["espada"], ambasManos: false },
    escudo: { tipos: ["escudo"] },
    profesion: { tipos: ["herrero"] }
};

/* Casillas para elegir varios tipos (armas, armaduras...) */
function casillasTipos(opciones, elegidos, clase) {
    return opciones.map(([valor, etiqueta]) =>
        `<label class="casilla-tipo"><input type="checkbox" class="${clase}" value="${valor}" ${elegidos.includes(valor) ? "checked" : ""}> ${escaparHtml(etiqueta)}</label>`
    ).join("");
}

function filaRequisitoArte(req, i) {
    const opciones = (lista, elegido) => Object.entries(lista)
        .map(([valor, etiqueta]) => `<option value="${valor}" ${valor === elegido ? "selected" : ""}>${etiqueta}</option>`).join("");
    let campos = "";
    if (req.tipo === "nivel") {
        campos = `<input type="number" class="req-valor" min="1" value="${req.valor}" aria-label="Nivel mínimo">`;
    } else if (req.tipo === "caracteristica" || req.tipo === "habilidad") {
        const lista = req.tipo === "caracteristica" ? ETIQUETAS_CARACTERISTICA : ETIQUETAS_HABILIDAD;
        campos = `<select class="req-clave" aria-label="Cuál">${opciones(lista, req.clave)}</select>
            <input type="number" class="req-valor" min="0" ${req.clave === "aguante" ? 'step="0.5" data-decimal' : 'step="1"'} value="${req.valor}" aria-label="Mínimo">`;
    } else {
        campos = `<span class="casillas-tipos">${casillasTipos(OPCIONES_TIPOS_REQUISITO[req.tipo], req.tipos, "req-tipos")}</span>`;
        if (req.tipo === "arma") {
            campos += `<label class="casilla-tipo"><input type="checkbox" class="req-ambas" ${req.ambasManos ? "checked" : ""}> En las dos manos</label>`;
        }
    }
    return `<li class="requisito-arte" data-index="${i}">
        <select class="req-tipo" aria-label="Tipo de requisito">${opciones(ETIQUETAS_TIPO_REQUISITO, req.tipo)}</select>
        ${campos}
        <label class="casilla-tipo" title="Basta con cumplir uno de los alternativos"><input type="checkbox" class="req-alternativo" ${req.alternativo ? "checked" : ""}> Alternativo</label>
        <button type="button" class="btn-objeto quitar-mod" title="Eliminar requisito" aria-label="Eliminar requisito">${iconoSao("descartar")}</button>
    </li>`;
}

/* Lee una fila de requisito del formulario */
function leerFilaRequisito(fila) {
    const tipo = fila.querySelector(".req-tipo").value;
    const req = { tipo, alternativo: fila.querySelector(".req-alternativo").checked };
    const clave = fila.querySelector(".req-clave");
    const valor = fila.querySelector(".req-valor");
    if (clave) req.clave = clave.value;
    if (valor) req.valor = Number(valor.value) || 0;
    if (fila.querySelector(".req-tipos")) req.tipos = [...fila.querySelectorAll(".req-tipos:checked")].map(c => c.value);
    if (tipo === "arma") req.ambasManos = fila.querySelector(".req-ambas")?.checked ?? false;
    return req;
}

function inicializarFormularioArte() {
    const modalEl = document.getElementById("modalCrearArte");
    const ventana = crearVentanaHija(modalEl);
    const campo = (id) => document.getElementById(id);
    // Marca de ventana del máster (funciona en modo lectura): solo mientras edita un efecto de un objeto abierto desde
    // una ventana del máster; se quita al cerrar
    const ventanaArteMaster = (si) => modalEl.classList.toggle("ventana-master", si);
    modalEl.addEventListener("hidden.bs.modal", () => ventanaArteMaster(false));
    const listaRequisitos = campo("listaRequisitosArte");
    const listaMods = campo("listaModsArte");
    const aviso = campo("avisoCrearArte");
    let requisitos = [];
    let mods = [];
    /* Estados que provoca cada golpe al acertar */
    const editorEstados = crearEditorEstadosAlAcertar(campo("detallesEstadosArte"));
    /* Apoyo que se aplica quien pulse el pop-up del arte (apoyo.js) */
    const editorApoyo = crearEditorApoyo(campo("detallesApoyoArte"));
    /* Dado (arte.dado): una ranura desplegable por cara, cada una con su editor de efectos al acertar */
    const listaCaras = campo("listaCarasDado");
    let carasDado = [];
    let editoresCaras = [];
    const carasLeidas = () => carasDado.map((cara, i) => cargarCaraDado({ ...cara, estadosAlAcertar: editoresCaras[i]?.leer() ?? cara.estadosAlAcertar }));
    const htmlCaraDado = (cara, i, abierta) => {
        const sinDanno = cara.haceDanno ? "" : "disabled";
        const ranura = (icono, etiqueta, control, titulo = "") => `<div class="ranura"${titulo ? ` title="${titulo}"` : ""}>
                <span class="ranura-icono" data-icono="${icono}"></span><label class="ranura-etiqueta">${etiqueta}</label>${control}</div>`;
        return `<details class="ranura-desplegable cara-dado" data-index="${i}"${abierta ? " open" : ""}>
            <summary><span class="ranura-icono" data-icono="dado"></span><span class="ranura-etiqueta">Cara ${i + 1}</span><span class="ranura-resumen">${escaparHtml(resumenCaraDado(cara))}</span></summary>
            <div class="ranura-cuerpo">
                ${ranura("editar", "Nombre", `<input type="text" data-cara="nombre" maxlength="60" value="${escaparHtml(cara.nombre)}">`)}
                <div class="ranura ranura-alta"><span class="ranura-icono" data-icono="diario"></span>
                    <label class="ranura-etiqueta">Descripción (sale en la notificación)</label>
                    <textarea data-cara="descripcion" rows="2">${escaparHtml(cara.descripcion)}</textarea></div>
                <div class="ranuras-dobles ranuras-triples">
                    ${ranura("fisico", "Hace daño", `<input type="checkbox" data-cara="haceDanno" ${cara.haceDanno ? "checked" : ""}>`, "Sin daño físico, la cara puede hacer daño elemental y efectos al acertar")}
                    ${ranura("fisico", "Daño extra", `<input type="number" data-cara="danno" min="0" value="${cara.danno}" ${sinDanno}>`, "Se suma al daño del arte")}
                    ${ranura("espada", "Golpes", `<input type="number" data-cara="golpes" min="0" value="${cara.golpes}" ${sinDanno}>`, "0 = los del arte")}
                </div>
                <div class="ranuras-dobles">
                    ${ranura("fisico", "Bonif. CaC ×", `<input type="number" data-cara="multBonoCaC" min="1" max="${MAX_MULT_BONO_CAC}" value="${cara.multBonoCaC}" ${sinDanno}>`, "Veces que se suma el bonificador CaC (con arma)")}
                    ${ranura("artes", "PA ganados", `<input type="number" data-cara="pa" min="0" value="${cara.pa}">`, "PA que recupera al salir esta cara")}
                </div>
                <div class="ranuras-dobles">
                    ${ranura("armadura", "Atraviesa armadura", `<input type="checkbox" data-cara="atraviesaArmadura" ${cara.atraviesaArmadura ? "checked" : ""} ${sinDanno}>`)}
                    ${ranura("dado", "Vuelve a tirar", `<input type="checkbox" data-cara="retirar" ${cara.retirar ? "checked" : ""}>`, `Se tira otra vez el dado (como mucho ${MAX_RETIRADAS_DADO_ARTE} veces seguidas); los PA de esta cara se ganan igual`)}
                </div>
                <details class="ranura-desplegable"${ELEMENTOS.some(e => cara.dannoElemental?.[e] > 0) ? " open" : ""}>
                    <summary><span class="ranura-icono" data-icono="elemental"></span><span class="ranura-etiqueta">Daño elemental</span><span class="ranura-resumen">${escaparHtml(textoElemental(cara.dannoElemental, "+") || "Ninguno")}</span></summary>
                    <div class="ranura-cuerpo"><div class="valores-elementales">${ELEMENTOS.map(e => campoElemental("dannoElemental", e)).join("")}</div></div>
                </details>
                <details class="ranura-desplegable estados-cara">
                    <summary><span class="ranura-icono" data-icono="veneno"></span><span class="ranura-etiqueta">Efectos al acertar</span><span class="ranura-resumen"></span></summary>
                    <div class="ranura-cuerpo editor-estados-acertar"></div>
                </details>
            </div>
        </details>`;
    };
    const pintarCarasDado = () => {
        carasDado = carasLeidas();
        const abiertas = new Set([...listaCaras.querySelectorAll(":scope > .cara-dado[open]")].map(d => Number(d.dataset.index)));
        listaCaras.innerHTML = carasDado.map((cara, i) => htmlCaraDado(cara, i, abiertas.has(i))).join("");
        editoresCaras = carasDado.map((cara, i) => {
            const fila = listaCaras.querySelector(`:scope > .cara-dado[data-index="${i}"]`);
            fila.querySelectorAll("input[data-elemento]").forEach(input => { input.value = cara.dannoElemental?.[input.dataset.elemento] || 0; });
            marcarElementalesActivos(fila);
            const editor = crearEditorEstadosAlAcertar(fila.querySelector(".estados-cara"));
            editor.rellenar(cara.estadosAlAcertar);
            return editor;
        });
        actualizarCamposDado();
    };
    /* Número de caras y si tira dado: la lista se ajusta (sin perder lo escrito en las que quedan) */
    const actualizarCamposDado = () => {
        const conDado = campo("arteConDado").checked;
        campo("arteDadoCaras").disabled = !conDado;
        listaCaras.hidden = !conDado;
    };
    const ajustarCarasDado = () => {
        const n = Math.min(MAX_CARAS_DADO_ARTE, Math.max(MIN_CARAS_DADO_ARTE, parseInt(campo("arteDadoCaras").value) || MIN_CARAS_DADO_ARTE));
        carasDado = carasLeidas();
        while (carasDado.length < n) carasDado.push(caraDadoVacia());
        carasDado.length = n;
        editoresCaras = editoresCaras.slice(0, n);
        pintarCarasDado();
    };
    campo("arteDadoCaras").addEventListener("change", ajustarCarasDado);
    campo("arteConDado").addEventListener("change", actualizarCamposDado);
    const alCambiarCara = (e) => {
        const fila = e.target.closest(".cara-dado");
        const cara = carasDado[Number(fila?.dataset.index)];
        if (!cara) return;
        const clave = e.target.dataset.cara;
        if (e.target.dataset.elemento) {
            cara.dannoElemental = { ...cara.dannoElemental, [e.target.dataset.elemento]: Math.max(0, parseInt(e.target.value) || 0) };
            marcarElementalesActivos(fila);
        } else if (clave) {
            if (e.target.type === "checkbox") cara[clave] = e.target.checked;
            else if (e.target.type === "number") cara[clave] = Math.max(0, parseInt(e.target.value) || 0);
            else cara[clave] = e.target.value;
        }
        if (clave === "haceDanno") {
            fila.querySelectorAll('[data-cara="danno"], [data-cara="golpes"], [data-cara="multBonoCaC"], [data-cara="atraviesaArmadura"]')
                .forEach(control => { control.disabled = !cara.haceDanno; });
        }
    };
    listaCaras.addEventListener("input", alCambiarCara);
    listaCaras.addEventListener("change", alCambiarCara);
    /* Arte que se está editando, o null al crear */
    let edicion = null;
    /* Modo efecto de equipo: función que recibe el efecto guardado (sin requisitos, memoria ni uso), o null */
    let alGuardarEfecto = null;
    /* Modo habilidad onírica: sin requisitos, memoria ni compartir; no gasta desbloqueo */
    let modoOnirica = false;
    /* Editar un arte compartida del catálogo de la sala (su autor o el máster): la entrada de artesSala, o null */
    let edicionSala = null;
    /* Categoría del catálogo de la sala: mientras no se escriba, sigue a la de por defecto (categoriaPorDefecto) */
    let categoriaTocada = false;
    /* Personaje al que va el arte: el de la ficha, o el borrador del perfil del máster (libre = no gasta
       desbloqueo; alTerminar en lugar de actualizarTodo) */
    let objetivo = { pj: personaje, libre: false, alTerminar: null, sinCompartir: false };
    const ponerObjetivo = (opciones = {}) => {
        objetivo = { pj: opciones.pj ?? personaje, libre: Boolean(opciones.libre), alTerminar: opciones.alTerminar ?? null,
            sinCompartir: Boolean(opciones.sinCompartir) }; // sinCompartir: la vista previa de importar del máster
    };

    // Desplegables y casillas fijas
    campo("arteUsoParte").innerHTML = Object.entries(PARTES_USO_ARTE)
        .map(([valor, etiqueta]) => `<option value="${valor}">${etiqueta}</option>`).join("");
    campo("arteUsoArmas").innerHTML = casillasTipos(Object.entries(ARMAS).filter(([, arma]) => !arma.fuego).map(([tipo, arma]) => [tipo, arma.etiqueta]), [], "uso-arma");
    campo("arteDannoElemental").innerHTML = ELEMENTOS.map(e => campoElemental("dannoElemental", e, `id="arteElem_${e}"`)).join("");
    campo("arteDannoElemental").addEventListener("input", () => marcarElementalesActivos(campo("arteDannoElemental")));

    /* Estilo SAO (formularioSao.js): fichas para tipo, uso y parte; − / + y rejillas con prepararFormularioSao */
    const form = campo("formCrearArte");
    const ICONOS_PARTE = { izquierda: "fisico", derecha: "fisico", cabeza: "personaje", pies: "movimiento", ninguna: null };
    const sincronizadores = [
        crearFichas(campo("arteTipo"), { icono: (v) => (v === "pasiva" ? "artePasiva" : "arteActiva") }),
        crearFichas(campo("arteUsoTipo"), { icono: (v) => (v === "arma" ? "espada" : "personaje") }),
        crearFichas(campo("arteUsoParte"), { icono: (v) => ICONOS_PARTE[v] ?? null })
    ];
    prepararFormularioSao(form);

    const pintarRequisitos = () => {
        listaRequisitos.innerHTML = requisitos.map(filaRequisitoArte).join("")
            || `<li class="lista-vacia">Sin requisitos: cualquiera puede equiparla.</li>`;
        pintarResumenesYVista();
    };
    const pintarMods = () => {
        listaMods.innerHTML = mods.map((mod, i) => `
            <li class="mod-equipo" data-index="${i}">
                <select class="listValores" aria-label="Atributo">${opcionesAtributo(mod.modificado, { compartir: modoOnirica })}</select>
                ${esModificadorCompartir(mod.modificado)
                    ? `<select class="compartirCon" aria-label="Con quién" title="Compañero de grupo">${opcionesCompartir(mod.con)}</select>`
                    : `<input type="number" class="cantidadMod" aria-label="Cantidad" value="${mod.numero}">`}
                <button type="button" class="btn-objeto quitar-mod" title="Eliminar modificador" aria-label="Eliminar modificador">${iconoSao("descartar")}</button>
            </li>`).join("");
        pintarResumenesYVista();
    };

    /* Casillas de escudo (escudo.js): solo en las artes de escudo, o si ya están marcadas. No en efectos de equipo */
    const mostrarCamposEscudo = () => {
        const pasiva = campo("arteTipo").value === "pasiva";
        const deEscudo = !alGuardarEfecto && esArteDeEscudo(pasiva ? { tipo: "pasiva", requisitos }
            : { tipo: "activa", uso: { tipo: campo("arteUsoTipo").value, armas: [...campo("arteUsoArmas").querySelectorAll(".uso-arma:checked")].map(c => c.value) } });
        campo("ranurasEscudoActiva").hidden = pasiva || !(deEscudo || campo("arteBloqueaArte").checked || campo("arteDevuelveDanno").checked);
        campo("ranurasEscudoPasiva").hidden = !pasiva || !(deEscudo || campo("arteAlBloquear").checked);
        campo("arteAlBloquearProbabilidad").disabled = !campo("arteAlBloquear").checked;
    };

    /* Resúmenes de las ranuras desplegables y vista previa del arte (en el siguiente fotograma tras cada cambio) */
    const pintarResumenes = () => {
        const elemental = Object.fromEntries(ELEMENTOS.map(e => [e, Number(campo(`arteElem_${e}`).value) || 0]));
        ponerResumen(campo("detallesDannoElementalArte"), textoElemental(elemental, "+") || "Ninguno");
        ponerResumen(campo("detallesEstadosArte"), describirEstadosAlAcertar(editorEstados.leer()) || "Ninguno");
        ponerResumen(campo("detallesModsArte"), textoModificadores(mods) || "Ninguno");
        ponerResumen(campo("detallesApoyoArte"), describirApoyo(editorApoyo.leer(), etiquetaAtributoApoyo) || "Ninguno");
        // Uso: la parte del cuerpo o las armas; Daño: físico, golpes, elemental y efectos al acertar
        const armasUso = [...campo("arteUsoArmas").querySelectorAll(".uso-arma:checked")].map(c => ARMAS[c.value]?.etiqueta ?? c.value);
        ponerResumen(campo("detallesUsoArte"), campo("arteUsoTipo").value === "arma"
            ? (armasUso.length ? `${armasUso.join(", ")}${campo("arteUsoAmbasManos").checked ? " (dos manos)" : ""}` : "Elige las armas")
            : PARTES_USO_ARTE[campo("arteUsoParte").value] ?? "");
        const partesDanno = [];
        if (campo("arteHaceDanno").checked) {
            partesDanno.push(`Daño +${Number(campo("arteDanno").value) || 0}`);
            const golpes = Number(campo("arteGolpes").value) || 1;
            if (golpes > 1) partesDanno.push(`${golpes} golpes`);
            if (campo("arteAtraviesaArmadura").checked) partesDanno.push("Atraviesa armadura");
            if (campo("arteImbloqueable").checked) partesDanno.push("No se puede bloquear");
        } else partesDanno.push("Sin daño físico");
        if (textoElemental(elemental, "+")) partesDanno.push(textoElemental(elemental, "+"));
        const estadosArte = editorEstados.leer();
        if (estadosArte.length) partesDanno.push(`${estadosArte.length} efecto${estadosArte.length === 1 ? "" : "s"} al acertar`);
        ponerResumen(campo("detallesDannoArte"), partesDanno.join(" · "));
        mostrarCamposEscudo();
        const caras = carasLeidas();
        ponerResumen(campo("detallesDadoArte"), campo("arteConDado").checked ? `d${caras.length}` : "Sin dado");
        caras.forEach((cara, i) => {
            const fila = listaCaras.querySelector(`:scope > .cara-dado[data-index="${i}"]`);
            ponerResumen(fila, resumenCaraDado(cara));
            ponerResumen(fila?.querySelector(":scope > .ranura-cuerpo > details:not(.estados-cara)"), textoElemental(cara.dannoElemental, "+") || "Ninguno");
            ponerResumen(fila?.querySelector(".estados-cara"), describirEstadosAlAcertar(cara.estadosAlAcertar) || "Ninguno");
        });
        const alternativos = requisitos.filter(req => req.alternativo).length;
        ponerResumen(campo("detallesRequisitosArte"), requisitos.length
            ? `${requisitos.length} requisito${requisitos.length === 1 ? "" : "s"}${alternativos ? ` (${alternativos} alternativo${alternativos === 1 ? "" : "s"})` : ""}`
            : (campo("arteNotaRequisitos").value.trim() ? "Solo otros requisitos" : "Ninguno"));
        pintarCategoria();
        pintarPisoArte();
    };
    /* Piso del arte (solo el máster, catálogo y biblioteca): sigue a sus requisitos (pisoPorRequisitos) hasta que se
       toca; entonces queda fijo (arte.piso) y ↺ lo devuelve a «por requisitos» */
    let pisoFijo = false;
    const pisoRequisitos = () => pisoPorRequisitos(requisitos.map(cargarRequisito).filter(Boolean));
    const pintarPisoArte = () => {
        const input = campo("artePiso");
        if (!pisoFijo && document.activeElement !== input) input.value = pisoRequisitos();
        campo("textoPisoArte").textContent = pisoFijo ? `Por requisitos: ${pisoRequisitos()}` : "Por requisitos";
        campo("btnPisoArteRequisitos").hidden = !pisoFijo;
        input.dispatchEvent(new Event("change")); // − / + (actualizarPaso)
    };
    campo("artePiso").addEventListener("input", () => { pisoFijo = true; });
    campo("btnPisoArteRequisitos").innerHTML = iconoSao("deshacer");
    campo("btnPisoArteRequisitos").addEventListener("click", () => {
        reproducir("click");
        pisoFijo = false;
        pintarPisoArte();
        pintarResumenesYVista();
    });
    /* Categoría (al compartir o al editar una compartida): sugerida por el uso y los requisitos hasta que se escribe */
    const pintarCategoria = () => {
        const fila = campo("filaCategoriaArte");
        fila.hidden = !edicionSala && (campo("filaCompartirArte").hidden || !campo("arteCompartir").checked);
        if (fila.hidden) return;
        let sugerida = CATEGORIA_SIN_CATALOGAR;
        try { sugerida = categoriaPorDefecto(cargarArte(datosFormulario())); } catch { /* formulario a medias */ }
        const entrada = campo("arteCategoria");
        entrada.placeholder = etiquetaCategoria(sugerida);
        if (!categoriaTocada && entrada.value !== etiquetaCategoria(sugerida)) entrada.value = etiquetaCategoria(sugerida);
    };
    campo("arteCategoria").addEventListener("input", (e) => { categoriaTocada = Boolean(e.target.value.trim()); });
    /* Pone la categoría al abrir: la que ya tiene en la sala (si la tiene) o la de por defecto */
    const prepararCategoria = (entradaSala) => {
        campo("categoriasArteLista").innerHTML = categoriasCatalogo()
            .map(c => `<option value="${escaparHtml(etiquetaCategoria(c))}"></option>`).join("");
        const actual = normalizarCategoria(entradaSala?.categoria);
        categoriaTocada = Boolean(actual);
        campo("arteCategoria").value = actual ? etiquetaCategoria(actual) : "";
    };
    /* Categoría que se guarda: la escrita (una ya existente si coincide) o la de por defecto */
    const categoriaFormulario = (arte) => categoriaEscrita(campo("arteCategoria").value) ?? categoriaPorDefecto(arte);
    const pintarVistaPrevia = () => {
        let arte = null;
        try { arte = cargarArte({ ...datosFormulario(), ...(modoOnirica ? { onirica: true } : {}) }); } catch { arte = null; }
        const vista = campo("vistaPreviaArte");
        if (!arte) { vista.innerHTML = ""; return; }
        const activa = arte.tipo === "activa";
        const coste = [activa ? `${arte.costePA} PA` : "Pasiva",
            ...(alGuardarEfecto ? [] : [arte.onirica ? "Onírica" : `${arte.ranuras} ranura${arte.ranuras === 1 ? "" : "s"}`])].join(" · ");
        const html = `<span class="objeto-icono">${iconoSao(arte.onirica ? "onirica" : activa ? "arteActiva" : "artePasiva")}</span>
            <div class="objeto-info">
                <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(arte.nombre || "Sin nombre")}</span>
                    <span class="objeto-cantidad">${coste}</span></div>
                <div class="objeto-detalle">${escaparHtml(alGuardarEfecto ? detalleEfecto(arte) : detalleArte(arte))}</div>
                ${alGuardarEfecto || arte.onirica ? "" : requisitosArteHtml(arte)}
                ${arte.descripcion ? `<div class="objeto-descripcion">${escaparHtml(arte.descripcion)}</div>` : ""}
            </div>`;
        if (vista.dataset.html !== html) {
            vista.dataset.html = html;
            vista.innerHTML = html;
        }
    };
    let repintoPendiente = false;
    const pintarResumenesYVista = () => {
        if (repintoPendiente) return;
        repintoPendiente = true;
        requestAnimationFrame(() => {
            repintoPendiente = false;
            pintarResumenes();
            pintarVistaPrevia();
        });
    };
    form.addEventListener("input", pintarResumenesYVista);
    form.addEventListener("click", pintarResumenesYVista);

    // Muestra los campos del tipo (activa / pasiva), del uso (parte / arma) y del daño
    const actualizarCampos = () => {
        sincronizadores.forEach(sincronizar => sincronizar()); // por si el código ha cambiado algún select
        const tipo = campo("arteTipo").value;
        const uso = campo("arteUsoTipo").value;
        const haceDanno = campo("arteHaceDanno").checked;
        modalEl.querySelectorAll("[data-tipo-arte], [data-uso]").forEach(el => {
            const visible = (!el.dataset.tipoArte || el.dataset.tipoArte === tipo)
                && (!el.dataset.uso || el.dataset.uso === uso);
            el.style.display = visible ? "" : "none";
        });
        // Sin daño físico, daño extra y golpes salen desactivados (el elemental y los efectos al acertar siguen)
        campo("arteDanno").disabled = !haceDanno;
        campo("arteGolpes").disabled = !haceDanno;
        campo("arteAtraviesaArmadura").disabled = !haceDanno;
        pintarResumenesYVista();
    };
    modalEl.addEventListener("change", actualizarCampos);

    // Requisitos: al cambiar el tipo se ponen sus valores por defecto; lo demás se lee de la fila
    campo("btnAnadirRequisitoArte").addEventListener("click", () => {
        requisitos.push({ tipo: "habilidad", alternativo: false, ...REQUISITO_POR_DEFECTO.habilidad });
        pintarRequisitos();
    });
    listaRequisitos.addEventListener("change", (e) => {
        const fila = e.target.closest(".requisito-arte");
        if (!fila) return;
        const i = Number(fila.dataset.index);
        if (e.target.classList.contains("req-tipo")) {
            const tipo = e.target.value;
            requisitos[i] = { tipo, alternativo: requisitos[i].alternativo, ...REQUISITO_POR_DEFECTO[tipo] };
            pintarRequisitos();
            return;
        }
        requisitos[i] = leerFilaRequisito(fila);
        // El paso del valor cambia si la característica es el Aguante (admite ,5)
        if (e.target.classList.contains("req-clave")) pintarRequisitos();
    });
    listaRequisitos.addEventListener("click", (e) => {
        if (!e.target.closest(".quitar-mod")) return;
        requisitos.splice(Number(e.target.closest(".requisito-arte").dataset.index), 1);
        pintarRequisitos();
    });

    // Modificadores de las pasivas
    campo("btnAnadirModArte").addEventListener("click", () => {
        mods.push({ modificado: "regeneracion", numero: 1 });
        pintarMods();
    });
    listaMods.addEventListener("change", (e) => {
        const mod = mods[Number(e.target.closest(".mod-equipo")?.dataset.index)];
        if (!mod) return;
        if (e.target.classList.contains("listValores")) {
            const eraCompartir = esModificadorCompartir(mod.modificado);
            mod.modificado = e.target.value;
            // Compartir lleva un compañero en vez de un número: la fila cambia
            if (esModificadorCompartir(mod.modificado)) Object.assign(mod, { numero: 1, con: mod.con ?? null });
            else delete mod.con;
            if (eraCompartir !== esModificadorCompartir(mod.modificado)) pintarMods();
        }
        if (e.target.classList.contains("cantidadMod")) mod.numero = numeroModificador(mod.modificado, e.target.value);
        if (e.target.classList.contains("compartirCon")) {
            const elegido = companerosCompartir().find(c => c.id === e.target.value);
            mod.con = elegido ? { id: elegido.id, nombre: elegido.nombre } : e.target.value === mod.con?.id ? mod.con : null;
            pintarResumenesYVista();
        }
    });
    listaMods.addEventListener("click", (e) => {
        if (!e.target.closest(".quitar-mod")) return;
        mods.splice(Number(e.target.closest(".mod-equipo").dataset.index), 1);
        pintarMods();
    });

    // Rellena el formulario con un arte (o con los valores por defecto)
    const rellenar = (arte) => {
        campo("formCrearArte").reset();
        const datos = arte ?? cargarArte({ nombre: "", tipo: "activa" });
        campo("arteNombre").value = arte ? datos.nombre : "";
        campo("arteTipo").value = datos.tipo;
        campo("arteRanuras").value = datos.ranuras;
        pisoFijo = Boolean(datos.piso);
        campo("artePiso").value = datos.piso ?? pisoPorRequisitos(datos.requisitos);
        campo("filaPisoArte").hidden = !MODO_MASTER;
        campo("arteDescripcion").value = datos.descripcion;
        campo("arteNotaRequisitos").value = datos.notaRequisitos;
        requisitos = datos.requisitos.map(req => ({ ...req, tipos: req.tipos ? [...req.tipos] : undefined }));
        mods = (datos.modificadores ?? []).map(mod => ({ ...mod }));
        const activa = datos.tipo === "activa";
        campo("arteCostePA").value = activa ? datos.costePA : 1;
        campo("arteCombo").checked = activa && datos.combo;
        campo("arteUsoTipo").value = activa ? datos.uso.tipo : "parte";
        campo("arteUsoParte").value = activa && datos.uso.tipo === "parte" ? datos.uso.parte : "ninguna";
        const armas = activa && datos.uso.tipo === "arma" ? datos.uso.armas : [];
        campo("arteUsoArmas").querySelectorAll(".uso-arma").forEach(c => { c.checked = armas.includes(c.value); });
        campo("arteUsoAmbasManos").checked = activa && datos.uso.tipo === "arma" && datos.uso.ambasManos;
        campo("arteHaceDanno").checked = !activa || datos.haceDanno;
        campo("arteDanno").value = activa ? datos.danno : 0;
        campo("arteGolpes").value = activa ? datos.golpes : 1;
        campo("arteAtraviesaArmadura").checked = activa && Boolean(datos.atraviesaArmadura);
        campo("arteImbloqueable").checked = activa && Boolean(datos.imbloqueable);
        campo("arteBloqueaArte").checked = activa && Boolean(datos.bloqueaArte);
        campo("arteDevuelveDanno").checked = activa && Boolean(datos.devuelveDanno);
        campo("arteAlBloquear").checked = !activa && Boolean(datos.alBloquear);
        campo("arteAlBloquearProbabilidad").value = datos.alBloquear?.probabilidad ?? 100;
        const elemental = activa ? datos.dannoElemental : {};
        ELEMENTOS.forEach(e => { campo(`arteElem_${e}`).value = elemental?.[e] || 0; });
        campo("detallesDannoElementalArte").open = ELEMENTOS.some(e => elemental?.[e] > 0);
        editorEstados.rellenar(activa ? datos.estadosAlAcertar : []);
        editorApoyo.rellenar(datos.apoyo);
        marcarElementalesActivos(campo("arteDannoElemental"));
        // Dado: sin él se proponen 4 caras vacías por si se activa
        const dado = activa ? datos.dado : null;
        campo("arteConDado").checked = Boolean(dado);
        carasDado = dado ? structuredClone(dado.efectos) : Array.from({ length: 4 }, caraDadoVacia);
        editoresCaras = [];
        campo("arteDadoCaras").value = carasDado.length;
        listaCaras.innerHTML = "";
        pintarCarasDado();
        campo("detallesDadoArte").open = false;
        // Compartir en el catálogo de la sala: solo dentro de una sala. El máster, en su biblioteca (también sin sala)
        campo("filaCompartirArte").hidden = !(getEstadoOnline().sala || MODO_MASTER) || Boolean(edicionSala) || objetivo.sinCompartir;
        campo("etiquetaCompartirArte").textContent = MODO_MASTER && veTodasLasArtes()
            ? "Añadir al catálogo de la campaña" : "Compartir en el catálogo de la sala";
        campo("arteCompartir").checked = false;
        // Si el arte salió de una compartida tuya, al volver a compartirla se propone su categoría actual
        prepararCategoria(edicionSala ?? (arte?.idCatalogo ? entradaCatalogo(arte.idCatalogo) : null));
        aviso.textContent = "";
        pintarRequisitos();
        pintarMods();
        // Las ranuras desplegables que ya tienen algo se abren solas (elemental y estados ya lo hacen arriba)
        campo("detallesModsArte").open = mods.length > 0;
        campo("detallesRequisitosArte").open = requisitos.length > 0 || Boolean(datos.notaRequisitos);
        // Uso y Daño empiezan plegados: su resumen ya dice lo que tienen
        campo("detallesUsoArte").open = false;
        campo("detallesDannoArte").open = false;
        actualizarCampos();
        const textoBoton = arte ? "Guardar" : "Crear";
        const nombreTipo = alGuardarEfecto ? "efecto" : modoOnirica ? "habilidad onírica" : edicionSala ? "arte compartida" : "arte";
        campo("modalCrearArteLabel").textContent = `${arte ? "Editar" : "Crear"} ${nombreTipo}`;
        modalEl.classList.toggle("modo-efecto", Boolean(alGuardarEfecto));
        modalEl.classList.toggle("modo-onirica", modoOnirica);
        campo("btnGuardarArte").title = textoBoton;
        campo("btnGuardarArte").setAttribute("aria-label", textoBoton);
    };

    const guardar = () => {
        const nombre = campo("arteNombre").value.trim();
        if (!nombre) {
            aviso.textContent = alGuardarEfecto ? "Ponle un nombre al efecto."
                : modoOnirica ? "Ponle un nombre a la habilidad onírica." : "Ponle un nombre al arte.";
            campo("arteNombre").focus();
            return;
        }
        // Un requisito de equipo sin ningún tipo marcado no tendría sentido (las oníricas no tienen requisitos)
        if (!modoOnirica && requisitos.some(req => req.tipos && req.tipos.length === 0)) {
            aviso.textContent = "Marca al menos un tipo en cada requisito de armadura, arma, escudo o profesión.";
            return;
        }
        const datos = datosFormulario();
        if (datos.tipo === "activa" && datos.uso.tipo === "arma" && datos.uso.armas.length === 0) {
            aviso.textContent = "Marca al menos un arma con la que se usa el arte.";
            campo("detallesUsoArte").open = true;
            return;
        }
        guardarDatos(datos);
    };

    /* Los datos del formulario, listos para cargarArte (también para la vista previa, sin validar) */
    const datosFormulario = () => {
        const nombre = campo("arteNombre").value.trim();
        const tipo = campo("arteTipo").value;
        const usoTipo = alGuardarEfecto ? "parte" : campo("arteUsoTipo").value;
        const armas = [...campo("arteUsoArmas").querySelectorAll(".uso-arma:checked")].map(c => c.value);
        const numero = (id) => parseInt(campo(id).value) || 0;
        return {
            // Al editar se conservan id, origen del catálogo, si está equipada, grupo y etiquetas
            ...(edicion ? { id: edicion.id, idCatalogo: edicion.idCatalogo, equipada: edicion.equipada, grupo: edicion.grupo, etiquetas: edicion.etiquetas } : { grupo: "propia" }),
            nombre, tipo,
            descripcion: campo("arteDescripcion").value.trim(),
            ranuras: Math.max(1, numero("arteRanuras")),
            // Piso fijado a mano (solo el máster lo cambia; al editar, se conserva el que tuviera)
            ...(MODO_MASTER ? (pisoFijo ? { piso: numero("artePiso") } : {}) : (edicion?.piso ? { piso: edicion.piso } : {})),
            requisitos: requisitos.map(cargarRequisito).filter(Boolean),
            notaRequisitos: campo("arteNotaRequisitos").value.trim(),
            modificadores: mods,
            costePA: Math.max(0, numero("arteCostePA")),
            combo: campo("arteCombo").checked,
            uso: usoTipo === "arma"
                ? { tipo: "arma", armas, ambasManos: campo("arteUsoAmbasManos").checked }
                : { tipo: "parte", parte: campo("arteUsoParte").value },
            haceDanno: campo("arteHaceDanno").checked,
            danno: Math.max(0, numero("arteDanno")),
            golpes: Math.max(1, numero("arteGolpes")),
            atraviesaArmadura: campo("arteAtraviesaArmadura").checked,
            imbloqueable: campo("arteImbloqueable").checked,
            bloqueaArte: campo("arteBloqueaArte").checked,
            devuelveDanno: campo("arteDevuelveDanno").checked,
            alBloquear: campo("arteAlBloquear").checked ? { probabilidad: numero("arteAlBloquearProbabilidad") } : null,
            dannoElemental: Object.fromEntries(ELEMENTOS.map(e => [e, campo(`arteElem_${e}`).value])),
            estadosAlAcertar: editorEstados.leer(),
            apoyo: editorApoyo.leer(),
            // Los efectos de equipo no tiran dado
            dado: campo("arteConDado").checked && !alGuardarEfecto ? { efectos: carasLeidas() } : null
        };
    };

    const guardarDatos = (datos) => {
        // Efecto de equipo: lo recibe el formulario de objetos (no es un arte de la lista ni gasta desbloqueo)
        if (alGuardarEfecto) {
            alGuardarEfecto(cargarEfectos([{ ...datos, id: edicion?.id }])[0]);
            reproducir("click");
            ventana.cerrar();
            return;
        }
        // Arte compartida del catálogo de la sala: se guarda allí (no toca ningún personaje ni gasta desbloqueos)
        if (edicionSala) {
            const arteSala = cargarArte(datos);
            guardarEnCatalogo(edicionSala, arteSala, categoriaFormulario(arteSala));
            reproducir("click");
            ventana.cerrar();
            return;
        }
        if (modoOnirica) datos.onirica = true; // cargarArte quita requisitos y memoria
        const arte = cargarArte(datos);
        const pj = objetivo.pj;
        if (edicion) {
            pj.artes[pj.artes.indexOf(edicion)] = arte;
        } else if (modoOnirica) {
            // Las oníricas no gastan desbloqueos de arte
            const resultado = crearOnirica(pj, arte);
            if (!resultado.ok) {
                aviso.textContent = resultado.resumen.join(" ");
                return;
            }
        } else if (objetivo.libre) {
            pj.artes.push(arte); // perfil del máster: sin gastar desbloqueo
        } else {
            // Crear un arte nueva gasta un desbloqueo de arte (editar no)
            const resultado = conseguirArte(pj, arte);
            if (!resultado.ok) {
                aviso.textContent = resultado.resumen.join(" ");
                return;
            }
        }
        pj.calcularCaracteristicas();
        reproducir("click");
        if (objetivo.alTerminar) objetivo.alTerminar();
        else actualizarTodo();
        ventana.cerrar();
        if (!modoOnirica && campo("arteCompartir").checked && !campo("filaCompartirArte").hidden) {
            // La copia de la ficha pasa a apuntar al arte compartida ("Ya la tienes" en el catálogo)
            compartirEnCatalogo(arte, categoriaFormulario(arte)).then(id => {
                if (!id) return;
                arte.idCatalogo = id;
                actualizarTodo();
            });
        }
    };

    campo("btnGuardarArte").addEventListener("click", guardar);
    campo("arteNombre").addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); guardar(); }
    });
    modalEl.addEventListener("shown.bs.modal", () => campo("arteNombre").focus());

    abrirEditorArte = (arte, origen, opciones) => {
        ponerObjetivo(opciones);
        edicion = arte;
        edicionSala = null;
        alGuardarEfecto = null;
        modoOnirica = Boolean(arte?.onirica);
        rellenar(arte);
        ventana.abrirDesde(origen);
    };
    abrirEditorOnirica = (arte, origen, opciones) => {
        ponerObjetivo(opciones);
        edicion = arte;
        edicionSala = null;
        alGuardarEfecto = null;
        modoOnirica = true;
        rellenar(arte);
        ventana.abrirDesde(origen);
    };
    abrirEditorEfecto = (efecto, origen, alGuardar) => {
        // Un efecto del objeto que se edita desde una ventana del máster: también en modo lectura
        ventanaArteMaster(Boolean(origen?.classList?.contains("ventana-master")));
        edicion = efecto;
        edicionSala = null;
        alGuardarEfecto = alGuardar;
        modoOnirica = false;
        rellenar(efecto);
        ventana.abrirDesde(origen);
    };
    /* Arte compartida del catálogo de la sala (entrada de artesSala): la editan su autor o el máster */
    abrirEditorArteSala = (entrada, origen) => {
        ponerObjetivo();
        edicion = null;
        edicionSala = entrada;
        alGuardarEfecto = null;
        modoOnirica = false;
        rellenar(cargarArte({ ...entrada.arte, id: entrada.id, idCatalogo: null, equipada: false }));
        ventana.abrirDesde(origen);
    };
    ["btnAbrirCrearArte", "btnCrearArteNpc"].forEach(id => campo(id).addEventListener("click", (e) => {
        reproducir("click");
        abrirEditorArte(null, e.target.closest(".modal"));
    }));
}

/* Catálogo de artes ___________________________________________________________ */

const listaCatalogoArtesEl = document.getElementById("listaCatalogoArtes");
/* Catálogo (data/artes.json), cargado al iniciar (cargarCatalogoArtes). Si no carga, la ficha sigue sin él.
   catalogoArtes = el de data/artes.json + las artes compartidas en la sala (ids "sala-…") */
let catalogoArtes = [];
let catalogoBase = [];
/* Artes compartidas de la sala tal y como llegan (con autor): [{ id, autor, nombreAutor, arte }] */
let artesSala = [];
/* Artes de la biblioteca del máster (compendioObjetos, tipo "arte") que se ven en la campaña de la sala:
   [{ id, categoria, arte, biblioteca: true }]. El máster, de su biblioteca; los jugadores, de la copia de la sala */
let artesBiblioteca = [];

/* ¿Ve el catálogo entero? Sin sala o el máster de la sala; los demás no ven las artes de pisos por encima del piso
   más alto si la sala lo pide (configSala: ocultarArtesPiso, pisoArtes) */
const veTodasLasArtes = () => !getEstadoOnline().sala || soyMasterDeSala();

/* Catálogo = las fijas (data/artes.json) que no se ocultan en la campaña + las de la biblioteca de la campaña + las
   compartidas por los jugadores en la sala. Las de la biblioteca y las compartidas van en las mismas categorías: la
   suya (clave de GRUPOS_ARTE o texto libre) o, si no tiene, la de por defecto (categoriaPorDefecto en artes.js) */
function rehacerCatalogo() {
    const { sala } = getEstadoOnline();
    const campana = getCampanaActual();
    const propia = MODO_MASTER && (!sala || soyMasterDeSala());
    // Jugador: la copia de los objetos comunes solo vale si es la del máster de esta sala
    const copiaValida = propia || (sala && compendioObjetos.infoSala().dueno === sala.master);
    const meta = propia ? compendioObjetos.metaPropio() : copiaValida ? compendioObjetos.metaSala() : null;
    artesBiblioteca = !copiaValida ? [] : compendioObjetos.listarArtes(propia ? "propio" : "sala", campana ?? undefined)
        .map(({ id, categoria, arte }) => ({ id, categoria, arte, biblioteca: true }));
    const aCatalogo = ({ id, arte, categoria }) => {
        const copia = cargarArte({ ...arte, id, idCatalogo: null, equipada: false });
        copia.grupo = normalizarCategoria(categoria) ?? categoriaPorDefecto(copia);
        return copia;
    };
    const otras = [...artesBiblioteca, ...artesSala].map(aCatalogo).sort((x, y) => x.nombre.localeCompare(y.nombre));
    const config = sala ? configSala() : null;
    const limitePiso = !veTodasLasArtes() && config?.ocultarArtesPiso ? config.pisoArtes : Infinity;
    catalogoArtes = [...catalogoBase.filter(arte => !campana || !meta || !ocultaFijaEn(meta, arte.id).includes(campana)), ...otras]
        .filter(arte => pisoDeArte(arte) <= limitePiso);
}
/** Entrada de un arte del catálogo que no es fija: de la sala (con autor) o de la biblioteca, o null */
const entradaCatalogo = (id) => artesSala.find(a => a.id === id) ?? artesBiblioteca.find(a => a.id === id) ?? null;

/* Biblioteca del máster: después de cambiarla se repinta el catálogo y se sube (con los objetos comunes) */
function trasCambiarBiblioteca() {
    rehacerCatalogo();
    actualizarCatalogoArtes();
    subirObjetosComunes();
}

/* El máster guarda en su biblioteca (campaña de la sala, o General sin sala); los demás, en el catálogo de la sala.
   Si el arte ya salió de una de la biblioteca (idCatalogo), la sustituye. Devuelve el id */
async function compartirEnCatalogo(arte, categoria) {
    if (!MODO_MASTER || (getEstadoOnline().sala && !soyMasterDeSala())) return compartirArte(arte, artesSala, categoria);
    const id = compendioObjetos.entradaDe(arte.idCatalogo)?.tipo === "arte" && compendioObjetos.guardarArte(arte.idCatalogo, arte, { categoria })
        ? arte.idCatalogo
        : compendioObjetos.anadirArte(arte, { categoria });
    if (!id) return null;
    trasCambiarBiblioteca();
    mostrarPopupInfo("Arte en el catálogo", [escaparHtml(`${arte.nombre} está en la biblioteca de la campaña.`)]);
    return id;
}
/* Editar una del catálogo que no es fija: la de la biblioteca, aquí; la de la sala, en la sala (conserva su autor) */
async function guardarEnCatalogo(entrada, arte, categoria) {
    if (!entrada.biblioteca) return editarArteSala(entrada, arte, categoria);
    const ok = compendioObjetos.guardarArte(entrada.id, arte, { categoria });
    if (ok) {
        trasCambiarBiblioteca();
        mostrarPopupInfo("Arte actualizada", [escaparHtml(`${arte.nombre} se ha actualizado en la biblioteca.`)]);
    }
    return ok;
}

/* Categoría con la que se muestra un arte del catálogo (las "propias" que pudiera haber, sin catalogar) */
const categoriaEnCatalogo = (arte) => (arte.grupo === "propia" ? CATEGORIA_SIN_CATALOGAR : arte.grupo);

/** Categorías del catálogo en orden: las fijas de GRUPOS_ARTE, las nuevas de la sala por orden alfabético y Sin catalogar */
function categoriasCatalogo() {
    const fijas = Object.keys(GRUPOS_ARTE).filter(c => c !== "propia" && c !== CATEGORIA_SIN_CATALOGAR);
    const nuevas = [...new Set(catalogoArtes.map(categoriaEnCatalogo).filter(c => !GRUPOS_ARTE[c]))]
        .sort((x, y) => x.localeCompare(y));
    return [...fijas, ...nuevas, CATEGORIA_SIN_CATALOGAR];
}

/** Categoría escrita en un formulario: una fija o nueva que ya exista si coincide (sin tildes ni mayúsculas); vacía → null */
function categoriaEscrita(valor) {
    const categoria = normalizarCategoria(valor);
    if (!categoria || GRUPOS_ARTE[categoria]) return categoria;
    return categoriasCatalogo().find(c => normalizarTexto(c) === normalizarTexto(categoria)) ?? categoria;
}

/* Modo máster: añadir un arte de una ficha (equipada o sin equipar; también la de un jugador en lectura o el
   borrador del perfil) al catálogo de la sala. Si ya hay una con ese nombre, pregunta si sustituirla */
// El máster añade a su biblioteca (no necesita sala): en la campaña de la sala, o en General sin sala
const motivoNoAlCatalogo = () => (MODO_MASTER || getEstadoOnline().sala ? null : "Entra en tu sala para añadir artes a su catálogo.");
function botonAlCatalogo() {
    const motivo = motivoNoAlCatalogo();
    const titulo = motivo || "Añadir al catálogo de la campaña";
    return `<button type="button" class="btn-objeto btn-al-catalogo" data-accion="alCatalogo" title="${escaparHtml(titulo)}"
        aria-label="${escaparHtml(titulo)}" ${motivo ? "disabled" : ""}>${iconoSao("alCatalogo")}</button>`;
}
async function anadirArteAlCatalogo(arte) {
    const motivo = motivoNoAlCatalogo();
    if (motivo) return mostrarPopupInfo("No se puede", [escaparHtml(motivo)]);
    // Copia limpia: sin el id de la ficha, de dónde salió ni si estaba equipada
    const limpia = cargarArte({ ...structuredClone(arte), id: undefined, idCatalogo: null, equipada: false });
    const repetida = [...artesBiblioteca, ...artesSala].find(a => normalizarTexto(a.arte?.nombre ?? "") === normalizarTexto(limpia.nombre));
    if (repetida) {
        const ok = await confirmarSao({ titulo: "Ya está en el catálogo",
            texto: `Ya hay un arte llamada ${repetida.arte.nombre} en el catálogo. ¿Sustituirla por esta?` });
        if (ok) await guardarEnCatalogo(repetida, limpia, normalizarCategoria(repetida.categoria) ?? categoriaPorDefecto(limpia));
        return;
    }
    await compartirEnCatalogo(limpia, categoriaPorDefecto(limpia));
}

function alCambiarArtesSala(lista) {
    artesSala = lista;
    rehacerCatalogo();
    actualizarCatalogoArtes();
    // Las del máster pasan a su biblioteca (una vez: después ya no están en la sala)
    if (MODO_MASTER) migrarArtesSala();
}
/* "cargando", "ok" o "error" */
let estadoCatalogoArtes = "cargando";
/* Personaje al que se añaden las artes del catálogo: el de la ficha, o el borrador del perfil del máster
   (libre = sin gastar desbloqueos; alTerminar en lugar de actualizarTodo). Vuelve al de la ficha al cerrar. */
let objetivoCatalogo = { pj: personaje, libre: false, alTerminar: null };
/** Abre el catálogo para otro personaje: { pj, origen, alTerminar, libre }; se asigna en inicializarCatalogoArtes */
let abrirCatalogoEn = () => {};

/* Texto sin tildes ni mayúsculas, para buscar */
const normalizarTexto = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function actualizarCatalogoArtes() {
    const pj = objetivoCatalogo.pj;
    const disponibles = desbloqueosDisponibles(pj);
    document.getElementById("desbloqueosCatalogo").textContent = objetivoCatalogo.libre
        ? "(sin gastar desbloqueos)"
        : `(${disponibles} desbloqueo${disponibles === 1 ? "" : "s"})`;
    if (estadoCatalogoArtes !== "ok") {
        pintarLista(listaCatalogoArtesEl, `<p class="lista-vacia">${estadoCatalogoArtes === "cargando"
            ? "Cargando el catálogo…"
            : "No se pudo cargar el catálogo (data/artes.json). Abre la ficha con un servidor, p. ej. npx http-server."}</p>`);
        return;
    }
    const busqueda = normalizarTexto(document.getElementById("catalogoBuscar").value.trim());
    // El filtro de categorías cambia con las nuevas que haya en la sala (se conserva lo elegido)
    const filtroGrupo = document.getElementById("catalogoGrupo");
    const categorias = categoriasCatalogo();
    const opcionesGrupo = `<option value="">Todas las categorías</option>` + categorias
        .map(c => `<option value="${escaparHtml(c)}">${escaparHtml(etiquetaCategoria(c))}</option>`).join("");
    if (filtroGrupo.dataset.html !== opcionesGrupo) {
        const elegido = filtroGrupo.value;
        filtroGrupo.innerHTML = opcionesGrupo;
        filtroGrupo.dataset.html = opcionesGrupo;
        filtroGrupo.value = categorias.includes(elegido) ? elegido : "";
    }
    const grupo = filtroGrupo.value;
    const tipo = document.getElementById("catalogoTipo").value;
    // Máster (ve todas): marca de piso en cada fila y filtro de piso
    const verPisos = MODO_MASTER && veTodasLasArtes();
    const filtroPiso = document.getElementById("catalogoPiso");
    filtroPiso.hidden = !verPisos;
    const pisos = verPisos ? [...new Set(catalogoArtes.map(pisoDeArte))].sort((a, b) => a - b) : [];
    const opcionesPiso = `<option value="">Todos los pisos</option>` + pisos.map(p => `<option value="${p}">Piso ${p}</option>`).join("");
    if (filtroPiso.dataset.html !== opcionesPiso) {
        const elegido = filtroPiso.value;
        filtroPiso.innerHTML = opcionesPiso;
        filtroPiso.dataset.html = opcionesPiso;
        filtroPiso.value = pisos.includes(Number(elegido)) ? elegido : "";
    }
    const piso = verPisos ? Number(filtroPiso.value) || null : null;
    const soloCumplo = document.getElementById("catalogoSoloCumplo").checked;
    const tengo = new Set(pj.artes.map(arte => arte.idCatalogo).filter(Boolean));
    const sinDesbloqueos = objetivoCatalogo.libre ? null : motivoNoConseguirArte(pj);

    const visibles = catalogoArtes
        .map((arte, i) => ({ arte, i }))
        .filter(({ arte }) => (!grupo || categoriaEnCatalogo(arte) === grupo) && (!tipo || arte.tipo === tipo)
            && (!piso || pisoDeArte(arte) === piso)
            && (!soloCumplo || cumpleRequisitos(pj, arte))
            && (!busqueda || normalizarTexto([arte.nombre, arte.descripcion, ...arte.etiquetas].join(" ")).includes(busqueda)));

    const opcionesFila = (arte) => {
        const deSala = artesSala.find(a => a.id === arte.id);
        // Quitarla o editarla: su autor o el máster (lo comprueban también las reglas de Firestore); las de la
        // biblioteca, el máster
        const deBiblioteca = !deSala && artesBiblioteca.some(a => a.id === arte.id);
        const suya = (Boolean(deSala) && [deSala.autor, salaActual?.master].includes(usuarioActual?.uid))
            || (deBiblioteca && MODO_MASTER && veTodasLasArtes());
        return {
            enCatalogo: true,
            motivoAnadir: tengo.has(arte.id) ? "Ya la tienes" : sinDesbloqueos,
            autor: deSala?.nombreAutor ?? null,
            quitable: suya,
            editable: suya,
            piso: verPisos ? pisoDeArte(arte) : null
        };
    };
    const { usuario: usuarioActual, sala: salaActual } = getEstadoOnline();

    // Por categorías (categoriasCatalogo); en cada una, las del catálogo y después las compartidas en la sala
    const html = categorias.map(clave => {
        const delGrupo = visibles.filter(({ arte }) => categoriaEnCatalogo(arte) === clave);
        if (!delGrupo.length) return "";
        return `<h6 class="grupo-catalogo">${escaparHtml(etiquetaCategoria(clave))}</h6>`
            + delGrupo.map(({ arte, i }) => filaArte(arte, i, opcionesFila(arte))).join("");
    }).join("");
    pintarLista(listaCatalogoArtesEl, html || `<p class="lista-vacia">Ningún arte coincide con los filtros.</p>`);
}

function inicializarCatalogoArtes() {
    const ventana = crearVentanaHija(document.getElementById("modalCatalogoArtes"));
    // Las opciones de #catalogoGrupo las pone actualizarCatalogoArtes (cambian con las categorías nuevas de la sala)
    ["catalogoBuscar", "catalogoGrupo", "catalogoTipo", "catalogoPiso", "catalogoSoloCumplo"].forEach(id => {
        document.getElementById(id).addEventListener("input", actualizarCatalogoArtes);
    });

    // También desde la ventana de artes de un NPC (no tiene artes sin equipar)
    ["btnAbrirCatalogoArtes", "btnCatalogoArtesNpc"].forEach(id => document.getElementById(id).addEventListener("click", (e) => {
        reproducir("click");
        objetivoCatalogo = { pj: personaje, libre: false, alTerminar: null };
        alAbrirCatalogo();
        ventana.abrirDesde(e.target.closest(".modal"));
    }));
    abrirCatalogoEn = (opciones) => {
        objetivoCatalogo = { pj: opciones.pj, libre: Boolean(opciones.libre), alTerminar: opciones.alTerminar ?? null };
        alAbrirCatalogo();
        ventana.abrirDesde(opciones.origen);
    };
    /* Al abrirlo se rehace (biblioteca y campaña al día); un jugador en una sala lee antes la copia del máster si ha
       cambiado (1 lectura del índice, como mucho una vez cada 2 min: refrescarObjetosSala) */
    const alAbrirCatalogo = () => {
        rehacerCatalogo();
        actualizarCatalogoArtes();
        const { sala } = getEstadoOnline();
        if (sala && !soyMasterDeSala()) refrescarObjetosSala().then(() => { rehacerCatalogo(); actualizarCatalogoArtes(); });
    };
    document.getElementById("modalCatalogoArtes").addEventListener("hidden.bs.modal", () => {
        objetivoCatalogo = { pj: personaje, libre: false, alTerminar: null };
    });

    listaCatalogoArtesEl.addEventListener("click", (e) => {
        const boton = e.target.closest('button[data-accion="anadir"], button[data-accion="quitarSala"], button[data-accion="editarSala"]');
        const arte = catalogoArtes[Number(boton?.closest(".fila-objeto")?.dataset.index)];
        if (!boton || boton.disabled || !arte) return;
        reproducir("click");
        if (boton.dataset.accion === "quitarSala") {
            const deBiblioteca = !artesSala.some(a => a.id === arte.id);
            confirmarSao({ titulo: "Quitar del catálogo", texto: `¿Quitar ${arte.nombre} del catálogo${deBiblioteca ? " de la biblioteca" : " de la sala"}? Quien ya la tenga la conserva.` })
                .then(si => {
                    if (!si) return;
                    if (!deBiblioteca) return quitarArteDeSala(arte.id, arte.nombre);
                    compendioObjetos.borrarEntrada(arte.id);
                    trasCambiarBiblioteca();
                });
            return;
        }
        if (boton.dataset.accion === "editarSala") {
            const entrada = entradaCatalogo(arte.id);
            if (entrada) abrirEditorArteSala(entrada, document.getElementById("modalCatalogoArtes"));
            return;
        }
        // Gasta un desbloqueo de arte (en el perfil del máster, no)
        const { pj, libre, alTerminar } = objetivoCatalogo;
        const copia = copiarDelCatalogo(arte);
        let resultado;
        if (libre) {
            pj.artes.push(copia);
            resultado = { ok: true, resumen: [`${copia.nombre} está en las artes sin equipar.`] };
        } else {
            resultado = conseguirArte(pj, copia);
        }
        if (alTerminar) {
            alTerminar();
            actualizarCatalogoArtes();
        } else {
            actualizarTodo();
        }
        mostrarPopupInfo(resultado.ok ? "Arte añadida" : "No se puede añadir", resultado.resumen.map(escaparHtml));
    });
}

/* Menú de opciones: Personaje (submenú), Online (submenú), historial y silencio __ */
/* Submenú Personaje: cargar y guardar el fichero, nueva ficha */
const opcionesPersonaje = () => [
    { clave: "cargar", etiqueta: "Cargar personaje", icono: "cargar" },
    { clave: "guardar", etiqueta: "Guardar personaje", icono: "guardar" },
    { clave: "nueva", etiqueta: "Nueva ficha", icono: "nuevaFicha" }
];

/* Submenú Historial de creaciones (solo máster, interfazCreacion.js): ver, exportar e importar */
const opcionesHistorialCreaciones = () => [
    { clave: "verHistorialCreaciones", etiqueta: "Ver historial", icono: "historial" },
    { clave: "exportarHistorialCreaciones", etiqueta: "Exportar historial", icono: "guardar" },
    { clave: "importarHistorialCreaciones", etiqueta: "Importar historial", icono: "cargar" }
];

/* Submenú Online: según haya sesión y sala (interfazOnline.js) */
function opcionesOnline() {
    const { usuario, sala } = getEstadoOnline();
    if (!usuario) return [{ clave: "cuenta", etiqueta: "Iniciar sesión (online)", icono: "amigos" }];
    return [
        { clave: "cuenta", etiqueta: `Cuenta: ${usuario.nombre}`, icono: "amigos" },
        { clave: "sala", etiqueta: sala ? `Sala: ${sala.nombre}` : "Entrar en una sala", icono: "pueblo", activa: Boolean(sala) },
        { clave: "guardarNube", etiqueta: "Guardar en la nube", icono: "guardar" },
        { clave: "cargarNube", etiqueta: "Cargar de la nube", icono: "cargar" }
    ];
}

/* Menú de opciones: se guarda para repintarlo si cambia la sesión con el menú abierto */
let menuOpciones = null;

function inicializarOpciones() {
    menuOpciones = crearMenuSao({
        boton: document.getElementById("btnOpciones"),
        menu: document.getElementById("menuOpciones"),
        opciones: () => [
            { clave: "personaje", etiqueta: "Personaje", icono: "personaje", submenu: opcionesPersonaje },
            { clave: "online", etiqueta: "Online", icono: "online", submenu: opcionesOnline },
            ...(MODO_MASTER ? [{ clave: "historialCreaciones", etiqueta: "Historial de creaciones", icono: "material", submenu: opcionesHistorialCreaciones }] : []),
            // Importar y exportar compendios, historial, artes de la sala y personajes (interfazPaqueteMaster.js)
            ...(MODO_MASTER ? [{ clave: "paqueteMaster", etiqueta: "Máster", icono: "compendio", submenu: () => [
                // NPC, objetos comunes y artes por campaña (interfazBiblioteca.js)
                { clave: "biblioteca", etiqueta: "Biblioteca de campañas…", icono: "compendio" },
                { clave: "exportarMaster", etiqueta: "Exportar…", icono: "guardar" },
                { clave: "importarMaster", etiqueta: "Importar…", icono: "cargar" },
                // Protagonistas y personajes elegidos para el generador de contenido (exportarGrupo.js)
                { clave: "exportarGrupo", etiqueta: "Exportar grupo…", icono: "grupo" },
                // % de cada habilidad para la tabla de dificultad de las tiradas (interfazDificultad.js)
                { clave: "configDificultad", etiqueta: "Dificultad de tiradas…", icono: "dado" }
            ] }] : []),
            // Volúmenes por tipo y nombres largos de la cabecera (interfazConfiguracion.js)
            { clave: "configuracion", etiqueta: "Configuración…", icono: "ajustes" },
            { clave: "historial", etiqueta: "Historial de avisos", icono: "historial" },
            estaSilenciado()
                ? { clave: "sonido", etiqueta: "Activar audio", icono: "silencio" }
                : { clave: "sonido", etiqueta: "Silenciar audio", icono: "sonido" }
        ],
        alElegir: (clave, menu) => {
            // Cargar, guardar y la ficha nueva son del dueño: con la mascota en la ficha, se vuelve a él antes
            if (["cargar", "guardar", "nueva", "guardarNube", "cargarNube"].includes(clave)) volverAPropietario();
            switch (clave) {
                case "cuenta":
                case "sala":
                case "cargarNube":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    ({ cuenta: abrirCuenta, sala: abrirSala, cargarNube: abrirPersonajesNube })[clave]();
                    break;
                case "guardarNube":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    guardarEnNube();
                    break;
                case "cargar":
                    // El selector de fichero tiene que abrirse dentro del clic; al cargar suena "linkStart"
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    document.getElementById("fileInput").click();
                    break;
                case "guardar":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    personaje.guardarJSON();
                    marcarGuardado();
                    break;
                case "nueva": {
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    // Modo máster: un personaje nuevo más (el actual sigue guardado)
                    if (MODO_MASTER) {
                        abrirPerfilMaster({ crear: true });
                        break;
                    }
                    comprobarCambios();
                    const pregunta = hayCambiosSinGuardar
                        ? "La ficha actual tiene cambios sin guardar. ¿Empezar una ficha nueva y perderlos?"
                        : "¿Empezar una ficha nueva? La actual se quitará de la pantalla.";
                    confirmarSao({ titulo: "Nueva ficha", texto: pregunta }).then(ok => {
                        if (!ok) return;
                        cargarFicha(JSON.parse(new PJ().toJSONString()));
                        setIdPersonajeNube(null);
                    });
                    break;
                }
                case "exportarMaster":
                case "exportarGrupo":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    (clave === "exportarMaster" ? abrirExportarMaster : abrirExportarGrupo)();
                    break;
                case "biblioteca":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    abrirBiblioteca();
                    break;
                case "configDificultad":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    abrirConfigDificultad();
                    break;
                case "configuracion":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    abrirConfiguracion();
                    break;
                case "importarMaster":
                    // El selector de fichero tiene que abrirse dentro del clic
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    elegirFicheroMaster();
                    break;
                case "verHistorialCreaciones":
                case "exportarHistorialCreaciones":
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    if (clave === "verHistorialCreaciones") abrirHistorialCreaciones();
                    else exportarHistorialCreaciones();
                    break;
                case "importarHistorialCreaciones":
                    // El selector de fichero tiene que abrirse dentro del clic
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    document.getElementById("fileHistorialCreaciones").click();
                    break;
                case "historial": {
                    reproducir("click");
                    menu.cerrar({ sonido: false });
                    const ventana = document.getElementById("modalHistorialPopups");
                    ventana.dataset.sinSonidoAbrir = "1";
                    bootstrap.Modal.getOrCreateInstance(ventana).show();
                    break;
                }
                case "sonido":
                    // El menú sigue abierto para ver el cambio; al activar suena el click
                    setSilenciado(!estaSilenciado());
                    reproducir("click");
                    menu.actualizar();
                    break;
            }
        }
    });
}

/* Menú Social: Amigos y Grupo, cada uno con su submenú (ventanas en interfazOnline.js) _ */
let menuSocial = null;

const opcionesGrupo = () => {
    const grupo = getGrupoSala();
    if (!grupo) return [{ clave: "crearGrupo", etiqueta: "Crear grupo", icono: "anadirAmigo" }];
    return [
        { clave: "verGrupo", etiqueta: `Ver grupo (${grupo.miembros.length}/6)`, icono: "grupo" },
        ...(grupo.soyLider ? [{ clave: "invitarGrupo", etiqueta: "Invitar", icono: "anadirAmigo" }] : []),
        { clave: "salirGrupo", etiqueta: "Salir del grupo", icono: "salir" }
    ];
};

function inicializarSocial() {
    menuSocial = crearMenuSao({
        boton: document.getElementById("btnSocial"),
        menu: document.getElementById("menuSocial"),
        opciones: () => [
            { clave: "perfil", etiqueta: "Perfil", icono: "personaje" },
            { clave: "amigos", etiqueta: "Amigos", icono: "amigos", submenu: () => [
                { clave: "verAmigos", etiqueta: `Ver amigos (${personaje.amigos.length})`, icono: "amigos" },
                { clave: "anadirAmigo", etiqueta: "Añadir amigo", icono: "anadirAmigo" }
            ] },
            { clave: "grupo", etiqueta: "Grupo", icono: "grupo", submenu: opcionesGrupo },
            // Solo los protagonistas tienen diario (casilla del perfil)
            ...(personaje.protagonista ? [{ clave: "diario", etiqueta: "Diario", icono: "diario" }] : [])
        ],
        alElegir: (clave, menu) => {
            const acciones = {
                perfil: abrirPerfilSegunModo,
                diario: abrirDiario,
                verAmigos: abrirAmigos,
                anadirAmigo: abrirAnadirAmigo,
                crearGrupo,
                verGrupo: () => abrirGrupo(),
                invitarGrupo: () => abrirGrupo(),
                salirGrupo
            };
            if (!acciones[clave]) return;
            reproducir("click");
            menu.cerrar({ sonido: false });
            acciones[clave]();
        }
    });
}

/* Diario del protagonista (#modalDiario; reglas en diario.js) ________________
   Una página a la vista en un div contenteditable. El formato se aplica con document.execCommand
   (sin dependencias) y cada cambio se guarda saneado en personaje.diario[paginaDiario]; el aviso
   de cambios sin guardar ya escucha los eventos input del documento. */
let paginaDiario = 0;
const editorDiario = document.getElementById("editorDiario");

function abrirDiario() {
    const modalEl = document.getElementById("modalDiario");
    modalEl.dataset.sinSonidoAbrir = "1"; // como el resto de opciones del menú: solo suena el click
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/* Pinta la página actual, el número y el estado de los botones */
function pintarDiario() {
    paginaDiario = Math.min(Math.max(0, paginaDiario), personaje.diario.length - 1);
    editorDiario.innerHTML = personaje.diario[paginaDiario];
    const total = personaje.diario.length;
    // Los dos navegadores (abajo y la miniatura de arriba)
    document.querySelectorAll("#modalDiario .navegador-paginas").forEach(nav => {
        const input = nav.querySelector(".input-pagina-diario");
        input.max = total;
        if (document.activeElement !== input) input.value = paginaDiario + 1;
        nav.querySelector(".total-paginas-diario").textContent = nav.classList.contains("mini") ? `/ ${total}` : `de ${total}`;
        nav.querySelectorAll('[data-ir="primera"], [data-ir="anterior"]').forEach(b => { b.disabled = paginaDiario === 0; });
        nav.querySelectorAll('[data-ir="siguiente"], [data-ir="ultima"]').forEach(b => { b.disabled = paginaDiario >= total - 1; });
    });
    const botonAnadir = document.getElementById("btnAnadirPaginaDiario");
    const motivo = motivoNoAnadirPagina(personaje);
    botonAnadir.disabled = Boolean(motivo);
    botonAnadir.title = motivo || "Añadir una página detrás de esta";
    document.getElementById("btnBorrarPaginaDiario").title = total > 1 ? "Borrar página" : "Vaciar página";
    document.getElementById("avisoDiario").textContent = "";
    actualizarBotonesFormato();
}

/* ¿El cursor está en una línea de título? */
function enTituloDiario() {
    try {
        return document.queryCommandValue("formatBlock").toLowerCase().replace(/[<>]/g, "") === ETIQUETA_TITULO_DIARIO;
    } catch {
        return false;
    }
}

/* Marca los botones de formato que están activos donde está el cursor */
function actualizarBotonesFormato() {
    const enEditor = document.activeElement === editorDiario;
    document.querySelectorAll(".barra-diario [data-formato]").forEach(boton => {
        let activo = false;
        try {
            activo = enEditor && (boton.dataset.formato === "titulo" ? enTituloDiario() : document.queryCommandState(boton.dataset.formato));
        } catch { /* sin soporte */ }
        boton.classList.toggle("activo", activo);
    });
}

/* Aplica un formato de la barra. El título convierte la línea en <h3> (o la devuelve a texto normal) */
function aplicarFormatoDiario(formato) {
    if (formato === "titulo") {
        document.execCommand("formatBlock", false, enTituloDiario() ? "<div>" : `<${ETIQUETA_TITULO_DIARIO}>`);
    } else {
        document.execCommand(formato, false, null);
    }
}

function guardarPaginaDiario() {
    personaje.diario[paginaDiario] = sanearHtmlDiario(editorDiario.innerHTML);
}

function avisoPaginaLlena() {
    document.getElementById("avisoDiario").textContent =
        `La página está llena (máximo ${MAX_CARACTERES_PAGINA.toLocaleString("es-ES")} caracteres). Sigue en otra página.`;
}

function inicializarDiario() {
    const modalEl = document.getElementById("modalDiario");
    modalEl.querySelectorAll("[data-icono]").forEach(boton => { boton.innerHTML = iconoSao(boton.dataset.icono); });
    modalEl.addEventListener("show.bs.modal", pintarDiario);
    modalEl.addEventListener("shown.bs.modal", () => editorDiario.focus());

    // Formato: mousedown sin foco para no perder la selección del editor
    const barra = modalEl.querySelector(".barra-diario");
    barra.addEventListener("mousedown", (e) => { if (e.target.closest("[data-formato]")) e.preventDefault(); });
    barra.addEventListener("click", (e) => {
        const boton = e.target.closest("[data-formato]");
        if (!boton) return;
        editorDiario.focus();
        aplicarFormatoDiario(boton.dataset.formato); // dispara input: se guarda solo
        actualizarBotonesFormato();
    });
    document.addEventListener("selectionchange", () => {
        if (modalEl.classList.contains("show")) actualizarBotonesFormato();
    });

    editorDiario.addEventListener("input", guardarPaginaDiario);
    // Página llena: no se escribe más (borrar sí)
    editorDiario.addEventListener("beforeinput", (e) => {
        if (e.inputType.startsWith("insert") && paginaLlena(editorDiario.innerHTML)) {
            e.preventDefault();
            avisoPaginaLlena();
        }
    });
    // Pegar: solo el formato permitido (o texto plano)
    editorDiario.addEventListener("paste", (e) => {
        e.preventDefault();
        const html = e.clipboardData.getData("text/html");
        const texto = e.clipboardData.getData("text/plain");
        const pegado = html ? sanearHtmlDiario(html) : escaparHtml(texto).replace(/\n/g, "<br>");
        if (editorDiario.innerHTML.length + pegado.length > MAX_CARACTERES_PAGINA) {
            avisoPaginaLlena();
            return;
        }
        document.execCommand("insertHTML", false, pegado);
    });

    const irA = (pagina) => {
        reproducir("click");
        paginaDiario = pagina;
        pintarDiario();
        editorDiario.focus();
    };
    // Navegadores de páginas (abajo y miniatura arriba): botones y número escrito (Intro o al salir del campo)
    modalEl.querySelectorAll(".navegador-paginas").forEach(nav => {
        nav.addEventListener("click", (e) => {
            const boton = e.target.closest("[data-ir]");
            if (!boton || boton.disabled) return;
            const destino = { primera: 0, anterior: paginaDiario - 1, siguiente: paginaDiario + 1, ultima: personaje.diario.length - 1 };
            irA(destino[boton.dataset.ir]);
        });
        const input = nav.querySelector(".input-pagina-diario");
        input.addEventListener("change", () => {
            const numero = parseInt(input.value, 10);
            if (!Number.isFinite(numero)) { input.value = paginaDiario + 1; return; }
            const destino = Math.min(Math.max(1, numero), personaje.diario.length) - 1;
            input.blur(); // así pintarDiario puede reescribir el número
            if (destino === paginaDiario) pintarDiario();
            else irA(destino);
        });
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); input.blur(); } // al salir salta change si ha cambiado
        });
        input.addEventListener("focus", () => input.select());
    });
    document.getElementById("btnAnadirPaginaDiario").addEventListener("click", () => {
        const resultado = anadirPagina(personaje, paginaDiario);
        if (!resultado.ok) {
            mostrarPopupInfo("Diario", resultado.resumen.map(escaparHtml));
            return;
        }
        comprobarCambios();
        irA(resultado.indice);
    });
    document.getElementById("btnBorrarPaginaDiario").addEventListener("click", async () => {
        reproducir("click");
        const unica = personaje.diario.length <= 1;
        const ok = await confirmarSao({
            titulo: unica ? "Vaciar página" : "Borrar página",
            texto: unica ? "¿Vaciar la página? Su texto se perderá." : `¿Borrar la página ${paginaDiario + 1}? Su texto se perderá.`
        });
        if (!ok) return; // al volver de la confirmación la ventana se repinta sola (show.bs.modal)
        paginaDiario = borrarPagina(personaje, paginaDiario);
        comprobarCambios();
        pintarDiario();
    });
}

/* Historial de pop-ups de la sesión (solo en memoria, popups.js) ____________ */
function inicializarHistorialPopups() {
    const ventana = document.getElementById("modalHistorialPopups");
    const lista = document.getElementById("listaHistorialPopups");
    const formatoHora = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    const pintar = () => {
        const entradas = getHistorialPopups().reverse();
        lista.innerHTML = entradas.length
            ? entradas.map(({ hora, html, clases }) => `
                <div class="entrada-historial-popup">
                    <span class="hora-historial-popup">${formatoHora.format(hora)}</span>
                    <div class="${clases} popup-historial">${html}</div>
                </div>`).join("")
            : `<p class="historial-vacio">Sin avisos en esta sesión</p>`;
        // Lo que no se haya usado (recibir, bloquear, convencer, ofertas, apoyo) también se puede pulsar aquí
        lista.querySelectorAll(".entrada-historial-popup").forEach((entrada, i) => {
            if (entradas[i]?.evento) activarEnHistorial(entrada, entradas[i].evento);
        });
    };

    ventana.addEventListener("show.bs.modal", pintar);
    // Si llega un aviso con la ventana abierta, se añade al momento
    document.addEventListener("historialpopups", () => { if (ventana.classList.contains("show")) pintar(); });
    document.getElementById("btnVaciarHistorialPopups").addEventListener("click", () => {
        reproducir("click");
        vaciarHistorialPopups();
    });
}

/* Inventario y baúl (reglas en objetos.js) __________________________________ */
const listaInventarioEl = document.getElementById("listaInventario");
const listaBaulEl = document.getElementById("listaBaul");
/* Fila del inventario que está mostrando sus formas de usar (p. ej. qué mano), o null */
let eleccionUso = null;
let eleccionBaul = null; // índice del baúl que está eligiendo dónde equiparse

const ETIQUETAS_ATRIBUTO = Object.fromEntries(GRUPOS_ATRIBUTOS.flatMap(([, atributos]) => atributos));
const ETIQUETAS_ARMADURA = { pesada: "Armadura pesada", media: "Armadura media", ligera: "Armadura ligera", ropa: "Ropa", real: "Armadura real" };

const conSigno = (numero) => `${numero > 0 ? "+" : ""}${numero}`;

/* Un modificador en texto: "+2 Combate"; los de compartir (oníricas), "Compartir experiencia con Asuna" */
function textoModificador(mod) {
    if (esModificadorCompartir(mod.modificado)) {
        return `${MODIFICADORES_COMPARTIR[mod.modificado]} ${mod.con?.id ? `con ${mod.con.nombre || "un compañero"}` : "(sin elegir)"}`;
    }
    return `${conSigno(Number(mod.numero) || 0)} ${ETIQUETAS_ATRIBUTO[mod.modificado] ?? mod.modificado}`;
}

function textoModificadores(mods) {
    return (mods || []).map(textoModificador).join(", ");
}

/* Tipo "Cinturón" del formulario de objetos: solo visual, se guarda como accesorio con `cinturon` */
const TIPO_CINTURON_FORM = "cinturon";

/* Etiqueta del tipo de un equipo; con el equipo entero, un accesorio con cinturón sale como "Cinturón" */
function etiquetaTipoEquipo(tipo, equipo = null) {
    if ((tipo === TIPO_ACCESORIO && equipo?.cinturon) || tipo === TIPO_CINTURON_FORM) return "Cinturón";
    return ARMAS[tipo]?.etiqueta ?? ETIQUETAS_ARMADURA[tipo] ?? (tipo === TIPO_ACCESORIO ? "Accesorio"
        : tipo === TIPO_RELIQUIA ? "Reliquia" : tipo || "Sin tipo");
}

function iconoObjeto(objeto) {
    if (esCristalElemental(objeto)) return "cristalElemental";
    if (objeto.tipo !== "equipo") return TIPOS_OBJETO[objeto.tipo]?.icono ?? "material";
    const tipo = objeto.equipo?.tipo;
    if (ARMAS[tipo]) return tieneIconoSao(tipo) ? tipo : "otros";
    if (tipo === TIPO_RELIQUIA) return "reliquia";
    if (tipo === TIPO_CINTURON_FORM || (tipo === TIPO_ACCESORIO && objeto.equipo?.cinturon)) return "cinturon";
    return tipo === TIPO_ACCESORIO ? "accesorio" : "armadura";
}

/* Valores elementales con valor, p. ej. "+3 fuego, +2 hielo" o "res. fuego 5" */
function textoElemental(valores, prefijo) {
    return DEBILIDADES.filter(elemento => Number(valores?.[elemento]) > 0 || (prefijo === "×" && Number(valores?.[elemento]) < 0))
        .map(elemento => {
            const etiqueta = TIPOS_DANNO[elemento].etiqueta.toLowerCase();
            return prefijo === "+" ? `+${valores[elemento]} ${etiqueta}` : `${prefijo}${etiqueta} ${valores[elemento]}`;
        })
        .join(", ");
}

/* Daño, defensa o armadura de un equipo (sin tipo ni modificadores), p. ej. "daño 4 · una mano" */
function valoresEquipo(equipo) {
    const partes = [];
    if (ARMAS[equipo.tipo]?.escudo) {
        partes.push(`defensa ${equipo.defensa || 0}`);
        if (bloqueosEscudo(equipo) > 1) partes.push(`bloquea ${bloqueosEscudo(equipo)} ataques`);
    }
    else if (ARMAS[equipo.tipo]?.instrumento) {
        const objetivos = objetivosInstrumento(equipo);
        partes.push(`${objetivos} objetivo${objetivos === 1 ? "" : "s"}`, ARMAS[equipo.tipo].manos === 2 ? "dos manos" : "una mano");
    } else if (ARMAS[equipo.tipo]) {
        partes.push(`daño ${equipo.danno || 0}`, ARMAS[equipo.tipo].manos === 2 ? "dos manos" : "una mano");
        // Arma de fuego: cargador y disparos (con balas infinitas, que solo cuentan en un NPC, el daño de la bala)
        if (ARMAS[equipo.tipo].fuego) {
            const disparos = Math.max(1, Number(equipo.disparos) || 1);
            partes.push(equipo.balasInfinitas ? `balas infinitas en NPC (bala ${equipo.dannoBala || 0})` : `cargador ${equipo.balas?.length ?? 0}/${equipo.cargador || 1}`,
                `${disparos} disparo${disparos === 1 ? "" : "s"}`);
        }
        const elemental = textoElemental(equipo.dannoElemental, "+");
        if (elemental) partes.push(elemental);
        const estados = describirEstadosAlAcertar(equipo.estadosAlAcertar);
        if (estados) partes.push(`al acertar: ${estados}`);
    }
    if (TIPOS_ARMADURA.includes(equipo.tipo)) {
        partes.push(`armadura ${equipo.armadura || 0}`, `−${equipo.penalizacionAtletismo || 0} Atletismo`);
        const resistencias = textoElemental(equipo.resistencias, "res. ");
        if (resistencias) partes.push(resistencias);
    }
    return partes.join(" · ");
}

/* Compendio de objetos comunes (interfazCompendioObjetos.js) ___________________ */

/* Un equipo puesto como objeto del inventario */
const equipoComoObjeto = (equipo) => cargarObjeto({
    tipo: "equipo", nombre: equipo.nombre?.trim() || ARMAS[equipo.tipo]?.etiqueta || "Equipo",
    descripcion: equipo.descripcion ?? "", cantidad: 1, equipo: JSON.parse(JSON.stringify(equipo))
});

/** Objetos del personaje en pantalla para añadirlos al compendio: [{ grupo, objeto }] */
function objetosDeLaFicha() {
    const pj = personaje;
    const equipados = [
        ...[pj.manoDerecha, pj.manoIzquierda, pj.equipoArmadura].filter(e => e?.tipo && e.tipo !== "ninguno"),
        ...pj.accesorios.filter(acc => !accesorioVacio(acc)),
        ...(pj.esNpc ? partesExtra(pj).map(p => p.equipo).filter(e => e?.tipo) : [])
    ];
    // Un arma a dos manos está en las dos manos: una sola vez
    const unicos = equipados.filter((e, i) => equipados.indexOf(e) === i);
    return [
        ...unicos.map(e => ({ grupo: "Equipado", objeto: equipoComoObjeto(e) })),
        ...pj.inventario.filter(Boolean).map(objeto => ({ grupo: "Inventario", objeto })),
        ...pj.baul.map(objeto => ({ grupo: "Baúl", objeto })),
        ...(pj.botin ?? []).map(objeto => ({ grupo: "Botín", objeto }))
    ];
}

/**
 * Añade una unidad de un objeto del compendio al inventario del personaje de la ficha. Si no cabe va al baúl:
 * el máster siempre; un jugador solo en la base (fuera de ella no se añade). Devuelve { ok, texto }.
 */
function darObjetoDelCompendio(objeto) {
    if (!objeto) return { ok: false, texto: "Ese objeto ya no está en el compendio." };
    const motivo = compendioObjetos.motivoNoSacar(objeto, { esMaster: MODO_MASTER, esUnderworld: Boolean(personaje.esUnderworld) });
    if (motivo) return { ok: false, texto: `${motivo}.` };
    const alBaul = MODO_MASTER || baulAccesible(personaje);
    if (cabenEnInventario(personaje, objeto) < objeto.cantidad && !alBaul) {
        return { ok: false, texto: "No queda espacio en el inventario." };
    }
    const resto = anadirAInventario(personaje, objeto);
    if (resto > 0) anadirABaul(personaje, { ...objeto, cantidad: resto });
    personaje.calcularCaracteristicas();
    actualizarTodo();
    return { ok: true, texto: `${objeto.nombre} añadido ${resto > 0 ? "al baúl (no cabía en el inventario)" : "al inventario"}.` };
}

/* Ficha resumida (resumenFicha.js) _________________________________________ */
// La ven los compañeros de grupo (la piden con un evento privado, interfazOnline.js) y tú en tu perfil.

/** Tu ficha resumida, lista para enviar */
function resumenPropio(pj = personaje) {
    return crearResumenFicha(pj, { detalleArte, detalleEfecto, etiquetaTipoEquipo, valoresEquipo, textoModificadores });
}

/* Personaje de esta pestaña de una instancia: en modo máster, "m-<id>" es uno de sus personajes, el de la ficha o
   uno guardado en local (interfazMaster.js). Cualquier otra, el de la ficha. */
const idDeInstancia = (instancia) => (MODO_MASTER && instancia?.startsWith("m-") ? instancia.slice(2) : null);
const esElDeLaFicha = (id) => !id || (!lectura && id === personaje.idPersonaje);
function leerPersonajeDeInstancia(instancia) {
    const destino = destinoMascota(instancia);
    if (destino?.tipo === "dueno") return propietarioPj;
    if (destino?.tipo === "cristal") return pjDeCristal(duenoActual().objetosClave[destino.indice]) ?? personaje;
    const id = idDeInstancia(instancia);
    return esElDeLaFicha(id) ? personaje : (leerPersonajeMaster(id) ?? personaje);
}
/* Aplica un cambio (fn(pj)) al personaje de esa instancia y lo guarda; devuelve lo que devuelva fn */
function conPersonajeDeInstancia(instancia, fn) {
    const destino = destinoMascota(instancia);
    if (destino?.tipo === "ninguno") return undefined; // una mascota que ya no está en sus cristales
    if (destino?.tipo === "dueno" || destino?.tipo === "cristal") {
        const cristal = destino.tipo === "cristal" ? duenoActual().objetosClave[destino.indice] : null;
        const pj = cristal ? pjDeCristal(cristal) : propietarioPj;
        if (!pj) return undefined;
        const resultado = fn(pj);
        if (cristal) {
            guardarPjEnCristal(cristal, pj);
            if (pj.vida <= 0 && cristal.invocada) agrietarMascota(destino.indice, pj.nombre);
        }
        actualizarTodo();
        return resultado;
    }
    const id = idDeInstancia(instancia);
    if (esElDeLaFicha(id)) {
        const resultado = fn(personaje);
        actualizarTodo();
        return resultado;
    }
    return conPersonajeMaster(id, fn);
}

/* Mascotas en la ficha (mascotas.js) ____________________________________________
 * Con una mascota invocada, el jugador la pone en la ficha para actuar con ella pulsando su fila del grupo (y la suya
 * para volver). Se usa el mismo objeto personaje (como el máster con los suyos): se carga la ficha de la mascota y el
 * dueño queda aparte en propietarioPj. La caché, los cambios sin guardar, cargar y guardar son siempre del dueño, con
 * la mascota al día en su cristal (jsonDeLaFicha). La mascota solo actúa en combate: body.modo-mascota bloquea el resto
 * (BLOQUEADOS_MASCOTA, CAMPOS_BLOQUEADOS_MASCOTA). Descansa y cambia de zona con su dueño. */
function viendoMascota() { return propietarioPj !== null; }
function duenoActual() { return propietarioPj ?? personaje; }

/* La mascota en la ficha se copia a su cristal (en el dueño) */
function sincronizarMascota() {
    if (!viendoMascota()) return;
    const indice = indiceCristalDe(propietarioPj, personaje.idPersonaje);
    if (indice >= 0) guardarPjEnCristal(propietarioPj.objetosClave[indice], personaje);
}

/* La ficha que se guarda (caché, cambios sin guardar): siempre el dueño, con su mascota al día */
function jsonDeLaFicha() {
    if (!viendoMascota()) return personaje.toJSONString();
    sincronizarMascota();
    return propietarioPj.toJSONString();
}

/** Pone en la ficha la mascota invocada. Devuelve false si no se puede */
function cambiarAMascota() {
    if (viendoMascota() || lectura || MODO_MASTER) return false;
    const indice = mascotaInvocada(personaje);
    if (indice < 0) return false;
    const json = personaje.objetosClave[indice].mascota.json;
    const dueno = new PJ();
    dueno.cargarJSON(JSON.parse(personaje.toJSONString()));
    propietarioPj = dueno;
    personaje.cargarJSON(JSON.parse(json));
    personaje.esMascota = true;
    desbloqueosNaturalesVistos = null;
    actualizarTodo();
    return true;
}

/** Vuelve a poner al dueño en la ficha (la mascota queda en su cristal, al día) */
function volverAPropietario() {
    if (!viendoMascota()) return false;
    sincronizarMascota();
    const json = propietarioPj.toJSONString();
    propietarioPj = null;
    personaje.cargarJSON(JSON.parse(json));
    desbloqueosNaturalesVistos = null;
    actualizarTodo();
    return true;
}

/* Cargar otra ficha: la mascota en pantalla se olvida (la ficha cargada trae sus cristales) */
function olvidarMascotaEnFicha() {
    propietarioPj = null;
}

/** Cambia la ficha al personaje de esta pestaña con esa instancia (tú o tu mascota), desde el grupo */
function cambiarFichaLocal(instancia) {
    if (instancia?.startsWith("p-")) return cambiarAMascota();
    return volverAPropietario();
}

/* La mascota de la ficha se ha quedado sin vida: vuelve al cristal agrietado y la ficha pasa al dueño */
function comprobarMascotaCaida() {
    if (!viendoMascota() || personaje.vida > 0) return false;
    const nombre = personaje.nombre;
    const id = personaje.idPersonaje;
    volverAPropietario();
    agrietarMascota(indiceCristalDe(personaje, id), nombre);
    actualizarTodo();
    return true;
}

/* Agrieta el cristal (en el dueño) y lo cuenta a la sala */
function agrietarMascota(indice, nombre) {
    if (indice < 0) return;
    agrietar(duenoActual(), indice);
    turnos.delete(idMascotaDeCristal(duenoActual().objetosClave[indice]));
    emitirEvento("objeto", {
        titulo: nombre || "Mascota", subtitulo: "Vuelve a su cristal",
        lineas: ["Se ha quedado sin vida y el cristal se ha agrietado. Solo el máster puede revivirla."]
    });
}

/* Instancia de un personaje de esta pestaña que no es la ficha: el dueño ({ tipo: "dueno" }) con la mascota en
   pantalla, o una mascota guardada en un cristal ({ tipo: "cristal", indice }); "ninguno" si es "p-" y no está.
   null: no es de las mascotas (lo de siempre) */
function destinoMascota(instancia) {
    if (MODO_MASTER || lectura || !instancia) return null;
    if (instancia.startsWith("p-")) {
        const id = instancia.slice(2);
        if (viendoMascota() && personaje.idPersonaje === id) return null; // la de la ficha
        const indice = indiceCristalDe(duenoActual(), id);
        return indice >= 0 ? { tipo: "cristal", indice } : { tipo: "ninguno" };
    }
    if (viendoMascota() && instancia === getInstancia()) return { tipo: "dueno" };
    return null;
}

/* Cristales de un personaje para el máster: [{ id, nombre, pendientes, agrietado, invocada }] */
function listaMascotas(pj) {
    return (pj.objetosClave ?? []).filter(esCristalMascota).map(resumenCristal).filter(Boolean)
        .map(({ id, nombre, pendientes, agrietado, invocada }) => ({ id, nombre, pendientes, agrietado, invocada }));
}

/* La mascota invocada para la sala y el grupo (su fila y su estado), o null: con los valores al momento si está en
   la ficha y, si no, los de su cristal. Con la franja del dueño (su notoriedad) */
function datosMascotaParaSala() {
    if (MODO_MASTER || lectura) return null;
    const dueno = duenoActual();
    const indice = mascotaInvocada(dueno);
    if (indice < 0) return null;
    const cristal = dueno.objetosClave[indice];
    const r = viendoMascota() ? resumenDePj(personaje) : resumenCristal(cristal);
    if (!r) return null;
    return {
        id: r.id, instancia: `p-${r.id}`, nombre: r.nombre, mascota: true,
        vida: r.vidaMax > 0 ? r.vida / r.vidaMax : 0, pv: r.vida, pvMax: r.vidaMax,
        pa: r.paMax > 0 ? r.pa / r.paMax : 0, nivel: r.nivel, estados: r.estados, iniciativa: r.iniciativa,
        turno: turnoDe(r.id), notoriedad: dueno.notoriedad, pendientes: r.pendientes, enFicha: viendoMascota()
    };
}

/* Filas de esta pestaña en el grupo de la cabecera (interfazOnline.js): tú y tu mascota invocada, con los valores
   al momento; enFicha = el que está en pantalla (lleva la flecha) */
function filasLocalesGrupo() {
    if (MODO_MASTER || lectura) return [];
    const dueno = duenoActual();
    const propio = estadoParaGrupo(dueno);
    const filas = [{ ...propio, instancia: getInstancia(), nombre: dueno.nombre, enFicha: !viendoMascota() }];
    const mascota = datosMascotaParaSala();
    if (mascota) filas.push(mascota);
    return filas;
}

/* Bloqueo de la ficha de la mascota: solo actúa en combate (turno, ataques, artes, efectos, daño, estados y
   modificadores temporales). Lo demás lo cambia el máster; los descansos y la zona van con el dueño */
const BLOQUEADOS_MASCOTA = [
    "#btnInventario", "#btnZona", "#anadirParteNpc", "#listaPartesNpc button", "#anadirTiradaNpc",
    "#tiradasNpcDiv [data-accion='quitar']", ".btn-extras-equipo", "#btnCatalogoArtesNpc", "#btnCrearArteNpc",
    "#btnCrearOnirica", ...["editar", "borrar", "desequipar", "equipar", "editarSala", "quitarSala", "anadir"]
        .map(accion => `#modalArtesEquipadas [data-accion='${accion}']`)
].join(", ");
const CAMPOS_BLOQUEADOS_MASCOTA = "#valoresCombateDiv input, #tiradasNpcDiv input, #comportamientoCombate, #nivel, #experiencia";

let ultimoAvisoMascota = 0;
function bloquearEnMascota(e) {
    if (!viendoMascota() || !(e.target instanceof Element)) return;
    const objetivo = e.target;
    // Los descansos van con el dueño: con la mascota, Play solo empieza el turno (zona no segura)
    const bloqueado = objetivo.closest(BLOQUEADOS_MASCOTA)
        || (objetivo.closest("#btnIniciarTurno") && personaje.zona !== "noSegura");
    if (!bloqueado) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (Date.now() - ultimoAvisoMascota < 3000) return;
    ultimoAvisoMascota = Date.now();
    mostrarPopupInfo("Mascota", [escaparHtml(`Con ${personaje.nombre || "tu mascota"} solo puedes actuar en combate: lo demás lo cambia el máster, y los descansos y la zona van con su dueño.`)]);
}
document.addEventListener("click", bloquearEnMascota, true);

/* Debug (?debug): un cristal de mascota de prueba, sin máster */
function crearMascotaPrueba(nombre = "Pina") {
    volverAPropietario();
    const mascota = new PJ();
    mascota.esNpc = true;
    mascota.esMascota = true;
    mascota.nombre = nombre;
    mascota.calcularCaracteristicas();
    mascota.vida = mascota.vidaMax;
    personaje.objetosClave.push({ nombre: `Cristal de ${nombre}`, descripcion: "Mascota de prueba", mascota: { json: mascota.toJSONString(), agrietado: false } });
    actualizarTodo();
    return `Cristal de ${nombre} añadido a los objetos clave`;
}

/* Debug: prueba el ciclo de una mascota sobre la ficha actual y la deja como estaba. Devuelve la lista de fallos */
function comprobarMascota() {
    if (MODO_MASTER || lectura) return ["Solo en una ficha de jugador"];
    const fallos = [];
    const comprobar = (condicion, texto) => { if (!condicion) fallos.push(texto); };
    volverAPropietario();
    const antes = personaje.toJSONString();
    const guardadaAntes = fichaGuardada;
    try {
        personaje.zona = "segura"; // sin gastar manos
        crearMascotaPrueba("Prueba");
        const indice = personaje.objetosClave.length - 1;
        comprobar(invocarMascota(personaje, indice, () => true).ok, "No se ha podido invocar");
        comprobar(mascotaInvocada(personaje) === indice, "No queda invocada");
        comprobar(cambiarAMascota(), "No cambia a la mascota");
        comprobar(personaje.esMascota && viendoMascota(), "La ficha no es la mascota");
        comprobar(document.body.classList.contains("modo-mascota"), "Falta body.modo-mascota");
        const id = personaje.idPersonaje;
        personaje.vida = Math.max(1, personaje.vida - 1);
        const vida = personaje.vida;
        const dueno = JSON.parse(jsonDeLaFicha());
        comprobar(!dueno.esNpc, "La caché guardaría la mascota en vez del dueño");
        comprobar(pjDeCristal(cargarObjetosClave(dueno.objetosClave)[indice])?.vida === vida, "La caché no lleva la mascota al día");
        comprobar(volverAPropietario() && !personaje.esMascota, "No vuelve al dueño");
        comprobar(pjDeCristal(personaje.objetosClave[indice])?.vida === vida, "El cristal no guarda la vida de la mascota");
        const recargado = new PJ();
        recargado.cargarJSON(JSON.parse(personaje.toJSONString()));
        comprobar(recargado.objetosClave[indice]?.invocada && resumenCristal(recargado.objetosClave[indice])?.id === id, "Al cargar se pierde el cristal o la invocación");
        cambiarAMascota();
        personaje.vida = 0;
        actualizarTodo();
        comprobar(!viendoMascota(), "A 0 PV no vuelve al dueño");
        comprobar(personaje.objetosClave[indice]?.mascota.agrietado && !personaje.objetosClave[indice].invocada, "A 0 PV no se agrieta");
        comprobar(Boolean(motivoNoInvocar(personaje, indice)), "Agrietado se puede invocar");
        const copia = pjDeCristal(personaje.objetosClave[indice]);
        copia.setExp(copia.experienciaMax * 3);
        comprobar(copia.nivelesPendientes >= 2, "La EXP no marca los niveles por revisar");
    } catch (error) {
        fallos.push(`Error: ${error.message}`);
    } finally {
        olvidarMascotaEnFicha();
        personaje.cargarJSON(JSON.parse(antes));
        fichaGuardada = guardadaAntes;
        actualizarTodo();
    }
    return fallos;
}

/* Cristales que manda el máster (interfazMaster.js, "Mascotas de los jugadores"): solo los del máster de la sala */
const MAX_CARACTERES_MASCOTA = 18000; // como en interfazMaster.js: los eventos de la sala tienen un límite

/* Cristal recibido (validado), sin invocar */
function cristalRecibido(datos) {
    const [cristal] = cargarObjetosClave([datos]);
    if (!cristal?.mascota) return null;
    delete cristal.invocada;
    return cristal;
}

/* Cambia los cristales del dueño con el dueño en la ficha (si la mascota estaba en ella, vuelve después si puede) */
function conCristalesDelDueno(id, fn) {
    const estaba = viendoMascota() && personaje.idPersonaje === id;
    if (estaba) volverAPropietario();
    fn(personaje);
    actualizarTodo();
    if (estaba && mascotaInvocada(personaje) === indiceCristalDe(personaje, id)) cambiarAMascota();
}

registrarManejador("mascotaNueva", (evento) => {
    if (MODO_MASTER || !esDelMasterDeSala(evento)) return;
    const cristal = cristalRecibido(evento.datos?.objetoClave);
    if (!cristal) return;
    const id = idMascotaDeCristal(cristal);
    conCristalesDelDueno(id, (pj) => {
        const indice = indiceCristalDe(pj, id);
        if (indice >= 0) pj.objetosClave[indice] = cristal; // ya la tenía: se sustituye
        else pj.objetosClave.push(cristal);
    });
    mostrarPopupInfo("Cristal de mascota", [escaparHtml(`El máster te da ${cristal.nombre}. Está en tus objetos clave.`)]);
});

registrarManejador("mascotaActualizada", (evento) => {
    if (MODO_MASTER || !esDelMasterDeSala(evento)) return;
    const cristal = cristalRecibido(evento.datos?.objetoClave);
    const id = String(evento.datos?.id ?? "");
    if (!cristal || idMascotaDeCristal(cristal) !== id) return;
    conCristalesDelDueno(id, (pj) => {
        const indice = indiceCristalDe(pj, id);
        if (indice < 0) return;
        // Sigue invocada si lo estaba y no se ha agrietado
        if (pj.objetosClave[indice].invocada && !cristal.mascota.agrietado) cristal.invocada = true;
        pj.objetosClave[indice] = cristal;
    });
    mostrarPopupInfo("Cristal de mascota", [escaparHtml(`El máster ha cambiado a la mascota de ${cristal.nombre}.`)]);
});

registrarManejador("mascotaQuitada", (evento) => {
    if (MODO_MASTER || !esDelMasterDeSala(evento)) return;
    const id = String(evento.datos?.id ?? "");
    let nombre = "";
    conCristalesDelDueno(id, (pj) => {
        const indice = indiceCristalDe(pj, id);
        if (indice < 0) return;
        nombre = pj.objetosClave[indice].nombre;
        pj.objetosClave.splice(indice, 1);
    });
    if (nombre) mostrarPopupInfo("Cristal de mascota", [escaparHtml(`El máster se ha llevado ${nombre}.`)]);
});

// El máster pide una mascota para editarla: se le envía el cristal al día (en nombre del dueño)
registrarManejador("pedirMascota", (evento) => {
    if (MODO_MASTER || lectura || !esDelMasterDeSala(evento)) return;
    sincronizarMascota();
    const dueno = duenoActual();
    const id = String(evento.datos?.id ?? "");
    const indice = indiceCristalDe(dueno, id);
    if (indice < 0) return;
    const { invocada: _invocada, ...cristal } = dueno.objetosClave[indice];
    const demasiado = JSON.stringify(cristal).length > MAX_CARACTERES_MASCOTA;
    emitirPrivado("mascotaDatos", {
        para: evento.instancia, id, dueno: { instancia: getInstancia(), nombre: dueno.nombre },
        ...(demasiado ? { error: "La mascota es demasiado grande para enviarla." } : { objetoClave: cristal })
    }, { instancia: getInstancia(), personaje: dueno.nombre }).catch(error => console.warn("No se pudo enviar la mascota al máster:", error));
});

/* Al final de actualizarTodo: campos desactivados con la mascota en la ficha (y vueltos a activar al salir) */
function aplicarBloqueoMascota() {
    const activo = viendoMascota();
    document.body.classList.toggle("modo-mascota", activo);
    document.querySelectorAll(CAMPOS_BLOQUEADOS_MASCOTA).forEach(campo => {
        if (activo && !campo.disabled) {
            campo.disabled = true;
            campo.dataset.bloqueoMascota = "1";
        } else if (!activo && campo.dataset.bloqueoMascota) {
            campo.disabled = false;
            delete campo.dataset.bloqueoMascota;
        }
    });
}

/* HTML de la ficha resumida. Todo el texto se escapa: puede venir de otro jugador.
   perfil: es la tuya (Social → Perfil): la profesión se puede cambiar y se ven amigos, sala y grupo. */
function htmlFichaResumen(resumen, { perfil = false, underworldMaster = false } = {}) {
    const e = escaparHtml;
    const plegable = (titulo, detalle, cuerpo) => cuerpo
        ? `<details class="resumen-plegable"><summary><b>${e(titulo)}</b>${detalle ? ` <small>${e(detalle)}</small>` : ""}</summary>${cuerpo}</details>`
        : `<div class="resumen-plegable sin-detalle"><b>${e(titulo)}</b>${detalle ? ` <small>${e(detalle)}</small>` : ""}</div>`;
    const parrafo = (texto) => (texto ? `<p>${e(texto)}</p>` : "");

    const habilidades = resumen.habilidades.map(h => `
        <div class="resumen-valor"><span>${e(ETIQUETAS_HABILIDAD[h.clave] ?? h.clave)}</span>
            <b>${h.base}</b>${h.efectivo !== h.base ? ` <small title="Con modificadores">(${h.efectivo})</small>` : ""}</div>`).join("");
    const combate = resumen.combate.map(c => {
        const info = VALORES_COMBATE.find(v => v.clave === c.clave);
        return `<div class="resumen-valor" title="${e(info.ayuda)}"><span>${e(info.etiqueta)}</span>
            <b>${formatearNumero(c.valor)}</b>${info.unidad ? ` <small>${e(info.unidad)}</small>` : ""}</div>`;
    }).join("");
    const artes = resumen.artes.map(arte =>
        plegable(arte.nombre, `${arte.tipo === "pasiva" ? "Pasiva" : "Activa"} · ${arte.detalle}`, parrafo(arte.descripcion))).join("");
    const equipo = resumen.equipo.map(item => {
        const efectos = item.efectos.map(ef =>
            `<li><b>${e(ef.nombre)}</b> <small>${ef.tipo === "pasiva" ? "Pasiva" : "Activa"} · ${e(ef.detalle)}</small>${parrafo(ef.descripcion)}</li>`).join("");
        const cuerpo = [item.modificadores ? `<p>Modificadores: ${e(item.modificadores)}</p>` : "", parrafo(item.descripcion),
            efectos ? `<p>Efectos:</p><ul class="resumen-efectos">${efectos}</ul>` : ""].join("");
        return plegable(`${item.ranura}: ${item.nombre}`, [item.tipo, item.valores].filter(Boolean).join(" · "), cuerpo);
    }).join("");

    // Tarjeta de arriba (como la vista previa de los formularios): nombre, nivel, profesión y, en tu perfil, las marcas
    const marcas = perfil
        ? [personaje.esUnderworld ? "Underworld" : "", personaje.protagonista ? "Protagonista" : ""].filter(Boolean) : [];
    const tarjeta = `<div class="fila-objeto vista-previa-sao tarjeta-perfil">
            <span class="objeto-icono">${iconoSao("personaje")}</span>
            <div class="objeto-info">
                <div class="objeto-cabecera"><span class="objeto-nombre">${e(resumen.nombre || "Sin nombre")}</span>${resumen.nivel === null ? "" : `<span class="objeto-cantidad">LV ${resumen.nivel}</span>`}</div>
                <div class="objeto-detalle">${[e(PROFESIONES[resumen.profesion] ?? "Sin profesión"), ...marcas].join(" · ")}</div>
            </div>
        </div>`;

    // Tu perfil: lo que se puede cambiar, en ranuras (estilo SAO). Nombre real, ego y las casillas son solo tuyos
    // (no van en el resumen, así el grupo no los ve); los NPC no los tienen
    const deJugador = perfil && !personaje.esNpc;
    const interruptor = (campo, etiqueta, icono, ayuda, valor) => `<div class="ranura" title="${ayuda}">
            <span class="ranura-icono" data-icono="${icono}"></span>
            <label class="ranura-etiqueta" for="perfil-${campo}">${etiqueta}</label>
            <input type="checkbox" class="check-perfil" id="perfil-${campo}" data-campo="${campo}" ${valor ? "checked" : ""}>
        </div>`;
    const editable = perfil ? `
        <div class="ranura" title="Nombre del personaje">
            <span class="ranura-icono" data-icono="editar"></span>
            <label class="ranura-etiqueta" for="perfilNombre">Nombre</label>
            <input type="text" id="perfilNombre" class="input-nombre-perfil" maxlength="60" value="${e(personaje.nombre)}">
        </div>
        ${deJugador ? `<div class="ranura" title="Solo lo ves tú">
            <span class="ranura-icono" data-icono="personaje"></span>
            <label class="ranura-etiqueta" for="perfilNombreReal">Nombre real</label>
            <input type="text" id="perfilNombreReal" class="input-nombre-real-perfil" maxlength="60" value="${e(personaje.nombreReal)}">
        </div>` : ""}
        <div class="ranura ranura-fichas">
            <span class="ranura-icono" data-icono="material"></span>
            <span class="ranura-etiqueta">Profesión</span>
            <select class="select-profesion-perfil" aria-label="Profesión">
                <option value="" hidden disabled ${PROFESIONES[resumen.profesion] ? "" : "selected"}>Sin profesión</option>${Object.entries(PROFESIONES).map(([clave, etiqueta]) =>
                `<option value="${clave}" ${clave === resumen.profesion ? "selected" : ""}>${etiqueta}</option>`).join("")}</select>
        </div>
        ${deJugador ? `<div class="ranuras-dobles">
            ${interruptor("esUnderworld", "Underworld", "onirica", "Personaje del Underworld: Sacro, daño mágico y habilidades oníricas", personaje.esUnderworld)}
            ${interruptor("protagonista", "Protagonista", "diario", "Protagonista: tiene diario (menú Social) y puntos de ego", personaje.protagonista)}
        </div>
        ${personaje.protagonista ? `<div class="ranura barra-ego" title="Puntos de ego: solo los ves tú">
            <span class="ranura-icono" data-icono="ego"></span>
            <span class="ranura-etiqueta">Puntos de ego</span>
            <b class="cor-total ranura-valor"><span>${personaje.puntosEgo}</span></b>
            <span class="ego-controles">
                <input type="number" class="input-ego" min="1" step="1" value="1" aria-label="Cantidad de puntos de ego">
                <button type="button" class="btn-cor anadir" data-ego="anadir" title="Añadir esta cantidad" aria-label="Añadir puntos de ego">${iconoSao("egoMas")}</button>
                <button type="button" class="btn-cor gastar" data-ego="gastar" title="Quitar esta cantidad" aria-label="Quitar puntos de ego">${iconoSao("egoMenos")}</button>
            </span>
        </div>` : ""}
        <div class="ranura ranura-notoriedad" title="Sube al dañar o matar a otros jugadores. Los demás solo ven el color">
            <span class="ranura-icono" data-icono="personaje"></span>
            <span class="ranura-etiqueta">Notoriedad</span>
            <b class="ranura-valor">${personaje.notoriedad}</b>
            <span class="punto-franja franja-${colorFranja({ notoriedad: personaje.notoriedad })}" aria-hidden="true"></span>
        </div>
        ${personaje.esUnderworld ? htmlHabilidadesUnderworld(personaje, perfilUnderworldAbierto) : ""}` : ""}
        ${htmlDatosPerfil()}` : "";

    // Lo que ven también tus compañeros, en ranuras desplegables (habilidades y valores abiertos)
    const bloque = (icono, titulo, resumenTexto, cuerpo, abierto) => `<details class="ranura-desplegable"${abierto ? " open" : ""}>
            <summary><span class="ranura-icono" data-icono="${icono}"></span><span class="ranura-etiqueta">${titulo}</span><span class="ranura-resumen">${e(resumenTexto)}</span></summary>
            <div class="ranura-cuerpo">${cuerpo}</div>
        </details>`;
    const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

    return `
        ${tarjeta}
        ${editable}
        ${underworldMaster ? htmlUwMaster() : ""}
        ${resumen.comportamiento ? bloque("diario", "Comportamiento en combate", "", `<p class="resumen-comportamiento">${e(resumen.comportamiento)}</p>`, true) : ""}
        ${bloque("percepcion", "Habilidades", "", `<div class="resumen-rejilla">${habilidades}</div>`, true)}
        ${bloque("escudo", "Valores de combate", "", `<div class="resumen-rejilla">${combate}</div>`, true)}
        ${bloque("artes", "Artes equipadas", cuantos(resumen.artes.length, "arte", "artes"), artes || `<p class="lista-vacia">Ninguna.</p>`, false)}
        ${bloque("armadura", "Equipamiento", cuantos(resumen.equipo.length, "pieza", "piezas"), equipo || `<p class="lista-vacia">Nada equipado.</p>`, false)}`;
}

/* Ficha resumida de un jugador en modo lectura, solo para el máster: habilitadas o no, características y
   habilidades del Underworld (htmlUnderworldLectura de interfazMaster.js). "" si no es del Underworld */
function htmlUwMaster() {
    const cuerpo = htmlUnderworldLectura(personaje);
    if (!cuerpo) return "";
    return `<details class="ranura-desplegable" open>
            <summary><span class="ranura-icono" data-icono="onirica"></span><span class="ranura-etiqueta">Underworld</span><span class="ranura-resumen">${personaje.underworldHabilitado ? "Habilitadas" : "Deshabilitadas"}</span></summary>
            <div class="ranura-cuerpo">${cuerpo}</div>
        </details>`;
}

/* Perfil: habilidades del Underworld (solo con Underworld; no van en la ficha resumida). Interruptor para
   habilitarlas y una pastilla por habilidad con su máximo. Lo usa también el perfil del máster. */
function htmlHabilidadesUnderworld(pj, abierto) {
    const filas = Object.entries(HABILIDADES_UNDERWORLD).map(([hab, { etiqueta, max }]) =>
        `<label>${etiqueta} <input type="number" data-hab-uw="${hab}" min="0" max="${max}" value="${pj.habilidadesUnderworld[hab]}"></label>`).join("");
    const resumen = pj.underworldHabilitado ? "Habilitadas" : "Deshabilitadas";
    return `<details class="ranura-desplegable habilidades-underworld"${abierto ? " open" : ""}>
            <summary><span class="ranura-icono" data-icono="onirica"></span><span class="ranura-etiqueta">Habilidades del Underworld</span><span class="ranura-resumen">${resumen}</span></summary>
            <div class="ranura-cuerpo">
                <div class="ranura" title="Mientras están habilitadas se suman a tus habilidades sin gastar puntos (sin pasar del máximo por nivel)">
                    <span class="ranura-icono" data-icono="aceptar"></span>
                    <label class="ranura-etiqueta" for="uwHabilitado-${pj.idPersonaje}">Habilitadas</label>
                    <input type="checkbox" class="check-underworld" id="uwHabilitado-${pj.idPersonaje}" ${pj.underworldHabilitado ? "checked" : ""}>
                </div>
                <div class="campos-sao">${filas}</div>
                <p class="aviso-underworld">Solo las ves tú. Pericia es Sigilo y Sentidos es Percepción.</p>
            </div>
        </details>`;
}

/* ¿Estaba abierta la ranura de las habilidades del Underworld? (se conserva al repintar el perfil) */
let perfilUnderworldAbierto = false;

/* Perfil: amigos, sala y grupo (sin pedir nada a la red: lo que ya se sabe), en ranuras de solo lectura */
function htmlDatosPerfil() {
    const { sala } = getEstadoOnline();
    const grupo = getGrupoSala();
    const companeros = (grupo?.miembros ?? []).map(m => m.nombre || "Sin nombre");
    const fila = (icono, etiqueta, valor) => `<div class="ranura" title="${escaparHtml(valor)}">
            <span class="ranura-icono" data-icono="${icono}"></span>
            <span class="ranura-etiqueta">${etiqueta}</span>
            <b class="ranura-valor">${escaparHtml(valor)}</b>
        </div>`;
    return `<div class="ranuras-dobles ranuras-triples resumen-perfil">
        ${fila("amigos", "Amigos", String(personaje.amigos.length))}
        ${fila("online", "Sala", sala ? [sala.nombre, sala.codigo].filter(Boolean).join(" · ") : "Sin sala")}
        ${fila("grupo", "Grupo", companeros.length ? companeros.join(", ") : "Sin grupo")}
    </div>`;
}

/* Lo que hay en la ventana: para repintar el perfil al cambiar la profesión */
let fichaResumenAbierta = null;
/* Icono de cada profesión en las fichas del perfil */
const ICONOS_PROFESION = { herrero: "martillo_guerra", armero: "armadura", cocinero: "comida", alquimista: "pocion" };

/**
 * Muestra la ventana de la ficha resumida. contenido: un resumen, o un texto mientras carga o si falla.
 * opciones.perfil: es tu perfil (ver htmlFichaResumen). Si la ventana ya está abierta solo se cambia el contenido.
 */
function mostrarFichaResumen(titulo, contenido, opciones = {}) {
    const modalEl = document.getElementById("modalFichaResumen");
    fichaResumenAbierta = { titulo, perfil: Boolean(opciones.perfil) };
    document.getElementById("modalFichaResumenLabel").textContent = titulo;
    const contenedor = document.getElementById("contenidoFichaResumen");
    contenedor.innerHTML = typeof contenido === "string"
        ? `<p class="lista-vacia">${escaparHtml(contenido)}</p>`
        : htmlFichaResumen(contenido, opciones);
    // Tu perfil (estilo SAO): la profesión con fichas; los iconos y los − / + los pone prepararFormularioSao
    const selectProfesion = contenedor.querySelector(".select-profesion-perfil");
    if (selectProfesion) crearFichas(selectProfesion, { icono: (v) => ICONOS_PROFESION[v] ?? null });
    if (!modalEl.classList.contains("show")) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

/** Social → Perfil: tu ficha resumida tal como la ven tus compañeros, con la profesión editable */
function abrirPerfil() {
    mostrarFichaResumen("Tu perfil", resumenPropio(), { perfil: true });
}

/* Preguntas al marcar o desmarcar las casillas del perfil */
const PREGUNTAS_CASILLA_PERFIL = {
    esUnderworld: {
        activar: { titulo: "Underworld", texto: "¿Marcar el personaje como del Underworld? Podrá usar Sacro, el daño mágico y las habilidades oníricas." },
        desactivar: { titulo: "Underworld", texto: "¿Quitar Underworld? Sacro volverá a 0 y sus puntos quedarán libres. Las habilidades oníricas se guardan y vuelven si lo activas de nuevo." }
    },
    protagonista: {
        activar: { titulo: "Protagonista", texto: "¿Marcar el personaje como protagonista? Tendrá un diario en el menú Social y puntos de ego." },
        desactivar: { titulo: "Protagonista", texto: "¿Quitar Protagonista? El diario y los puntos de ego se guardan y vuelven si lo activas de nuevo." }
    }
};

function inicializarPerfil() {
    const contenido = document.getElementById("contenidoFichaResumen");
    prepararFormularioSao(contenido); // iconos y − / + de lo que se pinte cada vez (MutationObserver)
    contenido.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target.closest(".input-nombre-perfil, .input-nombre-real-perfil")) e.target.blur(); // dispara change
    });
    // Puntos de ego: añadir o quitar la cantidad del campo (como el Cor)
    contenido.addEventListener("click", (e) => {
        const boton = e.target.closest("[data-ego]");
        if (!boton || !fichaResumenAbierta?.perfil) return;
        reproducir("click");
        const cantidad = contenido.querySelector(".input-ego")?.value;
        const resultado = (boton.dataset.ego === "anadir" ? anadirEgo : gastarEgo)(personaje, cantidad);
        if (!resultado.ok) mostrarPopupInfo("Puntos de ego", resultado.resumen.map(escaparHtml));
        actualizarTodo();
        contenido.querySelector(".barra-ego .cor-total span").textContent = personaje.puntosEgo;
    });
    contenido.addEventListener("toggle", (e) => {
        if (e.target.matches?.(".habilidades-underworld")) perfilUnderworldAbierto = e.target.open;
    }, true);
    contenido.addEventListener("change", async (e) => {
        if (!fichaResumenAbierta?.perfil) return;
        // Habilidades del Underworld: sin confirmación, se aplican y se repinta el perfil
        const inputUw = e.target.closest("[data-hab-uw]");
        const checkUw = e.target.closest(".check-underworld");
        if (inputUw || checkUw) {
            if (inputUw) personaje.setHabilidadUnderworld(inputUw.dataset.habUw, inputUw.value);
            else personaje.setUnderworldHabilitado(checkUw.checked);
            actualizarTodo();
            abrirPerfil();
            return;
        }
        const inputNombreReal = e.target.closest(".input-nombre-real-perfil");
        if (inputNombreReal) {
            personaje.nombreReal = inputNombreReal.value.trim().slice(0, 60);
            actualizarTodo();
            return;
        }
        if (e.target.closest(".input-ego")) return;
        const inputNombrePerfil = e.target.closest(".input-nombre-perfil");
        if (inputNombrePerfil) {
            const nuevo = inputNombrePerfil.value.trim().slice(0, 60);
            if (nuevo === personaje.nombre) return;
            // En una sala el nombre tiene que estar libre (motivoNombreNoDisponible en interfazOnline.js)
            const motivo = !nuevo ? "Escribe un nombre." : motivoNombreNoDisponible(nuevo);
            if (motivo) {
                mostrarPopupInfo("No se puede cambiar el nombre", [escaparHtml(motivo)]);
            } else if (await confirmarSao({ titulo: "Cambiar nombre", texto: `¿Cambiar el nombre de ${personaje.nombre || "tu personaje"} a ${nuevo}?` })) {
                personaje.nombre = nuevo;
                actualizarTodo();
            }
            abrirPerfil();
            return;
        }
        const select = e.target.closest(".select-profesion-perfil");
        if (select) {
            const nueva = select.value;
            if (nueva === personaje.tipoProfesion) return;
            // Solo se puede tener una profesión
            const ok = await confirmarSao({
                titulo: "Cambiar profesión",
                texto: `¿Cambiar tu profesión de ${PROFESIONES[personaje.tipoProfesion] ?? "ninguna"} a ${PROFESIONES[nueva]}? Solo se puede tener una.`
            });
            if (ok) {
                personaje.tipoProfesion = nueva;
                actualizarTodo();
            }
            abrirPerfil();
            return;
        }
        const casilla = e.target.closest(".check-perfil");
        if (!casilla || !PREGUNTAS_CASILLA_PERFIL[casilla.dataset.campo]) return;
        const campo = casilla.dataset.campo;
        const activar = casilla.checked;
        const ok = await confirmarSao(PREGUNTAS_CASILLA_PERFIL[campo][activar ? "activar" : "desactivar"]);
        if (ok) {
            if (campo === "esUnderworld") personaje.setUnderworld(activar);
            else personaje[campo] = activar;
            actualizarTodo();
        }
        abrirPerfil(); // repinta el perfil (si se cancela, la casilla vuelve a como estaba)
    });
    document.getElementById("modalFichaResumen").addEventListener("hidden.bs.modal", () => { fichaResumenAbierta = null; });
}

/* Resumen de lo que hace el objeto, bajo su nombre */
function detalleObjeto(objeto, pj = personaje) {
    switch (objeto.tipo) {
        case "comida": return [textoModificadores(objeto.modificadores), describirEfecto(objeto, false)].filter(Boolean).join(" · ") || "Sin efecto";
        case "pocion": return describirEfecto(objeto, false) || "Sin efecto";
        case "arrojadiza": {
            const efecto = describirEfecto(objeto, false);
            // Cristal elemental: el elemento que guarda y cuánto (13-sacro.md §11)
            const cristal = !esCristalElemental(objeto) ? ""
                : objeto.elemento ? `Cristal elemental: ${ELEMENTOS_SACRO[objeto.elemento.clave].etiqueta} ${objeto.elemento.puntos}/${objeto.capacidad} · `
                : `Cristal elemental vacío (capacidad ${objeto.capacidad}) · `;
            // Sin pj (vista previa del importador): sin el bonificador a distancia de la ficha en pantalla
            const danno = objeto.sinDanno ? "No hace daño"
                : pj ? `Daño ${objeto.danno} + ${Math.max(0, pj.dDistancia)} (distancia)` : `Daño ${objeto.danno} + bonif. distancia`;
            const pocion = objeto.pocionAplicada ? ` · Impregnada: ${describirEfecto(objeto.pocionAplicada)}` : "";
            return cristal + danno + (efecto ? ` · ${efecto}` : "") + pocion;
        }
        case "equipo": {
            const equipo = objeto.equipo;
            const partes = [etiquetaTipoEquipo(equipo.tipo, equipo)];
            const valores = valoresEquipo(equipo);
            if (valores) partes.push(valores);
            const mods = textoModificadores(equipo.modificadores);
            if (mods) partes.push(mods);
            if (equipo.pocionAplicada) partes.push(`con ${equipo.pocionAplicada.nombre}`);
            if (equipo.cinturon) partes.push(`cinturón: ${equipo.cinturon.huecos} hueco${equipo.cinturon.huecos === 1 ? "" : "s"}`);
            if (equipo.reliquia) {
                const n = equipo.reliquia.habilidades.length;
                partes.push(`${equipo.tipo !== TIPO_RELIQUIA ? "reliquia: " : ""}${n} habilidad${n === 1 ? "" : "es"}`);
            }
            return partes.join(" · ");
        }
        case "cristal": return objeto.apoyo ? `Se usa con una mano libre · Apoyo: ${describirApoyo(objeto.apoyo, etiquetaAtributoApoyo)}` : "Se usa con una mano libre";
        case "material": return detalleMaterial(objeto) || "Sin uso";
        default: return "Sin uso";
    }
}

function nombreEnMano(mano) {
    const arma = personaje[mano];
    return arma.nombre?.trim() || ARMAS[arma.tipo]?.etiqueta || ETIQUETAS_MANO[mano];
}

/* Formas de usar un objeto del inventario: { accion, etiqueta, mano?, motivo? } (motivo = no se puede) */
function opcionesUso(objeto) {
    const sinManoLibre = manoParaUsar(personaje) ? null : "Necesitas una mano libre";
    // En una sala, la comida y las pociones se pueden ofrecer a los demás personajes conectados, también a los
    // de otras pestañas tuyas, pero no a los ocultos (gasta una mano libre)
    const ofrecer = () => {
        const { usuario, sala } = getEstadoOnline();
        if (!usuario || !sala) return [];
        return getPersonajesSala()
            .map(destino => ({ accion: "ofrecer", destino, etiqueta: `Ofrecer a ${destino.nombre || "Sin nombre"} (mano libre)`, motivo: sinManoLibre }));
    };
    switch (objeto.tipo) {
        case "comida":
            return [
                { accion: "comer", etiqueta: "Comer" + (personaje.comidaActiva ? ` (sustituye a ${personaje.comidaActiva})` : "") },
                ...ofrecer()
            ];
        case "pocion":
            return [
                { accion: "beber", etiqueta: "Beber (acción de cabeza)", motivo: motivoNoBeber(personaje, objeto) },
                ...manosConArma(personaje).map(mano => ({ accion: "aplicar", mano, etiqueta: `Aplicar a ${nombreEnMano(mano)}` })),
                ...opcionesImbuir(objeto, sinManoLibre),
                ...ofrecer()
            ];
        case "cristal":
            return [{ accion: "cristal", etiqueta: "Usar cristal (mano libre)", motivo: sinManoLibre }];
        case "arrojadiza":
            return [{ accion: "lanzar", etiqueta: "Lanzar (mano libre)", motivo: sinManoLibre }];
        case "equipo":
            return opcionesEquipar(objeto, "inventario");
        default:
            return [];
    }
}

/* Impregnar arrojadizas con una poción (aplicarPocionAArrojadiza de objetos.js): una opción por pila de arrojadizas
   del inventario o del cinturón. Fuera de zona segura, de una en una (mano libre); en zona segura, también todas las
   que se puedan a la vez (una poción por unidad) */
function opcionesImbuir(pocion, sinManoLibre) {
    const segura = esZonaSegura(personaje);
    return arrojadizasImbuibles(personaje).flatMap(({ ref, objeto }) => {
        const nombre = objeto.nombre?.trim() || "arma arrojadiza";
        const donde = typeof ref === "object" ? " (cinturón)" : "";
        const max = segura ? Math.min(pocion.cantidad, objeto.cantidad) : 1;
        const opciones = [{ accion: "imbuir", arrojadiza: ref, cantidad: 1,
            etiqueta: `Impregnar ${nombre}${donde}${segura ? "" : " (mano libre)"}`, motivo: segura ? null : sinManoLibre }];
        if (max > 1) opciones.push({ accion: "imbuir", arrojadiza: ref, cantidad: max, etiqueta: `Impregnar ${max} × ${nombre}${donde}` });
        return opciones;
    });
}

/* Formas de equipar un objeto del inventario o del baúl. En zona segura o base se intercambia con lo que llevas
   (destinosIntercambio de objetos.js): se elige mano o accesorio a sustituir; fuera, solo en huecos vacíos. */
function opcionesEquipar(objeto, origen, pj = personaje) {
    const tipo = objeto.equipo.tipo;
    if (equiparIntercambia(pj)) {
        const nombres = (ranuras) => ranuras.map(r => nombreDeEquipo(equipoEnRanura(pj, r))).join(", ");
        return destinosIntercambio(pj, objeto).map(({ destino, quitar, motivo }) => {
            let etiqueta = "Equipar";
            if (categoriaEquipo(tipo) === "mano") {
                etiqueta = TIPOS_DOS_MANOS.includes(tipo) ? "Equipar a dos manos" : `Equipar en ${ETIQUETAS_MANO[destino].toLowerCase()}`;
            } else if (categoriaEquipo(tipo) === "accesorio" && quitar.length) {
                etiqueta = `Sustituir ${nombres(quitar)}`;
                quitar = [];
            }
            if (quitar.length) etiqueta += ` (sustituye a ${nombres(quitar)})`;
            return { accion: "equipar", intercambio: true, origen, destino, etiqueta, motivo };
        });
    }
    const motivo = motivoNoEquipar(pj, objeto);
    if (motivo || categoriaEquipo(tipo) !== "mano") {
        const coste = categoriaEquipo(tipo) === "armadura" ? " (todas las acciones)" : " (mano libre)";
        return [{ accion: "equipar", etiqueta: "Equipar" + coste, motivo }];
    }
    const manos = manosParaEquipar(pj, tipo);
    const dosManos = TIPOS_DOS_MANOS.includes(tipo);
    return manos.map(mano => ({ accion: "equipar", mano, etiqueta: dosManos ? "Equipar a dos manos" : `Equipar en ${ETIQUETAS_MANO[mano].toLowerCase()}` }));
}

/* Equipar intercambiando (zona segura o base): confirma si se quita algo más que lo sustituido directamente o si algo
   no cabe en el inventario y va al baúl */
async function equiparConIntercambio(origen, indice, opcion) {
    const objeto = (origen === "baul" ? personaje.baul : origen === "botin" ? personaje.botin : personaje.inventario)[indice];
    if (!objeto) return;
    const plan = planIntercambio(personaje, origen, indice, opcion.destino);
    if (plan.motivo) return mostrarPopupInfo(escaparHtml(`No se puede: ${objeto.nombre}`), [escaparHtml(plan.motivo)]);
    const nombre = (r) => nombreDeEquipo(equipoEnRanura(personaje, r));
    const extra = plan.quitar.filter(r => r !== plan.ranura);
    if (extra.length || plan.alBaul.length) {
        const destino = origen === "baul" ? "al baúl" : origen === "botin" ? "al botín" : "al inventario";
        const texto = [
            `Para equipar ${objeto.nombre} te quitas: ${plan.quitar.map(nombre).join(", ")}. Va${plan.quitar.length === 1 ? "" : "n"} ${destino}.`,
            plan.alBaul.length ? `No cabe${plan.alBaul.length === 1 ? "" : "n"} en el inventario y va${plan.alBaul.length === 1 ? "" : "n"} al baúl: ${plan.alBaul.map(nombre).join(", ")}.` : ""
        ].filter(Boolean).join(" ");
        if (!(await confirmarSao({ titulo: "Equipar", texto }))) return;
    }
    const resultado = equiparIntercambiando(personaje, origen, indice, opcion.destino);
    eleccionUso = null;
    eleccionBaul = null;
    actualizarTodo();
    mostrarPopupInfo(escaparHtml(resultado.ok ? objeto.nombre : `No se puede: ${objeto.nombre}`), resultado.resumen.map(escaparHtml));
}

/* Botones de elegir cómo usar o equipar (las que no se pueden ahora salen desactivadas con el motivo) */
function htmlEleccion(opciones) {
    return `<div class="objeto-eleccion">
        ${opciones.map((opcion, k) => `<button type="button" class="btn-eleccion" data-accion="elegir" data-opcion="${k}"
            ${opcion.motivo ? `disabled title="${escaparHtml(opcion.motivo)}"` : ""}>${escaparHtml(opcion.etiqueta)}</button>`).join("")}
        <button type="button" class="btn-eleccion cancelar" data-accion="cancelar">Cancelar</button>
    </div>`;
}

/* Botón de equipar de una fila del baúl (solo equipo; en la base) */
function botonEquiparBaul(objeto) {
    if (objeto.tipo !== "equipo" || personaje.esNpc) return "";
    const opciones = baulAccesible(personaje) ? opcionesEquipar(objeto, "baul") : [];
    const disponibles = opciones.filter(opcion => !opcion.motivo);
    const motivo = !baulAccesible(personaje) ? MOTIVOS_ZONA.baul : !disponibles.length ? opciones[0]?.motivo || "No se puede equipar" : "";
    return botonObjeto("usar", "usar", motivo || (opciones.length === 1 ? opciones[0].etiqueta : "Equipar…"), Boolean(motivo));
}

function botonObjeto(accion, icono, titulo, deshabilitado = false) {
    return `<button type="button" class="btn-objeto" data-accion="${accion}" title="${escaparHtml(titulo)}"
        aria-label="${escaparHtml(titulo)}" ${deshabilitado ? "disabled" : ""}>${iconoSao(icono)}</button>`;
}

/* Meter en el cinturón (solo para los tipos que admite y si hay algún cinturón puesto) */
function botonCinturon(objeto, accesible, pj = personaje) {
    if (!TIPOS_CINTURON.includes(objeto.tipo) || !cinturonesPuestos(pj).length) return "";
    const motivo = accesible ? motivoNoCinturon(pj, objeto) : MOTIVOS_ZONA.baul;
    return botonObjeto("cinturon", "cinturon", motivo || "Meter en el cinturón", Boolean(motivo));
}

function filaObjeto(objeto, indice, enInventario) {
    if (!objeto) return `<div class="fila-objeto vacia" data-index="${indice}"><span class="objeto-hueco">Hueco libre</span></div>`;

    const tipoInfo = TIPOS_OBJETO[objeto.tipo];
    const pila = objeto.tipo === "equipo" ? 1 : MAX_PILA_INVENTARIO;
    const cantidad = enInventario ? `${objeto.cantidad}/${pila}` : `×${objeto.cantidad}`;
    let botones;
    let eleccion = "";

    if (enInventario) {
        const opciones = opcionesUso(objeto);
        const disponibles = opciones.filter(opcion => !opcion.motivo);
        const motivo = !opciones.length ? "Sin uso" : !disponibles.length ? opciones[0].motivo : "";
        const tituloUsar = motivo || (opciones.length === 1 ? opciones[0].etiqueta : "Usar…");
        botones = botonObjeto("editar", "editar", "Editar")
            + (personaje.esNpc ? "" // los NPC no tienen baúl
                : botonObjeto("baul", "baul", baulAccesible(personaje) ? "Transferir al baúl" : MOTIVOS_ZONA.baul, !baulAccesible(personaje)))
            + botonCinturon(objeto, true)
            + botonObjeto("descartar", "descartar", "Descartar 1")
            + botonObjeto("usar", "usar", tituloUsar, Boolean(motivo));
        // Con varias formas de usarlo se elige; las que no se pueden ahora (p. ej. sin mano libre) salen desactivadas
        if (eleccionUso === indice && opciones.length > 1) eleccion = htmlEleccion(opciones);
    } else {
        const cabe = cabenEnInventario(personaje, objeto) > 0;
        const tituloTransferir = !baulAccesible(personaje) ? MOTIVOS_ZONA.baul
            : cabe ? "Transferir al inventario" : "No queda espacio en el inventario";
        botones = botonObjeto("editar", "editar", "Editar")
            + botonObjeto("inventario", "inventario", tituloTransferir, !cabe || !baulAccesible(personaje))
            + botonCinturon(objeto, baulAccesible(personaje))
            + botonObjeto("descartar", "descartar", "Descartar 1")
            + botonEquiparBaul(objeto);
        // Equipar desde el baúl (en la base): con varias formas se elige mano o accesorio a sustituir
        if (eleccionBaul === indice && objeto.tipo === "equipo" && baulAccesible(personaje)) {
            const opciones = opcionesEquipar(objeto, "baul");
            if (opciones.length > 1) eleccion = htmlEleccion(opciones);
        }
    }

    // Máster: añadirlo al compendio de objetos comunes (también en la ficha de un jugador en modo lectura)
    if (MODO_MASTER) {
        botones = `<button type="button" class="btn-objeto btn-al-compendio" data-accion="alCompendio" title="Añadir al compendio de objetos"
            aria-label="Añadir al compendio de objetos">${iconoSao("compendio")}</button>` + botones;
    }

    // Por encima de la capacidad: objeto sobrante (se puede usar o sacar, pero no entra nada más)
    const sobrante = enInventario && indice >= capacidadInventario(personaje);
    return `<div class="fila-objeto${sobrante ? " sobrante" : ""}" data-index="${indice}"
        ${sobrante ? `title="Sin espacio: libera un hueco"` : ""}>
        <span class="objeto-icono" title="${tipoInfo.etiqueta}">${iconoSao(iconoObjeto(objeto))}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera">
                <span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span>
                <span class="objeto-cantidad">${cantidad}</span>
            </div>
            <div class="objeto-detalle">${tipoInfo.etiqueta} · ${escaparHtml(detalleObjeto(objeto))}</div>
            ${objeto.descripcion ? `<div class="objeto-descripcion">${escaparHtml(objeto.descripcion)}</div>` : ""}
        </div>
        <div class="objeto-acciones">${botones}</div>
        ${eleccion}
    </div>`;
}

/* Las listas se regeneran solo si cambia su contenido (no tienen campos editables) */
const htmlListas = new Map();
function pintarLista(contenedor, html) {
    if (htmlListas.get(contenedor) === html) return;
    htmlListas.set(contenedor, html);

    // Si el foco estaba en un botón de la lista, se devuelve al mismo botón (o a la ventana),
    // para que el teclado y Escape sigan funcionando
    const enfocado = contenedor.contains(document.activeElement) ? document.activeElement : null;
    const fila = enfocado?.closest(".fila-objeto")?.dataset.index;
    const accion = enfocado?.dataset.accion;
    contenedor.innerHTML = html;
    if (!enfocado) return;
    const mismo = contenedor.querySelector(`.fila-objeto[data-index="${fila}"] button[data-accion="${accion}"]:not(:disabled)`);
    (mismo ?? contenedor.closest(".modal"))?.focus();
}

function actualizarObjetos() {
    if (eleccionUso !== null && !personaje.inventario[eleccionUso]) eleccionUso = null;
    if (eleccionBaul !== null && personaje.baul[eleccionBaul]?.tipo !== "equipo") eleccionBaul = null;
    pintarLista(listaInventarioEl, personaje.inventario.map((objeto, i) => filaObjeto(objeto, i, true)).join(""));
    pintarLista(listaBaulEl, personaje.baul.length
        ? personaje.baul.map((objeto, i) => filaObjeto(objeto, i, false)).join("")
        : `<p class="lista-vacia">El baúl está vacío.</p>`);

    const ocupados = personaje.inventario.filter(Boolean).length;
    const capacidad = capacidadInventario(personaje);
    const sobrantes = Math.max(0, personaje.inventario.length - capacidad);
    const contador = document.getElementById("contadorInventario");
    contador.textContent = `(${ocupados} / ${capacidad})`;
    contador.classList.toggle("excedido", sobrantes > 0);
    const aviso = document.getElementById("avisoSobrantesInventario");
    aviso.hidden = !sobrantes;
    aviso.textContent = `Te ${sobrantes === 1 ? "sobra 1 objeto" : `sobran ${sobrantes} objetos`}: no puedes coger nada más hasta liberar espacio.`;
    document.getElementById("contadorBaul").textContent = `(${personaje.baul.length})`;
    actualizarCinturon();
    actualizarSacro();
    actualizarObjetosClave();
    document.getElementById("cantidadCor").textContent = personaje.cor;

    // Fuera de la base no se crean objetos en el baúl
    const crearEnBaul = document.querySelector('.btn-crear-objeto[data-destino="baul"]');
    crearEnBaul.disabled = !baulAccesible(personaje);
    crearEnBaul.title = crearEnBaul.disabled ? MOTIVOS_ZONA.crearEnBaul : "";
    document.getElementById("avisoZonaBaul").hidden = baulAccesible(personaje);
}

/* Cinturón (cinturon.js) __________________________________________________
 * #modalCinturon: los huecos de los cinturones puestos (un título por cinturón si hay varios). Cada objeto se usa
 * como desde el inventario (opcionesUso/ejecutarUso con la referencia { origen: "cinturon", ranura, indice }), se saca
 * al inventario o se descarta. Meter o sacar gasta una mano libre fuera de zona segura. */
const listaCinturonEl = document.getElementById("listaCinturon");
let eleccionCinturon = null; // "accesorio-N:i" del objeto que está eligiendo cómo usarse

function filaCinturon(objeto, ranura, indice) {
    const datos = `data-ranura="${ranura}" data-index="${indice}"`;
    if (!objeto) return `<div class="fila-objeto vacia" ${datos}><span class="objeto-hueco">Hueco libre</span></div>`;
    const tipoInfo = TIPOS_OBJETO[objeto.tipo];
    const opciones = opcionesUso(objeto);
    const disponibles = opciones.filter(opcion => !opcion.motivo);
    const motivo = !opciones.length ? "Sin uso" : !disponibles.length ? opciones[0].motivo : "";
    const destino = destinoSacar(personaje, objeto);
    const tituloSacar = destino === "baul" ? "Sacar al baúl" : destino ? "Sacar al inventario"
        : cristalConElemento(objeto) ? "Con elemento solo puede ir al baúl de la base" : "No cabe en el inventario";
    const botones = botonObjeto("sacar", destino === "baul" ? "baul" : "inventario", tituloSacar, !destino)
        + botonObjeto("descartar", "descartar", "Descartar")
        + botonObjeto("usar", "usar", motivo || (opciones.length === 1 ? opciones[0].etiqueta : "Usar…"), Boolean(motivo));
    const eleccion = eleccionCinturon === `${ranura}:${indice}` && opciones.length > 1 ? `<div class="objeto-eleccion">
        ${opciones.map((opcion, k) => `<button type="button" class="btn-eleccion" data-accion="elegir" data-opcion="${k}"
            ${opcion.motivo ? `disabled title="${escaparHtml(opcion.motivo)}"` : ""}>${escaparHtml(opcion.etiqueta)}</button>`).join("")}
        <button type="button" class="btn-eleccion cancelar" data-accion="cancelar">Cancelar</button>
    </div>` : "";
    return `<div class="fila-objeto" ${datos}>
        <span class="objeto-icono" title="${tipoInfo.etiqueta}">${iconoSao(iconoObjeto(objeto))}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span></div>
            <div class="objeto-detalle">${tipoInfo.etiqueta} · ${escaparHtml(detalleObjeto(objeto))}</div>
            ${objeto.descripcion ? `<div class="objeto-descripcion">${escaparHtml(objeto.descripcion)}</div>` : ""}
        </div>
        <div class="objeto-acciones">${botones}</div>
        ${eleccion}
    </div>`;
}

function actualizarCinturon() {
    const cinturones = cinturonesPuestos(personaje);
    if (eleccionCinturon) {
        const [ranura, indice] = eleccionCinturon.split(":");
        if (!objetoCinturon(personaje, ranura, Number(indice))) eleccionCinturon = null;
    }
    const huecos = huecosCinturon(personaje);
    document.getElementById("contadorCinturon").textContent = huecos.length ? `(${huecos.filter(h => h.objeto).length} / ${huecos.length})` : "";
    pintarLista(listaCinturonEl, cinturones.length
        ? cinturones.map(({ ranura, equipo }) => (cinturones.length > 1 ? `<h3 class="titulo-cinturon">${escaparHtml(equipo.nombre?.trim() || "Cinturón")}</h3>` : "")
            + equipo.cinturon.objetos.map((objeto, i) => filaCinturon(objeto, ranura, i)).join("")).join("")
        : `<p class="lista-vacia">No llevas ningún cinturón puesto.</p>`);
}

/* Mete una unidad en el cinturón desde el inventario o el baúl */
async function meterEnElCinturon(origen, indice) {
    const { resultado, fallo } = await conEmbriaguez("objeto", () => meterEnCinturon(personaje, origen, indice, gastarAccionesOConfirmar));
    actualizarTodo();
    if (!fallo && resultado && !resultado.ok) mostrarPopupInfo("No se puede", resultado.resumen.map(escaparHtml));
}

function inicializarCinturon() {
    listaCinturonEl.addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        const fila = boton?.closest(".fila-objeto");
        if (!fila || boton.disabled) return;
        const ranura = fila.dataset.ranura;
        const indice = Number(fila.dataset.index);
        const objeto = objetoCinturon(personaje, ranura, indice);
        if (!objeto) return;
        reproducir("click");
        const ref = { origen: "cinturon", ranura, indice };
        const clave = `${ranura}:${indice}`;
        switch (boton.dataset.accion) {
            case "sacar": {
                const { resultado, fallo } = await conEmbriaguez("objeto", () => sacarDeCinturon(personaje, ranura, indice, gastarAccionesOConfirmar));
                if (!fallo && resultado && !resultado.ok) mostrarPopupInfo("No se puede", resultado.resumen.map(escaparHtml));
                break;
            }
            case "descartar":
                if (!(await confirmarSao({ titulo: "Descartar", texto: `¿Descartar ${objeto.nombre}? Se pierde.` }))) return;
                descartarDeCinturon(personaje, ranura, indice);
                break;
            case "usar": {
                const opciones = opcionesUso(objeto);
                if (opciones.length === 1 && !opciones[0].motivo) return ejecutarUso(ref, opciones[0]);
                eleccionCinturon = eleccionCinturon === clave ? null : clave;
                break;
            }
            case "elegir": {
                const opcion = opcionesUso(objeto)[Number(boton.dataset.opcion)];
                if (opcion && !opcion.motivo) return ejecutarUso(ref, opcion);
                break;
            }
            case "cancelar": eleccionCinturon = null; break;
        }
        actualizarTodo();
    });
}

/* Objetos clave (pestaña del inventario) ___________________________________ */
// Ventana propia (#modalObjetosClave, desde el menú del inventario). No ocupan hueco ni se usan:
// solo se crean, editan y descartan.

const listaObjetosClaveEl = document.getElementById("listaObjetosClave");
/** Abre el formulario de un objeto clave (índice, o null para crear); se asigna en inicializarObjetosClave.
 *  opciones (perfil del máster): { pj, origen (ventana a la que volver), alTerminar } */
let abrirEditorObjetoClave = () => {};

function filaObjetoClave(objeto, indice) {
    if (esCristalMascota(objeto)) return filaCristalMascota(objeto, indice);
    return `<div class="fila-objeto objeto-clave" data-index="${indice}">
        <span class="objeto-icono" title="Objeto clave">${iconoSao("llave")}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span></div>
            ${objeto.descripcion ? `<div class="objeto-descripcion">${escaparHtml(objeto.descripcion)}</div>` : ""}
        </div>
        <div class="objeto-acciones">${botonObjeto("editar", "editar", "Editar") + botonObjeto("descartar", "descartar", "Descartar")}</div>
    </div>`;
}

/* Cristal de mascota (mascotas.js): la mascota, su nivel y si está agrietado o tiene niveles por revisar; invocar
   y guardar. No se edita ni se descarta (lo hace el máster) */
function filaCristalMascota(objeto, indice) {
    const r = resumenCristal(objeto);
    const marcas = [
        r ? `LV ${r.nivel}` : "",
        r?.agrietado ? `<span class="cristal-agrietado">Agrietado</span>` : "",
        r?.pendientes ? `<span class="niveles-pendientes">+${r.pendientes} ${r.pendientes === 1 ? "nivel" : "niveles"} por revisar</span>` : "",
        r?.invocada ? "Invocada" : ""
    ].filter(Boolean).join(" · ");
    const enFicha = viendoMascota();
    const motivoEnFicha = "Vuelve a tu personaje para hacerlo";
    const accion = objeto.invocada
        ? botonObjeto("guardarMascota", "guardar", enFicha ? motivoEnFicha : motivoNoGuardarMascota(personaje, indice) ?? "Guardar en el cristal",
            enFicha || Boolean(motivoNoGuardarMascota(personaje, indice)))
        : botonObjeto("invocarMascota", "usar", enFicha ? motivoEnFicha : motivoNoInvocar(personaje, indice) ?? "Invocar",
            enFicha || Boolean(motivoNoInvocar(personaje, indice)));
    return `<div class="fila-objeto objeto-clave cristal-mascota${r?.agrietado ? " agrietado" : ""}" data-index="${indice}">
        <span class="objeto-icono" title="Cristal de mascota">${iconoSao("cristalMascota")}</span>
        <div class="objeto-info">
            <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre)}</span></div>
            <div class="objeto-detalle">${escaparHtml(r?.nombre ?? "Mascota no válida")}${marcas ? ` · ${marcas}` : ""}</div>
            ${objeto.descripcion ? `<div class="objeto-descripcion">${escaparHtml(objeto.descripcion)}</div>` : ""}
        </div>
        <div class="objeto-acciones">${accion}</div>
    </div>`;
}

function actualizarObjetosClave() {
    const lista = duenoActual().objetosClave;
    pintarLista(listaObjetosClaveEl, lista.length
        ? lista.map(filaObjetoClave).join("")
        : `<p class="lista-vacia">No tienes objetos clave.</p>`);
    document.getElementById("contadorObjetosClave").textContent = `(${lista.length})`;
}

function inicializarObjetosClave() {
    const modalEl = document.getElementById("modalObjetoClave");
    const ventana = crearVentanaHija(modalEl);
    const campo = (id) => document.getElementById(id);
    const aviso = campo("avisoObjetoClave");
    /* Índice del que se edita, o null al crear */
    let edicion = null;
    /* Personaje al que va: el de la ficha, o el borrador del perfil del máster */
    let objetivo = { pj: personaje, alTerminar: null };

    abrirEditorObjetoClave = (indice, opciones = {}) => {
        edicion = indice;
        objetivo = { pj: opciones.pj ?? personaje, alTerminar: opciones.alTerminar ?? null };
        const objeto = indice === null ? null : objetivo.pj.objetosClave[indice];
        campo("objetoClaveNombre").value = objeto?.nombre ?? "";
        campo("objetoClaveDescripcion").value = objeto?.descripcion ?? "";
        aviso.textContent = "";
        const texto = objeto ? "Guardar" : "Crear";
        campo("modalObjetoClaveLabel").textContent = objeto ? "Editar objeto clave" : "Crear objeto clave";
        campo("btnGuardarObjetoClave").title = texto;
        campo("btnGuardarObjetoClave").setAttribute("aria-label", texto);
        ventana.abrirDesde(opciones.origen ?? document.getElementById("modalObjetosClave"));
    };

    const guardar = () => {
        const [objeto] = cargarObjetosClave([{ nombre: campo("objetoClaveNombre").value, descripcion: campo("objetoClaveDescripcion").value.trim() }]);
        if (!objeto) {
            aviso.textContent = "Ponle un nombre al objeto.";
            campo("objetoClaveNombre").focus();
            return;
        }
        if (edicion === null) objetivo.pj.objetosClave.push(objeto);
        else objetivo.pj.objetosClave[edicion] = objeto;
        reproducir("click");
        if (objetivo.alTerminar) objetivo.alTerminar();
        else actualizarTodo();
        ventana.cerrar();
    };
    campo("btnGuardarObjetoClave").addEventListener("click", guardar);
    campo("objetoClaveNombre").addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); guardar(); }
    });
    modalEl.addEventListener("shown.bs.modal", () => campo("objetoClaveNombre").focus());

    campo("btnCrearObjetoClave").addEventListener("click", () => {
        reproducir("click");
        abrirEditorObjetoClave(null);
    });
    listaObjetosClaveEl.addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        const indice = Number(boton?.closest(".fila-objeto")?.dataset.index);
        const objeto = personaje.objetosClave[indice];
        if (!objeto || viendoMascota()) return;
        reproducir("click");
        if (boton.dataset.accion === "invocarMascota" || boton.dataset.accion === "guardarMascota") {
            const invocando = boton.dataset.accion === "invocarMascota";
            const { resultado, fallo } = await conEmbriaguez("objeto", () => (invocando ? invocarMascota : guardarMascota)(personaje, indice, gastarAccionesOConfirmar));
            if (fallo) return actualizarTodo();
            if (!resultado.ok) mostrarPopupInfo("Mascota", resultado.resumen.map(escaparHtml));
            else emitirEvento("objeto", { titulo: objeto.nombre, subtitulo: invocando ? "Invoca a su mascota" : "Guarda a su mascota", lineas: resultado.resumen });
            actualizarTodo();
            return;
        }
        if (esCristalMascota(objeto)) return; // los cristales no se editan ni se descartan
        if (boton.dataset.accion === "editar") {
            abrirEditorObjetoClave(indice);
        } else if (boton.dataset.accion === "descartar") {
            const ok = await confirmarSao({ titulo: "Descartar", texto: `¿Descartar ${objeto.nombre}? Se pierde.` });
            if (!ok || personaje.objetosClave[indice] !== objeto) return;
            personaje.objetosClave.splice(indice, 1);
            actualizarTodo();
        }
    });
    hacerOrdenable(listaObjetosClaveEl, { alSoltar: ordenarLista(() => personaje.objetosClave) });
}

/* Ordenar arrastrando (hacerOrdenable en ordenar.js): mueve el elemento en la lista del modelo y repinta */
function ordenarLista(obtenerLista) {
    return (desde, hasta) => {
        if (!moverEnLista(obtenerLista(), desde, hasta)) return;
        reproducir("click");
        actualizarTodo();
    };
}

/* Cor: añadir o gastar la cantidad del campo */
function inicializarCor() {
    document.querySelector(".barra-cor .cor-icono").innerHTML = iconoSao("cor");
    document.getElementById("btnAnadirCor").innerHTML = iconoSao("corMas");
    document.getElementById("btnGastarCor").innerHTML = iconoSao("corMenos");
    const inputCor = document.getElementById("inputCor");
    const operar = (operacion) => {
        reproducir("click");
        const resultado = operacion(personaje, inputCor.value);
        if (!resultado.ok) mostrarPopupInfo("Cor", resultado.resumen.map(escaparHtml));
        actualizarTodo();
    };
    document.getElementById("btnAnadirCor").addEventListener("click", () => operar(anadirCor));
    document.getElementById("btnGastarCor").addEventListener("click", () => operar(gastarCor));
}

/* Pregunta antes de descartar la última unidad de un hueco */
async function confirmarDescarte(objeto) {
    return objeto.cantidad > 1 || confirmarSao({ titulo: "Descartar", texto: `¿Descartar ${objeto.nombre}? Es la última unidad.` });
}

/* indice: el del inventario o una referencia { origen: "cinturon", ranura, indice } (objetoEn de objetos.js) */
async function ejecutarUso(indice, opcion) {
    if (opcion.accion === "equipar" && opcion.intercambio) {
        return equiparConIntercambio(opcion.origen, typeof indice === "object" ? indice.indice : indice, opcion);
    }
    const objeto = objetoEn(personaje, indice);
    const gastar = gastarAccionesOConfirmar;
    let titulo = objeto.nombre;
    // Apartado de los mensajes de borracho: equipar es equipo, lanzar una arrojadiza es un ataque
    const categoria = { equipar: "equipo", lanzar: "ataque" }[opcion.accion] ?? "objeto";

    const { resultado, fallo } = await conEmbriaguez(categoria, () => {
        let resultado;
        switch (opcion.accion) {
            case "comer":
                // Comer no gasta acciones: la embriaguez se tira aparte (y la comida no se pierde)
                if (fallaPorEmbriaguez(`Comer ${objeto.nombre}`)) return { ok: false, resumen: [] };
                resultado = comer(personaje, indice);
                if (resultado.ok && objeto.modificadores.length) resultado.resumen.splice(1, 0, textoModificadores(objeto.modificadores));
                return resultado;
            case "beber": return beberPocion(personaje, indice, gastar);
            case "aplicar": return aplicarPocionAArma(personaje, indice, opcion.mano, gastar);
            case "imbuir": return aplicarPocionAArrojadiza(personaje, indice, opcion.arrojadiza, opcion.cantidad, gastar);
            case "equipar": return equipar(personaje, indice, opcion.mano, gastar);
            case "cristal":
                resultado = usarCristal(personaje, indice, gastar);
                if (resultado.ok) reproducir("cristal");
                return resultado;
            case "lanzar":
                resultado = lanzarArrojadiza(personaje, indice, gastar);
                if (resultado.ok) lanzar(resultado.objeto, resultado.mano);
                return resultado;
            case "ofrecer":
                return ofrecerObjeto(personaje, indice, gastar, opcion.destino.nombre);
            default: return null;
        }
    });
    if (!resultado) return;

    eleccionUso = null;
    eleccionCinturon = null;
    actualizarTodo();
    if (fallo) return; // ya se ha avisado de lo absurdo que ha hecho
    if (opcion.accion === "ofrecer" && resultado.ok) {
        // Lo ven todos; solo el destinatario puede consumirlo desde el pop-up
        const nombre = String(personaje.nombre ?? "").trim() || "Alguien";
        emitirEvento("oferta", {
            titulo: `${nombre} ofrece ${resultado.objeto.nombre} a ${opcion.destino.nombre}`,
            subtitulo: TIPOS_OBJETO[resultado.objeto.tipo].etiqueta,
            lineas: [detalleObjeto(resultado.objeto)],
            para: opcion.destino.instancia,
            objeto: resultado.objeto
        });
        return;
    }
    if (!resultado.ok) titulo = `No se puede: ${objeto.nombre}`;
    if (!resultado.resumen.length) return;
    // Comida, pociones y cristales usados se comparten en la sala; lo demás (equipar, fallos) solo se ve aquí
    const subtitulo = resultado.ok ? SUBTITULOS_USO_COMPARTIDO[opcion.accion] : null;
    // El cristal se oye romperse también en las fichas de los demás (datos.sonido, ver eventos.js)
    // El cristal puede llevar un apoyo (apoyo.js) que se aplica quien pulse el pop-up
    if (subtitulo) emitirEvento("objeto", { titulo, subtitulo, lineas: resultado.resumen,
        ...(opcion.accion === "cristal" && { sonido: "cristal", ...(resultado.objeto?.apoyo && { apoyo: structuredClone(resultado.objeto.apoyo) }) }) });
    else mostrarPopupInfo(escaparHtml(titulo), resultado.resumen.map(escaparHtml));
}

/* Usos de objetos que se ven en la sala, con el subtítulo de su pop-up */
const SUBTITULOS_USO_COMPARTIDO = {
    comer: "Comida",
    beber: "Poción",
    aplicar: "Poción aplicada al arma",
    imbuir: "Poción aplicada a un arma arrojadiza",
    cristal: "Cristal"
};

/* Tirada de un arma arrojadiza: dado medio + Reflejos + Combate (o Sigilo) */
function lanzar(objeto, mano) {
    const { modos, criticoFacil } = obtenerConfiguracionTirada(contextoAtaque("arrojadiza"));
    const tirada = prepararLanzamiento(personaje, objeto, modos);
    ejecutarTirada({
        nombreAccion: tirada.nombre,
        subtitulo: `Lanzamiento · ${ETIQUETAS_MANO[mano]}`,
        valorHabilidad: tirada.valorHabilidad,
        etiquetaHabilidad: tirada.etiquetaHabilidad,
        valorCaracteristica: tirada.valorCaracteristica,
        etiquetaCaracteristica: tirada.etiquetaCaracteristica,
        modoTirada: tirada.modo,
        criticoFacil: criticoFacil,
        bonificador: tirada.bonificador,
        etiquetaBonificador: tirada.bonificador > 0 ? "Ventaja extra" : "Desventaja extra",
        etiquetaTotal: "ATAQUE",
        calcularDanno: (resultado) => calcularDannoLanzamiento(personaje, objeto, esCritico(resultado))
    });
}

function inicializarObjetos() {
    listaInventarioEl.addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        const fila = boton?.closest(".fila-objeto");
        if (!fila) return;
        reproducir("click");
        const indice = Number(fila.dataset.index);
        const objeto = personaje.inventario[indice];
        if (!objeto) return;

        switch (boton.dataset.accion) {
            case "alCompendio": anadirAlCompendio(objeto); return;
            case "editar": eleccionUso = null; return abrirEditorObjeto("inventario", indice);
            case "baul":
                if (baulAccesible(personaje)) transferirABaul(personaje, indice);
                break;
            case "descartar":
                if (!(await confirmarDescarte(objeto)) || personaje.inventario[indice] !== objeto) return;
                descartar(personaje.inventario, indice, true);
                break;
            case "cinturon": return meterEnElCinturon("inventario", indice);
            case "usar": {
                const opciones = opcionesUso(objeto);
                if (opciones.length === 1 && !opciones[0].motivo) return ejecutarUso(indice, opciones[0]);
                eleccionUso = eleccionUso === indice ? null : indice;
                break;
            }
            case "elegir": {
                const opcion = opcionesUso(objeto)[Number(boton.dataset.opcion)];
                if (opcion && !opcion.motivo) return ejecutarUso(indice, opcion);
                break;
            }
            case "cancelar": eleccionUso = null; break;
        }
        actualizarTodo();
    });

    listaBaulEl.addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        const fila = boton?.closest(".fila-objeto");
        if (!fila) return;
        reproducir("click");
        const indice = Number(fila.dataset.index);
        const objeto = personaje.baul[indice];
        if (!objeto) return;

        if (boton.dataset.accion === "alCompendio") return anadirAlCompendio(objeto);
        if (boton.dataset.accion === "editar") return abrirEditorObjeto("baul", indice);
        if (boton.dataset.accion === "cinturon") return meterEnElCinturon("baul", indice);
        if (boton.dataset.accion === "inventario" && baulAccesible(personaje)) {
            const resultado = transferirAInventario(personaje, indice);
            if (!resultado.ok) mostrarPopupInfo("Inventario lleno", resultado.resumen);
        }
        if (boton.dataset.accion === "descartar") {
            if (!(await confirmarDescarte(objeto)) || personaje.baul[indice] !== objeto) return;
            descartar(personaje.baul, indice, false);
        }
        // Equipar desde el baúl (en la base, intercambiando)
        if (boton.dataset.accion === "usar" && objeto.tipo === "equipo" && baulAccesible(personaje)) {
            const opciones = opcionesEquipar(objeto, "baul");
            if (opciones.length === 1 && !opciones[0].motivo) return equiparConIntercambio("baul", indice, opciones[0]);
            eleccionBaul = eleccionBaul === indice ? null : indice;
        }
        if (boton.dataset.accion === "elegir") {
            const opcion = opcionesEquipar(objeto, "baul")[Number(boton.dataset.opcion)];
            if (opcion && !opcion.motivo) return equiparConIntercambio("baul", indice, opcion);
        }
        if (boton.dataset.accion === "cancelar") eleccionBaul = null;
        actualizarTodo();
    });

    // Ordenar arrastrando; los huecos libres del inventario no se arrastran, pero se puede soltar entre ellos
    const ordenarInventario = ordenarLista(() => personaje.inventario);
    hacerOrdenable(listaInventarioEl, {
        sePuedeArrastrar: (fila) => !fila.classList.contains("vacia"),
        alSoltar: (desde, hasta) => {
            eleccionUso = null;
            ordenarInventario(desde, hasta);
        }
    });
    hacerOrdenable(listaBaulEl, {
        alSoltar: (desde, hasta) => {
            eleccionBaul = null;
            ordenarLista(() => personaje.baul)(desde, hasta);
        }
    });

    // Al cerrar el inventario se olvida la elección de uso pendiente
    document.getElementById("modalInventario").addEventListener("hidden.bs.modal", () => {
        if (eleccionUso === null) return;
        eleccionUso = null;
        actualizarObjetos();
    });

    inicializarCrearObjeto();
}

/* Ventana de crear y editar objetos ________________________________________ */
/* Abre la ventana con un objeto del inventario o del baúl; la define inicializarCrearObjeto.
   opciones (perfil del máster): { pj, origen (ventana a la que volver), alTerminar, libre (sin restricciones de zona) } */
let abrirEditorObjeto = () => {};
/** Abre la ventana para crear un objeto en el inventario o el baúl de otro personaje (mismas opciones) */
let abrirCrearObjetoEn = () => {};

function inicializarCrearObjeto() {
    const modalEl = document.getElementById("modalCrearObjeto");
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const campo = (id) => document.getElementById(id);
    const selectTipo = campo("objetoTipo");
    const selectTipoEquipo = campo("objetoTipoEquipo");
    const listaMods = campo("listaModsObjeto");
    const aviso = campo("avisoCrearObjeto");
    let destino = "inventario";
    let modalOrigen = null;
    let mods = [];
    /* Habilidades de reliquia del objeto (tipo Reliquia o arma marcada como reliquia) */
    let habilidades = [];
    const listaHabilidades = campo("listaHabilidadesObjeto");
    const checkReliquia = campo("objetoEsReliquia");
    /* Tipo que se guarda: el "Cinturón" de la rejilla es un accesorio con `cinturon` */
    const tipoEquipoReal = () => (selectTipoEquipo.value === TIPO_CINTURON_FORM ? TIPO_ACCESORIO : selectTipoEquipo.value);
    /* Efectos del equipo (formato de arte), editados en el formulario de artes */
    let efectos = [];
    const listaEfectos = campo("listaEfectosObjeto");
    /* Estados que provoca el arma al acertar */
    const editorEstados = crearEditorEstadosAlAcertar(campo("detallesEstadosObjeto"));
    /* Estados que provoca o cura una comida, poción o arrojadiza (sin probabilidad; la comida, sin turnos) */
    const editorEstadosObjeto = crearEditorEstadosAlAcertar(campo("detallesEstadoObjeto"), { probabilidad: false });
    const opcionesEstadosObjeto = (tipo) => ({ probabilidad: false, cura: tipo !== "arrojadiza", turnos: tipo !== "comida" });
    /* Apoyo de un cristal (apoyo.js) */
    const editorApoyoObjeto = crearEditorApoyo(campo("detallesApoyoObjeto"));
    /* Objeto que se está editando: { lista: "inventario" | "baul", indice }, o null al crear */
    let edicion = null;
    /* Personaje al que va el objeto: el de la ficha, o el borrador del perfil del máster (libre = sin
       restricciones de zona; alTerminar en lugar de actualizarTodo) */
    let objetivo = { pj: personaje, libre: false, alTerminar: null };

    // Opciones de los desplegables
    selectTipo.innerHTML = Object.entries(TIPOS_OBJETO).map(([clave, info]) => `<option value="${clave}">${info.etiqueta}</option>`).join("");
    campo("objetoSubtipoMaterial").innerHTML = Object.entries(TIPOS_MATERIAL)
        .map(([clave, info]) => `<option value="${clave}">${info.etiqueta}</option>`).join("");
    selectTipoEquipo.innerHTML =
        `<optgroup label="Armas y escudos">${Object.entries(ARMAS).filter(([, arma]) => !arma.instrumento).map(([clave, arma]) => `<option value="${clave}">${arma.etiqueta}</option>`).join("")}</optgroup>
        <optgroup label="Instrumentos">${TIPOS_INSTRUMENTO.map(clave => `<option value="${clave}">${ARMAS[clave].etiqueta}</option>`).join("")}</optgroup>
        <optgroup label="Armaduras">${TIPOS_ARMADURA.map(tipo => `<option value="${tipo}">${ETIQUETAS_ARMADURA[tipo]}</option>`).join("")}</optgroup>
        <optgroup label="Otros"><option value="${TIPO_ACCESORIO}">Accesorio</option><option value="${TIPO_CINTURON_FORM}">Cinturón</option><option value="${TIPO_RELIQUIA}">Reliquia</option></optgroup>`;
    campo("objetoElementoCristal").innerHTML = `<option value="">Ninguno</option>` +
        ELEMENTOS_CRISTAL.map(clave => `<option value="${clave}">${ELEMENTOS_SACRO[clave].etiqueta} (${ELEMENTOS_SACRO[clave].que.toLowerCase()})</option>`).join("");
    campo("objetoElemental").innerHTML = `<option value="">Ninguno</option>` +
        ELEMENTOS_ARROJADIZA.map(tipo => `<option value="${tipo}">${TIPOS_DANNO[tipo].etiqueta}</option>`).join("");

    /* Estilo SAO (formularioSao.js): fichas para pocas opciones, rejilla de iconos para muchas, − / + en los
       números (también en las filas que se añaden después) y los iconos de las ranuras */
    const form = campo("formCrearObjeto");
    const ponerIconoRanura = (id) => (clave) => {
        const span = campo(id);
        if (!clave || span.dataset.icono === clave) return;
        span.dataset.icono = clave;
        pintarIconos(span.parentElement);
    };
    const ICONOS_MATERIAL = { "": "material", cristal: "cristal", herreria: "martillo_guerra", cocina: "comida", alquimia: "pocion" };
    const sincronizadores = [
        crearFichas(selectTipo, { grande: true, icono: (v) => (v === "equipo" ? "espada" : TIPOS_OBJETO[v]?.icono) }),
        crearFichas(campo("objetoSubtipoMaterial"), { icono: (v) => ICONOS_MATERIAL[v] ?? "material" }),
        crearRejilla(selectTipoEquipo, {
            icono: (v) => iconoObjeto({ tipo: "equipo", equipo: { tipo: v } }),
            alCambiarIcono: ponerIconoRanura("iconoTipoEquipo")
        }),
        crearFichas(campo("objetoElemental"), { icono: (v) => TIPOS_DANNO[v]?.icono ?? null }),
        crearFichas(campo("objetoSubtipoArrojadiza"), { icono: (v) => (v ? "cristalElemental" : "arrojadiza") }),
        crearFichas(campo("objetoElementoCristal"), { icono: (v) => ELEMENTOS_SACRO[v]?.icono ?? null })
    ];
    campo("objetoSubtipoArrojadiza").addEventListener("change", () => actualizarCampos());
    const fichasTipo = selectTipo.nextElementSibling; // los iconos de tipo (crearFichas los pone tras el select)
    prepararFormularioSao(form);

    const pintarMods = () => {
        listaMods.innerHTML = mods.map((mod, i) => `
            <li class="mod-equipo" data-index="${i}">
                <select class="listValores" aria-label="Atributo">${opcionesAtributo(mod.modificado, { compartir: modoOnirica })}</select>
                ${esModificadorCompartir(mod.modificado)
                    ? `<select class="compartirCon" aria-label="Con quién" title="Compañero de grupo">${opcionesCompartir(mod.con)}</select>`
                    : `<input type="number" class="cantidadMod" aria-label="Cantidad" value="${mod.numero}">`}
                <button type="button" class="btn-objeto quitar-mod" title="Eliminar modificador" aria-label="Eliminar modificador">${iconoSao("descartar")}</button>
            </li>`).join("");
        pintarResumenesYVista();
    };

    const pintarHabilidades = () => {
        listaHabilidades.innerHTML = habilidades.map((_, i) => filaHabilidadReliquia(i, false)).join("");
        rellenarFilasHabilidades(listaHabilidades, habilidades);
        pintarResumenesYVista();
    };
    const pintarEfectos = () => {
        listaEfectos.innerHTML = efectos.map((efecto, i) => `
            <li class="efecto-objeto" data-index="${i}">
                <span class="efecto-icono">${iconoSao(efecto.tipo === "pasiva" ? "artePasiva" : "arteActiva")}</span>
                <span class="efecto-texto"><b>${escaparHtml(efecto.nombre)}</b>
                    <small>${efecto.tipo === "pasiva" ? "Pasiva · " : "Activa · "}${escaparHtml(detalleEfecto(efecto))}</small></span>
                <button type="button" class="btn-objeto editar-efecto" title="Editar efecto" aria-label="Editar efecto">${iconoSao("editar")}</button>
                <button type="button" class="btn-objeto quitar-mod" title="Eliminar efecto" aria-label="Eliminar efecto">${iconoSao("descartar")}</button>
            </li>`).join("") || `<li class="lista-vacia">Sin efectos.</li>`;
        pintarResumenesYVista();
    };
    campo("btnAnadirEfectoObjeto").addEventListener("click", () => {
        reproducir("click");
        abrirEditorEfecto(null, modalEl, (efecto) => { efectos.push(efecto); pintarEfectos(); });
    });
    listaEfectos.addEventListener("click", async (e) => {
        const fila = e.target.closest(".efecto-objeto");
        if (!fila) return;
        const i = Number(fila.dataset.index);
        if (e.target.closest(".quitar-mod")) {
            const efecto = efectos[i];
            if (!(await confirmarSao({ titulo: "Eliminar efecto", texto: `¿Eliminar el efecto ${efecto.nombre}?` }))) return;
            efectos.splice(efectos.indexOf(efecto), 1);
            pintarEfectos();
        } else if (e.target.closest(".editar-efecto")) {
            reproducir("click");
            abrirEditorEfecto(efectos[i], modalEl, (efecto) => { efectos[i] = efecto; pintarEfectos(); });
        }
    });

    /* ¿El equipo elegido lleva habilidades de reliquia? */
    const conHabilidades = () => {
        const tipoEquipo = tipoEquipoReal();
        const puedeSerReliquia = (Boolean(ARMAS[tipoEquipo]) && !ARMAS[tipoEquipo].escudo && !ARMAS[tipoEquipo].fuego && !ARMAS[tipoEquipo].instrumento)
            || tipoEquipo === TIPO_ACCESORIO;
        return selectTipo.value === "equipo" && (tipoEquipo === TIPO_RELIQUIA || (puedeSerReliquia && checkReliquia.checked));
    };

    // Muestra solo los campos del tipo elegido
    const actualizarCampos = () => {
        sincronizadores.forEach(sincronizar => sincronizar()); // por si el código ha cambiado algún select
        const tipo = selectTipo.value;
        modalEl.querySelectorAll("[data-campos]").forEach(el => {
            el.style.display = el.dataset.campos.split(" ").includes(tipo) ? "" : "none";
        });
        const tipoEquipo = selectTipoEquipo.value;
        const grupoEquipo = ARMAS[tipoEquipo]?.escudo ? "escudo" : ARMAS[tipoEquipo]?.fuego ? "fuego"
            : ARMAS[tipoEquipo]?.instrumento ? "instrumento" : ARMAS[tipoEquipo] ? "arma"
            : tipoEquipo === TIPO_ACCESORIO ? "accesorio" : tipoEquipo === TIPO_CINTURON_FORM ? "cinturon"
            : TIPOS_ARMADURA.includes(tipoEquipo) ? "armadura" : "";
        modalEl.querySelectorAll("[data-equipo]").forEach(el => {
            el.style.display = el.dataset.equipo.split(" ").some(x => x === grupoEquipo || x === tipoEquipo) ? "" : "none";
        });
        // Capacidad y elemento del cristal elemental: desactivados en una arrojadiza normal
        const noCristal = campo("objetoSubtipoArrojadiza").value !== "cristalElemental";
        ["objetoCapacidadCristal", "objetoElementoCristal", "objetoPuntosCristal"].forEach(id => { campo(id).disabled = noCristal; });
        // No hace daño (solo arrojadizas normales): daño y daño elemental desactivados
        campo("objetoSinDanno").disabled = !noCristal;
        if (!noCristal) campo("objetoSinDanno").checked = false;
        const sinDanno = campo("objetoSinDanno").checked;
        ["objetoDanno", "objetoElemental", "objetoElementalCantidad"].forEach(id => { campo(id).disabled = sinDanno; });
        campo("detallesElementalArrojadiza").classList.toggle("desactivada", sinDanno);
        editorEstadosObjeto.configurar(opcionesEstadosObjeto(tipo));
        campo("labelObjetoDescripcion").textContent = tipo === "cristal" ? "Mensaje al usarlo" : "Descripción";
        campo("campoHabilidadesReliquia").style.display = conHabilidades() ? "" : "none";
        // Las armas de fuego no llevan efectos de equipo
        campo("detallesEfectosObjeto").style.display = grupoEquipo === "fuego" ? "none" : "";
        pintarResumenesYVista();
    };

    /* Resúmenes de las ranuras desplegables y vista previa del objeto (se repintan en el siguiente fotograma
       tras cualquier cambio: escribir, elegir, añadir o quitar filas) */
    const pintarResumenes = () => {
        const o = (texto, vacio = "Ninguno") => texto || vacio;
        ponerResumen(campo("detallesDannoElementalObjeto"), o(textoElemental(leerElementalesFormulario("dannoElemental"), "+")));
        ponerResumen(campo("detallesResistenciasObjeto"), o(textoElemental(leerElementalesFormulario("resistencias"), "res. "), "Ninguna"));
        ponerResumen(campo("detallesDebilidadesObjeto"), o(textoElemental(leerElementalesFormulario("debilidades"), "×"), "Ninguna"));
        ponerResumen(campo("detallesEstadosObjeto"), o(describirEstadosAlAcertar(editorEstados.leer())));
        ponerResumen(campo("campoHabilidadesReliquia"), habilidades.length ? `${habilidades.length} habilidad${habilidades.length === 1 ? "" : "es"}` : "Ninguna");
        ponerResumen(campo("detallesEfectosObjeto"), o(efectos.map(efecto => efecto.nombre).join(", ")));
        ponerResumen(campo("detallesModsObjeto"), o(textoModificadores(mods)));
        ponerResumen(campo("detallesApoyoObjeto"), o(describirApoyo(editorApoyoObjeto.leer(), etiquetaAtributoApoyo)));
        ponerResumen(campo("detallesEstadoObjeto"), o(describirEfecto({ tipo: selectTipo.value, estados: editorEstadosObjeto.leer() }, false)));
        const elemento = campo("objetoElemental").value;
        ponerResumen(campo("detallesElementalArrojadiza"), elemento
            ? `${TIPOS_DANNO[elemento].etiqueta} ${campo("objetoElementalCantidad").value || 0}` : "Ninguno");
    };
    const pintarVistaPrevia = () => {
        let objeto = null;
        try { objeto = cargarObjeto(datosFormulario()); } catch { objeto = null; }
        const vista = campo("vistaPreviaObjeto");
        if (!objeto) { vista.innerHTML = ""; return; }
        const html = `<span class="objeto-icono">${iconoSao(iconoObjeto(objeto))}</span>
            <div class="objeto-info">
                <div class="objeto-cabecera"><span class="objeto-nombre">${escaparHtml(objeto.nombre || "Sin nombre")}</span>
                    ${objeto.tipo === "equipo" ? "" : `<span class="objeto-cantidad">×${objeto.cantidad}</span>`}</div>
                <div class="objeto-detalle">${TIPOS_OBJETO[objeto.tipo].etiqueta} · ${escaparHtml(detalleObjeto(objeto))}</div>
                ${objeto.descripcion ? `<div class="objeto-descripcion">${escaparHtml(objeto.descripcion)}</div>` : ""}
            </div>`;
        if (vista.dataset.html !== html) {
            vista.dataset.html = html;
            vista.innerHTML = html;
        }
    };
    let repintoPendiente = false;
    const pintarResumenesYVista = () => {
        if (repintoPendiente) return;
        repintoPendiente = true;
        requestAnimationFrame(() => {
            repintoPendiente = false;
            pintarResumenes();
            pintarVistaPrevia();
        });
    };
    form.addEventListener("input", pintarResumenesYVista);
    form.addEventListener("click", pintarResumenesYVista);

    modalEl.addEventListener("change", actualizarCampos);
    campo("btnAnadirModObjeto").addEventListener("click", () => {
        mods.push({ modificado: "atletismo", numero: 1 });
        pintarMods();
    });
    listaMods.addEventListener("change", (e) => {
        const mod = mods[Number(e.target.closest(".mod-equipo")?.dataset.index)];
        if (!mod) return;
        if (e.target.classList.contains("listValores")) mod.modificado = e.target.value;
        if (e.target.classList.contains("cantidadMod")) mod.numero = numeroModificador(mod.modificado, e.target.value);
    });
    campo("btnAnadirHabilidadObjeto").addEventListener("click", () => {
        habilidades.push(cargarHabilidadReliquia({ enfriamiento: 1 }));
        pintarHabilidades();
        listaHabilidades.lastElementChild?.querySelector(".nombreHabilidad")?.focus();
    });
    listaHabilidades.addEventListener("input", (e) => {
        const habilidad = habilidades[Number(e.target.closest(".habilidad-reliquia")?.dataset.index)];
        if (!habilidad) return;
        if (e.target.classList.contains("nombreHabilidad")) habilidad.nombre = e.target.value;
        if (e.target.classList.contains("descripcionHabilidad")) habilidad.descripcion = e.target.value;
        if (e.target.classList.contains("enfriamientoHabilidad")) habilidad.enfriamiento = Math.max(0, parseInt(e.target.value) || 0);
    });
    listaHabilidades.addEventListener("click", (e) => {
        if (!e.target.closest(".quitar-habilidad")) return;
        habilidades.splice(Number(e.target.closest(".habilidad-reliquia").dataset.index), 1);
        pintarHabilidades();
    });
    listaMods.addEventListener("click", (e) => {
        if (!e.target.closest(".quitar-mod")) return;
        mods.splice(Number(e.target.closest(".mod-equipo").dataset.index), 1);
        pintarMods();
    });

    // La misma ventana sirve para crear y para editar: titulo y botón según el modo
    const ponerModo = (editando) => {
        campo("modalCrearObjetoLabel").textContent = editando ? "Editar objeto" : "Crear objeto";
        // Botón redondo: el texto va en el título
        const textoBoton = editando ? "Guardar" : "Crear";
        campo("btnCrearObjeto").title = textoBoton;
        campo("btnCrearObjeto").setAttribute("aria-label", textoBoton);
    };

    /* Tipos que se pueden elegir: todos, o solo equipamiento de los tipos de tiposEquipo (p. ej. el equipo de una
       parte de un NPC desde el perfil del máster). Los demás quedan ocultos y desactivados. */
    const limitarTipos = (tiposEquipo = null) => {
        const soloEquipo = Array.isArray(tiposEquipo) && tiposEquipo.length > 0;
        const permitir = (opcion, si) => { opcion.hidden = !si; opcion.disabled = !si; };
        selectTipo.querySelectorAll("option").forEach(op => permitir(op, !soloEquipo || op.value === "equipo"));
        // El cinturón es un accesorio: se puede elegir donde se admite un accesorio
        const admite = (tipo) => tiposEquipo.includes(tipo) || (tipo === TIPO_CINTURON_FORM && tiposEquipo.includes(TIPO_ACCESORIO));
        selectTipoEquipo.querySelectorAll("option").forEach(op => permitir(op, !soloEquipo || admite(op.value)));
        selectTipoEquipo.querySelectorAll("optgroup").forEach(grupo => { grupo.hidden = ![...grupo.children].some(op => !op.disabled); });
        if (!soloEquipo) return;
        selectTipo.value = "equipo";
        if (!admite(selectTipoEquipo.value)) selectTipoEquipo.value = tiposEquipo[0];
    };

    /* Armas de fuego: solo las crean los personajes del Underworld y el máster. Al editar una que ya es arma de fuego
       se conserva su tipo (permitido) */
    const limitarArmasFuego = (permitido = null) => {
        const puede = MODO_MASTER || Boolean(objetivo.pj?.esUnderworld);
        selectTipoEquipo.querySelectorAll("option").forEach(op => {
            if (!esArmaFuego(op.value) || puede || op.value === permitido) return;
            op.hidden = true;
            op.disabled = true;
        });
        if (selectTipoEquipo.selectedOptions[0]?.disabled) {
            selectTipoEquipo.value = [...selectTipoEquipo.options].find(op => !op.disabled)?.value ?? "";
        }
    };

    const reiniciar = () => {
        campo("formCrearObjeto").reset();
        form.querySelectorAll("details.ranura-desplegable").forEach(d => { d.open = false; });
        form.querySelectorAll(".rejilla-panel").forEach(panel => { panel.hidden = true; });
        fichasTipo.hidden = false;
        limitarTipos();
        limitarArmasFuego();
        Object.keys(FORMULARIO_ELEMENTAL).forEach(campoElem => rellenarElementalesFormulario(campoElem, null));
        selectTipo.value = "material";
        campo("objetoCantidad").value = 1;
        mods = [];
        pintarMods();
        habilidades = [];
        pintarHabilidades();
        efectos = [];
        pintarEfectos();
        editorEstados.rellenar([]);
        editorEstadosObjeto.rellenar([]);
        editorApoyoObjeto.rellenar(null);
        aviso.textContent = "";
        edicion = null;
        ponerModo(false);
        actualizarCampos();
    };

    // Rellena el formulario con un objeto existente
    const rellenar = (objeto) => {
        selectTipo.value = objeto.tipo;
        campo("objetoNombre").value = objeto.nombre;
        campo("objetoCantidad").value = objeto.cantidad;
        campo("objetoDescripcion").value = objeto.descripcion;
        if (objeto.tipo === "material") {
            campo("objetoSubtipoMaterial").value = objeto.subtipo ?? "";
            campo("objetoPotencia").value = objeto.potencia ?? 0;
        }
        const modsObjeto = objeto.tipo === "equipo" ? objeto.equipo.modificadores : objeto.modificadores;
        mods = (modsObjeto || []).map(mod => ({ modificado: mod.modificado, numero: Number(mod.numero) || 0 }));
        pintarMods();

        if (objeto.tipo === "pocion") {
            campo("objetoPv").value = objeto.pv;
            campo("objetoPa").value = objeto.pa || 0;
        }
        if (objeto.tipo === "arrojadiza") {
            campo("objetoSubtipoArrojadiza").value = objeto.subtipo ?? "";
            campo("objetoCapacidadCristal").value = objeto.capacidad ?? 10;
            campo("objetoElementoCristal").value = objeto.elemento?.clave ?? "";
            campo("objetoPuntosCristal").value = objeto.elemento?.puntos ?? 0;
            campo("objetoDanno").value = objeto.danno;
            campo("objetoSinDanno").checked = objeto.sinDanno === true;
            campo("objetoElemental").value = objeto.elemental?.tipo ?? "";
            campo("objetoElementalCantidad").value = objeto.elemental?.cantidad ?? 0;
        }
        editorEstadosObjeto.configurar(opcionesEstadosObjeto(objeto.tipo));
        editorEstadosObjeto.rellenar(objeto.estados ?? []);
        editorApoyoObjeto.rellenar(objeto.tipo === "cristal" ? objeto.apoyo : null);
        if (objeto.tipo === "equipo") {
            const equipo = objeto.equipo;
            // Un accesorio con cinturón se ve como el tipo "Cinturón" (se sigue guardando como accesorio)
            selectTipoEquipo.value = equipo.tipo === TIPO_ACCESORIO && equipo.cinturon ? TIPO_CINTURON_FORM : equipo.tipo;
            campo("objetoEquipoDanno").value = equipo.danno || 0;
            campo("objetoEquipoDefensa").value = equipo.defensa || 0;
            campo("objetoBloqueos").value = equipo.tipo === "gran_escudo" ? bloqueosEscudo(equipo) : BLOQUEOS_GRAN_ESCUDO;
            campo("objetoObjetivos").value = objetivosInstrumento(equipo);
            campo("objetoEquipoArmadura").value = equipo.armadura || 0;
            campo("objetoEquipoPenalizacion").value = equipo.penalizacionAtletismo || 0;
            campo("objetoDisparos").value = equipo.disparos || 1;
            campo("objetoCargador").value = equipo.cargador || 1;
            campo("objetoBalasInfinitas").checked = Boolean(equipo.balasInfinitas);
            campo("objetoDannoBala").value = equipo.dannoBala || 0;
            rellenarElementalesFormulario("resistencias", equipo.resistencias);
            rellenarElementalesFormulario("debilidades", equipo.debilidades);
            rellenarElementalesFormulario("dannoElemental", equipo.dannoElemental);
            checkReliquia.checked = Boolean(equipo.reliquia);
            campo("objetoHuecosCinturon").value = equipo.cinturon?.huecos ?? 3;
            habilidades = (equipo.reliquia?.habilidades ?? []).map(cargarHabilidadReliquia);
            pintarHabilidades();
            efectos = cargarEfectos(structuredClone(equipo.efectos ?? []));
            pintarEfectos();
            editorEstados.rellenar(equipo.estadosAlAcertar);
        }
        // Las ranuras desplegables que ya tienen algo se abren solas
        campo("detallesModsObjeto").open = mods.length > 0;
        campo("detallesEfectosObjeto").open = efectos.length > 0;
        campo("campoHabilidadesReliquia").open = habilidades.length > 0;
        campo("detallesEstadoObjeto").open = (objeto.estados ?? []).length > 0;
        campo("detallesElementalArrojadiza").open = Boolean(objeto.elemental?.tipo);
        actualizarCampos();
    };

    /* Los datos del formulario, listos para cargarObjeto (también para la vista previa, sin validar) */
    const datosFormulario = () => {
        const tipo = selectTipo.value;
        const nombre = campo("objetoNombre").value.trim();
        const numero = (id) => parseInt(campo(id).value) || 0;
        const modificadores = mods.map(mod => new Modificador(nombre, mod.modificado, mod.numero, TURNOS_PERMANENTE));
        const datos = {
            tipo, nombre,
            descripcion: campo("objetoDescripcion").value.trim(),
            cantidad: Math.max(1, numero("objetoCantidad"))
        };
        if (tipo === "comida") Object.assign(datos, { modificadores, estados: editorEstadosObjeto.leer() });
        if (tipo === "material") Object.assign(datos, { subtipo: campo("objetoSubtipoMaterial").value, potencia: Math.max(0, numero("objetoPotencia")) });
        if (tipo === "pocion") Object.assign(datos, { pv: numero("objetoPv"), pa: Math.max(0, numero("objetoPa")), estados: editorEstadosObjeto.leer() });
        if (tipo === "cristal") datos.apoyo = editorApoyoObjeto.leer();
        if (tipo === "arrojadiza") {
            // Cristal elemental: capacidad y el elemento que lleva dentro (los puntos no pasan de la capacidad)
            if (campo("objetoSubtipoArrojadiza").value === "cristalElemental") {
                Object.assign(datos, {
                    subtipo: "cristalElemental",
                    capacidad: Math.max(1, numero("objetoCapacidadCristal")),
                    elemento: campo("objetoElementoCristal").value
                        ? { clave: campo("objetoElementoCristal").value, puntos: numero("objetoPuntosCristal") } : null
                });
            }
            // Al editar se conserva la poción con la que está impregnada
            const original = edicion ? objetivo.pj[edicion.lista]?.[edicion.indice] : null;
            if (original?.tipo === "arrojadiza" && original.pocionAplicada) datos.pocionAplicada = original.pocionAplicada;
            if (campo("objetoSinDanno").checked && campo("objetoSubtipoArrojadiza").value !== "cristalElemental") datos.sinDanno = true;
            Object.assign(datos, {
                danno: Math.max(0, numero("objetoDanno")),
                estados: editorEstadosObjeto.leer(),
                elemental: campo("objetoElemental").value
                    ? { tipo: campo("objetoElemental").value, cantidad: Math.max(0, numero("objetoElementalCantidad")) }
                    : null
            });
        }
        if (tipo === "equipo") {
            // Al editar se conserva lo que el formulario no muestra (p. ej. una poción aplicada al arma)
            const original = edicion ? objetivo.pj[edicion.lista][edicion.indice]?.equipo : null;
            datos.equipo = {
                ...(original ? JSON.parse(JSON.stringify(original)) : {}),
                tipo: tipoEquipoReal(), nombre, descripcion: datos.descripcion,
                danno: Math.max(0, numero("objetoEquipoDanno")),
                defensa: Math.max(0, numero("objetoEquipoDefensa")),
                // Escudo grande: ataques que para antes de bajarse
                bloqueos: tipoEquipoReal() === "gran_escudo" ? Math.max(1, numero("objetoBloqueos")) : null,
                // Instrumento: objetivos a los que convence a la vez
                objetivos: Math.max(1, Math.min(MAX_OBJETIVOS_INSTRUMENTO, numero("objetoObjetivos") || 1)),
                armadura: Math.max(0, numero("objetoEquipoArmadura")),
                penalizacionAtletismo: Math.max(0, numero("objetoEquipoPenalizacion")),
                // Resistencias solo en armaduras; daño elemental solo en armas de ataque
                resistencias: tarjetaUsaElemental({ tipo: selectTipoEquipo.value }, "resistencias")
                    ? leerElementalesFormulario("resistencias") : cargarValoresElementales(),
                dannoElemental: tarjetaUsaElemental({ tipo: selectTipoEquipo.value }, "dannoElemental")
                    ? leerElementalesFormulario("dannoElemental") : cargarValoresElementales(),
                // Debilidades (NPC): solo en armaduras y en modo máster
                debilidades: MODO_MASTER && TIPOS_ARMADURA.includes(selectTipoEquipo.value)
                    ? leerElementalesFormulario("debilidades") : cargarDebilidades(),
                modificadores,
                reliquia: conHabilidades() ? { habilidades: habilidades.map(cargarHabilidadReliquia) } : null,
                // Cinturón (solo accesorios): al editar conserva lo que lleva y no baja de los huecos ocupados
                cinturon: selectTipoEquipo.value === TIPO_CINTURON_FORM ? {
                    huecos: Math.max(1, numero("objetoHuecosCinturon"),
                        (original?.cinturon?.objetos ?? []).reduce((ultimo, objeto, i) => (objeto ? i + 1 : ultimo), 0)),
                    objetos: original?.cinturon?.objetos ?? []
                } : null,
                // Las armas de fuego no llevan efectos
                efectos: esArmaFuego(selectTipoEquipo.value) ? [] : efectos,
                // Arma de fuego: disparos y cargador (nunca más pequeño que las balas que ya lleva); balas infinitas y
                // su daño solo en modo máster (solo cuentan en los NPC)
                disparos: Math.max(1, numero("objetoDisparos")),
                cargador: Math.max(1, numero("objetoCargador"), original?.balas?.length ?? 0),
                balasInfinitas: MODO_MASTER && campo("objetoBalasInfinitas").checked,
                dannoBala: MODO_MASTER ? Math.max(0, numero("objetoDannoBala")) : 0,
                // Estados al acertar: solo en armas de ataque
                estadosAlAcertar: tarjetaUsaElemental({ tipo: selectTipoEquipo.value }, "dannoElemental") ? editorEstados.leer() : []
            };
        }
        return datos;
    };

    const crear = () => {
        const nombre = campo("objetoNombre").value.trim();
        if (!nombre) {
            aviso.textContent = "Ponle un nombre al objeto.";
            campo("objetoNombre").focus();
            return;
        }
        const objeto = cargarObjeto(datosFormulario());
        const lineas = [];
        const pj = objetivo.pj;

        // Cristal elemental con elemento: no puede ir al inventario. Va al cinturón y lo que no quepa al baúl (fuera de
        // la base, solo al cinturón). Al editar uno del inventario sale de su hueco
        if (cristalConElemento(objeto) && destino !== "baul" && (!edicion || edicion.lista === "inventario")) {
            const libres = huecosCinturon(pj).filter(hueco => !hueco.objeto).length;
            const puedeBaul = objetivo.libre || baulAccesible(pj);
            if (objeto.cantidad > libres && !puedeBaul) {
                aviso.textContent = libres
                    ? `Con elemento solo cabe en el cinturón (te quedan ${libres} huecos) o en el baúl de la base. Reduce la cantidad.`
                    : "Con elemento solo cabe en el cinturón o en el baúl: no te quedan huecos en el cinturón y fuera de la base no puede ir al baúl.";
                return;
            }
            if (edicion) pj.inventario[edicion.indice] = null;
            const resto = anadirACinturon(pj, objeto);
            if (resto < objeto.cantidad) lineas.push(`${objeto.cantidad - resto} al cinturón.`);
            if (resto > 0) {
                anadirABaul(pj, { ...objeto, cantidad: resto });
                lineas.push(`${resto} al baúl (con elemento no puede ir al inventario).`);
            }
            const editado = Boolean(edicion);
            edicion = null;
            modal.hide();
            if (objetivo.alTerminar) objetivo.alTerminar();
            else actualizarTodo();
            mostrarPopupInfo(`${editado ? "Editado" : "Creado"}: ${escaparHtml(nombre)}`, lineas.map(escaparHtml));
            return;
        }

        // Fuera de la base no se puede usar el baúl: lo que no quepa en el inventario no se crea
        if (!objetivo.libre && !baulAccesible(pj)) {
            const pila = objeto.tipo === "equipo" ? 1 : MAX_PILA_INVENTARIO;
            const sobra = edicion?.lista === "inventario" ? objeto.cantidad - pila
                : edicion ? 0
                : destino === "baul" ? objeto.cantidad
                : objeto.cantidad - cabenEnInventario(pj, objeto);
            if (sobra > 0) {
                aviso.textContent = destino === "baul" && !edicion
                    ? MOTIVOS_ZONA.crearEnBaul + "."
                    : `No caben ${sobra} en el inventario y fuera de la base no pueden ir al baúl. Reduce la cantidad.`;
                return;
            }
        }

        if (edicion) {
            // Editar: el objeto se queda en su hueco. En el inventario la pila no pasa de su máximo;
            // lo que sobre va al baúl para no perderlo.
            const pila = objeto.tipo === "equipo" ? 1 : MAX_PILA_INVENTARIO;
            if (edicion.lista === "inventario" && objeto.cantidad > pila) {
                const sobra = objeto.cantidad - pila;
                objeto.cantidad = pila;
                anadirABaul(pj, { ...objeto, cantidad: sobra });
                lineas.push(`Solo caben ${pila} por hueco: ${sobra} van al baúl.`);
            }
            pj[edicion.lista][edicion.indice] = objeto;
            pj.calcularCaracteristicas();
        } else if (destino === "baul") {
            anadirABaul(pj, objeto);
        } else {
            // Lo que no cabe en el inventario va al baúl, para no perderlo
            const resto = anadirAInventario(pj, objeto);
            if (resto > 0) {
                anadirABaul(pj, { ...objeto, cantidad: resto });
                lineas.push(`No caben ${resto} en el inventario: van al baúl.`);
            }
        }
        const editado = Boolean(edicion);
        edicion = null;
        modal.hide();
        if (objetivo.alTerminar) objetivo.alTerminar();
        else actualizarTodo();
        if (lineas.length) mostrarPopupInfo(`${editado ? "Editado" : "Creado"}: ${escaparHtml(nombre)}`, lineas);
    };

    campo("btnCrearObjeto").addEventListener("click", () => {
        reproducir("click");
        crear();
    });
    campo("objetoNombre").addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); crear(); }
    });

    // Se abre desde el inventario o el baúl: se oculta esa ventana y se vuelve a ella al cerrar
    const abrirDesde = (origen) => {
        modalOrigen = origen;
        modalOrigen.addEventListener("hidden.bs.modal", () => modal.show(), { once: true });
        // Cambio de ventana, no volver a la pantalla principal: solo suena el click
        modalOrigen.dataset.sinSonidoCerrar = "1";
        modalEl.dataset.sinSonidoAbrir = "1";
        bootstrap.Modal.getOrCreateInstance(modalOrigen).hide();
    };

    // Solo los "+ Crear objeto" del inventario y del baúl (llevan data-destino): otras ventanas usan la misma
    // clase para sus botones de cabecera (objeto clave, habilidad onírica, página del diario...)
    document.querySelectorAll(".btn-crear-objeto[data-destino]").forEach(boton => {
        boton.addEventListener("click", () => {
            reproducir("click");
            destino = boton.dataset.destino;
            objetivo = { pj: personaje, libre: false, alTerminar: null };
            reiniciar();
            marcarVentanaMaster(null);
            abrirDesde(boton.closest(".modal"));
        });
    });

    // Abierto desde una ventana del máster (.ventana-master: magia, creación, historial) sobre un pj falso: también
    // funciona en modo lectura. Si no, se le quita la marca.
    const marcarVentanaMaster = (origen) => {
        modalEl.classList.toggle("ventana-master", Boolean(origen?.classList?.contains("ventana-master")));
    };

    // Editar un objeto ya creado (botón de cada fila; el click ya suena en la lista)
    abrirEditorObjeto = (lista, indice, opciones = {}) => {
        objetivo = { pj: opciones.pj ?? personaje, libre: Boolean(opciones.libre), alTerminar: opciones.alTerminar ?? null };
        const objeto = objetivo.pj[lista][indice];
        if (!objeto) return;
        reiniciar();
        marcarVentanaMaster(opciones.origen);
        edicion = { lista, indice };
        ponerModo(true);
        rellenar(objeto);
        limitarTipos(opciones.tiposEquipo);
        limitarArmasFuego(objeto.tipo === "equipo" ? objeto.equipo.tipo : null);
        // Un objeto ya creado no cambia de tipo (comida, poción, equipo…): no se ofrecen los demás y ni se ven los
        // iconos de tipo (el suyo ya sale en la vista previa)
        selectTipo.querySelectorAll("option").forEach(op => {
            if (op.value !== objeto.tipo) { op.hidden = true; op.disabled = true; }
        });
        fichasTipo.hidden = true;
        actualizarCampos();
        abrirDesde(opciones.origen ?? document.getElementById(lista === "baul" ? "modalBaul" : "modalInventario"));
    };
    abrirCrearObjetoEn = (lista, opciones) => {
        destino = lista;
        objetivo = { pj: opciones.pj, libre: Boolean(opciones.libre), alTerminar: opciones.alTerminar ?? null };
        reiniciar();
        marcarVentanaMaster(opciones.origen);
        // Tipo ya elegido (p. ej. equipo de un NPC desde el perfil del máster)
        if (opciones.tipo) selectTipo.value = opciones.tipo;
        if (opciones.tipoEquipo) selectTipoEquipo.value = opciones.tipoEquipo;
        limitarTipos(opciones.tiposEquipo);
        limitarArmasFuego();
        actualizarCampos();
        abrirDesde(opciones.origen);
    };
    modalEl.addEventListener("shown.bs.modal", () => campo("objetoNombre").focus());
    // Cerrar esta ventana devuelve al inventario o al baúl, no a la pantalla principal:
    // ni sonido de cerrar ni de volver a abrir (al crear ya suena el click)
    modalEl.addEventListener("hide.bs.modal", () => {
        if (modalOrigen) modalEl.dataset.sinSonidoCerrar = "1";
    });
    modalEl.addEventListener("hidden.bs.modal", () => {
        // Oculta para editar un efecto: al cerrar el efecto vuelve aquí, y esta al inventario o al baúl
        if (seVaAUnaHija(modalEl) || !modalOrigen) return;
        const origen = modalOrigen;
        modalOrigen = null;
        origen.dataset.sinSonidoAbrir = "1";
        bootstrap.Modal.getOrCreateInstance(origen).show();
    });
}

/* Debug: abrir la página con ?debug para ver el botón ______________________ */
function inicializarDebug() {
    if (!new URLSearchParams(window.location.search).has("debug")) return;

    // Acceso desde la consola del navegador: fichaDebug.personaje, fichaDebug.ejecutar()...
    window.fichaDebug = {
        personaje, ejecutar: () => ejecutarDebug(personaje), crearPersonajePrueba, validarFicha,
        // Rotura de armadura, escudo inhabilitado y Soñar despierto (lista de fallos; vacía si todo va bien)
        comprobarEfectosNuevos,
        comprobarHemorragia,
        // Resistencias en %, modificadores de ventaja / crítico fácil y artes con dado (listas de fallos)
        comprobarResistenciaPct, comprobarVentajaModificadores, comprobarDadoArte, comprobarApoyo, comprobarDificultad,
        // Inventario rápido del máster (inventarioRapido.js)
        comprobarInventarioRapido,
        // Campañas, biblioteca y piso de las artes (con las 52 artes fijas: reparto de pisos esperado)
        comprobarCampanas: () => comprobarCampanas(catalogoBase),
        // Recibir un golpe como desde un pop-up, p. ej. fichaDebug.recibirGolpe({ total: 5, efecto: { nombre: "X", estados:
        // [{ clave: "escudoInhabilitado", valor: 6, turnos: 3 }] } }, { tirada: 14 })
        recibirGolpe: (golpe, opciones = {}) => recibirGolpe({ total: 0, elemental: [], ...golpe }, { autor: "Prueba", titulo: "Prueba", ...opciones }),
        // Repinta la ficha tras cambiar fichaDebug.personaje a mano
        actualizar: () => actualizarTodo(),
        // Compendio de NPC: fichaDebug.compendio.info(), y páginas más pequeñas para ver cómo se reparten,
        // p. ej. fichaDebug.paginasCompendio(5000) (vuelve al tamaño normal recargando la página)
        compendio,
        paginasCompendio: (bytes) => tamanoPaginaCompendio(bytes),
        // Compendio de objetos comunes: fichaDebug.compendioObjetos.listar(), .info(), .setTamanoMaxPagina(bytes)
        compendioObjetos,
        // Modo lectura con un JSON cualquiera (modo máster), para probarlo sin sala
        abrirLectura: (json, info = { nombre: "Prueba" }) => abrirFichaLectura(typeof json === "string" ? json : JSON.stringify(json), info),
        // Artes: el catálogo cargado y los requisitos de cada una para este personaje
        get catalogoArtes() { return catalogoArtes; },
        // Copia un arte del catálogo a las artes sin equipar, p. ej. fichaDebug.anadirArte("golpe-horizontal")
        anadirArte: (id) => {
            const arte = catalogoArtes.find(a => a.id === id);
            if (!arte) return `No existe "${id}" en el catálogo`;
            personaje.artes.push(copiarDelCatalogo(arte));
            actualizarTodo();
            return `${arte.nombre} añadida a las artes sin equipar`;
        },
        // Energía de Sacro en una mano sin la ventana de magia (hasta que exista), p. ej.
        // fichaDebug.guardarEnergia("manoIzquierda", ["termika", "termika", "hela"]): gasta la boca y los PV de generar
        guardarEnergia: async (mano, elementos) => {
            const dedos = (elementos ?? []).slice(0, DEDOS_MANO).map((elemento, i) => ({ id: `${mano}-${i}`, elemento, origen: "generar" }));
            const { resultado } = await conEmbriaguez("general", () => guardarEnMano(personaje, mano, dedos, gastarAccionesOConfirmar));
            actualizarTodo();
            return resultado.resumen.join(" · ");
        },
        // Mascotas (mascotas.js): crearMascotaPrueba() añade un cristal sin máster; comprobarMascota() prueba guardar y
        // cargar, invocar, cambiar de ficha, la caché, agrietar y la EXP (lista de fallos; vacía si todo va bien)
        crearMascotaPrueba,
        comprobarMascota,
        cambiarAMascota, volverAPropietario,
        requisitosArtes: () => catalogoArtes.map(arte => {
            const { cumple, obligatorios, alternativos } = estadoRequisitos(personaje, arte);
            const marcar = (lista) => lista.map(r => `${r.ok ? "✓" : "✗"} ${r.texto}`).join(", ");
            return { id: arte.id, cumple, obligatorios: marcar(obligatorios), alternativos: marcar(alternativos) };
        })
    };

    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = "Debug";
    boton.style.cssText = "position:fixed;right:16px;top:16px;z-index:2000;padding:6px 14px;" +
        "border:2px solid #d1ab52;border-radius:8px;background:#fbfbfb;font-weight:bold;";
    boton.addEventListener("click", mostrarInformeDebug);
    document.body.appendChild(boton);
}

function mostrarInformeDebug() {
    const informe = ejecutarDebug(personaje);
    console.group("Debug de la ficha");
    Object.entries(informe).forEach(([seccion, lineas]) => console.log(seccion, lineas));
    console.groupEnd();

    const secciones = [
        ["Ida y vuelta (tu ficha)", informe.idaVueltaActual],
        ["Ida y vuelta (ficha de prueba con todos los campos)", informe.idaVueltaPrueba],
        ["Campos del modelo que no se guardan", informe.camposSinGuardar],
        ["Pantalla distinta del modelo", informe.interfaz],
        ["Avisos de reglas", informe.avisos]
    ];
    const escapar = (texto) => String(texto).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    document.getElementById("panelDebug")?.remove();
    const panel = document.createElement("div");
    panel.id = "panelDebug";
    panel.style.cssText = "position:fixed;right:16px;top:60px;z-index:2000;width:min(480px,calc(100vw - 32px));" +
        "max-height:70vh;overflow:auto;padding:12px 16px;border:3px solid #d1ab52;border-radius:10px;" +
        "background:#fbfbfb;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.2);";
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;">
            <b>Debug de la ficha</b><button type="button" class="btn-close" aria-label="Cerrar"></button>
        </div>` + secciones.map(([titulo, lineas]) => `
        <div style="margin-top:10px;">
            <b style="color:${lineas.length ? "#c0392b" : "#2e7d32"};">${lineas.length ? "✗" : "✓"} ${titulo}</b>
            ${lineas.length ? `<ul style="margin:4px 0 0;padding-left:18px;">${lineas.map(l => `<li>${escapar(l)}</li>`).join("")}</ul>` : ""}
        </div>`).join("");
    panel.querySelector(".btn-close").addEventListener("click", () => panel.remove());
    document.body.appendChild(panel);
}

/* Catálogo de artes (data/artes.json). Si no carga, la ficha sigue funcionando sin él. */
function cargarCatalogoArtes() {
    descargarCatalogo()
        .then(catalogo => {
            catalogoBase = catalogo;
            rehacerCatalogo();
            estadoCatalogoArtes = "ok";
        })
        .catch(error => {
            estadoCatalogoArtes = "error";
            console.warn("No se pudo cargar el catálogo de artes:", error);
        })
        .finally(actualizarCatalogoArtes);
}

document.addEventListener("DOMContentLoaded", () => {
    cargarCatalogoArtes();
    construirManosEquipamiento();
    inicializarEquipamiento();
    inicializarBloquesElementales();
    inicializarModsEquipo();
    inicializarHabilidadesReliquia();
    inicializarEfectosEquipo();
    inicializarExtrasEquipo();
    inicializarArmasLanzadas();
    inicializarArmasFuego();
    actualizarModificadores();
    parseModificadoresEquipo();
    actualizarTodo();
    inicializarTiradasHabilidades();
    inicializarTiradasNpc();
    inicializarValoresNpc();
    inicializarPartesNpc();
    inicializarMuerteNpc();
    inicializarMuerte();
    inicializarBotin();
    inicializarTurno();
    inicializarEstados();
    inicializarDanno();
    inicializarZona();
    inicializarMenuInventario();
    inicializarArtes();
    inicializarFormularioArte();
    inicializarCatalogoArtes();
    inicializarObjetos();
    inicializarCinturon();
    inicializarSacro({
        personaje: () => personaje,
        actualizarTodo: () => actualizarTodo(),
        aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
        gastar: gastarAccionesOConfirmar,
        conEmbriaguez,
        reproducir,
        enSala: () => Boolean(getEstadoOnline().sala),
        esMaster: MODO_MASTER,
        instancia: () => (MODO_MASTER ? `m-${personaje.idPersonaje}` : instanciaEmisora()),
        leerPersonaje: leerPersonajeDeInstancia,
        conPersonaje: conPersonajeDeInstancia,
        tirar: (opciones) => ejecutarTirada({ ...opciones, criticoFacil: obtenerConfiguracionTirada().criticoFacil }),
        abrirBotin: abrirBotinDe,
        encolarLocal: encolarHechizoLocal,
        cancelarLocal: cancelarHechizoLocal,
        pedirAmbienteLocal,
        // ¿Hay máster para resolver la magia? En una sala con algún personaje del máster conectado
        masterConectado: () => {
            const sala = getEstadoOnline().sala;
            return Boolean(sala?.master) && getTodosPersonajesSala().some(p => p.jugador === sala.master);
        },
        // Personajes de esta pestaña (el del jugador, o los de la sesión del máster) y los demás que se pueden elegir
        personajesPropios: () => (MODO_MASTER ? idsEnSesion().map(id => `m-${id}`) : [instanciaEmisora()]),
        // pesadilla (del registro de la sala) y, para los máximos de la transfusión, vida y vidaMax de los del máster
        // (con noSeCura) y de los compañeros de grupo (los publican en su entrada del grupo)
        personajesSala: () => {
            const propia = MODO_MASTER ? `m-${personaje.idPersonaje}` : instanciaEmisora();
            const sesion = MODO_MASTER ? idsEnSesion().map(id => `m-${id}`) : [];
            const deSala = getEstadoOnline().sala
                ? getTodosPersonajesSala().map(p => ({ instancia: p.instancia, nombre: p.nombre, npc: Boolean(p.npc), pesadilla: Boolean(p.pesadilla) })) : [];
            const todos = [...deSala, ...sesion.filter(i => !deSala.some(p => p.instancia === i)).map(i => ({ instancia: i }))];
            const grupo = getGrupoSala()?.miembros ?? [];
            return todos.filter(p => p.instancia && p.instancia !== propia).map(p => {
                if (!sesion.includes(p.instancia)) {
                    const companero = grupo.find(m => m.instancia === p.instancia && m.pvMax !== null && m.pvMax !== undefined);
                    return companero ? { ...p, vida: companero.pv, vidaMax: companero.pvMax, pesadilla: p.pesadilla || companero.pesadilla } : p;
                }
                const x = leerPersonajeDeInstancia(p.instancia);
                return x ? {
                    ...p, nombre: p.nombre || x.nombre, npc: Boolean(x.esNpc), pesadilla: esPesadilla(x), noSeCura: noSeCura(x),
                    vida: Number(x.vida) || 0, vidaMax: Number(x.vidaMax) || 0
                } : null;
            }).filter(Boolean);
        }
    });
    if (MODO_MASTER) inicializarSacroMaster({
        aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
        confirmar: confirmarSao,
        reproducir,
        iconoObjeto,
        detalleObjeto: (objeto) => `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`,
        abrirCrearObjeto: (...args) => abrirCrearObjetoEn(...args),
        abrirEditorObjeto: (...args) => abrirEditorObjeto(...args),
        crearEditorEstados: crearEditorEstadosAlAcertar,
        aplicarResultadoLocal: aplicarResultadoHechizo,
        aplicarAmbienteLocal: aplicarAmbienteSacro
    });
    inicializarCor();
    inicializarObjetosClave();
    // Estilo SAO en las ventanas pequeñas con campos (formularioSao.js)
    ["formObjetoClave", "formExperiencia", "formExtrasEquipo", "dannoCantidades", "formSesion", "panelCuenta", "cuerpoSala", "divEquipamiento"].forEach(id => prepararFormularioSao(document.getElementById(id)));
    inicializarConfirmar();
    inicializarPerfil();
    inicializarDiario();
    precargarSonidos();
    inicializarOpciones();
    inicializarSocial();
    inicializarHistorialPopups();
    inicializarBotonesModales();
    inicializarVentanas();
    inicializarDebug();
    // Trueque (interfazTrueque.js): antes del primer actualizarTodo, que devuelve lo apartado de un trueque a medias
    inicializarTrueque({
        personaje: () => personaje,
        enLectura: () => Boolean(lectura),
        actualizarTodo: () => actualizarTodo(),
        aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
        iconoObjeto,
        detalleObjeto: (objeto) => `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`,
        // Personaje propio del trueque (en modo máster, puede ser uno suyo que no está en la ficha)
        leerPersonaje: leerPersonajeDeInstancia,
        conPersonaje: conPersonajeDeInstancia,
        // Lo recibido va al botín: se abre si es el personaje de la ficha (cuando se cierre la ventana del trueque)
        abrirBotin: abrirBotinDe,
        // Personajes de esta pestaña (trueque local entre ellos): los del máster de la sesión, o el jugador y su mascota
        propios: () => (MODO_MASTER ? idsEnSesion().map(id => `m-${id}`) : [instanciaEmisora()])
    });
    // Creación de objetos por profesión (interfazCreacion.js): el jugador pide, el máster crea y envía
    inicializarCreacion({
        esMaster: MODO_MASTER,
        importarConVistaPrevia,
        personaje: () => personaje,
        enLectura: () => Boolean(lectura),
        aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
        iconoObjeto,
        detalleObjeto: (objeto) => `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`,
        leerPersonaje: leerPersonajeDeInstancia,
        conPersonaje: conPersonajeDeInstancia,
        abrirBotin: abrirBotinDe,
        abrirEditorObjeto: (...args) => abrirEditorObjeto(...args),
        abrirCrearObjeto: (...args) => abrirCrearObjetoEn(...args),
        confirmar: confirmarSao,
        crearVentanaHija,
        // Tirada de creación con el panel de tiradas; null si falla por embriaguez. `caracteristica` y `pj` (el que
        // crea, que en modo máster puede no ser el de la ficha) deciden la ventaja de Soñar despierto
        tirar: ({ caracteristica = null, pj = personaje, ...opciones }) => {
            if (fallaPorEmbriaguez(opciones.nombreAccion)) return null;
            const { modos, criticoFacil } = obtenerConfiguracionTirada({ caracteristica, habilidad: "profesion" }, pj);
            return ejecutarTirada({ ...opciones, criticoFacil, ...resolverModoTirada(modos) });
        }
    });
    actualizarTodo();
    // Compendio de objetos comunes (interfazCompendioObjetos.js): todos añaden; el máster además lo edita
    {
        inicializarCompendioObjetos({
            esMaster: MODO_MASTER,
            importarConVistaPrevia,
            crearVentanaHija,
            personaje: () => personaje,
            enLectura: () => Boolean(lectura),
            detalleObjeto: (objeto) => `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`,
            iconoObjeto,
            abrirEditorObjeto: (...args) => abrirEditorObjeto(...args),
            abrirCrearObjeto: (...args) => abrirCrearObjetoEn(...args),
            confirmar: confirmarSao,
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
            darObjeto: darObjetoDelCompendio,
            objetosFicha: objetosDeLaFicha,
            // Piso del personaje en pantalla (pisoDeNivel de pisos.js; un NPC, el suyo si lo tiene)
            pisoPersonaje: () => (personaje.esNpc && personaje.npc?.piso)
                || Math.min(compendioObjetos.PISO_MAXIMO, pisoDeNivel(personaje.nivel))
        });
    }
    // Importar y exportar del máster con vista previa (interfazPaqueteMaster.js): también los botones de importar de los
    // compendios y del historial
    if (MODO_MASTER) {
        inicializarPaqueteMaster({
            artesSala: () => artesSala,
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
            crearVentanaHija,
            candidatosGrupo: candidatosExportarGrupo,
            pedirFichasJugadores,
            abrirEditorObjeto: (...args) => abrirEditorObjeto(...args),
            abrirEditorArte: (...args) => abrirEditorArte(...args),
            abrirPerfilImportando,
            trasImportar: { npc: trasImportarNpc, objetos: trasImportarObjetos, artes: trasCambiarBiblioteca, recetas: trasImportarRecetas, personajes: trasImportarPersonajes },
            // Vista previa: icono y detalle de objetos y artes (sin el pj de la ficha: no suma sus bonificadores)
            iconoObjeto, detalleObjeto, etiquetaTipoEquipo, detalleArte,
            etiquetaTipoObjeto: (objeto) => TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? objeto.tipo,
            entradasApoyo: (apoyo) => entradasApoyo(cargarApoyo(apoyo), etiquetaAtributoApoyo)
        });
    }
    // Recompensas del máster para los jugadores (interfazRecompensas.js)
    if (MODO_MASTER) {
        inicializarRecompensas({
            // En una sala, los personajes conectados (no NPC); sin sala, los personajes de su sesión
            candidatos: () => {
                if (getEstadoOnline().sala) {
                    return getTodosPersonajesSala().filter(p => !p.npc && !p.mascota
                        && !(p.instancia?.startsWith("m-") && npcPorId(p.id ?? p.instancia.slice(2))?.esNpc))
                        .map(({ instancia, nombre }) => ({ instancia, nombre }));
                }
                return candidatosExportarGrupo().master.filter(c => c.enSesion).map(c => ({ instancia: `m-${c.id}`, nombre: c.nombre }));
            },
            // El que se mira en modo lectura, o el de la ficha si es un personaje
            preseleccion: () => {
                if (lectura) return getTodosPersonajesSala().find(p => p.id && p.id === personaje.idPersonaje && !p.instancia?.startsWith("m-"))?.instancia ?? null;
                return personaje.esNpc ? null : `m-${personaje.idPersonaje}`;
            },
            haySala: () => Boolean(getEstadoOnline().sala),
            aplicarRecompensa,
            // Compartir EXP: a quién le llega también (los que no son destinatarios) y cuánta, [{ instancia, cantidad }]
            expCompartida: (destinatarios, exp) => [...expCompartida(new Map(destinatarios.map(i => [i, exp])))]
                .filter(([instancia]) => !destinatarios.includes(instancia)).map(([instancia, cantidad]) => ({ instancia, cantidad })),
            aplicarExpCompartida,
            iconoObjeto,
            detalleObjeto: (objeto) => `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`,
            abrirEditorObjeto: (...args) => abrirEditorObjeto(...args),
            abrirCrearObjeto: (...args) => abrirCrearObjetoEn(...args),
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml))
        });
    }
    // Inventario rápido del máster: varios personajes, NPC, objetos comunes y catálogo a la vez (interfazInventarioRapido.js)
    if (MODO_MASTER) {
        // Personajes del máster por id: { id, json, nombre, npc } (el de la ficha, con lo que tiene en pantalla)
        const enFicha = (id) => !lectura && !personaje.esMascota && id === personaje.idPersonaje;
        const delMaster = () => todosMaster().map(({ id, resumen }) => ({ id, nombre: resumen?.nombre || "Sin nombre", npc: Boolean(resumen?.npc) }));
        // Biblioteca de campañas (interfazBiblioteca.js): NPC, objetos comunes y artes por campaña
        inicializarBiblioteca({
            crearVentanaHija,
            confirmar: confirmarSaoYVolver,
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
            fijas: () => catalogoBase,
            artesSala: () => artesSala,
            iconoObjeto,
            trasGuardar: ({ npc, objetos }) => {
                if (npc) trasImportarNpc();
                if (objetos) {
                    trasImportarObjetos();
                    rehacerCatalogo();
                    actualizarCatalogoArtes();
                }
            },
            quitarArtesSala: (ids) => quitarArtesDeSalaSinAviso(ids).catch(error => console.warn("No se pudieron quitar de la sala:", error))
        });
        [["btnBibliotecaCompendio", "modalCompendio"], ["btnBibliotecaCompendioObjetos", "modalCompendioObjetos"]].forEach(([boton, ventana]) => {
            document.getElementById(boton).addEventListener("click", () => {
                reproducir("click");
                abrirBiblioteca(document.getElementById(ventana));
            });
        });
        inicializarInventarioRapido({
            personajes: () => [
                ...delMaster().filter(p => !p.npc).map(p => ({ clave: `m:${p.id}`, nombre: p.nombre, tipo: "master" })),
                ...candidatosExportarGrupo().sala.map(c => ({ clave: `j:${c.jugador}|${c.id}`, nombre: c.nombre, tipo: "jugador", conectado: c.conectado }))
            ],
            npcs: () => ({
                sesion: delMaster().filter(p => p.npc && enSesionMaster(p.id)).map(p => ({ clave: `m:${p.id}`, nombre: p.nombre })),
                plantillas: compendio.listar().filter(p => visibleEn(p, getCampanaActual()))
                    .map(p => ({ clave: `p:${p.id}`, nombre: p.nombre, piso: p.piso }))
            }),
            cargarPaneles: async (claves) => {
                const datos = new Map();
                const jugadores = [];
                for (const clave of claves) {
                    const id = clave.slice(2);
                    if (clave.startsWith("m:")) {
                        const json = enFicha(id) ? personaje.toJSONString() : datosPersonajeMaster(id)?.json;
                        datos.set(clave, json ? { fuente: enFicha(id) ? "ficha" : "master", ref: id, json } : { error: "Ya no existe." });
                    } else if (clave.startsWith("p:")) {
                        const json = compendio.jsonDe(id);
                        datos.set(clave, json ? { fuente: "plantilla", ref: id, json } : { error: "Ya no existe." });
                    } else if (clave.startsWith("j:")) {
                        const [jugador, idPj] = id.split(/\|(.+)/);
                        const candidato = candidatosExportarGrupo().sala.find(c => c.jugador === jugador && c.id === idPj);
                        if (candidato) jugadores.push({ clave, candidato });
                    }
                }
                if (jugadores.length) {
                    const fichas = await pedirFichasJugadores(jugadores.map(({ candidato }) => ({ jugador: candidato.jugador, id: candidato.id })));
                    fichas.forEach((ficha, i) => {
                        const { clave, candidato } = jugadores[i];
                        const bloqueo = !candidato.conectado ? "Desconectado: solo se puede mirar."
                            : ficha.sinRespuesta ? "No ha respondido: solo se puede mirar su última copia." : null;
                        datos.set(clave, ficha.error ? { error: ficha.error, nombre: candidato.nombre }
                            : { fuente: "jugador", ref: candidato.id, nombre: candidato.nombre, json: ficha.json, bloqueo });
                    });
                }
                return datos;
            },
            // Lo de la campaña de la sala (sin sala, todo): objetos comunes y catálogo (fijas, biblioteca y las de los
            // jugadores). Las nuevas van a la biblioteca del máster (origen "sala" = no fija)
            comun: () => {
                rehacerCatalogo();
                const fijas = new Set(catalogoBase.map(arte => arte.id));
                return {
                    objetos: compendioObjetos.listar("propio", getCampanaActual() ?? undefined),
                    artes: catalogoArtes.map(arte => {
                        if (fijas.has(arte.id)) return { id: arte.id, origen: "base", categoria: categoriaEnCatalogo(arte), arte };
                        const entrada = entradaCatalogo(arte.id);
                        return { id: arte.id, origen: "sala", entrada, arte: { ...arte, idCatalogo: null }, categoria: categoriaEnCatalogo(arte) };
                    }),
                    haySala: true
                };
            },
            categoriasCatalogo,
            guardarPanel: (panel, apartados) => {
                if (panel.fuente === "ficha") {
                    aplicarApartados(personaje, apartados);
                    actualizarTodo();
                } else if (panel.fuente === "master") {
                    conPersonajeMaster(panel.ref, pj => aplicarApartados(pj, apartados));
                } else if (panel.fuente === "plantilla") {
                    const json = compendio.jsonDe(panel.ref);
                    if (!json) return;
                    const pj = pjDeJson(json);
                    aplicarApartados(pj, apartados);
                    compendio.guardarPlantilla(panel.ref, pj);
                    subirCompendio();
                }
            },
            enviarJugadores: enviarCambiosMaster,
            guardarComun: async (comun) => {
                for (const cambio of comun.cambiosObjetos) {
                    if (cambio.accion === "anadir") compendioObjetos.anadirObjeto(cambio.objeto, cambio.piso, cambio.oculto);
                    else if (cambio.accion === "sustituir") compendioObjetos.guardarObjeto(cambio.id, cambio.objeto, cambio.piso, cambio.oculto);
                    else compendioObjetos.cambiarOculto(cambio.id, cambio.oculto);
                }
                if (comun.cambiosObjetos.length) subirObjetosComunes();
                if (!comun.cambiosArtes.length) return;
                // Si la misma arte cambia dos veces, cuenta la última. Las nuevas y las de la biblioteca, en la
                // biblioteca; las de los jugadores, en la sala (un solo lote, conserva su autor)
                const porId = [...new Map(comun.cambiosArtes.map(c => [c.id, c])).values()];
                porId.filter(c => !c.sustituir || c.sustituir.biblioteca).forEach(c => {
                    if (c.sustituir) compendioObjetos.guardarArte(c.sustituir.id, c.arte, { categoria: c.categoria });
                    else compendioObjetos.anadirArte(c.arte, { categoria: c.categoria });
                });
                trasCambiarBiblioteca();
                const deSala = porId.filter(c => c.sustituir && !c.sustituir.biblioteca);
                if (deSala.length) {
                    await guardarArtesSalaLote(deSala.map(c => ({ arte: c.arte, id: c.sustituir.id, categoria: c.categoria, autorOriginal: c.sustituir })));
                }
            },
            iconoObjeto: (objeto) => (objeto.tipo === "clave" ? "llave" : iconoObjeto(objeto)),
            detalleObjeto: (objeto) => (objeto.tipo === "clave" ? `Objeto clave${objeto.descripcion ? ` · ${objeto.descripcion}` : ""}`
                : `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`),
            detalleArte,
            abrirCrearObjeto: (...args) => abrirCrearObjetoEn(...args),
            abrirEditorArte: (...args) => abrirEditorArte(...args),
            confirmar: confirmarSaoYVolver,
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml))
        });
    }
    // Ventana Configuración del menú de opciones: volúmenes y nombres de la cabecera (interfazConfiguracion.js)
    inicializarConfiguracion();
    // Dificultad de las tiradas de habilidad: pulsar el pop-up abre la tabla del piso (interfazDificultad.js)
    if (MODO_MASTER) {
        inicializarDificultad({
            personajes: () => personajesDificultad(),
            haySala: () => Boolean(getEstadoOnline().sala),
            pisoSala, cambiarPisoSala, alCambiarPisoSala,
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml))
        });
    }
    // Modo máster: sus personajes guardados en local, la cabecera y su perfil (interfazMaster.js)
    if (MODO_MASTER) {
        inicializarMaster({
            importarConVistaPrevia,
            personaje: () => personaje,
            abrirFicha: abrirFichaMaster,
            comprobarCambios,
            marcarGuardado,
            actualizar: actualizarTodo,
            confirmar: confirmarSao,
            aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
            // Inventario, baúl y objetos clave del perfil: mismas ventanas que la ficha, sobre el borrador
            detalleObjeto: (objeto) => `${TIPOS_OBJETO[objeto.tipo]?.etiqueta ?? ""} · ${detalleObjeto(objeto)}`,
            iconoObjeto,
            abrirEditorObjeto: (...args) => abrirEditorObjeto(...args),
            abrirCrearObjeto: (...args) => abrirCrearObjetoEn(...args),
            abrirEditorObjetoClave: (...args) => abrirEditorObjetoClave(...args),
            // Artes del perfil: catálogo y formulario de la ficha, sobre el borrador
            detalleArte,
            // Habilidades del Underworld (mismo bloque que en tu perfil)
            htmlHabilidadesUnderworld,
            abrirEditorArte: (...args) => abrirEditorArte(...args),
            abrirEditorOnirica: (...args) => abrirEditorOnirica(...args),
            abrirCatalogo: (...args) => abrirCatalogoEn(...args),
            // Añadir un arte del perfil al catálogo de la sala
            botonAlCatalogo, anadirArteAlCatalogo,
            // Turno de sus personajes (el del máster y los que empiezan a la vez)
            turnoDe,
            // Uno suyo empieza a la vez: se apunta y se anuncia a la sala (avisarTurno)
            fijarTurno: (id, turno) => { turnos.set(id, turno); avisarTurno(turno, id); },
            // Sus personajes en grupos: estado de uno que no está en la ficha
            publicarEstadoDe,
            // Ficha de un jugador en modo lectura
            abrirLectura: abrirFichaLectura,
            lectura: () => lectura,
            // Un NPC suyo que no está en la ficha ha llegado a 0 PV
            alMorirNpc: (id) => abrirMuerteNpc(id, null),
            alCambiarFase: avisarCambioFase,
            // Un personaje suyo que no está en la ficha empieza turno a 0 PV o menos
            alMorir: (id) => mostrarMuerte(`m-${id}`)
        });
    }
    // La ficha de la última visita (en máster, su último personaje); si no hay, la vacía de inicio
    // (cerrar sin tocar nada no avisa)
    if (!(MODO_MASTER ? restaurarMaster() : restaurarCache())) marcarGuardado();
    if (MODO_MASTER) actualizarHudMaster(); // el primer personaje se acaba de guardar
    // Online (Firebase): si la última vez se dejó la sesión abierta, se recupera con su sala
    // Campañas (interfazCampanas.js): la de la sala decide qué se ve del catálogo, los objetos comunes y los NPC
    inicializarCampanas({
        esMaster: MODO_MASTER,
        aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
        confirmar: confirmarSaoYVolver,
        artesSala: () => artesSala,
        alCambiarCampana: () => {
            rehacerCatalogo();
            actualizarCatalogoArtes();
            if (MODO_MASTER) actualizarHudMaster();
        }
    });
    inicializarOnline({
        modoMaster: MODO_MASTER,
        personaje: () => personaje,
        aplicarCambiosMaster,
        cargarFicha,
        marcarGuardado,
        confirmar: confirmarSaoYVolver,
        master: MODO_MASTER ? { pendientesDeNube: pendientesMasterDeNube, marcarSubido: marcarSubidoMaster, proveedorSala: proveedorSalaMaster } : null,
        alCambiarEstadosSala: () => actualizarHudMaster(),
        hayCambiosSinGuardar: () => { comprobarCambios(); return hayCambiosSinGuardar; },
        aviso: (titulo, lineas) => mostrarPopupInfo(escaparHtml(titulo), lineas.map(escaparHtml)),
        alCambiarEstado: () => {
            menuOpciones?.actualizar();
            alCambiarSalaMaster();
            actualizarCatalogoArtes();
        },
        alCambiarArtesSala,
        // Las opciones "Ofrecer a…" del inventario dependen de qué personajes hay en la sala
        alCambiarPersonajes: () => {
            actualizarObjetos();
            actualizarHudMaster();
            // Compartir artes: tu compañero entra o sale de la sala
            if (comprobarPrestamoArtes()) actualizarTodo();
        },
        actualizar: actualizarTodo,
        // El submenú Grupo cambia según estés en un grupo o seas el líder; el turno de tus compañeros
        alCambiarGrupo: () => { menuSocial?.actualizar(); comprobarTurnoGrupo(); },
        turnoPropio: () => turnoDe(personaje.idPersonaje),
        // Ficha resumida: la tuya para enviarla a un compañero y la ventana para ver la suya
        resumenPropio,
        mostrarFichaResumen,
        abrirPerfil: abrirPerfilSegunModo, // al pulsar tu fila del grupo en la cabecera
        // Mascotas: tus filas del grupo (tú y tu mascota invocada), cambiar de ficha entre ellas y quién mira los
        // colores de los NPC (el dueño, aunque la mascota esté en la ficha)
        filasLocalesGrupo,
        cambiarFicha: cambiarFichaLocal,
        observador: () => duenoActual(),
        // Personaje al que va un evento privado (en modo máster, uno de los suyos aunque no esté en la ficha)
        leerPersonaje: leerPersonajeDeInstancia,
        conPersonaje: conPersonajeDeInstancia,
        resumenDe: (instancia) => resumenPropio(leerPersonajeDeInstancia(instancia))
    });
});