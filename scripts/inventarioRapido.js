// scripts/inventarioRapido.js
// Inventario rápido del máster: reglas sin DOM (la ventana está en interfazInventarioRapido.js).
// - Cada panel de personaje es un borrador (un PJ cargado de su JSON); el panel compartido ("comun") guarda los objetos
//   comunes y el catálogo de artes con los cambios pendientes. Nada se guarda hasta pulsar Aceptar.
// - Un hueco se nombra con una dirección { panel, zona, indice?, ranura?, id? }. Zonas de un personaje: equipo (ranura:
//   manoDerecha, manoIzquierda, equipoArmadura, accesorio-N o parte:<id>), cinturon (ranura del accesorio + indice),
//   inventario, baul, clave, memoria, sinEquipar, oniricas y artesNpc (indice; el que es igual al largo es el hueco
//   vacío o «+»). Del panel compartido: comunes y catalogo (id de la entrada o null para la lista).
// - soltar() prueba antes el movimiento en copias de los paneles que toca (motivoSoltar): así la parte real puede
//   cambiar cosas y fallar a medias sin dejar nada roto. Se ignoran zona y acciones.

import PJ from "./PJ.js";
import {
    MAX_PILA_INVENTARIO, TIPOS_CINTURON, mismoObjeto, cargarObjeto, cargarEquipo, cargarBaul, cargarObjetosClave,
    capacidadInventario, ajustarInventario, cristalConElemento, categoriaEquipo, ranurasAccesorio, accesorioVacio,
    equipoEnRanura, equipoDeObjeto, objetoDeRanura, vaciarRanura, motivoNoQuitar, quitarParaEquipar, nombreEquipo
} from "./objetos.js";
import {
    cargarArte, cargarArtes, copiarDelCatalogo, nuevoIdArte, motivoRequisitos, ranurasLibres, puedeTenerOniricas,
    ajustarMemoriaArtes, categoriaPorDefecto
} from "./artes.js";
import { categoriaObjeto } from "./compendioObjetos.js";
import { parteNpc, PARTES_MANO } from "./npc.js";
import { pisoDeNivel } from "./pisos.js";
import Equipamiento, { TIPOS_DOS_MANOS, TIPO_ACCESORIO } from "./equipamiento.js";

export const MAX_PANELES = 6;
/* Tope de − / + en el baúl (no tiene pila máxima) */
export const MAX_CANTIDAD_BAUL = 999;
export const ZONAS_ARTE = ["memoria", "sinEquipar", "oniricas", "artesNpc"];
const ZONAS_LISTA = ["inventario", "baul", "cinturon"];

/* Apartados de la ficha que se sustituyen al guardar (solo los tocados) */
export const CAMPOS_VALORES = ["vida", "puntosArte", "cor", "experiencia", "nivel", "desbloqueosArteExtra", "puntosEgo", "alertaSistema", "notoriedad"];

