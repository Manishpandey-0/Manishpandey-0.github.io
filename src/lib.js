// Helpers, base styles and page setup.
export const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
export function rng(s=7){return()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296))}
export const MAIL='manishpandey0000012@gmail.com';
const base=`*{box-sizing:border-box}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}body,h1,h2,h3,p,ol,ul,dl,dd,figure{margin:0;padding:0}ol,ul{list-style:none}a{color:inherit}button,input{font:inherit;color:inherit}img,canvas,svg{display:block;max-width:100%}body{-webkit-font-smoothing:antialiased;line-height:1.5;overflow-x:clip}h1,h2,h3{line-height:1.05;text-wrap:balance;font-weight:inherit}#gl{position:fixed;inset:0;width:100%;height:100%;z-index:-1}
.nav{display:flex;justify-content:space-between;align-items:center;gap:24px;padding:20px var(--g,48px);position:absolute;inset:0 0 auto;z-index:20}.nav a{text-decoration:none;padding:10px 0;display:inline-block}.nav nav{display:flex;gap:28px}.nav nav a:hover{text-decoration:underline;text-underline-offset:5px}
.sec{padding:clamp(72px,10vw,150px) var(--g,48px)}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 26px;text-decoration:none;border:0;cursor:pointer;transition:transform .2s,background-color .2s,color .2s}.btn:hover{transform:translateY(-2px)}.btn:active{transform:none}.contact{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-top:36px}.contact p{display:flex;gap:20px;padding:0 8px}.contact p a{padding:10px 0}.foot{margin-top:64px;font-size:14px;opacity:.75;max-width:60ch}.nums b{display:block}
:focus-visible{outline:3px solid currentColor;outline-offset:3px}.js [data-in]{opacity:0;transform:translateY(24px);transition:opacity .7s calc(var(--i,0)*70ms),transform .9s cubic-bezier(.16,1,.3,1) calc(var(--i,0)*70ms)}.js [data-in].in{opacity:1;transform:none}
@media(max-width:800px){:root{--g:20px!important}.nav nav{gap:14px;font-size:14px}.nav nav a:nth-child(2){display:none}}@media(max-width:480px){.nav nav a:not(:last-child){display:none}.contact .btn{width:100%}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.js [data-in]{opacity:1;transform:none;transition:none}.btn{transition:none}}`;
export function page({css,html}){
 const s=document.createElement('style');s.textContent=base+css;document.head.append(s);
 document.body.innerHTML=html;
 $$('[data-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(MAIL);b.textContent='Copied'}catch{b.textContent=MAIL}});
}
