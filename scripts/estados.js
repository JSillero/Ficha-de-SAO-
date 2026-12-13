// scripts/estados.js
// Estados alterados y daño recibido (05-combate-y-estados.md §3 y §4).
// No toca el DOM: recibe el personaje, lo modifica y devuelve lo que ha pasado.

import { TURNOS_PERMANENTE } from "./modificador.js";
import { efectoHielo, salirDeSigilo } from "./turno.js";
import { ELEMENTOS } from "./equipamiento.js";
import { aciertoMaximo, defensaParalisisNpc, esPesadilla } from "./npc.js";

/* Multiplicador con coma decimal: 1.5 → "1,5" */
const conComa = (numero) => String(numero).replace(".", ",");

/* Los estados provocados por daño elemental duran 3 turnos y se reinician con cada daño nuevo */
export const DURACION_ELEMENTAL = 3;

/**
 * Información de cada estado para la interfaz, en el orden en que se muestran.
 * - unidad: qué significa el valor (null = el estado solo está activo o no).
 * - turnos: duración al activarlo a mano (3 turnos; la oscuridad, TURNOS_PERMANENTE: solo la cura el descanso largo).
 * Las claves deben coincidir con ESTADOS_LISTA de PJ.js.
 */
export const ESTADOS_INFO = {
    quemadura: { etiqueta: "Quemadura", icono: "fuego", color: "#E25B12", unidad: "−Combate", turnos: DURACION_ELEMENTAL,
        descripcion: "Fuego. Resta su valor a Combate; si queda por debajo de 0, el sobrante daña PV cada turno. Se quita rodando por el suelo, curándose o al pasar los turnos." },
    electrocutado: { etiqueta: "Electrocutado", icono: "electricidad", color: "#7C5CFF", unidad: "−Atletismo", turnos: DURACION_ELEMENTAL,
        descripcion: "Electricidad. Resta su valor al Atletismo efectivo (después de modificadores y armadura); si queda a 0, paraliza. Guarda todo el daño eléctrico recibido; la parte que no encuentra Atletismo que restar daña PV una sola vez, al recibirlo." },
    congelacion: { etiqueta: "Escarcha", icono: "hielo", color: "#3A9AD9", unidad: "Escarcha", turnos: DURACION_ELEMENTAL,
        descripcion: "Hielo. Según la escarcha frente al Aguante quita acciones y después PA. Se reduce a la mitad cada turno." },
    deslumbrado: { etiqueta: "Deslumbrado", icono: "luz", color: "#F4C20D", colorGlifo: "#5A4500", unidad: "−Percepción", turnos: DURACION_ELEMENTAL,
        descripcion: "Luz con los PV al máximo. Resta su valor a Percepción; si queda a 0, ciega." },
    oscuridad: { etiqueta: "Oscuridad", icono: "oscuridad", color: "#2B1E3F", colorGlifo: "#C9B6F2", unidad: "−PV máx.", turnos: TURNOS_PERMANENTE,
        descripcion: "Resta PV máximos. Solo se recuperan con un descanso largo en zona segura." },
    paralisis: { etiqueta: "Paralizado", icono: "paralisis", color: "#C0A000", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "No puede actuar mientras dure el estado." },
    veneno: { etiqueta: "Envenenado", icono: "veneno", color: "#5E9E2F", unidad: "PV/turno", turnos: DURACION_ELEMENTAL, valorPorDefecto: 2,
        descripcion: "Pierde PV cada turno. Se cura con antídoto del nivel del veneno." },
    hemorragia: { etiqueta: "Hemorragia", icono: "hemorragia", color: "#B0172B", unidad: "Acumulado", turnos: DURACION_ELEMENTAL, potencia: true,
        descripcion: "Se acumula (cada golpe suma y reinicia 3 turnos; se queda la potencia más alta). Al llegar al Aguante explota: quita el 30 % de los PV máximos más un 10 % por punto de potencia (como mucho el 80 %; los jefes, la mitad), multiplicado por la vulnerabilidad, y vuelve a 0." },
    regeneracion: { etiqueta: "Regeneración", icono: "regeneracion", color: "#E05583", unidad: "PV/turno", turnos: DURACION_ELEMENTAL,
        descripcion: "Recupera PV cada turno (comida, artes, cristales). El equipo y los modificadores de Regeneración se suman a este valor." },
    aturdido: { etiqueta: "Aturdido", icono: "aturdido", color: "#16A085", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "Tira con desventaja en todas las tiradas (se combina con el panel y el arma)." },
    cegado: { etiqueta: "Cegado", icono: "cegado", color: "#34495E", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "No puede mirar el mapa; el máster le mueve." },
    dormido: { etiqueta: "Dormido", icono: "dormido", color: "#6D8299", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "No actúa hasta que alguien le despierte." },
    wither: { etiqueta: "Wither", icono: "wither", color: "#4E342E", colorGlifo: "#D7CCC8", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "2 de daño por turno hasta dejarlo a 1 PV (no mata)." },
    anticuracion: { etiqueta: "Anticuración", icono: "anticuracion", color: "#5B2C6F", colorGlifo: "#E8DAEF", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "Humo de Morna. Mientras dura no se recuperan PV: ni regeneración, ni pociones, ni luz, ni transfusión, ni descanso corto. El descanso largo lo cura." },
    embriaguez: { etiqueta: "Embriaguez", icono: "embriaguez", color: "#D68910", unidad: "Potencia", turnos: DURACION_ELEMENTAL,
        descripcion: "Por cada punto de potencia: +3 Carisma y −1 al resto de habilidades (salvo Sacro). Por cada punto que una habilidad quede por debajo de 0, 10 % de que cualquier acción salga mal y haga algo absurdo. Desventaja en resistencia a la convicción." },
    rotura: { etiqueta: "Rotura de armadura", icono: "rotura", color: "#7F8C8D", unidad: "−Armadura", turnos: DURACION_ELEMENTAL,
        descripcion: "Resta su potencia a la armadura. Al recibirla, lo que la potencia supere a la armadura que quedaba entra una vez como daño directo, antes del daño del golpe." },
    escudoInhabilitado: { etiqueta: "Escudo inhabilitado", icono: "escudoInhabilitado", color: "#8E5A2B", unidad: "−Defensa del escudo", turnos: DURACION_ELEMENTAL,
        descripcion: "Resta su potencia a la Defensa de los escudos levantados; el escudo no se puede guardar y solo se levanta si aún da Defensa. Con el escudo levantado, lo que la potencia supere a su Defensa entra como daño físico extra; sin escudo levantado, toda la potencia. Si el golpe no llega a la Defensa con escudo pero sí a la Defensa sin él, solo se aplica el estado." },
    sonarDespierto: { etiqueta: "Soñar despierto", icono: "sonarDespierto", color: "#5DADE2", colorGlifo: "#1B2631", unidad: null, turnos: DURACION_ELEMENTAL,
        descripcion: "Ventaja en las tiradas con Voluntad. Las pesadillas le hacen el doble de daño. Al crear un objeto con la profesión tira además Voluntad y el máster puede encantarlo." },
    // Por defecto dura hasta el descanso corto (descansoCorto: al activarlo a mano sale marcado)
    convencido: { etiqueta: "Convencido", icono: "convencido", color: "#D35400", unidad: null, turnos: TURNOS_PERMANENTE, descansoCorto: true,
        descripcion: "Le han convencido con Carisma o con un instrumento: la tirada superó su Perspicacia. Sirve para que el máster y los jugadores sepan quién está convencido. Dura hasta el descanso corto." }
};

