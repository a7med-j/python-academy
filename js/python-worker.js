/* Runs Python (Pyodide) away from the page, so a student's endless loop
 * can never freeze the lesson: the page stops this worker after a time limit
 * and starts a fresh one. All running and checking goes through checker.py.
 */
/* global importScripts, loadPyodide */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.28.2/full/pyodide.js");

const ready = (async () => {
  const pyodide = await loadPyodide();
  const source = await (await fetch("./checker.py", { cache: "no-cache" })).text();
  pyodide.FS.writeFile("/home/pyodide/checker.py", source);
  pyodide.runPython("import sys\nsys.path.insert(0, '/home/pyodide')\nimport checker");
  self.postMessage({ type: "ready" });
  return pyodide;
})();

async function loadImports(pyodide, code) {
  try { await pyodide.loadPackagesFromImports(code); } catch (error) { /* missing packages show up as ImportError */ }
}

self.onmessage = async event => {
  const { id, type, code, inputs, runs } = event.data || {};
  try {
    const pyodide = await ready;
    await loadImports(pyodide, code);
    const checker = pyodide.pyimport("checker");
    let json;
    if (type === "check") json = checker.check_json(code, JSON.stringify(runs || []));
    else json = checker.run_json(code, JSON.stringify(inputs || []), true);
    checker.destroy();
    self.postMessage({ id, result: JSON.parse(json) });
  } catch (error) {
    self.postMessage({ id, failure: String((error && error.message) || error) });
  }
};
