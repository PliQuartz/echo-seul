"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../ondes.js");
const { W,H,STEPS,FOCUS,CASES,SCATTER,CLEAR,SENSOR,AXIS } = E;
const at = (x,y) => ({x,y});
const energy = x => x.reduce((s,v)=>s+v*v,0);
function close(a,b,tolerance=1e-10) {
  assert.ok(Math.abs(a-b)<=tolerance, String(a)+" et "+String(b)+" diffèrent");
}

test("24 points distincts, 2 747 candidats mouillés, aucune arête à travers une paroi",()=>{
  assert.equal(new Set(CASES.map(E.idx)).size,24);
  assert.ok(CASES.every(E.inZone));
  assert.equal(FOCUS,463);
  for (const m of [CLEAR,SCATTER]) {
    let count=0;
    for (let i=0;i<W*H;i++) {
      if (E.inZone(at(i%W,Math.floor(i/W)))) {
        assert.equal(m.solid[i],0); count++;
      }
      for (const [f,b] of [["l","r"],["r","l"],["u","d"],["d","u"]]) {
        const j=m[f][i];
        if (i!==j) {
          assert.equal(m[b][j],i);
          assert.equal(m.solid[i]+m.solid[j],0);
          assert.equal(Math.abs(i%W-j%W)+Math.abs(Math.floor(i/W)-Math.floor(j/W)),1);
        }
      }
    }
    assert.equal(count,2747);
  }
  assert.equal(SCATTER.solid[E.idx(at(59,20))],1);
  assert.equal(SCATTER.solid[E.idx(at(59,21))],0);
});
test("source centrée et symétrique avec fin nulle",()=>{
  const pulse=E.impulse();
  assert.equal(pulse.length,480);
  assert.equal(pulse[16],1);
  for (let i=0; i<=32; i++) assert.equal(pulse[i],pulse[32-i]);
  assert.ok(pulse.slice(33).every(v=>v===0));
});
test("champ nul, première injection et propagation au coin réfléchissant",()=>{
  const unit=new Float64Array(STEPS); unit[0]=1;
  let seen=0;
  E.propagate(CLEAR,at(0,0),unit,(t,p)=>{
    seen++;
    if (t===0) assert.equal(energy(p),0);
    if (t===1) { assert.equal(p[0],1); assert.equal(energy(p),1); }
    if (t===2) {
      close(p[0],2-2*.3844); close(p[1],.3844); close(p[W],.3844);
      assert.equal(p[W+1],0);
    }
  });
  assert.equal(seen,481);
});
test("silence dans les deux cuves et les deux sens, aucune position inventée",()=>{
  for (const m of [CLEAR,SCATTER]) for (const reverse of [true,false]) {
    const r=E.replay(m,new Float64Array(STEPS),SENSOR,reverse);
    assert.equal(r.point,null); assert.equal(r.peak,0);
    assert.equal(E.score(r.point,CASES[0]).hit,false);
  }
});
test("maximum absolu borné, ordre ligne-colonne et seuil inclus",()=>{
  const p=new Float64Array(W*H);
  p[0]=1000;
  p[E.idx(at(49,9))]=-3; p[E.idx(at(9,10))]=3;
  assert.deepEqual(E.locate(p).point,at(49,9));
  p[E.idx(at(48,9))]=3;
  assert.deepEqual(E.locate(p).point,at(48,9));
  assert.ok(E.score(at(12,9),at(9,9)).hit);
  assert.ok(!E.score(at(12,10),at(9,9)).hit);
});
test("entrées invalides refusées",()=>{
  for (const point of [at(8,30),at(50,9),at(20,76),at(20.2,9),null])
    assert.throws(()=>E.trial(CLEAR,point),RangeError);
  for (const point of [at(59,14),at(-1,0),at(111,85),at(9.1,10)])
    assert.throws(()=>E.listen(SCATTER,point),RangeError);
  assert.throws(()=>E.replay(CLEAR,new Float64Array(479)),RangeError);
  assert.throws(()=>E.replay(CLEAR,new Float64Array(480).fill(NaN)),RangeError);
  assert.throws(()=>E.locate([]),RangeError);
});
test("réciprocité entre capteur et départ sur les deux terrains",()=>{
  for (const m of [CLEAR,SCATTER]) {
    const a=E.listen(m,at(23,24),SENSOR), b=E.listen(m,SENSOR,at(23,24));
    assert.ok(energy(a)>0);
    a.forEach((v,i)=>close(v,b[i]));
  }
});
test("inversion sans altération de la trace, verdict au pas 463, repos entre les essais",()=>{
  const a=E.listen(SCATTER,at(23,24));
  const before=a.slice();
  const normal=E.replay(SCATTER,a,SENSOR,false);
  let observed;
  const backward=E.replay(SCATTER,a,SENSOR,true,(t,p)=>{
    if (t===463) observed=E.locate(p);
    if (t===0) assert.equal(energy(p),0);
    if (t%40===0) assert.ok(p.every((v,i)=>Number.isFinite(v)&&(!SCATTER.solid[i]||v===0)));
  });
  assert.deepEqual(a,before);
  assert.deepEqual(normal.playback,a);
  assert.deepEqual(backward.playback,a.slice().reverse());
  close(energy(normal.playback),energy(backward.playback));
  assert.deepEqual(observed,E.locate(backward.field));
  assert.deepEqual(backward.point,at(23,24));
  assert.deepEqual(normal.point,at(46,22));
  a.fill(0,240);
  assert.deepEqual(E.replay(SCATTER,a).point,at(48,35));
});
test("témoin qui passe le seuil sans inversion et contre-exemple hors série",()=>{
  const byChance=E.trial(SCATTER,at(23,48));
  assert.deepEqual(byChance.normal.point,at(22,48));assert.equal(byChance.normal.hit,true);
  const p=at(13,51), a=E.trial(CLEAR,p), b=E.trial(SCATTER,p);
  assert.deepEqual(a.inverse.point,at(13,50)); assert.equal(a.inverse.hit,true);
  assert.deepEqual(b.inverse.point,at(20,48)); assert.equal(b.inverse.hit,false);
  close(b.inverse.distance,Math.sqrt(58));
});
test("miroir, deux traces identiques sur l’axe, distinctes hors axe",()=>{
  const a=at(23,24), b=at(23,60);
  const x=E.listen(CLEAR,a,AXIS), y=E.listen(CLEAR,b,AXIS);
  assert.deepEqual(x,y);
  const result=E.replay(CLEAR,y,AXIS);
  assert.equal(result.field[E.idx(a)],result.field[E.idx(b)]);
  assert.deepEqual(result.point,a);
  assert.equal(E.score(result.point,b).distance,36);
  const p=E.listen(CLEAR,a),q=E.listen(CLEAR,b);
  assert.equal(p.filter((v,i)=>v===q[i]).length,99);
});
test("inverser la polarité retourne les signes et préserve le verdict absolu",()=>{
  for (const source of [at(13,51),at(23,24)]) {
    const trace = E.listen(SCATTER,source);
    const a=E.replay(SCATTER,trace), b=E.replay(SCATTER,trace.map(v=>-v));
    assert.deepEqual(a.point,b.point);
    assert.equal(a.peak,b.peak);
    assert.equal(a.field[E.idx(a.point)],-b.field[E.idx(b.point)]);
  }
});
