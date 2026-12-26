/**
 * Online parts of a project that a game here has to do without. A table of scores or a profile is kept
 * in the player's own browser instead, so what a game writes it can also read again; whatever needs a
 * real server says that there is none. Written into a game only when its code asks for it.
 */

/** Rows by table, kept with the game's other saves. */
const TABLES = String.raw`
const store=(space)=>{const key=(t)=>space+t,mem={};
const read=(t)=>{if(mem[t])return mem[t];let rows=[];try{rows=JSON.parse(localStorage.getItem(key(t))||"[]");}catch(e){}return mem[t]=Array.isArray(rows)?rows:[];};
const write=(t,rows)=>{mem[t]=rows.slice(-2000);try{localStorage.setItem(key(t),JSON.stringify(mem[t]));}catch(e){}};
return{read,write};};
const newId=()=>globalThis.crypto&&crypto.randomUUID?crypto.randomUUID():"id-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const less=(a,b)=>a===b?0:a===null||a===undefined?1:b===null||b===undefined?-1:a<b?-1:1;
`;

const SUPABASE = String.raw`${TABLES}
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
`;

/** Base44 keeps an app's data in "entities"; here each is a table in the player's browser. */
const BASE44 = String.raw`${TABLES}
const db=store("base44:"),none=async()=>{throw new Error("This game has no server here");};
const fits=(r,q)=>Object.entries(q||{}).every(([k,v])=>k==="$or"?v.some((x)=>fits(r,x)):k==="$and"?v.every((x)=>fits(r,x)):v&&typeof v==="object"&&!Array.isArray(v)?Object.entries(v).every(([op,x])=>op==="$gt"?r[k]>x:op==="$gte"?r[k]>=x:op==="$lt"?r[k]<x:op==="$lte"?r[k]<=x:op==="$ne"?r[k]!==x:op==="$in"?x.includes(r[k]):op==="$exists"?(r[k]!==undefined)===x:op==="$regex"?new RegExp(x,v.$options||"").test(r[k]):true):Array.isArray(r[k])&&!Array.isArray(v)?r[k].includes(v):r[k]===v);
const sorted=(rows,sort,limit,skip=0)=>{const down=/^-/.test(sort||""),k=String(sort||"").replace(/^[-+]/,"");const out=k?[...rows].sort((a,b)=>(down?-1:1)*less(a[k],b[k])):[...rows].reverse();return out.slice(skip,limit?skip+limit:undefined).map((r)=>({...r}));};
let me={id:"local",email:"player@local",full_name:"Player",role:"user"};try{me={...me,...JSON.parse(localStorage.getItem("base44.me")||"{}")};}catch(e){}
const heard=new Map();
const entity=(t)=>{const tell=(type,data)=>(heard.get(t)||[]).forEach((f)=>setTimeout(()=>f({type,data,id:data.id}),0));
const make=(d)=>({id:newId(),created_date:new Date().toISOString(),updated_date:new Date().toISOString(),created_by:me.email,...d});
return{list:async(sort,limit,skip)=>sorted(db.read(t),sort,limit,skip),filter:async(q,sort,limit,skip)=>sorted(db.read(t).filter((r)=>fits(r,q)),sort,limit,skip),
get:async(id)=>{const r=db.read(t).find((x)=>x.id===id);if(!r)throw Object.assign(new Error("Not found"),{status:404});return{...r};},
create:async(d)=>{const r=make(d);db.write(t,[...db.read(t),r]);tell("create",r);return{...r};},bulkCreate:async(list)=>{const made=list.map(make);db.write(t,[...db.read(t),...made]);return made;},
update:async(id,d)=>{let out=null;db.write(t,db.read(t).map((r)=>(r.id===id?(out={...r,...d,updated_date:new Date().toISOString()}):r)));if(!out)throw Object.assign(new Error("Not found"),{status:404});tell("update",out);return{...out};},
delete:async(id)=>{const old=db.read(t).find((r)=>r.id===id);db.write(t,db.read(t).filter((r)=>r.id!==id));if(old)tell("delete",old);return{success:true};},deleteMany:async(q)=>{db.write(t,db.read(t).filter((r)=>!fits(r,q)));return{success:true};},
schema:async()=>({}),subscribe:(f)=>{heard.set(t,[...(heard.get(t)||[]),f]);return()=>heard.set(t,(heard.get(t)||[]).filter((x)=>x!==f));},importEntities:none};};
const made={},entities=new Proxy({},{get:(t,k)=>typeof k==="string"?made[k]=made[k]||entity(k):undefined});
const auth={me:async()=>({...me}),isAuthenticated:async()=>true,updateMe:async(d)=>{me={...me,...d};try{localStorage.setItem("base44.me",JSON.stringify(me));}catch(e){}return{...me};},updateMyUserData:async(d)=>auth.updateMe(d),logout(){},redirectToLogin(){},login:async()=>me,loginWithRedirect(){},loginViaEmailPassword:async()=>me,setToken(){},inviteUser:none};
made.User={...entity("User"),...auth};
const deep=()=>new Proxy(none,{get:(t,k)=>k==="then"?undefined:deep()});
const quiet=()=>new Proxy(()=>Promise.resolve({}),{get:(t,k)=>k==="then"?undefined:quiet()});
const client={entities,auth,integrations:deep(),functions:{invoke:none},agents:deep(),connectors:deep(),users:{inviteUser:none},appLogs:quiet(),analytics:quiet(),setToken(){},cleanup(){},getConfig:()=>({})};client.asServiceRole=client;
module.exports={__esModule:true,createClient:()=>client,createClientFromRequest:()=>client,createAxiosClient:()=>({get:async()=>({id:"local",public_settings:{}}),post:none,put:none,delete:none}),getAccessToken:()=>null,saveAccessToken:()=>true,removeAccessToken:()=>true,getLoginUrl:()=>"#",Base44Error:class extends Error{}};
`;

