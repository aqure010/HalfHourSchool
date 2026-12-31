export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Inline text: **bold** and {arabic}
const richAr = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\{([^}]*)\}/g, (_, a) => `<span class="ar${a.length > 24 ? ' long' : ''}" lang="ar">${a}</span>`);
// Courses other than Quranic Arabic use `code` instead of {arabic}.
let plain = false; export const setPlain = v => { plain = v; };
// A language course writes its language in {braces}.
let tongue = null; export const setTongue = t => { tongue = t; }; export const tongueAttr = () => tongue ? ` lang="${tongue.lang}"${tongue.rtl ? ' dir="rtl"' : ''}` : '';
export const isName = w => !!tongue?.names?.includes(w.split(/['’]/)[0]), tongueLang = () => tongue?.lang;
export const bare = s => String(s ?? '').replace(/[`*{}]/g, '');
const richPlain = s => String(s ?? '').split(/(`[^`]+`)/).map((x, i) => i % 2 ? `<code>${esc(x.slice(1, -1))}</code>` : (y => tongue ? y.replace(/\{([^}]*)\}/g, (_, a) => `<span class="fl"${tongueAttr()}>${a}</span>`) : y)(esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'))).join('');
export const rich = s => plain ? richPlain(s) : richAr(s);
// Wraps bare Arabic letters in plain text so they use the Quran font.
export const auto = s => esc(s).replace(/[\u0600-\u06ff]+(?:[ ][\u0600-\u06ff]+)*/g, m => `<span class="ar" lang="ar">${m}</span>`);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
let timer;
export function toast(msg) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.append(d); clearTimeout(timer); timer = setTimeout(() => d.remove(), 4500); }
export const playIcon = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z" fill="currentColor"/></svg>';
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
