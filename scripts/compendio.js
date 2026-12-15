/* Compendio de NPC del máster, sin DOM. Son plantillas: en la sesión se usan copias (copiaDePlantilla).
 * - Plantilla: { id, piso, nombre, pagina, json, campana, ocultaEn } (campaña y dónde se oculta lo de General: campanas.js). json = toJSONString de un NPC con PV y PA llenos y sin estados;
 *   piso y nombre se copian del NPC para listar sin cargarlo.
 * - Páginas, caché ("fichaSAO.compendio"), cambios para subir y nube: almacenPaginado.js.
 * La nube la gestiona la interfaz (interfazMaster.js) con leerCompendio / guardarPaginasCompendio de servicio.js. */
import PJ, { nuevoIdPersonaje, ESTADOS_LISTA } from "./PJ.js";
import { crearAlmacenPaginado } from "./almacenPaginado.js";
import { reiniciarJefe } from "./jefes.js";
import { normalizarCampana, normalizarOcultaEn, campanaParaNuevo } from "./campanas.js";

export const VERSION_EXPORTAR = 1;
export const TIPO_EXPORTAR = "compendioNpcSAO";

const nuevoIdPlantilla = () => `npc-${nuevoIdPersonaje()}`;

/* Una plantilla guardada o importada; null si no es un NPC válido */
function cargarPlantilla(datos) {
    if (!datos || typeof datos !== "object" || typeof datos.json !== "string") return null;
    let pj;
    try {
        pj = new PJ();
        pj.cargarJSON(JSON.parse(datos.json));
    } catch {
        return null;
    }
    if (!pj.esNpc) return null;
    return { id: String(datos.id || nuevoIdPlantilla()).slice(0, 80), piso: pj.npc.piso, nombre: pj.nombre, json: datos.json,
        campana: normalizarCampana(datos.campana), ocultaEn: normalizarOcultaEn(datos.ocultaEn) };
}

const almacen = crearAlmacenPaginado({
    clave: "fichaSAO.compendio",
    cargarEntrada: cargarPlantilla,
    camposTexto: ["json", "campana", "ocultaEn"],
    claveListaAntigua: "plantillas"
});

/* NPC listo para guardar como plantilla: sin estados, con las acciones, PV y PA llenos y sin plantilla propia
   (un jefe, en su fase 1) */
function jsonDePlantilla(pj) {
    const copia = new PJ();
    copia.cargarJSON(JSON.parse(pj.toJSONString()));
    reiniciarJefe(copia); // un jefe empieza en la fase 1
    ESTADOS_LISTA.forEach(clave => { copia.estados[clave] = { valor: 0, turnos: 0 }; });
    ["izquierda", "derecha", "cabeza", "pies"].forEach(parte => { copia[parte] = true; });
    copia.npc.partes.forEach(parte => { parte.disponible = true; });
    copia.numeroAcciones = 3;
    copia.reaccionGuardada = false;
    copia.enSigilo = false;
    copia.idPlantilla = null;
    copia.calcularCaracteristicas();
    copia.vida = copia.vidaMax;
    copia.puntosArte = copia.puntosArteMax;
    return copia.toJSONString();
}

/* Lectura _________________________________________________________________________ */

/** Plantillas (sin el json), ordenadas por piso (sin piso al final) y nombre */
export function listar() {
    return almacen.entradas()
        .map(({ id, piso, nombre, pagina, campana, ocultaEn }) => ({ id, piso, nombre, pagina, campana, ocultaEn, resumen: resumenDe(id) }))
        .sort((a, b) => (a.piso ?? Infinity) - (b.piso ?? Infinity) || a.nombre.localeCompare(b.nombre));
}

export const existe = (id) => almacen.existe(id);
export const jsonDe = (id) => almacen.porId(id)?.json ?? null;

/* Datos para la fila del compendio (nivel, PV, EXP) */
function resumenDe(id) {
    try {
        const datos = JSON.parse(almacen.porId(id).json);
        // Jefe: número de fases y la suma de sus PV
        const fases = datos.esJefe && Array.isArray(datos.npc?.fases) ? datos.npc.fases : [];
        const vidaMax = fases.length ? fases.reduce((suma, fase) => suma + (Number(fase?.valores?.vidaMax) || 0), 0) : datos.npc?.vidaMax;
        return { nivel: datos.nivel, vidaMax, exp: datos.npc?.expRecompensa ?? 0, jefe: fases.length > 0, fases: fases.length,
            pesadilla: datos.esNpc === true && datos.esPesadilla === true };
    } catch {
        return {};
    }
}

/** Estado para la interfaz: páginas, si hay cambios sin subir */
export function info() {
    const { entradas, ...resto } = almacen.info();
    return { ...resto, plantillas: entradas };
}

/** Usuario con el que se ha sincronizado con la nube */
export const setDueno = (uid) => almacen.setDueno(uid);

/* Cambios ________________________________________________________________________ */

/** Guarda un NPC como plantilla nueva (en la campaña actual, o la dada). Devuelve su id. */
export function anadirPlantilla(pj, id = nuevoIdPlantilla(), campana = campanaParaNuevo()) {
    return almacen.anadir({ id, json: jsonDePlantilla(pj), campana })?.id ?? null;
}