/** Icons by "set:name", which the package would fetch one by one: drawn with the nearest one we have. */
const ICONIFY = String.raw`
const ICONS=__ICONIFY__;
const{createElement:h,forwardRef}=require("react");
const Icon=forwardRef(({icon,width,height,color,rotate,flip,inline,style,onLoad,ssr,fallback,...p},ref)=>{const name=typeof icon==="string"?icon:"",body=ICONS[name];const size=width||height||"1em";
return h("svg",{ref,xmlns:"http://www.w3.org/2000/svg",width:size,height:height||size,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",style:{color,display:"inline-block",...style},...p},(body||[["circle",{cx:12,cy:12,r:9}]]).map(([tag,a],i)=>h(tag,{...a,key:i})));});
module.exports={__esModule:true,Icon,InlineIcon:Icon,addIcon(){},addCollection(){return true;},loadIcons:()=>()=>{},iconLoaded:()=>true,iconExists:()=>true,getIcon:()=>null,listIcons:()=>Object.keys(ICONS),default:Icon};
`;

/** Playroom Kit plays over its own server; here a game made with it has one player, who is also the host. */
const PLAYROOM = String.raw`
const{useState,useEffect,useSyncExternalStore}=require("react");
const heard=new Set(),tell=()=>{for(const f of[...heard])f();},listen=(f)=>{heard.add(f);return()=>heard.delete(f);};
const shared={},mine={},joined=[],calls=new Map();const look={color:{r:255,g:179,b:71,hex:16757575,hexString:"#ffb347"},name:"Player",photo:"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Ccircle cx='5' cy='5' r='5' fill='%23ffb347'/%3E%3C/svg%3E",avatarIndex:0};
const pressed=new Set();const me={id:"player-1",getState:(k)=>k===undefined?mine:mine[k],setState(k,v){mine[k]=v;tell();},getProfile:()=>look,onQuit:()=>()=>{},kick:async()=>{},leaveRoom(){},isBot:()=>false,isHost:()=>true};
const value=(o,k,first)=>o[k]===undefined?first:o[k];
class Joystick{constructor(){const on=(d)=>(e)=>{d?pressed.add(e.code):pressed.delete(e.code);};addEventListener("keydown",on(true));addEventListener("keyup",on(false));}
at(){const h=(...c)=>c.some((x)=>pressed.has(x));return{x:(h("ArrowRight","KeyD")?1:0)-(h("ArrowLeft","KeyA")?1:0),y:(h("ArrowDown","KeyS")?1:0)-(h("ArrowUp","KeyW")?1:0)};}
isJoystickPressed(){const a=this.at();return Boolean(a.x||a.y);}angle(){const a=this.at();return Math.atan2(a.x,a.y);}dpad(){const a=this.at();return{x:a.x<0?"left":a.x>0?"right":null,y:a.y<0?"up":a.y>0?"down":null};}isPressed(id){return pressed.has("Space")||pressed.has("Enter")||pressed.has("Key"+String(id||"")[0]?.toUpperCase());}destroy(){}setPosition(){}}
const useKey=(o,k,first)=>{const v=useSyncExternalStore(listen,()=>o[k]);return[v===undefined?first:v,(n)=>{o[k]=typeof n==="function"?n(o[k]===undefined?first:o[k]):n;tell();}];};
module.exports={__esModule:true,insertCoin:async(o={},ok)=>{for(const[k,v]of Object.entries(o.defaultStates||{}))if(shared[k]===undefined)shared[k]=v;Object.assign(mine,{...(o.defaultPlayerStates||{}),...mine});joined.live=true;for(const f of joined)f(me);if(ok)ok();},
onPlayerJoin(f){joined.push(f);if(joined.live)f(me);return()=>{joined.splice(joined.indexOf(f),1);};},myPlayer:()=>me,isHost:()=>true,getState:(k)=>shared[k],setState(k,v){shared[k]=v;tell();},waitForState:async(k)=>shared[k],waitForPlayerState:async(p,k)=>mine[k],getRoomCode:()=>"SOLO",getParticipants:()=>({[me.id]:me}),onDisconnect(){},resetStates:async()=>{for(const k in shared)delete shared[k];tell();},resetPlayersStates:async()=>{for(const k in mine)delete mine[k];tell();},startMatchmaking:async()=>{},addBot:async()=>null,openDiscordInviteDialog(){},
useMultiplayerState:(k,first)=>useKey(shared,k,first),usePlayerState:(p,k,first)=>useKey(mine,k,first),usePlayersState:(k)=>[{player:me,state:useKey(mine,k)[0]}],usePlayersList:()=>{useSyncExternalStore(listen,()=>JSON.stringify(mine));return[me];},useIsHost:()=>true,
RPC:{register(n,f){calls.set(n,f);return()=>calls.delete(n);},call:async(n,d)=>{const f=calls.get(n);return f?f(d,me):undefined;},Mode:{ALL:"ALL",HOST:"HOST",OTHERS:"OTHERS"}},Joystick,Bot:class{}};
`;

