// scripts/iconos.js
// Iconos SAO en SVG en línea para estados y tipos de daño.
// Mismo estilo que los ficheros de imgs/ (círculo con glifo, partes secundarias al 71 %),
// pero los colores salen de variables CSS para poder tener tres variantes sin ficheros extra:
//   normal  → fondo gris, glifo blanco (por defecto)
//   hover   → fondo blanco, glifo dorado
//   activo  → fondo del color del estado (--color), glifo --color-glifo
// Clases dentro de cada glifo (estilos en secciones.css, bloque "Iconos SAO"):
//   p = relleno principal, s = relleno secundario (71 %), f = recorte con el color de fondo,
//   t = trazo del glifo, o = opacidad secundaria, tf = trazo grueso con el color de fondo (separador).

import { SENALAR_D } from "./siluetasSacro.js";

function estrella(cx, cy, r, clase = "p") {
    const puntos = Array.from({ length: 10 }, (_, i) => {
        const angulo = (-90 + i * 36) * Math.PI / 180;
        const radio = i % 2 ? r * 0.5 : r;
        return `${(cx + radio * Math.cos(angulo)).toFixed(1)},${(cy + radio * Math.sin(angulo)).toFixed(1)}`;
    });
    return `<polygon class="${clase}" points="${puntos.join(" ")}"/>`;
}

function poligonoEstrella(cx, cy, r, rInterior, puntas, clase = "p") {
    const puntos = Array.from({ length: puntas * 2 }, (_, i) => {
        const angulo = (-90 + i * 180 / puntas) * Math.PI / 180;
        const radio = i % 2 ? rInterior : r;
        return `${(cx + radio * Math.cos(angulo)).toFixed(1)},${(cy + radio * Math.sin(angulo)).toFixed(1)}`;
    });
    return `<polygon class="${clase}" points="${puntos.join(" ")}"/>`;
}

/* Silueta (cabeza y hombros) centrada en x; clase "d" = atenuada (tú, en las modalidades de la transfusión) */
const silueta = (x, clase = "p") => `
        <circle class="${clase}" cx="${x}" cy="40" r="9"/>
        <path class="${clase}" d="M${x - 12} 72C${x - 12} 60 ${x - 7} 53 ${x} 53C${x + 7} 53 ${x + 12} 60 ${x + 12} 72Z"/>`;
/* Flecha horizontal de x1 a x2 (punta en x2) */
const flecha = (x1, x2) => {
    const d = x2 > x1 ? -1 : 1;
    return `<path class="t" style="stroke-width:5" d="M${x1} 52H${x2}M${x2 + 7 * d} 45L${x2} 52L${x2 + 7 * d} 59"/>`;
};

/* Puño cerrado (imgs/puño.svg, Font Awesome, 640 x 640): con un borde del color de fondo que lo separa de lo que
   tenga detrás (la estrella del golpe) */
const PUNO_D = "M288 64C305.7 64 320 78.3 320 96L320 208L256 208L256 96C256 78.3 270.3 64 288 64zM160 128C160 110.3 174.3 96 192 96C209.7 96 224 110.3 224 128L224 208L160 208L160 128zM352 128C352 110.3 366.3 96 384 96C401.7 96 416 110.3 416 128L416 224C416 241.7 401.7 256 384 256C366.3 256 352 241.7 352 224L352 128zM448 192C448 174.3 462.3 160 480 160C497.7 160 512 174.3 512 192L512 256C512 273.7 497.7 288 480 288C462.3 288 448 273.7 448 256L448 192zM352 280L352 279.4C361.4 284.8 372.3 288 384 288C397.2 288 409.4 284 419.6 277.2C428.3 302.1 452.1 320 480 320C491.7 320 502.6 316.9 512 311.4L512 320C512 372.3 486.9 418.8 448 448L448 544C448 561.7 433.7 576 416 576L256 576C238.3 576 224 561.7 224 544L224 465.6C206.7 457.7 190.8 446.8 177.1 433.1L165.5 421.5C141.5 397.5 128 364.9 128 331L128 304C128 268.7 156.7 240 192 240L280 240C302.1 240 320 257.9 320 280C320 302.1 302.1 320 280 320L224 320C215.2 320 208 327.2 208 336C208 344.8 215.2 352 224 352L280 352C319.8 352 352 319.8 352 280z";
const PUNO = `<path class="f" style="stroke:var(--fondo);stroke-width:56;stroke-linejoin:round" d="${PUNO_D}"/><path class="p" d="${PUNO_D}"/>`;
/* Persona corriendo (imgs/correr.svg, potrace): icono de la habilidad Atletismo */
const CORRER = `<g transform="translate(18.5 84.6) scale(0.0054 -0.0054)"><path class="p" d="M9270 12789 c-229 -29 -473 -124 -657 -256 -272 -194 -468 -494 -539 -825 -25 -114 -25 -369 -1 -491 94 -472 445 -861 918 -1021 167 -56 260 -70 459 -70 199 0 292 14 459 70 400 135 727 449 864 829 50 141 70 257 71 425 1 176 -11 259 -59 406 -165 505 -614 864 -1166 934 -96 12 -254 11 -349 -1z"/><path class="p" d="M5145 10889 c-80 -12 -193 -69 -252 -127 -42 -41 -1667 -2180 -1780 -2342 -24 -35 -54 -97 -69 -143 -23 -69 -27 -100 -27 -197 -1 -103 2 -124 29 -200 70 -200 212 -329 394 -362 128 -22 284 28 378 123 27 27 397 512 823 1078 l774 1030 443 0 443 1 -19 -27 c-11 -16 -769 -1026 -1684 -2246 l-1664 -2219 -1215 -1 -1214 -2 -68 -27 c-93 -38 -164 -87 -239 -166 -323 -343 -232 -974 171 -1186 134 -70 29 -66 1631 -66 1549 0 1541 0 1705 51 124 38 264 118 331 190 18 19 321 405 674 859 354 454 648 831 655 838 10 11 162 -154 768 -832 417 -465 757 -852 757 -860 0 -9 -140 -728 -311 -1598 -223 -1137 -312 -1611 -316 -1681 -21 -363 196 -688 508 -762 302 -71 612 129 718 465 11 36 180 886 376 1890 195 1004 376 1926 401 2049 40 196 45 239 46 355 0 197 -40 357 -124 486 -27 42 -731 859 -1325 1537 l-55 62 728 968 c400 532 728 969 729 971 1 1 211 -240 467 -535 256 -296 489 -560 517 -586 63 -59 178 -115 260 -127 144 -20 301 37 430 156 98 91 1610 1844 1649 1912 57 100 77 181 76 317 0 87 -5 137 -18 180 -49 163 -154 293 -292 361 -77 39 -79 39 -193 39 -104 -1 -122 -3 -174 -27 -32 -15 -77 -41 -100 -58 -24 -17 -328 -358 -677 -760 -349 -401 -638 -728 -641 -727 -4 1 -354 402 -780 891 -440 506 -796 907 -827 931 -30 24 -80 55 -111 71 -127 62 -38 58 -1401 60 -685 1 -1272 -2 -1305 -7z"/></g>`;

/* Las armas se dibujan en vertical (punta arriba) y se giran 45° como el icono de Combate */
const enDiagonal = (contenido) => `<g transform="rotate(45 50 50)">${contenido}</g>`;

const brazoCopo = (angulo) =>
    `<path class="t" transform="rotate(${angulo} 50 50)" d="M50 18V82M41 25L50 34L59 25M41 75L50 66L59 75"/>`;

/* Signo (+ o −) en un círculo recortado abajo a la derecha, para los botones de añadir y quitar */
const insigniaSigno = (signo) => `
        <circle class="f" cx="70" cy="70" r="20"/>
        <circle class="p" cx="70" cy="70" r="16"/>
        <path class="tf" style="stroke-width:6;stroke-linecap:round" d="${signo}"/>`;

