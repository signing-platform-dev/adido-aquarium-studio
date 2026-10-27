import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {gitBlobSha1,planVisualRelease} from "./prepare-direct-release.mjs";
const REV="a".repeat(40);
const withBuild=fn=>{
  const root=mkdtempSync(join(tmpdir(),"aqua-release-"));
  try{
    mkdirSync(join(root,"collection"),{recursive:true});
    mkdirSync(join(root,"privacy"),{recursive:true});
    mkdirSync(join(root,"assets"),{recursive:true});
    writeFileSync(join(root,"index.html"),'<script src="/assets/site-abcd.js"></script>');
    writeFileSync(join(root,"collection/index.html"),'<link href="/assets/site-efgh.css" rel="stylesheet">');
    writeFileSync(join(root,"privacy/index.html"),'<link href="/assets/site-efgh.css" rel="stylesheet">');
    writeFileSync(join(root,"assets/site-abcd.js"),'console.log("concept only");');
    writeFileSync(join(root,"assets/site-efgh.css"),"body{margin:0}");
    fn(root);
  }finally{rmSync(root,{recursive:true,force:true})}
};
test("prepares revision-pinned read-only KV upload plan without deploying",()=>{
  withBuild(root=>{
    const plan=planVisualRelease(root,REV,"v16");
    assert.equal(plan.mode,"visual-only");
    assert.equal(plan.manifestKey,"review/v16-active-manifest");
    assert.equal(plan.assets.length,5);
    assert.equal(plan.manifest.revision,REV);
    for(const a of plan.assets){
      assert.ok(a.kvKey.startsWith("review/"+REV+"/"));
      assert.match(a.sha256,/^[a-f0-9]{64}$/);
      assert.match(a.gitBlobSha1,/^[a-f0-9]{40}$/);
    }
  });
});
test("rejects wrong provenance, broken links and non-UTF8 assets",()=>{
  withBuild(root=>{
    assert.throws(()=>planVisualRelease(root,"not-a-sha","v16"),/revision/);
    assert.throws(()=>planVisualRelease(root,REV,"../old"),/Release label/);
    writeFileSync(join(root,"index.html"),'<script src="/assets/missing.js"></script>');
    assert.throws(()=>planVisualRelease(root,REV,"v16"),/Missing referenced/);
    writeFileSync(join(root,"index.html"),'<script src="/assets/site-abcd.js"></script>');
    writeFileSync(join(root,"assets/site-efgh.css"),Buffer.from([0xff,0xfe]));
    assert.throws(()=>planVisualRelease(root,REV,"v16"),/Non-UTF8/);
  });
});
test("rejects binary/private assets and Git blob hashing is content-sensitive",()=>{
  withBuild(root=>{
    assert.notEqual(gitBlobSha1(Buffer.from("a")),gitBlobSha1(Buffer.from("b")));
    writeFileSync(join(root,"assets/private.png"),Buffer.from([0x89,0x50]));
    assert.throws(()=>planVisualRelease(root,REV,"v16"),/Unsupported/);
  });
});

test("refuses arbitrary JSON folders even when UTF-8",()=>{
  withBuild(root=>{
    mkdirSync(join(root,"private"),{recursive:true});
    writeFileSync(join(root,"private/customer-records.json"),'{"email":"never-publish"}');
    assert.throws(()=>planVisualRelease(root,REV,"v16"),/Unsupported or hidden/);
  });
});

test("requires privacy route and verifies its imported assets",()=>{
 withBuild(root=>{
   rmSync(join(root,"privacy","index.html"));
   assert.throws(()=>planVisualRelease(root,REV,"v16"),/three AQUAFORM preview pages/);
   writeFileSync(join(root,"privacy/index.html"),'<script src="/assets/missing-private.js"></script>');
   assert.throws(()=>planVisualRelease(root,REV,"v16"),/Missing referenced Vite asset/);
 });
});