/* Estados que no son negativos: no los cura el descanso largo ni "curar todos los negativos" de un objeto */
const ESTADOS_POSITIVOS = ["regeneracion"];
export const esEstadoNegativo = (clave) => Boolean(ESTADOS_INFO[clave]) && !ESTADOS_POSITIVOS.includes(clave);
/* Clave especial de un estado de objeto (con quitar): cura todos los estados negativos activos salvo los de
   NO_CURA_TODOS (la oscuridad solo se va con el descanso largo; la embriaguez, con el tiempo o el descanso) */
export const CURAR_NEGATIVOS = "negativos";
const NO_CURA_TODOS = ["oscuridad", "embriaguez"];
export const curaConTodosLosNegativos = (clave) => esEstadoNegativo(clave) && !NO_CURA_TODOS.includes(clave);

/* Estados que cura el daño de luz: todos los alterados salvo oscuridad y ceguera */
const CURABLES_CON_LUZ = [
    "veneno", "quemadura", "electrocutado", "paralisis", "congelacion", "hemorragia",
    "aturdido", "dormido", "wither", "embriaguez"
];

/* Tipos de daño: etiqueta, icono (iconos.js) y color representativo (el mismo que el estado que provocan).
   "elemental" solo agrupa los cinco elementos en la ventana de daño. */
