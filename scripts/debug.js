// scripts/debug.js
// Herramientas para comprobar que la ficha se guarda, se carga y se pinta correctamente.
// Se activan abriendo la página con ?debug en la URL (ver interfaz.js).

import PJ, { ESTADOS_LISTA, HABILIDADES_UNDERWORLD, HABILIDADES_LISTA } from "./PJ.js";
import Equipamiento, { esArmaFuego } from "./equipamiento.js";
import Modificador, { TURNOS_PERMANENTE } from "./modificador.js";
import * as IR from "./inventarioRapido.js";
import { aplicarApartados } from "./inventarioRapido.js";
import { cargarObjeto, crearInventarioVacio, capacidadInventario, aplicarEfectoEnObjetivo, aplicarEfectosPrevios, defensaSinEscudo, motivoEscudoInhabilitado } from "./objetos.js";
import { cargarEfectos } from "./efectosEquipo.js";
import { puedeBloquear, bloquearConEscudo, levantarEscudo, golpeDeArteBloqueable, artesParaBloquear, bloquearArte, pasivasAlBloquear, golpeDevuelto } from "./escudo.js";
import { pisoDeArte, setArtesPrestadas, artesPrestadas, duenoPrestadas, cargarArte, artesEquipadas, ranurasUsadas, motivoRequisitos, desbloqueosDisponibles, tirarDadoArte, arteConCara, calcularDannoArte } from "./artes.js";
import { convertirEnJefe, copiarFase, aplicarFase, esJefe, faseActual, numeroFases } from "./jefes.js";
import { limpiarPesadilla } from "./npc.js";
import { aplicarDanno, activarEstado } from "./estados.js";
import { iniciarTurno } from "./turno.js";
import { descansoLargo } from "./zonas.js";
import {
    costeGenerar, motivoNoGenerar, dannoElementos, factorRadio, golpesDeElementos, partesHechizo, motivoNoDedos, golpesDeFilas,
    propuestaObjetos, cristalParaLlenar, motivoDedoNoUsable, motivoNoGuardarEnMano, energiaDe, quitarElementos, devolverElementos, dannoDedo,
    redondearMagia
} from "./sacro.js";
import { cargarMagiaPendiente } from "./elementosSacro.js";
import { cargarApoyo, aplicarApoyo } from "./apoyo.js";
import { prepararInstrumento } from "./instrumentos.js";
import { prepararAtaque, calcularDannoLanzamiento } from "./ataque.js";
import { tablaDificultad, posicionEscalera, habilidadesTirada, cargarHabilidadesTirada, tiradaMedia, HABILIDADES_TIRADA,
    CARACTERISTICA_ALTA } from "./dificultad.js";
import { maxHabilidadNivel, rangoPiso, pisoPorRequisitos } from "./pisos.js";
import * as campanas from "./campanas.js";
import * as biblioteca from "./biblioteca.js";

/* Ids de la interfaz que no coinciden con el nombre del campo en PJ */
const ALIAS_INTERFAZ = { arte: "puntosArte" };

/**
 * Guarda el personaje, lo carga en un PJ nuevo y lo vuelve a guardar.
 * Cualquier diferencia entre los dos JSON es un campo que se pierde o cambia al cargar.
 * @returns {{ diferencias: string[], sinGuardar: string[] }}
 */
export function verificarIdaVuelta(personaje) {
    const original = JSON.parse(personaje.toJSONString());
    const copia = new PJ();
    // Las artes prestadas (compartir artes) no se guardan: la copia las tiene igual para que los totales coincidan
    setArtesPrestadas(copia, { de: duenoPrestadas(personaje), artes: artesPrestadas(personaje) });
    copia.cargarJSON(JSON.parse(JSON.stringify(original)));
    const recargado = JSON.parse(copia.toJSONString());

    const diferencias = [];
    compararProfundo(original, recargado, "", diferencias);

    // Propiedades del modelo que no llegan al JSON
    // (npc solo se guarda en los NPC)
    const sinGuardar = Object.keys(personaje).filter(campo => !(campo in original) && !(campo === "npc" && !personaje.esNpc));

    return { diferencias, sinGuardar };
}

function compararProfundo(a, b, ruta, diferencias) {
    if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
        const claves = new Set([...Object.keys(a), ...Object.keys(b)]);
        for (const clave of claves) {
            compararProfundo(a[clave], b[clave], ruta ? `${ruta}.${clave}` : clave, diferencias);
        }
        return;
    }
    if (a !== b) {
        diferencias.push(`${ruta}: guardado ${JSON.stringify(a)} → cargado ${JSON.stringify(b)}`);
    }
}

/**
 * Crea un PJ con todos los campos distintos de los valores por defecto,
 * para que la ida y vuelta detecte campos que se guardan pero no se cargan.
 */
export function crearPersonajePrueba() {
    const pj = new PJ();
    let contador = 2;

    for (const [campo, valor] of Object.entries(pj)) {
        if (typeof valor === "number") pj[campo] = contador++;
        else if (typeof valor === "boolean") pj[campo] = !valor;
        else if (typeof valor === "string") pj[campo] = `prueba ${campo}`;
    }
    pj.nivel = 20;
    pj.zona = "base"; // solo admite claves de ZONAS
    pj.esNpc = false; // el NPC tiene su propia ficha de prueba (crearNpcPrueba)
    // Solo existen en un NPC (cargarJSON los pone a false sin esNpc): tienen sus propias fichas de prueba
    pj.esJefe = false;
    pj.esPesadilla = false;
    pj.esMascota = false; // mascota: comprobarMascota en interfaz.js
    pj.noConvencible = false;
    pj.nivelesPendientes = 0;

    ESTADOS_LISTA.forEach((estado, i) => {
        pj.estados[estado] = { valor: i + 1, turnos: i % 2 ? TURNOS_PERMANENTE : i + 2 };
    });
    const crearEquipo = (nombre, tipo) => {
        const equipo = new Equipamiento(nombre, `descripción ${nombre}`, tipo, 4, 1, 2);
        equipo.defensa = 3;
        equipo.enUso = true;
        equipo.modificadores = [new Modificador(`mod ${nombre}`, "combate", 1, TURNOS_PERMANENTE)];
        return equipo;
    };

    // Un objeto de cada tipo, con todo lo anidado (modificadores, estados, elemental, equipo). El café usa el formato
    // antiguo (un solo `estado`) para comprobar que carga como lista
    const pocion = cargarObjeto({ tipo: "pocion", nombre: "poción", descripcion: "cura", cantidad: 2, pv: 4, pa: 1,
        estados: [{ clave: "regeneracion", valor: 1, turnos: 3, quitar: false }, { clave: "veneno", valor: 0, turnos: TURNOS_PERMANENTE, quitar: true }] });
    const objetos = [
        { tipo: "comida", nombre: "café", cantidad: 3, modificadores: [{ nombre: "café", modificado: "percepcion", numero: 2, turnos: TURNOS_PERMANENTE }],
            estado: { clave: "regeneracion", valor: 1, turnos: TURNOS_PERMANENTE, quitar: false } },
        pocion,
        { tipo: "pocion", nombre: "antídoto", cantidad: 1, pv: 0, estados: [{ clave: "veneno", valor: 0, turnos: TURNOS_PERMANENTE, quitar: true }] },
        { tipo: "equipo", nombre: "hacha", descripcion: "pesada", equipo: crearEquipo("hacha", "hacha") },
        { tipo: "cristal", nombre: "cristal", descripcion: "teletransporte", cantidad: 1 },
        { tipo: "material", nombre: "mineral", cantidad: 5 },
        { tipo: "arrojadiza", nombre: "daga", cantidad: 4, danno: 2, estados: [{ clave: "veneno", valor: 2, turnos: 3 }, { clave: "aturdido", valor: 1, turnos: TURNOS_PERMANENTE }],
            elemental: { tipo: "fuego", cantidad: 3 } }
    ].map(cargarObjeto);
    // 10 huecos: los 5 base + el modificador "inventario" +5 de abajo
    pj.inventario = crearInventarioVacio(10);
    objetos.forEach((objeto, i) => { pj.inventario[i] = objeto; });
    pj.baul = objetos.map(objeto => cargarObjeto({ ...objeto, cantidad: 7 }));
    pj.objetosClave = [{ nombre: "llave", descripcion: "abre la puerta" }, { nombre: "mapa", descripcion: "" }];
    pj.armasLanzadas = [{ mano: "manoIzquierda", equipo: crearEquipo("cuchillo lanzado", "cuchillo") }];
    pj.botin = [cargarObjeto({ tipo: "material", nombre: "piel", cantidad: 2 })]; // recompensa de un NPC por recoger

    pj.manoDerecha = crearEquipo("espada", "espada");
    pj.manoDerecha.pocionAplicada = { ...pocion, cantidad: 1 };
    pj.manoDerecha.dannoElemental = { fuego: 1, electricidad: 0, hielo: 2, luz: 0, oscuridad: 3 };
    // Efectos de equipo: una pasiva y una activa en el arma
    pj.manoDerecha.efectos = cargarEfectos([
        { id: "efecto-pasiva", nombre: "filo", tipo: "pasiva", descripcion: "afilada", modificadores: [{ modificado: "dFisico", numero: 1 }] },
        { id: "efecto-activa", nombre: "tajo", tipo: "activa", costePA: 1, danno: 2, golpes: 2, dannoElemental: { fuego: 1 } }
    ]);
    pj.manoIzquierda = crearEquipo("escudo", "escudo");
    pj.equipoArmadura = crearEquipo("cota", "ligera");
    pj.equipoArmadura.resistencias = { fuego: 1, electricidad: 2, hielo: 3, luz: 4, oscuridad: 5 };
    pj.accesorios = [crearEquipo("anillo", "accesorio"), crearEquipo("collar", "accesorio")];
    // Reliquias: el arma de la mano derecha, el primer accesorio y un amuleto (reliquia de mano) en el inventario
    pj.accesorios[0].reliquia = { habilidades: [{ nombre: "eco", descripcion: "repite", enfriamiento: 4, restante: 2 }] };
    // Cinturón con un objeto de cada tipo admitido y un hueco libre (cinturon.js)
    pj.accesorios[1].cinturon = {
        huecos: 4,
        objetos: [objetos.find(o => o.tipo === "pocion"), objetos.find(o => o.tipo === "cristal"), objetos.find(o => o.tipo === "arrojadiza"), null]
            .map(o => (o ? { ...JSON.parse(JSON.stringify(o)), cantidad: 1 } : null))
    };
    pj.manoDerecha.reliquia = { habilidades: [{ nombre: "corte", descripcion: "x2", enfriamiento: 2, restante: 1 }] };
    const amuleto = crearEquipo("amuleto", "reliquia");
    amuleto.reliquia = { habilidades: [
        { nombre: "destello", descripcion: "ciega", enfriamiento: 3, restante: 3 },
        { nombre: "escudo", descripcion: "+3 defensa", enfriamiento: 0, restante: 0 }
    ] };
    pj.inventario[pj.inventario.findIndex(hueco => !hueco)] = cargarObjeto({ tipo: "equipo", nombre: "amuleto", equipo: amuleto });
    pj.estados.veneno.descansoCorto = true; // se quita con el descanso corto
    const deComida = new Modificador("café", "percepcion", 2, TURNOS_PERMANENTE);
    deComida.origen = "comida";
    pj.comidaActiva = "café";
    pj.modificadores = [
        new Modificador("permanente", "percepcion", 2, TURNOS_PERMANENTE),
        new Modificador("temporal", "cultura", -1, 3),
        new Modificador("mochila", "inventario", 5, TURNOS_PERMANENTE),
        Object.assign(new Modificador("hasta descansar", "combate", 1, TURNOS_PERMANENTE), { descansoCorto: true }),
        deComida
    ];
    // Artes: una activa con todos los campos (requisitos de cada tipo) y una pasiva con modificadores
    pj.artes = [
        cargarArte({
            id: "prueba-activa", idCatalogo: "golpe-horizontal", equipada: true, nombre: "activa", tipo: "activa",
            grupo: "espada", etiquetas: ["espada"], descripcion: "golpe", ranuras: 2, notaRequisitos: "nota",
            requisitos: [
                { tipo: "nivel", valor: 16 },
                { tipo: "caracteristica", clave: "aguante", valor: 4.5 },
                { tipo: "habilidad", clave: "combate", valor: 3, alternativo: true },
                { tipo: "armadura", tipos: ["ligera", "media"], alternativo: true },
                { tipo: "arma", tipos: ["espada"], ambasManos: true },
                { tipo: "escudo", tipos: ["escudo"] }
            ],
            costePA: 2, combo: true, uso: { tipo: "arma", armas: ["espada"], ambasManos: false },
            danno: 4, dannoElemental: { fuego: 1, electricidad: 0, hielo: 0, luz: 0, oscuridad: 2 }, golpes: 2, haceDanno: true
        }),
        cargarArte({
            id: "prueba-pasiva", idCatalogo: null, equipada: false, nombre: "pasiva", tipo: "pasiva", grupo: "propia",
            descripcion: "regenera", requisitos: [], modificadores: [{ modificado: "regeneracion", numero: 2 }]
        }),
        // Habilidad onírica (Underworld): equipada, sin memoria ni requisitos (el diario va debajo)
        cargarArte({
            id: "prueba-onirica", onirica: true, nombre: "sueño", tipo: "pasiva", descripcion: "onírica",
            modificadores: [{ modificado: "percepcion", numero: 1 }]
        })
    ];
    // Diario: varias páginas con formato (ya saneadas, para que la ida y vuelta las deje igual)
    pj.diario = ["<b>Día 1</b><div>texto <i>en cursiva</i></div>", "<ul><li>uno</li><li><u>dos</u></li></ul>", ""];
    pj.calcularCaracteristicas();
    return pj;
}

