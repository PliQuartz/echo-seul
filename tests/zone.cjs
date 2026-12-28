/* Étude exploratoire après la série initiale. Évalue tout le rectangle par
   réciprocité. Les cas initiaux, les quatre coins et tout échec trouvé dans
   l'une ou l'autre cuve sont en outre rejoués directement dans les deux. */
"use strict";
const E = require("../ondes.js");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const dir = path.join(__dirname,"..","donnees");
const write = process.argv[2] === "--ecrire";
const zone=[];
for (let y=9; y<=75; y++) for (let x=9; x<=49; x++) zone.push({x,y});
const n=zone.length;
function solve(map) {
  const pulse = E.impulse(), unit = new Float64Array(E.STEPS);
  unit[0]=1;
  const k=E.FOCUS;
  // Un seul calcul de toutes les réponses g du capteur vers chaque point i.
  // g_i(m) décrit aussi le signal d'un top unité en i, reçu par le capteur.
  const g = new Float64Array(n*E.STEPS);
  E.propagate(map,E.SENSOR,unit,(t,p)=>{
    if (t<E.STEPS) for (let i=0; i<n; i++) g[i*E.STEPS+t] = p[E.idx(zone[i])];
  });
  const out = [], trace = new Float64Array(k);
  for (let i=0; i<n; i++) {
    // Seuls les échantillons 17 à 479 contribuent au pas 463.
    for (let t=17; t<480; t++) {
      let q=0;
      for (let s=0; s<=Math.min(32,t); s++) q+=pulse[s]*g[i*480+t-s];
      trace[t-17]=q;
    }
    let peak=0, point=null, signed=0;
    for (let j=0; j<n; j++) {
      let v=0;
      const base=j*480+1;
      for (let t=0; t<k; t++) v+=trace[t]*g[base+t];
      if (Math.abs(v)>peak) { peak=Math.abs(v); point=zone[j]; signed=v; }
    }
    out.push({point,peak,signed,...E.score(point,zone[i])});
  }
  return out;
}
console.time("Exploration du rectangle");
const vide=solve(E.CLEAR), disques=solve(E.SCATTER);
const list=[], raw=["x,y,vide_x,vide_y,vide_erreur,disques_x,disques_y,disques_erreur,vide_champ_pic,disques_champ_pic"];
const control = ["t,vide_x13_y51,disques_x13_y51"];
const levels = ["x,y,pic_x,pic_y,champ_au_pic,champ_au_depart"];
let verified=0;
zone.forEach((p,i)=>{
  const a=vide[i], b=disques[i];
  raw.push([p.x,p.y,a.point.x,a.point.y,a.distance,b.point.x,b.point.y,b.distance,a.signed,b.signed].join(","));
  const fail = !a.hit || !b.hit;
  if (fail) list.push([p.x,p.y,a.point.x,a.point.y,b.point.x,b.point.y]);
  if (fail || E.CASES.some(q=>q.x===p.x && q.y===p.y) ||
      [9,49].includes(p.x) && [9,75].includes(p.y) || p.x===13 && p.y===51) {
    const samples = [];
    for (const [r,map] of [[a,E.CLEAR],[b,E.SCATTER]]) {
      const trace = E.listen(map,p);
      samples.push(trace);
      const real = E.replay(map,trace);
      assert.deepEqual(real.point,r.point);
      assert.ok(Math.abs(real.peak-r.peak)<1e-10);
      assert.ok(Math.abs(real.field[E.idx(r.point)]-r.signed)<1e-10);
      if (map===E.SCATTER && !r.hit)
        levels.push([p.x,p.y,r.point.x,r.point.y,real.field[E.idx(real.point)],real.field[E.idx(p)]].join(","));
      verified++;
    }
    if (p.x===13 && p.y===51) samples[0].forEach((v,t)=>control.push([t,v,samples[1][t]].join(",")));
  }
});
console.log("Échecs sur",n,"vide",vide.filter(r=>!r.hit).length,"disques",disques.filter(r=>!r.hit).length);
console.log("Revérifications directes",verified,"retours.");
console.table(list);
console.log("Pics négatifs parmi les échecs avec disques",levels.slice(1).filter(l=>Number(l.split(",")[4])<0).length);
console.log("Pics négatifs parmi les réussites", "vide",vide.filter(r=>r.hit && r.signed<0).length,
            "disques",disques.filter(r=>r.hit && r.signed<0).length);
for (const [file,value] of Object.entries({
  "zone.csv":raw.join("\n"),
  "limite.csv":control.join("\n"),
  "champs.csv":levels.join("\n"),
  "limites.js":"globalThis.Limites = "+JSON.stringify(list)+";"
})) {
  const target = path.join(dir,file);
  if (write) fs.writeFileSync(target,value+"\n");
  else {
    const existing=fs.readFileSync(target,"utf8").trimEnd().replaceAll("\r\n","\n");
    if (existing!==value) {
      assert.ok(file.endsWith(".csv"));
      const lines=existing.split("\n"), ref=value.split("\n");
      assert.equal(lines.length,ref.length);
      ref.forEach((row,i)=>{
        if (row===lines[i]) return;
        const cells=lines[i].split(","), expected=row.split(",");
        assert.equal(cells.length,expected.length);
        expected.forEach((v,j)=>assert.ok(cells[j]===v ||
          (v && cells[j] && Math.abs(Number(cells[j])-Number(v))<1e-10), file+" ligne "+(i+1)));
      });
    }
  }
}
console.timeEnd("Exploration du rectangle");
