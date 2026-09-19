// Writes dist/esm/package.json so the ESM build's .js files are treated as
// ES modules (root package.json has no "type" field -> .js defaults to CJS).
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "dist", "esm");
fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ type: "module" }) + "\n");
console.log("wrote", path.join(dir, "package.json"));
