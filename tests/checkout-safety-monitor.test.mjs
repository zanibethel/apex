import { test } from "node:test";
import assert from "node:assert/strict";
import { assess } from "../scripts/checkout-safety-monitor.mjs";
const now = new Date("2026-11-14T22:00:00Z");
const healthy = () => ({gate_rows:1,enabled_gates:0,overdue_holds:0,stale_envelopes:0,jobs:[
 {jobname:"apex-retail-unpaid-holds-expire-v1",schedule:"* * * * *",active:true,username:"postgres",last_success:"2026-11-14T21:59:00Z",recent_failures:0},
 {jobname:"apex-retail-delivery-purge-v1",schedule:"*/5 * * * *",active:true,username:"postgres",last_success:"2026-11-14T21:55:00Z",recent_failures:0}
]});
test("healthy checks are silent",()=>assert.deepEqual(assess(healthy(),now),[]));
test("gate, overdue and retention trigger incidents",()=>{const v=healthy();v.enabled_gates=1;v.overdue_holds=2;v.stale_envelopes=3;assert.equal(assess(v,now).length,3)});
test("missing purge is an incident",()=>{const v=healthy();v.jobs.pop();assert.ok(assess(v,now).some(alert=>alert.includes("delivery-purge")));});
test("wrong owner and schedule are incidents",()=>{const v=healthy();v.jobs[0].username="other";v.jobs[1].schedule="* * * * *";assert.equal(assess(v,now).length,2)});
test("stale successes and failures are incidents",()=>{const v=healthy();v.jobs[0].last_success="2026-11-14T21:45:00Z";v.jobs[1].recent_failures=1;assert.equal(assess(v,now).length,2)});

test("missing or malformed aggregate counts never report healthy",()=>{
 for(const pair of [["overdue_holds",undefined],["stale_envelopes",null],["gate_rows","1"],["enabled_gates",-1],["stale_envelopes",1.25]]){
   const v=healthy();v[pair[0]]=pair[1];assert.match(assess(v,now)[0],/invalid aggregate counts/);
 }
 assert.match(assess(null,now)[0],/invalid aggregate snapshot/);
});
test("malformed or duplicate job rows cannot mask job health",()=>{
 for(const change of [v=>v.jobs[0].active="false",v=>v.jobs[0].recent_failures=null,
   v=>v.jobs[1]=null,v=>v.jobs[1]=v.jobs[0],v=>v.jobs[1]={...v.jobs[1],jobname:"unexpected"}]){
   const v=healthy();change(v);assert.notEqual(assess(v,now).length,0);
 }
});
test("bogus and future timestamps fail while PostgreSQL microseconds work",()=>{
 const v=healthy();
 v.jobs[0].last_success="2026-11-14T21:59:00.020000+00:00";
 assert.deepEqual(assess(v,now),[]);
 v.jobs[0].last_success="not-a-timestamp";
 assert.match(assess(v,now)[0],/stale, invalid or absent/);
 v.jobs[0].last_success="2026-11-14T22:02:00Z";
 assert.match(assess(v,now)[0],/in the future/);
});
