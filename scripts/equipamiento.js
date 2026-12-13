import Modificador, { cargarModificador } from "./modificador.js";

/**
 * Armas y escudos que se equipan en las manos (06-equipo-y-objetos.md §2).
 * - caracteristica: la que se suma al ataque; "mejor" = la más alta entre Reflejos y Fortaleza.
 * - dado: 0 bajo (desventaja), 1 medio (normal), 2 alto (ventaja).
 * - manos: 2 ocupa las dos manos y gasta las acciones de ambos brazos.
 * - lanzable: se puede lanzar (botón Lanzar de la tarjeta): sale de la mano a pj.armasLanzadas hasta recogerla.
 * - fuego: arma de fuego (armasFuego.js): dispara balas de su cargador; no la usan las artes ni admite pociones.
 * - instrumento: instrumento musical (instrumentos.js): no ataca; su "ataque" es una tirada de Carisma + Inteligencia
 *   para convencer a varios objetivos a la vez (Equipamiento.objetivos). No admite pociones; las artes de instrumento
 *   lo usan sin sumar daño de arma.
 */
export const ARMAS = {
    cuchillo: { etiqueta: "Cuchillo", manos: 1, caracteristica: "reflejos", dado: 1, lanzable: true },
    espada: { etiqueta: "Espada", manos: 1, caracteristica: "mejor", dado: 1 },
    estoque: { etiqueta: "Estoque", manos: 1, caracteristica: "reflejos", dado: 2 },
    maza: { etiqueta: "Maza", manos: 1, caracteristica: "fortaleza", dado: 0 },
    lanza: { etiqueta: "Lanza", manos: 2, caracteristica: "reflejos", dado: 1, lanzable: true },
    espadon: { etiqueta: "Espadón", manos: 2, caracteristica: "fortaleza", dado: 1 },
    martillo_guerra: { etiqueta: "Martillo de guerra", manos: 2, caracteristica: "fortaleza", dado: 0 },
    hacha: { etiqueta: "Hacha", manos: 2, caracteristica: "fortaleza", dado: 0 },
    escudo: { etiqueta: "Escudo", manos: 1, escudo: true },
    gran_escudo: { etiqueta: "Gran escudo", manos: 2, escudo: true },
    // Herramientas: el manual no dice qué característica usan; se toma la más alta
    otros: { etiqueta: "Otros", manos: 1, caracteristica: "mejor", dado: 1 },
    // Armas de fuego (armasFuego.js): tirada = dado + Inteligencia + Percepción; daño = arma + bala
    arma_fuego: { etiqueta: "Arma de fuego", manos: 1, caracteristica: "inteligencia", dado: 1, fuego: true },
    arma_fuego_larga: { etiqueta: "Arma de fuego larga", manos: 2, caracteristica: "inteligencia", dado: 1, fuego: true },
    // Instrumentos (instrumentos.js): tirada = dado + Inteligencia + Carisma; a dos manos, dado alto
    instrumento: { etiqueta: "Instrumento", manos: 1, caracteristica: "inteligencia", dado: 1, instrumento: true },
    instrumento_grande: { etiqueta: "Instrumento a dos manos", manos: 2, caracteristica: "inteligencia", dado: 2, instrumento: true }
};

/* Elementos (claves de TIPOS_DANNO en estados.js): resistencias de la armadura y daño elemental de las armas */
export const ELEMENTOS = ["fuego", "electricidad", "hielo", "luz", "oscuridad"];

/** Un valor por elemento, normalizado: { fuego: n, ... } con enteros >= 0 (resistencias y daño elemental) */
export function cargarValoresElementales(datos) {
    return Object.fromEntries(ELEMENTOS.map(elemento =>
        [elemento, Math.max(0, Math.floor(Number(datos?.[elemento]) || 0))]));
}

/* Debilidades de la armadura de un NPC: los elementos y la hemorragia (vulnerabilidad, PJ.getVulnerabilidadHemorragia) */
export const DEBILIDADES = [...ELEMENTOS, "hemorragia"];
/* La vulnerabilidad a la hemorragia se suma a ×1 y puede ser negativa (resistente), como mucho −1 (×0) */
export const MIN_DEBILIDAD = { hemorragia: -1 };

