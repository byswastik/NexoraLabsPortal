/**
 * What some AI tools put into the page a game runs in: Claude's saves for artifacts, Websim's room,
 * GitHub Spark's drawer, Gemini's settings for Firebase. The tool's own page has them and a game taken
 * from there leans on them, so here it gets the same calls, answered from the player's own browser.
 * Only what the code of the game names is written in, before the game's first line.
 */

const DRAWER = `var get=function(k){try{var v=localStorage.getItem(SPACE+k);return v===null?undefined:JSON.parse(v);}catch(e){return undefined;}};
var set=function(k,v){localStorage.setItem(SPACE+k,JSON.stringify(v===undefined?null:v));};
var del=function(k){localStorage.removeItem(SPACE+k);};
var names=function(start){var out=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf(SPACE+(start||""))===0)out.push(k.slice(SPACE.length));}return out.sort();};`;

const KITS = [
  // Claude: await window.storage.get('best') gives { key, value, shared }, or nothing when there is none
  [/\bwindow\s*\.\s*storage\b|\bstorage\s*\.\s*(?:get|set|list)\s*\(\s*["'`][^)]*,\s*(?:true|false)\s*\)/, `if(!window.storage){var SPACE="artifact:";${DRAWER}
var own=function(k,all){return(all?"all:":"me:")+k;};
window.storage={get:function(k,all){return new Promise(function(ok){var v=get(own(k,all));ok(v===undefined?null:{key:k,value:v,shared:!!all});});},
set:function(k,v,all){return new Promise(function(ok){var text=typeof v==="string"?v:JSON.stringify(v);set(own(k,all),text);ok({key:k,value:text,shared:!!all});});},
delete:function(k,all){return new Promise(function(ok){del(own(k,all));ok({key:k,deleted:true,shared:!!all});});},
list:function(start,all){return new Promise(function(ok){var p=own("",all);ok({keys:names(p+(start||"")).map(function(k){return k.slice(p.length);}),prefix:start,shared:!!all});});}};}`],

  // Gemini's canvas
  [/__firebase_config|__app_id|__initial_auth_token/, 'if(window.__firebase_config===undefined)window.__firebase_config="{}";if(window.__app_id===undefined)window.__app_id="default-app-id";if(window.__initial_auth_token===undefined)window.__initial_auth_token="";'],

  // GitHub Spark
  [/\bspark\s*\.\s*(?:kv|llm|llmPrompt|user)\b/, `if(!window.spark){var SPACE="spark:";${DRAWER}
var no=function(){return Promise.reject(new Error("This game has no AI service here"));};
window.spark={kv:{get:function(k){return Promise.resolve(get(k));},set:function(k,v){set(k,v);return Promise.resolve();},delete:function(k){del(k);return Promise.resolve();},keys:function(){return Promise.resolve(names());}},llm:no,
llmPrompt:function(t){var a=arguments,s=t[0];for(var i=1;i<t.length;i++)s+=a[i]+t[i];return s;},user:function(){return Promise.resolve({login:"player",id:1,avatarUrl:"",email:"",isOwner:false});}};}`],

  // Websim: a room with one player in it, and lists that stay in this browser
  [/\bWebsimSocket\b|\bwebsim\s*\.\s*\w/, `if(!window.WebsimSocket){var SPACE="websim:";${DRAWER}
var face="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ffb347"/><circle cx="5" cy="4" r="2" fill="#fff"/><path d="M1 10a4 4 0 0 1 8 0" fill="#fff"/></svg>');
var me={id:"player-1",username:"player",avatarUrl:face,avatar_url:face,description:""};
var no=function(){return Promise.reject(new Error("This game has no AI service here"));};
var id=function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);};
var lists={};var list=function(n){if(lists[n])return lists[n];var rows=get(n)||[],heard=[];
var view=function(want){var last=null,from=null;var pick=function(){if(from!==rows){from=rows;last=want?rows.filter(function(r){for(var k in want)if(r[k]!==want[k])return false;return true;}):rows;}return last;};
return{getList:pick,subscribe:function(f){var g=function(){f(pick());};heard.push(g);setTimeout(g,0);return function(){heard=heard.filter(function(x){return x!==g;});};},filter:function(w){return view(Object.assign({},want||{},w));}};};
var put=function(next){rows=next;set(n,rows.slice(0,500));heard.slice().forEach(function(f){f();});};
var c=view(null);c.create=function(d){var r=Object.assign({},d,{id:d&&d.id||id(),username:me.username,created_at:new Date().toISOString()});put([r].concat(rows));return Promise.resolve(r);};
c.update=function(i,d){var out=null;put(rows.map(function(r){return r.id===i?out=Object.assign({},r,d):r;}));return Promise.resolve(out);};
c.upsert=function(d){return d.id&&rows.some(function(r){return r.id===d.id;})?c.update(d.id,d):c.create(d);};c.delete=function(i){put(rows.filter(function(r){return r.id!==i;}));return Promise.resolve();};return lists[n]=c;};
window.WebsimSocket=function(){var room=this,mind={p:[],s:[],r:[]};room.clientId=me.id;room.peers={};room.peers[me.id]=me;room.presence={};room.presence[me.id]={};room.roomState={};room.onmessage=null;room.party={client:me,peers:room.peers};
var say=function(k,v){mind[k].slice().forEach(function(f){f(v);});};var hear=function(k,now){return function(f){mind[k].push(f);if(now)setTimeout(function(){f(now());},0);return function(){mind[k]=mind[k].filter(function(x){return x!==f;});};};};
var mix=function(a,b){var o=Object.assign({},a);for(var k in b)if(b[k]===null)delete o[k];else o[k]=b[k]&&typeof b[k]==="object"&&!Array.isArray(b[k])&&o[k]&&typeof o[k]==="object"?mix(o[k],b[k]):b[k];return o;};
room.initialize=function(){return Promise.resolve();};room.updatePresence=function(d){room.presence=Object.assign({},room.presence);room.presence[me.id]=Object.assign({},room.presence[me.id],d);say("p",room.presence);};
room.updateRoomState=function(d){room.roomState=mix(room.roomState,d);say("s",room.roomState);};room.requestPresenceUpdate=function(to,d){if(to===me.id)say("r",d);};
room.subscribePresence=hear("p",function(){return room.presence;});room.subscribeRoomState=hear("s",function(){return room.roomState;});room.subscribePresenceUpdateRequests=function(f){return hear("r")(function(d){f(d,me.id);});};
room.send=function(d){if(d&&d.echo===false)return;setTimeout(function(){if(room.onmessage)room.onmessage({data:Object.assign({clientId:me.id,username:me.username},d)});},0);};room.collection=list;room.close=function(){};};
window.websim=window.websim||{getCurrentUser:function(){return Promise.resolve(me);},getUser:function(){return Promise.resolve(me);},getCreatedBy:function(){return Promise.resolve(me);},getCreator:function(){return Promise.resolve(me);},getCurrentProject:function(){return Promise.resolve({id:"game",title:document.title,owner:me});},
chat:{completions:{create:no}},textToSpeech:no,imageGen:function(o){var w=o&&o.width||512,h=o&&o.height||512;return Promise.resolve({url:"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="#3b4252"/><circle cx="50%" cy="50%" r="22%" fill="#88a0c0"/></svg>')});},
upload:function(f){return new Promise(function(ok,bad){var r=new FileReader();r.onload=function(){ok(r.result);};r.onerror=bad;r.readAsDataURL(f);});}};}`],

  // Trickle's tables
  [/\btrickle(?:Create|List|Get|Update|Delete)Objects?\b|\binvokeAIAgent\b/, `if(!window.trickleCreateObject){var SPACE="trickle:";${DRAWER}
var all=function(t){return get(t)||[];};var later=function(f){return function(){var a=arguments;return new Promise(function(ok,bad){try{ok(f.apply(null,a));}catch(e){bad(e);}});};};
var find=function(t,i){var r=all(t).filter(function(x){return x.objectId===i;})[0];if(!r)throw new Error("Object not found");return r;};
window.trickleCreateObject=later(function(t,d){var now=new Date().toISOString(),r={objectId:Date.now().toString(36)+Math.random().toString(36).slice(2,8),objectType:t,objectData:d,createdAt:now,updatedAt:now};set(t,all(t).concat([r]).slice(-500));return r;});
window.trickleListObjects=later(function(t,n,down){var rows=all(t);if(down)rows=rows.slice().reverse();return{items:rows.slice(0,n||100),nextPageToken:undefined};});window.trickleGetObject=later(find);
window.trickleUpdateObject=later(function(t,i,d){var r=find(t,i);r=Object.assign({},r,{objectData:Object.assign({},r.objectData,d),updatedAt:new Date().toISOString()});set(t,all(t).map(function(x){return x.objectId===i?r:x;}));return r;});
window.trickleDeleteObject=later(function(t,i){set(t,all(t).filter(function(x){return x.objectId!==i;}));});window.invokeAIAgent=function(){return Promise.reject(new Error("This game has no AI service here"));};}`],

  // Poe's canvas can ask its bots; here there are none
  [/\bwindow\s*\.\s*Poe\b/, 'if(!window.Poe){var no=function(){return Promise.reject(new Error("This game has no AI service here"));};window.Poe={registerHandler:function(){return "";},sendUserMessage:no,stream:no,call:no,getTriggerMessage:function(){return Promise.resolve(null);}};}']
];

/** The kits a game asks for, as one script for the top of its page, or ''. */
export function makerKits(html) {
  const wanted = KITS.filter(([asks]) => asks.test(html)).map(([, code]) => `(function(){${code}\n})();`);
  return wanted.length ? `<script>\n${wanted.join('\n')}\n</script>` : '';
}