export const TIPOS_DANNO = {
    fisico: { etiqueta: "Físico", icono: "fisico", color: "#566573" },
    elemental: { etiqueta: "Elemental", icono: "elemental", color: "#9B59B6" },
    hemorragia: { etiqueta: "Hemorragia", icono: "hemorragia", color: "#B0172B" },
    fuego: { etiqueta: "Fuego", icono: "fuego", color: "#E25B12" },
    electricidad: { etiqueta: "Electricidad", icono: "electricidad", color: "#7C5CFF" },
    hielo: { etiqueta: "Hielo", icono: "hielo", color: "#3A9AD9" },
    luz: { etiqueta: "Luz", icono: "luz", color: "#F4C20D", colorGlifo: "#5A4500" },
    oscuridad: { etiqueta: "Oscuridad", icono: "oscuridad", color: "#2B1E3F", colorGlifo: "#C9B6F2" }
};

/* Variables CSS de color para pintar un icono activo (estado o tipo de daño) */
export function estiloColor(info) {
    return `--color:${info.color};--color-glifo:${info.colorGlifo ?? "#FBFBFB"}`;
}

export function estaActivo(pj, estado) {
    return (Number(pj.estados?.[estado]?.valor) || 0) > 0;
}

/** No recupera PV por ningún medio: pesadillas (npc.js) y el estado Anticuración (13-sacro.md §8) */
export const noSeCura = (pj) => esPesadilla(pj) || estaActivo(pj, "anticuracion");

export function activarEstado(pj, estado, valor = ESTADOS_INFO[estado]?.valorPorDefecto ?? 1, turnos = ESTADOS_INFO[estado]?.turnos ?? TURNOS_PERMANENTE) {
    // turnosTotales: la duración con la que empezó (para dibujar los turnos gastados en gris)
    pj.estados[estado] = turnos > 0 ? { valor, turnos, turnosTotales: turnos } : { valor, turnos };
    pj.calcularCaracteristicas();
}

export function quitarEstado(pj, estado) {
    pj.estados[estado] = { valor: 0, turnos: 0 };
    pj.calcularCaracteristicas();
}

/* Estados con valor que se suman al recibirlos de un golpe, objeto o comida (estados al acertar): el valor se suma al
   que ya había y se queda la duración más larga. Los demás (veneno, wither, regeneración...) sustituyen. La rotura y
   el escudo inhabilitado se suman por su lado (aplicarEfectosPrevios) y la hemorragia, con acumularHemorragia. */
export const ESTADOS_ACUMULABLES = ["quemadura", "electrocutado", "congelacion", "deslumbrado", "oscuridad", "embriaguez"];

/** Suma valor a un estado acumulable; turnos = el mayor entre el que tenía y el nuevo (permanente gana). Devuelve el total */
export function sumarEstado(pj, estado, valor, turnos = ESTADOS_INFO[estado]?.turnos ?? TURNOS_PERMANENTE) {
    const anterior = pj.estados[estado];
    const actual = Number(anterior?.valor) || 0;
    if (!(actual > 0)) {
        activarEstado(pj, estado, valor, turnos);
        return valor;
    }
    const turnosAntes = Number(anterior.turnos);
    const permanente = turnos === TURNOS_PERMANENTE || turnosAntes === TURNOS_PERMANENTE;
    const nuevos = permanente ? TURNOS_PERMANENTE : Math.max(turnosAntes || 0, turnos);
    const datos = { ...anterior, valor: actual + valor, turnos: nuevos };
    if (permanente) delete datos.turnosTotales;
    else if (nuevos !== turnosAntes) datos.turnosTotales = nuevos;
    pj.estados[estado] = datos;
    pj.calcularCaracteristicas();
    if (estado === "oscuridad") pj.vida = Math.min(pj.vida, pj.vidaMax);
    return actual + valor;
}

/* Hemorragia (05-combate-y-estados.md §4.1) ________________________________________ */