/** Debilidades (NPC): multiplicador del daño de cada elemento (0 = sin debilidad) y la vulnerabilidad a la hemorragia
    (se suma a ×1: 0,5 = ×1,5, −0,5 = ×0,5), con 2 decimales */
export function cargarDebilidades(datos) {
    return Object.fromEntries(DEBILIDADES.map(clave => {
        const n = Number(String(datos?.[clave] ?? 0).replace(",", "."));
        const minimo = MIN_DEBILIDAD[clave] ?? 0;
        return [clave, Number.isFinite(n) && n !== 0 ? Math.max(minimo, Math.round(n * 100) / 100) : 0];
    }));
}

export const TIPOS_DOS_MANOS =Object.keys(ARMAS).filter(tipo => ARMAS[tipo].manos === 2);
export const TIPOS_ESCUDO = Object.keys(ARMAS).filter(tipo => ARMAS[tipo].escudo);
export const TIPOS_LANZABLES = Object.keys(ARMAS).filter(tipo => ARMAS[tipo].lanzable);
export const TIPOS_ARMA_FUEGO = Object.keys(ARMAS).filter(tipo => ARMAS[tipo].fuego);
export const TIPOS_INSTRUMENTO = Object.keys(ARMAS).filter(tipo => ARMAS[tipo].instrumento);
/* Armas de ataque que pueden usar las artes y los efectos con daño de arma (no escudos, armas de fuego ni instrumentos) */
export const TIPOS_ARMA_CAC = Object.keys(ARMAS).filter(tipo => !ARMAS[tipo].escudo && !ARMAS[tipo].fuego && !ARMAS[tipo].instrumento);
/* Máximo de objetivos de un instrumento */
export const MAX_OBJETIVOS_INSTRUMENTO = 20;

/** ¿Es un instrumento? (equipo o tipo) */
export const esInstrumento = (equipo) => Boolean(ARMAS[typeof equipo === "string" ? equipo : equipo?.tipo]?.instrumento);

/* Límites de las armas de fuego (para que el personaje quepa en un documento de la nube) */
export const MAX_DISPAROS = 20;
export const MAX_CARGADOR = 100;

/** ¿Es un arma de fuego? (equipo o tipo) */
export const esArmaFuego = (equipo) => Boolean(ARMAS[typeof equipo === "string" ? equipo : equipo?.tipo]?.fuego);

/* Escudos: ataques que paran antes de bajarse. El normal siempre 1; el grande, su campo `bloqueos` (null = por defecto) */
export const BLOQUEOS_GRAN_ESCUDO = 2;
export const MAX_BLOQUEOS_ESCUDO = 20;
export function bloqueosEscudo(equipo) {
    if (equipo?.tipo !== "gran_escudo") return 1;
    const bloqueos = Math.floor(Number(equipo.bloqueos ?? BLOQUEOS_GRAN_ESCUDO) || 1);
    return Math.max(1, Math.min(MAX_BLOQUEOS_ESCUDO, bloqueos));
}
/** Los que le quedan mientras está levantado (se rellenan al levantarlo) */
export function bloqueosRestantes(equipo) {
    const maximo = bloqueosEscudo(equipo);
    return Math.max(1, Math.min(maximo, Math.floor(Number(equipo?.bloqueosRestantes ?? maximo) || 1)));
}

/** Equipo puesto (con tipo) */
export const equipoActivo = (equipo) => Boolean(equipo?.tipo);

export default class Equipamiento {

