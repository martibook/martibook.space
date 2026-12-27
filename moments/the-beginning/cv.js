// The sheet of paper on the table: Marti's CV as one long page of real text.
// The words are never kept in the code. They come from the file the published PDF is printed from, so a change there shows
// here a few minutes later. cv.md next to this file is a copy, for when that file cannot be reached.
const SOURCE='https://raw.githubusercontent.com/martibook/martibook.github.io/marti/_cv/cv.md';
const FONT='https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400;1,600&display=swap';
const LOOK=`
.cv{box-sizing:border-box;background:#fff;color:#1a1a1a;font:400 14.6px/1.36 "Source Sans 3","Helvetica Neue",Arial,sans-serif;text-align:left;overflow-wrap:break-word;user-select:text;-webkit-user-select:text;-webkit-text-size-adjust:100%}
.cv a{color:inherit;text-decoration:none}
.cv header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:4px 16px;margin-bottom:8px}
.cv .who{margin-left:auto;text-align:right}
.cv .now{margin:0;line-height:1.3}.cv .now b{display:block;font-size:1.25em;font-weight:600}.cv .now span{color:#5f5f5f}
.cv h1{margin:0;font-size:2em;line-height:1.32;font-weight:400;letter-spacing:.01em}
.cv .mail{margin:2px 0 0;font-size:.85em;font-weight:600}
.cv h2{margin:20px 0 6px;padding-bottom:2px;border-bottom:1.5px solid #1a1a1a;font-size:1.25em;font-weight:700}
.cv h3{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin:9px 0 0;font-size:1em;font-weight:700}
.cv h3 em{font-weight:400}.cv h3 .date{flex-shrink:0;font-size:.85em;font-weight:400;font-style:italic;color:#5f5f5f}
.cv h3+p{margin:0;font-size:.9em;color:#5f5f5f}
.cv p{margin:6px 0}.cv ul{margin:2px 0 0;padding-left:1.2em}.cv li{margin:1px 0}`;

// the same small changes the printing makes to plain signs: curly quotes, dashes, dots
const signs=s=>s.replace(/\.\.\./g,'\u2026').replace(/---/g,'\u2014').replace(/--/g,'\u2013')
  .replace(/(^|[\s(\[\u2013\u2014])"/g,'$1\u201c').replace(/"/g,'\u201d').replace(/(^|[\s(\[\u2013\u2014\u201c])'/g,'$1\u2018').replace(/'/g,'\u2019');
const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids);return e};
// **bold**, *italic* and [links](https://...), always as text, never as markup
function words(s){
  const out=[],re=/\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:[^)\s]+|mailto:[^)\s]+)\)/g;let at=0,m;
  while(m=re.exec(s)){out.push(signs(s.slice(at,m.index)));at=re.lastIndex;
    if(m[1])out.push(el('strong','',...words(m[1])));else if(m[2])out.push(el('em','',...words(m[2])));else out.push(link(m[4],...words(m[3])))}
  out.push(signs(s.slice(at)));return out;
}
const link=(to,...kids)=>{const a=el('a','',...kids);a.href=to;if(to.startsWith('http')){a.target='_blank';a.rel='noopener'}return a};

export function sheet(text){
  const m=/^---\n([\s\S]*?)\n---\n/.exec(text=text.replace(/\r/g,'')),me={};if(!m)throw new Error('cv: no heading');
  for(const l of m[1].split('\n')){const k=/^(\w+):\s*(.*?)\s*$/.exec(l);if(k)me[k[1]]=k[2].replace(/^(["'])(.*)\1$/,'$2')}
  if(!me.full_name)throw new Error('cv: no name');
  const page=el('article','cv'),head=el('header');page.lang='en';page.append(head);
  if(me.current_role)head.append(el('p','now',el('b','',me.current_role),el('span','',me.current_place||'')));
  const mail=el('p','mail',link('mailto:'+me.email,me.email));if(me.website)mail.append(' | ',link('https://'+me.website,me.website));
  head.append(el('div','who',el('h1','',me.full_name),mail));
  let list=null,para=null;
  const close=()=>{list=para=null};
  for(const raw of text.slice(m[0].length).replace(/<!--[\s\S]*?-->/g,'').split('\n')){
    const l=raw.trim();let k;
    if(!l)close();
    else if(k=/^### (.*)$/.exec(l)){close();const i=k[1].lastIndexOf(' | '),h=el('h3','',el('span','',...words(i<0?k[1]:k[1].slice(0,i))));if(i>=0)h.append(' ',el('span','date',signs(k[1].slice(i+3))));page.append(h)}
    else if(k=/^##? (.*)$/.exec(l)){close();page.append(el('h2','',...words(k[1])))}
    else if(k=/^[-*] (.*)$/.exec(l)){para=null;if(!list)page.append(list=el('ul'));list.append(el('li','',...words(k[1])))}
    else if(list)list.lastChild.append(' ',...words(l));
    else if(para)para.append(' ',...words(l));
    else page.append(para=el('p','',...words(l)));
  }
  return page;
}
export async function loadCv(){
  if(!document.getElementById('cv-look')){
    const f=el('link');f.rel='stylesheet';f.href=FONT;const s=el('style','',LOOK);s.id='cv-look';document.head.append(f,s)}
  const get=async(url,ms)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error(r.status);return sheet(await r.text())}finally{clearTimeout(t)}};
  try{return await get(SOURCE,5000)}catch{return get(new URL('cv.md',import.meta.url),20000)}
}
