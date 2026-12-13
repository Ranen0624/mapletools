// DOM behavior and CSS syntax tests only; no browser-rendering or visual QA.
const {JSDOM}=require('jsdom'),postcss=require('postcss'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{const checks=[];const pass=s=>{checks.push(s);console.log('PASS '+s);};
for(const name of ['styles.css','demo.css','sky/layout.css']){const ast=postcss.parse(fs.readFileSync(path.join(root,name),'utf8'));assert(ast.nodes.some(n=>n.type==='atrule'&&n.name==='media'));}pass('CSS syntax, responsive and reduced-motion rules');
const page = name => new JSDOM(fs.readFileSync(path.join(root,name),'utf8'),{
  url:'https://mapletools.kr/'+name,runScripts:'outside-only'
}).window;
const home = page('index.html');
const favicon = fs.readFileSync(path.join(root,'favicon.ico'));
for (const name of fs.readdirSync(root).filter(name=>name.endsWith('.html'))) {
  const current=page(name);
  assert.match(current.document.title,/^[가-힣 ]+ \| 메이플툴즈$/,name);
  for (const size of [16,32]) {
    const leaf=current.document.querySelector('link[rel="icon"][type="image/png"][sizes="'+size+'x'+size+'"]');
    const png=fs.readFileSync(path.join(root,leaf.getAttribute('href')));
    assert.equal(png.readUInt32BE(16),size);
    assert.equal(png.readUInt32BE(20),size);
    assert(favicon.includes(png));
  }
  assert(!current.document.querySelector('footer .hills'));
  current.close();
}
pass('All site pages use the same small maple icons as the root favicon');
const menuLinks = doc => [...doc.querySelectorAll('#main-nav a')].map(a=>[a.textContent,a.href]);
for(const file of ['index.html','demo.html','coordi.html','terms.html','privacy.html','updates.html','mystery.html']){
  const trial = page(file);
  trial.matchMedia = () => ({addEventListener(){}});
  trial.eval(fs.readFileSync(path.join(root,'sky/navigation.js'),'utf8'));
  const doc = trial.document;
  assert.deepEqual(menuLinks(doc),menuLinks(home.document));
  assert(doc.querySelector('#site-header > .nav-viewport > .header-inner #main-nav'));
  assert(doc.querySelector('link[href="sky/navigation.css"]'));
  assert(doc.querySelector('link[href^="sky/layout.css"]'));
  if(['terms.html','privacy.html','updates.html','demo.html','mystery.html'].includes(file)){
    const title=doc.querySelector('.page-cover > h1');
    assert.equal(title.textContent,doc.title.split(' | ')[0],file);
    assert(title.nextElementSibling.matches('p'));
  }
  for(const link of doc.querySelectorAll('.book-index a'))assert(doc.getElementById(link.hash.slice(1)));
  if(file==='terms.html'){
    const rows=[...doc.querySelectorAll('#api .api-compare tbody tr')];
    assert.deepEqual(rows.slice(0,2).map(row=>[...row.cells].map(cell=>cell.textContent)),[
      ['초당 최대','5건','500건'],['하루 최대','1,000건','2,000만 건']
    ]);
    assert(doc.querySelector('#api a[href="https://openapi.nexon.com/ko/guide/prepare-in-advance/"]'));
    assert.equal(doc.querySelectorAll('#api input').length,0);
    assert.equal(home.document.querySelectorAll('a[href="terms.html#api"]').length,2);
  }
  assert(doc.querySelector('script[src="sky/navigation.js"]'));
  if(['demo.html','coordi.html'].includes(file)) assert.equal(doc.querySelector('#main-nav [aria-current]').textContent,'웹 체험');
  assert.equal(doc.querySelector('.header-cta').href,home.document.querySelector('.header-cta').href);
  const toggle = doc.querySelector('.menu-toggle');
  toggle.click();
  assert.equal(toggle.getAttribute('aria-expanded'),'true');
  doc.dispatchEvent(new trial.KeyboardEvent('keydown',{key:'Escape'}));
  assert.equal(toggle.getAttribute('aria-expanded'),'false');
  assert.equal(doc.activeElement,toggle);
  trial.close();
}
for(const mode of ['day','night']){
  const img = home.document.querySelector('#android .app-capture .capture-'+mode);
  assert(fs.existsSync(path.join(root,img.getAttribute('src'))));
}
home.close();
pass('All pages share the same menu, destinations and controls. Android previews cover both themes');
let dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'https://ranen0624.github.io/mapletools/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
let mq={matches:false,addEventListener(type,fn){this.change=fn;}};w.matchMedia=()=>mq;const observers=[];w.IntersectionObserver=class{constructor(fn){this.fn=fn;observers.push(this);}observe(el){this.el=el;}unobserve(){}};
w.eval(fs.readFileSync(path.join(root,'sky/navigation.js'),'utf8'));w.eval(fs.readFileSync(path.join(root,'app.js'),'utf8'));const menu=w.document.querySelector('.menu-toggle'),nav=w.document.getElementById('main-nav');menu.click();assert.equal(menu.getAttribute('aria-expanded'),'true');nav.querySelector('a').click();assert.equal(menu.getAttribute('aria-expanded'),'false');menu.click();w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));assert.equal(menu.getAttribute('aria-expanded'),'false');pass('Mobile menu navigation and Escape');
const featureButtons=[...w.document.querySelectorAll('[data-feature]')];
assert.deepEqual(featureButtons.map(b=>b.dataset.feature),['search','union','coordi','statistics','history','save']);
assert.deepEqual(featureButtons.map(b=>b.querySelector('span').textContent),['01','02','03','04','05','06']);
for(const b of featureButtons){b.click();assert.equal(b.getAttribute('aria-selected'),'true');assert.equal(w.document.querySelectorAll('[role=tab][aria-selected=true]').length,1);}w.document.querySelector('[data-feature]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert.equal(w.document.getElementById('feature-tab-union').getAttribute('aria-selected'),'true');pass('Six feature tabs and keyboard navigation');
const scene=w.document.querySelector('.map'),toggle=w.document.getElementById('motion-toggle');
const villages=[...scene.querySelectorAll('.map-switch button')];
assert.equal(scene.querySelectorAll('.character-float, .scene-sparks').length,0);
const friends=scene.querySelector('canvas.village-friends[aria-hidden="true"]');
assert(friends && !friends.closest('#layers'), 'Switching maps must preserve the decorative canvas');
assert(w.document.querySelector('script[type="module"][src^="sky/friends.mjs"]'));
assert.deepEqual(villages.map(b=>b.dataset.href),['demo.html?app=detailed','demo.html?app=union','coordi.html','mystery.html']);
for(const css of fs.readdirSync('sky').filter(n=>n.endsWith('.css')))postcss.parse(fs.readFileSync(path.join('sky',css),'utf8'));
const imgs=[],timers=new Map();let next=0;
w.Image=function(){const img=w.document.createElement('img');imgs.push(img);return img;};
w.setTimeout=(fn,ms)=>{timers.set(++next,{fn,ms});return next;};w.clearTimeout=id=>timers.delete(id);
w.eval(fs.readFileSync('ui-motion.js','utf8'));
w.document.documentElement.dataset.time='day';
w.eval(fs.readFileSync('sky/map.mjs','utf8'));
const fixedBanner=()=>[...scene.querySelectorAll('.map-info h1, .choose a')].map(el=>el.outerHTML);
const initialBanner=fixedBanner();
assert.equal(scene.querySelector('#go').textContent.trim(),'웹 체험하기');
assert.equal(scene.querySelector('#go').getAttribute('href'),'demo.html');
assert.equal(scene.querySelector('.choose a:last-child').getAttribute('href'),'#download');
const load=()=>{
  imgs.at(-1).onload();
  assert.equal(scene.querySelector('.sheet img').draggable,false);
  assert.deepEqual(fixedBanner(),initialBanner);
  assert.equal(scene.querySelector('#door').getAttribute('href'),villages[Number(scene.dataset.map)].dataset.href);
};
const scheduled=()=>[...timers.values()].find(t=>t.ms===10000);
load();assert.equal(scene.dataset.map,'0');assert(scheduled());
scheduled().fn();load();assert.equal(scene.dataset.map,'1');
assert.doesNotMatch(scene.querySelector('#mission').textContent,/여섯|6명/);
villages[2].click();load();assert.equal(scene.dataset.map,'2');
villages[1].click();load();
villages[2].click();const stale=imgs.at(-1);villages[3].click();load();stale.onload();
assert.equal(scene.dataset.map,'3');assert.equal(scene.querySelector('#door').getAttribute('href'),'mystery.html');
assert.deepEqual(fixedBanner(),initialBanner);
assert.equal(villages.filter(b=>b.getAttribute('aria-pressed')==='true').length,1);
w.document.documentElement.dataset.time='night';w.dispatchEvent(new w.Event('mt-time'));load();
assert.match(imgs.at(-1).src,/v3-night.webp$/);
scene.onpointermove({pointerType:'mouse',clientX:w.innerWidth});
await new Promise(r=>setTimeout(r,60));
assert.equal(scene.querySelector('.theatre').style.getPropertyValue('--dx'),'5px');
pass('Four villages, timed and manual switching, stale image isolation and bounded parallax');
const friend=w.document.createElement('button');
friend.className='friend-hit';
scene.append(friend);
function touch(target,type,x){
  const e=new w.Event(type,{bubbles:true}),point={clientX:x,clientY:110};
  Object.assign(e,{touches:type==='touchstart'?[point]:[],changedTouches:[point]});
  target.dispatchEvent(e);
}
const nImgs=imgs.length;
touch(friend,'touchstart',200);touch(friend,'touchend',197);
assert.equal(imgs.length,nImgs,'A tap on a friend must keep the village');
touch(villages[0],'touchstart',200);touch(villages[0],'touchend',110);
assert.equal(imgs.length,nImgs,'The village menu still ignores swipes');
touch(friend,'touchstart',200);touch(friend,'touchend',110);
assert.equal(imgs.length,nImgs+1);load();assert.equal(scene.dataset.map,'0');
friend.remove();
pass('A swipe starting on a friend changes villages and a tap does not');
const watch=observers.find(o=>o.el===scene);
watch.fn([{isIntersecting:false}]);assert(!scheduled());
watch.fn([{isIntersecting:true}]);assert(scheduled());
toggle.click();assert(!scheduled());villages[0].click();load();assert.equal(scene.dataset.map,'0');assert(!scheduled());
toggle.click();assert(scheduled());mq.matches=true;mq.change();assert(toggle.disabled);assert(!scheduled());
pass('Offscreen pause, manual motion control and reduced-motion preference');w.close();
const engine=await import(require('node:url').pathToFileURL(path.join(root,'demo-engine.js')).href);dom=new JSDOM(fs.readFileSync(path.join(root,'demo.html'),'utf8'),{url:'https://ranen0624.github.io/mapletools/demo.html',runScripts:'outside-only',pretendToBeVisual:true});w=dom.window;
w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};let exported=0;w.URL.createObjectURL=()=>{exported++;return 'blob:demo';};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){};
w.eval(fs.readFileSync(path.join(root,'shared-demo-settings.js'),'utf8').replace('export function','function'));
const code=fs.readFileSync(path.join(root,'demo.js'),'utf8').replace(/^import[^\n]+\n/gm,'').replace(/^/,'const {WORLDS,GROUPS,JOBS,EQUIPMENT,CHAMPIONS,TIMELINE,parseNumber,validateRange,searchEquipment,searchUnion,statistics,csv}=dep;\n'),api=new w.Function('dep',code+'\nreturn {openMode,openApp,showPage,readFilters,displayedRows,snapshotForm};')(engine),$=id=>w.document.getElementById(id),field=n=>$('search-form').elements.namedItem(n),submit=id=>$(id).dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
assert(!$('pc-home').hidden);assert($('app-shell').hidden);assert.equal(w.document.querySelectorAll('.trial-tile').length,4);w.document.querySelector('.home-apps [data-app=equipment]').click();assert($('pc-home').hidden);assert.equal($('module-nav').querySelectorAll('button').length,5);assert(!w.document.querySelector('.pc-sidebar,.home-character'));assert(w.document.querySelector('#lighting'));assert(w.document.querySelector('#trial-nickname'));pass('Four-tool web home, equipment app and five top menu items');
assert.equal(w.document.querySelectorAll('[data-option-rows=potential] .pc-option-row').length,3);assert.equal(w.document.querySelectorAll('[data-option-rows=additional] .pc-option-row').length,3);assert.equal(w.document.querySelectorAll('.flame-row').length,4);assert.equal(w.document.querySelectorAll('.hexa-slots label').length,16);assert(field('potentialFamily0').disabled);field('potentialGrade').value='레전드리';field('potentialGrade').dispatchEvent(new w.Event('change'));assert(!field('potentialFamily0').disabled);pass('Three potential/additional lines, four flames and 16 HEXA slots with grade gating');
$('fill-example').click();submit('search-form');assert.equal(api.displayedRows().length,2);assert(!$('pc-results-page').hidden);assert.equal(w.document.querySelectorAll('#results .pc-results-table tbody tr').length,2);assert.equal($('module-nav').querySelector('[aria-current]').dataset.page,'results');pass('Equipment search switches to native-style result table');
w.document.querySelector('#results [data-detail]').click();assert($('result-preview').textContent.includes('340,000,000'));assert(!$('detail-dialog').open);$('open-full-profile').click();assert($('detail-dialog').open);assert($('detail-body').textContent.includes('제네시스 튜너'));pass('Row selection, collapsible summary and full profile dialog');
w.document.querySelector('[data-profile=audit]').click();assert(!$('audit-panel').hidden);assert($('audit-report').textContent.includes('럭키아이템'));$('audit-character').value='푸른기계';$('audit-character').dispatchEvent(new w.Event('change'));assert($('audit-report').textContent.includes('검증 보류'));w.document.querySelector('[data-profile=timeline]').click();assert.equal(w.document.querySelectorAll('.timeline li').length,4);$('history-start').value='2026-10-01';$('history-start').dispatchEvent(new w.Event('change'));assert.equal(w.document.querySelectorAll('.timeline li').length,2);w.document.querySelector('[data-profile=outfit]').click();assert.equal(w.document.querySelectorAll('.outfit').length,3);$('close-detail').click();pass('Profile tabs retain combat caveats, timeline filters and outfit records');
$('result-filter').value='없는이름';$('result-filter').dispatchEvent(new w.Event('input'));assert.equal(w.document.querySelectorAll('#results tbody tr').length,0);$('csv-export').click();assert.equal(exported,1);$('result-filter').value='';$('result-filter').dispatchEvent(new w.Event('input'));pass('Result filtering preserves the original full-result CSV behavior');
$('module-nav').querySelector('[data-page=search]').click();assert.equal($('module-nav').querySelector('[aria-current]').dataset.page,'search');assert.equal($('workspace-title').textContent,'장비 검색');assert(!field('scissors').disabled);$('fill-example').click();assert.equal(api.readFilters().ranges.combat[0],180000000);submit('search-form');assert.equal(api.displayedRows().length,2);pass('Detailed search lives inside Equipment Finder and combines Korean combat/force filters');
api.showPage('detail');$('save-condition').click();$('condition-name').value='<b>내 조건</b>';$('confirm-save').click();assert.equal($('saved-pick').options.length,2);assert(!$('saved-pick').querySelector('b'));field('item').value='바뀐 조건';$('saved-pick').selectedIndex=1;$('load-condition').click();assert.equal(field('item').value,'튜너');pass('Original condition bar save/load and escaped names');
$('module-nav').querySelector('[data-page=results]').click();w.document.querySelector('[data-result-view=statistics]').click();assert(!$('statistics-panel').hidden);assert.equal(w.document.querySelectorAll('#statistics-report tbody tr').length,2);$('stats-world').value='루나';$('stats-world').dispatchEvent(new w.Event('change'));assert.equal(w.document.querySelectorAll('#statistics-report tbody tr').length,1);pass('Statistics remain a subtab of results with unique-character filters');
api.showPage('logs');assert($('log-text').textContent.includes('API 호출 0회'));$('clear-logs').click();assert($('log-text').textContent.includes('아직'));pass('Top-menu logs and clear action');
w.document.querySelector('.app-switch [data-app=union]').click();assert.equal($('module-nav').querySelectorAll('button').length,5);assert.equal($('union-rows').children.length,6);$('fill-example').click();submit('union-form');assert.equal($('union-results').querySelectorAll('tbody tr').length,1);$('perfect-only').checked=false;submit('union-form');assert.equal($('union-results').querySelectorAll('tbody tr').length,2);$('union-rows').children[0].querySelector('button').click();assert.equal($('union-rows').children.length,6);assert.equal($('union-rows').children[0].querySelector('input').value,'');pass('Union uses six fixed cards, inline results, partial matching and clear-per-slot');
w.document.querySelector('.app-switch [data-app=home]').click();assert(!$('pc-home').hidden);w.document.querySelector('[data-common=settings]').click();assert($('common-dialog').open);$('common-settings-open').click();assert(!$('pc-settings-page').hidden);$('startup-view').value='home';$('apply-startup').click();assert(!$('pc-home').hidden);pass('APP home switching and common settings flow');
api.openMode('detailed');field('levelMin').value='300';field('levelMax').value='290';submit('search-form');assert($('status').textContent.includes('최소값'));api.showPage('search');assert(!field('scissors').disabled);field('stars').value='0';field('item').value='제네시스';assert.equal(api.readFilters().stars,0);pass('Unified search retains all detailed conditions and explicit zero starforce');
api.openMode('detailed');$('saved-pick').selectedIndex=1;$('delete-condition').click();assert.equal($('saved-pick').options.length,1);pass('Condition deletion through the native-style bar');
api.openMode('detailed');
assert.equal(w.document.querySelectorAll('#equipment-options .section-number').length,1);
assert.deepEqual([...w.document.querySelectorAll('#search-form .section-number')].map(e=>e.textContent),['1','2','3','4','5','6']);
assert.equal(w.document.querySelectorAll('.search-actions>button').length,1);
pass('Options grouped without nested numbering and one full-width search action');
field('stars').value='22';field('stars').focus();const wheel=new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120});field('stars').dispatchEvent(wheel);assert.notEqual(w.document.activeElement,field('stars'));assert.equal(field('stars').value,'22');assert(!wheel.defaultPrevented);
pass('Numeric wheel leaves value unchanged and permits page scrolling');
field('item').value='제네시스';field('item').dispatchEvent(new w.Event('input'));assert.equal(field('item').getAttribute('aria-expanded'),'true');field('item').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));field('item').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));assert.equal(field('item').value,'제네시스 튜너');
field('soul').value='루시드';field('soul').dispatchEvent(new w.Event('input'));w.document.querySelector('#soul-suggestions button').click();assert.equal(field('soul').value,'위대한 루시드');
pass('Equipment and soul suggestions support keyboard and pointer selection');
$('nickname-search').click();assert($('nickname-dialog').open);$('nickname-input').value='없는캐릭터';submit('nickname-form');assert($('nickname-status').textContent.includes('가상 예시에 없어요'));$('nickname-input').value='별빛아델';submit('nickname-form');assert(!$('nickname-dialog').open);assert($('detail-dialog').open);assert($('detail-body').textContent.includes('제네시스 튜너'));$('close-detail').click();
pass('Nickname popup handles unknown names and opens a fictional profile');
assert([...field('potentialFamily0').options].some(o=>o.value==='아이템 드롭률'));assert([...field('additionalFamily0').options].some(o=>o.value==='HP 회복 아이템 및 회복 스킬 효율'));
pass('Potential options use API names');
api.openMode('detailed');$('fill-example').click();field('soulMagic').value='0';field('soulGrade').value='유니크';field('soulPotential0').value='공격력 +3%';field('scrollHp').value='0';field('includeHexaStat').checked=true;submit('search-form');
assert.equal(api.displayedRows().length,2);assert.equal(w.document.querySelectorAll('#results th').length,16);assert($('results').textContent.includes('가상 추정 범위'));assert(!$('result-summary').open);assert($('applied-conditions').textContent.includes('튜너'));assert($('applied-conditions').textContent.includes('HEXA 스탯'));assert(!$('applied-conditions').textContent.includes('exact:'));assert.equal(w.document.querySelectorAll('#result-metrics>div').length,5);
w.document.querySelector('#results [data-detail]').click();assert(!$('result-profile').disabled);$('result-profile').click();assert($('detail-dialog').open);$('close-detail').click();pass('Current full-width result columns, metrics, scope and collapsed summary');
api.showPage('settings');assert($('union-settings').hidden);$('configure-api').click();assert($('api-settings-dialog').open);assert(w.document.querySelector('#api-settings-dialog input').disabled);$('settings-speed').value='fast';$('save-api-settings').click();assert($('speed-state').textContent.includes('고속'));
api.openApp('union');api.showPage('settings');assert(!$('union-settings').hidden);assert($('speed-state').textContent.includes('고속'));$('perfect-only').checked=false;api.showPage('search');$('fill-example').click();api.showPage('settings');$('perfect-only').checked=false;api.showPage('search');submit('union-form');assert.equal($('union-results').querySelectorAll('tbody tr').length,2);pass('Shared settings state, safe API mock and union-specific filtering');

w.close();
for(const name of ['privacy.html','terms.html']){const x=new JSDOM(fs.readFileSync(path.join(root,name),'utf8'),{runScripts:'outside-only'});x.window.eval(fs.readFileSync(path.join(root,'sky/navigation.js'),'utf8'));x.window.eval(fs.readFileSync(path.join(root,'app.js'),'utf8'));x.window.document.querySelector('.menu-toggle').click();assert.equal(x.window.document.querySelector('.menu-toggle').getAttribute('aria-expanded'),'true');x.window.close();}pass('Shared site navigation works on both guide pages');
console.log(JSON.stringify({dom_checks:checks.length,checks,scope:'DOM integration and CSS syntax only. Not browser layout or visual QA.'}));
})().catch(e=>{console.error(e);process.exit(1);});