    /**
     * 
     * @param {Stringn} nombre 
     * @param {Stringn} descripcion 
     * @param {Array[Modifcador]} modificadores 
     * @param {Enum} tipo denota si es arma, armadura u accesorio ['Arma','Ligera','Media','Pesada','Escudo','Accesorio']
     */
    constructor(nombre = "", descripcion = "", tipo = "", danno = 0, penalizacionAtletismo = 0, armadura = 0) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.modificadores = [];
        this.tipo = this.setTipo(tipo);
        this.danno = Number(danno) || 0;
        this.penalizacionAtletismo = Number(penalizacionAtletismo) || 0;
        this.armadura = Number(armadura) || 0;
        // Armadura elemental: resta el daño de cada elemento como la armadura resta el físico
        this.resistencias = cargarValoresElementales();
        // Daño elemental del arma: se suma a cada ataque, aparte del físico (lo reducen las resistencias del objetivo)
        this.dannoElemental = cargarValoresElementales();
        this.defensa = 0; // defensa que aporta un escudo mientras está en uso
        this.enUso = false; // true cuando el escudo se ha activado con el botón Usar
        // Escudo grande: ataques que para antes de bajarse (bloqueosEscudo) y los que le quedan levantado
        this.bloqueos = null;
        this.bloqueosRestantes = null;
        this.pocionAplicada = null; // poción untada en el arma: se aplica en el siguiente ataque
        this.reliquia = tipo === TIPO_RELIQUIA ? { habilidades: [] } : null; // { habilidades } si es reliquia (reliquias.js)
        // Cinturón (accesorio): { huecos, objetos: [objeto|null] }, una unidad por hueco (cinturon.js; se carga en cargarEquipo)
        this.cinturon = null;
        this.efectos = []; // pasivas y activas con formato de arte (efectosEquipo.js; se cargan en cargarEquipo)
        // Armas: estados que provoca al acertar, con su probabilidad (estadosAlAcertar.js; se cargan en cargarEquipo)
        this.estadosAlAcertar = [];
        // Solo en los NPC (npc.js): acierto que suma a la tirada de ataque, dado propio (0 bajo, 1 medio, 2 alto;
        // null = el de su tipo en ARMAS) y, en un arma a dos manos de una parte extra, la otra parte que ocupa
        this.acierto = 0;
        this.dado = null;
        // Armadura de un NPC: multiplicador del daño de cada elemento (0 = sin debilidad)
        this.debilidades = cargarDebilidades();
        this.parteSecundaria = null;
        // Armas de fuego (armasFuego.js): disparos por uso, capacidad del cargador y balas cargadas (materiales de
        // herrería con cantidad 1; se dispara la primera). Solo en NPC: balas infinitas con un daño de bala fijo
        this.disparos = 1;
        this.cargador = 1;
        this.balas = [];
        this.balasInfinitas = false;
        this.dannoBala = 0;
        // Instrumento (instrumentos.js): objetivos a los que puede convencer a la vez
        this.objetivos = 1;
    }

    esEscudo() {
        return this.tipo === "escudo" || this.tipo === "gran_escudo";
    }

    setTipo(tipo) {
        const tipoStr = (tipo || "").toString().toLowerCase().trim();
        const arrayTiposValidos = [
            "",
            "ninguno",
            // Armas
            "cuchillo",
            "espada",
            "estoque",
            "maza",
            "lanza",
            "espadon",
            "martillo_guerra",
            "hacha",
            "escudo",
            "gran_escudo",
            "otros",
            "arma_fuego",
            "arma_fuego_larga",
            "instrumento",
            "instrumento_grande",
            // Armaduras
            "pesada",
            "media",
            "ligera",
            "ropa",
            "real",
            // Reliquia que no es arma (ranura propia)
            "reliquia",
            // Legados
            "arma",
            "accesorio"
        ];

        if (tipoStr !== "" && !arrayTiposValidos.includes(tipoStr)) {
            console.warn("Tipo no estándar asignado a equipamiento:", tipo);
        }
        this.tipo = tipoStr;
        return this.tipo;
    }

    toJSONString() {
        let array = [];
        this.modificadores.forEach((mod) => {
            array.push(new Modificador(mod.nombre, mod.modificado, mod.numero, mod.turnos));
        });

        return JSON.stringify({
            nombre: this.nombre,
            descripcion: this.descripcion,
            modificadores: array,
            tipo: this.tipo,
            danno: this.danno,
            penalizacionAtletismo: this.penalizacionAtletismo,
            armadura: this.armadura,
            resistencias: this.resistencias,
            dannoElemental: this.dannoElemental,
            defensa: this.defensa,
            enUso: this.enUso,
            bloqueos: this.bloqueos,
            bloqueosRestantes: this.bloqueosRestantes,
            pocionAplicada: this.pocionAplicada,
            reliquia: this.reliquia,
            efectos: this.efectos,
            estadosAlAcertar: this.estadosAlAcertar
        });
    }
}

