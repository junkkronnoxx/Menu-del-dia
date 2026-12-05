import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {test} from "node:test";

const compiled = await readFile(new URL("../dist/server/index.js",import.meta.url));
const {default:server} = await import("data:text/javascript;base64," + compiled.toString("base64"));
const origin = "https://menu.invalid";
const identity = {"oai-authenticated-user-id":"owner-subject","oai-authenticated-user-email":"owner@example.test"};

function environment(){
  let stored;
  const bucket = {
    async get(){return stored;}, async head(){return stored;},
    async put(key, body, {onlyIf, customMetadata}) {
      if (onlyIf instanceof Headers ? Boolean(stored) : onlyIf.etagMatches!==stored?.etag) return null;
      stored = {etag:createHash("md5").update(body).digest("hex"), customMetadata, json:async()=>JSON.parse(body)};
      return stored;
    }
  };
  return {BUCKET:bucket, MENU_OWNER_EMAIL:"owner@example.test"};
}
function call(env,path,options) {return server.fetch(new Request(origin+path,options),env);}
function publish(env,data,who=identity,requestOrigin=origin) {
  return call(env,"/api/admin/menu",{method:"PUT",headers:{...who,Origin:requestOrigin,"Content-Type":"application/json"},body:JSON.stringify(data)});
}

test("El panel y el archivo del editor requieren la identidad del restaurante",async()=>{
  const env=environment();
  assert.match(await (await call(env,"/admin")).text(),/Entrar con ChatGPT/);
  assert.equal((await call(env,"/admin/editor.js")).status,403);
  const guest={...identity,"oai-authenticated-user-email":"guest@example.test"};
  assert.equal((await call(env,"/admin",{headers:guest})).status,403);
  assert.match(await (await call(env,"/admin",{headers:identity})).text(),/Publicar cambios/);
  assert.equal((await call(env,"/admin/editor.js",{headers:identity})).status,200);
});

test("Un segundo cliente ve la publicación; se rechazan cambios anónimos, cruzados y obsoletos", async()=>{
  const env=environment();
  const before=await (await call(env,"/api/menu")).json();
  assert.deepEqual(before.menu.sopas,["Sopa de alubias","Crema de apio"]);
  assert.equal(before.menu.precio,95); assert.equal(before.original,true);
  const update = {...before,menu:{...before.menu,precio:105,fuertes:["Pollo al horno"]}};
  assert.equal((await publish(env,update,{})).status,403);
  assert.equal((await publish(env,update,{...identity,"oai-authenticated-user-email":"guest@example.test"})).status,403);
  assert.equal((await publish(env,update,identity,"https://otro.invalid")).status,403);
  assert.equal((await publish(env,{...update,menu:{...update.menu,fecha:"2026-02-31"}})).status,400);
  const saved=await publish(env,update);
  assert.equal(saved.status,200);
  const latest=await saved.json(), clientRead=await call(env,"/api/menu");
  assert.equal(clientRead.headers.get("Access-Control-Allow-Origin"),"*");
  assert.deepEqual(await clientRead.json(),latest);
  assert.equal(latest.menu.precio,105); assert.equal(latest.original,false);
  assert.equal((await publish(env,update)).status,409);
  assert.equal((await publish(env,{...before,version:latest.version},{...identity,"oai-authenticated-user-id":"different-subject"})).status,403);
  const restored=await publish(env,{...before,version:latest.version});
  assert.equal(restored.status,200); assert.equal((await restored.json()).original,true);
});

test("Se sirve el cartel del restaurante y la página pública carece de formulario",async()=>{
  const env=environment();
  const publicHtml=await (await call(env,"/")).text();
  assert.doesNotMatch(publicHtml,/<form|Editar menú/);
  const img=await call(env,"/assets/cartel-restaurante.webp");assert.equal(img.status,200);
  assert.equal(img.headers.get("Content-Type"),"image/webp");
  assert.ok((await img.arrayBuffer()).byteLength>100000);
});
