"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  // Only the text and the entry link depend on the language. Never put
  // a hidden source, a trial result or a draft coordinate in the URL.
  const routes = {experience:"experiment", resultats:"results", blind:"blind",
    longer:"longer", miroir:"mirror", methode:"method"};
  const anchorLinks = [...document.querySelectorAll('a[href^="#"]')].map(a=>[a,a.hash.slice(1)]);
  const staticText = [...document.querySelectorAll("[data-en]")].map(el=>[el,el.textContent]);
  const names = [...document.querySelectorAll("[data-name]")].map(el=>[el,el.getAttribute("aria-label")]);
  const meta = document.querySelector('meta[name="description"]'), originalMeta=meta.content;
  function route(){
    const hash=location.hash.slice(1);
    const en=hash==="en" || hash.startsWith("en-");
    const target=en ? hash.slice(3) : hash;
    const id=en ? Object.keys(routes).find(k=>routes[k]===target)||target : target;
    return {en,id};
  }
  let english=route().en;
  const tr=(fr,en)=>english ? en : fr;
  const address=id=>english ? (id ? "#en-"+(routes[id]||id) : "#en") : (id ? "#"+id : "");
  const number = (n, decimals=1) => n.toLocaleString(tr("fr-FR","en-GB"),{maximumFractionDigits:decimals});
  const xy = p => "(" + p.x + ", " + p.y + ")";
  const amplitude = n => (n<0 ? "−" : "+")+Math.abs(n).toFixed(6).replace(".",tr(",","."));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const selected = group => document.querySelector('input[name="'+group+'"]:checked').value;
  function select(group, value) {
    document.querySelector('input[name="'+group+'"][value="'+value+'"]').checked = true;
  }
  function error() {
    $("problem").hidden=false;
    $("problem").textContent=tr(
      "Calcul interrompu. Vérifiez que le dossier est complet et ouvrez index.html dans un navigateur récent.",
      "Simulation interrupted. Extract the entire folder and open index.html in a recent browser.");
  }
  function translatePage() {
    document.documentElement.lang=tr("fr","en");
    document.title="Écho seul · "+tr("D’où vient l’onde ?","Where did the wave start?");
    meta.content=tr(originalMeta,"Replay a wave in two simulated tanks. Try 24 starting points, then check all 2,747 positions with a single sensor.");
    for(const [el,text] of staticText) el.textContent=tr(text,el.dataset.en);
    for(const [el,name] of names) el.setAttribute("aria-label",tr(name,el.dataset.name));
    for(const [a,id] of anchorLinks) a.setAttribute("href",address(id));
    for(const el of [$("language"),$("pickerLanguage")]) {
      el.lang=tr("en","fr");
      el.textContent=tr("English","Français");
      el.setAttribute("aria-label",tr("Switch to English","Passer au français"));
    }
    if (!$("problem").hidden) error();
  }
  window.addEventListener("error", error);
  translatePage();
  if (!window.Echo || !window.Dessin || !window.Serie || !window.Limites) {
    error();
    $("language").addEventListener("click",()=>{english=!english;translatePage();});
    return;
  }
  const {FOCUS, STEPS, SENSOR, CASES} = Echo;
  const initial = CASES[5];
  let source = initial, scene, frame=0, playing=false, request=0;
  let awaitingManualVerdict=false, comparing=false;
  let recorded = null, cachedMap, cachedPoint;
  let memory = null;
  const summary = $("finding").parentElement;
  function compute() {
    const map = selected("tank")==="vide" ? Echo.CLEAR : Echo.SCATTER;
    const length = Number($("length").value);
    const reverse = selected("mode")==="inverse";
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
    describeFrame();
  }
  function describeFrame(){
    $("time").setAttribute("aria-valuetext",tr("Pas "+frame+" sur "+FOCUS,"Step "+frame+" of "+FOCUS));
  }
  function describe(preview=false) {
    const finished = frame===FOCUS;
    const {point,hit,distance,reverse,length} = scene;
    $("steps").value=length+tr(" pas","");
    $("length").setAttribute("aria-valuetext",tr(length+" premiers échantillons","First "+length+" samples"));
    const clip=length===STEPS ?
      tr("Les 480 échantillons sont conservés.","All 480 samples kept.") :
      tr("Les "+length+" premiers échantillons sont conservés. La suite est remplacée par des zéros avant lecture.",
         "First "+length+" samples kept. The rest are set to zero before replay.");
    const help=clip+tr(" Les flèches changent la durée de 60 pas."," Arrow keys change the length by 60 samples.");
    if($("clip").textContent!==help)$("clip").textContent=help;
    const prompting=comparing && scene.map===Echo.SCATTER && reverse && finished;
    $("prompt").hidden=!prompting;
    $("length").setAttribute("aria-describedby",prompting ? "clip prompt" : "clip");
    let title, detail, label, state, glyph;
    if (finished) {
      awaitingManualVerdict=false;
      const gap = point ? number(distance)+(distance===1 ? tr(" case"," cell") : tr(" cases"," cells")) : "—";
      title = !point ? tr("Aucun pic","No peak") : hit ? tr("Source retrouvée","Hit") : tr("Source manquée","Miss");
      if (point) title += distance===0 ? tr(" · position exacte"," · exact position") :
        tr(" · écart de "+gap," · error of "+gap);
      detail = tr("Pic ","Peak ") + (point ? xy(point) : tr("absent","absent")) + " · Source " + xy(source);
      label = tr("Rejouer le retour","Replay again"); glyph="return"; state=tr("Mesure du pic","Peak reading");
    } else if (playing) {
      title = reverse ? tr("Lecture à rebours","Playing in reverse") : tr("Lecture à l’endroit","Playing forward");
      detail = tr("Le retour s’arrête au pas 463 pour mesurer le pic.","Replay stops at step 463 to measure the peak.");
      label = tr("Mettre en pause","Pause"); glyph="pause"; state=tr("Retour en cours","Playing");
    } else {
      title=awaitingManualVerdict ? tr("Point pris en compte · Source cachée","Point set · Source hidden") :
        tr("Source cachée","Source hidden");
      detail=awaitingManualVerdict ? tr("Choisissez « Verdict » sous la cuve.","Choose Verdict below the tank.") :
        tr("Mesure au pas 463 · tolérance de 3 cases.","Measured at step 463 · within 3 cells counts as a hit.");
      label = preview || frame===0 ? tr("Lancer le retour","Start replay") : tr("Reprendre","Resume");
      glyph="play"; state=preview ? tr("Aperçu du retour","Replay preview"):tr("Retour en pause","Paused");
    }
    const animationLabel = playing ? tr("Mettre en pause","Pause animation") :
      finished ? tr("Rejouer l’animation","Play animation again") :
      preview || frame===0 ? tr("Animer le retour","Play animation") : tr("Reprendre l’animation","Resume animation");
    $("animate").innerHTML=icon(glyph);
    $("animate").title=animationLabel;
    $("animate").setAttribute("aria-label",animationLabel);
    if (reduced.matches && !playing) {
      label = finished ? tr("Revoir l’aperçu","Show preview") : tr("Afficher le verdict","Show verdict");
      glyph = finished ? "return" : "chevron";
    }
    $("phase").textContent=state;
    const levels=finished && point ? tr("Champ au pic ","Field at peak ")+amplitude(scene.field[Echo.idx(point)])+
      tr(" · à la source "," · at source ")+amplitude(scene.field[Echo.idx(source)]) : "";
    // Replace all three lines together. Scrubbing identical messages is silent.
    if(title!==$("finding").textContent || detail!==$("details").textContent || levels!==$("levels").textContent) {
      const lines=[["finding",title],["details",detail],["levels",levels]].map(([id,text])=>{
        const el=document.createElement(id==="finding" ? "strong" : "span");
        el.id=id; el.textContent=text; el.hidden=!text;
        return el;
      });
      summary.replaceChildren(lines[0]," ",lines[1]," ",lines[2]);
    }
    summary.classList.toggle("miss",finished && !hit);
    $("start").innerHTML=icon(glyph)+"<span>"+label+"</span>";
    $("download").hidden=!finished;
    $("jump").innerHTML=finished ? tr("Début ","Beginning ")+icon("return") : "Verdict "+icon("chevron");
    $("jump").title=finished ? tr("Revenir au début du retour","Go to the beginning of replay"):tr("Aller au verdict","Jump to verdict");
    const tank=scene.map.disks.length ? tr("Cuve à neuf disques","Tank with nine discs") : tr("Cuve vide","Empty tank");
    const mode=reverse ? tr("à rebours","reverse") : tr("à l’endroit","forward");
    $("water").setAttribute("aria-label",tank+
      tr(", capteur à droite, recherche à gauche, ",", sensor on the right, search area on the left, ")+mode+", "+
      length+tr(" pas conservés. "," samples kept. ")+title+". "+detail);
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
    clearValidation();
    coords(frame===FOCUS || awaitingManualVerdict ? source : {x:29,y:42});
    $("picker").showModal();
  });
  $("preset").addEventListener("change",e=>{
    clearValidation();
    if (e.target.value!=="") coords(CASES[Number(e.target.value)]);
  });
  const inputs=[$("x"),$("y")];
  function clearValidation(){
    $("validation").hidden=true;
    $("validation").textContent="";
    for(const el of inputs){
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
    }
  }
  function validate(focus=true){
    const invalid=inputs.filter(el=>!el.validity.valid);
    if(!invalid.length){clearValidation();return true;}
    for(const el of inputs){
      if(invalid.includes(el)){
        el.setAttribute("aria-invalid","true");
        el.setAttribute("aria-describedby","validation");
      } else {
        el.removeAttribute("aria-invalid");
        el.removeAttribute("aria-describedby");
      }
    }
    $("validation").hidden=false;
    $("validation").textContent=invalid.map(el=>tr(
      "Entrez un entier de "+el.min+" à "+el.max+" pour "+el.id.toUpperCase()+".",
      "Enter a whole number from "+el.min+" to "+el.max+" for "+el.id.toUpperCase()+"."
    )).join(" ");
    if(focus)invalid[0].focus();
    return false;
  }
  for(const input of inputs)input.addEventListener("input",()=>{
    $("preset").value="";
    if(!$("validation").hidden)validate(false);
  });
  function choose(p,manual=false) {
    if (!Echo.inZone(p)) return;
    comparing=false;
    awaitingManualVerdict=manual;
    source=p;
    $("picker").close();
    reset();
    $("jump").focus();
  }
  $("sourceForm").addEventListener("submit",e=>{
    e.preventDefault();
    if(!validate())return;
    choose({x:$("x").valueAsNumber,y:$("y").valueAsNumber},$("preset").value==="");
  });
  $("picker").addEventListener("close",clearValidation);
  $("close").addEventListener("click",()=>$("picker").close());
  $("random").addEventListener("click",()=>{
    let p;
    do { p={x:9+Math.floor(Math.random()*41),y:9+Math.floor(Math.random()*67)}; }
    while (p.x===source.x && p.y===source.y);
    choose(p);
  });
  function example(p,mode,length,focus,paired=false) {
    comparing=paired;
    source=p; select("tank","disques"); select("mode",mode);
    $("length").value=length;
    reset(true);
    const el=document.querySelector(focus);
    el.focus({preventScroll:true});
    if(window.matchMedia("(max-width:850px)").matches) document.querySelector(".controls").scrollIntoView({block:"center"});
    else $("experience").scrollIntoView({block:"start"});
  }
  $("short").addEventListener("click",()=>example(CASES[5],"inverse",240,"#length"));
  $("lucky").addEventListener("click",()=>example(CASES[13],"normal",480,"[name=mode]:checked"));
  $("challenge").addEventListener("click",()=>example(CASES[15],"inverse",240,"#length",true));
  Limites.forEach(([x,y],i)=>$("failed").add(new Option("Départ "+xy({x,y}),String(i),false,x===13 && y===51)));
  function atlas() {
    const choice=Limites[Number($("failed").value)];
    Dessin.atlas($("map"),Limites,choice,english);
    $("map").setAttribute("aria-label",tr("Départ sélectionné ","Selected source ")+xy({x:choice[0],y:choice[1]})+
      tr(". 14 échecs entre les lignes 45 et 53, 3 entre les lignes 74 et 75, en colonnes 13 à 15.",
         ". Columns 13 to 15 contain 14 misses in rows 45 to 53 and 3 in rows 74 to 75."));
  }
  $("failed").addEventListener("change",atlas);
  $("retry").addEventListener("click",()=>{
    const [x,y]=Limites[Number($("failed").value)];
    example({x,y},"inverse",480,"[name=tank]:checked");
  });
  $("download").addEventListener("click",()=>{
    // The filename and every row describe the same computed trial.
    const {source,map,reverse,recorded,clipped,playback,point,length,distance,hit} = scene;
    const name=map===Echo.CLEAR ? "vide" : "disques", mode=reverse ? "inverse" : "normal";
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
    $("bars").replaceChildren();
    for (const [i,n] of Serie.durees.entries()) {
      const row=document.createElement("div");
      row.className="row";
      const title=document.createElement("span"); title.textContent=n+tr(" pas","");
      row.append(title);
      for (const key of ["vide","disques"]) {
        const count=Serie[key].inverse[i];
        const bar=document.createElement("div");
        const meter=document.createElement("meter"), number=document.createElement("b");
        meter.max=24; meter.min=0; meter.value=count;
        meter.setAttribute("aria-label", n + tr(" pas, "," samples, ") +
          (key==="vide" ? tr("cuve vide","empty tank") : tr("neuf disques","nine discs")));
        const unit=count===1 ? tr(" réussite sur 24"," hit out of 24") : tr(" réussites sur 24"," hits out of 24");
        meter.setAttribute("aria-valuetext",count+unit);
        number.textContent=count; number.setAttribute("aria-hidden","true"); bar.append(meter, number); row.append(bar);
      }
      $("bars").append(row);
    }
  }
  let aligned=true;
  const traces=new Map();
  function mirror() {
    const sensor = aligned ? Echo.AXIS : SENSOR;
    if(!traces.has(sensor.y))traces.set(sensor.y,[24,60].map(y=>Echo.listen(Echo.CLEAR,{x:23,y},sensor)));
    const [a,b]=traces.get(sensor.y);
    const diff=Math.max(...a.map((v,t)=>Math.abs(v-b[t])));
    const same=a.filter((v,t)=>v===b[t]).length;
    Dessin.mirror($("mirror"),a,b,sensor.y,english);
    $("mirror").setAttribute("aria-label",tr("Sources (23, 24) et (23, 60). Capteur ","Sources (23, 24) and (23, 60). Sensor ")+xy(sensor)+".");
    $("delta").textContent=same+tr(" valeurs identiques sur 480. Écart absolu maximal de ",
      " of 480 values match exactly. Largest absolute difference ")+number(diff,6)+".";
    $("shift").innerHTML=(aligned ? tr("Décaler le capteur de 8 cases","Move the sensor 8 cells") :
      tr("Replacer le capteur sur l’axe","Move the sensor back to the centre line"))+icon("chevron");
  }
  $("shift").addEventListener("click",()=>{
    aligned=!aligned; mirror();
    $("mirrorStatus").textContent=$("delta").textContent;
  });
  function views(){
    $("preset").options[0].text=tr("Coordonnées libres","Custom coordinates");
    CASES.forEach((p,i)=>{
      $("preset").options[i+1].text=tr("Cas ","Case ")+String(i+1).padStart(2,"0")+" · "+xy(p);
    });
    Limites.forEach(([x,y],i)=>{$("failed").options[i].text=tr("Départ ","Source ")+xy({x,y});});
    if(!$("validation").hidden)validate(false);
    $("mirrorStatus").textContent="";
    chart(); atlas(); mirror();
  }
  function changeLanguage(en){
    if(english===en)return;
    english=en;
    // Keep the original double-precision verdict, timer, cache and all inputs.
    translatePage(); describeFrame(); describe(previewing); views();
  }
  function switchLanguage(){
    const {id}=route();
    changeLanguage(!english);
    try {
      const next=new URL(location.href);
      next.hash=address(id);
      history.replaceState(null,"",next.href);
    } catch { /* The language also works with a read-only local address. */ }
  }
  for(const button of [$("language"),$("pickerLanguage")]) button.addEventListener("click",switchLanguage);
  function navigate(){
    const {id,en}=route();
    changeLanguage(en);
    if(!id){
      if(en && !$("picker").open) window.scrollTo({top:0,behavior:"instant"});
      return;
    }
    const el=$(id);
    if(!el||!el.closest("main")||$("picker").open)return;
    if(el.matches("section,aside,h1,h2,h3")){
      el.setAttribute("tabindex","-1");
      el.focus({preventScroll:true});
    }
    el.scrollIntoView({block:"start",behavior:"instant"});
  }
  // Clicking the current chapter again must work even without a hashchange.
  for(const [a] of anchorLinks)a.addEventListener("click",event=>{
    if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey&&a.hash===location.hash){
      event.preventDefault();navigate();
    }
  });
  window.addEventListener("hashchange",navigate);
  function restoreControls() {
    // History traversal may change form fields without an input event.
    // Keep a cached trial intact and never copy restored fields into a new trial.
    select("tank",scene.map===Echo.CLEAR ? "vide" : "disques");
    select("mode",scene.reverse ? "inverse" : "normal");
    $("length").value=scene.length;
    $("time").value=frame;
    atlas();
  }
  window.addEventListener("pageshow",restoreControls);
  window.addEventListener("popstate",restoreControls);
  select("tank","disques");select("mode","inverse");
  $("length").value=STEPS;
  reset();views();navigate();
})();