/* Moneda de Cor con un signo (añadir / gastar) */
const monedaConSigno = (signo) => `
        <circle class="p" cx="42" cy="42" r="26"/>
        <circle class="f" cx="42" cy="42" r="18"/>
        <path class="t" d="M50 33A12 12 0 1 0 50 51"/>
        ${insigniaSigno(signo)}`;

/* Candado abierto (desbloqueo de arte); pequeño y arriba a la izquierda si lleva signo */
const candado = (x = 0, y = 0, escala = 1) => `
        <g transform="translate(${x} ${y}) scale(${escala})">
            <path class="t" style="stroke-width:8" d="M34 46V30A16 16 0 0 1 66 30V32"/>
            <rect class="p" x="24" y="44" width="52" height="40" rx="7"/>
            <circle class="f" cx="50" cy="60" r="6"/>
            <rect class="f" x="47" y="62" width="6" height="12" rx="2"/>
        </g>`;
/* Bala vertical, punta arriba (armas de fuego: recargar y vaciar el cargador) */
const bala = (x, y) => `<g transform="translate(${x} ${y})">
        <path class="p" d="M0 14Q0 3 6 0Q12 3 12 14V34H0Z"/><rect class="s" x="0" y="27" width="12" height="7"/></g>`;
const balasConSigno = (signo) => `${bala(20, 26)}${bala(37, 20)}${bala(54, 26)}${insigniaSigno(signo)}`;

const ARMA_FUEGO = `
        <rect class="p" x="16" y="30" width="66" height="16" rx="3"/>
        <rect class="s" x="60" y="30" width="22" height="16" rx="3"/>
        <path class="p" d="M22 44H46L40 82H18Z"/>
        <path class="t" style="stroke-width:5" d="M46 47V58H56"/>
        <rect class="f" x="70" y="35" width="8" height="6" rx="1"/>`;

const candadoConSigno = (signo) => `${candado(-4, -6, 0.82)}${insigniaSigno(signo)}`;

/* Corona (puntos de ego); pequeña y arriba a la izquierda si lleva signo */
const corona = (x = 0, y = 0, escala = 1) => `
        <g transform="translate(${x} ${y}) scale(${escala})">
            <polygon class="p" points="18,34 34,52 50,24 66,52 82,34 76,72 24,72"/>
            <polygon class="s" points="50,24 66,52 82,34 76,72 50,72"/>
            <rect class="p" x="24" y="76" width="52" height="8" rx="3"/>
            <circle class="f" cx="50" cy="60" r="5"/>
        </g>`;
const coronaConSigno = (signo) => `${corona(-4, -6, 0.82)}${insigniaSigno(signo)}`;

/* Estrella de impacto de Combate (centrada en 54, 47.5), reutilizada en los demás iconos de atacar */
const ESTRELLA_IMPACTO = `
            <polygon class="s" points="54,30.604 60.833,22 62.448,32.868 72.667,28.833 68.632,39.052 79.5,40.667 70.896,47.5 79.5,54.333 68.632,55.948 72.667,66.167 62.448,62.132 60.833,73 54,64.396 47.167,73 45.552,62.132 35.333,66.167 39.368,55.948 28.5,54.333 37.104,47.5 28.5,40.667 39.368,39.052 35.333,28.833 45.552,32.868 47.167,22"/>
            <polygon class="f" points="54,36.567 58.421,31 59.466,38.032 66.079,35.421 63.468,42.034 70.5,43.079 64.933,47.5 70.5,51.921 63.468,52.966 66.079,59.579 59.466,56.968 58.421,64 54,58.433 49.579,64 48.534,56.968 41.921,59.579 44.532,52.966 37.5,51.921 43.067,47.5 37.5,43.079 44.532,42.034 41.921,35.421 48.534,38.032 49.579,31"/>`;

