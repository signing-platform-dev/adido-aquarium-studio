/**
 * AQUAFORM runnerless release preflight.
 * No GitHub Actions, GitHub tokens or paid CI services are invoked.
 * Node 22+; from a checked-out full source tree with dependencies installed.
 */
import {readFileSync, readdirSync} from "node:fs";
import {resolve, dirname, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {smokeV15} from "../deploy/cloudflare/visual-v15-smoke.mjs";

export const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");

/** Only workflow_dispatch is allowed during the owner's exhausted minute budget. */
export function workflowEvents(source){
  if(typeof source!=="string")throw Error("Invalid workflow source");
  const lines=source.replace(/\r\n/g,"\n").split("\n");
  const i=lines.findIndex(line=>/^on:\s*(?:#.*)?$/.test(line)||/^on:\s*\S/.test(line));
  if(i<0)throw Error("Missing explicit on: trigger");
  const initial=lines[i].replace(/^on:\s*/,"").replace(/#.*$/,"").trim();
  if(initial){
    const value=initial.replace(/[\[\]"']/g,"");
    const events=value.split(",").map(x=>x.trim()).filter(Boolean);
    if(!events.length)throw Error("Empty inline events");
    return events;
  }
  const events=[];
  for(let n=i+1;n<lines.length;n++){
    const line=lines[n];
    if(!line.trim()||/^\s*#/.test(line))continue;
    if(!/^\s/.test(line))break;
    const m=/^ {2}([A-Za-z_][A-Za-z_0-9-]*):(?:\s|$)/.exec(line);
    if(m)events.push(m[1]);
  }
  if(!events.length)throw Error("Cannot determine workflow triggers");
  return events;
}

export function auditManualWorkflows(root=ROOT){
  const workflowDir=resolve(root,".github/workflows");
  const files=readdirSync(workflowDir).filter(n=>[".yml",".yaml"].includes(extname(n)));
  if(!files.length)throw Error("No workflows found; cannot certify runner quota protection");
  const details=files.map(file=>{
    const events=workflowEvents(readFileSync(resolve(workflowDir,file),"utf8"));
    return {file,events,manualOnly:events.length===1&&events[0]==="workflow_dispatch"};
  });
  const automatic=details.filter(row=>!row.manualOnly);
  if(automatic.length)throw Error("Automatic GitHub runner triggers remain: "+JSON.stringify(automatic));
  return details;
}

export function runSourceVerification(root=ROOT){
  const commands=[["npm",["run","check"]],["npm",["test"]],["npm",["run","build"]]];
  for(const [bin,args] of commands){
    const executable=process.platform==="win32"?bin+".cmd":bin;
    console.log("Running locally:",[bin,...args].join(" "));
    const result=spawnSync(executable,args,{cwd:root,stdio:"inherit",env:process.env});
    if(result.error)throw result.error;
    if(result.status!==0)throw Error([bin,...args].join(" ")+" failed ("+result.status+")");
  }
  return true;
}

export async function main(argv=process.argv.slice(2)){
  const valid=new Set(["--preflight","--build","--live"]);
  if(argv.some(x=>!valid.has(x)))throw Error("Use --preflight, --build and/or --live");
  const details=auditManualWorkflows();
  console.log("AQUAFORM: "+details.length+" workflows verified manual-only (zero automatic triggers).");
  if(argv.includes("--build"))runSourceVerification();
  if(argv.includes("--live")){
    // Existing immutable V15 only: GET/HEAD. Never POST to commerce or private staging.
    const result=await smokeV15();
    console.log("Read-only public preview safety:",JSON.stringify(result));
  }
  if(!argv.includes("--build"))
    console.log("Full TypeScript/test/Vite build NOT run. To verify, install dependencies in a complete checkout and use --build.");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().catch(err=>{console.error("RUNNERLESS PREFLIGHT FAILED:",String(err?.message||err));process.exitCode=1});
}
