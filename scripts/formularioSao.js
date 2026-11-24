// scripts/formularioSao.js
// Piezas de los formularios SAO (estilo "tarjeta de objeto", .claude/12-estilo.md §5 bis). Solo DOM, sin reglas
// del juego. Los controles de verdad (input number, select, checkbox) se quedan en el formulario, así el resto del
// código los sigue leyendo y escribiendo igual: estas piezas solo los visten y los sincronizan.
// - Números: paso a paso "− valor +" alrededor del input (mejorarNumero; data-incremento cambia de cuánto en cuánto,
//   .sin-paso los deja sin botones).
// - Pocas opciones: fichas con icono que cambian el select oculto (crearFichas).
// - Muchas opciones: la ranura muestra la elegida y despliega una rejilla de iconos por grupos (crearRejilla).
// - Iconos de las ranuras: <span class="ranura-icono" data-icono="clave"> se rellena con pintarIconos.
// Las casillas (interruptor) y el texto (línea inferior) son solo CSS (.form-sao en secciones.css).

import { iconoSao } from "./iconos.js";
import { escaparHtml } from "./html.js";
import { ESTADOS_INFO } from "./estados.js";

const avisar = (control) => {
    control.dispatchEvent(new Event("input", { bubbles: true }));
    control.dispatchEvent(new Event("change", { bubbles: true }));
};

/** Rellena los <span data-icono="clave"> de un contenedor con su icono SAO */
export function pintarIconos(contenedor) {
    contenedor.querySelectorAll("[data-icono]").forEach(span => {
        if (span.dataset.iconoPintado === span.dataset.icono) return;
        span.innerHTML = iconoSao(span.dataset.icono);
        span.dataset.iconoPintado = span.dataset.icono;
    });
}

/* Números __________________________________________________________________________ */

/** Pone − y + alrededor de un input number (una sola vez). Respetan min, max, step y disabled. */
export function mejorarNumero(input) {
    if (input.dataset.paso || input.closest(".paso")) return;
    input.dataset.paso = "1";
    const envoltorio = document.createElement("span");
    envoltorio.className = "paso";
    input.replaceWith(envoltorio);
    const boton = (signo, texto) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "paso-boton";
        b.dataset.signo = signo;
        b.textContent = texto;
        b.tabIndex = -1; // con el teclado se usan las flechas del propio campo
        b.setAttribute("aria-hidden", "true");
        return b;
    };
    envoltorio.append(boton("-1", "−"), input, boton("1", "+"));
    actualizarPaso(input);
}

/** Desactiva el − / el + cuando el valor ya está en el mínimo / máximo (o el campo está desactivado). Se llama sola
    al cambiar el campo y al pasar el ratón; tras cambiar valor, min o max desde el código conviene llamarla. */
export function actualizarPaso(input) {
    const envoltorio = input?.closest(".paso");
    if (!envoltorio) return;
    const valor = Number(input.value) || 0;
    const bloqueado = input.disabled || input.readOnly;
    envoltorio.querySelectorAll(".paso-boton").forEach(b => {
        const enLimite = Number(b.dataset.signo) < 0
            ? input.min !== "" && valor <= Number(input.min)
            : input.max !== "" && valor >= Number(input.max);
        b.disabled = bloqueado || enLimite;
    });
}
document.addEventListener("input", (e) => { if (e.target.matches?.(".paso input")) actualizarPaso(e.target); });
document.addEventListener("change", (e) => { if (e.target.matches?.(".paso input")) actualizarPaso(e.target); });
// El código puede haber cambiado el valor o los límites sin avisar: al acercar el ratón se recalcula
document.addEventListener("pointerover", (e) => {
    const paso = e.target.closest?.(".paso");
    if (paso) actualizarPaso(paso.querySelector("input"));
});

