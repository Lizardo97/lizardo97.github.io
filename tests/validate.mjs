import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const origin = "https://lizardo97.github.io";
const errors = [];
const read = (file) => readFileSync(join(root, file), "utf8");
const report = (file, message) => errors.push(`${file}: ${message}`);
const projectFiles = readdirSync(join(root, "projects"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `projects/${entry.name}/index.html`);

if (!projectFiles.length) report("projects", "no hay fichas de proyectos.");

const pages = new Map();
for (const file of ["index.html", ...projectFiles, "404.html"]) {
    const html = read(file);
    const path = "/" + file.replace(/index\.html$/, "");
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    const targets = new Set(ids);
    if (targets.size !== ids.length) report(file, "hay identificadores repetidos.");
    pages.set(path, { file, html, targets });
}

const sitemap = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const published = new Set(sitemap);
const expectedUrls = new Set([...pages.keys()].filter((path) => path !== "/404.html").map((path) => origin + path));
if (published.size !== sitemap.length) report("sitemap.xml", "hay direcciones repetidas.");
for (const url of published) {
    if (!expectedUrls.has(url)) {
        report("sitemap.xml", `página desconocida ${url}.`);
    }
}

function validateReference(file, base, reference) {
    const url = new URL(reference, base);
    if (url.origin !== origin) return;
    const target = pages.get(url.pathname);
    if (target) {
        if (url.hash && !target.targets.has(decodeURIComponent(url.hash.slice(1)))) {
            report(file, `no existe la sección ${reference}.`);
        }
        return;
    }

    const asset = resolve(root, "." + decodeURIComponent(url.pathname));
    if (!asset.startsWith(root + sep) || url.pathname.endsWith("/") || !existsSync(asset)) {
        report(file, `no existe ${reference}.`);
    }
}

function validateMetadata(file, html, url) {
    if (file === "404.html") {
        if (!html.includes('name="robots" content="noindex"')) report(file, "falta noindex.");
        return;
    }

    if (!published.has(url)) report(file, "falta en sitemap.xml.");
    if (!html.includes(`rel="canonical" href="${url}"`)) report(file, "URL canónica incorrecta.");
    if (!html.includes(`property="og:url" content="${url}"`)) report(file, "URL social incorrecta.");

    const metadata = new Map([...html.matchAll(/<meta\s+(?:name|property)="([^"]+)"\s+content="([^"]+)"/g)]
        .map((match) => [match[1], match[2]]));
    for (const name of ["description", "og:title", "og:description", "og:image", "og:image:alt"]) {
        if (!metadata.get(name)?.trim()) report(file, `falta ${name}.`);
    }
    if (metadata.has("og:image")) validateReference(file, url, metadata.get("og:image"));
}

const usedClasses = new Set();
for (const [path, { file, html, targets }] of pages) {
    const url = origin + path;
    validateMetadata(file, html, url);

    if (!/<html\s+lang="es-PE"/i.test(html)) report(file, "falta el idioma.");
    if (!/<meta\s+name="viewport"/i.test(html)) report(file, "falta el viewport.");
    if (!/<title>[^<]+<\/title>/i.test(html)) report(file, "falta el título.");
    if (html.match(/<h1[\s>]/gi)?.length !== 1) report(file, "se requiere un solo h1.");
    if (/\s(?:style|on[a-z]+)\s*=/i.test(html)) report(file, "estilo o evento en línea.");

    for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        if (attributes.includes('type="application/ld+json"')) {
            try {
                JSON.parse(body);
            } catch {
                report(file, "datos estructurados inválidos.");
            }
        } else if (!/\bsrc=/.test(attributes) || body.trim()) {
            report(file, "JavaScript en línea.");
        }
    }

    for (const [image] of html.matchAll(/<img\b[^>]*>/gi)) {
        if (!/\salt="[^"]*"/.test(image)) report(file, "imagen sin texto alternativo.");
        if (!/\swidth="[1-9]\d*"/.test(image) || !/\sheight="[1-9]\d*"/.test(image)) {
            report(file, "imagen sin dimensiones válidas.");
        }
    }

    for (const [link] of html.matchAll(/<a\b[^>]*\btarget="_blank"[^>]*>/gi)) {
        if (!/\brel="[^"]*\bnoopener\b/.test(link)) report(file, "enlace sin noopener.");
    }

    const base = file === "404.html" ? origin + "/ruta/inexistente/" : url;
    for (const [, reference] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
        validateReference(file, base, reference);
    }

    for (const [, names] of html.matchAll(/\saria-(?:controls|labelledby)="([^"]+)"/g)) {
        for (const id of names.split(/\s+/)) {
            if (!targets.has(id)) report(file, `referencia ARIA inexistente ${id}.`);
        }
    }

    for (const [, names] of html.matchAll(/\sclass="([^"]+)"/g)) {
        for (const name of names.split(/\s+/)) usedClasses.add(name);
    }
}

for (const file of projectFiles) {
    const path = file.replace(/index\.html$/, "");
    const count = pages.get("/").html.split(`href="${path}"`).length - 1;
    if (count !== 1) report(file, `se esperaba un enlace desde la portada y hay ${count}.`);
}

const css = read("assets/css/main.css");
const selectors = new Set([...css.matchAll(/\.([a-z][a-z0-9_-]*)/gi)].map((match) => match[1]));
for (const name of selectors) {
    if (!usedClasses.has(name)) report("assets/css/main.css", `la clase .${name} no tiene referencias.`);
}

const files = [...pages.values()].map((page) => page.file);
for (const file of [...files, "assets/css/main.css", "assets/js/main.js", "tests/validate.mjs"]) {
    read(file).split("\n").forEach((line, index) => {
        if ([...line].length > 120) report(file, `línea ${index + 1} superior a 120 caracteres.`);
    });
}

if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
} else {
    console.log(`Validación correcta de ${pages.size} páginas y sus recursos locales.`);
}