/* % de los PV máximos que quita al explotar: 30 % + 10 % por punto de potencia, como mucho el 80 % */
export const PCT_HEMORRAGIA_BASE = 30;
export const PCT_HEMORRAGIA_POR_POTENCIA = 10;
export const PCT_HEMORRAGIA_MAX = 80;
export const MAX_POTENCIA_HEMORRAGIA = 10;

export const potenciaHemorragia = (potencia) =>
    Math.min(MAX_POTENCIA_HEMORRAGIA, Math.max(0, Math.trunc(Number(potencia) || 0)));

/** % de los PV máximos que quita la explosión (sin la vulnerabilidad ni la mitad de los jefes) */
export function porcentajeHemorragia(potencia) {
    return Math.min(PCT_HEMORRAGIA_MAX, PCT_HEMORRAGIA_BASE + PCT_HEMORRAGIA_POR_POTENCIA * potenciaHemorragia(potencia));
}

/* Explosiones pendientes de animar en la interfaz (por personaje): { veces, danno } */
const explosionesHemorragia = new WeakMap();
/** Las explosiones de hemorragia desde la última vez que se preguntó (y las borra): { veces, danno } o null */
export function tomarExplosionesHemorragia(pj) {
    const datos = explosionesHemorragia.get(pj) ?? null;
    explosionesHemorragia.delete(pj);
    return datos;
}

/* Un jefe (jefes.js: NPC con fases) recibe la mitad */
const esJefeHemorragia = (pj) => Boolean(pj?.esNpc && pj.esJefe && !pj.esPesadilla && pj.npc?.fases?.length);

/** PV que quitaría una explosión de hemorragia con esa potencia */
export function dannoExplosionHemorragia(pj, potencia) {
    const vulnerabilidad = typeof pj.getVulnerabilidadHemorragia === "function" ? pj.getVulnerabilidadHemorragia() : 1;
    const factor = (porcentajeHemorragia(potencia) / 100) * (esJefeHemorragia(pj) ? 0.5 : 1) * vulnerabilidad;
    return Math.max(0, Math.floor((Number(pj.vidaMax) || 0) * factor));
}

/**
 * Acumula hemorragia: suma el acumulado, se queda la potencia más alta y reinicia los 3 turnos. Si llega al Aguante
 * explota (quita el % de los PV máximos) y el acumulado baja en el Aguante; lo que sobra se queda con la misma potencia
 * (puede volver a explotar). Las pesadillas no sangran.
 * @returns {string[]} resumen
 */
export function acumularHemorragia(pj, cantidad, potencia = 0) {
    cantidad = Math.max(0, Math.floor(Number(cantidad) || 0));
    if (cantidad === 0) return [];
    if (esPesadilla(pj)) return ["Hemorragia: sin efecto en una pesadilla"];
    pj.calcularCaracteristicas();
    const anterior = pj.estados.hemorragia;
    const tenia = Number(anterior?.valor) || 0;
    const potenciaFinal = Math.max(tenia > 0 ? potenciaHemorragia(anterior?.potencia) : 0, potenciaHemorragia(potencia));
    let total = tenia + cantidad;
    const aguante = Number(pj.aguante) || 0;
    const resumen = [];
    // Sin Aguante (0) nunca explotaría: explota con cada punto
    const umbral = aguante > 0 ? aguante : 1;
    let explosiones = 0;
    while (total >= umbral && explosiones < 20) {
        total -= umbral;
        explosiones++;
        const danno = dannoExplosionHemorragia(pj, potenciaFinal);
        const antes = pj.vida;
        pj.vida -= danno;
        const previa = explosionesHemorragia.get(pj);
        explosionesHemorragia.set(pj, { veces: (previa?.veces ?? 0) + 1, danno: (previa?.danno ?? 0) + danno });
        const extra = [esJefeHemorragia(pj) ? "jefe: la mitad" : "", (pj.getVulnerabilidadHemorragia?.() ?? 1) !== 1
            ? `vulnerabilidad ×${conComa(Math.round(pj.getVulnerabilidadHemorragia() * 100) / 100)}` : ""].filter(Boolean).join(", ");
        resumen.push(`¡La hemorragia explota! ${porcentajeHemorragia(potenciaFinal)} % de los PV máximos${extra ? ` (${extra})` : ""}: −${danno} PV (PV: ${antes} → ${pj.vida})`);
    }
    pj.estados.hemorragia = total > 0
        ? { valor: total, turnos: DURACION_ELEMENTAL, turnosTotales: DURACION_ELEMENTAL, ...(potenciaFinal > 0 ? { potencia: potenciaFinal } : {}) }
        : { valor: 0, turnos: 0 };
    if (total > 0) resumen.push(`Hemorragia ${total}/${umbral}${potenciaFinal > 0 ? ` (potencia ${potenciaFinal})` : ""}: explota al llegar al Aguante`);
    if (explosiones > 0 && pj.enSigilo) {
        salirDeSigilo(pj);
        resumen.push("Pierdes el sigilo");
    }
    pj.calcularCaracteristicas();
    return resumen;
}

