/* Refaire les calculs sans modifier les résultats. Option explicite --ecrire
   pour produire les CSV et le petit tableau lu par la page locale. */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const E = require("../ondes.js");
const dir = path.join(__dirname, "..", "donnees");
const write = process.argv[2] === "--ecrire";
const durations = [180, 240, 300, 360, 420, 480];
if (write) fs.mkdirSync(dir, { recursive: true });
const traces = ["cas,x,y,cuve,t,pression"];
const verdicts = ["cas,x,y,cuve,lecture,echantillons,pic_x,pic_y,amplitude_absolue,erreur_cases,reussite"];
const mirror = ["t,x23_y24,x23_y60"];
const table = {};
console.time("Série directe");
for (const [label, tank] of [["vide", E.CLEAR], ["disques", E.SCATTER]]) {
  const counts = { inverse: durations.map(() => 0), normal: 0 };
  for (const [i, source] of E.CASES.entries()) {
    const {x,y} = source;
    const trace = E.listen(tank, source);
    trace.forEach((v,t) => traces.push([i+1,x,y,label,t,v].join(",")));
    function measure(length, reverse) {
      const input = trace.slice();
      input.fill(0, length);
      const { point, peak } = E.replay(tank, input, E.SENSOR, reverse);
      const { distance, hit } = E.score(point, source);
      verdicts.push([i+1,x,y,label,reverse ? "inverse" : "normal",length,
        point?.x ?? "",point?.y ?? "",peak,Number.isFinite(distance) ? distance : "",Number(hit)].join(","));
      return Number(hit);
    }
    counts.normal += measure(E.STEPS, false);
    durations.forEach((length,k) => counts.inverse[k] += measure(length, true));
  }
  console.log(label, counts);
  table[label] = counts;
}
const waveA = E.listen(E.CLEAR, {x:23,y:24}, E.AXIS);
const waveB = E.listen(E.CLEAR, {x:23,y:60}, E.AXIS);
assert.deepEqual(waveA, waveB);
assert.ok(waveA.some(v => v !== 0));
waveA.forEach((v,t) => mirror.push([t,v,waveB[t]].join(",")));
const result = E.replay(E.CLEAR, waveA, E.AXIS);
console.log("Miroir", result.point, result.peak);
assert.equal(E.replay(E.SCATTER, new Float64Array(E.STEPS)).point, null);
const output = {
  "traces.csv": traces.join("\n"),
  "verdicts.csv": verdicts.join("\n"),
  "miroir.csv": mirror.join("\n"),
  "serie.js": "globalThis.Serie = " + JSON.stringify({ durees: durations, ...table }) + ";"
};
for (const [name, data] of Object.entries(output)) {
  const file = path.join(dir, name);
  if (write) fs.writeFileSync(file, data + "\n");
  else {
    const actual = fs.readFileSync(file, "utf8").replaceAll("\r\n","\n").trimEnd();
    if (actual !== data) {
      if (!name.endsWith(".csv")) throw Error("Divergence " + name);
      const rows = actual.split("\n"), expected = data.split("\n");
      assert.equal(rows.length, expected.length);
      expected.forEach((line, i) => {
        const cells = rows[i].split(","), fresh = line.split(",");
        assert.equal(cells.length, fresh.length);
        fresh.forEach((v, j) => {
          if (v !== cells[j] && !(v && cells[j] && Math.abs(Number(v)-Number(cells[j])) < 1e-10))
            throw Error(name + " ligne " + (i+1) + " colonne " + (j+1));
        });
      });
    }
  }
  console.log(name, write ? "écrit" : "conforme");
}
console.timeEnd("Série directe");