class Motivo extends Error {}
const no = (texto) => { throw new Motivo(texto); };
const sinTildes = (valor) => String(valor ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const copiarObjeto = (objeto, cantidad = objeto.cantidad) => ({ ...cargarObjeto(JSON.parse(JSON.stringify(objeto))), cantidad });

/* Estado ______________________________________________________________________ */

/** PJ a partir de su JSON (texto u objeto) */
export function pjDeJson(json) {
    const pj = new PJ();
    pj.cargarJSON(typeof json === "string" ? JSON.parse(json) : json);
    return pj;
}

/**
 * Estado vacío. comun: { objetos: [{ id, piso, oculto, nombre, categoria, objeto }], artes: [{ id, origen: "sala" |
 * "base", categoria, arte, entrada? }], haySala } (lo rellena la interfaz al abrir).
 */
export function crearEstado() {
    return { paneles: [], comun: null, deshacer: [], contador: 0, version: 0 };
}

/**
 * Panel de personaje. fuente: "ficha" | "master" | "plantilla" | "jugador"; ref: id para guardar; bloqueo: motivo
 * por el que no se puede cambiar (jugador desconectado...), o null. El JSON original sirve para saber qué se ha tocado.
 */
export function anadirPanelPersonaje(estado, { clave, fuente, ref, nombre, json, bloqueo = null, extra = {} }) {
    const texto = typeof json === "string" ? json : JSON.stringify(json);
    const pj = pjDeJson(texto);
    const panel = { clave, tipo: "pj", fuente, ref, nombre: nombre || pj.nombre || "Sin nombre", pj, original: pj.toJSONString(), bloqueo, ...extra };
    estado.paneles.push(panel);
    return panel;
}

/** Panel compartido (objetos comunes y catálogo de artes) */
export function ponerComun(estado, { objetos = [], artes = [], haySala = false } = {}) {
    estado.comun = {
        objetos: objetos.map(e => ({ ...e, objeto: cargarObjeto(e.objeto) })).filter(e => e.objeto),
        artes: artes.map(e => ({ ...e, arte: cargarArte(e.arte) })),
        haySala: Boolean(haySala),
        cambiosObjetos: [],   // { accion: "anadir" | "sustituir" | "oculto", id, objeto?, piso?, oculto }
        cambiosArtes: []      // { arte, categoria, sustituir: entrada | null }
    };
}

export const quitarPanel = (estado, clave) => { estado.paneles = estado.paneles.filter(p => p.clave !== clave); };
export const panelDe = (estado, clave) => estado.paneles.find(p => p.clave === clave) ?? null;

/** Piso de un personaje para los objetos comunes que salen de él */
export const pisoDe = (pj) => (pj.esNpc ? pj.npc?.piso ?? null : pisoDeNivel(pj.nivel));

/* Deshacer: copia de todo antes de cada cambio (hasta el último guardado) */
function instantanea(estado) {
    return JSON.stringify({
        paneles: estado.paneles.map(p => [p.clave, p.pj.toJSONString()]),
        comun: estado.comun ? JSON.stringify(estado.comun) : null
    });
}

export function guardarParaDeshacer(estado) {
    estado.version++;
    estado.deshacer.push(instantanea(estado));
    if (estado.deshacer.length > 100) estado.deshacer.shift();
}

export const puedeDeshacer = (estado) => estado.deshacer.length > 0;

export function deshacer(estado) {
    const copia = estado.deshacer.pop();
    if (!copia) return false;
    estado.version++;
    const { paneles, comun } = JSON.parse(copia);
    for (const [clave, json] of paneles) {
        const panel = panelDe(estado, clave);
        if (panel) panel.pj = pjDeJson(json);
    }
    if (comun) estado.comun = JSON.parse(comun);
    for (const entrada of estado.comun?.objetos ?? []) entrada.objeto = cargarObjeto(entrada.objeto);
    for (const entrada of estado.comun?.artes ?? []) entrada.arte = cargarArte(entrada.arte);
    return true;
}

/* JSON de cada panel mientras no cambie nada (estado.version): resaltar los destinos prueba muchos a la vez */
const cacheJson = new WeakMap();
function jsonDePanel(estado, panel) {
    const guardado = cacheJson.get(panel);
    if (guardado?.version === estado.version && guardado.pj === panel.pj) return guardado.json;
    const json = JSON.parse(panel.pj.toJSONString());
    cacheJson.set(panel, { version: estado.version, pj: panel.pj, json });
    return json;
}

/* Copia de los paneles que toca un movimiento, para probarlo sin cambiar nada */
function copiaPara(estado, claves) {
    return {
        ...estado,
        deshacer: [],
        paneles: estado.paneles.map(p => (claves.includes(p.clave) ? { ...p, pj: pjDeJson(structuredClone(jsonDePanel(estado, p))) } : p)),
        comun: estado.comun && claves.includes("comun") ? JSON.parse(JSON.stringify(estado.comun)) : estado.comun
    };
}

/* Qué hay en un hueco ____________________________________________________________ */

const esPanelPj = (panel) => panel?.tipo === "pj";

function panelEditable(estado, clave) {
    if (clave === "comun") return estado.comun ?? no("No hay objetos comunes.");
    const panel = panelDe(estado, clave) ?? no("Ese panel ya no está abierto.");
    if (panel.bloqueo) no(panel.bloqueo);
    return panel;
}

/* Lista de una zona de objetos de un personaje: { lista, maxPila, fija, limite, admite(objeto) → motivo } */
function zonaObjetos(pj, dir) {
    switch (dir.zona) {
        case "inventario":
            return {
                lista: pj.inventario, maxPila: MAX_PILA_INVENTARIO, fija: true,
                limite: pj.esNpc ? Infinity : capacidadInventario(pj),
                admite: (o) => (cristalConElemento(o) ? "Un cristal elemental con elemento no puede ir al inventario." : null)
            };
        case "baul":
            if (pj.esNpc) no("Los NPC no tienen baúl.");
            return { lista: pj.baul, maxPila: Infinity, fija: false, limite: Infinity, admite: () => null };
        case "cinturon": {
            const lista = equipoEnRanura(pj, dir.ranura)?.cinturon?.objetos ?? no("Ese cinturón ya no está puesto.");
            return {
                lista, maxPila: 1, fija: true, limite: lista.length,
                admite: (o) => (TIPOS_CINTURON.includes(o.tipo) ? null : "En el cinturón solo caben pociones, cristales y armas arrojadizas.")
            };
        }
        default:
            return no("Ahí no van objetos.");
    }
}

const pilaDe = (zona, objeto) => (objeto.tipo === "equipo" ? 1 : zona.maxPila);

/** Objeto que hay en un hueco de objetos (o equipo como objeto), o null */
export function objetoEnHueco(estado, dir) {
    if (dir.zona === "comunes") return estado.comun?.objetos.find(e => e.id === dir.id)?.objeto ?? null;
    const panel = panelDe(estado, dir.panel);
    if (!esPanelPj(panel)) return null;
    const pj = panel.pj;
    if (dir.zona === "equipo") return equipoPuesto(pj, dir.ranura) ? objetoDeEquipo(pj, dir.ranura) : null;
    if (dir.zona === "clave") return pj.objetosClave[dir.indice] ?? null;
    if (!ZONAS_LISTA.includes(dir.zona)) return null;
    try { return zonaObjetos(pj, dir).lista[dir.indice] ?? null; } catch { return null; }
}

/** Arte que hay en un hueco de artes, o null */
export function arteEnHueco(estado, dir) {
    if (dir.zona === "catalogo") return estado.comun?.artes.find(e => e.id === dir.id)?.arte ?? null;
    const panel = panelDe(estado, dir.panel);
    return esPanelPj(panel) ? artesDeZona(panel.pj, dir.zona)[dir.indice] ?? null : null;
}

/** Artes de una zona, en su orden */
export function artesDeZona(pj, zona) {
    const artes = pj.artes ?? [];
    switch (zona) {
        case "memoria": return artes.filter(a => a.equipada && !a.onirica);
        case "sinEquipar": return artes.filter(a => !a.equipada && !a.onirica);
        case "oniricas": return artes.filter(a => a.onirica);
        case "artesNpc": return artes;
        default: return [];
    }
}

/* Equipo puesto en una ranura (también las partes de un NPC: "parte:<id>") */
export function equipoPuesto(pj, ranura) {
    if (ranura?.startsWith("parte:")) {
        const equipo = parteNpc(pj, ranura.slice(6))?.equipo;
        return equipo?.tipo ? equipo : null;
    }
    const equipo = equipoEnRanura(pj, ranura);
    if (!equipo) return null;
    return ranura.startsWith("accesorio-") ? (accesorioVacio(equipo) ? null : equipo) : (equipo.tipo ? equipo : null);
}

function objetoDeEquipo(pj, ranura) {
    if (!ranura.startsWith("parte:")) return objetoDeRanura(pj, ranura);
    const equipo = equipoPuesto(pj, ranura);
    const datos = JSON.parse(JSON.stringify(equipo));
    datos.enUso = false;
    return cargarObjeto({ tipo: "equipo", nombre: nombreEquipo(equipo), descripcion: equipo.descripcion || "", cantidad: 1, equipo: datos });
}

/** Ranuras de equipo de un personaje, en orden: manos (o partes), armadura y accesorios (los NPC, con uno libre) */
export function ranurasEquipo(pj) {
    const ranuras = ["manoDerecha", "manoIzquierda"];
    if (pj.esNpc) {
        for (const parte of pj.npc?.partes ?? []) if (!PARTES_MANO[parte.id]) ranuras.push(`parte:${parte.id}`);
    }
    ranuras.push("equipoArmadura");
    for (let i = 0; i < ranurasAccesorio(pj); i++) ranuras.push(`accesorio-${i}`);
    return ranuras;
}

/* Equipo: quitar y poner ________________________________________________________ */

function quitarEquipo(pj, ranura) {
    const equipo = equipoPuesto(pj, ranura) ?? no("No hay nada puesto ahí.");
    if (equipo.cinturon?.objetos.some(Boolean)) no(`Vacía antes el cinturón de ${nombreEquipo(equipo)}.`);
    if (!ranura.startsWith("parte:")) {
        const motivo = motivoNoQuitar(pj, ranura);
        if (motivo) no(motivo);
    }
    const objeto = objetoDeEquipo(pj, ranura);
    if (ranura.startsWith("parte:")) parteNpc(pj, ranura.slice(6)).equipo = null;
    else vaciarRanura(pj, ranura);
    return objeto;
}

/* Pone el objeto de equipo en la ranura vacía; no quita nada más (si haría falta, no deja) */
function ponerEquipo(pj, objeto, ranura) {
    if (objeto?.tipo !== "equipo") no("Ahí solo va equipo.");
    const equipo = equipoDeObjeto(objeto);
    const categoria = categoriaEquipo(equipo.tipo);
    if (ranura.startsWith("parte:")) {
        if (categoria !== "mano") no("En esa parte solo van armas, escudos o reliquias.");
        const parte = parteNpc(pj, ranura.slice(6)) ?? no("Esa parte ya no existe.");
        parte.equipo = equipo;
        return;
    }
    const esperada = ranura === "equipoArmadura" ? "armadura" : ranura.startsWith("accesorio-") ? "accesorio" : "mano";
    if (categoria !== esperada) no({ mano: "En las manos van armas, escudos o reliquias.", armadura: "Ahí solo va una armadura.", accesorio: "Ahí solo van accesorios." }[esperada]);
    const r = quitarParaEquipar(pj, equipo, ranura);
    if (r.motivo) no(r.motivo);
    const otras = r.quitar.filter(x => x !== r.ranura);
    if (otras.length) {
        if (categoria === "armadura") no("Con esta armadura no caben todos los accesorios: quita antes los que sobran.");
        no(TIPOS_DOS_MANOS.includes(equipo.tipo) ? "Un arma a dos manos necesita la otra mano vacía."
            : TIPOS_DOS_MANOS.includes(pj[ranura === "manoDerecha" ? "manoIzquierda" : "manoDerecha"]?.tipo) ? "La otra mano lleva un arma a dos manos."
                : "No se puede llevar con lo que hay en la otra mano.");
    }
    if (categoria === "accesorio") {
        const i = Number(ranura.slice("accesorio-".length));
        for (let k = pj.accesorios.length; k < i; k++) pj.accesorios[k] = new Equipamiento("", "", TIPO_ACCESORIO);
        pj.accesorios[i] = equipo;
    } else {
        pj[r.ranura] = equipo;
    }
}

/* Mete un objeto en el inventario y, lo que no quepa, en el baúl (los NPC no tienen límite). Si no cabe, no deja. */
function guardarEnPersonaje(pj, objeto) {
    const zona = zonaObjetos(pj, { zona: "inventario" });
    let resto = zona.admite(objeto) ? objeto.cantidad : meterDonde(zona, objeto, objeto.cantidad);
    if (resto > 0 && !pj.esNpc) {
        pj.baul.push(copiarObjeto(objeto, resto));
        resto = 0;
    }
    if (resto > 0) no(`No hay sitio para ${objeto.nombre}.`);
}

/* Listas de objetos _____________________________________________________________ */

/* Mete n unidades donde quepan en la zona (pilas iguales y huecos libres). Devuelve las que no caben. */
function meterDonde(zona, objeto, n) {
    const pila = pilaDe(zona, objeto);
    let resto = n;
    zona.lista.forEach((item, i) => {
        if (resto > 0 && i < zona.limite && item && mismoObjeto(item, objeto) && item.cantidad < pila) {
            const k = Math.min(pila - item.cantidad, resto);
            item.cantidad += k;
            resto -= k;
        }
    });
    while (resto > 0) {
        let i = zona.lista.findIndex((hueco, k) => k < zona.limite && !hueco);
        if (i < 0 && (!zona.fija || zona.limite === Infinity)) i = zona.lista.length;
        if (i < 0) break;
        const k = Math.min(pila, resto);
        zona.lista[i] = copiarObjeto(objeto, k);
        resto -= k;
    }
    return resto;
}

/* Quita n unidades del hueco: el hueco fijo queda vacío; la fila del baúl desaparece */
function sacarDeLista(zona, indice, n) {
    const item = zona.lista[indice];
    item.cantidad -= n;
    if (item.cantidad > 0) return;
    if (zona.fija) zona.lista[indice] = null;
    else zona.lista.splice(indice, 1);
}

/* Origen de un objeto: qué se mueve y cómo quitarlo o devolver algo a su sitio */
function origenObjeto(estado, dir, modo) {
    if (dir.zona === "comunes") {
        const entrada = estado.comun?.objetos.find(e => e.id === dir.id) ?? no("Ese objeto común ya no está.");
        const objeto = entrada.objeto;
        const n = objeto.tipo === "equipo" ? 1 : modo.pila ? MAX_PILA_INVENTARIO : 1;
        return { objeto: copiarObjeto(objeto, n), cantidad: n, entera: true, infinito: true, quitar() {}, devolver: null };
    }
    const panel = panelDe(estado, dir.panel) ?? no("Ese panel ya no está abierto.");
    const pj = panel.pj;
    if (dir.zona === "equipo") {
        const objeto = equipoPuesto(pj, dir.ranura) ? objetoDeEquipo(pj, dir.ranura) : no("No hay nada puesto ahí.");
        return {
            objeto, cantidad: 1, entera: true, pj,
            quitar() { panelEditable(estado, dir.panel); quitarEquipo(pj, dir.ranura); },
            devolver(otro) { ponerEquipo(pj, otro, dir.ranura); }
        };
    }
    const zona = zonaObjetos(pj, dir);
    const item = zona.lista[dir.indice] ?? no("No hay nada en ese hueco.");
    const n = modo.pila ? item.cantidad : 1;
    return {
        objeto: copiarObjeto(item, n), cantidad: n, entera: n === item.cantidad, pj, zona,
        quitar(cuantas = n) { panelEditable(estado, dir.panel); sacarDeLista(zona, dir.indice, cuantas); },
        devolver(otro) {
            const motivo = zona.admite(otro);
            if (motivo) no(motivo);
            if (otro.cantidad > pilaDe(zona, otro)) no(`${otro.nombre} no cabe en ese hueco.`);
            if (zona.fija) zona.lista[dir.indice] = otro;
            else zona.lista.splice(dir.indice, 0, otro);
        }
    };
}

/* Objeto (o equipo) soltado en un hueco de objetos o de equipo de un personaje */
function soltarObjeto(estado, origen, destino, modo) {
    const desde = origenObjeto(estado, origen, modo);
    const panel = panelEditable(estado, destino.panel);
    if (!esPanelPj(panel)) no("Ahí no van objetos.");
    const pj = panel.pj;
    const mismo = (a, b) => a.panel === b.panel && a.zona === b.zona && a.indice === b.indice && a.ranura === b.ranura;
    if (mismo(origen, destino)) no("Es el mismo hueco.");

    if (destino.zona === "equipo") {
        if (desde.objeto.tipo !== "equipo") no("Ahí solo va equipo.");
        desde.quitar();
        const desplazado = equipoPuesto(pj, destino.ranura) ? quitarEquipo(pj, destino.ranura) : null;
        ponerEquipo(pj, desde.objeto, destino.ranura);
        if (desplazado) {
            if (modo.dar || desde.infinito || !desde.devolver) guardarEnPersonaje(pj, desplazado);
            else desde.devolver(desplazado);
        }
        return;
    }

    const zona = zonaObjetos(pj, destino);
    const motivo = zona.admite(desde.objeto);
    if (motivo) no(motivo);
    const indice = destino.indice;
    if (zona.fija && indice >= zona.limite) no("Ese hueco está por encima de la capacidad.");
    const actual = zona.lista[indice] ?? null;
    const pila = pilaDe(zona, desde.objeto);

    // Hueco vacío (o «+» del baúl): va lo que cabe
    if (!actual) {
        const n = Math.min(pila, desde.cantidad);
        quitarParcial(desde, n);
        if (zona.fija) zona.lista[indice] = copiarObjeto(desde.objeto, n);
        else zona.lista.splice(Math.min(indice, zona.lista.length), 0, copiarObjeto(desde.objeto, n));
        return;
    }
    // Misma pila: se suma lo que quepa
    if (mismoObjeto(actual, desde.objeto)) {
        const n = Math.min(pila - actual.cantidad, desde.cantidad);
        if (n <= 0) no("Esa pila está llena.");
        quitarParcial(desde, n);
        actual.cantidad += n;
        return;
    }
    // Pila entera sobre otro objeto: se intercambian (desde objetos comunes no hay a dónde devolverlo)
    if (desde.entera && !desde.infinito) {
        const otro = copiarObjeto(actual);
        zona.lista[indice] = copiarObjeto(desde.objeto);
        desde.quitar();
        desde.devolver(otro);
        return;
    }
    // Una unidad (o desde objetos comunes): al primer hueco libre de esa zona
    const resto = meterDonde(zona, desde.objeto, desde.cantidad);
    if (resto === desde.cantidad) no("No queda ningún hueco libre ahí.");
    quitarParcial(desde, desde.cantidad - resto);
}

/* Quita del origen n unidades (menos que las que se querían mover si no cabe todo) */
function quitarParcial(desde, n) {
    if (!desde.infinito) desde.quitar(n);
}

/* Objeto soltado en los objetos comunes: se copia (oculto, con el piso de quien lo tenía) */
function soltarEnComunes(estado, origen, modo) {
    const comun = panelEditable(estado, "comun");
    if (origen.zona === "comunes") no("Ya está en los objetos comunes.");
    const objeto = objetoEnHueco(estado, origen) ?? no("No hay nada que copiar.");
    if (origen.zona === "clave") no("Los objetos clave no van a los objetos comunes.");
    const panel = panelDe(estado, origen.panel);
    const repetido = comun.objetos.find(e => sinTildes(e.nombre) === sinTildes(objeto.nombre));
    if (repetido && modo.sustituir === undefined) return { pregunta: `Ya hay un objeto común llamado ${objeto.nombre}. ¿Sustituirlo?` };
    if (repetido && !modo.sustituir) no("Se deja como estaba.");
    const limpio = { ...copiarObjeto(objeto, 1) };
    if (limpio.equipo) {
        limpio.equipo.pocionAplicada = null;
        limpio.equipo.enUso = false;
        if (limpio.equipo.cinturon) limpio.equipo.cinturon.objetos = limpio.equipo.cinturon.objetos.map(() => null);
    }
    const piso = pisoDe(panel.pj);
    if (repetido) {
        Object.assign(repetido, { objeto: limpio, nombre: limpio.nombre, categoria: categoriaObjeto(limpio), piso, oculto: true });
        // Uno nuevo de esta misma vez: se cambia lo pendiente (no se añade dos veces)
        const pendiente = comun.cambiosObjetos.find(c => c.id === repetido.id && c.accion === "anadir");
        if (pendiente) Object.assign(pendiente, { objeto: limpio, piso, oculto: true });
        else comun.cambiosObjetos.push({ accion: "sustituir", id: repetido.id, objeto: limpio, piso, oculto: true });
    } else {
        const id = `nuevo-${++estado.contador}`;
        comun.objetos.push({ id, piso, oculto: true, nombre: limpio.nombre, categoria: categoriaObjeto(limpio), objeto: limpio });
        comun.cambiosObjetos.push({ accion: "anadir", id, objeto: limpio, piso, oculto: true });
    }
    return null;
}

/* Objetos clave _____________________________________________________________ */

function soltarClave(estado, origen, destino) {
    const desde = panelEditable(estado, origen.panel);
    const hacia = panelEditable(estado, destino.panel);
    if (hacia.pj.esNpc || desde.pj.esNpc) no("Los NPC no tienen objetos clave.");
    const objeto = desde.pj.objetosClave[origen.indice] ?? no("No hay nada en ese hueco.");
    desde.pj.objetosClave.splice(origen.indice, 1);
    let indice = Math.min(destino.indice, hacia.pj.objetosClave.length);
    if (desde === hacia && origen.indice < destino.indice) indice--;
    hacia.pj.objetosClave.splice(Math.max(0, indice), 0, objeto);
}

/* Artes _______________________________________________________________________ */

const mismaArte = (a, b) => (a.idCatalogo && a.idCatalogo === b.idCatalogo) || sinTildes(a.nombre) === sinTildes(b.nombre);

/* Pone el arte en la lista del personaje antes de `antes` (o al final) */
function insertarArte(pj, arte, antes) {
    const i = antes ? pj.artes.indexOf(antes) : -1;
    if (i < 0) pj.artes.push(arte);
    else pj.artes.splice(i, 0, arte);
}

/* Equipa en la memoria: si suelta encima de otra, esa pasa a sin equipar. Cuenta requisitos y memoria. */
function equiparEnMemoria(pj, arte, desplazada) {
    if (desplazada) desplazada.equipada = false;
    pj.calcularCaracteristicas();
    if (!pj.esNpc) {
        const requisitos = motivoRequisitos(pj, arte);
        if (requisitos) no(requisitos + ".");
        const libres = ranurasLibres(pj);
        if (arte.ranuras > libres) no(`No queda memoria de artes: ocupa ${arte.ranuras} y ${libres === 1 ? "queda 1 libre" : `quedan ${Math.max(0, libres)} libres`}.`);
    }
    arte.equipada = true;
}

function soltarArte(estado, origen, destino, modo) {
    if (destino.zona === "catalogo") return soltarEnCatalogo(estado, origen, modo);
    const hacia = panelEditable(estado, destino.panel);
    const pj = hacia.pj;
    const enDestino = artesDeZona(pj, destino.zona);
    const objetivo = enDestino[destino.indice] ?? null;

    let arte;
    if (origen.zona === "catalogo") {
        const entrada = estado.comun?.artes.find(e => e.id === origen.id) ?? no("Esa arte ya no está en el catálogo.");
        arte = copiarDelCatalogo(entrada.arte);
    } else {
        const desdePanel = panelDe(estado, origen.panel) ?? no("Ese panel ya no está abierto.");
        const original = artesDeZona(desdePanel.pj, origen.zona)[origen.indice] ?? no("No hay ninguna arte ahí.");
        if (desdePanel === hacia) return moverArteDentro(pj, original, origen, destino, objetivo);
        if (modo.dar) {
            panelEditable(estado, origen.panel);
            desdePanel.pj.artes = desdePanel.pj.artes.filter(a => a !== original);
            desdePanel.pj.calcularCaracteristicas();
            ajustarMemoriaArtes(desdePanel.pj);
            arte = cargarArte(JSON.parse(JSON.stringify(original)));
        } else {
            arte = cargarArte({ ...JSON.parse(JSON.stringify(original)), id: nuevoIdArte(original.idCatalogo || original.id) });
        }
    }
    if (pj.artes.some(a => mismaArte(a, arte))) no(`Ya tiene ${arte.nombre}.`);
    colocarArte(pj, arte, destino.zona, objetivo);
    pj.calcularCaracteristicas();
    return null;
}

/* Coloca un arte nueva en la zona de un personaje */
function colocarArte(pj, arte, zona, objetivo) {
    if (arte.onirica && !["oniricas", "artesNpc"].includes(zona)) no("Las habilidades oníricas solo van con las oníricas.");
    if (!arte.onirica && zona === "oniricas") no("Ahí solo van habilidades oníricas.");
    if (arte.onirica && !puedeTenerOniricas(pj)) no("Solo los personajes del Underworld pueden tener habilidades oníricas.");
    switch (zona) {
        case "sinEquipar":
            if (pj.esNpc) no("Los NPC llevan todas sus artes equipadas.");
            arte.equipada = false;
            insertarArte(pj, arte, objetivo);
            break;
        case "memoria":
            if (pj.esNpc) no("Los NPC llevan todas sus artes equipadas.");
            arte.equipada = false;
            insertarArte(pj, arte, objetivo);
            equiparEnMemoria(pj, arte, objetivo);
            break;
        case "oniricas":
        case "artesNpc":
            arte.equipada = true;
            insertarArte(pj, arte, objetivo);
            break;
        default:
            no("Ahí no van artes.");
    }
}

/* Mover un arte dentro del mismo personaje: ordenar, equipar o desequipar */
function moverArteDentro(pj, arte, origen, destino, objetivo) {
    if (arte === objetivo) no("Es el mismo hueco.");
    const oniricaOrigen = origen.zona === "oniricas";
    if (oniricaOrigen !== (destino.zona === "oniricas") && !pj.esNpc) no("Las habilidades oníricas solo van con las oníricas.");
    pj.artes = pj.artes.filter(a => a !== arte);
    if (origen.zona === destino.zona) {
        insertarArte(pj, arte, objetivo);
        return null;
    }
    if (destino.zona === "sinEquipar") {
        arte.equipada = false;
        insertarArte(pj, arte, objetivo);
    } else if (destino.zona === "memoria") {
        arte.equipada = false;
        insertarArte(pj, arte, objetivo);
        equiparEnMemoria(pj, arte, objetivo);
    } else {
        no("Ahí no se puede.");
    }
    pj.calcularCaracteristicas();
    return null;
}

/* Arte soltada en el catálogo: copia a la biblioteca del máster, en la campaña de la sala (repetida: pregunta si
   sustituir; una de un jugador se sustituye en la sala) */
function soltarEnCatalogo(estado, origen, modo) {
    const comun = panelEditable(estado, "comun");
    if (!comun.haySala) no("Entra en una sala para compartir artes en el catálogo.");
    if (origen.zona === "catalogo") no("Ya está en el catálogo.");
    const arte = arteEnHueco(estado, origen) ?? no("No hay ninguna arte ahí.");
    if (arte.onirica) no("Las habilidades oníricas no van al catálogo.");
    const repetida = comun.artes.find(e => e.origen === "sala" && sinTildes(e.arte.nombre) === sinTildes(arte.nombre));
    if (repetida && modo.sustituir === undefined) return { pregunta: `Ya hay un arte llamada ${arte.nombre} en el catálogo. ¿Sustituirla?` };
    if (repetida && !modo.sustituir) no("Se deja como estaba.");
    const limpia = cargarArte({ ...JSON.parse(JSON.stringify(arte)), equipada: false });
    const categoria = repetida?.categoria ?? categoriaPorDefecto(limpia);
    if (repetida) {
        repetida.arte = limpia;
        if (!repetida.id.startsWith("nuevo-")) comun.cambiosArtes.push({ arte: limpia, categoria, sustituir: repetida.entrada ?? null, id: repetida.id });
        else comun.cambiosArtes.forEach(c => { if (c.id === repetida.id) c.arte = limpia; });
    } else {
        const id = `nuevo-${++estado.contador}`;
        comun.artes.push({ id, origen: "sala", categoria, arte: limpia });
        comun.cambiosArtes.push({ arte: limpia, categoria, sustituir: null, id });
    }
    return null;
}

/* Soltar: lo que usa la interfaz ____________________________________________________ */

const esZonaArte = (zona) => ZONAS_ARTE.includes(zona) || zona === "catalogo";

/* Aplica el movimiento (puede fallar a medias: por eso se prueba antes en una copia) */
function aplicar(estado, origen, destino, modo) {
    if (destino.zona === "comunes") {
        if (esZonaArte(origen.zona)) no("Las artes van al catálogo.");
        return soltarEnComunes(estado, origen, modo);
    }
    if (esZonaArte(origen.zona) !== esZonaArte(destino.zona)) no(esZonaArte(origen.zona) ? "Las artes van con las artes." : "Ahí solo van artes.");
    if (esZonaArte(origen.zona)) return soltarArte(estado, origen, destino, modo);
    if ((origen.zona === "clave") !== (destino.zona === "clave")) no(origen.zona === "clave" ? "Los objetos clave van con los objetos clave." : "Ahí solo van objetos clave.");
    if (origen.zona === "clave") return soltarClave(estado, origen, destino);
    soltarObjeto(estado, origen, destino, modo);
    for (const clave of new Set([origen.panel, destino.panel])) {
        const panel = panelDe(estado, clave);
        if (esPanelPj(panel)) panel.pj.calcularCaracteristicas();
    }
    return null;
}

function ejecutar(estado, origen, destino, modo) {
    try {
        const resultado = aplicar(estado, origen, destino, modo);
        return resultado?.pregunta ? { ok: false, pregunta: resultado.pregunta } : { ok: true };
    } catch (error) {
        if (error instanceof Motivo) return { ok: false, motivo: error.message };
        throw error;
    }
}

/**
 * Por qué no se puede soltar ahí (texto), o null. modo = { pila, dar, sustituir }. Si haría falta preguntar
 * (nombre repetido en objetos comunes o en el catálogo), no es un motivo: devuelve null.
 */
export function motivoSoltar(estado, origen, destino, modo = {}) {
    // Del panel compartido solo se copia si se suelta en él (sacar de él no lo cambia)
    const claves = [origen.panel, destino.panel].filter(c => c && (c !== "comun" || destino.panel === "comun"));
    const prueba = ejecutar(copiaPara(estado, claves), origen, destino, { ...modo, sustituir: modo.sustituir ?? true });
    return prueba.ok ? null : prueba.motivo ?? null;
}

/** Suelta de verdad. Devuelve { ok, motivo?, pregunta? } (con pregunta, volver a llamar con modo.sustituir). */
export function soltar(estado, origen, destino, modo = {}) {
    const claves = [origen.panel, destino.panel, "comun"].filter(Boolean);
    const prueba = ejecutar(copiaPara(estado, claves), origen, destino, modo);
    if (!prueba.ok) return prueba;
    guardarParaDeshacer(estado);
    return ejecutar(estado, origen, destino, modo);
}

/* Cantidad, borrar y valores ___________________________________________________ */

/** Tope de − / + de un hueco de objetos */
export function topeCantidad(estado, dir) {
    const objeto = objetoEnHueco(estado, dir);
    if (!objeto || objeto.tipo === "equipo" || !["inventario", "baul"].includes(dir.zona)) return 1;
    return dir.zona === "baul" ? MAX_CANTIDAD_BAUL : MAX_PILA_INVENTARIO;
}

/** Suma o resta a la pila, sin bajar de 1 ni pasar del tope */
export function cambiarCantidad(estado, dir, delta) {
    const panel = panelDe(estado, dir.panel);
    if (!esPanelPj(panel) || panel.bloqueo) return false;
    const objeto = objetoEnHueco(estado, dir);
    if (!objeto) return false;
    const nueva = Math.max(1, Math.min(topeCantidad(estado, dir), objeto.cantidad + delta));
    if (nueva === objeto.cantidad) return false;
    guardarParaDeshacer(estado);
    objeto.cantidad = nueva;
    return true;
}

/** Quita lo que hay en el hueco (toda la pila, el equipo puesto, el objeto clave o el arte) */
export function borrar(estado, dir) {
    const panel = panelDe(estado, dir.panel);
    if (!esPanelPj(panel) || panel.bloqueo) return false;
    const pj = panel.pj;
    if (esZonaArte(dir.zona)) {
        const arte = arteEnHueco(estado, dir);
        if (!arte) return false;
        guardarParaDeshacer(estado);
        pj.artes = pj.artes.filter(a => a !== arte);
    } else if (dir.zona === "equipo") {
        if (!equipoPuesto(pj, dir.ranura)) return false;
        guardarParaDeshacer(estado);
        if (dir.ranura.startsWith("parte:")) parteNpc(pj, dir.ranura.slice(6)).equipo = null;
        else vaciarRanura(pj, dir.ranura);
    } else if (dir.zona === "clave") {
        if (!pj.objetosClave[dir.indice]) return false;
        guardarParaDeshacer(estado);
        pj.objetosClave.splice(dir.indice, 1);
    } else {
        const zona = zonaObjetos(pj, dir);
        if (!zona.lista[dir.indice]) return false;
        guardarParaDeshacer(estado);
        if (zona.fija) zona.lista[dir.indice] = null;
        else zona.lista.splice(dir.indice, 1);
    }
    pj.calcularCaracteristicas();
    return true;
}

/** Valores que se pueden cambiar y sus límites: { campo: { min, max } } (max null = sin tope) */
export function limitesValores(pj) {
    const limites = {
        vida: { min: 0, max: pj.vidaMax },
        puntosArte: { min: 0, max: pj.puntosArteMax },
        cor: { min: 0, max: null },
        alertaSistema: { min: 0, max: null },
        notoriedad: { min: 0, max: null }
    };
    if (!pj.esNpc || pj.esMascota) limites.experiencia = { min: 0, max: null };
    if (!pj.esNpc) limites.desbloqueosArteExtra = { min: -99, max: 99 };
    if (pj.protagonista) limites.puntosEgo = { min: 0, max: null };
    return limites;
}

/** Cambia un valor dentro de sus límites. La EXP pasa por setExp (puede subir de nivel). */
export function fijarValor(estado, clave, campo, valor) {
    const panel = panelDe(estado, clave);
    if (!esPanelPj(panel) || panel.bloqueo) return false;
    const pj = panel.pj;
    const limite = limitesValores(pj)[campo];
    if (!limite) return false;
    let n = Math.trunc(Number(valor) || 0);
    n = Math.max(limite.min, limite.max === null ? n : Math.min(limite.max, n));
    if (n === pj[campo]) return false;
    guardarParaDeshacer(estado);
    if (campo === "experiencia") pj.setExp(n);
    else pj[campo] = n;
    pj.calcularCaracteristicas();
    return true;
}

/** Oculta o muestra un objeto común (se guarda con Aceptar) */
export function cambiarOcultoComun(estado, id) {
    const entrada = estado.comun?.objetos.find(e => e.id === id);
    if (!entrada) return false;
    guardarParaDeshacer(estado);
    entrada.oculto = !entrada.oculto;
    const pendiente = estado.comun.cambiosObjetos.find(c => c.id === id && c.accion !== "oculto");
    if (pendiente) pendiente.oculto = entrada.oculto;
    else estado.comun.cambiosObjetos.push({ accion: "oculto", id, oculto: entrada.oculto });
    return true;
}

/** Añade un objeto creado a los objetos comunes (se guarda con Aceptar) */
export function anadirComun(estado, objeto, piso = null) {
    const limpio = cargarObjeto(objeto);
    if (!limpio || !estado.comun) return null;
    guardarParaDeshacer(estado);
    const id = `nuevo-${++estado.contador}`;
    estado.comun.objetos.push({ id, piso, oculto: true, nombre: limpio.nombre, categoria: categoriaObjeto(limpio), objeto: limpio });
    estado.comun.cambiosObjetos.push({ accion: "anadir", id, objeto: limpio, piso, oculto: true });
    return id;
}

/** Añade un arte creada al catálogo de la sala (se guarda con Aceptar) */
export function anadirArteCatalogo(estado, arte, categoria = null) {
    if (!estado.comun?.haySala) return null;
    const limpia = cargarArte({ ...arte, equipada: false });
    guardarParaDeshacer(estado);
    const id = `nuevo-${++estado.contador}`;
    const cat = categoria ?? categoriaPorDefecto(limpia);
    estado.comun.artes.push({ id, origen: "sala", categoria: cat, arte: limpia });
    estado.comun.cambiosArtes.push({ arte: limpia, categoria: cat, sustituir: null, id });
    return id;
}

/** Atajos del panel compartido: vida o PA al máximo para todos los personajes abiertos que se pueden cambiar */
export function aTodos(estado, campo) {
    const paneles = estado.paneles.filter(p => esPanelPj(p) && !p.bloqueo);
    if (!paneles.length) return false;
    guardarParaDeshacer(estado);
    for (const { pj } of paneles) {
        if (campo === "vida") pj.vida = pj.vidaMax;
        if (campo === "puntosArte") pj.puntosArte = pj.puntosArteMax;
    }
    return true;
}

/** Suma Cor o EXP a todos los personajes abiertos */
export function sumarATodos(estado, campo, cantidad) {
    const n = Math.trunc(Number(cantidad) || 0);
    const paneles = estado.paneles.filter(p => esPanelPj(p) && !p.bloqueo && limitesValores(p.pj)[campo]);
    if (!n || !paneles.length) return false;
    guardarParaDeshacer(estado);
    for (const { pj } of paneles) {
        if (campo === "experiencia") pj.setExp(Math.max(0, pj.experiencia + n));
        else pj[campo] = Math.max(0, (Number(pj[campo]) || 0) + n);
        pj.calcularCaracteristicas();
    }
    return true;
}

/* Guardar: apartados tocados ______________________________________________________ */

/** Apartados de una ficha que puede cambiar el inventario rápido */
export function apartadosDe(pj) {
    const datos = JSON.parse(pj.toJSONString());
    return {
        equipo: {
            manoDerecha: datos.manoDerecha, manoIzquierda: datos.manoIzquierda, equipoArmadura: datos.equipoArmadura,
            accesorios: datos.accesorios,
            partes: pj.esNpc ? Object.fromEntries((datos.npc?.partes ?? []).map(p => [p.id, p.equipo ?? null])) : undefined
        },
        inventario: datos.inventario,
        baul: datos.baul,
        objetosClave: datos.objetosClave,
        artes: datos.artes,
        valores: Object.fromEntries(CAMPOS_VALORES.map(campo => [campo, datos[campo]]))
    };
}

/** Apartados que han cambiado desde que se abrió el panel: { apartado: datos } */
export function apartadosTocados(panel) {
    const antes = apartadosDe(pjDeJson(panel.original));
    const ahora = apartadosDe(panel.pj);
    return Object.fromEntries(Object.keys(ahora).filter(k => JSON.stringify(antes[k]) !== JSON.stringify(ahora[k])).map(k => [k, ahora[k]]));
}

export const hayCambios = (estado) => estado.paneles.some(p => esPanelPj(p) && Object.keys(apartadosTocados(p)).length)
    || Boolean(estado.comun?.cambiosObjetos.length || estado.comun?.cambiosArtes.length);

const entero = (valor, min, max = Infinity) => Math.max(min, Math.min(max, Math.trunc(Number(valor) || 0)));

/**
 * Sustituye en el personaje los apartados recibidos, validando todo (pueden venir de otro jugador: el máster).
 * Devuelve la lista de apartados aplicados.
 */
export function aplicarApartados(pj, apartados) {
    if (!apartados || typeof apartados !== "object") return [];
    const hechos = [];
    const { equipo, inventario, baul, objetosClave, artes, valores } = apartados;
    if (equipo && typeof equipo === "object") {
        pj.manoDerecha = cargarEquipo(equipo.manoDerecha);
        pj.manoIzquierda = cargarEquipo(equipo.manoIzquierda);
        pj.equipoArmadura = cargarEquipo(equipo.equipoArmadura);
        pj.accesorios = (Array.isArray(equipo.accesorios) ? equipo.accesorios : []).slice(0, 30).map(cargarEquipo);
        if (pj.esNpc && equipo.partes && typeof equipo.partes === "object") {
            for (const parte of pj.npc.partes) {
                if (PARTES_MANO[parte.id] || !Object.hasOwn(equipo.partes, parte.id)) continue;
                const datos = equipo.partes[parte.id];
                parte.equipo = datos?.tipo ? cargarEquipo(datos) : null;
            }
        }
        hechos.push("equipo");
    }
    if (Array.isArray(inventario)) {
        pj.inventario = inventario.slice(0, 200).map(cargarObjeto);
        hechos.push("inventario");
    }
    if (Array.isArray(baul) && !pj.esNpc) {
        pj.baul = cargarBaul(baul.slice(0, 500));
        hechos.push("baul");
    }
    if (Array.isArray(objetosClave) && !pj.esNpc) {
        pj.objetosClave = cargarObjetosClave(objetosClave.slice(0, 200));
        hechos.push("objetosClave");
    }
    if (Array.isArray(artes)) {
        pj.artes = cargarArtes(artes.slice(0, 300));
        hechos.push("artes");
    }
    if (valores && typeof valores === "object") {
        pj.nivel = entero(valores.nivel ?? pj.nivel, 1, 150);
        pj.experiencia = entero(valores.experiencia ?? pj.experiencia, 0);
        pj.cor = entero(valores.cor ?? pj.cor, 0);
        pj.desbloqueosArteExtra = entero(valores.desbloqueosArteExtra ?? pj.desbloqueosArteExtra, -99, 99);
        pj.puntosEgo = entero(valores.puntosEgo ?? pj.puntosEgo, 0);
        pj.alertaSistema = entero(valores.alertaSistema ?? pj.alertaSistema, 0);
        pj.notoriedad = entero(valores.notoriedad ?? pj.notoriedad, 0);
        pj.vida = entero(valores.vida ?? pj.vida, 0);
        pj.puntosArte = entero(valores.puntosArte ?? pj.puntosArte, 0);
        hechos.push("valores");
    }
    pj.calcularCaracteristicas();
    ajustarInventario(pj);
    if (valores) {
        pj.vida = Math.min(pj.vida, pj.vidaMax);
        pj.puntosArte = Math.min(pj.puntosArte, pj.puntosArteMax);
    }
    return hechos;
}

/** Por qué no se puede guardar en la ficha de un jugador (trueque o creación en curso), o null */
export function motivoNoGuardarJugador(pj) {
    if (pj.trueque) return "Tiene un trueque en curso: espera a que termine.";
    if (pj.creacion) return "Tiene una creación pendiente: resuélvela antes.";
    return null;
}