/* Suma daño elemental a un estado y reinicia su contador a 3 turnos */
function sumarElemental(pj, estado, cantidad) {
    const actual = Number(pj.estados[estado]?.valor) || 0;
    pj.estados[estado] = actual + cantidad > 0
        ? { ...pj.estados[estado], valor: actual + cantidad, turnos: DURACION_ELEMENTAL, turnosTotales: DURACION_ELEMENTAL }
        : { valor: 0, turnos: 0 };
    pj.calcularCaracteristicas();
    return actual + cantidad;
}

/**
 * Resistencia en % de pj a un tipo de daño ("fisico" o un elemento) sobre una cantidad ya reducida por la fija o la
 * armadura. null si no tiene (o la cantidad es 0); si no, { cantidad (hacia abajo), linea } para el resumen.
 */
function aplicarResistenciaPct(pj, tipo, cantidad) {
    const pct = pj.getResistenciaPct?.(tipo) ?? 0;
    if (!pct || cantidad <= 0) return null;
    const resultado = Math.max(0, Math.floor(cantidad * (1 - pct / 100)));
    const nombre = tipo === "fisico" ? "Reducción de daño físico" : `Resistencia a ${TIPOS_DANNO[tipo].etiqueta.toLowerCase()}`;
    return { cantidad: resultado, linea: `${nombre} ${pct} %: ${cantidad} → ${resultado}` };
}

/**
 * Aplica daño al personaje.
 * @param {string} tipo clave de TIPOS_DANNO
 * @param {{ ignorarArmadura?: boolean }} opciones
 * @returns {string[]} resumen legible de lo que ha pasado
 */
