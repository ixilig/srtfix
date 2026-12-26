const assert=require('assert');const {fix,parse,toMs,fmt}=require('./srtfix.js');
assert.strictEqual(toMs('00:00:01,5'),1500);assert.strictEqual(fmt(3661001),'01:01:01,001');
// overlap + wrong numbering + CRLF + BOM + empty cue + dot ms
const inp='\uFEFF5\r\n00:00:01,000 --> 00:00:04,000\r\nHello there\r\n\r\n9\r\n00:00:03.000 --> 00:00:05,000\r\nSecond cue\r\n\r\n12\r\n00:00:06,000 --> 00:00:07,000\r\n\r\n';
let r=fix(inp);
assert.strictEqual(r.text,'1\n00:00:01,000 --> 00:00:02,999\nHello there\n\n2\n00:00:03,000 --> 00:00:05,000\nSecond cue\n');
assert.strictEqual(r.stats.overlapsFixed,1);
// long line wraps without losing a word
const long='This is a very long subtitle line that definitely needs to be wrapped across multiple lines for readability okay';
r=fix('1\n00:00:00,000 --> 00:00:05,000\n'+long+'\n');
const body=r.text.split('\n').slice(2,-1);
assert.ok(body.every(l=>l.length<=42),body.join('|'));
assert.strictEqual(body.join(' '),long);
// multi-line cue joined then rewrapped, order sorted, zero duration fixed
r=fix('2\n00:00:05,000 --> 00:00:05,000\nB line\nsecond\n\n1\n00:00:01,000 --> 00:00:02,000\nA\n');
assert.ok(r.text.startsWith('1\n00:00:01,000 --> 00:00:02,000\nA\n\n2\n00:00:05,000 --> 00:00:05,500\nB line second'));
// garbage input yields no cues, no crash
assert.strictEqual(fix('hello').stats.out,0);

// --- cases that used to lose or damage text ---
const two='\n2\n00:00:04,000 --> 00:00:05,000\nB\n';
// blank line inside a cue
r=fix('1\n00:00:01,000 --> 00:00:03,000\nfirst\n\nsecond part\n'+two);
assert.ok(r.text.includes('first second part'));assert.strictEqual(r.stats.out,2);
// no blank line, or a line with only spaces, between cues
for(const gap of ['','\n \t']){r=fix('1\n00:00:01,000 --> 00:00:03,000\nA'+gap+two);
  assert.strictEqual(r.text,'1\n00:00:01,000 --> 00:00:03,000\nA\n\n2\n00:00:04,000 --> 00:00:05,000\nB\n');}
// dialogue keeps one speaker per line
assert.ok(fix('1\n00:00:01,000 --> 00:00:03,000\n- Hi\n- Hello\n').text.includes('- Hi\n- Hello'));
// text that is only a number is kept
assert.ok(fix('1\n00:00:01,000 --> 00:00:03,000\n1984\n').text.endsWith('\n1984\n'));
// same start time: both texts stay readable
r=fix('1\n00:00:01,000 --> 00:00:03,000\nA\n\n2\n00:00:01,000 --> 00:00:02,000\nB\n');
assert.strictEqual(r.text,'1\n00:00:01,000 --> 00:00:03,000\nA\nB\n');assert.strictEqual(r.stats.merged,1);
// WebVTT short timestamps, empty cue count, empty input
assert.ok(fix('WEBVTT\n\n00:01.000 --> 00:03.000\nA\n').text.startsWith('1\n00:00:01,000 --> 00:00:03,000\nA'));
assert.strictEqual(fix(inp).stats.emptyRemoved,1);assert.strictEqual(fix('').text,'');
// running the tool twice changes nothing
const once=fix(inp+'\n7\n00:00:09,000 --> 00:00:09,100\n'+long).text;assert.strictEqual(fix(once).text,once);
// 300 random messy files: every word survives, cues are ordered and never overlap
let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)%2147483648)%n;
for(let k=0;k<300;k++){let s='',words=[];for(let i=0;i<12;i++){const a=rnd(20000),w=['w'+k+'_'+i,'x'+i];words.push(...w);
  s+=`${rnd(99)}${rnd(2)?'\r\n':'\n'}${fmt(a)} --> ${fmt(a+rnd(4000))}\n${w[0]}${['\n','\n\n',' '][rnd(3)]}${w[1]}\n${rnd(2)?'\n':''}`;}
  const t=fix(s).text;for(const w of words)assert.ok(t.split(/\s+/).includes(w),w);
  const c=parse(t);for(let i=1;i<c.length;i++)assert.ok(c[i].s>=c[i-1].e&&c[i-1].e>c[i-1].s);}
console.log('ALL PASS');
