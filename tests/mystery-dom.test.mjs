import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {JOBS,GROUPS} from '../jobs.js';
import * as core from '../mystery-core.js';
const html=await readFile(new URL('../mystery.html',import.meta.url),'utf8');
const code=(await readFile(new URL('../mystery.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
const flush=()=>new Promise(r=>setTimeout(r,0));
const row=(n=0,extra={})=>({name:'검증전용'+n,world:'루나',job:'아델',level:290+Math.min(n,10),combat:100+n,observedAt:'2026-10-19',...extra});
async function setup(source=core.emptySnapshot(),url='https://example.test/mystery.html',detail=async()=>null) {
  const dom=new JSDOM(html,{url,runScripts:'outside-only'}),w=dom.window;
  Object.assign(w,core,{JOBS,TextDecoder,loadCharacterDetail:detail,loadRankingSource:async options=>{if(source instanceof Error) throw source;return typeof source==='function'?source(options):source;}});
  const dialog=w.document.getElementById('outfit-dialog');dialog.showModal=()=>dialog.open=true;dialog.close=()=>{dialog.open=false;dialog.dispatchEvent(new w.Event('close'));};
  w.eval(code); await flush(); return dom;
}
test('public empty page shows three uncollected places and no images or values',async()=>{
  const dom=await setup(),d=dom.window.document;
  assert.equal(d.querySelectorAll('.uncollected').length,3); assert.equal(d.querySelectorAll('.portrait img').length,0);
  assert.match(d.getElementById('snapshot-date').textContent,/미수집/); assert.match(d.getElementById('data-status').textContent,/미수집/); dom.window.close();
});

test('v18 API fallback and assumed preset winners show their distinct source and comparison values',async()=>{
  for(const candidate of [null,80,120]) {
    const calculation={basis:'preset',version:'preset-api-v18',api_combat:100,baseline_combat:90,baseline_status:'mismatch',
      observed_at:'2026-10-24T00:00:00Z',selection_policy:core.SELECTION_POLICY,selected_source:candidate>100?'preset':'api',
      preset_combat:candidate,presets:candidate===null?null:{equipment:2,hyper:1,ability:1,union:1},combinations:candidate===null?0:1,search_complete:false,
      review_reasons:['baseline_mismatch'],equipment_policy:'exclude-training-presets-v1',active_equipment_preset:null,excluded_equipment_presets:[],
      configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',ammunition_policy:core.AMMUNITION_POLICY};
    const dom=await setup(core.prepareSnapshot([row(0,{combat:Math.max(100,candidate??0),calculation})])),d=dom.window.document;
    assert.match(d.getElementById('snapshot-basis').textContent,/API 착용 전투력과 계산 가능한 프리셋/);
    d.querySelector('#podium-1 .name-button').click();await flush();
    assert.match(d.getElementById('profile-facts').textContent,/API 착용 전투력100/);
    assert.match(d.getElementById('profile-facts').textContent,candidate===null?/계산 가능한 조합 없음/:new RegExp('프리셋 계산값'+candidate));
    assert.match(d.getElementById('profile-power-label').textContent,candidate>100?/가정 프리셋/:/API 착용/);dom.window.close();
  }
});

test('training-only characters show real API power without a fabricated preset calculation',async()=>{
  const calculation={basis:'preset',version:'preset-api-v18',api_combat:100,baseline_combat:null,baseline_status:'unavailable',
    observed_at:'2026-10-25T00:00:00Z',selection_policy:core.SELECTION_POLICY,selected_source:'api',preset_combat:null,
    presets:null,combinations:0,search_complete:false,review_reasons:['baseline_unavailable','preset_unavailable','training_presets_only'],
    equipment_policy:'exclude-training-presets-v1',active_equipment_preset:1,
    excluded_equipment_presets:[1,2,3].map(preset=>({preset,items:['정령의 펜던트']})),
    configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',ammunition_policy:core.AMMUNITION_POLICY};
  const dom=await setup(core.prepareSnapshot([row(0,{combat:100,calculation})])),d=dom.window.document;
  d.querySelector('#podium-1 .name-button').click();await flush();
  assert.match(d.getElementById('profile-facts').textContent,/사냥 프리셋은 계산 제외.*API 착용값만 반영/);
  assert.match(d.getElementById('profile-facts').textContent,/계산 가능한 조합 없음/);
  assert.match(d.getElementById('profile-presets').textContent,/사냥 프리셋 1, 2, 3 제외/);
  dom.window.close();
});

test('maximum projectile policy and unconfirmed inventory are visible in ranking and character details',async()=>{
  const calculation={basis:'preset',version:'preset-api-v17',api_combat:100,baseline_combat:100,observed_at:'2026-10-24T00:00:00Z',combinations:1,
    equipment_policy:'exclude-training-presets-v1',active_equipment_preset:1,excluded_equipment_presets:[],
    presets:{equipment:1,hyper:1,ability:1,union:1},configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',
    ammunition_policy:core.AMMUNITION_POLICY,ammunition:{name:'티타늄 화살',attack:9,inventory_confirmed:false}};
  const dom=await setup(core.prepareSnapshot([row(0,{job:'보우마스터',calculation})])),d=dom.window.document;
  assert.match(d.getElementById('snapshot-basis').textContent,/최고 공격력 탄약 보유를 가정/);
  assert.doesNotMatch(d.getElementById('data-status').textContent,/사용 탄약 정보 확인 불가/);
  d.querySelector('#podium-1 .name-button').click();await flush();
  assert.match(d.getElementById('profile-facts').textContent,/티타늄 화살.*공격력 \+9.*실제 보유 미확인/);dom.window.close();
});

test('cash combination details and dated lookup failures are visible without mixing appearance item stats',async()=>{
  const calculation={basis:'preset',version:'preset-api-v15',api_combat:100,baseline_combat:100,observed_at:'2026-10-24T00:00:00+09:00',combinations:4,
    presets:{equipment:1,hyper:1,ability:1,union:1},equipment_policy:'exclude-training-presets-v1',active_equipment_preset:1,excluded_equipment_presets:[],
    configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',cash_plus:{preset:2,count:5},cash_set_adjustments:[{set:'레헬른 세트',before:4,after:0}]};
  const s={...core.prepareSnapshot([row(0,{combat:200,calculation})]),collection:{verified:1,pending:0,calculating:0,unverified:0,failed:5729,error_breakdown:{'user/union-champion:OPENAPI00004':4645,'character/basic:OPENAPI00004':909,'character/basic:OPENAPI00003':175}}};
  const dom=await setup(s),d=dom.window.document;
  assert.match(d.getElementById('snapshot-basis').textContent,/실제 적용 슬롯.*마스터라벨 전투 플러스/);
  assert.match(d.getElementById('snapshot-basis').textContent,/유니온 챔피언 4,645명.*기본 정보 1,084명/);
  d.querySelector('#podium-1 .name-button').click();await flush();
  assert.match(d.getElementById('profile-facts').textContent,/5개 적용.*코디 프리셋 2/);
  assert.match(d.getElementById('profile-facts').textContent,/레헬른 세트 \(4개, 효과 제외\)/);dom.window.close();
});

test('finished candidate lookup distinguishes calculation holds and API errors from active collection',async()=>{
  const s={...core.prepareSnapshot([row()]),collection:{state:'scanned',verified:1,candidates:4,pending:0,calculating:0,unverified:2,failed:1}};
  const dom=await setup(s),d=dom.window.document;
  const progress=d.getElementById('snapshot-progress').textContent;
  assert.match(progress,/후보 조회 완료/);assert.match(progress,/검증 보류/);assert.match(progress,/조회 오류/);
  assert.doesNotMatch(progress,/수집 중/);
  assert.match(d.getElementById('coverage-note').textContent,/일부 수집·검증/);
  dom.window.close();
});

test('dated empty basic snapshots and identifier failures are reported separately from champion errors',async()=>{
  const s={...core.prepareSnapshot([row()]),collection:{state:'scanned',verified:1,pending:0,calculating:0,unverified:0,failed:9,
    error_breakdown:{'user/union-champion:OPENAPI00003':2,'user/union-champion:OPENAPI00004':3,'character/basic:empty_snapshot':1,'id:OPENAPI00004':3}}};
  const dom=await setup(s),text=dom.window.document.getElementById('snapshot-basis').textContent;
  assert.match(text,/유니온 챔피언 5명.*기본 정보 1명/);
  assert.match(text,/1명은 기준일 응답의 캐릭터 항목이 비어/);
  assert.match(text,/캐릭터 식별정보 조회 불가 3명/);dom.window.close();
});

test('fixed API daily records are labelled separately from legacy dates',async()=>{
  const s={...core.prepareSnapshot([row()],{coverage:{api_mode:'dated'}}),preferredApiMode:'dated',availableDates:['2026-10-20','2026-10-19'],availableDateModes:{'2026-10-20':'legacy','2026-10-19':'dated'}};
  const dom=await setup(s),d=dom.window.document;
  assert.match(d.getElementById('snapshot-date').textContent,/2026-10-19 · API 일일 기록/);
  assert.match(d.getElementById('snapshot-basis').textContent,/분 단위 시점 지정 미지원/);
  assert.match(d.getElementById('data-date').textContent,/최신 일일 기록/);
  assert.match(d.getElementById('data-date').textContent,/2026-10-20 · 이전 수집본/);
  dom.window.close();
});

test('owned Android basis and manual equip condition are visible with the original API power',async()=>{
 const calculation={basis:'preset',api_combat:100,baseline_combat:100,presets:{equipment:2,hyper:1,ability:1,union:1},version:'preset-api-v5',observed_at:'2026-10-20T07:00:00Z',combinations:1,configuration_scope:'presets-and-owned-android',android:{name:'검증용 안드로이드',source_preset:1,manual_equip:true}};
 const dom=await setup(core.prepareSnapshot([row(0,{combat:200,calculation})])),d=dom.window.document;
 assert.match(d.getElementById('coverage-note').textContent,/안드로이드 장착 조합 포함/);
 assert.match(d.getElementById('snapshot-basis').textContent,/직접 장착/);
 assert.match(d.querySelector('#podium-1 .combat-caption').textContent,/조합 계산/);
 d.querySelector('#podium-1 .name-button').click();await flush();
 assert.match(d.getElementById('profile-facts').textContent,/검증용 안드로이드/);
 assert.match(d.getElementById('profile-facts').textContent,/직접 장착/);
 assert.match(d.getElementById('profile-facts').textContent,/API 착용 전투력100/);
 dom.window.close();
});

test('combat-only ranking explains an excluded hunting preset alongside the larger equipped API value',async()=>{
 const calculation={basis:'preset',api_combat:100,baseline_combat:100,presets:{equipment:2,hyper:1,ability:1,union:1},version:'preset-api-v14',observed_at:'2026-10-22T07:00:00Z',combinations:1,
   equipment_policy:'exclude-training-presets-v1',active_equipment_preset:1,excluded_equipment_presets:[{preset:1,items:['정령의 펜던트']}]};
 const dom=await setup(core.prepareSnapshot([row(0,{combat:90,calculation})])),d=dom.window.document;
 assert.match(d.getElementById('snapshot-basis').textContent,/사냥 장비 프리셋은 제외/);
 d.querySelector('#podium-1 .name-button').click();await flush();
 assert.match(d.getElementById('profile-presets').textContent,/사냥 프리셋 1 제외/);
 assert.match(d.getElementById('profile-facts').textContent,/API 착용 전투력100/);dom.window.close();
});

test('loading a new date is explicitly pending until verified data arrives; no fake winners appear',async()=>{
 let resolve;
 const dom=await setup(()=>new Promise(r=>resolve=r)),d=dom.window.document;
 assert.equal(d.getElementById('result-section').getAttribute('aria-busy'),'true');
 assert.match(d.querySelector('#podium-1 .character-name').textContent,/기록 확인 중/);
 assert.match(d.getElementById('rank-rows').textContent,/불러오는 중/);
 assert.equal(d.querySelectorAll('.portrait img').length,0);
 resolve(core.prepareSnapshot([row()]));await flush();
 assert.equal(d.getElementById('result-section').getAttribute('aria-busy'),'false');
 assert.match(d.getElementById('podium-1').textContent,/검증전용0/);
 assert.equal(d.querySelectorAll('.uncollected').length,2);dom.window.close();
});
test('populated rendering, lower ranks, text safety and job/world filters',async()=>{
  const s=core.prepareSnapshot(Array.from({length:12},(_,i)=>row(i,{name:i===11?'<img src=x onerror=alert(1)>':'검증전용'+i})));
  const dom=await setup(s),w=dom.window,d=w.document;
  assert.equal(d.getElementById('podium-1').querySelector('h3').textContent,'<img src=x onerror=alert(1)>');
  assert.equal(d.querySelectorAll('.portrait img').length,0); assert.equal(d.querySelectorAll('#rank-rows tr').length,7);
  d.getElementById('min-level').value='290';d.getElementById('max-level').value='290';d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.equal(d.querySelectorAll('.uncollected').length,2); assert.match(w.location.search,/max=290/);
  d.getElementById('job').value='비숍';d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();assert.equal(d.querySelectorAll('.uncollected').length,3);
  dom.window.close();
});
test('official image and broken-image notice; no invented avatar',async()=>{
  const dom=await setup(core.prepareSnapshot([row(0,{image:'https://open.api.nexon.com/static/maplestory/character/look/VALIDATION_ONLY'})]));
  const img=dom.window.document.querySelector('.portrait img'); assert.match(img.src,/open.api.nexon.com/); img.dispatchEvent(new dom.window.Event('error'));
  assert.match(dom.window.document.querySelector('#podium-1 .portrait').textContent,/이미지 확인 불가/); dom.window.close();
});
test('load failure is distinct from uncollected and contains no previous winners',async()=>{
  const dom=await setup(new Error('private internal error'));
  assert.match(dom.window.document.getElementById('data-status').textContent,/연결 실패/);
  assert.equal(dom.window.document.body.textContent.includes('private internal error'),false); assert.equal(dom.window.document.querySelectorAll('.uncollected').length,3);dom.window.close();
});
test('invalid deep link and reversed form range are visible errors; clipboard fallback works',async()=>{
  const dom=await setup(core.emptySnapshot(),'https://example.test/mystery.html?min=299&max=290'),w=dom.window,d=w.document;
  assert.equal(d.getElementById('min-level').value,'290'); assert.match(d.getElementById('feedback').textContent,/올바르지/);
  d.getElementById('min-level').value='300';d.getElementById('max-level').value='290';d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();assert.match(d.getElementById('feedback').textContent,/최소/);
  d.getElementById('min-level').value='290';d.getElementById('share-btn').click();await flush();assert.equal(d.getElementById('share-fallback').hidden,false);assert.match(d.getElementById('share-url').value,/min=290/);dom.window.close();
});
test('local JSON preview never uploads or changes public data; reset clears it',async()=>{
  const dom=await setup(),w=dom.window,d=w.document;
  const data=JSON.stringify([row()]);const file={name:'validation-only.json',size:data.length,arrayBuffer:async()=>new TextEncoder().encode(data).buffer};
  Object.defineProperty(d.getElementById('csv-input'),'files',{value:[file]});
  d.getElementById('import-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();await flush();
  assert.equal(d.getElementById('local-notice').hidden,false); assert.match(d.getElementById('data-status').textContent,/내 파일/);
  d.getElementById('public-reset').click();await flush();assert.equal(d.getElementById('local-notice').hidden,true);assert.equal(d.querySelectorAll('.uncollected').length,3);dom.window.close();
});
test('world category changes rebuild the selector and persist distinct ranking scopes',async()=>{
  const s=core.prepareSnapshot([row(),row(1,{world:'에오스',combat:999}),row(2,{world:'핼리오스'}),row(3,{world:'챌린저스4'})]);
  const dom=await setup(s),w=dom.window,d=w.document;
  assert.equal(d.getElementById('podium-1').querySelector('h3').textContent,'검증전용0');
  assert.equal([...d.getElementById('world').options].some(o=>o.value==='에오스'),false);
  d.getElementById('world-group').value='eos-helios';d.getElementById('world-group').dispatchEvent(new w.Event('change'));
  assert.deepEqual([...d.getElementById('world').options].map(o=>o.value),['','에오스','핼리오스']);
  d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.equal(d.getElementById('podium-1').querySelector('h3').textContent,'검증전용1');assert.match(w.location.search,/group=eos-helios/);
  d.getElementById('world-group').value='regular';d.getElementById('world-group').dispatchEvent(new w.Event('change'));assert.equal(d.getElementById('world').value,'');dom.window.close();
});
test('Challengers accepts a 280 link and shows the actual peak only for the queried group',async()=>{
  const s=core.prepareSnapshot([],{date:'2026-12-18'});
  s.collection={state:'scanned',candidates:10,verified:10,pending:0,failed:0,processed:10,challengers_highest:{'챌린저스':278,'챌린저스2':274,'챌린저스3':274,'챌린저스4':274}};
  const dom=await setup(s,'https://example.test/mystery.html?group=challengers-4&min=280&max=289'),d=dom.window.document;
  assert.equal(d.getElementById('min-level').value,'280');
  assert.equal(d.getElementById('max-level').value,'289');
  assert.match(d.getElementById('coverage-note').textContent,/챌린저스 4.*274.*280~350/);
  dom.window.close();
});
test('a filtered empty result never denies a confirmed same-day Challengers promotion',async()=>{
  const s=core.prepareSnapshot([],{date:'2026-12-19'});
  s.availableWorlds=['챌린저스4'];
  s.collection={state:'scanned',candidates:1,verified:1,pending:0,failed:0,processed:1,challengers_highest:{'챌린저스4':278}};
  const dom=await setup(s,'https://example.test/mystery.html?group=challengers-4&min=290');
  const note=dom.window.document.getElementById('coverage-note').textContent;
  assert.doesNotMatch(note,/278/);
  assert.match(note,/선택한 조건/);
  dom.window.close();
});
test('old 280 links are clamped to 290 and a named Eos link infers its group',async()=>{
  const dom=await setup(core.emptySnapshot(),'https://example.test/mystery.html?min=280&max=300&world=%EC%97%90%EC%98%A4%EC%8A%A4');
  const d=dom.window.document;assert.equal(d.getElementById('min-level').value,'290');assert.equal(d.getElementById('world-group').value,'eos-helios');assert.equal(d.getElementById('world').value,'에오스');assert.match(d.getElementById('feedback').textContent,/290/);dom.window.close();
});

test('a pending public query cannot display winners for changed conditions or replace a newer query',async()=>{
  const requests=[];
  const dom=await setup(options=>new Promise(resolve=>requests.push({options,resolve}))),w=dom.window,d=w.document;
  d.getElementById('job').value='아델'; requests[0].resolve(core.prepareSnapshot([row()])); await flush();
  assert.equal(d.querySelectorAll('.uncollected').length,3); assert.match(d.getElementById('feedback').textContent,/조건이 바뀌/);
  d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
  d.getElementById('job').value='비숍';d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
  requests[2].resolve(core.prepareSnapshot([row(1,{job:'비숍'})])); await flush();
  requests[1].resolve(core.prepareSnapshot([row()])); await flush();
  assert.equal(d.getElementById('podium-1').querySelector('h3').textContent,'검증전용1');
  assert.equal(requests[2].options.options.job,'비숍'); dom.window.close();
});

test('interim data shows actual population and unfinished collection above the podium',async()=>{
  const source={...core.prepareSnapshot([row(),row(1),row(2)]),
    collection:{state:'collecting',verified:1000,candidates:10000,pending:8000,calculating:100,unverified:899,failed:1},selectionCounts:{290:200,291:30,292:2}};
  const dom=await setup(source),d=dom.window.document;
  assert.match(d.getElementById('data-status').textContent,/수집본 내 순위/);
  assert.match(d.getElementById('snapshot-progress').textContent,/수집 1,000명.*수집 중/);
  assert.match(d.getElementById('snapshot-exclusions').textContent,/전체 대기 8,000명.*계산 중 100명.*검증 보류 899명.*조회 오류 1건/);
  assert.match(d.getElementById('result-subtitle').textContent,/확인된 232명/);
  assert.equal(d.querySelectorAll('.uncollected').length,0); dom.window.close();
});

test('date selector keeps the chosen snapshot in shared links and missing dates stay empty',async()=>{
  const date='2026-10-19';
  const dom=await setup(({options})=>options.date==='2026-10-18'?{...core.prepareSnapshot([],{date:'2026-10-18'}),availableDates:[date],uncollectedDate:true}:{...core.prepareSnapshot([row()]),availableDates:[date]});
  const w=dom.window,d=w.document;
  assert.equal(d.getElementById('data-date').options.length,2);
  d.getElementById('share-btn').click();await flush();
  assert.match(d.getElementById('share-url').value,/date=2026-10-19/);
  d.getElementById('data-date').add(new w.Option('2026-10-18','2026-10-18'));d.getElementById('data-date').value='2026-10-18';
  d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.equal(d.querySelectorAll('.uncollected').length,3);assert.match(d.getElementById('coverage-note').textContent,/선택한 날짜는 미수집/);
  dom.window.close();
});

test('official outfit opens an accessible larger view and can be closed',async()=>{
  const dom=await setup(core.prepareSnapshot([row(0,{image:'https://open.api.nexon.com/static/maplestory/character/look/VALIDATION_ONLY'})]));
  const d=dom.window.document,dialog=d.getElementById('outfit-dialog');
  d.querySelector('#podium-1 button.portrait').click();
  assert.equal(dialog.open,true);assert.match(d.getElementById('outfit-title').textContent,/검증전용0/);
  assert.equal(d.getElementById('outfit-image').src,d.querySelector('.portrait img').src);
  d.getElementById('outfit-close').click();assert.equal(dialog.open,false);dom.window.close();
});

test('preset scores show their selected combinations and excluded job queries clear the podium',async()=>{
  const calculation={basis:'preset',api_combat:100,baseline_combat:100,presets:{equipment:1,hyper:2,ability:3,union:5},version:'preset-api-v1',observed_at:'2026-10-20T07:00:00Z',combinations:90};
  const s=core.prepareSnapshot([row(0,{combat:200,calculation})]);
  const dom=await setup({...s,availableJobs:['제논','데몬어벤져','아델']}),d=dom.window.document,w=dom.window;
  assert.match(d.querySelector('#podium-1 .combat-caption').textContent,/프리셋 계산/);
  assert.match(d.querySelector('#podium-1 .preset-info').textContent,/장비 1.*하이퍼 2.*어빌 3.*유니온 5/);
  assert.equal([...d.querySelectorAll('#mystery-job-list option')].some(o=>['제논','데몬어벤져'].includes(o.value)),false);
  d.getElementById('job').value='제논';d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.equal(d.querySelectorAll('.uncollected').length,3);assert.match(d.getElementById('coverage-note').textContent,/집계에서 제외/);dom.window.close();
});

test('every TOP 10 name opens details, real item text is safe, and previous/next uses the selected ranking',async()=>{
  const source=core.prepareSnapshot(Array.from({length:10},(_,i)=>row(i)));
  const dom=await setup(source,undefined,async()=>({gender:'여',guild:'테스트길드',outfit_source:'preset',cash_preset:2,items:[{slot:'모자',name:'<img src=x onerror=alert(1)>',label:'스페셜라벨'}]}));
  const d=dom.window.document;
  assert.equal(d.querySelectorAll('.name-button').length,10);
  const fourth=d.querySelector('#rank-rows .name-button');fourth.focus();fourth.click();await flush();
  assert.match(d.getElementById('profile-rank').textContent,/4위/);assert.match(d.getElementById('profile-subtitle').textContent,/아델.*루나/);
  assert.equal(d.getElementById('outfit-title').textContent,'검증전용6');assert.equal(d.getElementById('profile-power').textContent,'106');
  assert.match(d.getElementById('profile-facts').textContent,/테스트길드/);assert.match(d.getElementById('profile-outfit-preset').textContent,/프리셋 2/);
  assert.equal(d.querySelector('#profile-outfit-items strong').textContent,'<img src=x onerror=alert(1)>');assert.equal(d.querySelectorAll('#profile-outfit-items img').length,0);
  d.getElementById('profile-next').click();await flush();assert.match(d.getElementById('profile-rank').textContent,/5위/);
  d.getElementById('profile-prev').click();await flush();assert.match(d.getElementById('profile-rank').textContent,/4위/);
  d.getElementById('outfit-close').click();assert.equal(d.activeElement,fourth);assert.equal(d.body.classList.contains('profile-open'),false);dom.window.close();
});

test('a slow detail response never replaces another character, and missing/error states are distinct',async()=>{
  const pending=[],dom=await setup(core.prepareSnapshot([row(),row(1)]),undefined,()=>new Promise((resolve,reject)=>pending.push({resolve,reject})));
  const d=dom.window.document;d.querySelector('#podium-1 .name-button').click();d.getElementById('profile-next').click();
  pending[1].resolve(null);await flush();assert.match(d.getElementById('profile-detail-status').textContent,/미수집/);
  pending[0].resolve({gender:'여',guild:'SHOULD_NOT_APPEAR',items:[],outfit_source:'base'});await flush();assert.equal(d.getElementById('profile-facts').textContent.includes('SHOULD_NOT_APPEAR'),false);
  d.getElementById('profile-prev').click();pending[2].reject(new Error('private diagnostic'));await flush();
  assert.match(d.getElementById('profile-detail-status').textContent,/불러오지 못/);assert.equal(d.body.textContent.includes('private diagnostic'),false);
  d.querySelector('.detail-retry').click();pending[3].resolve(null);await flush();assert.match(d.getElementById('profile-detail-status').textContent,/미수집/);dom.window.close();
});

test('personal CSV older than seven days provides date-isolated statistics without fetching public rankings',async()=>{
  let requests=0;const dom=await setup(()=>{requests++;return core.emptySnapshot();}),w=dom.window,d=w.document;
  const csv='닉네임,월드,직업,레벨,전투력,기준일\n기록하나,루나,아델,290,100,2020-01-01\n기록둘,루나,아델,291,300,2020-01-01\n기록하나,루나,아델,292,500,2020-01-02';
  const file={name:'old.csv',size:new TextEncoder().encode(csv).length,arrayBuffer:async()=>new TextEncoder().encode(csv).buffer};
  Object.defineProperty(d.getElementById('csv-input'),'files',{value:[file]});d.getElementById('import-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();await flush();
  assert.equal(d.getElementById('local-analysis').hidden,false);assert.match(d.getElementById('analysis-metrics').textContent,/500/);assert.equal(d.getElementById('snapshot-date').textContent,'2020-01-02');
  d.getElementById('data-date').value='2020-01-01';d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.deepEqual([...d.querySelectorAll('#analysis-metrics dd')].map(e=>e.textContent),['2명','300','200','200']);
  assert.equal(d.getElementById('snapshot-date').textContent,'2020-01-01');assert.equal(requests,1);assert.match(d.getElementById('history-retention').textContent,/관계없이/);
  d.getElementById('public-reset').click();await flush();assert.equal(requests,2);assert.equal(d.getElementById('local-analysis').hidden,true);dom.window.close();
});

test('shared site navigation, exclusion explanation and filter reset are usable on the ranking page',async()=>{
  const dom=await setup(core.emptySnapshot(),'https://example.test/mystery.html?min=295&max=299&group=eos-helios&job=렌'),d=dom.window.document;
  assert.equal(d.querySelector('header.site-header #main-nav a[aria-current=page]').textContent,'명예의 전당');assert.match(d.querySelector('.scope-explanation').textContent,/API.*현재 착용 전투력.*사냥 세팅.*정확도/s);
  d.getElementById('filter-reset').click();await flush();assert.equal(d.getElementById('min-level').value,'290');assert.equal(d.getElementById('max-level').value,'350');assert.equal(d.getElementById('job').value,'');assert.equal(d.getElementById('world-group').value,'regular');
  const app=await readFile(new URL('../app.js',import.meta.url),'utf8');dom.window.matchMedia=()=>({matches:true,addEventListener(){}});dom.window.IntersectionObserver=class{observe(){} disconnect(){}};dom.window.eval(await readFile(new URL('../sky/navigation.js',import.meta.url),'utf8'));
  dom.window.eval(app);
  const toggle=d.querySelector('.menu-toggle');toggle.click();assert.equal(toggle.getAttribute('aria-expanded'),'true');d.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape'}));assert.equal(toggle.getAttribute('aria-expanded'),'false');dom.window.close();
});


test('partial API-only ranks disclose champion failure and unknown training gear without implying ammo correction',async()=>{
 const calculation={basis:'preset',version:'preset-api-v18',api_combat:100,baseline_combat:null,baseline_status:'unavailable',
   observed_at:'2026-10-24T00:00:00Z',selection_policy:core.SELECTION_POLICY,selected_source:'api',preset_combat:null,presets:null,
   combinations:0,search_complete:false,review_reasons:['baseline_unavailable','preset_unavailable'],
   equipment_policy:'exclude-training-presets-v1',active_equipment_preset:null,excluded_equipment_presets:[],
   configuration_scope:'presets-owned-android-cash-plus',cash_effect_policy:'cash-base-and-confirmed-plus-v1',ammunition_policy:core.AMMUNITION_POLICY,
   ammunition:{name:'플레임 표창',attack:29,inventory_confirmed:false},
   api_fallback:{policy:'dated-partial-api-v1',failed_endpoint:'user/union-champion',error_code:'OPENAPI00004',equipment_verified:false}};
 const ch=await setup({...core.prepareSnapshot([row(0,{world:'챌린저스4',job:'나이트로드',calculation})]),collection:{verified:1,pending:0,calculating:0,failed:0,unverified:0,api_only_from_partial:1}},'https://example.test/mystery.html?group=challengers-4');
 const doc=ch.window.document;
 assert.doesNotMatch(doc.getElementById('snapshot-basis').textContent,/챔피언 조회 실패/);
 doc.querySelector('#podium-1 .name-button').click();await flush();
 assert.doesNotMatch(doc.getElementById('profile-facts').textContent,/챔피언 조회 실패|유니온 undefined/);
 ch.window.close();
 const dom=await setup({...core.prepareSnapshot([row(0,{job:'나이트로드',calculation})]),collection:{verified:1,pending:0,calculating:0,failed:0,unverified:0,api_only_from_partial:1}}),d=dom.window.document;
 assert.match(d.getElementById('snapshot-basis').textContent,/조회 실패 1명은 API 착용값만 반영/);
 assert.match(d.getElementById('coverage-note').textContent,/유니온 챔피언.*API 착용 전투력만/);
 assert.doesNotMatch(d.getElementById('coverage-note').textContent,/장착 조합 포함/);
 d.querySelector('#podium-1 .name-button').click();await flush();
 const text=d.getElementById('profile-facts').textContent;
 assert.match(text,/유니온 챔피언 조회 실패.*API 착용값만 반영/);assert.match(text,/장비·사냥 세팅 미확인.*프리셋 계산 안 함/);
 assert.doesNotMatch(text,/탄약 가정/);assert.match(d.getElementById('profile-detail-status').textContent,/미수집/);dom.window.close();
});

 test('shared cash base is labeled in the profile without changing its ranking value',async()=>{
  const candidate=row(0,{image:'https://open.api.nexon.com/static/maplestory/character/look/VALIDATION_ONLY'});
  const dom=await setup(core.prepareSnapshot([candidate]),'https://example.test/mystery.html',async()=>({
    gender:'여',guild:null,outfit_source:'world_shared',cash_preset:null,items:[{slot:'모자',name:'공유 모자',label:'마스터라벨'}]}));
  const d=dom.window.document;d.querySelector('#podium-1 .name-button').click();await flush();
  assert.match(d.getElementById('profile-outfit-preset').textContent,/월드 공유 치장/);
  assert.match(d.getElementById('profile-outfit-items').textContent,/공유 모자/);
  assert.equal(d.querySelectorAll('.outfit-prism').length,0);
  assert.match(d.getElementById('profile-power').textContent,/100/);
  dom.window.close();
 });

test('only final job names appear in KMS release order across sources and links', async()=>{
  const s=core.prepareSnapshot([row(0,{job:'매지션'}),row(1,{job:'루미너스'})]);
  const dom=await setup({...s,availableJobs:['초보자','시티즌','레테','렌']},'https://example.test/mystery.html?min=294&max=297&job=루미너스&group=regular');
  const d=dom.window.document, w=dom.window;
  const names=()=>[...d.querySelectorAll('#mystery-job-list option')].map(o=>o.value);
  assert.equal(d.getElementById('job').value,'루미너스');
  assert.equal(names().length,46);
  assert.deepEqual(names().slice(0,6),['히어로','팔라딘','다크나이트','아크메이지(불,독)','아크메이지(썬,콜)','비숍']);
  assert.deepEqual(names().slice(-6),['아델','카인','라라','칼리','렌','레테']);
  assert.deepEqual(names(),JOBS.filter(j=>!core.jobExcluded(j)));
  assert.equal(new Set(Object.values(GROUPS).flat()).size,48);
  assert.equal(GROUPS.마법사.at(-1),'레테');
  d.getElementById('job').value='매지션';
  d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.match(d.getElementById('feedback').textContent,/6차/);
  d.getElementById('filter-reset').click();await flush();
  assert.deepEqual(names(),JOBS.filter(j=>!core.jobExcluded(j))); dom.window.close();
});

test('Challengers links, world menus and dated empty results stay in their own group',async()=>{
  const s=core.prepareSnapshot([],{date:'2026-12-18'});
  s.collection={state:'scanned',candidates:10,verified:10,pending:0,failed:0,processed:10};
  const dom=await setup(s,'https://example.test/mystery.html?world=챌린저스1'),w=dom.window,d=w.document;
  const group=d.getElementById('world-group'),world=d.getElementById('world');
  assert.equal(group.value,'challengers-1-3');
  assert.equal(d.getElementById('min-level').value,'280');
  assert.equal(d.getElementById('max-level').options.length,71);
  assert.equal(world.value,'챌린저스');
  assert.deepEqual([...world.options].slice(1).map(o=>o.text),['챌린저스1','챌린저스2','챌린저스3']);
  group.value='challengers-4';group.dispatchEvent(new w.Event('change'));
  assert.deepEqual([...world.options].map(o=>o.value),['','챌린저스4']);
  d.getElementById('mystery-form').dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
  assert.match(w.location.search,/group=challengers-4/);
  assert.match(d.getElementById('coverage-note').textContent,/챌린저스 4.*없습니다/);
  assert.equal(d.querySelector('#podium-1 h3').textContent,'해당 캐릭터 없음');
  group.value='regular';group.dispatchEvent(new w.Event('change'));
  assert.equal(d.getElementById('min-level').value,'290');
  assert.equal(d.getElementById('min-level').options.length,61);
  dom.window.close();
});
test('level 350 links keep their filter and distinguish a 300-only archive', async()=>{
  const date='2026-12-23';
  const url='https://example.test/mystery.html?min=301&max=350&date='+date;
  for(const limit of [300,350]){
    const s=core.prepareSnapshot([row(0,{observedAt:date,level:limit})],{date,coverage:{level_max:limit}});
    const dom=await setup(s,url), d=dom.window.document;
    assert.equal(d.getElementById('min-level').value,'301');
    assert.equal(d.getElementById('max-level').value,'350');
    if(limit===300) {
      assert.match(d.getElementById('coverage-note').textContent,/300레벨까지만/);
      assert.equal(d.querySelector('#podium-1 h3').textContent,'미수집');
    } else {
      assert.equal(d.querySelector('#podium-1 h3').textContent,s.characters[0].name);
    }
    dom.window.close();
  }
});
