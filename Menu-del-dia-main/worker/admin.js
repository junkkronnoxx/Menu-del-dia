"use strict";
const byId = id => document.getElementById(id);
const sections = {sopas:"Sopas", acompanamientos:"Acompañamientos", fuertes:"Platos fuertes", postre:"Postre", bebida:"Bebida"};
let version;
for (const [id, title] of Object.entries(sections)) {
  const label = document.createElement("label");
  const input = document.createElement("textarea");
  input.id = id; input.rows = 2; input.maxLength = 167; input.required = true;
  label.textContent = title; label.append(input); byId("platillos").append(label);
  input.addEventListener("input", () => input.setCustomValidity(""));
}

async function loadMenu() {
  byId("recargar").hidden = true;
  byId("campos").disabled = true;
  try {
    const response = await fetch("/api/menu", {cache:"no-store"});
    if (!response.ok) throw new Error();
    const {menu, version:current} = await response.json();
    for (const key of ["fecha","precio","tema"]) byId(key).value = menu[key];
    for (const id of Object.keys(sections)) {byId(id).value = menu[id].join("\n"); byId(id).setCustomValidity("");}
    version = current; byId("campos").disabled = false; byId("publicar").disabled = false;
    byId("mensaje").textContent = "";
  } catch {
    byId("mensaje").textContent = "No se pudo cargar el menú. Comprueba la conexión y vuelve a intentarlo.";
    byId("recargar").hidden = false;
  }
}
byId("recargar").addEventListener("click",loadMenu);
byId("admin-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if (byId("publicar").disabled) return;
  const menu = {fecha:byId("fecha").value, precio:Number(byId("precio").value), tema:byId("tema").value};
  for (const id of Object.keys(sections)) {
    const field = byId(id);
    menu[id] = field.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    field.setCustomValidity(menu[id].length >= 1 && menu[id].length <= 3 && menu[id].every(s=>s.length<=55) ? "" : "Escribe de 1 a 3 opciones, con hasta 55 caracteres cada una.");
  }
  if (!byId("admin-form").reportValidity()) return;
  byId("campos").disabled = true;
  byId("mensaje").textContent = "Publicando…";
  try {
    const response = await fetch("/api/admin/menu",{method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify({menu, version})});
    const result = await response.json();
    if (response.status === 409) {byId("recargar").hidden=false; byId("publicar").disabled=true;}
    if (response.status === 403) throw new Error("Tu sesión no permite publicar el menú. Vuelve a entrar con la cuenta administradora.");
    if (!response.ok) throw new Error(result.error || "No se pudo publicar. Tu formulario conserva los cambios.");
    version = result.version; byId("mensaje").textContent = "Menú publicado. Ya está disponible para los clientes.";
  } catch(error) {byId("mensaje").textContent = error instanceof TypeError ? "Se perdió la conexión. Revisa el menú publicado antes de volver a intentarlo." : error.message;}
  finally {byId("campos").disabled=false;}
});
loadMenu();
