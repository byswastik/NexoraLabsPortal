/**
 * Sounds a game links on other sites. Nothing from outside loads in a game's frame, so such a game was
 * silent. Its links mostly say what the sound is for (coin.mp3, explosion.wav), and a sound of that kind
 * is made here on the spot: a coin that rings, a jump that goes up, a soft tune where music was meant.
 * The page tells the maker, see NEXORA_CARTRIDGE_SOUNDS in portal/pages/CartridgePlay.js.
 */
import { apartFromData } from '../../shared/apart.js';

const SOUND_FILE = String.raw`\.(?:mp3|ogg|wav|m4a|aac|flac|webm)(?=[?#]|$)`;

/** What a sound is for, by the words in its address. The first that fits wins; the rest is a short blip. */
const KINDS = String.raw`[
['tune',/(?:^|[^a-z])(?:music|bgm|theme|soundtrack|ambien|loop|background|song|melody|menu[-_]?track|lofi|chiptune)/],
['win',/(?:^|[^a-z])(?:win(?!g|d)|victor|success|level[-_ ]?(?:up|complete)|complete|fanfare|achiev|cheer|applause|yay|tada)/],
['lose',/(?:^|[^a-z])(?:lose|lost|fail|game[-_ ]?over|death|die|dead|wrong|error|buzz|sad)/],
['boom',/(?:^|[^a-z])(?:explo|boom|blast|bomb|crash|destroy|thunder|smash)/],
['shot',/(?:^|[^a-z])(?:shoot|shot|laser|gun|fire|pew|blaster|missile|cannon|arrow|whoosh|swoosh|swish|throw|slash|sword)/],
['hit',/(?:^|[^a-z])(?:hit|hurt|damage|punch|kick|impact|thud|collision|bump|break|brick)/],
['jump',/(?:^|[^a-z])(?:jump|hop|bounce|boing|flap|wing|fly|spring)/],
['coin',/(?:^|[^a-z])(?:coin|collect|pick|bonus|point|score|gem|star|ding|bell|chime|power|heal|eat|munch|bite|correct|match)/],
['tap',/(?:^|[^a-z])(?:click|tap|button|select|press|key|tick|pop|move|step|foot|place|drop|flip|card|switch|ui|menu)/]]`;