/** NPC con todos sus campos distintos de los valores por defecto (npc.js) */
export function crearNpcPrueba() {
    const crearEquipo = (nombre, tipo) => {
        const equipo = new Equipamiento(nombre, `descripción ${nombre}`, tipo, 4, 0, 0);
        equipo.modificadores = [new Modificador(`mod ${nombre}`, "defensa", 1, TURNOS_PERMANENTE)];
        return equipo;
    };
    const pj = new PJ();
    pj.esNpc = true;
    pj.idPlantilla = "plantilla-prueba";
    pj.nombre = "lobo de prueba";
    pj.nivel = 22;
    Object.assign(pj.npc, {
        vidaMax: 77, puntosArteMax: 3, defensa: 15, iniciativa: 9, vMovimiento: 6, perspicacia: 11,
        percepcionPasiva: 13, aguante: 7, expRecompensa: 250,
        tiradas: [{ nombre: "Olfato", valor: 6 }, { nombre: "Aullido", valor: -1 }],
        recompensa: {
            cor: 40,
            objetos: [cargarObjeto({ tipo: "material", nombre: "piel", cantidad: 3 })],
            objetosClave: [{ nombre: "colmillo", descripcion: "de lobo" }]
        },
        partes: [
            { id: "izquierda", nombre: "Pata izquierda", disponible: true, equipo: null },
            { id: "derecha", nombre: "Pata derecha", disponible: false, equipo: null },
            { id: "cabeza", nombre: "Boca", disponible: true, equipo: null },
            { id: "pies", nombre: "Patas traseras", disponible: true, equipo: null },
            { id: "cola", nombre: "Cola", disponible: false, equipo: null },
            { id: "ala", nombre: "Ala", disponible: true, equipo: null }
        ]
    });
    // Arma a dos manos en la cola que ocupa también el ala, con acierto, dado y daño elemental
    const coletazo = crearEquipo("coletazo", "espadon");
    Object.assign(coletazo, { acierto: 5, dado: 2, parteSecundaria: "ala", dannoElemental: { fuego: 2, electricidad: 0, hielo: 0, luz: 0, oscuridad: 0 } });
    pj.npc.partes[4].equipo = coletazo;
    pj.manoIzquierda = Object.assign(crearEquipo("garra", "cuchillo"), { acierto: 3, dado: 0 });
    pj.equipoArmadura = Object.assign(crearEquipo("piel", "media"), {
        resistencias: { fuego: 0, electricidad: 0, hielo: 2, luz: 0, oscuridad: 0 },
        debilidades: { fuego: 1.5, electricidad: 0, hielo: 0, luz: 2, oscuridad: 0, hemorragia: 0 }
    });
    pj.modificadores.push(new Modificador("frágil", "deb_hielo", 0.75, TURNOS_PERMANENTE));
    pj.modificadores = [new Modificador("furia", "defensa", 2, 3)];
    pj.calcularCaracteristicas();
    pj.vida = 50;
    pj.puntosArte = 2;
    return pj;
}

/**
 * Compara los campos visibles en la página con los del modelo.
 * @returns {string[]} descripción de cada campo que no coincide
 */
export function verificarInterfaz(personaje, documento = document) {
    const errores = [];

    documento.querySelectorAll("input[id], textarea[id], select[id]").forEach(el => {
        const campo = ALIAS_INTERFAZ[el.id] ?? el.id;
        if (!(campo in personaje)) return;
        // Las habilidades se ven con las del Underworld sumadas (getBaseHabilidad); lo invertido está en personaje[hab]
        const valorModelo = HABILIDADES_LISTA.includes(campo) && typeof personaje.getBaseHabilidad === "function"
            ? personaje.getBaseHabilidad(campo) : personaje[campo];
        if (typeof valorModelo === "object") return;

        const coincide = el.type === "number"
            ? Number(el.value) === Number(valorModelo)
            : String(el.value) === String(valorModelo);
        if (!coincide) {
            errores.push(`#${el.id}: pantalla ${JSON.stringify(el.value)} ≠ modelo ${JSON.stringify(valorModelo)}`);
        }
    });

    // Filas del inventario y del baúl: nombre y cantidad ("2/5" en el inventario, "×2" en el baúl)
    const compararLista = (selector, lista, etiqueta) => {
        const filas = documento.querySelectorAll(`${selector} .fila-objeto`);
        if (filas.length !== lista.length) {
            errores.push(`${etiqueta}: ${filas.length} filas en pantalla ≠ ${lista.length} en el modelo`);
        }
        filas.forEach((fila, i) => {
            const item = lista[i] ?? null;
            const nombre = fila.querySelector(".objeto-nombre")?.textContent ?? null;
            const cantidad = parseInt((fila.querySelector(".objeto-cantidad")?.textContent ?? "").replace("×", "")) || null;
            const enPantalla = nombre === null ? null : { nombre, cantidad };
            const enModelo = item && { nombre: item.nombre, cantidad: item.cantidad };
            if (JSON.stringify(enPantalla) !== JSON.stringify(enModelo)) {
                errores.push(`${etiqueta}[${i}]: pantalla ${JSON.stringify(enPantalla)} ≠ modelo ${JSON.stringify(enModelo)}`);
            }
        });
    };
    compararLista("#listaInventario", personaje.inventario, "inventario");
    if (personaje.baul.length) compararLista("#listaBaul", personaje.baul, "baul");

    return errores;
}

/**
 * Reglas de validación de la ficha (09-modelo-de-datos.md §3).
 * Son avisos: el máster puede hacer excepciones.
 * @returns {string[]}
 */
/* Armas de fuego puestas (manos y partes de un NPC): balas dentro del cargador, solo materiales de herrería, y balas
   infinitas solo en los NPC */
function avisosArmasFuego(pj) {
    const avisos = [];
    const equipos = [pj.manoIzquierda, pj.manoDerecha, ...(pj.esNpc ? (pj.npc?.partes ?? []).map(p => p.equipo) : [])];
    equipos.filter(esArmaFuego).forEach(item => {
        const nombre = item.nombre?.trim() || "Arma de fuego";
        if (item.balas.length > item.cargador) avisos.push(`${nombre}: ${item.balas.length} balas en un cargador de ${item.cargador}.`);
        if (item.balas.some(bala => bala.tipo !== "material" || bala.subtipo !== "herreria")) avisos.push(`${nombre}: tiene balas que no son materiales de herrería.`);
        if (item.balasInfinitas && !pj.esNpc) avisos.push(`${nombre}: balas infinitas en un personaje (solo cuentan en los NPC).`);
    });
    return avisos;
}