export function aplicarDanno(pj, cantidad, tipo, opciones = {}) {
    cantidad = Math.max(0, Math.floor(Number(cantidad) || 0));
    if (cantidad === 0) return ["Sin daño"];
    // Multiplicador de lo que entra (tras armadura y resistencias): Soñar despierto frente a una pesadilla
    const multiplicador = Number(opciones.multiplicador) > 1 ? Number(opciones.multiplicador) : 1;
    const nota = multiplicador > 1 ? (opciones.notaMultiplicador || `Daño ×${conComa(multiplicador)}`) : "";

    const resumen = [];
    // Daño directo (no de estados) rompe el sigilo. La luz cura, así que no cuenta.
    let rompeSigilo = false;
    const pesadilla = esPesadilla(pj);

    // Pesadilla: la luz y la oscuridad no le afectan
    if (pesadilla && (tipo === "luz" || tipo === "oscuridad")) return [`${TIPOS_DANNO[tipo].etiqueta}: sin efecto en una pesadilla`];

    // Armadura elemental: resta su valor a cada impacto del elemento (en la luz, también a lo que cura)
    if (ELEMENTOS.includes(tipo) && !opciones.ignorarArmadura) {
        const resistencia = pj.getResistencia(tipo);
        if (resistencia > 0) {
            const etiqueta = TIPOS_DANNO[tipo].etiqueta.toLowerCase();
            const recibido = Math.max(0, cantidad - resistencia);
            if (recibido === 0) return [`Impacto ${cantidad} − resistencia a ${etiqueta} ${resistencia}: sin efecto`];
            resumen.push(`Impacto ${cantidad} − resistencia a ${etiqueta} ${resistencia} = ${recibido}`);
            cantidad = recibido;
        }
    }
    // Resistencia en % (modificadores resp_<elemento>): después de la fija
    if (ELEMENTOS.includes(tipo)) {
        const pct = aplicarResistenciaPct(pj, tipo, cantidad);
        if (pct) {
            if (pct.cantidad === 0) return [...resumen, pct.linea + ": sin efecto"];
            resumen.push(pct.linea);
            cantidad = pct.cantidad;
        }
    }
    if (multiplicador > 1 && ELEMENTOS.includes(tipo)) {
        resumen.push(`${nota}: ${cantidad} → ${Math.floor(cantidad * multiplicador)}`);
        cantidad = Math.floor(cantidad * multiplicador);
    }

    // NPC con debilidad al elemento: el impacto se multiplica y, además de su efecto, resta PV (al final)
    let dannoDebilidad = 0;
    if (ELEMENTOS.includes(tipo) && pj.esNpc) {
        const multiplicador = pj.getDebilidad(tipo);
        if (multiplicador > 0) {
            const multiplicado = Math.floor(cantidad * multiplicador);
            resumen.push(`Debilidad a ${TIPOS_DANNO[tipo].etiqueta.toLowerCase()} ×${conComa(multiplicador)}: ${cantidad} → ${multiplicado}`);
            if (multiplicado === 0) return resumen;
            cantidad = multiplicado;
            dannoDebilidad = multiplicado;
        }
    }

    // Pesadilla: el daño elemental (ya con resistencia y debilidad) solo quita PV, sin estado ni otro efecto
    if (pesadilla && ELEMENTOS.includes(tipo)) {
        const antes = pj.vida;
        pj.vida -= cantidad;
        resumen.push(`${cantidad} de daño directo (PV: ${antes} → ${pj.vida})`);
        if (pj.enSigilo) {
            salirDeSigilo(pj);
            resumen.push("Pierdes el sigilo");
        }
        pj.calcularCaracteristicas();
        return resumen;
    }

    // En los NPC la luz y la oscuridad van al revés: la luz resta PV máximos y la oscuridad cura y deslumbra
    const efecto = pj.esNpc && tipo === "luz" ? "oscuridad" : pj.esNpc && tipo === "oscuridad" ? "luz" : tipo;
    if (efecto !== tipo) {
        resumen.push(tipo === "luz" ? "Luz en un NPC: quita PV y baja los PV máximos" : "Oscuridad en un NPC: cura PV (lo que sobra deslumbra)");
    }

    switch (efecto) {
        case "fisico": {
            // La armadura resta daño a cada impacto
            const armadura = opciones.ignorarArmadura ? 0 : Math.max(0, Number(pj.armadura) || 0);
            let trasArmadura = Math.max(0, cantidad - armadura);
            resumen.push(armadura > 0
                ? `Impacto ${cantidad} − armadura ${armadura} = ${trasArmadura} de daño`
                : `${trasArmadura} de daño${opciones.ignorarArmadura ? " (ignora armadura)" : ""}`);
            // Reducción en % (modificadores resp_fisico): después de la armadura, también si la atraviesa
            const pct = aplicarResistenciaPct(pj, "fisico", trasArmadura);
            if (pct) {
                resumen.push(pct.linea);
                trasArmadura = pct.cantidad;
            }
            const recibido = Math.floor(trasArmadura * multiplicador);
            const antes = pj.vida;
            pj.vida -= recibido; // puede quedar en negativo (muerte al empezar turno)
            if (multiplicador > 1 && trasArmadura > 0) resumen.push(`${nota}: ${trasArmadura} → ${recibido}`);
            if (pj.vida !== antes) resumen.push(`PV: ${antes} → ${pj.vida}`);
            rompeSigilo = recibido > 0;
            break;
        }
        case "fuego": {
            const total = sumarElemental(pj, "quemadura", cantidad);
            if (pj.esNpc) {
                // NPC: resta acierto; lo que supere el de su mejor arma quita PV cada turno
                resumen.push(`Quemadura ${total}: −${total} de acierto`);
                const sobrante = Math.max(0, total - aciertoMaximo(pj));
                if (sobrante > 0) resumen.push(`Quemadura por encima de su acierto: −${sobrante} PV cada turno`);
            } else {
                resumen.push(`Quemadura ${total}: Combate efectivo ${pj.getGenerico("combate")}`);
                const sobrante = Math.max(0, -pj.getGenerico("combate"));
                if (sobrante > 0) resumen.push(`Combate por debajo de 0: −${sobrante} PV cada turno`);
            }
            rompeSigilo = true;
            break;
        }
        case "electricidad": {
            // Atletismo efectivo: base + modificadores (personaje y equipo) − penalización de armadura
            // − electrocutado que ya tuviera. Es lo único que la electricidad puede restar.
            // En un NPC resta Defensa (y Movimiento) en lugar de Atletismo, hasta la que lo paraliza
            // (5 + penalización de Atletismo de su armadura, defensaParalisisNpc)
            pj.calcularCaracteristicas();
            const umbral = pj.esNpc ? defensaParalisisNpc(pj) : 0;
            const valorAfectado = () => (pj.esNpc ? pj.defensa - umbral : pj.getGenerico("atletismo"));
            const defensaAntes = pj.defensa;
            const nombreValor = pj.esNpc ? "Defensa" : "Atletismo";
            const atletismoDisponible = Math.max(0, valorAfectado());
            const sobrante = Math.max(0, cantidad - atletismoDisponible);
            // El estado guarda todo el daño eléctrico, aunque supere el Atletismo que quedaba
            const total = sumarElemental(pj, "electrocutado", cantidad);
            const atletismo = valorAfectado();
            resumen.push(pj.esNpc
                ? `Electrocutado ${total}: Defensa ${defensaAntes} → ${pj.defensa}`
                : `Electrocutado ${total}: Atletismo efectivo ${atletismoDisponible} → ${atletismo}`);
            // Lo que no encuentra Atletismo que restar daña PV una sola vez (en este momento)
            if (sobrante > 0) {
                const antes = pj.vida;
                pj.vida -= sobrante;
                resumen.push(`Sin ${nombreValor} que restar: ${sobrante} de daño (PV: ${antes} → ${pj.vida})`);
            }
            if (atletismo <= 0) {
                pj.estados.paralisis = { valor: 1, turnos: DURACION_ELEMENTAL };
                resumen.push(pj.esNpc
                    ? `Defensa a ${umbral}${umbral > 5 ? ` (5 + penalización de Atletismo de la armadura)` : ""}: paralizado ${DURACION_ELEMENTAL} turnos`
                    : `Atletismo a 0: paralizado ${DURACION_ELEMENTAL} turnos`);
            }
            rompeSigilo = true;
            break;
        }
        case "hielo": {
            const total = sumarElemental(pj, "congelacion", cantidad);
            const { accionesPerdidas, paPerdidos } = efectoHielo(total, pj.aguante);
            resumen.push(`Escarcha ${total} (Aguante ${pj.aguante})`);
            if (accionesPerdidas > 0) resumen.push(`Al iniciar turno: −${accionesPerdidas} acción(es)${paPerdidos ? ` y −${paPerdidos} PA` : ""}`);
            else resumen.push(`Sin efecto hasta ${2 * pj.aguante} de escarcha`);
            rompeSigilo = true;
            break;
        }
        case "luz": {
            const antes = pj.vida;
            // Con Anticuración la luz no cura PV (ni deslumbra: lo que no cura no es "luz de más")
            const sinCura = noSeCura(pj);
            const curado = sinCura ? 0 : Math.max(0, Math.min(cantidad, pj.vidaMax - pj.vida));
            pj.vida += curado;
            if (curado > 0) resumen.push(`Cura ${curado} PV: ${antes} → ${pj.vida}`);
            if (sinCura) resumen.push("Anticuración: no recupera PV");

            const curados = CURABLES_CON_LUZ.filter(estado => estaActivo(pj, estado));
            curados.forEach(estado => { pj.estados[estado] = { valor: 0, turnos: 0 }; });
            if (curados.length) resumen.push(`Cura: ${curados.map(e => ESTADOS_INFO[e].etiqueta).join(", ")}`);
            pj.calcularCaracteristicas();

            // Con los PV al máximo, la luz que sobra resta Percepción
            const exceso = sinCura ? 0 : cantidad - curado;
            if (exceso > 0) {
                const total = sumarElemental(pj, "deslumbrado", exceso);
                // En un NPC resta Percepción pasiva
                const percepcion = pj.esNpc ? pj.percepcionPasiva : pj.getGenerico("percepcion");
                resumen.push(`PV al máximo: deslumbrado ${total}, Percepción${pj.esNpc ? " pasiva" : ""} efectiva ${percepcion}`);
                if (percepcion <= 0) {
                    pj.estados.cegado = { valor: 1, turnos: DURACION_ELEMENTAL };
                    resumen.push(`Percepción a 0: cegado ${DURACION_ELEMENTAL} turnos`);
                }
            }
            break;
        }
        case "oscuridad": {
            const actual = Number(pj.estados.oscuridad?.valor) || 0;
            // No usa el contador de 3 turnos: dura hasta un descanso largo
            pj.estados.oscuridad = { ...pj.estados.oscuridad, valor: actual + cantidad, turnos: TURNOS_PERMANENTE };
            pj.calcularCaracteristicas();
            const antes = pj.vida;
            // La luz en un NPC, además de bajar los PV máximos, quita esos PV
            if (pj.esNpc && tipo === "luz") pj.vida -= cantidad;
            pj.vida = Math.min(pj.vida, pj.vidaMax);
            resumen.push(`PV máximos −${cantidad}: ahora ${pj.vidaMax}`);
            if (pj.vida !== antes) resumen.push(`PV: ${antes} → ${pj.vida}`);
            // Ya ha quitado PV: la debilidad no los vuelve a quitar
            if (pj.esNpc && tipo === "luz") dannoDebilidad = 0;
            rompeSigilo = true;
            break;
        }
        case "hemorragia": {
            resumen.push(...acumularHemorragia(pj, cantidad, opciones.potencia ?? 0));
            break;
        }
        default:
            return [`Tipo de daño desconocido: ${tipo}`];
    }

    // Debilidad: además del efecto del elemento, el daño multiplicado resta PV
    if (dannoDebilidad > 0) {
        const antes = pj.vida;
        pj.vida -= dannoDebilidad;
        resumen.push(`Debilidad: −${dannoDebilidad} PV (PV: ${antes} → ${pj.vida})`);
    }

    if (rompeSigilo && pj.enSigilo) {
        salirDeSigilo(pj);
        resumen.push("Pierdes el sigilo");
    }

    pj.calcularCaracteristicas();
    return resumen;
}

