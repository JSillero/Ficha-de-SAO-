/* Compendio de objetos comunes del máster, sin DOM (como el de NPC en compendio.js).
 * - Entrada: { id, piso, oculto, nombre, categoria, pagina, json }. oculto = solo lo ve el máster (los jugadores no lo
 *   ven en su lista; el filtro es en el cliente). json = el objeto normalizado (cargarObjeto) con
 *   cantidad 1 y limpio (sin poción aplicada, escudo sin usar, reliquias sin enfriamiento, armas de fuego sin balas); piso 1-100 o null.
 *   nombre y categoria salen del objeto para listar sin cargarlo.
 * - Páginas, caché ("fichaSAO.compendioObjetos"), cambios para subir y nube: almacenPaginado.js.
 * - Categorías (CATEGORIAS_OBJETO): tipo de equipo (arma, escudo, armadura, accesorio, reliquia), el resto de
 *   tipos de objeto y los materiales por su uso.
 * - Campañas (campanas.js): campana y ocultaEn en cada entrada. El meta del almacén (índice de la nube) guarda la lista
 *   de campañas y las artes fijas ocultas por campaña.
 * - Artes del máster (biblioteca): entradas con tipo "arte" en el mismo almacén ({ id, tipo, categoria, campana,
 *   ocultaEn, nombre, json }; json = el arte de cargarArte sin id, idCatalogo ni equipada; categoria como en el
 *   catálogo de la sala). Así los jugadores las leen con los objetos comunes, sin documentos nuevos. Las funciones de
 *   objetos (listar, idPorNombre…) no las ven. */
import { nuevoIdPersonaje } from "./PJ.js";
import { cargarArte, normalizarCategoria, categoriaPorDefecto } from "./artes.js";
import { GENERAL, normalizarCampana, normalizarOcultaEn, campanaParaNuevo, normalizarMeta, visibleEn } from "./campanas.js";
import { ARMAS, TIPOS_ARMADURA, TIPO_ACCESORIO, TIPO_RELIQUIA, esArmaFuego } from "./equipamiento.js";
import { cargarObjeto, TIPOS_MATERIAL } from "./objetos.js";
import { crearAlmacenPaginado } from "./almacenPaginado.js";

export const VERSION_EXPORTAR = 1;
export const TIPO_EXPORTAR = "compendioObjetosSAO";
export const PISO_MAXIMO = 100;

/* Categorías en el orden en que se listan: clave → etiqueta */
export const CATEGORIAS_OBJETO = {
    arma: "Armas",
    escudo: "Escudos",
    instrumento: "Instrumentos",
    armadura: "Armaduras",
    accesorio: "Accesorios",
    cinturon: "Cinturones",
    reliquia: "Reliquias",
    otroEquipo: "Otro equipamiento",
    arrojadiza: "Armas arrojadizas",
    pocion: "Pociones",
    comida: "Comida",
    cristal: "Cristales",
    ...Object.fromEntries(Object.entries(TIPOS_MATERIAL).filter(([clave]) => clave)
        .map(([clave, info]) => [`material-${clave}`, `Materiales: ${info.etiqueta.toLowerCase()}`])),
    material: "Materiales sin tipo"
};
const ORDEN_CATEGORIAS = Object.keys(CATEGORIAS_OBJETO);

const nuevoIdEntrada = () => `obj-${nuevoIdPersonaje()}`;
// Las artes usan su id de entrada como id de arte (copiarDelCatalogo, idCatalogo): solo minúsculas, números y guiones
const nuevoIdArteBiblioteca = () => `bib-${nuevoIdPersonaje().toLowerCase().replace(/[^a-z0-9-]/g, "")}`;
export const TIPO_ARTE = "arte";
const esArte = (entrada) => entrada?.tipo === TIPO_ARTE;

/** Categoría de un objeto (clave de CATEGORIAS_OBJETO) */
export function categoriaObjeto(objeto) {
    if (objeto?.tipo === "equipo") {
        const tipo = objeto.equipo?.tipo;
        if (ARMAS[tipo]) return ARMAS[tipo].escudo ? "escudo" : ARMAS[tipo].instrumento ? "instrumento" : "arma";
        if (TIPOS_ARMADURA.includes(tipo)) return "armadura";
        if (tipo === TIPO_ACCESORIO) return objeto.equipo.cinturon ? "cinturon" : "accesorio";
        if (tipo === TIPO_RELIQUIA) return "reliquia";
        return "otroEquipo";
    }
    if (objeto?.tipo === "material") return objeto.subtipo ? `material-${objeto.subtipo}` : "material";
    return CATEGORIAS_OBJETO[objeto?.tipo] ? objeto.tipo : "material";
}