export function validarFicha(pj) {
    if (pj.esNpc) return [...validarNpc(pj), ...avisosArmasFuego(pj)];
    const avisos = avisosArmasFuego(pj);
    const caracteristicas = ["fortaleza", "reflejos", "voluntad", "inteligencia"];

    const sumaCar = pj.getPuntosCaracteristicasGastados();
    if (sumaCar !== pj.getPuntosCaracteristicasTotales()) {
        avisos.push(`Las características suman ${sumaCar} (deberían sumar ${pj.getPuntosCaracteristicasTotales()}).`);
    }
    caracteristicas.forEach(car => {
        if (pj[car] < 1 || pj[car] > pj.getMaxCaracteristicas()) {
            avisos.push(`${car} = ${pj[car]}: debe estar entre 1 y ${pj.getMaxCaracteristicas()}.`);
        }
    });

    const disponibles = pj.getPuntosHabilidadDisponibles();
    if (disponibles < 0) avisos.push(`Se han gastado ${-disponibles} puntos de habilidad de más.`);
    else if (disponibles > 0) avisos.push(`Quedan ${disponibles} puntos de habilidad sin repartir.`);

    const maxHab = pj.getMaxHabilidad();
    ["atletismo", "combate", "percepcion", "subterfugio", "comunicacion", "cultura", "profesion", "sacro"]
        .forEach(hab => {
            if (pj[hab] > maxHab) avisos.push(`${hab} = ${pj[hab]} supera el máximo de su nivel (${maxHab}).`);
        });
    // Habilidades del Underworld (perfil): dentro de su máximo y solo con la casilla Underworld
    Object.entries(HABILIDADES_UNDERWORLD).forEach(([hab, { etiqueta, max }]) => {
        const valor = pj.habilidadesUnderworld?.[hab];
        if (!Number.isInteger(valor) || valor < 0 || valor > max) avisos.push(`Habilidad del Underworld ${etiqueta} = ${valor} (debe estar entre 0 y ${max}).`);
        if (pj.getBaseHabilidad(hab) > Math.max(maxHab, pj[hab])) avisos.push(`${hab} con el Underworld (${pj.getBaseHabilidad(hab)}) supera el máximo de su nivel.`);
    });
    if (pj.underworldHabilitado && !pj.esUnderworld) avisos.push("Habilidades del Underworld habilitadas sin la casilla Underworld (no suman).");
    if (!pj.esUnderworld && pj.sacro > 0) avisos.push(`Sacro = ${pj.sacro} sin la casilla Underworld (debería ser 0).`);
    if (!Array.isArray(pj.diario) || pj.diario.length === 0) avisos.push("El diario no tiene ninguna página (debería tener al menos una).");
    if (!pj.esUnderworld && pj.dMagico !== 0) avisos.push(`Daño mágico = ${pj.dMagico} sin la casilla Underworld (debería ser 0).`);

    const penalizacion = Number(pj.equipoArmadura?.penalizacionAtletismo) || 0;
    if (penalizacion > pj.getBaseHabilidad("atletismo")) {
        avisos.push(`La armadura penaliza ${penalizacion} de Atletismo y solo tienes ${pj.getBaseHabilidad("atletismo")}: no se puede llevar.`);
    }

    if (pj.manoIzquierda?.tipo === "estoque" && pj.manoDerecha?.tipo === "estoque") {
        avisos.push("No se pueden llevar dos estoques.");
    }

    // vidaMax ya descuenta la oscuridad (los PV sí pueden ser negativos: a 0 o menos se muere al empezar turno)
    if (pj.vida > pj.vidaMax) avisos.push(`PV actuales (${pj.vida}) por encima del máximo (${pj.vidaMax}).`);

    if (pj.puntosArte > pj.puntosArteMax) {
        avisos.push(`PA actuales (${pj.puntosArte}) por encima del máximo (${pj.puntosArteMax}).`);
    }

    if (pj.nivel < 1 || pj.nivel > 150) avisos.push(`Nivel ${pj.nivel} fuera de rango (1–150).`);

    if (pj.enSigilo && pj.equipoArmadura?.tipo === "pesada") {
        avisos.push("En sigilo con armadura pesada: no debería ser posible.");
    }

    if (pj.cor < 0) avisos.push(`Cor negativo (${pj.cor}).`);
    if (pj.puntosEgo < 0) avisos.push(`Puntos de ego negativos (${pj.puntosEgo}).`);
    if (pj.puntosEgo > 0 && !pj.protagonista) avisos.push(`Tiene ${pj.puntosEgo} puntos de ego sin ser protagonista (se conservan ocultos).`);
    const sobrantes = pj.inventario.length - capacidadInventario(pj);
    if (sobrantes > 0) avisos.push(`El inventario tiene ${sobrantes} objeto(s) de más (capacidad ${capacidadInventario(pj)}).`);
    // Puede pasar si se baja de nivel después de gastar desbloqueos
    if (desbloqueosDisponibles(pj) < 0) avisos.push(`Desbloqueos de arte en negativo (${desbloqueosDisponibles(pj)}).`);

    // Artes: memoria y requisitos (un arte que deja de cumplirlos queda inactiva, no se desequipa)
    if (ranurasUsadas(pj) > pj.espaciosArte) {
        avisos.push(`Artes equipadas ocupan ${ranurasUsadas(pj)} de memoria y solo hay ${pj.espaciosArte}.`);
    }
    artesEquipadas(pj).forEach(arte => {
        const motivo = motivoRequisitos(pj, arte);
        if (motivo) avisos.push(`Arte inactiva "${arte.nombre}": ${motivo}.`);
    });

    return avisos;
}

/* NPC: no tiene características, habilidades ni límites de nivel; solo PV y PA dentro de sus máximos */
/* Jefe de prueba: el NPC de prueba como fase 1 y una fase 2 con otros PV, Defensa, opciones y sin la cola */
export function crearJefePrueba() {
    const pj = crearNpcPrueba();
    pj.nombre = "jefe de prueba";
    convertirEnJefe(pj);
    const segunda = copiarFase(pj);
    aplicarFase(pj, segunda);
    Object.assign(pj.npc, { vidaMax: 50, defensa: 20 });
    pj.npc.partes = pj.npc.partes.filter(parte => parte.id !== "cola");
    Object.assign(pj.npc.fases[segunda], { rellenarPA: true, curarNegativos: false, restablecerAcciones: true });
    pj.calcularCaracteristicas();
    pj.vida = 30;
    return pj;
}

function validarNpc(pj) {
    const avisos = [];
    if (pj.esJefe && !esJefe(pj)) avisos.push("Jefe sin fases (debería tener al menos una).");
    if (esJefe(pj) && (pj.npc.faseActual < 0 || pj.npc.faseActual >= numeroFases(pj))) {
        avisos.push(`Fase actual ${pj.npc.faseActual + 1} fuera de rango (1–${numeroFases(pj)}).`);
    }
    if (esJefe(pj) && pj.npc.fases[faseActual(pj)]?.valores?.vidaMax !== pj.npc.vidaMax) {
        avisos.push("Los PV máximos del jefe no coinciden con los de su fase actual guardada.");
    }
    if (pj.vida > pj.vidaMax) avisos.push(`PV actuales (${pj.vida}) por encima del máximo (${pj.vidaMax}).`);
    if (pj.esPesadilla) {
        if (pj.esJefe) avisos.push("Pesadilla marcada como jefe (las pesadillas no pueden ser jefes).");
        if (pj.puntosArteMax > 0 || pj.puntosArte > 0) avisos.push("Pesadilla con PA (no deberían tener).");
        const r = pj.npc.recompensa;
        if (pj.npc.expRecompensa > 0 || r.cor > 0 || r.objetos.length || r.objetosClave.length) avisos.push("Pesadilla con recompensa (no dan nada).");
        if (pj.neutral) avisos.push("Pesadilla neutral (no pueden serlo).");
    }
    if (pj.puntosArte > pj.puntosArteMax) avisos.push(`PA actuales (${pj.puntosArte}) por encima del máximo (${pj.puntosArteMax}).`);
    if (pj.esUnderworld || pj.protagonista) avisos.push("Un NPC no puede ser Underworld ni protagonista.");
    const huecosLibres = pj.inventario.filter(hueco => !hueco).length;
    if (huecosLibres !== 1) avisos.push(`El inventario del NPC tiene ${huecosLibres} huecos libres (debería tener 1).`);
    return avisos;
}

/* Pesadilla de prueba: un NPC de prueba convertido (sin PA ni recompensa) */
export function crearPesadillaPrueba() {
    const pj = crearNpcPrueba();
    pj.nombre = "pesadilla de prueba";
    pj.esPesadilla = true;
    convertirEnJefe(pj); // no debe hacer nada
    limpiarPesadilla(pj);
    pj.calcularCaracteristicas();
    pj.vida = pj.vidaMax;
    return pj;
}

/* Reglas de la pesadilla sobre una copia: daño elemental directo, luz y oscuridad sin efecto, efectos del golpe a
   mano, sin curación y estados puestos a mano que sí actúan al empezar turno */
/** Rotura de armadura, escudo inhabilitado y el ×2 de Soñar despierto frente a una pesadilla */
/**
 * Hemorragia con potencia (05-combate-y-estados.md §4.1) y estados al acertar que se suman. Devuelve los fallos.
 */
export function comprobarHemorragia() {
    const fallos = [];
    const nuevo = () => {
        const pj = new PJ();
        pj.fortaleza = 6; pj.voluntad = 8; // Aguante 10
        pj.nivel = 15;
        pj.calcularCaracteristicas();
        pj.vida = pj.vidaMax;
        return pj;
    };
    const golpe = (pj, estado) => aplicarEfectoEnObjetivo(pj, { nombre: "Prueba", pv: 0, estados: [estado] });
    // 2 × 5 con potencia 0 y Aguante 10 → explota el 30 %
    let pj = nuevo();
    const vidaMax = pj.vidaMax;
    for (let i = 0; i < 4; i++) golpe(pj, { clave: "hemorragia", valor: 2, turnos: 3 });
    if (pj.estados.hemorragia.valor !== 8) fallos.push(`Hemorragia: 4 golpes de 2 dan ${pj.estados.hemorragia.valor} (esperado 8).`);
    if (pj.vida !== vidaMax) fallos.push("Hemorragia: quita PV antes de llegar al Aguante.");
    golpe(pj, { clave: "hemorragia", valor: 2, turnos: 3 });
    if (pj.vida !== vidaMax - Math.floor(vidaMax * 0.3)) fallos.push(`Hemorragia: la explosión deja ${pj.vida} PV (esperado ${vidaMax - Math.floor(vidaMax * 0.3)}).`);
    if (pj.estados.hemorragia.valor !== 0) fallos.push("Hemorragia: no vuelve a 0 tras explotar.");
    // La potencia más alta se queda; el sobrante sigue
    pj = nuevo();
    golpe(pj, { clave: "hemorragia", valor: 8, turnos: 3, potencia: 2 });
    golpe(pj, { clave: "hemorragia", valor: 4, turnos: 3, potencia: 1 });
    if (pj.vida !== vidaMax - Math.floor(vidaMax * 0.5)) fallos.push(`Hemorragia con potencia 2: deja ${pj.vida} PV (esperado ${vidaMax - Math.floor(vidaMax * 0.5)}).`);
    if (pj.estados.hemorragia.valor !== 2 || pj.estados.hemorragia.potencia !== 2) fallos.push("Hemorragia: el sobrante no se queda con su potencia.");
    // Tope del 80 % y vulnerabilidad
    pj = nuevo();
    pj.modificadores.push(new Modificador("Frágil", "deb_hemorragia", -0.5, TURNOS_PERMANENTE));
    golpe(pj, { clave: "hemorragia", valor: 10, turnos: 3, potencia: 10 });
    if (pj.vida !== vidaMax - Math.floor(vidaMax * 0.8 * 0.5)) fallos.push(`Hemorragia: tope del 80 % con vulnerabilidad ×0,5 deja ${pj.vida} PV.`);
    // Caduca a los 3 turnos sin recargar y no quita PV al empezar el turno
    pj = nuevo();
    golpe(pj, { clave: "hemorragia", valor: 3, turnos: 3 });
    for (let i = 0; i < 4; i++) iniciarTurno(pj);
    if (pj.estados.hemorragia.valor !== 0) fallos.push("Hemorragia: no caduca a los 3 turnos.");
    if (pj.vida !== vidaMax) fallos.push("Hemorragia: quita PV al empezar el turno.");
    // Estados al acertar que se suman (y los que sustituyen)
    pj = nuevo();
    golpe(pj, { clave: "quemadura", valor: 5, turnos: 3 });
    golpe(pj, { clave: "quemadura", valor: 2, turnos: 2 });
    if (pj.estados.quemadura.valor !== 7 || pj.estados.quemadura.turnos !== 3) fallos.push(`Quemadura 5 + 2: ${pj.estados.quemadura.valor} (${pj.estados.quemadura.turnos} turnos), esperado 7 (3 turnos).`);
    golpe(pj, { clave: "veneno", valor: 3, turnos: 3 });
    golpe(pj, { clave: "veneno", valor: 2, turnos: 3 });
    if (pj.estados.veneno.valor !== 2) fallos.push("El veneno debería sustituir, no sumarse.");
    return fallos;
}

