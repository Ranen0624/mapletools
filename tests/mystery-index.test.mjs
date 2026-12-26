import {publicCharacter,publicCharacterId,isPublicCharacterId} from '../scripts/public-identity.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {queryAccumulator,publishIndex,discoveryMetadata} from '../scripts/publish-mystery-index.mjs';
import {filterRank,snapshotCSV,AMMUNITION_LIMITATION,ammunitionHoldNotice,AMMUNITION_POLICY,AMMUNITION_ASSUMPTION} from '../mystery-core.js';
import {loadRankingSource} from '../mystery-source.js';
const date='2026-10-19';
const rows=Array.from({length:640},(_,i)=>({name:'검증전용'+i,world:['루나','스카니아','에오스','핼리오스'][i%4],job:['아델','비숍','렌'][i%3],level:290+(i%11),combat:(i*7919)%997+1,image:'',observedAt:date,ocid:'validation'+i}));

test('v18 publication accepts API-only and mismatching calculated winners under one explicit policy',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-api-preset-max-'));
  try {
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:''}));
    const common={basis:'preset',version:'preset-api-v18',api_combat:100,baseline_combat:null,baseline_status:'unavailable',
      observed_at:'2026-10-24T00:00:00Z',selection_policy:'api-or-calculated-maximum-v1',
      equipment_policy:'exclude-training-presets-v1',active_equipment_preset:null,excluded_equipment_presets:[],
      configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',ammunition_policy:AMMUNITION_POLICY,
      review_reasons:['baseline_unavailable']};
    const data=[{...rows[0],combat:100,calculation:{...common,selected_source:'api',preset_combat:null,presets:null,combinations:0,search_complete:false}},
      {...rows[1],combat:150,calculation:{...common,selected_source:'preset',preset_combat:150,presets:{equipment:2,hyper:1,ability:1,union:1},combinations:1,search_complete:true}}];
    data[0].calculation.api_fallback={policy:'dated-partial-api-v1',failed_endpoint:'user/union-champion',error_code:'OPENAPI00004',equipment_verified:false};
    await writeFile(input,data.map(r=>JSON.stringify(r)).join('\n'));
    const p={data_date:date,candidates:2,counts:{verified:2},calculator_version:'preset-api-v18',basis:'preset',
      equipment_policy:common.equipment_policy,calculation_scope:common.configuration_scope,cash_effect_policy:common.cash_effect_policy,ammunition_policy:AMMUNITION_POLICY};
    await writeFile(audit,JSON.stringify(p));await assert.rejects(publishIndex({input,audit,root}),/선택 정책/);
    p.selection_policy=common.selection_policy;await writeFile(audit,JSON.stringify(p));await publishIndex({input,audit,root});
    const index=JSON.parse(await readFile(join(root,'data/mystery-index.json'),'utf8'));
    assert.equal(index.coverage.selection_policy,common.selection_policy);
    assert.deepEqual(index.collection.selected_sources,{api:1,preset:1});
    assert.equal(index.collection.api_only_from_partial,1);
    assert(index.coverage.limitations.some(v=>v.includes('장비·사냥 세팅과 코디 착용 목록은 미확인')));
    const acc=queryAccumulator(date);acc.add(data[0]);acc.add(data[0]);assert.equal(acc.apiFallbackCount,1);
    assert(index.coverage.limitations.some(v=>v.includes('프리셋 계산 불가 시 실제 API 착용값')));
  } finally {await rm(root,{recursive:true,force:true});}
});

