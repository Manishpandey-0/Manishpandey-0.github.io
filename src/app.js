import {build,grow} from './final.js';
// Entry point. Every page keeps the colour of the door that opens it: [background, ink, accent].
const C={home:['#173f3a','#f3ead6','#f2a65a'],work:['#f8f3e7','#173f3a','#ad3f20'],experience:['#fffdf8','#173f3a','#b04325'],skills:['#dfeaee','#15303f','#a83c1f'],services:['#efcc78','#33260a','#7d2b14'],contact:['#1c3148','#fff6ea','#ffb98a']};
const d=(h,a,b,c)=>[C[h][0],C[h][1],a,b,c];
build({C,trans:grow(C),vars:'--bg:#f8f3e7;--ink:#173f3a;--acc:#ad3f20;--on:#fff;--card:#fffdf8;--mute:#4a635c;--line:#ddd5c1;--tag:#ece4d0;--wd:600;--rad:12px;--sq:#173f3a',
doors:[d('work','#cf5530','#4c9184','#efb94b'),['#f1c3a9','#3b1a12','#b8482a','#4c9184','#efb94b'],d('skills','#cf5530','#4f8aa8','#efb94b'),d('services','#b8482a','#2c6d66','#fff6df'),d('contact','#ffb98a','#7ea6c4','#fff6ea')],
pal:[['#dcebe4','#173f3a','#cf5530','#4c9184','#efb94b'],['#f6cdb6','#3b1a12','#b8482a','#2c6d66','#fff3e0'],['#d5e3ea','#15303f','#cf5530','#4f8aa8','#efb94b'],['#173f3a','#e9dfc6','#f2a65a','#5fa294','#f3ead6'],['#efcc78','#33260a','#b8482a','#2c6d66','#fff6df']],
slab:['#efb94b','#5fa294','#e98a5f','#6fa7bf','#b8482a','#f1c3a9'],css:`body{font-family:"Red Hat Display",sans-serif}.slab{--sk:#15303f}.slab .art{--p:#ffffffc4;--k:#15303f;--a:#cf5530;--b:#4c9184;--c:#efb94b}.sv__r{--rb:#173f3a;--rk:#fff6df}.sv__r .btn.btn{background:#f2a65a;color:#173f3a}`});
