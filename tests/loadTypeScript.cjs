const { readFileSync } = require("node:fs");
const { dirname, resolve } = require("node:path");
const { compileFunction } = require("node:vm");
const ts = require("typescript");

const compiledModules = new Map();

function loadTypeScript(file, mocks = {}, globals = {}) {
  const loadedModules = new Map();
  function load(filename) {
    if (loadedModules.has(filename)) {
      return loadedModules.get(filename);
    }
    let source = compiledModules.get(filename);
    if (!source) {
      source = ts.transpileModule(readFileSync(filename, "utf8"), {
        compilerOptions: {
          esModuleInterop: true,
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
        fileName: filename,
      }).outputText;
      compiledModules.set(filename, source);
    }
    const exports = {};
    loadedModules.set(filename, exports);
    compileFunction(source, ["require", "exports"], { filename, contextExtensions: [globals] })(
      (name) => {
        if (Object.hasOwn(mocks, name)) {
          return mocks[name];
        }
        if (!name.startsWith(".")) {
          return require(name);
        }
        if (name.endsWith(".json")) {
          return require(resolve(dirname(filename), name));
        }
        return load(resolve(dirname(filename), `${name}.ts`));
      },
      exports,
    );
    return exports;
  }
  return load(file);
}

module.exports = { loadTypeScript };