export function comprobarEfectosNuevos() {
    const fallos = [];
    const nuevo = () => {
        const pj = new PJ();
        pj.equipoArmadura.armadura = 3;
        pj.calcularCaracteristicas();
        pj.vida = 100;
        return pj;
    };
    // Rotura 5 con armadura 3: armadura 0 y 2 de daño directo; después un golpe de 4 entra entero
    let pj = nuevo();
    const { efecto } = aplicarEfectosPrevios(pj, { nombre: "Prueba", pv: 0, estados: [{ clave: "rotura", valor: 5, turnos: 3, probabilidad: 100 }] });
    if (pj.armadura !== 0 || pj.vida !== 98) fallos.push(`Rotura 5 sobre armadura 3: armadura ${pj.armadura} (esperado 0), PV ${pj.vida} (esperado 98).`);
    if (efecto !== null) fallos.push("La rotura no se quita del efecto que queda.");
    aplicarDanno(pj, 4, "fisico");
    if (pj.vida !== 94) fallos.push(`Golpe de 4 con la armadura rota: PV ${pj.vida} (esperado 94).`);
    // Un estado de 3 turnos sigue activo el tercero y termina al iniciar el siguiente (turno.js)
    for (let i = 0; i < 4; i++) iniciarTurno(pj);
    pj.calcularCaracteristicas();
    if (pj.armadura !== 3) fallos.push(`Tras acabar la rotura la armadura es ${pj.armadura} (esperado 3).`);
    // Escudo inhabilitado (potencia N): resta N a la Defensa del escudo y lo que la supera es daño extra; sin escudo
    // levantado, N de daño extra; si el escudo para el golpe (solo llega a la Defensa sin él), solo el estado
    const conEscudo = (defensa = 4) => {
        const x = nuevo();
        x.manoIzquierda = new Equipamiento("Escudo", "", "escudo", 0, 0, 0);
        x.manoIzquierda.defensa = defensa;
        x.manoIzquierda.enUso = true;
        x.calcularCaracteristicas();
        return x;
    };
    const golpeEscudo = (valor) => ({ nombre: "Prueba", pv: 0, estados: [{ clave: "escudoInhabilitado", valor, turnos: 3, probabilidad: 100 }] });
    pj = conEscudo(4);
    const defensaConEscudo = pj.defensa;
    if (!puedeBloquear(pj, defensaSinEscudo(pj)) || puedeBloquear(pj, defensaConEscudo) || puedeBloquear(pj, null)
        || puedeBloquear(pj, defensaSinEscudo(pj) - 1)) fallos.push("puedeBloquear no distingue las tres tiradas.");
    let previo = aplicarEfectosPrevios(pj, golpeEscudo(2), { soloEscudo: true });
    if (previo.dannoExtra !== 0 || pj.getDefensaEscudos() !== 2 || !pj.manoIzquierda.enUso) fallos.push(`Escudo que para el golpe: extra ${previo.dannoExtra}, Defensa del escudo ${pj.getDefensaEscudos()} (esperado 0 y 2, levantado).`);
    if (!motivoEscudoInhabilitado(pj, pj.manoIzquierda, "guardar") || motivoEscudoInhabilitado(pj, pj.manoIzquierda, "levantar")) fallos.push("Inhabilitado: debe poder levantarse (aún da Defensa) y no guardarse.");
    previo = aplicarEfectosPrevios(pj, golpeEscudo(5), {});
    if (previo.dannoExtra !== 3 || pj.manoIzquierda.enUso || !motivoEscudoInhabilitado(pj, pj.manoIzquierda, "levantar")) fallos.push(`Potencia 5 contra escudo +2: extra ${previo.dannoExtra} (esperado 3), el escudo debe caer y no levantarse.`);
    pj = nuevo();
    previo = aplicarEfectosPrevios(pj, golpeEscudo(6), {});
    if (previo.dannoExtra !== 6 || (Number(pj.estados.escudoInhabilitado?.valor) || 0) > 0) fallos.push(`Sin escudo levantado: extra ${previo.dannoExtra} (esperado 6) y sin estado.`);
    // Soñar despierto: daño de pesadilla ×2 después de la armadura (5 − 3 = 2 → 4)
    pj = nuevo();
    aplicarDanno(pj, 5, "fisico", { multiplicador: 2 });
    if (pj.vida !== 96) fallos.push(`Pesadilla ×2 con armadura 3 e impacto 5: PV ${pj.vida} (esperado 96).`);
    return fallos.map(f => `Efectos nuevos: ${f}`);
}

/* Bloquear con el escudo (escudo.js): bloqueos, dos escudos, artes que bloquean artes, pasivas y daño devuelto */
export function comprobarEscudo() {
    const fallos = [];
    const exigir = (ok, texto) => { if (!ok) fallos.push(texto); };
    const escudo = (tipo, defensa, extra = {}) => Object.assign(new Equipamiento("Escudo", "", tipo, 0, 0, 0), { defensa }, extra);
    const nuevo = (izquierda, derecha = null) => {
        const pj = new PJ();
        pj.zona = "noSegura";
        pj.puntosArte = 3;
        pj.manoIzquierda = izquierda;
        if (derecha) pj.manoDerecha = derecha;
        pj.calcularCaracteristicas();
        return pj;
    };
    const rompe = (valor) => ({ nombre: "Hacha", pv: 0, estados: [{ clave: "escudoInhabilitado", valor, turnos: 3, probabilidad: 100 }] });

    // Normal: un bloqueo y se baja
    let pj = nuevo(escudo("escudo", 4));
    levantarEscudo(pj, pj.manoIzquierda);
    const base = defensaSinEscudo(pj);
    bloquearConEscudo(pj, null, base + 1);
    exigir(!pj.manoIzquierda.enUso && pj.defensa === base, "Escudo normal: tiene que bajarse con un bloqueo.");
    // Romper escudo al bloquear: se aplica el estado
    levantarEscudo(pj, pj.manoIzquierda);
    bloquearConEscudo(pj, rompe(2), base + 1);
    exigir(Number(pj.estados.escudoInhabilitado?.valor) === 2, "Al bloquear no se aplica Escudo inhabilitado.");

    // Grande: dos por defecto (también en fichas antiguas) y los que diga su campo
    const antiguo = JSON.parse(JSON.stringify(escudo("gran_escudo", 6)));
    delete antiguo.bloqueos; delete antiguo.bloqueosRestantes;
    const ficha = new PJ();
    ficha.cargarJSON({ ...JSON.parse(ficha.toJSONString()), manoIzquierda: antiguo });
    levantarEscudo(ficha, ficha.manoIzquierda);
    bloquearConEscudo(ficha, null, defensaSinEscudo(ficha));
    exigir(ficha.manoIzquierda.enUso && ficha.manoIzquierda.bloqueosRestantes === 1, "Escudo grande: tras un bloqueo le queda uno.");
    bloquearConEscudo(ficha, null, defensaSinEscudo(ficha));
    exigir(!ficha.manoIzquierda.enUso, "Escudo grande: tras dos bloqueos se baja.");

    // Dos escudos: gasta el de menor Defensa que baste; si ninguno basta solo, los dos
    pj = nuevo(escudo("escudo", 2), escudo("escudo", 5));
    const levantar = () => [pj.manoIzquierda, pj.manoDerecha].forEach(e => levantarEscudo(pj, e));
    levantar();
    bloquearConEscudo(pj, null, defensaSinEscudo(pj) + 1);
    exigir(!pj.manoIzquierda.enUso && pj.manoDerecha.enUso, "Dos escudos: tiene que bajarse solo el de Defensa 2.");
    levantar();
    bloquearConEscudo(pj, null, defensaSinEscudo(pj) + 3);
    exigir(pj.manoIzquierda.enUso && !pj.manoDerecha.enUso, "Dos escudos: tiene que bajarse solo el de Defensa 5.");
    levantar();
    bloquearConEscudo(pj, null, defensaSinEscudo(pj) + 6);
    exigir(!pj.manoIzquierda.enUso && !pj.manoDerecha.enUso, "Dos escudos: si ninguno basta solo, se bajan los dos.");

    // Artes: la copia antigua del catálogo recibe su campo; si se ha quitado, sigue quitado
    const uso = { tipo: "arma", armas: ["escudo", "gran_escudo"] };
    const datos = { id: "bloqueo", nombre: "Bloqueo", tipo: "activa", idCatalogo: "bloqueo-de-arte", equipada: true, requisitos: [], uso, costePA: 1, haceDanno: false };
    const bloqueo = cargarArte(datos);
    exigir(bloqueo.bloqueaArte === true, "Copia antigua de Bloqueo de arte sin bloqueaArte.");
    exigir(cargarArte(JSON.parse(JSON.stringify(cargarArte({ ...datos, bloqueaArte: false })))).bloqueaArte === false, "bloqueaArte quitado vuelve al recargar.");
    const golpe = { total: 5, arte: true, cuerpoACuerpo: true };
    exigir(golpeDeArteBloqueable(golpe) && !golpeDeArteBloqueable({ ...golpe, imbloqueable: true }) && !golpeDeArteBloqueable({ total: 5 }), "golpeDeArteBloqueable.");
    pj = nuevo(escudo("escudo", 4));
    pj.artes = [bloqueo];
    levantarEscudo(pj, pj.manoIzquierda);
    let usada = bloquearArte(pj, bloqueo);
    exigir(usada.ok && pj.puntosArte === 2 && !pj.manoIzquierda.enUso && pj.izquierda, "Bloquear arte con el escudo levantado: 1 PA y un bloqueo, sin acción.");
    exigir(artesParaBloquear(pj).length === 1, "Con el escudo bajado y la acción del brazo se puede bloquear un arte.");
    usada = bloquearArte(pj, bloqueo);
    exigir(usada.ok && pj.puntosArte === 1 && !pj.izquierda, "Bloquear arte con el escudo bajado: gasta la acción del brazo.");
    exigir(!artesParaBloquear(pj).length, "Sin acción ni escudo levantado no se puede bloquear un arte.");
    levantarEscudo(pj, pj.manoIzquierda);
    pj.puntosArte = 0;
    exigir(!artesParaBloquear(pj).length, "Sin PA no se puede bloquear un arte.");

    // Pasivas al bloquear y daño devuelto
    const pegajoso = cargarArte({ id: "p", nombre: "Pegajoso", tipo: "pasiva", idCatalogo: "escudo-pegajoso", equipada: true, requisitos: [] });
    pj.artes.push(pegajoso);
    exigir(pasivasAlBloquear(pj, () => 0.32).length === 1 && !pasivasAlBloquear(pj, () => 0.34).length, "Escudo pegajoso: 33 %.");
    const quien = { instancia: "x", nombre: "Atacante" };
    const golpes = [{ total: 5, elemental: [{ tipo: "fuego", cantidad: 2 }] }, { total: 3, elemental: [{ tipo: "fuego", cantidad: 1 }] }];
    exigir(golpeDevuelto(pj, golpes, quien) === null, "Sin Rebota rebota no se devuelve daño.");
    pj.devuelveDanno = "Rebota rebota";
    const devuelto = golpeDevuelto(pj, golpes, quien);
    exigir(devuelto?.total === 8 && devuelto.elemental[0].cantidad === 3 && devuelto.objetivo === "x" && devuelto.imbloqueable, "Daño devuelto: 8 físico y 3 fuego para el atacante.");
    iniciarTurno(pj);
    exigir(pj.devuelveDanno === "", "Rebota rebota tiene que terminar al empezar el turno.");
    return fallos.map(f => `Escudo: ${f}`);
}

