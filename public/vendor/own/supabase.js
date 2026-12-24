/** Written by scripts/vendor-bundles.js: NexoraPlay's own stand-in for Supabase, see portal/creator/buildShims.js. */
globalThis.supabase = (function () { var exports = {};
const store=(space)=>{const key=(t)=>space+t,mem={};
const read=(t)=>{if(mem[t])return mem[t];let rows=[];try{rows=JSON.parse(localStorage.getItem(key(t))||"[]");}catch(e){}return mem[t]=Array.isArray(rows)?rows:[];};
const write=(t,rows)=>{mem[t]=rows.slice(-2000);try{localStorage.setItem(key(t),JSON.stringify(mem[t]));}catch(e){}};
return{read,write};};
const newId=()=>globalThis.crypto&&crypto.randomUUID?crypto.randomUUID():"id-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const less=(a,b)=>a===b?0:a===null||a===undefined?1:b===null||b===undefined?-1:a<b?-1:1;

const db=store("supabase:"),listeners=new Set();
const tell=(event,table,row,old)=>{for(const l of listeners)if((!l.table||l.table===table)&&(l.event==="*"||l.event===event))setTimeout(()=>l.run({eventType:event,schema:"public",table,new:row||{},old:old||{},commit_timestamp:new Date().toISOString()}),0);};
const at=(row,name)=>String(name).split(/->>?/).reduce((v,k)=>(v===null||v===undefined?v:v[k]),row);
const like=(v,p,i)=>new RegExp("^"+String(p).replace(/[.*+?^$()|[\]\\{}]/g,"\\$&").replace(/%/g,".*").replace(/_/g,".")+"$",i?"i":"").test(String(v??""));
const TESTS={eq:(a,b)=>a===b||String(a)===String(b),neq:(a,b)=>String(a)!==String(b),gt:(a,b)=>a>b,gte:(a,b)=>a>=b,lt:(a,b)=>a<b,lte:(a,b)=>a<=b,is:(a,b)=>(a??null)===b,in:(a,b)=>b.some((x)=>String(x)===String(a)),like:(a,b)=>like(a,b),ilike:(a,b)=>like(a,b,true),
contains:(a,b)=>Array.isArray(a)?[].concat(b).every((x)=>a.includes(x)):Object.entries(b||{}).every(([k,v])=>a&&a[k]===v)};
const value=(v)=>v==="null"?null:v==="true"?true:v==="false"?false:v!==""&&!isNaN(v)?Number(v):v;
class Ask{constructor(table){this.t=table;this.op="select";this.where=[];this.sorts=[];this.want=false;this.head=false;}
select(cols,o={}){if(this.op==="select")this.op="select";this.want=true;this.cols=cols||"*";this.count=o.count;this.head=o.head;return this;}
insert(rows){this.op="insert";this.rows=[].concat(rows);this.many=Array.isArray(rows);return this;}
upsert(rows,o={}){this.op="upsert";this.rows=[].concat(rows);this.on=(o.onConflict||"id").split(",").map((s)=>s.trim());return this;}
update(change){this.op="update";this.change=change;return this;}delete(){this.op="delete";return this;}
order(name,o={}){this.sorts.push([name,o.ascending===false]);return this;}limit(n){this.max=n;return this;}range(a,b){this.from=a;this.max=b-a+1;return this;}
match(all){for(const[k,v]of Object.entries(all))this.eq(k,v);return this;}not(n,op,v){const f=TESTS[op]||TESTS.eq;this.where.push((r)=>!f(at(r,n),v));return this;}filter(n,op,v){return this[op]?this[op](n,v):this;}
or(text){const parts=String(text).match(/[^,(]+\.(?:in\.\([^)]*\)|[^,]+)/g)||[];const fs=parts.map((p)=>{const[n,op,...rest]=p.split(".");const v=rest.join(".");return(r)=>(TESTS[op]||TESTS.eq)(at(r,n),op==="in"?v.slice(1,-1).split(","):value(v));});this.where.push((r)=>fs.some((f)=>f(r)));return this;}
textSearch(){return this;}abortSignal(){return this;}returns(){return this;}overrideTypes(){return this;}throwOnError(){return this;}single(){this.one="must";return this;}maybeSingle(){this.one="may";return this;}csv(){return this;}
run(){let rows=db.read(this.t),out=[],now=new Date().toISOString();const hit=(r)=>this.where.every((f)=>f(r));
if(this.op==="insert"){out=this.rows.map((r)=>({id:newId(),created_at:now,...r}));db.write(this.t,[...rows,...out]);out.forEach((r)=>tell("INSERT",this.t,r));}
else if(this.op==="upsert"){rows=[...rows];for(const r of this.rows){const i=rows.findIndex((x)=>this.on.every((k)=>r[k]!==undefined&&x[k]===r[k]));if(i>=0){rows[i]={...rows[i],...r};out.push(rows[i]);tell("UPDATE",this.t,rows[i]);}else{const made={id:newId(),created_at:now,...r};rows.push(made);out.push(made);tell("INSERT",this.t,made);}}db.write(this.t,rows);}
else if(this.op==="update"){db.write(this.t,rows.map((r)=>{if(!hit(r))return r;const next={...r,...this.change};out.push(next);tell("UPDATE",this.t,next,r);return next;}));}
else if(this.op==="delete"){db.write(this.t,rows.filter((r)=>{if(!hit(r))return true;out.push(r);tell("DELETE",this.t,null,r);return false;}));}
else out=rows.filter(hit);
const count=this.count?out.length:null;
if(this.sorts.length)out=[...out].sort((a,b)=>{for(const[n,down]of this.sorts){const d=less(at(a,n),at(b,n));if(d)return down?-d:d;}return 0;});
if(this.from)out=out.slice(this.from);if(this.max!==undefined)out=out.slice(0,this.max);
out=out.map((r)=>({...r}));
if(this.one){if(out.length)return{data:out[0],error:null,count,status:200,statusText:"OK"};return this.one==="may"?{data:null,error:null,count,status:200,statusText:"OK"}:{data:null,error:{code:"PGRST116",message:"No rows",details:"",hint:""},count,status:406,statusText:"Not Acceptable"};}
return{data:this.head||(this.op!=="select"&&!this.want)?null:out,error:null,count,status:200,statusText:"OK"};}
then(ok,bad){return Promise.resolve().then(()=>this.run()).then(ok,bad);}catch(f){return this.then(undefined,f);}finally(f){return this.then().finally(f);}}
for(const k of Object.keys(TESTS))Ask.prototype[k]=function(n,v){this.where.push((r)=>TESTS[k](at(r,n),v));return this;};
const none={message:"This game has no server here",name:"NoServer",status:503};
let user=null;try{user=JSON.parse(localStorage.getItem("supabase.player")||"null");}catch(e){}
const minds=new Set(),session=()=>(user?{user,access_token:"local",refresh_token:"local",token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600}:null);
const be=(next,event)=>{user=next;try{if(user)localStorage.setItem("supabase.player",JSON.stringify(user));else localStorage.removeItem("supabase.player");}catch(e){}for(const f of minds)setTimeout(()=>f(event,session()),0);return{data:{user,session:session()},error:null};};
const enter=async(o={})=>be({id:user&&user.id||newId(),email:o.email||"",is_anonymous:!o.email,app_metadata:{},user_metadata:o.options&&o.options.data||{},created_at:new Date().toISOString(),aud:"authenticated",role:"authenticated"},"SIGNED_IN");
const auth=new Proxy({getSession:async()=>({data:{session:session()},error:null}),getUser:async()=>({data:{user},error:user?null:{message:"Nobody is signed in",name:"AuthSessionMissingError"}}),
onAuthStateChange(f){minds.add(f);setTimeout(()=>f("INITIAL_SESSION",session()),0);return{data:{subscription:{id:"local",unsubscribe(){minds.delete(f);}}}};},
signInAnonymously:enter,signUp:enter,signInWithPassword:enter,signInWithOtp:enter,signInWithOAuth:enter,signOut:async()=>{be(null,"SIGNED_OUT");return{error:null};},updateUser:async(o={})=>be({...user,...(o.email?{email:o.email}:{}),user_metadata:{...(user&&user.user_metadata),...o.data}},"USER_UPDATED")},{get:(t,k)=>t[k]||(async()=>({data:{user,session:session()},error:null}))});
const makeChannel=()=>{const mine=new Set(),c={on(kind,o,run){if(kind==="postgres_changes"){const l={table:o.table,event:o.event||"*",run};mine.add(l);listeners.add(l);}return c;},subscribe(f){if(f)setTimeout(()=>f("SUBSCRIBED"),0);return c;},unsubscribe:async()=>{mine.forEach((l)=>listeners.delete(l));return"ok";},send:async()=>"ok",track:async()=>"ok",untrack:async()=>"ok",presenceState:()=>({})};return c;};
exports.createClient=()=>({auth,from:(t)=>new Ask(t),schema(){return this;},rpc:()=>Object.assign(new Ask("none"),{run:()=>({data:null,error:none,count:null})}),functions:{invoke:async()=>({data:null,error:none})},
storage:{from:()=>new Proxy({getPublicUrl:()=>({data:{publicUrl:""}})},{get:(t,k)=>t[k]||(async()=>({data:null,error:none}))})},channel:makeChannel,removeChannel:async(c)=>c&&c.unsubscribe?c.unsubscribe():"ok",removeAllChannels:async()=>[],getChannels:()=>[],realtime:{setAuth(){}}});
exports.createBrowserClient=exports.createClientComponentClient=exports.createPagesBrowserClient=exports.createClient;
exports.useSupabaseClient=()=>exports.createClient();exports.useSession=()=>session();exports.useUser=()=>user;exports.SessionContextProvider=({children})=>children;
return exports; })();
