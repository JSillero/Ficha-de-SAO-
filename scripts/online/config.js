/* Configuración del proyecto Firebase (consola → Configuración del proyecto → Tus apps).
 * No es secreta: lo que protege los datos son las reglas de firestore.rules. */
export const firebaseConfig = {
    apiKey: "AIzaSyA0MhHUGU1p2XL5fQyu6cOB4NXV4xwYovw",
    authDomain: "fichasao.firebaseapp.com",
    projectId: "fichasao",
    storageBucket: "fichasao.firebasestorage.app",
    messagingSenderId: "81599833563",
    appId: "1:81599833563:web:8d30bb1a81422ceab8b3fe"
};

/* Versión del SDK modular que se carga desde el CDN de Google (sin npm ni bundler) */
export const VERSION_SDK_FIREBASE = "10.12.2";

/* Emulador local de Firebase (Local Emulator Suite, `npm run emulador`): con ?emulador en la URL, servicio.js
 * usa Auth y Firestore del emulador en lugar de la nube. El proyecto es "demo-…": si algo no se redirigiera al
 * emulador, fallaría en vez de tocar los datos reales. Los puertos son los de firebase.json. */
export const EMULADOR = typeof location !== "undefined" && new URLSearchParams(location.search).has("emulador");
export const PROYECTO_EMULADOR = "demo-fichasao";
export const HOST_EMULADOR = "127.0.0.1";
export const PUERTO_AUTH_EMULADOR = 9099;
export const PUERTO_FIRESTORE_EMULADOR = 8085;