test('maximum-projectile publication requires explicit policy and exposes assumption without a hold notice',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-max-ammunition-'));
  try {
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:''}));
    const calculation={basis:'preset',version:'preset-api-v17',api_combat:100,baseline_combat:100,observed_at:'2026-10-24T00:00:00Z',combinations:1,
      equipment_policy:'exclude-training-presets-v1',active_equipment_preset:1,excluded_equipment_presets:[],
      presets:{equipment:1,hyper:1,ability:1,union:1},configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',
      ammunition_policy:AMMUNITION_POLICY,ammunition:{name:'자이언트 불릿',attack:22,inventory_confirmed:false}};
    const progress={data_date:date,candidates:1,counts:{verified:1},calculator_version:'preset-api-v17',basis:'preset',
      equipment_policy:'exclude-training-presets-v1',
      calculation_scope:calculation.configuration_scope,cash_effect_policy:calculation.cash_effect_policy};
    await writeFile(input,JSON.stringify({...rows[0],job:'캡틴',combat:100,calculation}));await writeFile(audit,JSON.stringify(progress));
    await assert.rejects(publishIndex({input,audit,root}),/탄약/);
    progress.ammunition_policy=AMMUNITION_POLICY;await writeFile(audit,JSON.stringify(progress));
    await publishIndex({input,audit,root});
    const index=JSON.parse(await readFile(join(root,'data/mystery-index.json'),'utf8'));
    assert.equal(index.coverage.ammunition_policy,AMMUNITION_POLICY);
    assert(index.coverage.limitations.includes(AMMUNITION_ASSUMPTION));
    assert(!index.coverage.limitations.includes(AMMUNITION_LIMITATION));
    assert.equal(ammunitionHoldNotice(index.coverage,'캡틴'),'');
  } finally {await rm(root,{recursive:true,force:true});}
});

test('completed candidate attempts remain partial when API errors or calculation holds remain',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-attempted-'));
  try{
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:''}));
    await writeFile(input,JSON.stringify(rows[0]));
    await writeFile(audit,JSON.stringify({data_date:date,candidates:3,counts:{verified:1,error:1,unverified:1}}));
    const report=await publishIndex({input,audit,root,allowPartial:true});
    assert.equal(report.collection.state,'scanned');assert.equal(report.collection.pending,0);
    assert.equal(report.collection.failed,1);assert.equal(report.collection.unverified,1);
    const publication=JSON.parse(await readFile(join(root,'data/mystery-collection.json'),'utf8'));
    assert.equal(publication.publication_status,'interim');
    const index=JSON.parse(await readFile(join(root,'data/mystery-index.json'),'utf8'));
    assert.equal(index.coverage.status,'partial');
  }finally{assert(root.startsWith(join(tmpdir(),'mystery-attempted-')));await rm(root,{recursive:true,force:true});}
});

test('source-required publication rejects assumed ammo and preserves the hold notice for an empty job query',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-ammunition-'));
  try{
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:''}));
    const progress={data_date:date,candidates:1,counts:{verified:1},calculator_version:'preset-api-v11'};
    await writeFile(input,JSON.stringify({...rows[0],job:'캡틴'}));await writeFile(audit,JSON.stringify(progress));
    await assert.rejects(publishIndex({input,audit,root}),/사용 탄약/);
    await writeFile(input,JSON.stringify(rows[0]));await publishIndex({input,audit,root});
    const fetcher=async url=>({ok:true,text:()=>readFile(join(root,new URL(url).pathname.slice(1)),'utf8')});
    const selected=await loadRankingSource({fetcher,base:new URL('https://ammo.test/'),options:{job:'캡틴'}});
    assert.equal(selected.characters.length,0);assert(selected.coverage.limitations.includes(AMMUNITION_LIMITATION));
    assert.equal(ammunitionHoldNotice(selected.coverage,'캡틴'),'');
    assert.match(ammunitionHoldNotice({...selected.coverage,combat_basis:'preset'},'캡틴'),/검증을 보류/);
  }finally{assert(root.startsWith(join(tmpdir(),'mystery-ammunition-')));await rm(root,{recursive:true,force:true});}
});

test('TOP 10 per single level exactly preserves arbitrary interval TOP 10 and full population counts',()=>{
  const acc=queryAccumulator(date); rows.forEach(acc.add);
  assert.equal(acc.total,rows.length);
  const intervals=[...Array.from({length:11},(_,i)=>[290+i,290+i]),[290,300],[290,299],[291,299],[292,296],[294,300]];
  for(const q of acc.queries.values()) for(const [min,max] of intervals) {
    const options={min,max,group:q.group,world:q.world,job:q.job};
    const full=filterRank(rows,options),small=filterRank([...q.levels.values()].flat(),options);
    assert.deepEqual(small.slice(0,10),full.slice(0,10));
    assert.equal([...q.counts].filter(([lv])=>lv>=min&&lv<=max).reduce((s,[,n])=>s+n,0),full.length);
  }
});

