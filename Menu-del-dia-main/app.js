"use strict";
const $ = (selector) => document.querySelector(selector);
const courses = [
  { key: "sopas", title: "Sopas", icon: "soup" },
  { key: "acompanamientos", title: "Acompañamientos", icon: "leaf" },
  { key: "fuertes", title: "Platos fuertes", icon: "cloche" },
  { key: "postre", title: "Postre", icon: "pudding" },
  { key: "bebida", title: "Bebida", icon: "glass" }
];
const icons = {
  edit:'<path d="M12 20H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h5m.5 9 3.5-.7L21 9a2.1 2.1 0 0 0-3-3l-7 7-.5 4Zm5.8-9.3 3 3"/>',
  utensils:'<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M18 3c-3 3-4 7-4 10h4m0-10v18"/>',
  picture:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1"/><path d="m4 17 5-5 3 3 3-4 5 6"/>',
  waves:'<path d="M2 8q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 16q2.5-3 5 0t5 0 5 0 5 0"/>',
  jelly:'<path d="M4 12a8 8 0 0 1 16 0q-2 3-4 0-2 3-4 0-2 3-4 0-2 3-4 0Zm3 3q1 2 0 4m5-4q-2 3 0 6m5-6q2 2 0 5M9 8l1.5-1"/>',
  spark:'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z"/>',
  soup:'<path d="M2 12h20c-1 5-4 8-10 8S3 17 2 12Zm5 9h10M7 9c-2-2 2-3 0-6m5 6c-2-2 2-3 0-6m5 6c-2-2 2-3 0-6"/>',
  leaf:'<path d="M4 19c4-1 8-5 13-11M4 17C1 8 13 7 20 3c1 9-2 18-13 16M10 13V9m1 5h5"/>',
  cloche:'<path d="M2 17h20M4 16a8 8 0 0 1 16 0M8 11q1-2 3-2M3 20h18"/><circle cx="12" cy="5.5" r="1.5"/>',
  pudding:'<path d="M3 18h18q-1 3-9 3t-9-3Zm3 0 2-11q4-3 8 0l2 11M8 8q2 2 4 0t4 0M10 12l-.5 3m5-3 .5 3"/>',
  glass:'<path d="m6 6 1.5 15h9L18 6H6Zm1 4q2-1 5 0t5 0m-5-3 2-5h4"/>',
  ornament:'<path d="M12 22V6m0 12C6 17 3 12 3 8c5 0 8 3 9 7m0 3c6-1 9-6 9-10-5 0-8 3-9 7M12 2c-4 4-4 7 0 10 4-3 4-6 0-10Z"/>',
  expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2V5Zm6-2v15m6-12v15"/>',
  phone:'<path d="m5 3 4 1 1 4-2 2a15 15 0 0 0 6 6l2-2 4 1 1 4c-1 3-5 3-10 0C5 15 1 7 5 3Z"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".8" fill="currentColor"/>',
  check:'<path d="m4 12 5 5L20 6"/>', x:'<path d="m5 5 14 14M19 5 5 19"/>'
};
function decorate(root=document) {
  root.querySelectorAll("i[data-icon]").forEach(node => {
    node.setAttribute("aria-hidden","true");
    node.innerHTML = '<svg viewBox="0 0 24 24">'+icons[node.dataset.icon]+'</svg>';
  });
}
const assetDirectory = new URL("./assets/", document.currentScript.src);
const serviceOrigin = "https://biglietti-dei-nonni-menu.artfuldot8.chatgpt.site";
let menu;
let theme;
let showingRestaurantPoster = false;
let lastVersion;
let refreshPending = false;
const prettyPrice = value => "$"+Number(value).toLocaleString("es-MX",{maximumFractionDigits:2});
const prettyDate = value => value ? new Intl.DateTimeFormat("es-MX",{day:"numeric",month:"long",year:"numeric"}).format(new Date(value+"T12:00:00")) : "";
let noticeTimer;
function notify(message) {
  $("#notice").textContent=message;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$("#notice").textContent="",4200);
}
function render() {
  $("#hero-price").textContent=prettyPrice(menu.precio);
  $("#menu-date").textContent=prettyDate(menu.fecha);
  const nodes=courses.map(course=>{
    const article=document.createElement("article");
    article.className="course-card";
    article.innerHTML='<div class="course-head"><i data-icon="'+course.icon+'"></i><h3>'+course.title+'</h3></div><ul></ul>';
    for(const value of menu[course.key]){
      const li=document.createElement("li");li.textContent=value;article.querySelector("ul").append(li);
    }
    return article;
  });
  $("#courses").replaceChildren(...nodes);decorate($("#courses"));
  setTheme(theme);
}
const images = new Map();
function artwork(name){
  if(!images.has(name)){
    const img=new Image();
    const ready=new Promise((resolve,reject)=>{img.onload=()=>resolve(img);img.onerror=()=>{images.delete(name);reject(new Error("No se pudo cargar el fondo del cartel."));};});
    images.set(name,ready);img.src=new URL(name === "original" ? "cartel-restaurante.webp" : "poster-"+name+".webp", assetDirectory).href;
  }
  return images.get(name);
}
let revision=0;
let pendingPoster;
function setTheme(name){
  theme=name==="medusas"?"medusas":"delfines";
  document.documentElement.dataset.theme=theme;
  $("#hero-image").src=new URL("hero-"+theme+".webp", assetDirectory).href;
  document.querySelectorAll("[data-theme-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeChoice===theme)));
  const current=++revision;
  const original = theme === "delfines" && showingRestaurantPoster;
  pendingPoster=artwork(original ? "original" : theme).then(img=>{
    if(current!==revision)return;
    const canvas = $("#poster");
    canvas.width = original ? img.naturalWidth : 1080;
    canvas.height = original ? img.naturalHeight : 1350;
    if (original) canvas.getContext("2d").drawImage(img, 0, 0);
    else paintPoster(canvas,img,menu);
    if($("#lightbox").open)mirrorPoster();
  }).catch(error=>{if(current===revision)notify(error.message);throw error;});
  pendingPoster.catch(()=>{});
}
function paintPoster(canvas,image,data) {
  const ctx=canvas.getContext("2d");
  const w=canvas.width,h=canvas.height;
  ctx.fillStyle="#081215";ctx.fillRect(0,0,w,h);
  ctx.drawImage(image,0,0,w,h);
  const shade=ctx.createRadialGradient(w/2,h/2,10,w/2,h/2,550);
  shade.addColorStop(0,"rgba(0,8,10,.4)");shade.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  ctx.textAlign="center";ctx.textBaseline="middle";
  const gold="#edcc88",cream="#fff2d9",soft="#e6dcca";
  function line(str,y,font,tint,width=760){
    ctx.font=font;ctx.shadowColor="#000";ctx.shadowBlur=6;ctx.fillStyle=tint;
    ctx.fillText(str,w/2,y,width);ctx.shadowBlur=0;
  }
  function rule(y,half){
    ctx.strokeStyle="#b9995f";ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(w/2-half,y);ctx.lineTo(w/2-12,y);ctx.moveTo(w/2+12,y);ctx.lineTo(w/2+half,y);ctx.stroke();
    ctx.fillStyle=gold;ctx.save();ctx.translate(w/2,y);ctx.rotate(Math.PI/4);ctx.fillRect(-4,-4,8,8);ctx.restore();
  }
  line("Biglietti",139,"59px Georgia, serif",gold);
  line("dei Nonni",195,"italic 46px Georgia, serif",gold);
  rule(245,125);
  line("Menú del día",309,"italic 86px Georgia, serif",cream,640);
  line(prettyDate(data.fecha) || "Comida a partir de la 1:30 p. m.",378,"26px Georgia, serif",soft);
  const rows=[];
  function wordWrap(text,limit){
    const result=[];let current="";
    for(const word of text.split(/\s+/)){
      const test=current?current+" "+word:word;
      if(current && ctx.measureText(test).width>limit){result.push(current);current=word;}else current=test;
    }
    if(current)result.push(current);
    return result;
  }
  ctx.font="39px Georgia, serif";
  courses.forEach(c=>rows.push({title:c.title.toLocaleUpperCase("es-MX"),lines:data[c.key].flatMap(v=>wordWrap(v,635))}));
  const needed=rows.reduce((n,g)=>n+44+g.lines.length*46+24,0);
  const scale=Math.min(1.15,640/needed);
  let y=425+Math.max(0,(640-needed*scale)/2);
  for(const group of rows){
    line(group.title,y+12*scale,(22*scale)+"px Arial, sans-serif",gold);
    y+=44*scale;
    for(const item of group.lines){line(item,y,(39*scale)+"px Georgia, serif",cream,645);y+=46*scale;}
    y+=24*scale;
  }
  rule(1084,185);
  line(prettyPrice(data.precio),1152,"italic 94px Georgia, serif",gold,470);
  line("MXN POR PERSONA",1215,"22px Arial, sans-serif",soft);
  line("Av. Reforma 304 B-1 · Chipilo, Puebla",1270,"26px Georgia, serif",cream,630);
}
function mirrorPoster(){
  let copy=$("#large-art canvas");if(!copy){copy=document.createElement("canvas");$("#large-art").append(copy);}
  copy.width=$("#poster").width;copy.height=$("#poster").height;
  copy.getContext("2d").drawImage($("#poster"),0,0);
}
async function latestPoster(){
  let version;
  do{version=pendingPoster;await version;}while(version!==pendingPoster);
}
async function openPoster(){try{await latestPoster();mirrorPoster();$("#lightbox").showModal();}catch{notify("No se pudo abrir el cartel. Intenta de nuevo.");}}
function saveBlob(blob,filename){
  const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function downloadPoster(){
  try{await latestPoster();const blob=await new Promise(resolve=>$("#poster").toBlob(resolve,"image/png"));if(!blob)throw new Error();
    saveBlob(blob,"Biglietti-"+theme+"-"+(menu.fecha||"menu")+".png");notify("Cartel listo para descargar.");
  }catch{notify("No se pudo generar el PNG. Intenta de nuevo.");}
}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
document.querySelectorAll("[data-theme-choice]").forEach(b=>b.addEventListener("click",()=>setTheme(b.dataset.themeChoice)));
document.querySelectorAll(".js-download").forEach(b=>b.addEventListener("click",downloadPoster));
$("#ver-cartel").addEventListener("click",openPoster);$("#poster-open").addEventListener("click",openPoster);
function updateNav(){
  const target=location.hash||"#inicio";
  document.querySelectorAll("nav a").forEach(a=>{const active=a.hash===target || (a.hash==="#inicio"&&target==="#platillos");a.classList.toggle("on",active);if(active)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");});
}
window.addEventListener("hashchange",updateNav);
async function refreshMenu() {
  if (refreshPending || document.hidden) return;
  refreshPending = true;
  try {
    const response = await fetch(serviceOrigin + "/api/menu", {cache:"no-store", credentials:"omit", signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error();
    const next = await response.json();
    if (!next.menu || !next.version || !courses.every(c => Array.isArray(next.menu[c.key]))) throw new Error();
    if (next.version !== lastVersion) {
      if (!menu || next.menu.tema !== menu.tema) theme = next.menu.tema;
      menu = next.menu;
      showingRestaurantPoster = next.original;
      render();
      lastVersion = next.version;
    }
    document.documentElement.classList.remove("espera-menu");
    $("#menu-error").textContent = "";
  } catch {
    $("#menu-error").textContent = menu ? "Se perdió la conexión. Se muestra el último menú recibido." : "No se pudo consultar el menú. Volveremos a intentarlo en unos segundos.";
  } finally {refreshPending = false;}
}
decorate();updateNav();refreshMenu();
window.setInterval(refreshMenu,15000);
document.addEventListener("visibilitychange",refreshMenu);
window.addEventListener("online",refreshMenu);
window.addEventListener("focus",refreshMenu);