/** Sobrescribe una plantilla con este NPC (si ya no existe, la crea con ese id). Devuelve su id. */
export function guardarPlantilla(id, pj) {
    if (!almacen.existe(id)) return anadirPlantilla(pj, id);
    almacen.sustituir(id, { json: jsonDePlantilla(pj) });
    return id;
}

/** Copia una plantilla (nombre con "(copia)"). Devuelve el id nuevo. */
export function duplicarPlantilla(id) {
    const original = almacen.porId(id);
    if (!original) return null;
    const pj = new PJ();
    pj.cargarJSON(JSON.parse(original.json));
    pj.nombre = `${pj.nombre} (copia)`.slice(0, 60);
    return anadirPlantilla(pj, nuevoIdPlantilla(), original.campana);
}

export const borrarPlantilla = (id) => almacen.borrar(id);

/** Cambia la campaña de una plantilla y dónde se oculta (si es de General). Devuelve true si se ha guardado. */
export const cambiarCampana = (id, campana, ocultaEn) => Boolean(almacen.sustituir(id, { campana, ocultaEn }));
/** Las plantillas de antes de las campañas pasan a esta campaña. Devuelve cuántas. */
export function migrarSinCampana(campana) {
    const sin = almacen.entradas().filter(e => !e.campana);
    sin.forEach(e => almacen.sustituir(e.id, { campana }));
    return sin.length;
}

/** JSON de un NPC nuevo sacado de la plantilla: id propio, idPlantilla, PV y PA llenos y sin estados */
export function copiaDePlantilla(id) {
    const plantilla = almacen.porId(id);
    if (!plantilla) return null;
    const pj = new PJ();
    pj.cargarJSON(JSON.parse(plantilla.json));
    pj.idPersonaje = nuevoIdPersonaje();
    pj.idPlantilla = plantilla.id;
    reiniciarJefe(pj);
    pj.calcularCaracteristicas();
    pj.vida = pj.vidaMax;
    pj.puntosArte = pj.puntosArteMax;
    return pj.toJSONString();
}

/** Vuelve a repartir todas las plantillas en páginas (al importar o al cambiar el tamaño de página) */
export const repaginar = () => almacen.repaginar();

/** Solo para el debug: páginas más pequeñas para comprobar que se reparten */
export function setTamanoMaxPagina(tamano) {
    almacen.setTamanoMaxPagina(tamano);
    return info();
}

/* Nube ______________________________________________________________________________ */

export const cambiosParaSubir = () => almacen.cambiosParaSubir();
export const marcarSubido = (actualizado) => almacen.marcarSubido(actualizado);
export const marcarTodoCambiado = () => almacen.marcarTodoCambiado();
export const cargarDeNube = (datos) => almacen.cargarDeNube(datos);

/* Exportar / importar ______________________________________________________________ */

/** Texto del fichero de exportación: todas las páginas a la vez */
export function exportar() {
    return JSON.stringify({ tipo: TIPO_EXPORTAR, version: VERSION_EXPORTAR, paginas: almacen.paginasParaExportar() });
}

/**
 * Plantillas válidas de un fichero: un compendio exportado o la ficha de un NPC suelta.
 * @returns {{ id, json }[]}
 */
export function leerImportacion(datos) {
    if (datos?.tipo === TIPO_EXPORTAR && Array.isArray(datos.paginas)) {
        return datos.paginas.flat().map(cargarPlantilla).filter(Boolean).map(almacen.texto);
    }
    if (datos && typeof datos === "object" && datos.esNpc && cargarPlantilla({ json: JSON.stringify(datos) })) {
        const pj = new PJ();
        pj.cargarJSON(datos);
        return [{ id: nuevoIdPlantilla(), json: jsonDePlantilla(pj) }];
    }
    return [];
}

/** Añade las plantillas importadas (con id nuevo si ya hay una con el suyo) y reparte las páginas */
export const importar = (lista) => almacen.importar(lista, nuevoIdPlantilla);

/* Entradas sueltas (importar / exportar del máster, paqueteMaster.js) */
/** Todas las plantillas reducidas a lo que se guarda: [{ id, json, campana, ocultaEn }] */
export const entradasExportar = () => almacen.entradas().map(almacen.texto);
/** Id de una plantilla con ese nombre (sin distinguir mayúsculas), o null */
export function idPorNombre(nombre) {
    const buscado = String(nombre ?? "").trim().toLocaleLowerCase();
    return almacen.entradas().find(e => e.nombre.trim().toLocaleLowerCase() === buscado)?.id ?? null;
}
/** Añade una plantilla importada (json de un NPC) con id nuevo, en esa campaña. Devuelve el id, o null si no vale. */
export const anadirImportada = (json, campana = campanaParaNuevo()) => almacen.anadir({ id: nuevoIdPlantilla(), json, campana })?.id ?? null;
/** Sustituye una plantilla por la importada (y, si se da, cambia su campaña). Devuelve true si se ha guardado. */
export const sustituirImportada = (id, json, campana) => Boolean(almacen.sustituir(id, campana ? { json, campana } : { json }));