export function comprobarPesadilla() {
    const fallos = [];
    const nueva = () => {
        const pj = new PJ();
        pj.cargarJSON(JSON.parse(crearPesadillaPrueba().toJSONString()));
        pj.zona = "noSegura";
        pj.vida = 40;
        return pj;
    };
    let pj = nueva();
    if (esJefe(pj) || pj.puntosArteMax !== 0) fallos.push("Es jefe o tiene PA.");
    // Sin resistencias ni debilidades, para que las cuentas sean exactas
    pj.equipoArmadura.resistencias = {};
    pj.equipoArmadura.debilidades = {};
    aplicarDanno(pj, 5, "fuego");
    if (pj.vida !== 35 || (Number(pj.estados.quemadura?.valor) || 0) > 0) fallos.push(`Fuego 5: PV ${pj.vida} (esperado 35) y sin quemadura.`);
    const vida = pj.vida;
    aplicarDanno(pj, 5, "luz");
    aplicarDanno(pj, 5, "oscuridad");
    if (pj.vida !== vida || (Number(pj.estados.oscuridad?.valor) || 0) > 0) fallos.push("La luz o la oscuridad le afectan.");
    aplicarEfectoEnObjetivo(pj, { pv: 10, estados: [{ clave: "veneno", valor: 3, turnos: 3, probabilidad: 100 }] });
    if (pj.vida !== vida || (Number(pj.estados.veneno?.valor) || 0) > 0) fallos.push("El efecto del golpe se aplica solo.");
    activarEstado(pj, "regeneracion", 5, 3);
    activarEstado(pj, "veneno", 2, 3);
    iniciarTurno(pj);
    if (pj.vida !== vida - 2) fallos.push(`Inicio de turno con veneno 2 y regeneración 5: PV ${pj.vida} (esperado ${vida - 2}).`);
    pj = nueva();
    descansoLargo(pj);
    if (pj.vida !== 40) fallos.push("El descanso largo la cura.");
    return fallos.map(f => `Pesadilla: ${f}`);
}

/* Reglas de Sacro (13-sacro.md) sobre un personaje de prueba: coste de generar, daño por elemento y radio,
   acciones, límites de dedos y Anticuración */
