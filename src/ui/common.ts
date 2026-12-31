const style = document.createElement('style');
style.textContent = `:root{color-scheme:light dark}body{font:16px system-ui,sans-serif;max-width:30rem;margin:1rem auto;padding:0 1rem 4rem}
button,select,input{font:inherit;padding:.5rem;max-width:100%}.big{font-size:4.5rem}pre{white-space:pre-wrap;font-size:.75rem}
.view{position:relative}video{width:100%;display:block}.guide{position:absolute;left:5%;width:90%;top:35%;height:30%;border:3px solid #2ecc71}
.inspect [data-ui]{outline:1px dashed #e67e22}#info{position:fixed;left:0;right:0;bottom:0;padding:.5rem;background:Canvas;white-space:pre-wrap}`;
document.head.append(style);

const toggle = document.createElement('button');
toggle.textContent = 'Inspect'; toggle.dataset.ui = 'all-inspect-toggle';
const info = document.createElement('div'); info.id = 'info';
document.body.append(toggle, info);
document.addEventListener('click', e => {
  const target = e.target as HTMLElement;
  if (target === toggle) { info.textContent = ''; document.body.classList.toggle('inspect'); return; }
  const el = target.closest<HTMLElement>('[data-ui]');
  if (!el || !document.body.classList.contains('inspect')) return;
  e.preventDefault(); e.stopPropagation();
  info.textContent = `name: ${el.dataset.ui}\nshows: ${el.dataset.shows ?? '-'}\naction: ${el.dataset.action ?? '-'}`;
}, true);

export const $ = <T extends HTMLElement = HTMLElement>(name: string) => document.querySelector(`[data-ui="${name}"]`) as T;