/** Por qué no puede sacar este objeto del compendio a su inventario, o null: las armas de fuego solo las sacan los
    personajes del Underworld y el máster */
export function motivoNoSacar(objeto, { esMaster = false, esUnderworld = false } = {}) {
    if (objeto?.tipo === "equipo" && esArmaFuego(objeto.equipo) && !esMaster && !esUnderworld) {
        return "Solo los personajes del Underworld pueden sacar armas de fuego";
    }
    return null;
}

/** Piso válido (1-100) o null */
export function normalizarPiso(piso) {
    if (piso === null || piso === undefined || piso === "") return null;
    const n = Math.trunc(Number(piso));
    return Number.isFinite(n) && n >= 1 ? Math.min(PISO_MAXIMO, n) : null;
}

/* Objeto listo para el compendio: una unidad, sin poción aplicada, escudo sin usar, reliquia sin enfriamiento, arma de
   fuego sin balas y cinturón vacío */
function limpiarObjeto(datos) {
    const objeto = cargarObjeto(JSON.parse(JSON.stringify(datos)));
    if (!objeto) return null;
    objeto.cantidad = 1;
    if (objeto.equipo) {
        objeto.equipo.pocionAplicada = null;
        objeto.equipo.enUso = false;
        objeto.equipo.reliquia?.habilidades?.forEach(h => { h.restante = 0; });
        objeto.equipo.balas = []; // arma de fuego: se da sin balas
        if (objeto.equipo.cinturon) objeto.equipo.cinturon.objetos = objeto.equipo.cinturon.objetos.map(() => null); // cinturón vacío
    }
    return objeto;
}

/* Una entrada guardada, de la nube o importada; null si no tiene un objeto válido */
function cargarEntrada(datos) {
    if (!datos || typeof datos !== "object" || typeof datos.json !== "string") return null;
    if (esArte(datos)) return cargarEntradaArte(datos);
    let objeto;
    try {
        objeto = limpiarObjeto(JSON.parse(datos.json));
    } catch {
        return null;
    }
    if (!objeto || !objeto.nombre.trim()) return null;
    return {
        id: String(datos.id || nuevoIdEntrada()).slice(0, 80),
        piso: normalizarPiso(datos.piso),
        // Solo se guarda si está oculto (undefined no va en el JSON; la clave sí, para que sustituir lo quite)
        oculto: datos.oculto === true || undefined,
        nombre: objeto.nombre,
        categoria: categoriaObjeto(objeto),
        json: JSON.stringify(objeto),
        campana: normalizarCampana(datos.campana),
        ocultaEn: normalizarOcultaEn(datos.ocultaEn)
    };
}

/* Arte limpia para la biblioteca: sin los datos de la ficha (id propio, de dónde salió, si está equipada) */
function limpiarArte(datos, id) {
    const { id: _id, idCatalogo: _origen, equipada: _equipada, ...arte } = cargarArte({ ...datos, id, idCatalogo: null, equipada: false });
    return arte.onirica ? null : arte;
}

function cargarEntradaArte(datos) {
    const id = /^[a-z0-9-]+$/.test(String(datos.id ?? "")) ? String(datos.id).slice(0, 80) : nuevoIdArteBiblioteca();
    let arte;
    try {
        arte = limpiarArte(JSON.parse(datos.json), id);
    } catch {
        return null;
    }
    if (!arte) return null;
    return {
        id, tipo: TIPO_ARTE, piso: null,
        nombre: arte.nombre,
        categoria: normalizarCategoria(datos.categoria) ?? categoriaPorDefecto(arte),
        json: JSON.stringify(arte),
        campana: normalizarCampana(datos.campana),
        ocultaEn: normalizarOcultaEn(datos.ocultaEn)
    };
}

const almacen = crearAlmacenPaginado({ clave: "fichaSAO.compendioObjetos", cargarEntrada,
    camposTexto: ["piso", "json", "oculto", "tipo", "categoria", "campana", "ocultaEn"] });