test('streamed publication rejects unfinished scans, serves exact selected scope, and rejects corrupt counts',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-index-'));
  try {
    const input=join(root,'api-only.jsonl'),audit=join(root,'audit.json');
    await writeFile(input,rows.map(r=>JSON.stringify(r)).join('\n'));
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:''}));
    await writeFile(audit,JSON.stringify({data_date:date,candidates:rows.length+1,counts:{verified:rows.length,pending:1}}));
    await assert.rejects(publishIndex({input,audit,root}),/전체 후보/);
    const partial=await publishIndex({input,audit,root,allowPartial:true});
    assert.equal(partial.collection.state,'collecting'); assert.equal(partial.collection.pending,1);
    const partialIndex=JSON.parse(await readFile(join(root,'data/mystery-index.json'),'utf8'));
    assert.match(partialIndex.coverage.description,/중간 공개본/);
    assert.match(partialIndex.coverage.limitations[0],/조회하지 않은 후보 1명/);
    await writeFile(audit,JSON.stringify({data_date:date,candidates:rows.length,counts:{verified:rows.length}}));
    const result=await publishIndex({input,audit,root}); assert.equal(result.verified,rows.length);
    const fetcher=async url=>({ok:true,text:()=>readFile(join(root,new URL(url).pathname.slice(1)),'utf8')});
    const options={min:292,max:299,group:'eos-helios',world:'에오스',job:'렌'};
    const selected=await loadRankingSource({fetcher,base:new URL('https://example.test/'),options});
    assert.deepEqual(filterRank(selected.characters,options).slice(0,10),filterRank(rows.map(publicCharacter),options).slice(0,10));
    assert.equal(await readFile(join(root,new URL(selected.downloadCSV).pathname.slice(1)),'utf8'),snapshotCSV(selected));
    const absent=await loadRankingSource({fetcher,base:new URL('https://example.test/'),options:{...options,job:'미수집 직업'}});
    assert.equal(absent.characters.length,0); assert.equal(absent.coverage.status,'uncollected');
    const path=join(root,'data/mystery-index.json'),index=JSON.parse(await readFile(path,'utf8'));
    const q=index.queries.find(q=>q.group===options.group&&q.world===options.world&&q.job===options.job);
    q.counts[0][1]=999; await writeFile(path,JSON.stringify(index));
    await assert.rejects(loadRankingSource({fetcher,base:new URL('https://example.test/'),options}),/집계 수/);
    q.file='https://example.invalid/private'; await writeFile(path,JSON.stringify(index));
    await assert.rejects(loadRankingSource({fetcher,base:new URL('https://example.test/'),options}),/파일 정보/);
  } finally { assert.ok(root.startsWith(join(tmpdir(),'mystery-index-'))); await rm(root,{recursive:true,force:true}); }
});

test('independent same-name rows require reconfirmed keys, distinct jobs and the same day',()=>{
  const a={...rows[0],ocid:'mt_'+'a'.repeat(64)};
  const b={...a,job:'비숍',ocid:'mt_'+'b'.repeat(64)};
  const proof={data_date:date,policy:'dated-basic-stat-recheck-v1',pairs:[[a.ocid,b.ocid]]};
  assert.throws(()=>queryAccumulator('2026-10-20',proof),/재확인/);
  const strict=queryAccumulator(date);
  strict.add(a);assert.throws(()=>strict.add(b),/충돌/);
  for(const pair of [[a,b],[b,a]]) {
    const acc=queryAccumulator(date,proof);
    pair.forEach(acc.add);
    assert.equal(acc.total,2);assert.equal(acc.confirmedPairs,1);
    assert.equal(filterRank(pair).length,2);
    assert.throws(()=>acc.add({...a,combat:123456}),/충돌/);
    assert.throws(()=>acc.add({...b,job:'렌',ocid:'mt_'+'c'.repeat(64)}),/충돌/);
    assert.throws(()=>filterRank([a,b,{...b,ocid:a.ocid}]),/충돌/);
  }
  const mismatch=queryAccumulator(date,proof);
  mismatch.add(a);
  assert.throws(()=>mismatch.add({...b,job:a.job}),/충돌/);
  assert.throws(()=>mismatch.add({...b,ocid:'mt_'+'c'.repeat(64)}),/충돌/);
});

