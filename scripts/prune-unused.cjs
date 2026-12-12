// Deletes files under src/ that are not reachable from app routes / middleware. Usage: node scripts/prune-unused.cjs [--dry]
const fs=require("fs"),path=require("path");
const SRC=path.resolve("src");const dry=process.argv.includes("--dry");
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const all=walk(SRC).filter(f=>/\.(tsx?|css)$/.test(f));
const exts=["",".ts",".tsx",".d.ts","/index.ts","/index.tsx"];
const resolve=(from,spec)=>{let base=spec.startsWith("@/")?path.join(SRC,spec.slice(2)):spec.startsWith(".")?path.resolve(path.dirname(from),spec):null;if(!base)return null;for(const e of exts){const p=base+e;if(fs.existsSync(p)&&fs.statSync(p).isFile())return path.normalize(p)}return null};
const seen=new Set();const stack=all.filter(f=>/[\\/]app[\\/]/.test(f)||/middleware\.ts$/.test(f)||/\.d\.ts$/.test(f));
while(stack.length){const f=stack.pop();if(seen.has(f))continue;seen.add(f);const s=fs.readFileSync(f,"utf8");
 for(const m of s.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)){const r=resolve(f,m[1]);if(r&&!seen.has(r))stack.push(r)}}
const dead=all.filter(f=>!seen.has(f));
for(const f of dead){console.log((dry?"would delete ":"delete ")+path.relative(SRC,f));if(!dry)fs.rmSync(f)}
console.log(dead.length+" unused file(s)");