/* Un solo listener para todos los − / + */
document.addEventListener("click", (e) => {
    const boton = e.target.closest(".paso-boton");
    if (!boton) return;
    const input = boton.parentElement.querySelector("input");
    if (!input || input.disabled || input.readOnly) return;
    e.preventDefault();
    // data-incremento: los botones van de tanto en tanto y redondean a ese múltiplo (p. ej. un % de 5 en 5)
    const incremento = Number(input.dataset.incremento) || 0;
    const paso = incremento || Number(input.step) || 1;
    const actual = Number(input.value) || 0;
    let valor = actual + paso * Number(boton.dataset.signo);
    if (incremento) valor = Math.round(valor / incremento) * incremento;
    if (input.min !== "") valor = Math.max(Number(input.min), valor);
    if (input.max !== "") valor = Math.min(Number(input.max), valor);
    valor = Math.round(valor * 100) / 100;
    if (valor === actual && input.value !== "") return;
    input.value = valor;
    avisar(input);
});

/** Mejora todos los input number de un contenedor (salvo los marcados .sin-paso) */
export function mejorarNumeros(contenedor) {
    contenedor.querySelectorAll('input[type="number"]:not(.sin-paso)').forEach(mejorarNumero);
}

/* Fichas (pocas opciones) ____________________________________________________________ */

/**
 * Fichas para elegir una opción de un select (que queda oculto). icono(valor) da la clave del icono o null.
 * Las opciones ocultas o desactivadas del select no salen. Devuelve sincronizar(): llamarla tras cambiar el
 * select desde el código (p. ej. al rellenar el formulario).
 * opciones.grande: iconos grandes con el texto debajo (tipo de objeto); si no, fichas en pastilla.
 */
export function crearFichas(select, { icono = () => null, grande = false } = {}) {
    select.classList.add("select-vestido");
    const contenedor = document.createElement("div");
    contenedor.className = grande ? "fichas-sao grandes" : "fichas-sao";
    contenedor.setAttribute("role", "radiogroup");
    if (select.getAttribute("aria-label")) contenedor.setAttribute("aria-label", select.getAttribute("aria-label"));
    select.after(contenedor);

    const sincronizar = () => {
        const opciones = [...select.options].filter(op => !op.hidden && !op.disabled);
        const firma = opciones.map(op => op.value).join("|");
        if (contenedor.dataset.firma !== firma) {
            contenedor.dataset.firma = firma;
            contenedor.innerHTML = opciones.map(op => {
                const clave = icono(op.value);
                return `<button type="button" class="ficha-sao" role="radio" data-valor="${escaparHtml(op.value)}">
                    ${clave ? `<span class="ficha-icono">${iconoSao(clave)}</span>` : ""}<span>${escaparHtml(op.textContent)}</span></button>`;
            }).join("");
        }
        contenedor.querySelectorAll(".ficha-sao").forEach(b => b.setAttribute("aria-checked", String(b.dataset.valor === select.value)));
    };
    contenedor.addEventListener("click", (e) => {
        const ficha = e.target.closest(".ficha-sao");
        if (!ficha || select.disabled) return;
        if (select.value !== ficha.dataset.valor) {
            select.value = ficha.dataset.valor;
            avisar(select);
        }
        sincronizar();
    });
    select.addEventListener("change", sincronizar);
    sincronizar();
    return sincronizar;
}

/* Rejilla (muchas opciones) _________________________________________________________ */

/* Texto para buscar: sin tildes ni mayúsculas */
const normalizarBusqueda = (texto) => String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/* Con más opciones visibles que esto, la rejilla lleva buscador */
const OPCIONES_PARA_BUSCADOR = 20;

/**
 * La opción elegida de un select (que queda oculto) en un botón; al pulsarlo se despliega una rejilla con todas,
 * agrupadas por los <optgroup>. icono(valor) da la clave del icono o null (entonces la opción va como ficha de
 * texto). El panel se pone después de `despuesDe` (por defecto, la ranura o fila que contiene el select).
 * opciones.alCambiarIcono(clave): para que la ranura cambie su icono por el de la opción elegida.
 * Un <optgroup data-plegado> sale como acordeón cerrado (abierto si tiene la opción elegida o coincidencias al buscar).
 * Con más de OPCIONES_PARA_BUSCADOR opciones (o buscador: true) lleva un buscador arriba que filtra por el texto de la
 * opción y el nombre de su grupo; Intro elige la primera que queda.
 * Devuelve sincronizar().
 */
