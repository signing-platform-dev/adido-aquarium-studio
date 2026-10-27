/**
 * Non-deploying Stage 37 review command. Optional local JSON must contain
 * a list of references personally verified with the original evidence;
 * the command never turns any Cloudflare or commerce flag on.
 *
 * Usage: node scripts/assess-launch-stage37.mjs visual [local-evidence.json]
 *        node scripts/assess-launch-stage37.mjs commercial [local-evidence.json]
 */
import {readFileSync,statSync} from "node:fs";
import {assessReleaseReadiness} from "../server/launch-gate-stage37.mjs";

export function readEvidenceDocument(file){
  if(!file)return [];
  const size=statSync(file).size;
  if(size>64_000)throw Error("Release evidence file too large");
  const payload=JSON.parse(readFileSync(file,"utf8"));
  if(!payload||!Array.isArray(payload.evidence))throw Error("Expected an evidence array");
  return payload.evidence;
}
if(process.argv[1]?.endsWith("assess-launch-stage37.mjs")){
  try{
    const [scope,documentPath]=process.argv.slice(2);
    if(!["visual","commercial"].includes(scope))throw Error("Usage: visual|commercial [evidence.json]");
    const result=assessReleaseReadiness({scope,evidence:readEvidenceDocument(documentPath)});
    console.log(JSON.stringify(result,null,2));
    // Document readiness is NOT production approval even when all references
    // have been collected. Never invoke deployment from this command.
    if(result.decision!=="READY_FOR_OWNER_REVIEW")process.exitCode=2;
  }catch(error){
    console.error("RELEASE REVIEW FAILED:",String(error?.message||error));
    process.exitCode=1;
  }
}