const SCRIPT = `(function(){
var FILE=/${SOUND_FILE}/i,KINDS=${KINDS};
var HINTS=__HINTS__,made={},heard=[],timer=0,RATE=22050;
function words(t){return t.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();}
function kindOf(url){var tries=[words(url.replace(/[?#].*$/,'').replace(/^(?:https?:)?\\/\\/[^\\/]*/,'')),words(HINTS[url]||'')];for(var n=0;n<2;n++)for(var i=0;i<KINDS.length;i++)if(KINDS[i][1].test(tries[n]))return KINDS[i][0];return 'blip';}
function tone(out,from,length,f0,f1,loud,shape){var n=Math.floor(length*RATE),at=Math.floor(from*RATE),turn=0;for(var i=0;i<n&&at+i<out.length;i++){var p=i/n,f=f0*Math.pow(f1/f0,p);turn+=f/RATE;var x=turn%1;var v=shape==='saw'?2*x-1:shape==='square'?(x<.5?.7:-.7):shape==='soft'?Math.sin(turn*6.2832)+.25*Math.sin(turn*12.566):Math.sin(turn*6.2832);out[at+i]+=v*loud*Math.min(1,i/90)*Math.pow(1-p,1.6);}}
function noise(out,from,length,loud,dull){var n=Math.floor(length*RATE),at=Math.floor(from*RATE),last=0,seed=7;for(var i=0;i<n&&at+i<out.length;i++){seed=(seed*16807)%2147483647;var p=i/n;last+=(seed/1073741823.5-1-last)*(1-(dull+(1-dull)*p*.9));out[at+i]+=last*loud*Math.pow(1-p,2);}}
function draw(kind){var long={tune:9.6,win:.9,lose:.9,boom:.9,shot:.25,hit:.22,jump:.24,coin:.38,tap:.06,blip:.12}[kind],out=new Float32Array(Math.floor(long*RATE)),i;
if(kind==='coin'){tone(out,0,.09,988,988,.4,'square');tone(out,.08,.3,1319,1319,.4,'square');}
if(kind==='jump')tone(out,0,.24,280,760,.45,'square');
if(kind==='shot')tone(out,0,.25,980,140,.4,'saw');
if(kind==='tap')tone(out,0,.06,720,520,.5,'soft');
if(kind==='blip')tone(out,0,.12,520,660,.4,'soft');
if(kind==='hit'){noise(out,0,.2,.7,.6);tone(out,0,.18,190,70,.42,'sine');}
if(kind==='boom'){noise(out,0,.9,1.3,.86);tone(out,0,.7,120,36,.45,'sine');}
if(kind==='win')[523,659,784,1047].forEach(function(f,n){tone(out,n*.13,n===3?.5:.2,f,f,.34,'square');});
if(kind==='lose')[392,330,262,196].forEach(function(f,n){tone(out,n*.17,n===3?.4:.22,f,f*.97,.36,'soft');});
if(kind==='tune'){var bars=[[220,262,330],[175,220,262],[262,330,392],[196,247,294]];for(i=0;i<32;i++){var bar=bars[Math.floor(i/8)],f=bar[[0,1,2,1,0,2,1,2][i%8]];tone(out,i*.3,.55,f*2,f*2,.09,'soft');if(i%8===0)tone(out,i*.3,2.2,f/2,f/2,.2,'sine');}}
return out;}
function wave(kind){if(made[kind])return made[kind];var s=draw(kind),bytes=new Uint8Array(44+s.length*2),v=new DataView(bytes.buffer),put=function(at,t){for(var i=0;i<t.length;i++)bytes[at+i]=t.charCodeAt(i);};
put(0,'RIFF');v.setUint32(4,36+s.length*2,true);put(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,s.length*2,true);
for(var i=0;i<s.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,s[i]))*32000,true);
var text='';for(i=0;i<bytes.length;i+=8192)text+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return made[kind]='data:audio/wav;base64,'+btoa(text);}
function ours(url){var u=String(url);if(!/^(?:https?:)?\\/\\//i.test(u)||!FILE.test(u))return null;
if(heard.indexOf(u)<0&&heard.length<8)heard.push(u.slice(0,200));clearTimeout(timer);timer=setTimeout(function(){try{parent.postMessage({type:'NEXORA_CARTRIDGE_SOUNDS',payload:{urls:heard}},'*');}catch(e){}},700);
return wave(kindOf(u));}
window.__nexoraSound=ours;
// A blip that is to go on for ever was meant to be music
var turn=Object.getOwnPropertyDescriptor(window.HTMLMediaElement.prototype,'loop');if(turn&&turn.set)Object.defineProperty(window.HTMLMediaElement.prototype,'loop',{configurable:true,enumerable:turn.enumerable,get:turn.get,set:function(v){turn.set.call(this,v);if(v&&made.blip&&this.src===made.blip)this.src=wave('tune');}});
[window.HTMLMediaElement,window.HTMLSourceElement].forEach(function(C){var d=C&&Object.getOwnPropertyDescriptor(C.prototype,'src');if(d&&d.set)Object.defineProperty(C.prototype,'src',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,this.localName==='video'?v:ours(v)||v);}});});
var attr=Element.prototype.setAttribute;Element.prototype.setAttribute=function(k,v){return attr.call(this,k,/^src$/i.test(k)&&/^(?:audio|source)$/i.test(this.localName)?ours(v)||v:v);};
var Sound=window.Audio;if(Sound){window.Audio=function Audio(u){var a=u===undefined?new Sound():new Sound(ours(u)||u);return a;};window.Audio.prototype=Sound.prototype;}
var get=window.fetch;if(get)window.fetch=function(what,how){var u=typeof what==='string'||what instanceof URL?String(what):what&&what.url||'';var o=ours(u);return o?get.call(window,o):get.call(window,what,how);};
var open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var a=[].slice.call(arguments);a[1]=ours(a[1])||a[1];return open.apply(this,a);};
// Sounds that stand in the page itself
function mend(root){var all=root.querySelectorAll?root.querySelectorAll('audio[src],audio source[src]'):[];for(var i=0;i<all.length;i++){var o=ours(all[i].getAttribute('src'));if(o){attr.call(all[i],'src',o);attr.call(all[i],'type','audio/wav');var a=all[i].closest('audio');if(a)a.load();}}}
document.addEventListener('DOMContentLoaded',function(){mend(document);});
})();`;

/** The script for a game that links sounds on other sites, or ''. The code around a link says what it is for. */
export function ownSounds(page) {
  const html = apartFromData(page).thin;
  if (!/\.(?:mp3|ogg|wav|m4a|aac|flac)\b/i.test(html) || !/(?:https?:)?\/\/[^"'`\s<>]+\.(?:mp3|ogg|wav|m4a|aac|flac)\b|setBaseURL|setPath/i.test(html)) return '';
  const hints = {};
  for (const m of html.matchAll(/([^\n"'`]{0,60})["'`](https?:\/\/[^"'`\s<>]+\.(?:mp3|ogg|wav|m4a|aac|flac)(?:[?#][^"'`\s<>]*)?)["'`]/gi)) hints[m[2]] ||= m[1].split(/[;,{}<>]/).pop().replace(/[^\w -]+/g, ' ').trim();
  return `<script>\n${SCRIPT.replace('__HINTS__', () => JSON.stringify(hints).replace(/</g, '\\u003c'))}\n</script>`;
}