test('mixed dates and conflicting OCID records are rejected before publishing',()=>{
  const acc=queryAccumulator(date); acc.add(rows[0]); acc.add(rows[0]); assert.equal(acc.total,1);
  assert.throws(()=>acc.add({...rows[0],combat:999999}),/충돌/);
  assert.throws(()=>acc.add({...rows[0],ocid:'different-ocid'}),/충돌/);
  assert.throws(()=>acc.add({...rows[1],observedAt:'2026-10-18'}),/같은 기준일/);
});

test('excluded jobs are removed before top-ten truncation and full population counting',()=>{
  const acc=queryAccumulator(date),valid=Array.from({length:11},(_,n)=>({...rows[0],name:'포함검증'+n,ocid:'included'+n,combat:100+n}));
  for(let n=0;n<20;n++) acc.add({...rows[0],name:'제외검증'+n,ocid:'excluded'+n,job:n%2?'제논':'데몬어벤져',combat:999999});
  for(const row of valid) acc.add(row);
  const q=acc.queries.get(JSON.stringify(['regular','','']));
  assert.equal(acc.scopeExcluded,20);assert.equal(acc.total,valid.length);
  assert.equal(q.counts.get(290),valid.length);assert.equal(q.levels.get(290).length,Math.min(10,valid.length));
  assert.equal(acc.jobs.has('제논'),false);assert.equal(acc.jobs.has('데몬어벤져'),false);
});

test('extracted sources awaiting calculation stay outside public rows and prevent a complete claim',async()=>{
  const evidence=fileURLToPath(new URL('./evidence/',import.meta.url));await mkdir(evidence,{recursive:true});
  const root=await mkdtemp(join(evidence,'mystery-stages-'));
  try {
    await writeFile(join(root,'mystery-config.json'),'{"apiBase":""}');
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(input,JSON.stringify(rows[0])+'\n');
    await writeFile(audit,JSON.stringify({data_date:date,candidates:3,counts:{verified:1,collected:1,unverified:1}}));
    await assert.rejects(publishIndex({input,audit,root}),/중간 공개/);
    const r=await publishIndex({input,audit,root,allowPartial:true});
    assert.equal(r.verified,1);assert.equal(r.collection.calculating,1);assert.equal(r.collection.unverified,1);assert.equal(r.collection.state,'collecting');
  } finally {assert.ok(root.startsWith(join(evidence,'mystery-stages-')));await rm(root,{recursive:true,force:true});}
});