/* Copia del compendio del máster de la sala (la que ven los jugadores) ____________
 * "fichaSAO.objetosComunesSala" = { dueno, actualizado, entradas, meta }. Solo lectura: se sustituye entera al leer la
 * nube, y solo si el índice dice que ha cambiado (actualizado). */
const CLAVE_SALA = "fichaSAO.objetosComunesSala";
let copiaSala = null;

function leerCopiaSala() {
    if (copiaSala) return copiaSala;
    try { copiaSala = JSON.parse(localStorage.getItem(CLAVE_SALA)); } catch { copiaSala = null; }
    if (!copiaSala || typeof copiaSala !== "object" || !Array.isArray(copiaSala.entradas)) copiaSala = { dueno: null, actualizado: null, entradas: [] };
    copiaSala.entradas = copiaSala.entradas.map(cargarEntrada).filter(Boolean);
    copiaSala.meta = normalizarMeta(copiaSala.meta);
    return copiaSala;
}

/** De quién es la copia de la sala y de cuándo: { dueno, actualizado } */
export function infoSala() {
    const { dueno, actualizado, entradas } = leerCopiaSala();
    return { dueno, actualizado, entradas: entradas.length };
}

/** Meta (campañas y artes fijas ocultas) del compendio de la sala */
export const metaSala = () => leerCopiaSala().meta;

/** Sustituye la copia de la sala por la de la nube ({ actualizado, paginas: [texto], meta: texto|null }, o null si no tiene) */
export function guardarCopiaSala(dueno, nube) {
    const entradas = [];
    (nube?.paginas ?? []).forEach(texto => {
        let lista = [];
        try { lista = JSON.parse(texto); } catch { lista = []; }
        (Array.isArray(lista) ? lista : []).forEach(datos => {
            const e = cargarEntrada(datos);
            if (e) entradas.push(e);
        });
    });
    let meta = null;
    try { meta = typeof nube?.meta === "string" ? JSON.parse(nube.meta) : null; } catch { meta = null; }
    copiaSala = { dueno, actualizado: nube ? Number(nube.actualizado) || 0 : 0, entradas, meta: normalizarMeta(meta) };
    try { localStorage.setItem(CLAVE_SALA, JSON.stringify(copiaSala)); } catch (error) { console.warn("No cabe la copia de los objetos comunes:", error); }
}

/* Lectura _________________________________________________________________________ */

const todasDe = (fuente) => (fuente === "sala" ? leerCopiaSala().entradas : almacen.entradas());
const entradasDe = (fuente) => todasDe(fuente).filter(e => !esArte(e));
const artesDe = (fuente) => todasDe(fuente).filter(esArte);

/**
 * Entradas (con el objeto ya cargado), por categoría, piso (sin piso al final) y nombre.
 * fuente: "propio" (el compendio de este navegador, el del máster) o "sala" (la copia del de la sala).
 * campana: solo las que se ven en esa campaña (campanas.visibleEn); undefined = todas.
 */
export function listar(fuente = "propio", campana = undefined) {
    return entradasDe(fuente)
        .filter(e => campana === undefined || visibleEn(e, campana))
        .map(({ id, piso, oculto, nombre, categoria, json, campana: suya, ocultaEn }) =>
            ({ id, piso, oculto: Boolean(oculto), nombre, categoria, campana: suya, ocultaEn, objeto: JSON.parse(json) }))
        .sort((a, b) => ORDEN_CATEGORIAS.indexOf(a.categoria) - ORDEN_CATEGORIAS.indexOf(b.categoria)
            || (a.piso ?? Infinity) - (b.piso ?? Infinity) || a.nombre.localeCompare(b.nombre));
}

export const existe = (id) => almacen.existe(id);
/** Entrada tal cual (objeto o arte), sin cargar: { id, tipo, campana, ocultaEn, … } o null */
export const entradaDe = (id) => almacen.porId(id) ?? null;

/** Copia del objeto de una entrada (lista para dar o editar), o null */
export function objetoDe(id, fuente = "propio") {
    const entrada = entradasDe(fuente).find(e => e.id === id);
    return entrada ? cargarObjeto(JSON.parse(entrada.json)) : null;
}

