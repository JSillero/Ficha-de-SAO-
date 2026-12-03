// scripts/dados.js
import { emitirEvento, registrarPintor } from "./eventos.js";
import { escaparHtml, colorSeguro } from "./html.js";

// Estado global para ventaja/desventaja (o puedes pasarlo por parámetro)

/**
 * @typedef {Object} ResultadoTirada
 * @property {string} titulo
 * @property {number} resultadoDados - Resultado de la tirada de dados (el valor que se usará para el cálculo final)
 * @property {number} valorHabilidad - Valor de la habilidad del personaje
 * @property {number} valorCaracteristica - Valor de la característica del personaje
 * @property {[number, number, number]} dados - Array con los resultados de los tres dados
 * @property {number} ventajaTirada - 0 = desventaja, 1 = normal, 2 = ventaja
 * @property {number} total - Total final de la tirada (resultadoDados + valorHabilidad + valorCaracteristica)
 * @property {number} critico - Número de críticos obtenidos en la tirada
 * @property {number} pifia - Número de pifias obtenidas en la tirada
 * @property {string} [subtitulo] - Línea bajo el título (p. ej. el arma usada)
 * @property {string|null} [etiquetaHabilidad] - Texto del sumando de habilidad (null lo oculta)
 * @property {string|null} [etiquetaCaracteristica] - Texto del sumando de característica (null lo oculta)
 * @property {number} [bonificador] - Bonificador extra (p. ej. ventaja acumulada)
 * @property {boolean} [resumido] - Solo en eventos recibidos de un personaje oculto: sin dados ni sumandos
 * @property {string} [etiquetaBonificador]
 * @property {string} [etiquetaTotal]
 * @property {{ total: number, desglose: string[], notas?: string[], elemental?: { cantidad: number, etiqueta: string, color?: string }[] }|null} [danno]
 *   Daño del ataque, si lo hay (el elemental va aparte del total físico)
 */



/**
 * Función principal que llamarás desde la interfaz.
 * Recibe los datos necesarios sin acoplarse directamente al objeto PJ.
 */


/**
 * Opciones extra:
 * - etiquetaHabilidad / etiquetaCaracteristica: texto en la operación del popup (null oculta ese sumando).
 * - subtitulo: línea bajo el título (p. ej. el arma usada).
 * - etiquetaTotal: texto junto al total (por defecto "TOTAL").
 * - calcularDanno(resultado): si se pasa, el popup añade un bloque de daño. Se llama tras tirar,
 *   porque el daño depende de si hay crítico. Debe devolver { total, desglose: string[], notas?: string[] }.
 * - soloPara: lista de instancias; en la sala solo les sale a ellas (p. ej. la transfusión, eventos.js).
 * - notas: líneas de texto bajo el total (p. ej. los objetivos de un instrumento).
 * - objetivoConvencer: { instancia, nombre } del objetivo de una tirada de Carisma (eventos.js, recibirConvencer).
 * - apoyo: bloque de apoyo (apoyo.js) que pulsa quien lo recibe (eventos.js lo pinta en cualquier evento).
 * - habilidad: clave de la habilidad en las tiradas de habilidad; el máster pulsa el pop-up para ver la dificultad
 *   (interfazDificultad.js).
 */
export function ejecutarTirada({ nombreAccion, valorHabilidad, valorCaracteristica, modoTirada, criticoFacil,
    bonificador = 0, etiquetaBonificador = "Bonif.",
    etiquetaHabilidad = "Hab.", etiquetaCaracteristica = "Caract.", subtitulo = "", etiquetaTotal = "TOTAL",
    calcularDanno = null, soloPara = null, notas = null, apoyo = null, convencer = false, emocion = "", objetivoConvencer = null, habilidad = null }) {

    /** @type {ResultadoTirada} */
    const resultado = {
        titulo: nombreAccion,
        subtitulo: subtitulo,
        resultadoDados: 0,
        valorHabilidad: valorHabilidad,
        valorCaracteristica: valorCaracteristica,
        etiquetaHabilidad: etiquetaHabilidad,
        etiquetaCaracteristica: etiquetaCaracteristica,
        bonificador: bonificador,
        etiquetaBonificador: etiquetaBonificador,
        etiquetaTotal: etiquetaTotal,
        dados: [1, 1, 1], // Inicialmente vacío, se llenará después
        ventajaTirada: modoTirada,
        total: 0,
        critico: 0,
        pifia: 0,
        danno: null
    };

    const dado = tirarDados(resultado, criticoFacil);
    resultado.total = dado + (Number(valorHabilidad) || 0) + (Number(valorCaracteristica) || 0) + (Number(bonificador) || 0);
    if (calcularDanno) resultado.danno = calcularDanno(resultado);
    if (Array.isArray(soloPara)) resultado.soloPara = soloPara.map(String);
    if (Array.isArray(notas) && notas.length) resultado.notas = notas.map(String);
    if (apoyo) resultado.apoyo = apoyo;
    if (habilidad) resultado.habilidad = String(habilidad).slice(0, 30);
    // Carisma o instrumento: los objetivos pueden pulsar el pop-up para ver si les convence (eventos.js)
    if (convencer) resultado.convencer = true;
    // Emoción que se quiere encender o apagar: no se pinta en la tirada, solo en la notificación si convence
    if (convencer && emocion) resultado.emocion = String(emocion).slice(0, 200);
    // Carisma con objetivo: solo ese personaje puede pulsar el bloque (en modo máster, aunque no esté en la ficha)
    if (convencer && objetivoConvencer?.instancia) resultado.objetivoConvencer = {
        instancia: String(objetivoConvencer.instancia), nombre: String(objetivoConvencer.nombre ?? "").slice(0, 80) };

    // El popup es un evento: se pinta aquí y se comparte en la sala (eventos.js)
    emitirEvento("tirada", structuredClone(resultado));
    return resultado;
}