const GLIFOS = {
    fuego: `
        <path class="s" d="M50 16C59 31 73 40 71 60C70 74 61 83 50 83C39 83 30 74 29 62C28 49 37 43 40 32C44 40 46 45 47 50C50 39 53 29 50 16Z"/>
        <path class="p" d="M50 48C57 57 62 62 61 70C60 77 55 82 50 82C45 82 40 77 40 70C40 63 46 58 50 48Z"/>`,
    electricidad: `
        <polygon class="p" points="58,14 28,56 47,56 40,86 72,42 53,42"/>
        <polygon class="s" points="58,14 28,56 47,56"/>`,
    hielo: brazoCopo(0) + brazoCopo(60) + brazoCopo(120),
    luz: `
        <circle class="p" cx="50" cy="50" r="14"/>
        <path class="t o" d="M50 16V26M50 74V84M16 50H26M74 50H84M26 26L33 33M67 67L74 74M74 26L67 33M33 67L26 74"/>`,
    oscuridad: `
        <path class="p" d="M56 18A32 32 0 1 0 82 64A26 26 0 0 1 56 18Z"/>
        ${estrella(70, 30, 8, "s")}`,
    paralisis: `
        <path class="t" d="M38 46V37A12 12 0 0 1 62 37V46"/>
        <rect class="p" x="30" y="45" width="40" height="32" rx="5"/>
        <polygon class="f" points="53,50 43,63 50,63 47,73 57,59 50,59"/>`,
    veneno: `
        <rect class="s" x="43" y="21" width="14" height="20"/>
        <rect class="p" x="39" y="17" width="22" height="6" rx="2"/>
        <circle class="p" cx="50" cy="60" r="22"/>
        <circle class="f" cx="43" cy="63" r="4"/>
        <circle class="f" cx="56" cy="54" r="3"/>
        <circle class="f" cx="54" cy="69" r="5"/>`,
    hemorragia: `
        <path class="p" d="M44 18C44 18 24 47 24 61A20 20 0 0 0 64 61C64 47 44 18 44 18Z"/>
        <path class="s" d="M70 44C70 44 60 58 60 64A10 10 0 0 0 80 64C80 58 70 44 70 44Z"/>`,
    regeneracion: `
        <path class="p" d="M50 80C22 61 19 41 31 32C40 26 47 30 50 37C53 30 60 26 69 32C81 41 78 61 50 80Z"/>
        <rect class="f" x="46" y="40" width="8" height="24" rx="1"/>
        <rect class="f" x="38" y="48" width="24" height="8" rx="1"/>`,
    // Puñetazo (atacar con la mano libre) y patada (desde la armadura), 05-combate-y-estados.md §1.1: con la estrella
    // de impacto de Combate, como los demás botones de atacar (elegidos en tests/demoIconosAtaque.html, B y B)
    puno: `
        <g transform="translate(60 42) rotate(5.5) scale(0.95) translate(-54 -47.5)">${ESTRELLA_IMPACTO}</g>
        <g transform="translate(40 56) rotate(-12) scale(0.11) translate(-320 -320)">${PUNO}</g>`,
    patada: `
        <g transform="translate(64 36) rotate(5.5) scale(0.85) translate(-54 -47.5)">${ESTRELLA_IMPACTO}</g>
        <g transform="translate(42 56) rotate(-38) scale(0.78) translate(-61 -48)">
            <path class="tf" style="stroke-width:10" d="M36 10H58V52L76 57C85 60 88 67 86 76H36Z"/>
            <path class="p" d="M36 10H58V52L76 57C85 60 88 67 86 76H36Z"/>
            <rect class="f" x="36" y="70" width="52" height="4"/>
            <rect class="s" x="36" y="10" width="22" height="7" rx="2"/>
        </g>`,
    // Cinturón (accesorio con inventario propio): correa con hebilla y dos bolsas
    cinturon: `
        <rect class="s" x="17" y="56" width="16" height="17" rx="3"/>
        <rect class="s" x="67" y="56" width="16" height="17" rx="3"/>
        <rect class="p" x="8" y="40" width="84" height="18" rx="4"/>
        <rect class="f" x="36" y="33" width="28" height="32" rx="5"/>
        <rect class="p" x="40" y="37" width="20" height="24" rx="3"/>
        <rect class="f" x="45" y="42" width="10" height="14" rx="1"/>
        <rect class="p" x="48" y="47" width="14" height="4" rx="1"/>`,
    anticuracion: `
        <path class="p" d="M50 80C22 61 19 41 31 32C40 26 47 30 50 37C53 30 60 26 69 32C81 41 78 61 50 80Z"/>
        <rect class="f" x="46" y="40" width="8" height="24" rx="1"/>
        <rect class="f" x="38" y="48" width="24" height="8" rx="1"/>
        <path class="tf" d="M22 78L78 22"/>
        <path class="t" d="M22 78L78 22"/>`,
    /* Rotura de armadura: peto con una grieta en zigzag */
    rotura: `
        <path class="p" d="M30 22L42 18C44 24 56 24 58 18L70 22L80 36L70 42V80H30V42L20 36Z"/>
        <path class="s" d="M50 23C55 23 57 21 58 18L70 22L80 36L70 42V80H50Z"/>
        <path class="t" style="stroke:var(--fondo);stroke-width:5" d="M54 22L44 40L56 50L42 64L52 80"/>`,
    /* Escudo inhabilitado: escudo tachado */
    escudoInhabilitado: `
        <path class="p" d="M50 16L76 24V46C76 64 64 76 50 84C36 76 24 64 24 46V24Z"/>
        <path class="s" d="M50 16L76 24V46C76 64 64 76 50 84Z"/>
        <path class="tf" d="M20 80L80 20"/>
        <path class="t" d="M20 80L80 20"/>`,
    /* Soñar despierto: luna creciente sobre una nube */
    sonarDespierto: `
        <path class="s" d="M50 14A24 24 0 1 0 74 46A18 18 0 1 1 50 14Z"/>
        <path class="p" d="M26 80A12 12 0 0 1 28 56A16 16 0 0 1 58 52A12 12 0 0 1 76 64A8 8 0 0 1 76 80Z"/>`,
    aturdido: `
        <ellipse class="t o" cx="50" cy="54" rx="30" ry="13"/>
        ${estrella(50, 38, 13)}
        ${estrella(27, 64, 11)}
        ${estrella(73, 64, 11)}`,
    cegado: `
        <path class="p" d="M16 50C30 28 70 28 84 50C70 72 30 72 16 50Z"/>
        <circle class="f" cx="50" cy="50" r="11"/>
        <path class="tf" d="M27 77L73 23"/>
        <path class="t" d="M27 77L73 23"/>`,
    dormido: `
        <path class="t" d="M24 48H50L24 76H50"/>
        <path class="t o" d="M56 30H72L56 48H72"/>
        <path class="t o" d="M72 14H82L72 26H82"/>`,
    wither: `
        <path class="p" d="M50 20C34 20 26 32 26 45C26 54 31 60 36 63V76H64V63C69 60 74 54 74 45C74 32 66 20 50 20Z"/>
        <circle class="f" cx="40" cy="46" r="7"/>
        <circle class="f" cx="60" cy="46" r="7"/>
        <polygon class="f" points="50,54 46,62 54,62"/>
        <rect class="f" x="42" y="67" width="3" height="9"/>
        <rect class="f" x="48.5" y="67" width="3" height="9"/>
        <rect class="f" x="55" y="67" width="3" height="9"/>`,
    embriaguez: `
        <rect class="p" x="28" y="34" width="32" height="44" rx="5"/>
        <path class="t" d="M60 44H67A7 7 0 0 1 74 51V60A7 7 0 0 1 67 67H60"/>
        <rect class="f" x="35" y="44" width="4" height="26" rx="2"/>
        <rect class="f" x="47" y="44" width="4" height="26" rx="2"/>
        <path class="s" d="M25 37C24 27 35 24 40 29C42 22 53 22 55 29C60 24 68 29 63 37Z"/>`,
    fisico: `
        <path class="p" d="M76 15L85 24L47 62L38 53Z"/>
        <path class="s" d="M76 15L85 24L42 58Z"/>
        <path class="t" d="M30 49L51 70"/>
        <path class="t" d="M37 63L28 72"/>
        <circle class="p" cx="24" cy="76" r="6"/>`,
    elemental: `
        <polygon class="p" points="48,16 55,43 82,50 55,57 48,84 41,57 14,50 41,43"/>
        <polygon class="s" points="76,14 79,21 86,24 79,27 76,34 73,27 66,24 73,21"/>
        <polygon class="s" points="74,62 76,67 81,69 76,71 74,76 72,71 67,69 72,67"/>`,

    /* Armas y escudos (botón Usar); claves = tipos de ARMAS en equipamiento.js */
    cuchillo: enDiagonal(`
        <polygon class="p" points="45,62 45,36 55,24 55,62"/>
        <polygon class="s" points="50,30 55,24 55,62 50,62"/>
        <rect class="p" x="38" y="62" width="24" height="5" rx="2"/>
        <rect class="p" x="46" y="67" width="8" height="18" rx="3"/>`),
    espada: enDiagonal(`
        <polygon class="p" points="45,62 45,22 50,12 55,22 55,62"/>
        <polygon class="s" points="50,12 55,22 55,62 50,62"/>
        <rect class="p" x="35" y="62" width="30" height="5" rx="2"/>
        <rect class="p" x="47" y="67" width="6" height="14"/>
        <circle class="p" cx="50" cy="84" r="4.5"/>`),
    estoque: enDiagonal(`
        <polygon class="p" points="48,62 48,18 50,10 52,18 52,62"/>
        <path class="p" d="M37 60A13 13 0 0 0 63 60Z"/>
        <path class="s" d="M50 60H63A13 13 0 0 1 50 73Z"/>
        <rect class="p" x="47.5" y="70" width="5" height="12"/>
        <circle class="p" cx="50" cy="84" r="4"/>`),
    maza: enDiagonal(`
        <rect class="p" x="46.5" y="40" width="7" height="46" rx="3"/>
        ${poligonoEstrella(50, 30, 19, 12, 8)}
        <circle class="s" cx="50" cy="30" r="9"/>`),
    lanza: enDiagonal(`
        <rect class="p" x="47.5" y="30" width="5" height="58" rx="2"/>
        <polygon class="p" points="50,8 58,24 50,34 42,24"/>
        <polygon class="s" points="50,8 58,24 50,34"/>
        <rect class="s" x="44" y="34" width="12" height="4" rx="2"/>`),
    espadon: enDiagonal(`
        <polygon class="p" points="43,64 43,20 50,8 57,20 57,64"/>
        <polygon class="s" points="50,8 57,20 57,64 50,64"/>
        <rect class="p" x="30" y="63" width="40" height="6" rx="3"/>
        <rect class="p" x="46.5" y="69" width="7" height="16"/>
        <circle class="p" cx="50" cy="88" r="5"/>`),
    martillo_guerra: enDiagonal(`
        <rect class="p" x="46.5" y="34" width="7" height="54" rx="3"/>
        <rect class="p" x="28" y="16" width="44" height="20" rx="3"/>
        <rect class="s" x="28" y="16" width="12" height="20" rx="3"/>
        <polygon class="s" points="72,20 82,26 72,32"/>`),
    hacha: enDiagonal(`
        <rect class="p" x="46.5" y="14" width="7" height="74" rx="3"/>
        <path class="p" d="M53 20C72 18 82 32 80 50C72 43 63 42 53 46Z"/>
        <path class="s" d="M53 33C64 31 74 36 80 50C72 43 63 42 53 46Z"/>
        <polygon class="s" points="46.5,26 36,30 46.5,36"/>`),
    escudo: `
        <path class="p" d="M50 16L76 24V46C76 64 64 76 50 84C36 76 24 64 24 46V24Z"/>
        <path class="s" d="M50 16L76 24V46C76 64 64 76 50 84Z"/>
        <path class="t" d="M50 30V66M38 44H62" style="stroke:var(--fondo)"/>`,
    gran_escudo: `
        <path class="p" d="M27 16H73V58C73 72 63 81 50 86C37 81 27 72 27 58Z"/>
        <path class="s" d="M50 16H73V58C73 72 63 81 50 86Z"/>
        <circle class="f" cx="50" cy="48" r="9"/>
        <circle class="p" cx="50" cy="48" r="4"/>`,
    /* Armas de fuego (armasFuego.js): pistola (una mano) y fusil (dos manos); recargar y vaciar el cargador */
    arma_fuego: ARMA_FUEGO,
    armaFuego: ARMA_FUEGO,
    arma_fuego_larga: `
        <rect class="p" x="40" y="40" width="50" height="7" rx="2"/>
        <rect class="p" x="34" y="36" width="26" height="16" rx="3"/>
        <path class="p" d="M10 42L36 38V54L18 64L10 60Z"/>
        <path class="s" d="M10 52L36 46V54L18 64L10 60Z"/>
        <path class="p" d="M44 50H54L50 66H42Z"/>
        <rect class="s" x="42" y="27" width="20" height="7" rx="3"/>`,
    recargar: balasConSigno("M70 61V79M61 70H79"),
    vaciarCargador: balasConSigno("M61 70H79"),
    /* Sonido (botón de silencio de la cabecera) */
    sonido: `
        <polygon class="p" points="20,40 34,40 52,24 52,76 34,60 20,60"/>
        <path class="t o" d="M62 38A16 16 0 0 1 62 62"/>
        <path class="t o" d="M70 29A28 28 0 0 1 70 71"/>`,
    silencio: `
        <polygon class="p" points="20,40 34,40 52,24 52,76 34,60 20,60"/>
        <path class="t" d="M62 40L80 60M80 40L62 60"/>`,

    /* Accesorios */
    accesorio: `
        <circle class="t" cx="50" cy="60" r="18" style="stroke-width:8"/>
        <polygon class="p" points="50,18 61,30 50,42 39,30"/>
        <polygon class="s" points="50,18 61,30 50,42"/>`,
    bloqueado: `
        <path class="t" d="M38 46V37A12 12 0 0 1 62 37V46"/>
        <rect class="p" x="30" y="45" width="40" height="32" rx="5"/>
        <circle class="f" cx="50" cy="57" r="4.5"/>
        <rect class="f" x="48" y="58" width="4" height="11" rx="1"/>`,

    /* Valores de combate (defensa usa "escudo" y daño CaC usa "espada") */
    iniciativa: `
        <rect class="p" x="28" y="14" width="44" height="6" rx="2"/>
        <rect class="p" x="28" y="80" width="44" height="6" rx="2"/>
        <path class="t" style="stroke-width:5" d="M35 20C35 38 47 42 47 50C47 58 35 62 35 80M65 20C65 38 53 42 53 50C53 58 65 62 65 80"/>
        <polygon class="s" points="40,30 60,30 50,44"/>
        <polygon class="p" points="38,78 62,78 50,64"/>`,
    armadura: `
        <path class="p" d="M30 22L42 18C44 24 56 24 58 18L70 22L80 36L70 42V80H30V42L20 36Z"/>
        <path class="s" d="M50 23C55 23 57 21 58 18L70 22L80 36L70 42V80H50Z"/>
        <path class="t" style="stroke:var(--fondo);stroke-width:4" d="M38 54H62M38 66H62"/>`,
    movimiento: `
        <path class="p" d="M36 16H56V54L76 62C82 64 84 70 84 76V78H36Z"/>
        <rect class="s" x="33" y="14" width="26" height="9" rx="2"/>
        <rect class="s" x="36" y="78" width="48" height="7" rx="2"/>`,
    distancia: enDiagonal(`
        <rect class="p" x="48.5" y="24" width="3" height="58"/>
        <polygon class="p" points="50,8 59,26 41,26"/>
        <polygon class="s" points="48.5,70 39,80 39,90 48.5,80"/>
        <polygon class="s" points="51.5,70 61,80 61,90 51.5,80"/>`),
    magia: `
        ${enDiagonal(`<rect class="p" x="46.5" y="42" width="7" height="46" rx="3"/>
        <rect class="s" x="46.5" y="42" width="7" height="9"/>`)}
        ${estrella(38, 36, 15)}
        ${estrella(70, 22, 7, "s")}
        ${estrella(18, 66, 6, "s")}`,
    aguante: `
        <path class="p" d="M50 80C22 61 19 41 31 32C40 26 47 30 50 37C53 30 60 26 69 32C81 41 78 61 50 80Z"/>
        <path class="tf" style="stroke-width:5;stroke-linejoin:round" d="M22 52H37L43 41L51 63L57 50H78"/>`,
    perspicacia: `
        <path class="p" d="M54 16C38 16 26 28 26 44C26 52 29 58 32 62V84H56V75H64C68 75 70 71 70 67V59L77 55L70 46C70 28 66 16 54 16Z"/>
        <path class="f" d="M48 30L59 34V45C59 51 55 56 48 59C41 56 37 51 37 45V34Z"/>`,
    percepcion: `
        <path class="p" d="M14 50C29 27 71 27 86 50C71 73 29 73 14 50Z"/>
        <circle class="f" cx="50" cy="50" r="14"/>
        <circle class="p" cx="50" cy="50" r="7"/>
        <circle class="f" cx="54" cy="46" r="2.5"/>`,

    /* Tipos de objeto (el equipamiento usa el icono de su arma, "armadura" o "accesorio") */
    comida: `
        <path class="p" d="M50 34C40 26 24 30 24 50C24 70 38 84 50 80C62 84 76 70 76 50C76 30 60 26 50 34Z"/>
        <path class="s" d="M50 34C60 26 76 30 76 50C76 70 62 84 50 80Z"/>
        <path class="t" d="M50 34C50 26 53 20 58 16"/>
        <path class="p" d="M53 26C57 17 66 14 73 16C71 24 63 28 53 26Z"/>`,
    pocion: `
        <rect class="p" x="41" y="12" width="18" height="8" rx="2"/>
        <path class="p" d="M44 20H56V38L74 70C78 78 72 86 64 86H36C28 86 22 78 26 70L44 38Z"/>
        <path class="f" d="M33 62H67L71 71C73 76 70 80 65 80H35C30 80 27 76 29 71Z"/>
        <circle class="s" cx="45" cy="70" r="3"/>
        <circle class="s" cx="56" cy="74" r="2.5"/>`,
    cristal: `
        <polygon class="p" points="50,12 72,34 50,88 28,34"/>
        <polygon class="s" points="50,12 72,34 50,88"/>
        <path class="tf" style="stroke-width:4" d="M28 34H72"/>`,
    // Aligi: ofrecer la energía de Sacro de una mano. La mano que señala de imgs/señalar.svg (siluetasSacro.js) con un
    // halo y una estrella de energía en la punta del índice (opción D de tests/demoSacro.html)
    aligi: `
        <circle class="s" cx="44.5" cy="30" r="14"/>
        <g transform="translate(30 90) scale(0.0046875 -0.0046875)"><path class="p" d="${SENALAR_D}"/></g>
        ${poligonoEstrella(44.5, 30, 9, 3.5, 4, "p")}`,
    // Transfusión de sangre (13-sacro.md §9): dos gotas con una flecha de una a otra
    // Transfusión (imgs/transfusion.svg): bolsa de sangre arriba a la derecha y su tubo hasta un corazón
    transfusion: `
        <rect class="s" x="54" y="13" width="20" height="7" rx="2"/>
        <rect class="s" x="48" y="18" width="32" height="38" rx="7"/>
        <path class="p" d="M48 36H80V49A7 7 0 0 1 73 56H55A7 7 0 0 1 48 49Z"/>
        <path class="t" style="stroke-width:5" d="M64 56V62Q64 70 56 70H50"/>
        <path class="p" d="M31 64C27 56 13 56 13 68C13 76 23 82 31 87C39 82 49 76 49 68C49 56 35 56 31 64Z"/>`,
    // Modalidades de la transfusión (#modalTransfusion): tú en gris (atenuado), los demás en sólido
    transfusionDar: `${silueta(24, "d")}${flecha(40, 60)}${silueta(76)}`,
    transfusionQuitar: `${silueta(24, "d")}${flecha(60, 40)}${silueta(76)}`,
    transfusionOtro: `${silueta(24)}${flecha(40, 60)}${silueta(76)}`,
    // Akva (elemento de Sacro, agua): una gota con su brillo
    akva: `
        <path class="p" d="M50 12C50 12 24 46 24 63A26 26 0 0 0 76 63C76 46 50 12 50 12Z"/>
        <path class="s" d="M50 12C50 12 76 46 76 63A26 26 0 0 1 50 89Z"/>
        <path class="tf" style="stroke-width:5" d="M36 62A14 14 0 0 0 46 76"/>`,
    // Metala (elemento de Sacro, metal): dos lingotes apilados
    metala: `
        <polygon class="s" points="20,62 30,48 70,48 80,62"/>
        <polygon class="p" points="14,80 24,64 76,64 86,80"/>
        <polygon class="p" points="32,44 40,30 60,30 68,44"/>
        <path class="tf" style="stroke-width:3" d="M24 64H76M40 30H60"/>`,
    // Cristal elemental (arma arrojadiza que guarda un elemento de Sacro): el cristal con un destello
    cristalElemental: `
        <polygon class="p" points="44,14 64,34 44,86 24,34"/>
        <polygon class="s" points="44,14 64,34 44,86"/>
        <path class="tf" style="stroke-width:4" d="M24 34H64"/>
        ${poligonoEstrella(72, 66, 14, 5, 4, "p")}
        ${poligonoEstrella(74, 28, 8, 3, 4, "s")}`,
    // Cristal de mascota (mascotas.js): el cristal con una huella al lado
    cristalMascota: `
        <polygon class="p" points="38,12 56,30 38,78 20,30"/>
        <polygon class="s" points="38,12 56,30 38,78"/>
        <path class="tf" style="stroke-width:4" d="M20 30H56"/>
        <ellipse class="p" cx="70" cy="74" rx="11" ry="9"/>
        <circle class="p" cx="58" cy="58" r="5"/>
        <circle class="p" cx="70" cy="53" r="5"/>
        <circle class="p" cx="82" cy="58" r="5"/>`,
    material: `
        <polygon class="p" points="50,16 80,32 80,68 50,84 20,68 20,32"/>
        <polygon class="s" points="50,50 80,32 80,68 50,84"/>
        <path class="tf" style="stroke-width:4;stroke-linejoin:round" d="M20 32L50 50L80 32M50 50V84"/>`,
    arrojadiza: `
        ${enDiagonal(`<polygon class="p" points="50,10 58,28 56,56 44,56 42,28"/>
        <polygon class="s" points="50,10 58,28 56,56 50,56"/>
        <rect class="p" x="38" y="56" width="24" height="6" rx="2"/>
        <rect class="p" x="46" y="62" width="8" height="18" rx="3"/>`)}
        <path class="t o" d="M14 66L28 52M22 80L34 68M34 88L42 80"/>`,

    /* Cor: dos monedas apiladas con una C */
    cor: `
        <circle class="s" cx="57" cy="57" r="27"/>
        <circle class="p" cx="45" cy="45" r="27"/>
        <circle class="f" cx="45" cy="45" r="19"/>
        <path class="t" d="M53 36A12 12 0 1 0 53 54"/>`,
    /* Añadir y gastar Cor: moneda con + o − abajo a la derecha */
    corMas: monedaConSigno("M70 58V82M58 70H82"),
    corMenos: monedaConSigno("M58 70H82"),
    /* Desbloqueos de arte: candado abierto; con + o − para los botones */
    /* Objeto clave: una llave */
    llave: `
        <circle class="p" cx="34" cy="50" r="16"/>
        <circle class="ic-fondo" cx="34" cy="50" r="6"/>
        <path class="p" d="M48 45H84V55H78V64H70V55H64V62H56V55H48Z"/>
        <path class="s" d="M48 50H84V55H78V64H70V55H64V62H56V55H48Z"/>`,
    /* Puntos de ego: corona; con + o − para los botones */
    ego: corona(),
    egoMas: coronaConSigno("M70 58V82M58 70H82"),
    egoMenos: coronaConSigno("M58 70H82"),
    desbloqueo: candado(),
    desbloqueoMas: candadoConSigno("M70 58V82M58 70H82"),
    desbloqueoMenos: candadoConSigno("M58 70H82"),

    /* Acciones de los objetos y menús */
    inventario: `
        <path class="p" d="M30 38H70L78 80C79 84 76 86 72 86H28C24 86 21 84 22 80Z"/>
        <path class="t" d="M40 38V30C40 20 60 20 60 30V38"/>
        <rect class="s" x="26" y="34" width="48" height="9" rx="3"/>`,
    /* Inventario rápido del máster: la bolsa con un rayo */
    inventarioRapido: `
        <path class="p" d="M30 38H70L78 80C79 84 76 86 72 86H28C24 86 21 84 22 80Z"/>
        <path class="t" d="M40 38V30C40 20 60 20 60 30V38"/>
        <path class="f" d="M54 46L38 66H50L46 80L62 60H50Z"/>`,
    /* Deshacer: flecha que vuelve hacia atrás */
    deshacer: `
        <path class="t" d="M34 42H60C72 42 80 50 80 60C80 70 72 78 60 78H40"/>
        <path class="p" d="M18 42L40 24V60Z"/>`,
    /* Trueque: dos flechas, cada una hacia el lado contrario */
    /* Recompensas del máster (interfazRecompensas.js): caja de regalo con lazo */
    recompensa: `
        <rect class="p" x="20" y="44" width="60" height="38" rx="3"/>
        <rect class="s" x="16" y="32" width="68" height="14" rx="3"/>
        <rect class="f" x="45" y="32" width="10" height="50"/>
        <path class="t" d="M50 32C42 18 28 20 32 28C35 33 44 32 50 32C56 32 65 33 68 28C72 20 58 18 50 32Z"/>`,
    trueque: `
        <path class="p" d="M18 32H62V20L82 38L62 56V44H18Z"/>
        <path class="s" d="M82 62H38V50L18 68L38 86V74H82Z"/>`,
    baul: `
        <rect class="p" x="16" y="42" width="68" height="38" rx="4"/>
        <path class="s" d="M16 42V36C16 26 24 20 34 20H66C76 20 84 26 84 36V42Z"/>
        <rect class="f" x="16" y="42" width="68" height="4"/>
        <rect class="f" x="43" y="44" width="14" height="16" rx="2"/>`,
    /* Combate (copiado de imgs/combate.svg) es el botón de atacar con un arma; usarHabilidad (la silueta antigua de
       imgs/atletismo.svg), el de usar una habilidad de reliquia o un efecto. */
    combate: `
        <g transform="rotate(5.5 54 47.5)">
            <polygon class="s" points="54,30.604 60.833,22 62.448,32.868 72.667,28.833 68.632,39.052 79.5,40.667 70.896,47.5 79.5,54.333 68.632,55.948 72.667,66.167 62.448,62.132 60.833,73 54,64.396 47.167,73 45.552,62.132 35.333,66.167 39.368,55.948 28.5,54.333 37.104,47.5 28.5,40.667 39.368,39.052 35.333,28.833 45.552,32.868 47.167,22"/>
            <polygon class="f" points="54,36.567 58.421,31 59.466,38.032 66.079,35.421 63.468,42.034 70.5,43.079 64.933,47.5 70.5,51.921 63.468,52.966 66.079,59.579 59.466,56.968 58.421,64 54,58.433 49.579,64 48.534,56.968 41.921,59.579 44.532,52.966 37.5,51.921 43.067,47.5 37.5,43.079 44.532,42.034 41.921,35.421 48.534,38.032 49.579,31"/>
        </g>
        <g transform="rotate(20.5 37 48.75)">
            <rect class="f" x="25.5" y="11.25" width="23" height="75"/>
            <polygon class="s" points="37,11.5 29.5,18 29.5,66.5 44.5,66.5 44.5,18 37,11.5"/>
            <polygon class="p" points="29.5,18 29.5,66.5 37,66.5 37,11.5"/>
            <rect class="p" x="32.75" y="69" width="8.5" height="17"/>
            <rect class="p" x="27.5" y="66" width="19" height="4"/>
        </g>`,
    // Usar un escudo: la estrella de impacto de Combate con un escudo en lugar de la espada
    usarEscudo: `
        <g transform="rotate(5.5 54 47.5)">
            <polygon class="s" points="54,30.604 60.833,22 62.448,32.868 72.667,28.833 68.632,39.052 79.5,40.667 70.896,47.5 79.5,54.333 68.632,55.948 72.667,66.167 62.448,62.132 60.833,73 54,64.396 47.167,73 45.552,62.132 35.333,66.167 39.368,55.948 28.5,54.333 37.104,47.5 28.5,40.667 39.368,39.052 35.333,28.833 45.552,32.868 47.167,22"/>
            <polygon class="f" points="54,36.567 58.421,31 59.466,38.032 66.079,35.421 63.468,42.034 70.5,43.079 64.933,47.5 70.5,51.921 63.468,52.966 66.079,59.579 59.466,56.968 58.421,64 54,58.433 49.579,64 48.534,56.968 41.921,59.579 44.532,52.966 37.5,51.921 43.067,47.5 37.5,43.079 44.532,42.034 41.921,35.421 48.534,38.032 49.579,31"/>
        </g>
        <g transform="translate(37 50) rotate(-12) scale(0.66) translate(-50 -50)">
            <path class="tf" style="stroke-width:12" d="M50 16L76 24V46C76 64 64 76 50 84C36 76 24 64 24 46V24Z"/>
            <path class="p" d="M50 16L76 24V46C76 64 64 76 50 84C36 76 24 64 24 46V24Z"/>
            <path class="s" d="M50 16L76 24V46C76 64 64 76 50 84Z"/>
            <path class="t" d="M50 30V66M38 44H62" style="stroke:var(--fondo)"/>
        </g>`,
    usarHabilidad: `
        <clipPath id="sao-recorte-circulo"><circle cx="50" cy="50" r="50"/></clipPath>
        <g clip-path="url(#sao-recorte-circulo)">
            <circle class="p" style="opacity:.1" cx="50" cy="62.5" r="37.5"/>
            <circle class="p" style="opacity:.2" cx="50" cy="70" r="30"/>
            <polygon class="p" points="53.697,71.722 53.318,70.016 55.783,67.741 56.541,57.599 52.75,53.333 47.252,53.333 43.46,57.599 44.219,67.741 46.683,70.016 46.304,71.722 38.5,73.543 38.5,98.775 39.479,106.414 39.077,110 60.924,110 60.522,106.414 62.418,91.627 66.666,110 71.6,110 65.072,74.376"/>
            <polygon class="p" points="46.088,85.333 38.903,85.167 22.122,40.357 26.512,39.583"/>
        </g>
        <rect class="p" x="26.5" y="29.5" width="58" height="6" transform="rotate(-23 50 50)"/>`,
    /* Ver / ocultar (filtro de modificadores personalizados) */
    ver: `
        <path class="p" d="M12 50C24 30 38 22 50 22C62 22 76 30 88 50C76 70 62 78 50 78C38 78 24 70 12 50Z"/>
        <circle class="f" cx="50" cy="50" r="17"/>
        <circle class="p" cx="50" cy="50" r="9"/>`,
    ocultar: `
        <path class="p" d="M12 50C24 30 38 22 50 22C62 22 76 30 88 50C76 70 62 78 50 78C38 78 24 70 12 50Z"/>
        <circle class="f" cx="50" cy="50" r="17"/>
        <circle class="p" cx="50" cy="50" r="9"/>
        <path class="tf" style="stroke-width:16" d="M22 80L78 20"/>
        <path class="t" style="stroke-width:7" d="M22 80L78 20"/>`,
    descartar: `
        <rect class="p" x="22" y="22" width="56" height="8" rx="2"/>
        <rect class="s" x="41" y="14" width="18" height="8" rx="2"/>
        <path class="p" d="M28 34H72L67 84H33Z"/>
        <path class="tf" style="stroke-width:4" d="M42 42V76M58 42V76"/>`,
    editar: enDiagonal(`
        <rect class="s" x="41" y="10" width="18" height="10" rx="3"/>
        <rect class="p" x="41" y="22" width="18" height="46"/>
        <polygon class="p" points="41,70 59,70 50,88"/>
        <polygon class="f" points="47,80 53,80 50,86"/>`),
    usar: `
        <circle class="t o" cx="50" cy="50" r="27"/>
        <circle class="p" cx="50" cy="50" r="15"/>`,
    amigos: `
        <circle class="s" cx="64" cy="34" r="11"/>
        <path class="s" d="M50 76C50 60 56 52 64 52C74 52 82 60 82 76Z"/>
        <circle class="p" cx="40" cy="40" r="13"/>
        <path class="p" d="M16 82C16 64 27 56 40 56C53 56 64 64 64 82Z"/>`,
    artes: `
        ${estrella(48, 54, 30)}
        ${estrella(78, 22, 9, "s")}
        ${estrella(20, 22, 6, "s")}`,
    /* Artes: activa (destello de cuatro puntas), pasiva (aura) y sin equipar (estrella hueca) */
    arteActiva: `
        ${poligonoEstrella(50, 50, 38, 11, 4)}
        ${poligonoEstrella(50, 50, 22, 8, 4, "s")}
        <circle class="f" cx="50" cy="50" r="6"/>`,
    artePasiva: `
        <circle class="t o" cx="50" cy="50" r="31"/>
        <circle class="t" style="stroke-width:5" cx="50" cy="50" r="22" stroke-dasharray="8 6"/>
        ${estrella(50, 50, 14)}`,
    /* Habilidad onírica (Underworld): luna creciente con una estrella */
    onirica: `
        <path class="p" d="M58 14A36 36 0 1 0 86 62A28 28 0 1 1 58 14Z"/>
        ${estrella(70, 34, 9, "s")}`,
    /* Diario del protagonista: libro con páginas */
    diario: `
        <path class="p" d="M30 20H70V80H36A6 6 0 0 1 30 74Z"/>
        <path class="tf" style="stroke-width:4" d="M30 70A6 6 0 0 1 36 66H70"/>
        <path class="tf" style="stroke-width:4" d="M42 34H60M42 44H60"/>`,
    /* Formato del diario: título (T grande con una línea pequeña), negrita, cursiva, subrayado y listas */
    titulo: `
        <path class="t" style="stroke-width:9" d="M28 28H62M45 28V72"/>
        <path class="t o" style="stroke-width:5" d="M64 52H76M70 52V72"/>`,
    negrita: `
        <path class="t" style="stroke-width:8;fill:none" d="M37 27V73M37 27H53A10 10 0 0 1 53 48H37M37 48H56A12.5 12.5 0 0 1 56 73H37"/>`,
    cursiva: `
        <path class="t" style="stroke-width:7" d="M46 27H66M34 73H54M56 27L44 73"/>`,
    subrayado: `
        <path class="t" style="stroke-width:7;fill:none" d="M37 24V48A13 13 0 0 0 63 48V24"/>
        <path class="t" style="stroke-width:6" d="M31 76H69"/>`,
    lista: `
        <circle class="p" cx="31" cy="33" r="5"/><circle class="p" cx="31" cy="50" r="5"/><circle class="p" cx="31" cy="67" r="5"/>
        <path class="t" style="stroke-width:6" d="M43 33H72M43 50H72M43 67H72"/>`,
    listaNumerada: `
        <path class="t" style="stroke-width:4;fill:none" d="M28 27L32 25V39M26 46H34L26 55H34M26 62H33L29 67A4 4 0 1 1 25 73"/>
        <path class="t" style="stroke-width:6" d="M43 32H72M43 50H72M43 68H72"/>`,
    /* Pasar página */
    anterior: `
        <path class="t" style="stroke-width:10;fill:none" d="M58 28L36 50L58 72"/>`,
    siguiente: `
        <path class="t" style="stroke-width:10;fill:none" d="M42 28L64 50L42 72"/>`,
    /* Ir a la primera / última página */
    primera: `
        <path class="t" style="stroke-width:10;fill:none" d="M33 28V72M66 28L44 50L66 72"/>`,
    ultima: `
        <path class="t" style="stroke-width:10;fill:none" d="M67 28V72M34 28L56 50L34 72"/>`,
    artesSinEquipar: `
        <g class="t" style="stroke-width:5">${estrella(48, 54, 28, "")}</g>
        ${estrella(78, 22, 9, "s")}
        ${estrella(20, 22, 6, "s")}`,
    descanso: `
        <path class="s" d="M50 14C57 26 68 33 66 48C65 59 58 64 50 64C42 64 35 59 34 50C33 40 40 35 42 26C45 32 47 36 48 40C50 31 52 24 50 14Z"/>
        <path class="p" d="M50 38C55 45 58 49 58 54C57 60 54 63 50 63C46 63 43 60 43 54C43 49 47 45 50 38Z"/>
        <path class="t" style="stroke-width:9" d="M24 84L76 68M24 68L76 84"/>`,

    /* Reliquia: gema tallada */
    reliquia: `
        <polygon class="s" points="34,20 66,20 80,38 20,38"/>
        <polygon class="p" points="20,41 80,41 50,84"/>
        <path class="tf" style="stroke-width:3" d="M38 41L50 82L62 41"/>
        <path class="t o" style="stroke-width:3" d="M50 8V14M30 12L34 17M70 12L66 17"/>`,

    /* Botones de las ventanas: aceptar (anillo) y cancelar (aspa), con su sombra */
    aceptar: `
        <circle cx="51" cy="54" r="17" style="fill:none;stroke:rgba(0,0,0,.35);stroke-width:12"/>
        <circle class="t" cx="50" cy="50" r="17" style="stroke-width:12"/>`,
    cancelar: `
        <path d="M35 38L66 69M66 38L35 69" style="fill:none;stroke:rgba(0,0,0,.35);stroke-width:12"/>
        <path class="t" d="M34 34L66 66M66 34L34 66" style="stroke-width:12;stroke-linecap:butt"/>`,

    /* Menú de opciones: engranaje, cargar y guardar personaje */
    ajustes: `
        ${[0, 45, 90, 135].map(angulo => `<rect class="p" x="43" y="15" width="14" height="70" rx="3" transform="rotate(${angulo} 50 50)"/>`).join("")}
        <circle class="p" cx="50" cy="50" r="25"/>
        <circle class="f" cx="50" cy="50" r="10"/>`,
    cargar: `
        <path class="p" d="M32 23H55V36H68V77H32Z"/>
        <path class="s" d="M58 23L68 33H58Z"/>
        <path class="f" d="M50 40L62 52H54V69H46V52H38Z"/>`,
    /* Nueva ficha: hoja con un "+" */
    nuevaFicha: `
        <path class="p" d="M32 23H55V36H68V77H32Z"/>
        <path class="s" d="M58 23L68 33H58Z"/>
        <path class="f" d="M46 42H54V52H62V60H54V70H46V60H38V52H46Z"/>`,
    guardar: `
        <path class="p" d="M69 67.77v7.23h-7.23l7.23-7.23zm0-42.77v35.699l-14.302 14.301h-23.698v-50h38zm-19 25.25h-14v1.5h14v-1.5zm14-5.5h-28v1.5h28v-1.5zm0-5.5h-28v1.5h28v-1.5zm0-5.5h-28v1.5h28v-1.5zm-10.376 47.451l-2.917 1.326 1.326-2.917 1.591 1.591zm25.014-24.483l-2.121-2.121-24.042 24.041 2.121 2.121 24.042-24.041z"/>`,
    /* Menú de opciones: Personaje (silueta de busto) y Online (punto con ondas) */
    // Dos hojas superpuestas (duplicar una plantilla del compendio)
    duplicar: `
        <rect class="s" x="22" y="18" width="40" height="48" rx="5"/>
        <rect class="p" x="38" y="34" width="40" height="48" rx="5"/>`,
    // Dado con cinco puntos (artes con dado); dadoCatalogo = libro con un + (añadir al catálogo de la sala)
    dado: `
        <rect class="p" x="24" y="24" width="52" height="52" rx="9" transform="rotate(-8 50 50)"/>
        <g transform="rotate(-8 50 50)"><circle class="f" cx="37" cy="37" r="5"/><circle class="f" cx="63" cy="37" r="5"/>
        <circle class="f" cx="50" cy="50" r="5"/><circle class="f" cx="37" cy="63" r="5"/><circle class="f" cx="63" cy="63" r="5"/></g>`,
    alCatalogo: `
        <path class="p" d="M14 28C24 24 36 24 44 30V80C36 74 24 74 14 78Z"/>
        <path class="s" d="M74 28C64 24 52 24 48 30V80C52 74 64 74 74 78Z"/>
        <circle class="p" cx="72" cy="30" r="14"/><path class="tf" style="stroke-width:5" d="M72 22V38M64 30H80"/>`,
    // Libro abierto (compendio de NPC)
    compendio: `
        <path class="p" d="M18 26C28 22 40 22 48 28V80C40 74 28 74 18 78Z"/>
        <path class="s" d="M82 26C72 22 60 22 52 28V80C60 74 72 74 82 78Z"/>`,
    personaje: `
        <polygon class="p" points="41,22 59,22 64,30 64,47 57,56 43,56 36,47 36,30"/>
        <polygon class="p" points="43,58 57,58 60,64 78,70 80,80 20,80 22,70 40,64"/>`,
    online: `
        <circle class="p" cx="50" cy="62" r="8"/>
        <path class="t" style="stroke-width:8;stroke-linecap:round" d="M36 49A20 20 0 0 1 64 49"/>
        <path class="t o" style="stroke-width:8;stroke-linecap:round" d="M24 37A37 37 0 0 1 76 37"/>`,
    /* Social: añadir amigo (persona con "+"), grupo (tres personas) y salir (flecha saliendo de una puerta) */
    anadirAmigo: `
        <circle class="p" cx="42" cy="34" r="13"/>
        <path class="p" d="M18 76C18 60 29 52 42 52C55 52 66 60 66 76Z"/>
        ${insigniaSigno("M70 61V79M61 70H79")}`,
    grupo: `
        <circle class="s" cx="27" cy="38" r="9"/>
        <path class="s" d="M12 72C12 60 19 54 27 54C35 54 42 60 42 72Z"/>
        <circle class="s" cx="73" cy="38" r="9"/>
        <path class="s" d="M58 72C58 60 65 54 73 54C81 54 88 60 88 72Z"/>
        <circle class="p" cx="50" cy="35" r="12"/>
        <path class="p" d="M30 78C30 62 39 54 50 54C61 54 70 62 70 78Z"/>`,
    salir: `
        <path class="s" d="M24 20H56V36H48V28H32V72H48V64H56V80H24Z"/>
        <path class="p" d="M44 46H66V36L82 50L66 64V54H44Z"/>`,
    /* Historial de avisos: reloj */
    historial: `
        <circle class="t" cx="50" cy="50" r="28" style="stroke-width:8"/>
        <path class="t" d="M50 33V50L62 58" style="stroke-width:7"/>`,

    /* Zonas y descansos */
    mapa: `
        <polygon class="p" points="16,28 37,20 37,74 16,82"/>
        <polygon class="s" points="39,20 61,28 61,82 39,74"/>
        <polygon class="p" points="63,28 84,20 84,74 63,82"/>
        <path class="tf" style="stroke-width:4" d="M48 38L54 44M54 38L48 44"/>`,
    pueblo: `
        <polygon class="s" points="50,44 66,26 82,44"/>
        <rect class="s" x="54" y="44" width="24" height="38"/>
        <rect class="f" x="62" y="52" width="8" height="8" rx="1"/>
        <polygon class="p" points="14,56 36,36 58,56"/>
        <rect class="p" x="19" y="56" width="34" height="26"/>
        <rect class="f" x="31" y="64" width="10" height="18" rx="2"/>`,
    casa: `
        <rect class="s" x="62" y="22" width="10" height="20"/>
        <polygon class="p" points="14,52 50,20 86,52"/>
        <rect class="p" x="24" y="50" width="52" height="32"/>
        <rect class="f" x="44" y="60" width="12" height="22" rx="2"/>`,
    cama: `
        <rect class="p" x="14" y="28" width="9" height="54" rx="2"/>
        <rect class="s" x="27" y="46" width="18" height="11" rx="4"/>
        <rect class="s" x="47" y="44" width="39" height="13" rx="3"/>
        <rect class="p" x="14" y="58" width="72" height="13" rx="2"/>
        <rect class="p" x="77" y="70" width="9" height="12" rx="2"/>
        <path class="t o" style="stroke-width:4" d="M58 18H70L58 32H70"/>`,

    otros: enDiagonal(`
        <rect class="p" x="46.5" y="24" width="7" height="64" rx="3"/>
        <path class="p" d="M18 34C34 14 66 14 82 34L78 38C62 26 38 26 22 38Z"/>
        <path class="s" d="M50 19C64 19 74 25 82 34L78 38C70 31 61 27 50 27Z"/>`)
};

