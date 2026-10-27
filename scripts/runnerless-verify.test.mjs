import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {workflowEvents,auditManualWorkflows} from "./runnerless-verify.mjs";

test("manual-only push-free workflow events are parsed",()=>{
  assert.deepEqual(workflowEvents("name: Demo\non:\n  workflow_dispatch:\npermissions:\n  contents: read\n"),["workflow_dispatch"]);
  assert.deepEqual(workflowEvents("on: [workflow_dispatch]"),["workflow_dispatch"]);
  assert.deepEqual(workflowEvents("on: workflow_dispatch"),["workflow_dispatch"]);
});

test("automatic and mixed triggers are detected",()=>{
  assert.deepEqual(workflowEvents("on:\n  push:\n    branches: [main]\n  workflow_dispatch:\njobs:\n"),["push","workflow_dispatch"]);
  assert.deepEqual(workflowEvents("on: [workflow_dispatch, pull_request]"),["workflow_dispatch","pull_request"]);
  assert.throws(()=>workflowEvents("name: no trigger\njobs:\n"),/on: trigger/);
  assert.throws(()=>workflowEvents("on:\njobs:\n"),/Cannot determine/);
});

test("workflow audit refuses any silent automatic runs",()=>{
  const d=mkdtempSync(join(tmpdir(),"aqua-ci-audit-"));
  try{
    const wd=join(d,".github","workflows");
    mkdirSync(wd,{recursive:true});
    writeFileSync(join(wd,"manual.yml"),"on:\n  workflow_dispatch:\njobs:\n");
    assert.equal(auditManualWorkflows(d).length,1);
    writeFileSync(join(wd,"automatic.yml"),"on:\n  push:\n    branches: [main]\njobs:\n");
    assert.throws(()=>auditManualWorkflows(d),/Automatic GitHub runner triggers remain/);
  }finally{rmSync(d,{recursive:true,force:true})}
});
