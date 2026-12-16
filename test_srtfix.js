const assert=require('assert');const {fix,toMs,fmt}=require('./srtfix.js');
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
console.log('ALL PASS');