/**
 * Devuelve el SVG de un icono SAO.
 * @param {string} clave nombre del glifo en GLIFOS
 */
export function tieneIconoSao(clave) {
    return Boolean(GLIFOS[clave]);
}

/* Lanzar un arma (botón Lanzar de la tarjeta): el arma volando arriba a la derecha y, detrás, su trayectoria
   en arco de puntos que sale de abajo a la izquierda */
const lanzando = (arma) => `<g transform="translate(63 37) scale(0.74) translate(-50 -50)">${arma}</g>
    <path class="t" style="stroke-width:6;stroke-dasharray:0.1 10" d="M15 86Q16 62 36 59"/>`;
/* Recoger un arma lanzada (iconos del título de Equipamiento): el arma y una flecha que vuelve */
const recogiendo = (arma) => `<g transform="translate(42 44) scale(0.8) translate(-50 -50)">${arma}</g>
    <path class="t" style="stroke-width:7" d="M84 58A20 20 0 0 1 60 84"/>
    <polygon class="p" points="52,84 64,74 66,92"/>`;
/* Jefe (compendio de NPC, crear un jefe): calavera con cuernos */
GLIFOS.jefe = `
        <path class="p" d="M30 40C22 34 18 24 20 14C25 24 31 28 38 30Z"/>
        <path class="p" d="M70 40C78 34 82 24 80 14C75 24 69 28 62 30Z"/>
        <path class="p" d="M50 26C66 26 76 37 76 52C76 61 71 66 66 68V78H34V68C29 66 24 61 24 52C24 37 34 26 50 26Z"/>
        <path class="s" d="M50 26C66 26 76 37 76 52C76 61 71 66 66 68V78H50Z"/>
        <polygon class="f" points="33,48 46,50 44,60 35,59"/>
        <polygon class="f" points="67,48 54,50 56,60 65,59"/>
        <polygon class="f" points="50,61 54,68 46,68"/>
        <rect class="f" x="41" y="72" width="3" height="6"/>
        <rect class="f" x="48.5" y="72" width="3" height="6"/>
        <rect class="f" x="56" y="72" width="3" height="6"/>`;