test('daily archives retain earlier dates, default to latest, and never replace missing dates with another day',async()=>{
  const evidence=fileURLToPath(new URL('./evidence/',import.meta.url));await mkdir(evidence,{recursive:true});
  const root=await mkdtemp(join(evidence,'mystery-history-'));
  try {
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),'{"apiBase":""}');
    const publish=async(day,increment=0)=>{
      await writeFile(input,rows.map(r=>JSON.stringify({...r,observedAt:day,combat:r.combat+increment})).join('\n'));
      await writeFile(audit,JSON.stringify({data_date:day,candidates:rows.length,counts:{verified:rows.length}}));
      await publishIndex({input,audit,root,archive:true});
    };
    await publish(date);
    const original=JSON.parse(await readFile(join(root,'data/mystery-dates.json'),'utf8')).dates[0].index;
    const originalBytes=await readFile(join(root,original),'utf8');
    await publish('2026-10-20',10000);
    const catalog=JSON.parse(await readFile(join(root,'data/mystery-dates.json'),'utf8'));
    assert.deepEqual(catalog.dates.map(d=>d.date),['2026-10-20',date]);
    assert.equal(await readFile(join(root,original),'utf8'),originalBytes);
    const fetcher=async url=>({ok:true,text:()=>readFile(join(root,new URL(url).pathname.slice(1)),'utf8')});
    const load=options=>loadRankingSource({fetcher,base:new URL('https://archive.test/'),options});
    const latest=await load({}),old=await load({date});
    assert.equal(latest.coverage.data_date,'2026-10-20');assert.equal(old.coverage.data_date,date);
    assert.deepEqual(filterRank(old.characters).slice(0,10),filterRank(rows.map(publicCharacter)).slice(0,10));
    assert.equal(filterRank(latest.characters)[0].combat,filterRank(old.characters)[0].combat+10000);
    const missing=await load({date:'2026-10-18'});
    assert.equal(missing.characters.length,0);assert.equal(missing.uncollectedDate,true);assert.equal(missing.coverage.data_date,'2026-10-18');
    // Backfilling an earlier day cannot roll back the current snapshot.
    await publish('2026-10-18');
    assert.equal(JSON.parse(await readFile(join(root,'data/mystery-index.json'),'utf8')).data_date,'2026-10-20');
    const current=JSON.parse(await readFile(join(root,catalog.dates[0].index),'utf8'));
    current.queries[0].refs[0]=999999;
    await writeFile(join(root,catalog.dates[0].index),JSON.stringify(current));
    await assert.rejects(load({...current.queries[0]}),/참조/);
  } finally { assert.ok(root.startsWith(join(evidence,'mystery-history-'))); await rm(root,{recursive:true,force:true}); }
});


test('daily discovery uses its own candidate groups and never carries another date or population',()=>{
  const previous={data_date:'2026-10-19',candidates:640,candidate_groups:{regular:320,'eos-helios':320},discovery_coverage:[{world_type:0,last_page:4,limited:false}]};
  assert.deepEqual(discoveryMetadata({data_date:'2026-10-20',candidates:640},previous),{candidate_groups:{},discovery_coverage:[]});
  assert.deepEqual(discoveryMetadata({data_date:previous.data_date,candidates:641},previous),{candidate_groups:{},discovery_coverage:[]});
  assert.deepEqual(discoveryMetadata({data_date:previous.data_date,candidates:640},previous),{candidate_groups:previous.candidate_groups,discovery_coverage:previous.discovery_coverage});
  const fresh={data_date:'2026-10-20',candidates:700,candidate_groups:{regular:600,'eos-helios':100},discovery_coverage:[{world_type:0,last_page:7,limited:false}]};
  assert.deepEqual(discoveryMetadata(fresh,previous),{candidate_groups:fresh.candidate_groups,discovery_coverage:fresh.discovery_coverage});
  assert.throws(()=>discoveryMetadata({...fresh,candidate_groups:{regular:700,'eos-helios':100}},previous),/후보/);
  assert.deepEqual(discoveryMetadata({data_date:previous.data_date,candidates:640},{...previous,candidate_groups:{regular:1}}),{candidate_groups:{},discovery_coverage:[]});
});