/**
 * Rotura de armadura recibida (de un golpe): suma la potencia al estado y lo que supere a la armadura que quedaba
 * entra una vez como daño directo. Se aplica antes del daño del golpe (aplicarEfectosPrevios en objetos.js).
 * @returns {string[]} resumen
 */
export function aplicarRotura(pj, potencia, turnos = ESTADOS_INFO.rotura.turnos, opciones = {}) {
    potencia = Math.max(0, Math.trunc(Number(potencia) || 0));
    if (potencia === 0) return [];
    pj.calcularCaracteristicas();
    const armaduraAntes = Math.max(0, Number(pj.armadura) || 0);
    const actual = Number(pj.estados.rotura?.valor) || 0;
    activarEstado(pj, "rotura", actual + potencia, turnos);
    const resumen = [`Rotura de armadura ${potencia}: armadura ${armaduraAntes} → ${pj.armadura}`];
    const sobrante = Math.max(0, potencia - armaduraAntes);
    if (sobrante > 0) {
        const danno = aplicarDanno(pj, sobrante, "fisico", { ...opciones, ignorarArmadura: true });
        resumen.push(`Sobrante de la rotura: ${danno.join(" · ")}`);
    }
    return resumen;
}

/**
 * Cura a mano (daño negativo escrito en Recibir daño, PV de una recompensa del máster): sube la vida hasta la Entereza
 * (vidaMax, que ya descuenta la oscuridad) sin mirar pesadilla ni Anticuración, porque lo decide quien lo escribe.
 * Devuelve las líneas del resumen.
 */
export function curarAMano(pj, cantidad) {
    cantidad = Math.max(0, Math.floor(Number(cantidad) || 0));
    const antes = pj.vida;
    const curado = Math.max(0, Math.min(cantidad, pj.vidaMax - pj.vida));
    pj.vida += curado;
    return curado > 0 ? [`Cura ${curado} PV: ${antes} → ${pj.vida}`] : [`Ya tiene la vida al máximo (${pj.vida})`];
}