// La habilidad Atletismo: persona corriendo (imgs/atletismo_correr.svg); usar una habilidad sigue con imgs/atletismo.svg
GLIFOS.atletismo = CORRER;
GLIFOS.lanzarCuchillo = lanzando(GLIFOS.cuchillo);
GLIFOS.lanzarLanza = lanzando(GLIFOS.lanza);
GLIFOS.recogerCuchillo = recogiendo(GLIFOS.cuchillo);
GLIFOS.recogerLanza = recogiendo(GLIFOS.lanza);
/* Instrumentos (instrumentos.js): laúd (una mano) y arpa (dos manos); tocar = nota musical con ondas */
GLIFOS.instrumento = enDiagonal(`
        <rect class="p" x="46.5" y="10" width="7" height="40" rx="2"/>
        <rect class="s" x="43" y="8" width="14" height="9" rx="3"/>
        <ellipse class="p" cx="50" cy="66" rx="20" ry="22"/>
        <path class="s" d="M50 44A20 22 0 0 1 50 88Z"/>
        <circle class="f" cx="50" cy="62" r="6"/>
        <rect class="f" x="42" y="76" width="16" height="3" rx="1"/>`);
GLIFOS.instrumento_grande = `
        <path class="p" d="M26 84V22C26 16 30 12 36 14C52 18 66 30 74 46L80 60H70C64 46 52 34 34 28V84Z"/>
        <path class="s" d="M70 60H80L84 70H24V62H66Z"/>
        <rect class="p" x="22" y="78" width="16" height="8" rx="2"/>
        <path class="t o" style="stroke-width:2.5" d="M38 32V62M46 36V62M54 42V62M62 50V62"/>`;
