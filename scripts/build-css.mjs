// Monta los estilos del paquete: dist/styles.css (valores + componentes), dist/tokens.css
// (solo valores, para quien use los componentes a su manera) y dist/tokens.json (la fuente, con
// los radios anidados ya calculados).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolveTokens } from "./nested-radius.mjs";

mkdirSync("dist", { recursive: true });
const tokens = readFileSync("src/styles/tokens.css", "utf8");
const components = readFileSync("src/styles/components.css", "utf8");
writeFileSync("dist/tokens.css", tokens);
writeFileSync("dist/styles.css", `${tokens}\n${components}`);
writeFileSync("dist/tokens.json", JSON.stringify(resolveTokens(JSON.parse(readFileSync("tokens/tokens.json", "utf8"))), null, 2) + "\n");
console.log("css: dist/styles.css, dist/tokens.css, dist/tokens.json");
