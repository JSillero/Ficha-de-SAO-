// Arranca el emulador local de Firebase (Auth + Firestore + UI) para probar lo online sin tocar la nube real.
// Uso: npm run emulador              → datos en memoria (se pierden al cerrar)
//      npm run emulador -- --guardar → carga y guarda los datos en .emulador-datos/ (fuera de git)
// La ficha se abre con ?emulador en la URL (scripts/online/config.js). Puertos en firebase.json:
// Auth 9099, Firestore 8085 (el 8080 es el de http-server), UI http://127.0.0.1:4000.
// El emulador de Firestore pide Java 21 o más: si el `java` del PATH es más antiguo, se busca uno nuevo en
// JAVA_HOME o en las carpetas de instalación habituales de Windows y se pone delante del PATH.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROYECTO = "demo-fichasao";
const JAVA_MINIMO = 21;
const exe = process.platform === "win32" ? "java.exe" : "java";

/* Versión principal de un java ("21.0.13" → 21, "1.8.0" → 8), o 0 si no se puede ejecutar */
function versionJava(java) {
    const r = spawnSync(java, ["-version"], { encoding: "utf8" });
    const texto = `${r.stderr ?? ""}${r.stdout ?? ""}`;
    const m = texto.match(/version "(\d+)(?:\.(\d+))?/);
    if (!m) return 0;
    return m[1] === "1" ? Number(m[2]) : Number(m[1]);
}

/* Carpetas bin con java candidatas: JAVA_HOME y las instalaciones de Windows (Adoptium, Java, Microsoft, Zulu) */
function candidatos() {
    const lista = [];
    if (process.env.JAVA_HOME) lista.push(path.join(process.env.JAVA_HOME, "bin"));
    const bases = ["Eclipse Adoptium", "Java", "Microsoft", "Zulu"]
        .map(d => path.join(process.env.ProgramFiles ?? "C:\\Program Files", d));
    for (const base of bases) {
        if (!existsSync(base)) continue;
        for (const carpeta of readdirSync(base).sort().reverse()) lista.push(path.join(base, carpeta, "bin"));
    }
    return lista.filter(bin => existsSync(path.join(bin, exe)));
}

const env = { ...process.env };
if (versionJava("java") < JAVA_MINIMO) {
    const bin = candidatos().find(b => versionJava(path.join(b, exe)) >= JAVA_MINIMO);
    if (!bin) {
        console.error(`El emulador de Firestore necesita Java ${JAVA_MINIMO} o más y no se ha encontrado.`);
        console.error("Instálalo desde https://adoptium.net/temurin/releases/?version=21 y vuelve a probar.");
        process.exit(1);
    }
    env.PATH = `${bin}${path.delimiter}${env.PATH ?? env.Path ?? ""}`;
    delete env.Path; // en Windows, que no haya dos variables PATH
    console.log(`Java del PATH antiguo: se usa ${bin}`);
}

// Versión mayor fija: firebase-tools 16 pedirá Java 25
const args = ["-y", "firebase-tools@15", "emulators:start", "--project", PROYECTO, "--only", "auth,firestore"];
if (process.argv.includes("--guardar")) {
    const datos = path.join(raiz, ".emulador-datos");
    if (existsSync(datos)) args.push("--import", datos);
    args.push("--export-on-exit", datos);
}

const hijo = spawn("npx", args, { cwd: raiz, env, stdio: "inherit", shell: process.platform === "win32" });
hijo.on("exit", code => process.exit(code ?? 0));