GLIFOS.tocarInstrumento = `
        <path class="p" d="M40 22L70 16V62C70 68 64 72 58 72C52 72 48 68 48 63C48 58 52 54 58 54C60 54 62 54 63 55V30L47 33V68C47 74 41 78 35 78C29 78 25 74 25 69C25 64 29 60 35 60C37 60 39 60 40 61Z"/>
        <path class="s" d="M40 22L70 16V26L40 32Z"/>
        <path class="t o" style="stroke-width:4" d="M78 34Q84 42 78 50M84 28Q94 42 84 56"/>`;
/* Convencido (estado): bocadillo con una marca de visto */
GLIFOS.convencido = `
        <path class="p" d="M20 24H80C84 24 86 26 86 30V62C86 66 84 68 80 68H46L30 82V68H20C16 68 14 66 14 62V30C14 26 16 24 20 24Z"/>
        <path class="s" d="M50 24H80C84 24 86 26 86 30V62C86 66 84 68 80 68H50Z"/>
        <path class="tf" style="stroke-width:7" d="M34 46L45 56L66 36"/>`;
/* Apoyo (apoyo.js): mejora o penalización que se aplica al pulsarla en el pop-up: silueta con flechas arriba y abajo */
GLIFOS.apoyo = `
        <circle class="p" cx="40" cy="36" r="11"/>
        <path class="p" d="M24 80C24 64 31 54 40 54C49 54 56 64 56 80Z"/>
        <polygon class="p" points="74,14 86,30 78,30 78,46 70,46 70,30 62,30"/>
        <polygon class="s" points="74,86 86,70 78,70 78,54 70,54 70,70 62,70"/>`;

export function iconoSao(clave) {
    const glifo = GLIFOS[clave] ?? GLIFOS.elemental;
    return `<svg class="icono-sao" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <circle class="ic-fondo" cx="50" cy="50" r="50"/>${glifo}</svg>`;
}