/** Id de una entrada con ese nombre (sin distinguir mayúsculas), o null */
export function idPorNombre(nombre) {
    const buscado = String(nombre ?? "").trim().toLocaleLowerCase();
    return entradasDe("propio").find(e => e.nombre.trim().toLocaleLowerCase() === buscado)?.id ?? null;
}

export const info = () => almacen.info();
export const setDueno = (uid) => almacen.setDueno(uid);

/* Cambios ________________________________________________________________________ */

/** Añade un objeto. Devuelve el id, o null si el objeto no vale. */
export function anadirObjeto(objeto, piso = null, oculto = false, campana = campanaParaNuevo()) {
    const limpio = limpiarObjeto(objeto);
    return limpio ? almacen.anadir({ id: nuevoIdEntrada(), piso: normalizarPiso(piso), oculto: oculto === true, json: JSON.stringify(limpio), campana })?.id ?? null : null;
}

/** Cambia el objeto de una entrada (y su piso y si está oculto, si se pasan). Devuelve true si se ha guardado. */
export function guardarObjeto(id, objeto, piso = almacen.porId(id)?.piso ?? null, oculto = almacen.porId(id)?.oculto ?? false) {
    const limpio = limpiarObjeto(objeto);
    return Boolean(limpio && almacen.sustituir(id, { piso: normalizarPiso(piso), oculto: oculto === true, json: JSON.stringify(limpio) }));
}

/** Cambia solo el piso de una entrada */
export function cambiarPiso(id, piso) {
    const entrada = almacen.porId(id);
    return Boolean(entrada && almacen.sustituir(id, { piso: normalizarPiso(piso), oculto: entrada.oculto === true, json: entrada.json }));
}

/** Oculta o muestra una entrada a los jugadores */
export function cambiarOculto(id, oculto) {
    const entrada = almacen.porId(id);
    return Boolean(entrada && almacen.sustituir(id, { piso: entrada.piso, oculto: oculto === true, json: entrada.json }));
}

/** ¿Está oculta a los jugadores la entrada? */
export const estaOculto = (id) => almacen.porId(id)?.oculto === true;

/** Copia una entrada (nombre con "(copia)"). Devuelve el id nuevo. */
export function duplicarObjeto(id) {
    const entrada = almacen.porId(id);
    if (!entrada) return null;
    const objeto = JSON.parse(entrada.json);
    objeto.nombre = `${objeto.nombre} (copia)`.slice(0, 60);
    if (objeto.equipo) objeto.equipo.nombre = objeto.nombre;
    return anadirObjeto(objeto, entrada.piso, entrada.oculto === true, entrada.campana ?? campanaParaNuevo());
}

export const borrarObjeto = (id) => almacen.borrar(id);
/** Borra una entrada, objeto o arte */
export const borrarEntrada = (id) => almacen.borrar(id);

/* Campañas __________________________________________________________________________ */

/** Pasa una entrada (objeto o arte) a otra campaña; ocultaEn solo cuenta en General */
export const cambiarCampana = (id, campana, ocultaEn = undefined) =>
    Boolean(almacen.porId(id) && almacen.sustituir(id, { campana, ocultaEn: campana === GENERAL ? ocultaEn : undefined }));

/** Las entradas de antes de las campañas pasan a esa campaña. Devuelve cuántas */
export function migrarSinCampana(campana) {
    const sin = almacen.entradas().filter(e => !e.campana);
    sin.forEach(e => almacen.sustituir(e.id, { campana }));
    return sin.length;
}

/** Meta propio (campañas y artes fijas ocultas), normalizado */
export const metaPropio = () => normalizarMeta(almacen.meta());
/** Cambia el meta propio (se sube con el resto de cambios) */
export const setMetaPropio = (meta) => almacen.setMeta(normalizarMeta(meta));

/* Artes de la biblioteca _____________________________________________________________ */

/**
 * Artes del máster: [{ id, nombre, categoria, campana, ocultaEn, arte }] por nombre.
 * fuente "propio" o "sala"; campana como en listar.
 */
