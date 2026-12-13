/* Bloquear golpes y artes con el escudo (sin DOM; reglas en .claude/05-combate-y-estados.md).
 * - Una tirada que llega a la Defensa sin escudo pero no a la Defensa con él la para el escudo: no hace daño y gasta
 *   uno de sus bloqueos (bloqueosEscudo: 1 el normal, los que diga el grande). Sin bloqueos, se baja.
 * - Un arte cuerpo a cuerpo solo se para con un arte que bloquee artes (arte.bloqueaArte).
 * - Al bloquear saltan las pasivas con arte.alBloquear y, si se ha usado un arte con devuelveDanno, se devuelve el
 *   daño parado (pj.devuelveDanno, hasta el siguiente turno). */
import { bloqueosEscudo, bloqueosRestantes } from "./equipamiento.js";
import { aplicarEfectosPrevios, escudoLevantado, defensaSinEscudo, escudosDe, motivoEscudoInhabilitado, gastarEstricto } from "./objetos.js";
import { arteActiva, artesPrestadas, motivoNoUsarArte, partesDeArte, usarArte } from "./artes.js";
import { puedeGastarVarias } from "./turno.js";

const escudosLevantados = (pj) => escudosDe(pj).filter(escudo => escudo.enUso)
    .sort((a, b) => (Number(a.defensa) || 0) - (Number(b.defensa) || 0));

/** ¿El escudo levantado para una tirada con ese total? (null = no hubo tirada: un arte) */
export function puedeBloquear(pj, tirada) {
    return tirada !== null && Number.isFinite(Number(tirada)) && escudoLevantado(pj)
        && Number(tirada) < (Number(pj.defensa) || 0) && Number(tirada) >= defensaSinEscudo(pj);
}

/* Escudos que gastan un bloqueo: el de menor Defensa que baste él solo; si ninguno basta, todos. Sin tirada (un
   arte), el de menor Defensa */
function escudosQueBloquean(pj, tirada) {
    const levantados = escudosLevantados(pj);
    if (tirada === null) return levantados.slice(0, 1);
    const inhabilitado = Math.max(0, Number(pj.estados?.escudoInhabilitado?.valor) || 0);
    const base = defensaSinEscudo(pj);
    const solo = levantados.find(escudo => tirada < base + (Number(escudo.defensa) || 0) - inhabilitado);
    return solo ? [solo] : levantados;
}

/**
 * Para el golpe con el escudo: aplica Escudo inhabilitado si lo trae (nada más de su efecto) y gasta un bloqueo.
 * @returns {string[]} resumen
 */
export function bloquearConEscudo(pj, efecto = null, tirada = null) {
    const escudos = escudosQueBloquean(pj, tirada);
    const { resumen } = aplicarEfectosPrevios(pj, efecto, { soloEscudo: true });
    for (const escudo of escudos) {
        if (!escudo.enUso) continue; // ya ha caído por Escudo inhabilitado
        const nombre = escudo.nombre?.trim() || "El escudo";
        escudo.bloqueosRestantes = bloqueosRestantes(escudo) - 1;
        if (escudo.bloqueosRestantes > 0) {
            resumen.push(`${nombre}: puede bloquear ${escudo.bloqueosRestantes} más`);
        } else {
            escudo.enUso = false;
            resumen.push(`${nombre} se baja`);
        }
    }
    pj.calcularCaracteristicas();
    return resumen;
}

/** Levanta un escudo con todos sus bloqueos */
export function levantarEscudo(pj, escudo) {
    escudo.enUso = true;
    escudo.bloqueosRestantes = bloqueosEscudo(escudo);
    pj.calcularCaracteristicas();
}

/** ¿Es un golpe de arte que se puede parar con un arte? (golpes de versiones antiguas no llevan las marcas) */
export const golpeDeArteBloqueable = (golpe) => golpe?.arte === true && golpe.cuerpoACuerpo === true && golpe.imbloqueable !== true;

/** Artes equipadas (y prestadas) con las que puede parar un arte ahora mismo: activas, con PA y, con el escudo
 *  bajado, con la acción de su brazo (levantado gasta un bloqueo en su lugar) */
export function artesParaBloquear(pj) {
    return [...(pj.artes ?? []), ...artesPrestadas(pj)].filter(arte => arte.bloqueaArte === true && !motivoNoUsarArte(pj, arte)
        && (escudoLevantado(pj) || (escudosDe(pj).some(escudo => !motivoEscudoInhabilitado(pj, escudo, "levantar"))
            && puedeGastarVarias(pj, partesDeArte(pj, arte)))));
}

/**
 * Para un arte con otra: gasta sus PA y un bloqueo del escudo levantado o, si está bajado, la acción de su brazo.
 * @returns {{ ok: boolean, resumen: string[], danno?: object[]|null }} como usarArte
 */
export function bloquearArte(pj, arte, gastar = gastarEstricto(pj)) {
    const levantado = escudoLevantado(pj);
    const resultado = usarArte(pj, arte, gastar, { sinAccion: levantado });
    if (resultado.ok && levantado) resultado.resumen.push(...bloquearConEscudo(pj));
    return resultado;
}

/** Pasivas activas que saltan en este bloqueo (tira la probabilidad de cada una) */
export function pasivasAlBloquear(pj, azar = Math.random) {
    return [...(pj.artes ?? []), ...artesPrestadas(pj)]
        .filter(arte => arte.tipo === "pasiva" && arte.alBloquear && arteActiva(pj, arte) && azar() * 100 < arte.alBloquear.probabilidad);
}

/** Golpe que devuelve el daño parado (Rebota rebota) a quien atacó, o null si no hay nada que devolver */
export function golpeDevuelto(pj, golpes, origen) {
    if (!pj.devuelveDanno || !origen?.instancia) return null;
    const cantidad = (valor) => Math.max(0, Math.floor(Number(valor) || 0));
    const total = golpes.reduce((suma, golpe) => suma + cantidad(golpe?.total), 0);
    const elemental = [];
    golpes.flatMap(golpe => (Array.isArray(golpe?.elemental) ? golpe.elemental : [])).forEach(dato => {
        if (cantidad(dato?.cantidad) <= 0) return;
        const igual = elemental.find(e => e.tipo === dato.tipo && e.etiqueta === dato.etiqueta);
        if (igual) igual.cantidad += cantidad(dato.cantidad);
        else elemental.push({ ...dato, cantidad: cantidad(dato.cantidad) });
    });
    if (total <= 0 && !elemental.length) return null;
    return {
        etiqueta: "", total, desglose: [], elemental, notas: ["No se puede bloquear"], imbloqueable: true,
        // La magia física (Akva, Metala) viaja en elemental y solo cuenta en un golpe de magia
        ...(golpes.some(golpe => golpe?.magia === true) ? { magia: true } : {}),
        objetivo: origen.instancia, nombreObjetivo: String(origen.nombre ?? "").trim() || "El atacante"
    };
}