/** Rooms on a server of the game's own: there is none, and the game hears it the way it would when that is down. */
const ROOMS = String.raw`
const gone=()=>Promise.reject(Object.assign(new Error("This game has no game server here"),{code:503}));
const quiet=()=>new Proxy(function(){return quiet();},{get:(t,k)=>k==="then"||typeof k==="symbol"?undefined:k==="prototype"?t.prototype:quiet(),construct:()=>quiet()});
class Client{constructor(){this.auth={};this.http={get:gone,post:gone};}joinOrCreate(){return gone();}create(){return gone();}join(){return gone();}joinById(){return gone();}reconnect(){return gone();}getAvailableRooms(){return Promise.resolve([]);}}
class Line extends EventTarget{constructor(){super();this.readyState=0;setTimeout(()=>{this.readyState=3;const e=new Event("error");this.dispatchEvent(e);if(this.onerror)this.onerror(e);const c=new Event("close");this.dispatchEvent(c);if(this.onclose)this.onclose(c);},300);}send(){}close(){}reconnect(){}updateProperties(){}}
module.exports=new Proxy({__esModule:true,Client,PartySocket:Line,WebSocket:Line,default:quiet(),getStateCallbacks:()=>quiet(),usePartySocket:()=>({send(){},close(){},readyState:3,addEventListener(){},removeEventListener(){}})},{get:(t,k)=>k in t?t[k]:typeof k==="symbol"||k==="then"?undefined:quiet(),has:()=>true});
`;