test('dated defaults stay separate from newer live records and preserve the replaced revision',async()=>{
  const evidence=fileURLToPath(new URL('./evidence/',import.meta.url));await mkdir(evidence,{recursive:true});
  const root=await mkdtemp(join(evidence,'mystery-dated-'));
  try{
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:'',historyRetentionDays:7}));
    const publish=async(day,mode)=>{
      await writeFile(input,rows.slice(0,4).map(r=>JSON.stringify({...r,observedAt:day})).join('\n'));
      await writeFile(audit,JSON.stringify({data_date:day,api_mode:mode,candidates:4,counts:{verified:4}}));
      await publishIndex({input,audit,root,archive:true});
    };
    await publish(date,'live');
    const previous=JSON.parse(await readFile(join(root,'data/mystery-dates.json'),'utf8')).dates[0].index;
    const original=await readFile(join(root,previous),'utf8');
    await publish('2026-10-20','live');
    await writeFile(join(root,'mystery-config.json'),JSON.stringify({apiBase:'',staticIndex:'data/mystery-index.json',staticCatalog:'data/mystery-dates.json',preferredApiMode:'dated'}));
    await publish(date,'dated');
    const catalog=JSON.parse(await readFile(join(root,'data/mystery-dates.json'),'utf8'));
    assert.equal(catalog.latest,'2026-10-20');assert.equal(catalog.latest_dated,date);
    const collection=JSON.parse(await readFile(join(root,'data/mystery-collection.json'),'utf8'));
    assert.equal(collection.data_date,date);assert.equal(collection.api_mode,'dated');assert.equal(collection.published_characters,4);
    assert.equal(await readFile(join(root,previous),'utf8'),original);
    assert.equal(JSON.parse(await readFile(join(root,'data/mystery-index.json'),'utf8')).data_date,date);
    const fetcher=async url=>({ok:true,text:()=>readFile(join(root,new URL(url).pathname.slice(1)),'utf8')});
    const load=options=>loadRankingSource({fetcher,base:new URL('https://dated.test/'),options});
    const preferred=await load({}),legacy=await load({date:'2026-10-20'});
    assert.equal(preferred.coverage.data_date,date);assert.equal(preferred.coverage.api_mode,'dated');
    assert.equal(legacy.coverage.api_mode,'live');assert(preferred.characters.every(r=>r.observedAt===date));
    catalog.latest_dated='2026-10-20';await writeFile(join(root,'data/mystery-dates.json'),JSON.stringify(catalog));
    await assert.rejects(load({}),/일일 기록/);
  }finally{assert(root.startsWith(join(evidence,'mystery-dated-')));await rm(root,{recursive:true,force:true});}
});

test('a missing dated collection cannot silently fall back to the old live source',async()=>{
  const evidence=fileURLToPath(new URL('./evidence/',import.meta.url));await mkdir(evidence,{recursive:true});
  const root=await mkdtemp(join(evidence,'mystery-no-dated-'));
  try{
    await mkdir(join(root,'data'));await writeFile(join(root,'mystery-config.json'),JSON.stringify({staticIndex:'data/mystery-index.json',staticCatalog:'data/mystery-dates.json',preferredApiMode:'dated'}));
    await writeFile(join(root,'data/mystery-dates.json'),JSON.stringify({schema_version:1,latest:date,dates:[{date,index:`data/mystery-history/${date}/${'a'.repeat(64)}.json`}]}));
    const fetcher=async url=>({ok:true,text:()=>readFile(join(root,new URL(url).pathname.slice(1)),'utf8')});
    const result=await loadRankingSource({fetcher,base:new URL('https://missing.test/')});
    assert.equal(result.characters.length,0);assert.equal(result.uncollectedDate,true);assert.equal(result.preferredApiMode,'dated');
  }finally{assert(root.startsWith(join(evidence,'mystery-no-dated-')));await rm(root,{recursive:true,force:true});}
});

test('public identifiers are opaque, stable, idempotent and exclude raw account fragments',()=>{
 const original={ocid:'a'.repeat(32)+'b'.repeat(32),name:'검증',combat:123};
 const row=publicCharacter(original);
 assert(isPublicCharacterId(row.ocid));assert(!row.ocid.includes('b'.repeat(32)));
 assert.equal(publicCharacterId(row.ocid),row.ocid);
 assert.notEqual(publicCharacterId('different'),row.ocid);
 assert.deepEqual({...row,ocid:original.ocid},original);
 assert.throws(()=>publicCharacterId({}),/형식/);
});

