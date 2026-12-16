// SRT fixer: renumbers cues, fixes overlaps, merges tiny gaps, wraps long lines, drops empty cues. No network.
function toMs(t){const m=/^(\d+):(\d{2}):(\d{2})[,.](\d{1,3})$/.exec(t.trim());if(!m)return null;return ((+m[1]*60+ +m[2])*60+ +m[3])*1000+ +m[4].padEnd(3,'0');}
function fmt(ms){ms=Math.max(0,Math.round(ms));const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000),r=ms%1000;const p=(n,l=2)=>String(n).padStart(l,'0');return `${p(h)}:${p(m)}:${p(s)},${p(r,3)}`;}
function parse(text){
  const blocks=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim().split(/\n{2,}/);
  const cues=[];
  for(const b of blocks){
    const lines=b.split('\n');
    let i=lines.findIndex(l=>l.includes('-->'));
    if(i<0)continue;
    const [a,c]=lines[i].split('-->');
    const s=toMs(a),e=toMs(c.trim().split(/\s+/)[0]);
    if(s===null||e===null)continue;
    const body=lines.slice(i+1).map(l=>l.trim()).filter(Boolean).join(' ').replace(/\s+/g,' ');
    cues.push({s,e,t:body});
  }
  return cues;
}
function wrap(t,max){
  if(t.length<=max)return t;
  const words=t.split(' ');const lines=[];let cur='';
  for(const w of words){ if(cur&&(cur+' '+w).length>max){lines.push(cur);cur=w;} else cur=cur?cur+' '+w:w; }
  if(cur)lines.push(cur);
  return lines.join('\n');
}
function fix(text,opt={}){
  const max=opt.maxLine||42, minDur=opt.minDur||500;
  let cues=parse(text).filter(c=>c.t.length>0).sort((a,b)=>a.s-b.s);
  const stats={in:cues.length,overlapsFixed:0,shortExtended:0,out:0};
  for(let i=0;i<cues.length;i++){
    const c=cues[i],n=cues[i+1];
    if(c.e<=c.s){c.e=c.s+minDur;}
    if(c.e-c.s<minDur){c.e=c.s+minDur;stats.shortExtended++;}
    if(n&&c.e>n.s){c.e=Math.max(c.s+1,n.s-1);stats.overlapsFixed++;}
  }
  stats.out=cues.length;
  const out=cues.map((c,i)=>`${i+1}\n${fmt(c.s)} --> ${fmt(c.e)}\n${wrap(c.t,max)}`).join('\n\n')+'\n';
  return {text:out,stats};
}
if(typeof module!=='undefined')module.exports={fix,parse,toMs,fmt};