/* Un crítico (de cualquier grado) es cuando el popup muestra la insignia de crítico */
export function esCritico(resultado) {
    return resultado.critico >= 2;
}

/**
 * Combina varias fuentes de ventaja/desventaja (cada una 0 desventaja, 1 normal, 2 ventaja).
 * Ventaja y desventaja se anulan entre sí; cada fuente extra del mismo signo da ±2 a la tirada.
 * @returns {{ modo: number, bonificador: number }}
 */
/* Media del dado elegido en 3d10 (modo 0 = bajo, 1 = medio, 2 = alto), contando los 1000 resultados posibles */
const mediasDado = [0, 1, 2].map(modo => {
    let suma = 0;
    for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) for (let c = 1; c <= 10; c++) suma += [a, b, c].sort((x, y) => x - y)[modo];
    return suma / 1000;
});
export const mediaDado = (modo) => mediasDado[[0, 1, 2].includes(modo) ? modo : 1];

export function combinarModos(...modos) {
    const ventajas = modos.filter(m => m === 2).length;
    const desventajas = modos.filter(m => m === 0).length;
    const neto = ventajas - desventajas;
    if (neto === 0) return { modo: 1, bonificador: 0 };
    return {
        modo: neto > 0 ? 2 : 0,
        bonificador: Math.sign(neto) * 2 * (Math.abs(neto) - 1)
    };
}
/**
 * @param {ResultadoTirada} objetoResultado
 * @param {boolean} criticoFacil
 */
function tirarDados(objetoResultado, criticoFacil) {
    var dado1 = Math.floor(Math.random() * (10 - 1 + 1) + 1);
    var dado2 = Math.floor(Math.random() * (10 - 1 + 1) + 1);
    var dado3 = Math.floor(Math.random() * (10 - 1 + 1) + 1);
    var critico = 0;
    var fallo = 0;
    var resultado = -1;
    if (dado1 == 10 || (criticoFacil && dado1 == 9)) {
        critico++;
    }
    if (dado2 == 10 || (criticoFacil && dado2 == 9)) {
        critico++;
    }
    if (dado3 == 10 || (criticoFacil && dado3 == 9)) {
        critico++;
    }
    if (dado1 == 1) {
        fallo++;
    }
    if (dado2 == 1) {
        fallo++;
    }
    if (dado3 == 1) {
        fallo++;
    }
    switch (objetoResultado.ventajaTirada) {
        case 0:
            resultado = Math.min(dado1, dado2, dado3);
            critico = critico - 1; // se restan 1 al critico para que el critico sea cuando los 3 dados sean 10 o 9 y no cuando 2 de ellos lo sean
            fallo = fallo + 1; // se le suman 1 a la pifia porque la pifia sea siempre que hay un 1
            break;
        case 1:
            var min = Math.min(dado1, dado2, dado3);
            var max = Math.max(dado1, dado2, dado3);
            if (dado1 == dado2) {
                resultado = dado1;
            } else if (dado1 == dado3) {
                resultado = dado1;
            } else if (dado2 == dado3) {
                resultado = dado2;
            } else {
                if (dado1 != min && dado1 != max) {
                    resultado = dado1;
                } else if (dado2 != min && dado2 != max) {
                    resultado = dado2;
                } else if (dado3 != min && dado3 != max) {
                    resultado = dado3;
                }
            }
            break;
        case 2:
            resultado = Math.max(dado1, dado2, dado3);
            critico = critico + 1; // se suman 1 al critico para que el critico sea siempre que hay un 10 o un 9 y posibilidad de critico absoluto
            fallo = fallo - 1; // se le restan 1 a la pifia porque la pifia sea cuando solo hay 1 en el resultado
            break;
    }
    console.log(resultado + " es el resultat de " + dado1 + " " + dado2 + " " + dado3);
    objetoResultado.resultadoDados = resultado;
    objetoResultado.critico = critico;
    objetoResultado.pifia = fallo;
    objetoResultado.dados = [dado1, dado2, dado3];
    return resultado;

}

