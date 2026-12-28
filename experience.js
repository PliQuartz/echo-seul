"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const fr = (n, decimals=1) => n.toLocaleString("fr-FR",{maximumFractionDigits:decimals});
  const xy = p => "(" + p.x + ", " + p.y + ")";
  const amplitude = n => (n<0 ? "−" : "+")+Math.abs(n).toFixed(6).replace(".",",");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const selected = group => document.querySelector('input[name="'+group+'"]:checked').value;
  function select(group, value) {
    document.querySelector('input[name="'+group+'"][value="'+value+'"]').checked = true;
  }
  function error() {
    $("problem").hidden=false;
    $("problem").textContent="Calcul interrompu. Vérifiez que le dossier est complet et ouvrez index.html dans un navigateur récent.";
  }
  window.addEventListener("error", error);
  if (!window.Echo || !window.Dessin || !window.Serie || !window.Limites) { error(); return; }
  const {FOCUS, STEPS, SENSOR, CASES} = Echo;
  const initial = CASES[5];
  let source = initial, scene, frame=0, playing=false, request=0;
  let awaitingManualVerdict=false;
  let recorded = null, cachedMap, cachedPoint;
  let memory = null;
  const summary = $("finding").parentElement;
  function compute() {
    const map = selected("tank")==="vide" ? Echo.CLEAR : Echo.SCATTER;
    const length = Number($("length").value);
    const reverse = selected("mode")==="inverse";
    $("steps").value=length+" pas";
    $("length").setAttribute("aria-valuetext", length+" premiers échantillons");
    if (map!==cachedMap || source!==cachedPoint) {
      recorded = Echo.listen(map,source);
      cachedMap = map; cachedPoint = source;
    }
    const clipped = recorded.slice();
    clipped.fill(0,length);
    // 464 clichés en simple précision pour le curseur. Mesure en double
    // précision à partir du retour calculé par replay, sans accès à la source.
    const size = Echo.W*Echo.H;
    if (!memory) memory = new Float32Array(size*(FOCUS+1));
    const result = Echo.replay(map,clipped,SENSOR,reverse,(t,p) => {
      if (t<=FOCUS) memory.set(p,t*size);
    });
    const scale = Math.sqrt(result.field.reduce((s,v)=>s+v*v,0)/size)*3.2 || 1;
    const lead=Math.max(0,result.playback.findIndex(v => Math.abs(v)>1e-6)-10);
    scene = { map, source, length, reverse, recorded, clipped, size, scale, lead,
      preview:Math.round(lead+(FOCUS-lead)*.465), ...result,
      ...Echo.score(result.point, source) };
  }
  function paint(t) {
    frame = Math.max(0,Math.min(FOCUS,Math.round(t)));
    const finished = frame===FOCUS;
    const offset = scene.size*frame;
    Dessin.field($("water"), memory.subarray(offset,offset+scene.size), scene, finished);
    Dessin.strip($("wave"),scene.playback,frame);
    $("clock").textContent=String(frame).padStart(3,"0")+" / "+FOCUS;
    $("time").value=frame;
    $("time").setAttribute("aria-valuetext","Pas " + frame + " sur " + FOCUS);
  }
  function describe(preview=false) {
    const finished = frame===FOCUS;
    const {point,hit,distance,reverse,length} = scene;
    let title, detail, label, state, glyph;
    if (finished) {
      awaitingManualVerdict=false;
      const error = point ? fr(distance)+(distance<=1 ? " case" : " cases") : "—";
      title = !point ? "Aucun pic" : hit ? "Source retrouvée" : "Source manquée";
      if (point) title += distance===0 ? " · position exacte" : " · écart de " + error;
      detail = "Pic " + (point ? xy(point) : "absent") + " · Source " + xy(source);
      label = "Rejouer le retour"; glyph="return"; state="Mesure du pic";
    } else if (playing) {
      title = reverse ? "Lecture à rebours" : "Lecture à l’endroit";
      detail = "Le retour s’arrête au pas 463 pour mesurer le pic.";
      label = "Mettre en pause"; glyph="pause"; state="Retour en cours";
    } else {
      title=awaitingManualVerdict ? "Point pris en compte · Source cachée" : "Source cachée";
      detail=awaitingManualVerdict ? "Cliquez sur « Verdict » sous la cuve." : "Mesure au pas 463 · tolérance de 3 cases.";
      label = preview || frame===0 ? "Lancer le retour" : "Reprendre";
      glyph="play"; state=preview ? "Aperçu du retour":"Retour en pause";
    }
    const animationLabel = playing ? "Mettre en pause" : finished ? "Rejouer l’animation" :
      preview || frame===0 ? "Animer le retour" : "Reprendre l’animation";
    $("animate").innerHTML=icon(glyph);
    $("animate").title=animationLabel;
    $("animate").setAttribute("aria-label",animationLabel);
    if (reduced.matches && !playing) {
      label = finished ? "Revoir l’aperçu" : "Afficher le verdict";
      glyph = finished ? "return" : "chevron";
    }
    $("phase").textContent=state;
    $("finding").textContent=title;
    $("details").textContent=detail;
    $("levels").hidden=!(finished && point);
    $("levels").textContent=finished && point ? "Champ au pic "+amplitude(scene.field[Echo.idx(point)])+
      " · à la source "+amplitude(scene.field[Echo.idx(source)]) : "";
    summary.classList.toggle("miss",finished && !hit);
    $("start").innerHTML=icon(glyph)+"<span>"+label+"</span>";
    $("download").hidden=!finished;
    $("jump").innerHTML=finished ? "Début "+icon("return") : "Verdict "+icon("chevron");
    $("jump").title=finished ? "Revenir au début du retour":"Aller au verdict";
    $("water").setAttribute("aria-label",
      (scene.map.disks.length ? "Cuve à neuf disques" : "Cuve vide") +
      ", capteur à droite, recherche à gauche, " + length + " pas conservés. " + title + ". " + detail);
  }
  let previewing = true;
  function stop() { cancelAnimationFrame(request); playing=false; }
  function seek(t, preview=false) {
    stop(); previewing=preview; paint(t); describe(preview);
  }
  function reset(show=false) {
    stop(); compute();
    seek(show ? FOCUS : scene.preview,!show);
  }
  function launch(explicitMotion=false) {
    if (playing) { seek(frame); return; }
    if (reduced.matches && !explicitMotion) { seek(frame===FOCUS ? scene.preview : FOCUS,frame===FOCUS); return; }
    // Sauter le début presque silencieux du film uniquement. L'horloge garde
    // les indices absolus. Le curseur permet de revenir au pas 0.
    const start = previewing || frame===FOCUS ? scene.lead : frame;
    previewing=false; playing=true;
    paint(start); describe();
    const begin=performance.now();
    function tick(t) {
      if (!playing) return;
      const step = start + Math.floor((t-begin)*.11);
      if (step>=FOCUS) { seek(FOCUS); return; }
      if (step>frame) paint(step);
      request=requestAnimationFrame(tick);
    }
    request=requestAnimationFrame(tick);
  }
  $("start").addEventListener("click",()=>launch(false));
  $("animate").addEventListener("click",()=>launch(true));
  $("jump").addEventListener("click",()=>seek(frame===FOCUS ? 0 : FOCUS));
  $("time").addEventListener("input", e => seek(Number(e.target.value)));
  document.addEventListener("visibilitychange",()=>{ if (playing && document.hidden) seek(frame); });
  reduced.addEventListener("change",()=>seek(frame,previewing));
  for (const input of document.querySelectorAll('.pair input, #length')) {
    input.addEventListener("input",()=>reset(frame===FOCUS));
  }

  // La source reste inaccessible au calcul du retour, même en saisie libre.
  CASES.forEach((p,i) => $("preset").add(new Option("Cas "+String(i+1).padStart(2,"0")+" · "+xy(p), String(i))));
  function coords(p) { $("x").value=p.x; $("y").value=p.y; }
  $("change").addEventListener("click",()=>{
    if (playing) seek(frame);
    $("preset").value="";
    coords(frame===FOCUS || awaitingManualVerdict ? source : {x:29,y:42});
    $("picker").showModal();
  });
  $("preset").addEventListener("change",e=>{
    if (e.target.value!=="") coords(CASES[Number(e.target.value)]);
  });
  for (const id of ["x","y"]) $(id).addEventListener("input",()=>{$("preset").value="";});
  function choose(p,manual=false) {
    if (!Echo.inZone(p)) return;
    awaitingManualVerdict=manual;
    source=p;
    $("picker").close();
    reset();
    $("start").focus({preventScroll:true});
  }
  $("sourceForm").addEventListener("submit",e=>{
    e.preventDefault();
    choose({x:$("x").valueAsNumber,y:$("y").valueAsNumber},$("preset").value==="");
  });
  $("close").addEventListener("click",()=>$("picker").close());
  $("random").addEventListener("click",()=>{
    let p;
    do { p={x:9+Math.floor(Math.random()*41),y:9+Math.floor(Math.random()*67)}; }
    while (p.x===source.x && p.y===source.y);
    choose(p);
  });
  function example(p,mode,length) {
    source=p; select("tank","disques"); select("mode",mode);
    $("length").value=length;
    reset(true);
    $("start").focus({preventScroll:true});
    $("experience").scrollIntoView({block:"start"});
  }
  $("short").addEventListener("click",()=>example(CASES[5],"inverse",240));
  $("lucky").addEventListener("click",()=>example(CASES[13],"normal",480));
  Limites.forEach(([x,y],i)=>$("failed").add(new Option("Départ "+xy({x,y}),String(i),false,x===13 && y===51)));
  function atlas() {
    const choice=Limites[Number($("failed").value)];
    Dessin.atlas($("map"),Limites,choice);
    $("map").setAttribute("aria-label","Départ sélectionné "+xy({x:choice[0],y:choice[1]})+
      ". 14 échecs entre les lignes 45 et 53, 3 entre les lignes 74 et 75, en colonnes 13 à 15.");
  }
  $("failed").addEventListener("change",atlas);
  $("retry").addEventListener("click",()=>{
    const [x,y]=Limites[Number($("failed").value)];
    example({x,y},"inverse",480);
  });
  $("download").addEventListener("click",()=>{
    const {recorded,clipped,playback,point,length,distance,hit} = scene;
    const name=selected("tank"), mode=selected("mode");
    const out=["x,y,cuve,lecture,echantillons,t,enregistrement,conserve,rejoue,pic_x,pic_y,erreur_cases,reussite"];
    for (let t=0; t<STEPS; t++) out.push([source.x,source.y,name,mode,length,t,recorded[t],clipped[t],
      playback[t],point?.x??"",point?.y??"",point ? distance : "",Number(hit)].join(","));
    const url=URL.createObjectURL(new Blob([out.join("\r\n")+"\r\n"],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url; link.download=["echo",source.x,source.y,name,mode,length].join("-")+".csv";
    document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  });
  function chart() {
    for (const [i,n] of Serie.durees.entries()) {
      const row=document.createElement("div");
      row.className="row";
      const title=document.createElement("span"); title.textContent=n+" pas";
      row.append(title);
      for (const key of ["vide","disques"]) {
        const count=Serie[key].inverse[i];
        const bar=document.createElement("div");
        const meter=document.createElement("meter"), number=document.createElement("b");
        meter.max=24; meter.min=0; meter.value=count;
        meter.setAttribute("aria-label", n + " pas, " + (key==="vide" ? "cuve vide" : "neuf disques"));
        number.textContent=count; bar.append(meter, number); row.append(bar);
      }
      $("bars").append(row);
    }
  }
  let aligned=true;
  function mirror() {
    const sensor = aligned ? Echo.AXIS : SENSOR;
    const a=Echo.listen(Echo.CLEAR,{x:23,y:24},sensor);
    const b=Echo.listen(Echo.CLEAR,{x:23,y:60},sensor);
    const diff=Math.max(...a.map((v,t)=>Math.abs(v-b[t])));
    const same=a.filter((v,t)=>v===b[t]).length;
    Dessin.mirror($("mirror"),a,b,sensor.y);
    $("mirror").setAttribute("aria-label","Sources (23, 24) et (23, 60). Capteur " + xy(sensor) + ".");
    $("delta").textContent=same+" valeurs identiques sur 480. Écart absolu maximal de "+fr(diff,6)+".";
    $("shift").innerHTML=(aligned ? "Décaler le capteur de 8 cases" : "Replacer le capteur sur l’axe")+icon("chevron");
  }
  $("shift").addEventListener("click",()=>{aligned=!aligned; mirror();});
  reset(); chart(); atlas(); mirror();
})();
