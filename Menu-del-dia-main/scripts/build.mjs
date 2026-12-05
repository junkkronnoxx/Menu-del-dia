import {readFile, readdir, mkdir, writeFile, copyFile} from "node:fs/promises";
import {join, relative, extname} from "node:path";
const base = new URL("../", import.meta.url).pathname;
const publicDir = join(base,"docs"), workerDir = join(base,"worker");
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp"};
const staticAssets={};
async function collect(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    if (entry.name.startsWith(".") || entry.name === "admin") continue;
    const file=join(dir,entry.name);
    if(entry.isDirectory()) {await collect(file);continue;}
    staticAssets["/"+relative(publicDir,file)]={type:types[extname(file)], body:(await readFile(file)).toString("base64")};
  }
}
await collect(publicDir);
let bundle="";
for (const [name,file] of [["initialMenu","menu-inicial.json"],["adminHtml","admin.html"],["adminScript","admin.js"]]) {
  const source=await readFile(join(workerDir,file),"utf8");
  bundle+="const "+name+" = "+(file.endsWith(".json")?JSON.stringify(JSON.parse(source)):JSON.stringify(source))+";\n";
}
bundle+="const staticAssets = "+JSON.stringify(staticAssets)+";\n"+await readFile(join(workerDir,"server.mjs"),"utf8");
const out=join(base,"dist");
await mkdir(join(out,"server"),{recursive:true}); await mkdir(join(out,".openai"),{recursive:true});
await writeFile(join(out,"server","index.js"),bundle);
await copyFile(join(base,".openai/hosting.json"),join(out,".openai/hosting.json"));
