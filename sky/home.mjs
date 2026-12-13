const demo=document.querySelector('.inline-demo');
demo.ontoggle=()=>{
 const frame=demo.querySelector('iframe');
 if(demo.open&&!frame)demo.append(demo.querySelector('template').content.cloneNode(true));
};

// The mobile section starts at the disclosure button just above its content.
const homeLink = document.querySelector('#main-nav a[href="index.html"]');
const featuresLink = document.querySelector('#main-nav a[href="#features"]');
const features = document.querySelector('#features');
const header = document.querySelector('#site-header');
const download = document.querySelector('#download');
const homeTitle = document.title;
function highlightSection() {
  const section = features.getBoundingClientRect();
  const toggle = features.previousElementSibling;
  const start = toggle?.matches('.fold-key') && toggle.offsetHeight
    ? toggle.getBoundingClientRect().top : section.top;
  const edge = header.getBoundingClientRect().bottom + 105;
  const selected = section.height > 0 && start <= edge && section.bottom > edge;
  const box = download.getBoundingClientRect();
  const title = selected ? '주요 기능 | 메이플툴즈'
    : box.top <= edge && box.bottom > edge ? '다운로드 | 메이플툴즈' : homeTitle;
  if (document.title !== title) document.title = title;
  if (selected === featuresLink.hasAttribute('aria-current')) return;
  (selected ? homeLink : featuresLink).removeAttribute('aria-current');
  (selected ? featuresLink : homeLink).setAttribute('aria-current', selected ? 'location' : 'page');
}
window.addEventListener('scroll', highlightSection, {passive:true});
window.addEventListener('resize', highlightSection);
window.addEventListener('pageshow', highlightSection);
if ('ResizeObserver' in window) new ResizeObserver(highlightSection).observe(features);
highlightSection();