export function comprobarSacro() {
    const fallos = [];
    const pj = new PJ();
    pj.cargarJSON(JSON.parse(crearPersonajePrueba().toJSONString()));
    pj.zona = "noSegura";
    pj.esUnderworld = true;
    pj.underworldHabilitado = true;
    pj.calcularCaracteristicas();
    pj.aguante = 8;
    pj.dMagico = 5;
    pj.vida = 20;
    const dedos = [
        { id: "manoIzquierda-0", elemento: "termika", origen: "generar" },
        { id: "manoIzquierda-1", elemento: "termika", origen: "generar" },
        { id: "manoIzquierda-2", elemento: "hela", origen: "generar" },
        { id: "manoIzquierda-3", elemento: "kristala", origen: "ambiente" }
    ];
    if (costeGenerar(pj, dedos) !== 11) fallos.push(`Coste de 2 Termika + 1 Hela con Aguante 8: ${costeGenerar(pj, dedos)} (esperado 11).`);
    pj.vida = 10;
    if (!motivoNoGenerar(pj, dedos)) fallos.push("Con 10 PV deja generar 11 PV.");
    pj.vida = 11;
    if (motivoNoGenerar(pj, dedos)) fallos.push("Con 11 PV no deja generar 11 PV (se puede quedar a 0).");
    const danno = Object.fromEntries(dannoElementos(pj, dedos).map(e => [e.clave, e.cantidad]));
    if (danno.termika !== 7 || danno.hela !== 5 || danno.kristala !== 5) fallos.push(`Daño por elemento: ${JSON.stringify(danno)} (esperado termika 7, hela 5, kristala 5).`);
    const enRadio = Object.fromEntries(dannoElementos(pj, dedos, { radio: 2 }).map(e => [e.clave, e.cantidad]));
    if (enRadio.termika !== 4 || factorRadio(3) !== 0.25) fallos.push(`Radio 2×2: termika ${enRadio.termika} (esperado 4: 3,75 sube); factor 3×3 ${factorRadio(3)}.`);
    // Redondeo de la magia: sube desde ,51
    if ([1.5, 1.51, 2.5, 2.51].map(redondearMagia).join() !== "1,2,2,3") fallos.push(`Redondeo de la magia: ${[1.5, 1.51, 2.5, 2.51].map(redondearMagia).join()} (esperado 1,2,2,3).`);
    // Daño físico normal en los golpes del máster: va aparte de la magia física al juntar por tipo
    const conFisico = golpesDeFilas([{ elemento: "fisico", cantidad: 2.3 }, { elemento: "fisico", cantidad: 2.3 }, { elemento: "akva", cantidad: 3 }], { juntarPorTipo: true });
    if (conFisico.length !== 2 || conFisico[0].danno[0].elemento !== "fisico" || conFisico[0].danno[0].cantidad !== 5) fallos.push(`Físico normal al juntar: ${JSON.stringify(conFisico)} (esperado 5 de físico y el Akva aparte).`);
    const golpes = golpesDeElementos(dannoElementos(pj, dedos));
    const fichas = golpes[0]?.elemental ?? [];
    const kristala = fichas.find(f => f.sacro === "kristala");
    if (golpes.length !== 1 || !golpes[0].magia || fichas.length !== 3 || kristala?.tipo !== "fisico" || !kristala.ignoraArmadura || !fichas.every(f => f.color && f.etiqueta)) {
        fallos.push("Golpe: una ficha por elemento con color y etiqueta, Kristala física que ignora la armadura, y con magia.");
    }
    const partes = partesHechizo([...dedos, { id: "pies-0", elemento: "akva", origen: "generar" }]);
    if (partes.sort().join() !== "cabeza,izquierda,pies") fallos.push(`Acciones: ${partes.join(", ")} (esperado cabeza, izquierda, pies).`);
    if (!motivoNoDedos(pj, [{ id: "pies-0", elemento: "akva", origen: "generar" }]) && !["ropa", "real"].includes(pj.equipoArmadura?.tipo || "ropa")) {
        fallos.push("Deja usar los pies sin ropa ni armadura real.");
    }
    if (!motivoNoDedos(pj, [{ id: "manoIzquierda-0", elemento: "morna", origen: "generar" }])) fallos.push("Deja generar Morna.");
    // Zona segura: generar no puede dejar por debajo de 1 PV
    pj.zona = "segura";
    pj.vida = 11;
    if (!motivoNoGenerar(pj, dedos)) fallos.push("En zona segura deja generar hasta 0 PV (mínimo 1).");
    pj.vida = 12;
    if (motivoNoGenerar(pj, dedos)) fallos.push("En zona segura no deja generar hasta quedarse en 1 PV.");
    pj.zona = "noSegura";
    // Golpes del máster: uno por fila, juntar por tipo (la Kristala aparte), único y radio
    const filas = [{ elemento: "kriogenia", cantidad: 4, estados: true }, { elemento: "kriogenia", cantidad: 4 }, { elemento: "akva", cantidad: 3 }, { elemento: "kristala", cantidad: 5 }];
    if (golpesDeFilas(filas).length !== 4) fallos.push("Golpes del máster: debería haber uno por fila.");
    const juntos = golpesDeFilas(filas, { juntarPorTipo: true });
    if (juntos.length !== 3 || juntos[0].danno[0].cantidad !== 8 || !juntos[0].estados) fallos.push(`Juntar por tipo: ${JSON.stringify(juntos)} (esperado 3 golpes, hielo 8 con estados, Akva y Kristala aparte).`);
    const unico = golpesDeFilas(filas, { unico: true, radio: 2 });
    if (unico.length !== 1 || unico[0].danno.length !== 3 || unico[0].danno[0].cantidad !== 4) fallos.push(`Un único golpe con radio 2: ${JSON.stringify(unico)} (esperado un golpe con 3 fichas, las dos Kriogenia juntas: 8 × ½ = 4).`);
    const termika = golpesDeFilas([{ elemento: "termika", cantidad: 1.6 }, { elemento: "termika", cantidad: 1.6 }], { unico: true });
    if (termika[0]?.danno.length !== 1 || termika[0].danno[0].cantidad !== 3) fallos.push(`Un único golpe con 1,6 + 1,6 de Termika: ${JSON.stringify(termika)} (esperado una ficha de 3).`);
    // Propuesta de objetos: un cristal por Kristala (capacidad = daño de un dedo, 5) llenado por orden; Metala sola = lingote
    const propuesta = propuestaObjetos(pj, [...dedos, { id: "manoDerecha-0", elemento: "kristala", origen: "generar" }]);
    if (propuesta.length !== 2 || propuesta[0].capacidad !== 5 || propuesta[0].elemento?.clave !== "termika" || propuesta[0].elemento.puntos !== 5 || propuesta[1].elemento?.clave !== "hela") {
        fallos.push(`Propuesta con 2 Kristala + 2 Termika + 1 Hela: ${JSON.stringify(propuesta.map(o => o.elemento))} (esperado Termika 5 y Hela 5).`);
    }
    const lingote = propuestaObjetos(pj, [{ id: "manoIzquierda-0", elemento: "metala" }, { id: "manoIzquierda-1", elemento: "metala" }]);
    if (lingote.length !== 1 || lingote[0].subtipo !== "herreria" || lingote[0].potencia !== 2) fallos.push("Propuesta con 2 Metala: un material de herrería de potencia 2.");
    // Llenar: el cristal vacío donde quepa; si no cabe en ninguno, el que menos pierde
    const cristal = (capacidad, elemento = null) => ({ objeto: { tipo: "arrojadiza", subtipo: "cristalElemental", capacidad, elemento, nombre: `C${capacidad}` } });
    const elegido = cristalParaLlenar(pj, [cristal(4), cristal(20), cristal(8)], "termika", 2); // floor(2 × 3,75) = 7
    if (elegido?.candidato.objeto.capacidad !== 8 || elegido.perdido) fallos.push(`Llenar 7 de Termika: elige ${elegido?.candidato.objeto.nombre} (esperado C8, sin perder).`);
    const menosPierde = cristalParaLlenar(pj, [cristal(2), cristal(4)], "termika", 2);
    if (menosPierde?.candidato.objeto.capacidad !== 4 || menosPierde.perdido !== 3) fallos.push("Llenar 7 sin hueco suficiente: debería ir al que menos pierde (C4, pierde 3).");
    // Arma a dos manos: la derecha vale para la magia pero no para guardar energía; la izquierda no
    const conEspadon = new PJ();
    conEspadon.cargarJSON(JSON.parse(pj.toJSONString()));
    conEspadon.manoIzquierda = new Equipamiento("Espadón", "", "espadon");
    conEspadon.manoDerecha = new Equipamiento();
    if (motivoDedoNoUsable(conEspadon, "manoDerecha-0") || !motivoDedoNoUsable(conEspadon, "manoIzquierda-0") || !motivoNoGuardarEnMano(conEspadon, "manoDerecha")) {
        fallos.push("Arma a dos manos: la mano derecha debe aceptar dedos (sin guardar energía) y la izquierda no.");
    }
    // Lo quitado conserva la potencia de su dueño y se quita todo o nada
    const dueno = new PJ();
    dueno.cargarJSON(JSON.parse(pj.toJSONString()));
    dueno.dMagico = 7;
    dueno.energiaManos = { manoIzquierda: { dedos: [{ elemento: "termika", puntos: null }, { elemento: "metala", puntos: null }], plays: 0 }, manoDerecha: null };
    const vista = Object.fromEntries(energiaDe(dueno).map(e => [e.elemento, e.puntos[0]]));
    if (vista.termika !== 5.25 || vista.metala !== 20) fallos.push(`Potencia al escanear: ${JSON.stringify(vista)} (esperado Termika 5,25 con daño mágico 7, Metala 20).`);
    if (quitarElementos(dueno, ["termika", "termika"]) || energiaDe(dueno).length !== 2) fallos.push("Quitar dos Termika teniendo una: no debería quitar nada.");
    const quitados = quitarElementos(dueno, ["termika"]);
    if (quitados?.[0]?.puntos !== 5.25 || energiaDe(dueno).some(e => e.elemento === "termika")) fallos.push("Quitar una Termika: debería devolver sus 5,25 puntos y quitarla.");
    // Metala: siempre 20 por dedo, tenga la potencia que tenga
    if (dannoDedo(pj, { elemento: "metala" }) !== 20 || dannoDedo(pj, { elemento: "metala", puntos: 3 }) !== 20) fallos.push("Metala debería hacer siempre 20 por dedo.");
    // Decimales: se suman sin redondear y solo se redondea el resultado (1,5 + 1,5 = 3)
    const conDecimales = golpesDeFilas([{ elemento: "kriogenia", cantidad: 1, bruto: 1.5 }, { elemento: "kriogenia", cantidad: 1, bruto: 1.5 }], { juntarPorTipo: true });
    if (conDecimales[0]?.danno[0].cantidad !== 3) fallos.push(`Juntar 1,5 + 1,5 de hielo: ${conDecimales[0]?.danno[0].cantidad} (esperado 3).`);
    // Robar de un cristal del cinturón: se ve al escanear, se quita (queda vacío) y se puede devolver
    const conCinturon = new PJ();
    conCinturon.cargarJSON(JSON.parse(pj.toJSONString()));
    const cinturon = new Equipamiento("Cinturón", "", "accesorio");
    cinturon.cinturon = { huecos: 2, objetos: [{ tipo: "arrojadiza", subtipo: "cristalElemental", nombre: "Cristal", cantidad: 1, capacidad: 10, elemento: { clave: "hela", puntos: 8 } }, null] };
    conCinturon.accesorios = [cinturon];
    const enCinturon = energiaDe(conCinturon).find(e => e.elemento === "hela");
    if (enCinturon?.puntos[0] !== 8 || enCinturon.origenes[0] !== "cinturon") fallos.push("Escanear: debería verse la Hela del cristal del cinturón (8, origen cinturón).");
    const deCristal = quitarElementos(conCinturon, ["hela"]);
    if (deCristal?.[0]?.ranura !== "accesorio-0" || cinturon.cinturon.objetos[0].elemento) fallos.push("Quitar de un cristal del cinturón: debería quedar vacío.");
    devolverElementos(conCinturon, deCristal);
    // Magia pendiente (golpes que se lanzan uno a uno): se guarda con la ficha; sin golpes por lanzar no queda nada
    const pendiente = cargarMagiaPendiente({ id: "x", golpes: [{ danno: [{ elemento: "fisico", cantidad: 4 }], lanzado: true }, { danno: [{ elemento: "hela", cantidad: 3 }] }] });
    if (pendiente?.golpes.length !== 2 || pendiente.golpes[0].danno[0].elemento !== "fisico") fallos.push("Magia pendiente: debería conservar los dos golpes (con el físico).");
    if (cargarMagiaPendiente({ golpes: [{ danno: [], lanzado: true }] }) !== null) fallos.push("Magia pendiente sin golpes por lanzar: debería quedar en null.");
    if (cinturon.cinturon.objetos[0].elemento?.puntos !== 8) fallos.push("Devolver a un cristal del cinturón: debería volver a tener 8 de Hela.");
    // Anticuración: ni regeneración, ni pociones, ni luz (sin otros estados que quiten PV al empezar turno)
    ESTADOS_LISTA.forEach(clave => { pj.estados[clave] = { valor: 0, turnos: 0 }; });
    pj.vida = 5;
    activarEstado(pj, "anticuracion", 1, 3);
    activarEstado(pj, "regeneracion", 5, 3);
    iniciarTurno(pj);
    aplicarDanno(pj, 5, "luz");
    aplicarEfectoEnObjetivo(pj, { pv: 10 });
    if (pj.vida !== 5) fallos.push(`Con Anticuración recupera PV: ${pj.vida} (esperado 5).`);
    pj.zona = "casa";
    descansoLargo(pj);
    if (pj.vida !== pj.vidaMax) fallos.push("El descanso largo no cura la Anticuración ni llena los PV.");
    return fallos.map(f => `Sacro: ${f}`);
}

/* Resistencias en % (resp_<tipo>) en aplicarDanno: después de la fija o de la armadura, sumadas hasta 100 % */
export function comprobarResistenciaPct() {
    const fallos = [];
    const nuevo = () => {
        const pj = new PJ();
        pj.calcularCaracteristicas();
        pj.vida = 100;
        return pj;
    };
    let pj = nuevo();
    pj.modificadores.push(new Modificador("fija", "res_fuego", 3, TURNOS_PERMANENTE), new Modificador("pct", "resp_fuego", 50, TURNOS_PERMANENTE));
    aplicarDanno(pj, 10, "fuego");
    if (pj.estados.quemadura?.valor !== 3) fallos.push(`10 de fuego con resistencia 3 y 50 %: quemadura ${pj.estados.quemadura?.valor} (esperado 3).`);
    pj = nuevo();
    pj.modificadores.push(new Modificador("a", "resp_fisico", 30, TURNOS_PERMANENTE), new Modificador("b", "resp_fisico", 40, TURNOS_PERMANENTE));
    aplicarDanno(pj, 10, "fisico");
    if (pj.vida !== 97) fallos.push(`10 físicos con 30 % + 40 %: PV ${pj.vida} (esperado 97).`);
    pj = nuevo();
    pj.modificadores.push(new Modificador("c", "resp_fisico", 150, TURNOS_PERMANENTE));
    aplicarDanno(pj, 10, "fisico");
    if (pj.vida !== 100) fallos.push("Más de 100 % no se limita a 100 %.");
    return fallos.map(f => `Resistencia %: ${f}`);
}

/* Modificadores de ventaja (ventaja_<objetivo>) y crítico fácil (critFacil_<objetivo>): PJ.getModoTirada */
export function comprobarVentajaModificadores() {
    const fallos = [];
    const pj = new PJ();
    pj.modificadores.push(new Modificador("v", "ventaja_combate", 2, TURNOS_PERMANENTE),
        new Modificador("d", "ventaja_ataque", -1, TURNOS_PERMANENTE),
        new Modificador("c", "critFacil_arma_estoque", 1, TURNOS_PERMANENTE));
    pj.calcularCaracteristicas();
    const estoque = pj.getModoTirada({ habilidad: "combate", arma: "estoque", ataque: true });
    if (estoque.niveles !== 1 || !estoque.criticoFacil) fallos.push(`Ataque con estoque: ${JSON.stringify(estoque)} (esperado 1 nivel y crítico fácil).`);
    const espada = pj.getModoTirada({ habilidad: "combate", arma: "espada", ataque: true });
    if (espada.criticoFacil) fallos.push("El crítico fácil del estoque cuenta con la espada.");
    const reflejos = pj.getModoTirada({ caracteristica: "reflejos" });
    if (reflejos.modos.length) fallos.push("Una tirada de Reflejos recibe la ventaja de Combate.");
    return fallos.map(f => `Ventaja: ${f}`);
}