test('daily pools and per-job counts separate Challengers 1–3 from 4',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-challengers-'));
  try {
    const input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    await writeFile(join(root,'mystery-config.json'),'{"apiBase":""}');
    const data=['챌린저스','챌린저스2','챌린저스3','챌린저스4','루나','에오스'].map((world,i)=>
      ({...rows[i],world,level:i<4?280:290,job:'아델',combat:100+i}));
    await writeFile(input,data.map(r=>JSON.stringify(r)).join('\n'));
    await writeFile(audit,JSON.stringify({data_date:date,candidates:6,counts:{verified:6},
      candidate_groups:{regular:1,'eos-helios':1,'challengers-1-3':3,'challengers-4':1}}));
    await publishIndex({input,audit,root,archive:true});
    const fetcher=async url=>({ok:true,text:()=>readFile(join(root,new URL(url).pathname.slice(1)),'utf8')});
    for(const [group,world,expected] of [['challengers-1-3','',[102,101,100]],['challengers-4','',[103]],['challengers-1-3','챌린저스2',[101]],['regular','',[104]],['eos-helios','',[105]]]){
      const options={date,group,world,job:'아델'};
      const s=await loadRankingSource({fetcher,base:new URL('https://archive.test/'),options});
      assert.equal(s.selectionCounts[group.startsWith('challengers')?280:290],expected.length);
      assert.equal(Object.keys(s.selectionCounts).length,group.startsWith('challengers')?21:11);
      assert.deepEqual(filterRank(s.characters,options).map(r=>r.combat),expected);
    }
  } finally {await rm(root,{recursive:true,force:true});}
});
test('new level ranges preserve dated group boundaries and reject incomplete counts',async()=>{
  const root=await mkdtemp(join(tmpdir(),'mystery-350-'));
  try {
    const day='2026-12-23',input=join(root,'input.jsonl'),audit=join(root,'audit.json');
    const high=rows.slice(0,4).map((row,i)=>({...row,world:['루나','에오스','챌린저스','챌린저스4'][i],
      level:[301,350,350,301][i],observedAt:day}));
    assert.throws(()=>queryAccumulator(day).add({...high[0],level:351}));
    assert.throws(()=>queryAccumulator('2026-12-16').add({...high[0],observedAt:'2026-12-16'}));
    await writeFile(join(root,'mystery-config.json'),'{"apiBase":""}');
    await writeFile(input,high.map(row=>JSON.stringify(row)).join('\n'));
    await writeFile(audit,JSON.stringify({data_date:day,candidates:4,counts:{verified:4}}));
    await publishIndex({input,audit,root,archive:true});
    let corrupt=false;
    const fetcher=async url=>({ok:true,text:async()=>{
      const raw=await readFile(join(root,new URL(url).pathname.slice(1)),'utf8');
      const body=JSON.parse(raw);
      if(corrupt&&body.queries)for(const q of body.queries)q.counts.pop();
      return JSON.stringify(body);
    }});
    const load=group=>loadRankingSource({fetcher,base:new URL('https://archive.test/'),options:{date:day,group}});
    for(const [i,group] of ['regular','eos-helios','challengers-1-3','challengers-4'].entries()){
      const s=await load(group);
      assert.equal(s.coverage.level_max,350);
      assert.equal(Object.keys(s.selectionCounts).length,i<2?61:71);
      assert.equal(s.selectionCounts[high[i].level],1);
      assert.equal(filterRank(s.characters,{min:301,max:350,group})[0].level,high[i].level);
    }
    corrupt=true;
    await assert.rejects(load('regular'),/공개 집계 수/);
  } finally {await rm(root,{recursive:true,force:true});}
});

test('same-job name transfers require dated evidence for both IDs and distinct matching levels',()=>{
  const ids=['a','b'].map(k=>'mt_'+k.repeat(64));
  const a={...rows[0],ocid:ids[0]}, b={...a,ocid:ids[1],level:a.level+1};
  const proof={data_date:date,policy:'dated-basic-stat-recheck-v1',pairs:[ids]};
  const item={ids,levels:[a.level,b.level],policy:'distinct-names-previous-day-v1',previous:'2026-10-18'};
  for(const order of [[a,b],[b,a]]){
    const acc=queryAccumulator(date,{...proof,same_job:[item]});
    order.forEach(acc.add);
    assert.equal(acc.confirmedPairs,1);assert.equal(acc.total,2);
  }
  for(const same_job of [[],[{...item,levels:[a.level,a.level+2]}]]){
    const acc=queryAccumulator(date,{...proof,same_job});
    acc.add(a);assert.throws(()=>acc.add(b),/충돌/);
  }
  for(const bad of [{previous:date},{levels:[b.level,b.level]},{ids:[ids[0],ids[0]]},{policy:''}]){
    assert.throws(()=>queryAccumulator(date,{...proof,same_job:[{...item,...bad}]}),/검증/);
  }
});
