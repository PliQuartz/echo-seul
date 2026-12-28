/* Read-only follow-up to the original 24-source series. Run with Node.js. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const lines = fs.readFileSync(path.join(__dirname, "../donnees/verdicts.csv"), "utf8").trim().split(/\r?\n/);
assert.equal(lines.shift(), "cas,x,y,cuve,lecture,echantillons,pic_x,pic_y,amplitude_absolue,erreur_cases,reussite");
assert.equal(lines.length, 336);
const cases = new Map();
for (const line of lines) {
  const [id,x,y,tank,mode,n,u,v,amplitude,error,hit] = line.split(",");
  if (tank !== "disques" || mode !== "inverse") continue;
  // Match on coordinates. Counting totals alone loses the pairing.
  const key = x + "," + y;
  if (!cases.has(key)) cases.set(key, {id:Number(id), rows:new Map()});
  const trial = cases.get(key);
  const distance = Math.hypot(Number(x)-Number(u),Number(y)-Number(v));
  assert.equal(trial.id, Number(id));
  assert(!trial.rows.has(Number(n)));
  assert(Math.abs(distance-Number(error)) < 1e-10);
  assert.equal(Number(hit), Number(distance <= 3));
  trial.rows.set(Number(n), {peak:[Number(u),Number(v)],distance,hit:distance<=3,amplitude:Number(amplitude)});
}
assert.equal(cases.size, 24);
const gains=[], losses=[], retained=[], other=[];
for (const {id,rows} of cases.values()) {
  assert.equal(rows.size,6);
  const before=rows.get(240).hit, after=rows.get(300).hit;
  (before ? (after ? retained : losses) : (after ? gains : other)).push(id);
}
for (const ids of [gains,losses,retained,other]) ids.sort((a,b)=>a-b);
assert.deepEqual(gains,[2,6,9,10,13,14,19,21]);
assert.deepEqual(losses,[16,18,23]);
assert.equal(retained.length,9);
assert.equal(other.length,4);
console.log("Nine discs, reverse, 240 to 300 samples");
console.log("Hits at both lengths",retained.length,"· Misses at both lengths",other.length);
console.log("Miss to hit",gains.join(", "),"· Hit to miss",losses.join(", "));
const source = cases.get("45,48");
assert.equal(source.id,16);
for (const [n,u,v] of [[240,45,48],[300,28,73],[360,45,48]]) {
  const {peak,distance,amplitude} = source.rows.get(n);
  assert.deepEqual(peak,[u,v]);
  console.log(n,"samples · peak",peak.join(", "),"· error",distance,"· absolute field",amplitude);
}
assert(source.rows.get(300).amplitude>source.rows.get(240).amplitude);