/* Artes con dado (arteConCara, tirarDadoArte): volver a tirar, PA ganados y lo que suma cada cara */
export function comprobarDadoArte() {
    const fallos = [];
    const arte = cargarArte({
        nombre: "Prueba dado", tipo: "activa", uso: { tipo: "parte", parte: "derecha" }, danno: 1, costePA: 0,
        dado: { efectos: [
            { nombre: "Uno", danno: 4, atraviesaArmadura: true },
            { nombre: "Otra", haceDanno: false, retirar: true, pa: 1 }
        ] }
    });
    if (arte.dado?.caras !== 2) fallos.push("El dado no se carga con 2 caras.");
    let i = 0;
    const secuencia = [0.9, 0.9, 0.1];
    const tirada = tirarDadoArte(arte, () => secuencia[i++]);
    if (tirada.tiradas.join() !== "2,2,1" || tirada.paGanados !== 2 || tirada.cara?.nombre !== "Uno") {
        fallos.push(`Volver a tirar: ${JSON.stringify(tirada)} (esperado 2,2,1, 2 PA, cara Uno).`);
    }
    const pj = new PJ();
    pj.calcularCaracteristicas();
    const golpes = calcularDannoArte(pj, arteConCara(arte, tirada.cara), null);
    if (golpes?.[0]?.total !== 5 || !golpes[0].atraviesaArmadura) fallos.push(`Daño de la cara: ${JSON.stringify(golpes)} (esperado 5, atraviesa).`);
    const siempreRetira = tirarDadoArte(arte, () => 0.9);
    if (siempreRetira.cara !== null || siempreRetira.tiradas.length !== 11) fallos.push("No se corta tras 10 retiradas seguidas.");
    if (JSON.stringify(cargarArte(JSON.parse(JSON.stringify(arte))).dado) !== JSON.stringify(arte.dado)) fallos.push("El dado no sobrevive a guardar y cargar.");
    return fallos.map(f => `Dado de arte: ${f}`);
}

/** Apoyo (apoyo.js), instrumentos y arrojadizas impregnadas o sin daño */
/* Dificultad de las tiradas (dificultad.js): tablas crecientes en todos los pisos, casi imposible fuera de alcance sin
   bonificadores, ejemplo de la guía (piso 4, Percepción 65 %: 19 · 24 · 30 · 36 · 41 · 47) y el resumen de habilidades */
export function comprobarDificultad() {
    const fallos = [];
    for (let piso = 1; piso <= 100; piso++) {
        for (const { clave } of HABILIDADES_TIRADA) {
            const t = tablaDificultad(piso, clave);
            if (t.valores.some((v, i) => i > 0 && v <= t.valores[i - 1])) fallos.push(`Piso ${piso}, ${clave}: no crece (${t.valores.join(" · ")}).`);
            if (t.valores[5] <= t.maxHab + CARACTERISTICA_ALTA + 10) fallos.push(`Piso ${piso}, ${clave}: casi imposible alcanzable sin bonificadores.`);
            if (t.maxHab !== maxHabilidadNivel(rangoPiso(piso).max)) fallos.push(`Piso ${piso}: máximo de habilidad mal calculado.`);
        }
    }
    const ejemplo = tablaDificultad(4, "percepcion").valores.join(" · ");
    if (ejemplo !== "19 · 24 · 30 · 36 · 41 · 47") fallos.push(`Piso 4, Percepción: ${ejemplo} (esperado 19 · 24 · 30 · 36 · 41 · 47).`);
    const v = tablaDificultad(2, "percepcion").valores;
    // Piso 2: 14 · 18 · 23 · 28 · 32 · 37; Muy difícil va de 28 a 32, así que 31 cae a 3/4 de ese tramo; Trivial de 7 a 14
    if (Math.abs(posicionEscalera(31, v) - (100 / 6) * (4 + 3 / 4)) > 0.01) fallos.push(`Escalera: 31 en el piso 2 no cae a 3/4 de Muy difícil (${v.join(" · ")}).`);
    if (Math.abs(posicionEscalera(28, v) - (100 / 6) * 4) > 0.01) fallos.push("Escalera: igualar Difícil no llega al final de su tramo.");
    if (Math.abs(posicionEscalera(10.5, v) - (100 / 6) * 0.5) > 0.01 || posicionEscalera(37, v) !== 100) fallos.push("Escalera: Trivial o Casi imposible mal colocados.");
    if (Math.abs(tiradaMedia(10, 1) - 17.975) > 0.001 || Math.abs(tiradaMedia(10, 2) - 19.975) > 0.001) fallos.push("Tirada media con ventaja mal calculada.");
    const pj = new PJ();
    pj.nivel = 35;
    pj.esUnderworld = true;
    pj.underworldHabilitado = true;
    pj.percepcion = 7;
    pj.inteligencia = 3;
    pj.habilidadesUnderworld.percepcion = 4;
    pj.calcularCaracteristicas();
    const hab = cargarHabilidadesTirada(JSON.parse(JSON.stringify(habilidadesTirada(pj))));
    if (hab?.valores.percepcion !== 14 || hab?.sinUw?.percepcion !== 10 || hab?.conUw) fallos.push(`Habilidades de tirada: ${JSON.stringify(hab)} (Percepción 14 con UW, 10 sin).`);
    const npc = new PJ();
    npc.esNpc = true;
    if (habilidadesTirada(npc)) fallos.push("Un NPC publica habilidades de tirada.");
    return fallos.map(f => `Dificultad: ${f}`);
}

export function comprobarApoyo() {
    const fallos = [];
    const apoyo = cargarApoyo({ modificadores: [{ modificado: "combate", numero: 3, turnos: -1 }, { modificado: "defensa", numero: 2, descansoCorto: true }],
        estados: [{ clave: "aturdido", turnos: 2 }] });
    if (apoyo?.modificadores[0].turnos !== 1) fallos.push("Un apoyo permanente no pasa a 1 turno.");
    if (cargarApoyo({ area: true, estados: [{ clave: "dormido", descansoCorto: true }] })?.estados[0].turnos !== 1) fallos.push("El apoyo de área no dura 1 turno.");
    const pj = new PJ();
    pj.calcularCaracteristicas();
    const antes = pj.getGenerico("combate");
    aplicarApoyo(pj, apoyo, "Prueba");
    if (pj.getGenerico("combate") !== antes + 3 || !pj.estados.aturdido?.turnos) fallos.push("aplicarApoyo no pone el modificador o el estado.");
    iniciarTurno(pj);
    if (pj.getGenerico("combate") !== antes) fallos.push("El modificador de 1 turno no se va al pasar turno.");
    if (!pj.modificadores.some(m => m.origen === "apoyo" && m.descansoCorto)) fallos.push("El de descanso corto se pierde antes de tiempo.");
    const arte = cargarArte({ nombre: "Balada", tipo: "pasiva", apoyo });
    if (JSON.stringify(cargarArte(JSON.parse(JSON.stringify(arte))).apoyo) !== JSON.stringify(arte.apoyo)) fallos.push("El apoyo de un arte no sobrevive a guardar y cargar.");
    // Instrumento: no ataca
    pj.manoDerecha = Object.assign(new Equipamiento("Laúd", "", "instrumento"), { objetivos: 3 });
    if (prepararAtaque(pj, "manoDerecha")) fallos.push("Un instrumento ataca.");
    if (prepararInstrumento(pj, pj.manoDerecha)?.objetivos !== 3) fallos.push("La tirada del instrumento no lleva sus objetivos.");
    // Arrojadiza sin daño e impregnada
    const dardo = cargarObjeto({ tipo: "arrojadiza", nombre: "Dardo", danno: 4, sinDanno: true,
        pocionAplicada: { tipo: "pocion", nombre: "Veneno", pv: -2 } });
    const golpe = calcularDannoLanzamiento(pj, dardo, false);
    if (golpe.total !== 0 || golpe.efecto?.pv !== -2) fallos.push(`Dardo impregnado: ${JSON.stringify(golpe)} (esperado 0 de daño y −2 PV de la poción).`);
    return fallos.map(f => `Apoyo / instrumentos / arrojadizas: ${f}`);
}

/**
 * Ejecuta todas las comprobaciones y devuelve el informe.
 */
export function ejecutarDebug(personaje, documento = document) {
    const actual = verificarIdaVuelta(personaje);
    const prueba = verificarIdaVuelta(crearPersonajePrueba());
    const npc = verificarIdaVuelta(crearNpcPrueba());
    const jefe = verificarIdaVuelta(crearJefePrueba());
    const pesadilla = verificarIdaVuelta(crearPesadillaPrueba());
    return {
        idaVueltaActual: actual.diferencias,
        idaVueltaPrueba: [...prueba.diferencias, ...npc.diferencias.map(d => `NPC: ${d}`), ...jefe.diferencias.map(d => `Jefe: ${d}`),
            ...pesadilla.diferencias.map(d => `Pesadilla: ${d}`), ...comprobarPesadilla(), ...comprobarSacro(), ...comprobarEfectosNuevos(), ...comprobarEscudo(), ...comprobarHemorragia(),
            ...comprobarResistenciaPct(), ...comprobarVentajaModificadores(), ...comprobarDadoArte(), ...comprobarApoyo(),
            ...comprobarDificultad()],
        camposSinGuardar: [...new Set([...actual.sinGuardar, ...prueba.sinGuardar, ...npc.sinGuardar, ...jefe.sinGuardar, ...pesadilla.sinGuardar])],
        interfaz: verificarInterfaz(personaje, documento),
        avisos: validarFicha(personaje)
    };
}