export function listarArtes(fuente = "propio", campana = undefined) {
    return artesDe(fuente)
        .filter(e => campana === undefined || visibleEn(e, campana))
        .map(({ id, nombre, categoria, campana: suya, ocultaEn, json }) =>
            ({ id, nombre, categoria, campana: suya, ocultaEn, arte: { ...JSON.parse(json), id } }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Copia del arte de una entrada (con su id = id de la entrada), o null */
export function arteDe(id, fuente = "propio") {
    const entrada = artesDe(fuente).find(e => e.id === id);
    return entrada ? cargarArte({ ...JSON.parse(entrada.json), id }) : null;
}

/** Id del arte con ese nombre (sin distinguir mayúsculas) visible en la campaña (undefined = cualquiera), o null */
export function idArtePorNombre(nombre, campana = undefined) {
    const buscado = String(nombre ?? "").trim().toLocaleLowerCase();
    return artesDe("propio").find(e => e.nombre.trim().toLocaleLowerCase() === buscado
        && (campana === undefined || visibleEn(e, campana)))?.id ?? null;
}

/** Añade un arte. id: el que tenga que conservar (al pasar un arte del catálogo de la sala), si está libre.
 *  Devuelve el id, o null si no vale (las oníricas no) */
export function anadirArte(arte, { categoria = null, campana = campanaParaNuevo(), id = null } = {}) {
    const idFinal = id && /^[a-z0-9-]+$/.test(id) && !almacen.existe(id) ? id : nuevoIdArteBiblioteca();
    const limpia = limpiarArte(arte, idFinal);
    if (!limpia) return null;
    return almacen.anadir({ id: idFinal, tipo: TIPO_ARTE, json: JSON.stringify(limpia),
        categoria: normalizarCategoria(categoria) ?? categoriaPorDefecto(limpia), campana })?.id ?? null;
}

/** Cambia el arte de una entrada (y su categoría, si se pasa). Devuelve true si se ha guardado */
export function guardarArte(id, arte, { categoria = undefined } = {}) {
    const entrada = almacen.porId(id);
    if (!esArte(entrada)) return false;
    const limpia = limpiarArte(arte, id);
    if (!limpia) return false;
    const cambios = { tipo: TIPO_ARTE, json: JSON.stringify(limpia) };
    if (categoria !== undefined) cambios.categoria = normalizarCategoria(categoria) ?? categoriaPorDefecto(limpia);
    return Boolean(almacen.sustituir(id, cambios));
}

/** Copia un arte (nombre con "(copia)" si va a la misma campaña). Devuelve el id nuevo */
export function duplicarArte(id, campana = undefined) {
    const entrada = almacen.porId(id);
    if (!esArte(entrada)) return null;
    const arte = JSON.parse(entrada.json);
    const destino = campana ?? entrada.campana ?? campanaParaNuevo();
    if (destino === (entrada.campana ?? campanaParaNuevo())) arte.nombre = `${arte.nombre} (copia)`.slice(0, 80);
    return anadirArte(arte, { categoria: entrada.categoria, campana: destino });
}

/* Nube ______________________________________________________________________________ */

export const cambiosParaSubir = () => almacen.cambiosParaSubir();
export const marcarSubido = (actualizado) => almacen.marcarSubido(actualizado);
export const marcarTodoCambiado = () => almacen.marcarTodoCambiado();
export const cargarDeNube = (datos) => almacen.cargarDeNube(datos);
export const setTamanoMaxPagina = (tamano) => almacen.setTamanoMaxPagina(tamano);

/* Exportar / importar ______________________________________________________________ */

/** Texto del fichero de exportación: todas las páginas a la vez */
export function exportar() {
    return JSON.stringify({ tipo: TIPO_EXPORTAR, version: VERSION_EXPORTAR, paginas: almacen.paginasParaExportar() });
}

/** Entradas válidas de un fichero exportado ({ id, piso, oculto, json }[]) */
export function leerImportacion(datos) {
    if (datos?.tipo !== TIPO_EXPORTAR || !Array.isArray(datos.paginas)) return [];
    return datos.paginas.flat().map(cargarEntrada).filter(Boolean).map(almacen.texto);
}

/** Añade las entradas importadas (con id nuevo si ya hay una con el suyo) y reparte las páginas */
export const importar = (lista) => almacen.importar(lista, nuevoIdEntrada);

/** Todos los objetos (no las artes) reducidos a lo que se guarda (importar / exportar del máster):
 *  [{ id, piso, oculto, json, campana, ocultaEn }] */
export const entradasExportar = () => entradasDe("propio").map(almacen.texto);