export function crearRejilla(select, { icono = () => null, despuesDe = null, alCambiarIcono = null, buscador = null } = {}) {
    select.classList.add("select-vestido");
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "rejilla-boton";
    boton.setAttribute("aria-expanded", "false");
    if (select.getAttribute("aria-label")) boton.setAttribute("aria-label", select.getAttribute("aria-label"));
    select.after(boton);
    const panel = document.createElement("div");
    panel.className = "rejilla-panel";
    panel.hidden = true;
    (despuesDe ?? select.closest(".ranura, .mod-equipo, .fila-estado-acertar") ?? boton).after(panel);
    // Buscador (se crea al abrir si hace falta) y lista, que es lo único que se repinta
    const campoBuscar = document.createElement("input");
    campoBuscar.type = "search";
    campoBuscar.className = "rejilla-buscar";
    campoBuscar.placeholder = "Buscar…";
    campoBuscar.setAttribute("aria-label", "Buscar");
    campoBuscar.autocomplete = "off";
    const lista = document.createElement("div");
    lista.className = "rejilla-lista";
    panel.append(campoBuscar, lista);
    // Lo que se escribe en el buscador no es un cambio del formulario (borradores, cambios sin guardar...)
    ["input", "change", "keydown", "keyup"].forEach(tipo => campoBuscar.addEventListener(tipo, (e) => e.stopPropagation()));

    const opcionVisible = (op) => !op.hidden && !op.disabled;
    const htmlOpcion = (op) => {
        const clave = icono(op.value);
        return `<button type="button" class="rejilla-opcion${clave ? "" : " sin-icono"}" data-valor="${escaparHtml(op.value)}" title="${escaparHtml(op.textContent)}">
            ${clave ? `<span class="ficha-icono">${iconoSao(clave)}</span>` : ""}<span>${escaparHtml(op.textContent)}</span></button>`;
    };
    const grupos = () => {
        const todos = [...select.children].map(hijo => hijo.tagName === "OPTGROUP"
            ? { etiqueta: hijo.label, opciones: [...hijo.children].filter(opcionVisible), oculto: hijo.hidden, plegado: hijo.hasAttribute("data-plegado") }
            : { etiqueta: "", opciones: opcionVisible(hijo) ? [hijo] : [] });
        // Las opciones sueltas seguidas van juntas en un mismo grupo sin título
        const unidos = [];
        todos.forEach(g => {
            const ultimo = unidos[unidos.length - 1];
            if (!g.etiqueta && ultimo && !ultimo.etiqueta) ultimo.opciones.push(...g.opciones);
            else unidos.push({ ...g, opciones: [...g.opciones] });
        });
        return unidos.filter(g => g.opciones.length && !g.oculto);
    };
    const pintarPanel = () => {
        const busqueda = normalizarBusqueda(campoBuscar.value);
        const html = grupos().map(g => {
            // Al buscar, el nombre del grupo también cuenta ("ventaja" encuentra todas las de Ventaja)
            const opciones = busqueda && !normalizarBusqueda(g.etiqueta).includes(busqueda)
                ? g.opciones.filter(op => normalizarBusqueda(op.textContent).includes(busqueda))
                : g.opciones;
            if (!opciones.length) return "";
            const botones = `<div class="rejilla-opciones">${opciones.map(htmlOpcion).join("")}</div>`;
            if (g.plegado) {
                const abierto = Boolean(busqueda) || opciones.some(op => op.value === select.value);
                return `<details class="rejilla-plegable"${abierto ? " open" : ""}><summary>${escaparHtml(g.etiqueta)} <span class="rejilla-cuantas">(${opciones.length})</span></summary>${botones}</details>`;
            }
            return `${g.etiqueta ? `<div class="rejilla-grupo">${escaparHtml(g.etiqueta)}</div>` : ""}${botones}`;
        }).join("");
        lista.innerHTML = html || `<p class="rejilla-sin-resultados">Sin resultados.</p>`;
        lista.querySelectorAll(".rejilla-opcion").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.valor === select.value)));
    };
    const sincronizar = () => {
        const elegida = select.selectedOptions[0];
        const clave = elegida ? icono(elegida.value) : null;
        boton.innerHTML = `${clave ? `<span class="ficha-icono">${iconoSao(clave)}</span>` : ""}
            <span class="rejilla-texto">${escaparHtml(elegida?.textContent ?? "")}</span><span class="rejilla-flecha" aria-hidden="true"></span>`;
        alCambiarIcono?.(clave);
        if (!panel.hidden) pintarPanel();
    };
    const abrir = (si) => {
        panel.hidden = !si;
        boton.setAttribute("aria-expanded", String(si));
        if (!si) return;
        campoBuscar.value = "";
        const conBuscador = buscador ?? [...select.options].filter(opcionVisible).length > OPCIONES_PARA_BUSCADOR;
        campoBuscar.hidden = !conBuscador;
        pintarPanel();
        // En móvil no se pone el foco (sacaría el teclado)
        if (conBuscador && window.matchMedia?.("(pointer: fine)").matches) campoBuscar.focus();
    };
    const elegir = (valor) => {
        if (select.value !== valor) {
            select.value = valor;
            avisar(select);
        }
        abrir(false);
        sincronizar();
        boton.focus();
    };
    boton.addEventListener("click", () => { if (!select.disabled) abrir(panel.hidden); });
    campoBuscar.addEventListener("input", pintarPanel);
    campoBuscar.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const primera = lista.querySelector(".rejilla-opcion");
        if (primera) elegir(primera.dataset.valor);
    });
    panel.addEventListener("click", (e) => {
        const op = e.target.closest(".rejilla-opcion");
        if (op) elegir(op.dataset.valor);
    });
    select.addEventListener("change", sincronizar);
    sincronizar();
    return sincronizar;
}

