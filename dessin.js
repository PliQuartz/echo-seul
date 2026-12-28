/* Rendu seulement. Aucun pixel n'intervient dans les verdicts. */
"use strict";
globalThis.Dessin = (() => {
  const { W, H, ZONE, SENSOR, FOCUS } = Echo;
  const tau = 2 * Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const point = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, tau); };
  const line = (g, x, y, u, v) => { g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); };

  // Échelle divergente. La référence est fixe au cours d'un même retour.
  const stops = [
    [-1, [255,234,195]], [-.55,[233,141,90]], [-.28,[125,84,77]],
    [-.11,[48,56,63]], [0,[5,32,44]], [.10,[8,61,74]], [.28,[18,120,132]],
    [.54,[67,197,187]], [.84,[166,243,210]], [1,[245,255,225]]
  ];
  const palette = new Uint8ClampedArray(3 * 4097);
  for (let j = 0; j <= 4096; j++) {
    const v = j/2048 - 1;
    const i = Math.max(1, stops.findIndex(s => s[0] >= v));
    const [a, ca] = stops[i-1], [b, cb] = stops[i];
    for (let k=0; k<3; k++) palette[j*3+k] = ca[k] + (cb[k]-ca[k]) * (v-a)/(b-a);
  }

  // Interpolation du champ signé, puis coloration. Un tampon à 4 px par
  // point préserve les contours sans recalculer la propagation au zoom.
  const res = 4;
  const surface = document.createElement("canvas");
  surface.width = W*res; surface.height = H*res;
  const grid = surface.getContext("2d", {alpha:false});
  const image = grid.createImageData(surface.width,surface.height);
  const stretch = new Float32Array(W*res*H);
  function raster(values, scale) {
    const pixels = image.data, nx = surface.width;
    for (let y=0; y<H; y++) {
      for (let x=0; x<nx; x++) {
        const real = clamp((x+.5)/res-.5, 0, W-1), left = Math.floor(real);
        const k = y*W + left;
        const v = values[k], w = values[y*W+Math.min(left+1,W-1)];
        stretch[y*nx+x] = v + (w-v)*(real-left);
      }
    }
    let index = 0;
    const factor = 2048/scale;
    for (let y=0; y<surface.height; y++) {
      const real = clamp((y+.5)/res-.5, 0, H-1), up = Math.floor(real), f = real-up;
      const a = up*nx, b = Math.min(up+1,H-1)*nx;
      for (let x=0; x<nx; x++) {
        const v = stretch[a+x] * (1-f) + stretch[b+x]*f;
        const k = 3*clamp(Math.round(2048 + v*factor), 0, 4096);
        pixels[index++] = palette[k]; pixels[index++] = palette[k+1];
        pixels[index++] = palette[k+2]; pixels[index++] = 255;
      }
    }
    grid.putImageData(image,0,0);
  }
  function disk(g, x,y,r) {
    g.save();
    point(g,x,y,r+.2);
    g.fillStyle = "#08232d"; g.fill();
    g.strokeStyle = "#c9e8d999"; g.lineWidth=.19; g.stroke();
    g.clip(); g.strokeStyle="#7a9a9b38"; g.lineWidth=.16;
    for (let a=-2*r; a<2*r; a+=1.25) line(g,x+a-r,y+r,x+a+r,y-r);
    g.restore();
  }
  function pin(g, p, type) {
    const x = p.x+.5, y = p.y+.5;
    g.save();
    g.lineWidth = .42; g.shadowColor="#03191f"; g.shadowBlur=4;
    if (type === "sensor") {
      point(g,x,y,2.45); g.fillStyle="#0a2834"; g.fill();
      g.strokeStyle="#feae62"; g.lineWidth=.28; g.stroke();
      point(g,x,y,1.36); g.fillStyle="#ff8a3f"; g.fill();
      g.lineWidth=.26; line(g,x+2.6,y,W,y);
    } else if (type === "source") {
      point(g,x,y,3.12); g.strokeStyle="#06343d"; g.lineWidth=1.18; g.stroke();
      g.lineWidth=.61; g.strokeStyle="#61ffdc"; g.stroke();
    } else {
      g.strokeStyle="#061e28"; g.lineWidth=1.15;
      for (const style of ["#061e28","#fffdf2"]) {
        g.strokeStyle=style;
        line(g,x-2,y,x+2,y); line(g,x,y-2,x,y+2); g.lineWidth=.57;
      }
    }
    g.restore();
  }
  function field(canvas, values, setup, verdict) {
    const g = canvas.getContext("2d", {alpha:false});
    raster(values, setup.scale);
    g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    g.drawImage(surface,0,0,W,H);
    g.fillStyle="#d6ffff54";
    for (let y=2; y<H; y+=5) for (let x=0; x<W; x+=5) {
      point(g,x+.5,y+.5,.108); g.fill();
    }
    for (const [x,y,r] of setup.map.disks) disk(g,x+.5,y+.5,r);
    const {left, top, right, bottom} = ZONE;
    const w=right-left+1, h=bottom-top+1;
    g.strokeStyle="#e8f8eaab"; g.lineWidth=.2; g.setLineDash([.85,.87]);
    g.strokeRect(left,top,w,h); g.setLineDash([]);
    g.strokeStyle="#e8f8ea"; g.lineWidth=.37;
    for (const x of [left,right+1]) for (const y of [top,bottom+1]) {
      line(g,x,y,x+(x===left ? 2:-2),y); line(g,x,y,x,y+(y===top ? 2:-2));
    }
    pin(g,SENSOR,"sensor");
    if (verdict) {
      pin(g,setup.source,"source");
      if (setup.point) pin(g,setup.point,"peak");
    }
  }

  function curve(g, values, x, width, y, amplitude, color, end=values.length-1) {
    g.beginPath();
    for (let i=0; i<=end; i++) g.lineTo(x+width*i/end, y-values[i]*amplitude);
    g.strokeStyle=color; g.stroke();
  }
  function strip(canvas, values, t) {
    const g = canvas.getContext("2d"), w=canvas.width, h=canvas.height;
    g.clearRect(0,0,w,h);
    const scale=.43*h/(Math.max(...values.map(Math.abs)) || 1);
    g.lineWidth=1; g.strokeStyle="#ffffff44"; line(g,0,h/2,w,h/2);
    g.lineWidth=2.2;
    curve(g,values,0,w,h/2,scale,"#789294",FOCUS);
    const x = clamp(w*t/FOCUS,3,w-3);
    g.save(); g.beginPath(); g.rect(0,0,x,h); g.clip();
    curve(g,values,0,w,h/2,scale,"#81e5d5",FOCUS); g.restore();
    g.strokeStyle="#ff9e5a"; g.lineWidth=4; line(g,x,0,x,h);
    point(g, x, h/2, 7); g.fillStyle="#ffab69"; g.fill();
  }

  function mirror(canvas, a,b, sensorY, english=false) {
    const g = canvas.getContext("2d"), w=canvas.width, h=canvas.height;
    g.clearRect(0,0,w,h);
    g.setTransform(w/540,0,0,h/250,0,0);
    g.fillStyle="#09272d"; g.fillRect(0,0,540,250);
    g.save(); g.translate(22,52); g.scale(1.72,1.72);
    g.strokeStyle="#aacac9"; g.lineWidth=.7; g.strokeRect(0,0,W,H);
    g.setLineDash([2,3]); line(g,0,42.5,W,42.5); g.setLineDash([]);
    for (const [i,y] of [24,60].entries()) {
      g.fillStyle = i ? "#ffaf79" : "#81edda"; g.font="bold 10px Segoe UI, sans-serif";
      point(g,23.5,y+.5,2.9); g.fill(); g.fillText(i ? "B":"A",13,y+4);
      g.lineWidth=.75; g.strokeStyle=g.fillStyle;
      line(g,23.5,y+.5,111.5,sensorY+.5);
    }
    point(g,111.5,sensorY+.5,3.2); g.fillStyle="#fff9df"; g.fill();
    g.restore();
    g.font="14px Segoe UI, sans-serif"; g.fillStyle="#e4f2ed";
    g.fillText((english ? "Sensor" : "Capteur")+" (111, "+sensorY+")",22,35);
    const factor=37/Math.max(...a.map(Math.abs), ...b.map(Math.abs));
    for (const [i,trace] of [a,b].entries()) {
      const y=i*109+78, color=i ? "#ffaf79":"#81edda";
      g.lineWidth=1; g.strokeStyle="#ffffff40"; line(g,255,y,518,y);
      g.fillStyle=color; g.fillText(i ? "B  ·  (23, 60)":"A  ·  (23, 24)",255,y-43);
      g.lineWidth=1.38; curve(g,trace,255,263,y,factor,color);
    }
  }
  function atlas(canvas, misses, selected, english=false) {
    const g = canvas.getContext("2d");
    g.setTransform(canvas.width/510,0,0,canvas.height/406,0,0);
    g.clearRect(0,0,510,406);
    const x = col => 40+(col-9)*5, y = row => 47+(row-9)*5;
    function label(text, a,b,align="center",bold=false) {
      g.textAlign=align;
      g.font=(bold ? "600 17px Segoe UI, sans-serif":"15px Consolas, monospace");
      g.fillStyle="#264b4a"; g.fillText(text,a,b);
    }
    label(english ? "Search area" : "Zone de recherche",140,23,"center",true);
    label(english ? "Columns" : "Colonnes",390,23,"center",true);
    g.fillStyle="#dce5db"; g.fillRect(33,40,214,344);
    g.fillStyle="#89a19a";
    for (let i=9;i<=49;i++) for (let j=9;j<=75;j++) {
      point(g,x(i),y(j),.83); g.fill();
    }
    g.lineWidth=1.8; g.strokeStyle="#006c67";
    for (const p of Echo.CASES) {
      point(g,x(p.x),y(p.y),3.5); g.stroke();
    }
    for (const row of [9,45,53,75]) label(row,26,y(row)+4,"right");
    for (const col of [9,49]) label(col,x(col),402);
    const bigX = col => 390+(col-14)*30;
    for (const col of [13,14,15]) label(col,bigX(col),51);
    const bigY = row => row<60 ? 78+(row-45)*22 : 327+(row-74)*22;
    for (const [a,b] of [[45,53],[74,75]]) {
      g.strokeStyle="#9d6b50"; g.lineWidth=1.3;
      g.strokeRect(x(13)-5,y(a)-5,20,y(b)-y(a)+10);
      g.beginPath(); g.moveTo(x(15)+5,(y(a)+y(b))/2);
      g.lineTo(269,(y(a)+y(b))/2); g.lineTo(295,(bigY(a)+bigY(b))/2);
      g.lineTo(308,(bigY(a)+bigY(b))/2); g.stroke();
      for (let row=a; row<=b; row++) {
        label(row,337,bigY(row)+5,"right");
        for (let col=13; col<=15; col++) {
          g.fillStyle="#cedbd2"; g.fillRect(bigX(col)-6,bigY(row)-6,12,12);
        }
      }
    }
    g.fillStyle="#c84f21";
    for (const [col,row] of misses) {
      g.fillRect(x(col)-1.9,y(row)-1.9,3.8,3.8);
      g.fillRect(bigX(col)-6,bigY(row)-6,12,12);
    }
    const [sx,sy]=selected;
    g.strokeStyle="#142f33"; g.lineWidth=2.4;
    point(g,bigX(sx),bigY(sy),10); g.stroke();
    g.fillStyle="#142f33";
    g.beginPath(); g.moveTo(437,bigY(sy)); g.lineTo(448,bigY(sy)-5);
    g.lineTo(448,bigY(sy)+5); g.fill();
  }
  return { field, strip, mirror, atlas };
})();