/* Tipos de armadura y de accesorio (el resto de tipos de equipo son los de ARMAS) */
export const TIPOS_ARMADURA = ["pesada", "media", "ligera", "ropa", "real"];
/* Sin armadura se cuenta como si llevara ropa (accesorios, requisitos de artes, sigilo, patada, pies del Sacro) */
export const ARMADURA_SIN_ARMADURA = "ropa";
/** Tipo de armadura que cuenta para las reglas: el de la que lleva, o ropa si no lleva ninguna */
export function tipoArmaduraDe(pj) {
    const tipo = pj?.equipoArmadura?.tipo;
    return tipo && tipo !== "ninguno" ? tipo : ARMADURA_SIN_ARMADURA;
}
export const TIPO_ACCESORIO = "accesorio";
/* Reliquia que no es arma: se lleva en una mano (como un arma de una mano, pero sin ataque).
   Un arma también puede ser reliquia (campo reliquia). */
export const TIPO_RELIQUIA = "reliquia";

/** Habilidad de reliquia normalizada */
export function cargarHabilidadReliquia(datos = {}) {
    const enfriamiento = Math.max(0, Math.floor(Number(datos.enfriamiento) || 0));
    return {
        nombre: String(datos.nombre ?? ""),
        descripcion: String(datos.descripcion ?? ""),
        enfriamiento,
        // Turnos que faltan para poder volver a usarla (0 = lista)
        restante: Math.min(enfriamiento, Math.max(0, Math.floor(Number(datos.restante) || 0)))
    };
}

/** Parte "reliquia" de un equipo guardado: null si no es reliquia */
export function cargarReliquia(datos) {
    if (!datos || typeof datos !== "object") return null;
    const habilidades = Array.isArray(datos.habilidades) ? datos.habilidades.map(cargarHabilidadReliquia) : [];
    return { habilidades };
}

/* Reconstruye un equipamiento guardado (modificadores incluidos) */
export function cargarEquipamiento(datos) {
    const equipo = Object.assign(new Equipamiento(), datos || {});
    equipo.modificadores = Array.isArray(equipo.modificadores)
        ? equipo.modificadores.map(cargarModificador)
        : [];
    if (!equipo.pocionAplicada || typeof equipo.pocionAplicada !== "object") equipo.pocionAplicada = null;
    // Fichas antiguas: todo a 0
    equipo.resistencias = cargarValoresElementales(equipo.resistencias);
    equipo.dannoElemental = cargarValoresElementales(equipo.dannoElemental);
    // Una reliquia sin arma siempre tiene su lista de habilidades
    equipo.reliquia = cargarReliquia(equipo.reliquia) ?? (equipo.tipo === TIPO_RELIQUIA ? { habilidades: [] } : null);
    delete equipo.lanzada; // marca de una versión anterior: el arma lanzada ya no se queda en la mano
    equipo.debilidades = cargarDebilidades(equipo.debilidades);
    equipo.acierto = Math.trunc(Number(equipo.acierto) || 0);
    equipo.dado = [0, 1, 2].includes(equipo.dado) ? equipo.dado : null;
    equipo.parteSecundaria = equipo.parteSecundaria ? String(equipo.parteSecundaria).slice(0, 60) : null;
    // Armas de fuego (las balas se normalizan en cargarEquipo de objetos.js, que sabe cargar objetos)
    equipo.disparos = Math.max(1, Math.min(MAX_DISPAROS, Math.floor(Number(equipo.disparos) || 1)));
    equipo.cargador = Math.max(1, Math.min(MAX_CARGADOR, Math.floor(Number(equipo.cargador) || 1)));
    if (!Array.isArray(equipo.balas)) equipo.balas = [];
    // Fichas antiguas: null (el escudo grande, BLOQUEOS_GRAN_ESCUDO)
    equipo.bloqueos = equipo.tipo === "gran_escudo" && equipo.bloqueos != null ? bloqueosEscudo(equipo) : null;
    equipo.bloqueosRestantes = equipo.enUso && equipo.bloqueosRestantes != null ? bloqueosRestantes(equipo) : null;
    equipo.balasInfinitas = Boolean(equipo.balasInfinitas);
    equipo.dannoBala = Math.max(0, Math.floor(Number(equipo.dannoBala) || 0));
    equipo.objetivos = Math.max(1, Math.min(MAX_OBJETIVOS_INSTRUMENTO, Math.floor(Number(equipo.objetivos) || 1)));
    return equipo;
}