/* Inventario rápido del máster (inventarioRapido.js): los casos de la demo. Lista de fallos (vacía si todo va bien) */
export function comprobarInventarioRapido() {
    const fallos = [];
    const nuevo = (nombre, nivel = 20) => {
        const pj = new PJ();
        pj.nombre = nombre;
        pj.nivel = nivel;
        pj.calcularCaracteristicas();
        return pj;
    };
    const a = nuevo("A");
    const b = nuevo("B");
    a.inventario[0] = cargarObjeto({ tipo: "pocion", nombre: "Poción", cantidad: 4 });
    a.inventario[1] = cargarObjeto({ tipo: "equipo", nombre: "Espadón", cantidad: 1, equipo: { tipo: "espadon" } });
    a.inventario[2] = cargarObjeto({ tipo: "equipo", nombre: "Cuchillo", cantidad: 1, equipo: { tipo: "cuchillo" } });
    a.artes.push(cargarArte({ id: "prueba-corte", nombre: "Corte", ranuras: 1 }));
    const e = IR.crearEstado();
    IR.anadirPanelPersonaje(e, { clave: "a", fuente: "master", json: a.toJSONString() });
    IR.anadirPanelPersonaje(e, { clave: "b", fuente: "master", json: b.toJSONString() });
    IR.ponerComun(e, { objetos: [], artes: [], haySala: false });
    const pa = () => IR.panelDe(e, "a").pj;
    const pb = () => IR.panelDe(e, "b").pj;
    const inv = (dir) => ({ panel: dir[0], zona: "inventario", indice: dir[1] });

    IR.soltar(e, inv(["a", 0]), inv(["b", 2]), {});
    if (pa().inventario[0]?.cantidad !== 3 || pb().inventario[2]?.cantidad !== 1) fallos.push("Sin Ctrl no mueve una sola unidad.");
    IR.soltar(e, inv(["a", 0]), inv(["b", 2]), { pila: true });
    if (pa().inventario[0] || pb().inventario[2]?.cantidad !== 4) fallos.push("Con Ctrl no mueve la pila (y la apila con la otra).");
    pb().manoIzquierda = new Equipamiento("Escudo", "", "escudo");
    e.version++;
    const motivo = IR.motivoSoltar(e, inv(["a", 1]), { panel: "b", zona: "equipo", ranura: "manoDerecha" });
    if (!motivo) fallos.push("Deja poner un arma a dos manos con la otra mano ocupada.");
    pb().manoIzquierda = new Equipamiento("", "", "");
    e.version++;
    IR.soltar(e, inv(["a", 1]), { panel: "b", zona: "equipo", ranura: "manoDerecha" });
    if (pb().manoDerecha?.nombre !== "Espadón") fallos.push("No equipa el espadón en la mano vacía.");
    IR.soltar(e, inv(["a", 2]), { panel: "b", zona: "equipo", ranura: "manoDerecha" });
    if (pb().manoDerecha?.nombre !== "Cuchillo" || pa().inventario[2]?.nombre !== "Espadón") fallos.push("El equipo no se intercambia con el origen.");
    IR.soltar(e, inv(["a", 2]), { panel: "b", zona: "equipo", ranura: "manoDerecha" }, { dar: true });
    if (pa().inventario[2] || !pb().inventario.some(o => o?.nombre === "Cuchillo")) fallos.push("Con Dar, lo sustituido no va al inventario de quien recibe.");
    IR.soltar(e, { panel: "a", zona: "sinEquipar", indice: 0 }, { panel: "a", zona: "memoria", indice: 0 });
    if (!pa().artes[0]?.equipada) fallos.push("No equipa el arte en la memoria.");
    IR.soltar(e, { panel: "a", zona: "memoria", indice: 0 }, { panel: "b", zona: "sinEquipar", indice: 0 });
    if (pa().artes.length !== 1 || pb().artes.length !== 1) fallos.push("Sin Dar, el arte no se copia.");
    if (!IR.motivoSoltar(e, { panel: "a", zona: "memoria", indice: 0 }, { panel: "b", zona: "sinEquipar", indice: 0 })) fallos.push("Deja dar un arte que ya tiene.");
    if (!IR.motivoSoltar(e, { panel: "a", zona: "memoria", indice: 0 }, { panel: "comun", zona: "catalogo" })) fallos.push("Sin sala deja añadir al catálogo.");
    IR.soltar(e, { panel: "b", zona: "equipo", ranura: "manoDerecha" }, { panel: "comun", zona: "comunes" });
    if (e.comun.objetos[0]?.nombre !== "Espadón" || !e.comun.objetos[0].oculto || !pb().manoDerecha?.tipo) fallos.push("A objetos comunes no se copia oculto (o se quita del personaje).");
    const tocados = Object.keys(IR.apartadosTocados(IR.panelDe(e, "b"))).sort().join(",");
    if (tocados !== "artes,equipo,inventario") fallos.push(`Apartados tocados de B: ${tocados} (esperado artes,equipo,inventario).`);
    while (IR.deshacer(e)) { /* hasta el principio */ }
    if (pa().inventario[0]?.cantidad !== 4 || pb().artes.length || e.comun.objetos.length) fallos.push("Deshacer no vuelve al principio.");
    // Los apartados recibidos se aplican validados
    const c = nuevo("C");
    aplicarApartados(c, { inventario: [{ tipo: "comida", nombre: "Pan", cantidad: 99 }, "basura"], valores: { cor: -5, vida: 99999 } });
    if (c.inventario[0]?.nombre !== "Pan" || c.cor !== 0 || c.vida !== c.vidaMax) fallos.push("aplicarApartados no valida lo recibido.");
    return fallos.map(f => `Inventario rápido: ${f}`);
}

/* Campañas del máster y biblioteca (campanas.js, biblioteca.js, piso de las artes). artesFijas: las de data/artes.json,
   para comprobar el reparto de pisos esperado. No toca los almacenes. Lista de fallos (vacía si todo va bien) */
export function comprobarCampanas(artesFijas = null) {
    const fallos = [];
    const { meta: m1, campana: a } = campanas.conCampanaNueva(null, "Aincrad");
    const { meta, campana: b } = campanas.conCampanaNueva(m1, "aincrad");
    if (b.nombre !== "aincrad 2") fallos.push(`Nombre repetido: ${b.nombre} (esperado «aincrad 2»).`);
    if (!campanas.motivoNombreCampana("General", meta)) fallos.push("Deja llamar General a una campaña.");
    // Visibilidad
    const general = { campana: campanas.GENERAL, ocultaEn: [b.id] };
    if (!campanas.visibleEn(general, a.id) || campanas.visibleEn(general, b.id)) fallos.push("«Oculta en…» de General no filtra.");
    if (campanas.visibleEn({ campana: a.id }, b.id) || !campanas.visibleEn({ campana: a.id }, null)) fallos.push("Una entrada de campaña se ve en otra (o no se ve sin sala).");
    if (!campanas.visibleEn({}, b.id)) fallos.push("Lo de antes de las campañas no cuenta como General.");
    // Piso de las artes
    const piso = (requisitos) => pisoPorRequisitos(requisitos);
    if (piso([]) !== 1) fallos.push("Sin requisitos no da piso 1.");
    if (piso([{ tipo: "caracteristica", clave: "fortaleza", valor: 99 }]) !== 1) fallos.push("Las características cuentan para el piso.");
    const alto = piso([{ tipo: "nivel", valor: 60 }]);
    if (piso([{ tipo: "nivel", valor: 60, alternativo: true }, { tipo: "nivel", valor: 1, alternativo: true }]) !== 1) fallos.push("De los alternativos no coge el menor.");
    if (piso([{ tipo: "nivel", valor: 60 }, { tipo: "nivel", valor: 1 }]) !== alto) fallos.push("De los obligatorios no coge el mayor.");
    if (pisoDeArte(cargarArte({ nombre: "X", piso: 7, requisitos: [] })) !== 7) fallos.push("El piso fijo de un arte no manda.");
    if (cargarArte(JSON.parse(JSON.stringify(cargarArte({ nombre: "X", piso: 7 })))).piso !== 7) fallos.push("El piso no sobrevive a guardar y cargar.");
    if (cargarArte({ nombre: "X", piso: 500 }).piso !== undefined) fallos.push("Acepta un piso fuera de 1-100.");
    if (Array.isArray(artesFijas) && artesFijas.length) {
        const reparto = {};
        artesFijas.forEach(x => { const p = pisoDeArte(x); reparto[p] = (reparto[p] ?? 0) + 1; });
        if (artesFijas.length === 52 && JSON.stringify(reparto) !== JSON.stringify({ 1: 23, 2: 20, 3: 3, 5: 5, 25: 1 }))
            fallos.push(`Pisos de las 52 artes: ${JSON.stringify(reparto)} (esperado 1:23, 2:20, 3:3, 5:5, 25:1).`);
    }
    // Biblioteca: mover, copiar, ocultar, borrar solo vacías, deshacer
    const entrada = (id, campana, extra = {}) => ({ id, tipo: "objetos", nombre: id, piso: 1, campana, ocultaEn: [], datos: {}, ...extra });
    const borrador = { meta, contador: 0, pila: [],
        entradas: [entrada("pan", a.id), entrada("fija", campanas.GENERAL, { tipo: "artes", fija: true }), entrada("tajo", a.id, { tipo: "artes", autor: "Kirito" })] };
    borrador.original = JSON.stringify({ meta: borrador.meta, entradas: borrador.entradas });
    if (!biblioteca.motivoSoltar(borrador, "fija", a.id, false)) fallos.push("Deja mover un arte fijo.");
    if (!biblioteca.motivoBorrar(borrador, a.id)) fallos.push("Deja borrar una campaña con contenido.");
    biblioteca.soltar(borrador, "pan", campanas.GENERAL, true);
    if (borrador.entradas.filter(e => e.nombre === "pan").length !== 2) fallos.push("Copiar no duplica la entrada.");
    biblioteca.soltar(borrador, "tajo", b.id, false);
    const tajo = borrador.entradas.find(e => e.id === "tajo");
    if (tajo.campana !== b.id || tajo.autor || tajo.deSala !== "tajo") fallos.push("Mover un arte de jugador no lo pasa a la biblioteca.");
    biblioteca.alternarOculta(borrador, "fija", a.id);
    if (!campanas.ocultaFijaEn(borrador.meta, "fija").includes(a.id)) fallos.push("Ocultar un arte fijo no va al meta.");
    biblioteca.deshacer(borrador);
    biblioteca.deshacer(borrador);
    biblioteca.soltar(borrador, "pan", campanas.GENERAL, false);
    if (biblioteca.motivoBorrar(borrador, a.id) || !biblioteca.borrarCampana(borrador, a.id)) fallos.push("No deja borrar una campaña vacía.");
    if (campanas.listar(borrador.meta).some(c => c.id === a.id)) fallos.push("La campaña borrada sigue en el meta.");
    while (biblioteca.deshacer(borrador)) { /* hasta el principio */ }
    if (biblioteca.hayCambios(borrador)) fallos.push("Deshacer no vuelve al principio.");
    return fallos.map(f => `Campañas: ${f}`);
}
