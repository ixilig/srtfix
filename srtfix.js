// SRT fixer: renumbers cues, fixes overlaps, extends short cues, wraps long lines. No network, no dependencies.
// Rule: subtitle text is never dropped. Only cues without any text are removed (and counted).
function toMs(t){
  const m=/^(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})$/.exec(t.trim());
  return m?(((+(m[1]||0)*60+ +m[2])*60+ +m[3])*1000+ +m[4].padEnd(3,'0')):null;
}
function fmt(ms){
  ms=Math.max(0,Math.round(ms));
  const p=(n,l=2)=>String(n).padStart(l,'0');
  return `${p(Math.floor(ms/3600000))}:${p(Math.floor(ms%3600000/60000))}:${p(Math.floor(ms%60000/1000))},${p(ms%1000,3)}`;
}
function timing(line){
  const i=line.indexOf('-->');
  if(i<0)return null;
  const s=toMs(line.slice(0,i)),e=toMs(line.slice(i+3).trim().split(/\s+/)[0]);
  return s===null||e===null?null:{s,e};
}
// Reads line by line, so a blank line inside a cue or a missing blank line between cues loses nothing.
function parse(text){
  const lines=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n').map(l=>l.trim());
  const cues=[];let cur=null;
  lines.forEach((l,i)=>{
    const t=timing(l);
    if(t){cur={s:t.s,e:t.e,l:[]};cues.push(cur);return;}
    if(!cur||!l)return;
    // A bare number directly above a timing line is the next cue's index, not text.
    if(/^\d+$/.test(l)&&lines[i+1]!==undefined&&timing(lines[i+1]))return;
    cur.l.push(l);
  });
  return cues.map(c=>({s:c.s,e:c.e,t:join(c.l)}));
}
// Joins broken lines, but keeps each speaker of a dialogue ("- Hi" / "- Hello") on its own line.
function join(lines){
  const out=[];
  for(const l of lines){if(out.length&&!/^[-–—]\s*\S/.test(l))out[out.length-1]+=' '+l;else out.push(l);}
  return out.map(l=>l.replace(/\s+/g,' ')).join('\n');
}
function wrap(t,max){
  return t.split('\n').map(row=>{
    if(row.length<=max)return row;
    const lines=[];let cur='';
    for(const w of row.split(' ')){if(cur&&(cur+' '+w).length>max){lines.push(cur);cur=w;}else cur=cur?cur+' '+w:w;}
    if(cur)lines.push(cur);
    return lines.join('\n');
  }).join('\n');
}
function fix(text,opt={}){
  const max=opt.maxLine||42,minDur=opt.minDur||500;
  const all=parse(text);
  const stats={in:all.length,emptyRemoved:0,merged:0,overlapsFixed:0,shortExtended:0,out:0};
  const cues=[];
  for(const c of all.filter(c=>c.t).sort((a,b)=>a.s-b.s)){
    const p=cues[cues.length-1];
    // Two cues starting within one video frame (40 ms) are shown together instead of flashing one of them.
    if(p&&c.s-p.s<40){p.t+='\n'+c.t;p.e=Math.max(p.e,c.e);stats.merged++;}else cues.push({...c});
  }
  stats.emptyRemoved=all.filter(c=>!c.t).length;
  cues.forEach((c,i)=>{
    const n=cues[i+1];
    if(n&&c.e>n.s){c.e=Math.max(c.s+1,n.s-1);stats.overlapsFixed++;}
    if(c.e-c.s<minDur){
      const e=n?Math.min(c.s+minDur,Math.max(c.e,n.s-1)):c.s+minDur;
      if(e>c.e){c.e=e;stats.shortExtended++;}
    }
  });
  stats.out=cues.length;
  return {text:cues.length?cues.map((c,i)=>`${i+1}\n${fmt(c.s)} --> ${fmt(c.e)}\n${wrap(c.t,max)}`).join('\n\n')+'\n':'',stats};
}
if(typeof module!=='undefined')module.exports={fix,parse,toMs,fmt};
