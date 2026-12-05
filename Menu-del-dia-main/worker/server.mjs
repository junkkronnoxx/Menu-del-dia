// The build supplies initialMenu, staticAssets, adminHtml and adminScript.
const menuKey = "publicaciones/menu.json";
const courses = ["sopas", "acompanamientos", "fuertes", "postre", "bebida"];
const publicHeaders = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
const privateHeaders = { "Cache-Control": "private, no-store", "X-Frame-Options": "DENY" };

function json(body, status = 200, headers = privateHeaders) {
  return Response.json(body, { status, headers });
}

function matchesArtwork(menu) {
  return menu.precio === initialMenu.precio && menu.fecha === initialMenu.fecha &&
    courses.every(key => JSON.stringify(menu[key]) === JSON.stringify(initialMenu[key]));
}

function published(menu, version, updatedAt) {
  return {menu, version, updatedAt, original: matchesArtwork(menu)};
}

async function readMenu(bucket) {
  const object = await bucket.get(menuKey);
  if (!object) return published(initialMenu, "inicial", null);
  const {menu, updatedAt} = await object.json();
  return published(menu, object.etag, updatedAt);
}

function cleanMenu(value) {
  if (!value || typeof value !== "object") return null;
  const {fecha, precio, tema} = value;
  if (typeof fecha !== "string" || (fecha && (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
      !Number.isFinite(Date.parse(fecha)) || new Date(fecha).toISOString().slice(0,10) !== fecha))) return null;
  if (!Number.isFinite(precio) || precio < 1 || precio > 9999 || Math.abs(precio * 100 - Math.round(precio * 100)) > 0.000001) return null;
  if (!["delfines","medusas"].includes(tema)) return null;
  const menu = {fecha, precio, tema};
  for (const key of courses) {
    const values = value[key];
    if (!Array.isArray(values) || values.length < 1 || values.length > 3) return null;
    if (values.some(s => typeof s !== "string" || !s.trim() || s.trim().length > 55 || /[\x00-\x1f]/.test(s))) return null;
    menu[key] = values.map(s => s.trim());
  }
  return menu;
}

function hasOwnerIdentity(req, env) {
  const userId = req.headers.get("oai-authenticated-user-id");
  const email = req.headers.get("oai-authenticated-user-email");
  return Boolean(userId && email && env.MENU_OWNER_EMAIL &&
    email.trim().toLowerCase() === env.MENU_OWNER_EMAIL.trim().toLowerCase());
}

async function canAdminister(req, env) {
  if (!hasOwnerIdentity(req, env)) return false;
  const latest = await env.BUCKET.head(menuKey);
  const registered = latest?.customMetadata?.adminSubject;
  return !registered || registered === req.headers.get("oai-authenticated-user-id");
}

function gate(signedIn) {
  const title = signedIn ? "Acceso reservado al administrador" : "Administración del menú";
  const description = signedIn ? "Esta cuenta no tiene permiso para publicar cambios." : "Entra con la cuenta autorizada del restaurante para editar los platillos y publicar el menú.";
  const action = signedIn ? "/signout-with-chatgpt?return_to=%2Fadmin" : "/signin-with-chatgpt?return_to=%2Fadmin";
  const label = signedIn ? "Cambiar de cuenta" : "Entrar con ChatGPT";
  return '<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/estilos.css"><title>'+title+' · Biglietti dei Nonni</title><main class="admin-shell"><div class="admin-card"><img src="/assets/emblema.svg" alt="" width="56" height="56"><p class="kicker">Biglietti dei Nonni</p><h1>'+title+'</h1><p>'+description+'</p><div class="admin-actions"><a target="_top" class="btn primary" href="'+action+'">'+label+'</a><a class="btn outline" href="/">Ver menú de clientes</a></div></div></main></html>';
}

async function writeMenu(req, env, origin) {
  if (!await canAdminister(req, env)) return json({error:"Solo el administrador puede publicar."}, 403);
  if (req.headers.get("Origin") !== origin || req.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
    return json({error:"Abre el panel de administración para publicar."}, 403);
  }
  if (Number(req.headers.get("Content-Length") || 0) > 16384) return json({error:"El menú es demasiado extenso."}, 413);
  const raw = await req.text();
  if (raw.length > 16384) return json({error:"El menú es demasiado extenso."}, 413);
  let input;
  try {input = JSON.parse(raw);} catch {return json({error:"El menú no es válido."}, 400);}
  const menu = cleanMenu(input?.menu);
  if (!menu || typeof input.version !== "string" || !/^(inicial|[a-f0-9]{32})$/.test(input.version)) {
    return json({error:"Revisa la fecha, el precio y los platillos del menú."}, 400);
  }
  const updatedAt = new Date().toISOString();
  const condition = input.version === "inicial" ? new Headers({"If-None-Match":"*"}) : {etagMatches:input.version};
  const result = await env.BUCKET.put(menuKey, JSON.stringify({menu, updatedAt}), {
    onlyIf:condition, httpMetadata:{contentType:"application/json"},
    customMetadata:{adminSubject:req.headers.get("oai-authenticated-user-id")}
  });
  if (!result) return json({error:"Hay una publicación más reciente. Recarga el menú para revisarla antes de guardar."}, 409);
  return json(published(menu, result.etag, updatedAt));
}

function staticResponse(asset, head) {
  const bytes = head ? null : Uint8Array.from(atob(asset.body), c => c.charCodeAt(0));
  return new Response(bytes, {headers:{"Content-Type":asset.type, "Cache-Control":"public, max-age=0, must-revalidate", "X-Content-Type-Options":"nosniff"}});
}

async function route(req, env) {
  const url = new URL(req.url), path = url.pathname;
  if (path === "/api/menu" && req.method === "GET") return json(await readMenu(env.BUCKET), 200, publicHeaders);
  if (path === "/api/admin/menu" && req.method === "PUT") return writeMenu(req, env, url.origin);
  if (!["GET","HEAD"].includes(req.method)) return json({error:"Método no permitido."}, 405);
  if (["/admin","/admin/","/admin/index.html","/admin/editor.js"].includes(path)) {
    const allowed = await canAdminister(req, env);
    const signedIn = Boolean(req.headers.get("oai-authenticated-user-id"));
    if (path.endsWith(".js")) {
      if (!allowed) return json({error:"Acceso reservado."},403);
      return new Response(adminScript, {headers:{...privateHeaders, "Content-Type":"text/javascript; charset=utf-8"}});
    }
    return new Response(allowed ? adminHtml : gate(signedIn), {
      status:signedIn && !allowed ? 403 : 200,
      headers:{...privateHeaders, "Content-Type":"text/html; charset=utf-8"}
    });
  }
  const asset = staticAssets[path === "/" ? "/index.html" : path];
  if (!asset || !Object.hasOwn(asset,"body")) return json({error:"Página no encontrada."},404);
  return staticResponse(asset, req.method === "HEAD");
}

export default {async fetch(req, env) {
  try {return await route(req,env);}
  catch {return json({error:"El servicio del menú no está disponible en este momento."},503,
    req.method === "GET" && new URL(req.url).pathname === "/api/menu" ? publicHeaders : privateHeaders);}
}};