/* Pintores de los eventos "tirada" y "danno". Los datos pueden venir de otro jugador: todo texto se
 * escapa, los números pasan por Number() y los colores por colorSeguro. */

const numero = (valor) => Number(valor) || 0;
const lista = (valor) => Array.isArray(valor) ? valor : [];

/**
 * Bloque de daño del popup: desglose, total y daño elemental (aparte del físico, un valor por
 * elemento con su color). Con total 0 y solo daño elemental, el total no se muestra.
 * etiqueta: título del bloque cuando hay varios golpes (p. ej. "Golpe 2 · Espada").
 * @param {{ total: number, desglose?: string[], notas?: string[], elemental?: { cantidad, etiqueta, color?, colorTexto? }[], etiqueta?: string }} danno
 */
function htmlBloqueDanno({ total, desglose, notas, elemental, etiqueta = "" }, indice = 0) {
    desglose = lista(desglose);
    notas = lista(notas);
    elemental = lista(elemental);
    const elementalHtml = elemental.length ? `
        <div class="popup-elemental">${elemental.map(({ cantidad, etiqueta, color, colorTexto }) =>
            `<span class="popup-elemento" style="--color:${colorSeguro(color, "#9B59B6")};--color-texto:${colorSeguro(colorTexto, "#FBFBFB")}">+${numero(cantidad)} ${escaparHtml(etiqueta)}</span>`).join("")}
        </div>` : "";
    const totalHtml = numero(total) > 0 || !elemental.length ? `
        <div class="popup-total-wrapper">
            <span class="popup-total-label">DAÑO</span>
            <span class="popup-total-valor">${numero(total)}</span>
        </div>` : "";
    return `
    <div class="popup-danno" data-golpe="${Number(indice) || 0}">
        ${etiqueta ? `<div class="popup-golpe">${escaparHtml(etiqueta)}</div>` : ""}
        ${desglose.length ? `<div class="popup-operacion">${desglose.map(escaparHtml).join(" + ")}</div>` : ""}
        ${totalHtml}${elementalHtml}
        ${notas.map(nota => `<div class="popup-nota">${escaparHtml(nota)}</div>`).join("")}
    </div>`;
}

/**
 * Popup de daño sin tirada (p. ej. un arte, que no falla): mismo estilo que el de las tiradas,
 * sin dados. Un bloque de daño por golpe. Textos sin escapar (los escapa el pintor).
 * @param {{ titulo: string, subtitulo?: string, descripcion?: string, golpes: object[] }} datos
 */
export function mostrarPopupDanno(datos) {
    emitirEvento("danno", datos);
}

registrarPintor("danno", ({ titulo = "", subtitulo = "", descripcion = "", golpes }) => {
    const popup = document.createElement('div');
    popup.className = "popup-dado popup-sin-dados";
    popup.innerHTML = `
        <div class="popup-header">
            <strong class="popup-titulo">${escaparHtml(titulo)}</strong>
        </div>
        ${subtitulo ? `<div class="popup-subtitulo">${escaparHtml(subtitulo)}</div>` : ""}
        ${descripcion ? `<div class="popup-descripcion">${escaparHtml(descripcion)}</div>` : ""}
        ${lista(golpes).map((golpe, i) => htmlBloqueDanno(golpe, i)).join("")}
    `;
    return { popup, titulo: String(titulo), tipoPopup: "tirada" };
});

registrarPintor("tirada", pintarPopupTirada);

/**
 * Pop-up de una tirada (evento "tirada").
 * @param {ResultadoTirada} resultado
 */
function pintarPopupTirada(resultado) {
    const modo = [0, 1, 2].includes(resultado.ventajaTirada) ? resultado.ventajaTirada : 1;
    resultado = { ...resultado, ventajaTirada: modo, critico: numero(resultado.critico), pifia: numero(resultado.pifia),
        dados: lista(resultado.dados).map(numero), resultadoDados: numero(resultado.resultadoDados) };

    // Crear el elemento del pop-up
    const popup = document.createElement('div');
    popup.className = `popup-dado popup-modo-${resultado.ventajaTirada}`;

    // Determinar texto del modo de tirada
    let nombreModo = 'NORMAL';
    if (resultado.ventajaTirada === 0) nombreModo = 'DESVENTAJA';
    else if (resultado.ventajaTirada === 2) nombreModo = 'VENTAJA';

    // Determinar texto y clase de Crítico / Pifia
    let badgeEspecialHtml = '';
    if (resultado.critico >= 4) {
        badgeEspecialHtml = `<div class="badge-alerta badge-critico-absoluto">CRÍTICO ABSOLUTO</div>`;
    } else if (resultado.critico === 3) {
        badgeEspecialHtml = `<div class="badge-alerta badge-super-critico">SUPER CRÍTICO</div>`;
    } else if (resultado.critico === 2) {
        badgeEspecialHtml = `<div class="badge-alerta badge-critico">CRÍTICO</div>`;
    } else if (resultado.pifia >= 4) {
        badgeEspecialHtml = `<div class="badge-alerta badge-pifia-absoluta">PIFIA ABSOLUTA</div>`;
    } else if (resultado.pifia === 3) {
        badgeEspecialHtml = `<div class="badge-alerta badge-super-pifia">SUPER PIFIA</div>`;
    } else if (resultado.pifia === 2) {
        badgeEspecialHtml = `<div class="badge-alerta badge-pifia">PIFIA</div>`;
    }

    // Renderizar los 3 dados y resaltar el elegido
    let dadoElegidoYaMarcado = false;
    const dadosHtml = (resultado.dados || []).map(d => {
        const esElegido = (!dadoElegidoYaMarcado && d === resultado.resultadoDados);
        if (esElegido) dadoElegidoYaMarcado = true;
        return `<span class="dado-chip ${esElegido ? 'dado-seleccionado' : ''}">${d}</span>`;
    }).join('');

    // Operación matemática y total
    const valorDado = Number(resultado.resultadoDados) || 0;
    const valorHab = Number(resultado.valorHabilidad) || 0;
    const valorCaract = Number(resultado.valorCaracteristica) || 0;
    const valorBonif = Number(resultado.bonificador) || 0;
    // Resumida (personaje oculto, eventos.js): sin dados ni sumandos, solo el total que llega
    const resumido = resultado.resumido === true;
    const totalFinal = resumido ? numero(resultado.total) : valorDado + valorHab + valorCaract + valorBonif;

    // Sumandos de la operación; una etiqueta null oculta ese sumando
    const sumandos = [`${valorDado} (Dado)`];
    if (resultado.etiquetaHabilidad !== null) sumandos.push(`+ ${valorHab} (${escaparHtml(resultado.etiquetaHabilidad ?? "Hab.")})`);
    if (resultado.etiquetaCaracteristica !== null) sumandos.push(`+ ${valorCaract} (${escaparHtml(resultado.etiquetaCaracteristica ?? "Caract.")})`);
    if (valorBonif) sumandos.push(`${valorBonif > 0 ? "+" : "−"} ${Math.abs(valorBonif)} (${escaparHtml(resultado.etiquetaBonificador)})`);

    // Bloque de daño (ataques)
    const dannoHtml = resultado.danno ? htmlBloqueDanno(resultado.danno, 0) : "";

    popup.innerHTML = `
        <div class="popup-header">
            <strong class="popup-titulo">${escaparHtml(resultado.titulo)}</strong>
            <span class="popup-modo modo-${resultado.ventajaTirada}">${nombreModo}</span>
        </div>
        ${resultado.subtitulo ? `<div class="popup-subtitulo">${escaparHtml(resultado.subtitulo)}</div>` : ""}
        ${badgeEspecialHtml}
        ${resumido ? "" : `
        <div class="popup-dados-contenedor">
            <span class="popup-dados-label">Dados:</span>
            <div class="popup-dados-chips">${dadosHtml}</div>
        </div>
        <div class="popup-operacion">
            ${sumandos.join(" ")}
        </div>`}
        <div class="popup-total-wrapper">
            <span class="popup-total-label">${escaparHtml(resultado.etiquetaTotal ?? "TOTAL")}</span>
            <span class="popup-total-valor">${totalFinal}</span>
        </div>
        ${lista(resultado.notas).slice(0, 10).map(nota => `<div class="popup-nota">${escaparHtml(nota)}</div>`).join("")}
        ${dannoHtml}
    `;

    // Cierre automático, clic para cerrar e historial: popups.js (vía eventos.js)
    return { popup, titulo: String(resultado.titulo ?? ""), tipoPopup: "tirada" };
}