/* Preparar un formulario entero ___________________________________________________ */

/**
 * Pinta los iconos de las ranuras, pone − / + en los números y rejilla en los selects de las filas (atributo de un
 * modificador, estado de "Efectos al acertar", tipo y cuál de un requisito). Un MutationObserver hace lo mismo con
 * lo que se añada después (filas nuevas).
 */
export function prepararFormularioSao(form) {
    const vestir = (raiz) => {
        pintarIconos(raiz);
        mejorarNumeros(raiz);
        raiz.querySelectorAll("select.listValores:not(.select-vestido), select.req-tipo:not(.select-vestido), select.req-clave:not(.select-vestido)")
            // En el editor de modificadores de la ficha, el panel va debajo de la fila (a todo lo ancho del editor)
            .forEach(select => crearRejilla(select, { despuesDe: select.closest(".mod-equipo, .requisito-arte, .fila-mod-campos") }));
        raiz.querySelectorAll('select[data-campo="clave"]:not(.select-vestido)').forEach(select =>
            crearRejilla(select, { icono: (v) => ESTADOS_INFO[v]?.icono ?? null }));
    };
    vestir(form);
    new MutationObserver((cambios) => {
        cambios.forEach(c => c.addedNodes.forEach(nodo => { if (nodo instanceof Element) vestir(nodo); }));
    }).observe(form, { childList: true, subtree: true });
}

/* Resúmenes de las ranuras desplegables ______________________________________________ */

/** Pone el resumen de una ranura desplegable (<details class="ranura-desplegable">) */
export function ponerResumen(details, texto) {
    const span = details?.querySelector(":scope > summary .ranura-resumen");
    if (span && span.textContent !== texto) span.textContent = texto;
}