const part = (names) => ({ code: `module.exports={__esModule:true,default:()=>null,${names}};` });
export const SERVICE_SHIMS = {
  '@supabase/supabase-js': { code: SUPABASE },
  '@base44/sdk': { code: BASE44 },
  '@iconify/react': { code: ICONIFY },
  playroomkit: { code: PLAYROOM },
  'colyseus.js': { code: ROOMS },
  'stats-js': { code: 'module.exports=require("stats.js");' },
  // Questions a project asks its own server: nothing comes back, and nothing keeps the page waiting
  '@trpc/react-query': { code: 'const React=require("react");const ask=(o)=>{const none={data:undefined,error:null,status:"success",isLoading:false,isPending:false,isFetching:false,isError:false,isSuccess:true,refetch:async()=>none,fetchNextPage:async()=>none,hasNextPage:false};return none;};const change=(o={})=>{const run=async()=>{const e=new Error("This game has no server here");if(o.onError)o.onError(e);if(o.onSettled)o.onSettled(undefined,e);};return{mutate:()=>{run();},mutateAsync:async()=>{await run();throw new Error("This game has no server here");},isPending:false,isLoading:false,isError:false,isSuccess:false,error:null,data:undefined,reset(){}};};const calls={useQuery:ask,useSuspenseQuery:()=>[undefined,ask()],useInfiniteQuery:ask,useMutation:change,useSubscription:()=>({}),query:()=>Promise.reject(new Error("This game has no server here")),mutate:()=>Promise.reject(new Error("This game has no server here"))};const quiet=()=>new Proxy(async()=>undefined,{get:(t,k)=>k==="then"||typeof k==="symbol"?undefined:quiet()});const deep=()=>new Proxy(function(){},{get:(t,k)=>k==="then"||typeof k==="symbol"?undefined:calls[k]||deep()});const root={Provider:({children})=>children,createClient:()=>deep(),useUtils:quiet,useContext:quiet,useQueries:()=>[]};exports.createTRPCReact=()=>new Proxy({},{get:(t,k)=>root[k]||(typeof k==="symbol"?undefined:deep())});exports.createTRPCNext=exports.createTRPCReact;exports.createTRPCProxyClient=exports.createTRPCClient=()=>deep();exports.httpBatchLink=exports.httpLink=exports.loggerLink=exports.splitLink=exports.httpBatchStreamLink=exports.wsLink=()=>()=>{};exports.TRPCClientError=class extends Error{};exports.getQueryKey=()=>[];exports.createTRPCContext=()=>({TRPCProvider:({children})=>children,useTRPC:()=>deep(),useTRPCClient:()=>deep()});' },
  superjson: { code: 'const s={serialize:(v)=>({json:v}),deserialize:(v)=>v.json,stringify:(v)=>JSON.stringify({json:v}),parse:(v)=>JSON.parse(v).json,registerClass(){},registerCustom(){}};module.exports={__esModule:true,default:s,...s};' },
  streamdown: { code: 'const M=require("react-markdown");exports.Streamdown=exports.default=M.default||M;' },
  // GitHub Spark: values that outlive the visit
  '@github/spark/hooks': { code: 'const{useState,useEffect,useCallback}=require("react");const heard=new Map();const read=(k,first)=>{try{const v=localStorage.getItem("spark:"+k);return v===null?typeof first==="function"?first():first:JSON.parse(v);}catch(e){return first;}};exports.useKV=(k,first)=>{const[v,set]=useState(()=>read(k,first));useEffect(()=>{const all=heard.get(k)||new Set();heard.set(k,all);all.add(set);return()=>{all.delete(set);};},[k]);const put=useCallback((n)=>{const next=typeof n==="function"?n(read(k,first)):n;localStorage.setItem("spark:"+k,JSON.stringify(next));(heard.get(k)||[]).forEach((f)=>f(()=>next));},[k]);const drop=useCallback(()=>{localStorage.removeItem("spark:"+k);(heard.get(k)||[]).forEach((f)=>f(()=>undefined));},[k]);return[v,put,drop];};' },
  '@github/spark/spark': { code: '' },
  '@github/spark': { code: 'module.exports=require("@github/spark/hooks");' },
  process: { code: 'module.exports={env:{NODE_ENV:"production"},browser:true,nextTick:(f,...a)=>queueMicrotask(()=>f(...a)),cwd:()=>"/",argv:[],version:"",on(){}};' },
  // The title and tags of a page: a game's page has its own
  'react-helmet-async': part('Helmet:()=>null,HelmetProvider:({children})=>children,HelmetData:class{}'),
  'r3f-perf': part('Perf:()=>null,PerfHeadless:()=>null,usePerf:()=>({}),getPerf:()=>({}),setCustomData(){}'),
  // Older browsers' help; every browser that can open a game here has it built in
  'core-js': { code: '' }
};
for (const same of ['@supabase/ssr', '@supabase/auth-helpers-react', '@supabase/auth-helpers-nextjs']) SERVICE_SHIMS[same] = SERVICE_SHIMS['@supabase/supabase-js'];
for (const same of ['@base44/sdk/client', '@base44/sdk/dist/utils/auth-utils', '@base44/sdk/dist/utils/axios-client']) SERVICE_SHIMS[same] = SERVICE_SHIMS['@base44/sdk'];
for (const same of ['@colyseus/sdk', 'partysocket', 'partysocket/react', 'pusher-js', 'ably', 'ably/react', '@liveblocks/client']) SERVICE_SHIMS[same] = SERVICE_SHIMS['colyseus.js'];
for (const same of ['@trpc/client', '@trpc/next', '@trpc/tanstack-react-query']) SERVICE_SHIMS[same] = SERVICE_SHIMS['@trpc/react-query'];
SERVICE_SHIMS['react-helmet'] = SERVICE_SHIMS['react-helmet-async'];
for (const same of ['core-js/stable', 'regenerator-runtime', 'regenerator-runtime/runtime', 'whatwg-fetch', 'react-app-polyfill/stable', 'react-app-polyfill/ie11', 'intersection-observer', 'resize-observer-polyfill', 'type-fest']) SERVICE_SHIMS[same] = SERVICE_SHIMS['core-js'];
