/**
 * Games written as phone apps: Expo and React Native, which Bolt, Rork and others hand out. React Native
 * Web draws them; what else such a project leans on (sound, touch, movement, icons, pages) is answered
 * here with what a browser has. Written into a game only when its code asks for it.
 */

const HEAD = String.raw`const React=require("react");const{createElement:h,forwardRef,useState,useEffect,useRef,useMemo,useCallback,createContext,useContext,useReducer}=React;
const nothing=()=>null,later=async()=>null;
`;

/** React Native itself. A browser's version stays silent on Alert, and games end their rounds with it. */
const NATIVE = String.raw`${HEAD}
const RN=require("react-native-web");
const box=(tag,look,text)=>{const e=document.createElement(tag);e.style.cssText=look;if(text!==undefined)e.textContent=text;return e;};
const ask=(title,message,buttons,options,field)=>new Promise((done)=>{const list=buttons&&buttons.length?buttons:[{text:"OK"}],before=document.activeElement;
const veil=box("div","position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.55);font-family:system-ui,sans-serif");
const card=box("div","width:min(320px,100%);border-radius:18px;padding:22px 20px 14px;background:#fff;color:#16181d;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.4)");card.setAttribute("role","alertdialog");card.setAttribute("aria-label",String(title||message||""));
if(title)card.append(box("div","font-size:18px;font-weight:700;margin-bottom:8px",String(title)));if(message)card.append(box("div","font-size:15px;line-height:1.4;margin-bottom:16px;white-space:pre-line",String(message)));
let input=null;if(field){input=box("input","width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:14px;font-size:16px;border:1px solid #b9bfca;border-radius:10px;color:#16181d;background:#fff");input.value=field.value||"";card.append(input);}
const row=box("div","display:flex;gap:8px;"+(list.length>2?"flex-direction:column":""));
const close=(b)=>{veil.remove();removeEventListener("keydown",key,true);try{before&&before.focus();}catch(e){}if(b&&b.onPress)b.onPress(input?input.value:undefined);done();};
const key=(e)=>{if(e.key==="Escape"&&(options&&options.cancelable||list.length===1)){e.preventDefault();e.stopPropagation();close(list.find((b)=>b.style==="cancel")||(list.length===1?list[0]:null));}};
for(const b of list){const one=box("button","flex:1;min-height:44px;border:0;border-radius:12px;padding:10px 14px;font:600 16px system-ui,sans-serif;cursor:pointer;"+(b.style==="destructive"?"background:#d92d20;color:#fff":b.style==="cancel"?"background:#e8eaee;color:#16181d":"background:#2457e6;color:#fff"),b.text||"OK");one.type="button";one.onclick=()=>close(b);row.append(one);}
card.append(row);veil.append(card);document.body.append(veil);addEventListener("keydown",key,true);(input||row.lastChild).focus();});
let turn=Promise.resolve();const queue=(...a)=>{turn=turn.then(()=>ask(...a));};
const Alert={alert:(t,m,b,o)=>queue(t,m,b,o),prompt:(t,m,b,type,value)=>queue(t,m,typeof b==="function"?[{text:"OK",onPress:b}]:b,{},{value})};
// Looks by class name (NativeWind): handed through to the page's own style sheet
const named=(C)=>{const N=forwardRef(({className,style,...p},ref)=>h(C,{...p,ref,style:className?typeof style==="function"?(s)=>[{$$css:true,look:className},style(s)]:[{$$css:true,look:className},style]:style}));N.displayName=C.displayName||C.name;return N;};
const out={...RN,Alert,ToastAndroid:{SHORT:2000,LONG:3500,TOP:0,BOTTOM:0,CENTER:0,show(text,ms){const t=box("div","position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:99998;padding:10px 18px;border-radius:22px;background:#2b2f38;color:#fff;font:15px system-ui,sans-serif",text);document.body.append(t);setTimeout(()=>t.remove(),ms||2000);},showWithGravity(t,ms){this.show(t,ms);}},
PermissionsAndroid:{PERMISSIONS:{},RESULTS:{GRANTED:"granted",DENIED:"denied"},request:async()=>"denied",check:async()=>false,requestMultiple:async()=>({})},ActionSheetIOS:{showActionSheetWithOptions(o,f){queue(o.title,o.message,o.options.map((text,i)=>({text,onPress:()=>f(i),style:i===o.cancelButtonIndex?"cancel":i===o.destructiveButtonIndex?"destructive":undefined})));}},
LogBox:{ignoreLogs(){},ignoreAllLogs(){}},TurboModuleRegistry:{get:nothing,getEnforcing:()=>({})},requireNativeComponent:()=>RN.View,Settings:{get:nothing,set(){},watchKeys(){}},DevSettings:{reload(){location.reload();}},InteractionManager:{runAfterInteractions:(f)=>{const go=typeof f==="function"?f:f&&f.gen;const id=setTimeout(()=>go&&go(),0);return{then:(g)=>Promise.resolve().then(g),done(){},cancel(){clearTimeout(id);}};},createInteractionHandle:()=>1,clearInteractionHandle(){}}};
if(__NAMED__)for(const k of["View","Text","Image","ImageBackground","ScrollView","Pressable","TouchableOpacity","TouchableHighlight","TouchableWithoutFeedback","TextInput","SafeAreaView","KeyboardAvoidingView","FlatList","SectionList","Modal","Switch","ActivityIndicator"])if(RN[k])out[k]=named(RN[k]);
module.exports=out;
`;

/** Movement: the calls of react-native-reanimated, run on the page's own frames. */
const MOVES = String.raw`${HEAD}
const RN=require("react-native");
const tick=(f)=>requestAnimationFrame(f),now=()=>performance.now();
const watchers=new Set();let due=false;
const changed=()=>{if(due)return;due=true;tick(()=>{due=false;for(const w of[...watchers])w();});};
const isMove=(v)=>v&&typeof v==="object"&&v.__move===true;
const E=RN.Easing,Easing={...E,bezierFn:E.bezier,steps:(n=10)=>(t)=>Math.floor(t*n)/n};
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const rgb=(c)=>{const n=RN.processColor(c);const v=typeof n==="number"?n>>>0:0;return[(v>>16)&255,(v>>8)&255,v&255,(v>>>24)/255];};
const paint=(c)=>"rgba("+c.slice(0,3).map(Math.round).join(",")+","+Math.round(c[3]*1000)/1000+")";
/** From one value to another by a part between 0 and 1: numbers, colors, "40%" and "90deg". */
const between=(a,b)=>{if(typeof b==="number"){const s=typeof a==="number"?a:parseFloat(a)||0;return(t)=>s+(b-s)*t;}
const m=/^(-?[\d.]+)([a-z%]*)$/i.exec(b);if(m){const s=parseFloat(a)||0,e=Number(m[1]);return(t)=>s+(e-s)*t+m[2];}
const x=rgb(a),y=rgb(b);return(t)=>paint(x.map((v,i)=>v+(y[i]-v)*t));};
const move=(begin,sign,to)=>({__move:true,begin,sign,to});
const withTiming=(to,o={},end)=>move((from,at)=>{const go=between(from,to),ms=o.duration===undefined?300:o.duration,ease=(o.easing&&(o.easing.factory?o.easing.factory():o.easing))||E.inOut(E.quad);
return(t)=>{const p=ms>0?clamp((t-at)/ms,0,1):1;const done=p>=1;if(done&&end)end(true,to);return{value:done?to:go(ease(p)),done};};},"t"+to,to);
const withSpring=(to,o={},end)=>move((from,at)=>{const go=between(from,to),far=typeof to==="number"&&typeof from==="number"?Math.abs(to-from)||1:100;const mass=o.mass||1;let k=o.stiffness||100,c=o.damping||10;
if(o.duration||o.dampingRatio){const ratio=o.dampingRatio===undefined?.5:o.dampingRatio,w=2*Math.PI/((o.duration||550)/1000);k=w*w*mass;c=2*ratio*w*mass;}
let x=1,v=-(o.velocity||0)/far*(typeof to==="number"&&to<from?-1:1),last=at;const start=at;
return(t)=>{let dt=Math.min(.064,(t-last)/1000);last=t;while(dt>0){const s=Math.min(dt,.004);v+=(-k*x-c*v)/mass*s;x+=v*s;dt-=s;if(o.overshootClamping&&x<0){x=0;v=0;}}
const done=(Math.abs(x)*far<.01+far*.0005&&Math.abs(v)*far<.5+far*.001)||t-start>12000;if(done&&end)end(true,to);return{value:done?to:go(1-x),done};};},"s"+to,to);
const withDecay=(o={},end)=>move((from,at)=>{let v=o.velocity||0,x=from,last=at;return(t)=>{const dt=Math.min(64,t-last);last=t;x+=v*dt/1000;v*=Math.pow(o.deceleration||.998,dt);let done=Math.abs(v)<1;if(o.clamp){const c=clamp(x,o.clamp[0],o.clamp[1]);if(c!==x){x=c;done=true;}}if(done&&end)end(true,x);return{value:x,done};};},"d"+o.velocity);
const steady=(to)=>isMove(to)?to:withTiming(to,{duration:0});
const withDelay=(ms,a)=>move((from,at)=>{let run=null;return(t)=>{if(t-at<ms)return{value:from,done:false};run=run||steady(a).begin(from,t);return run(t);};},"w"+ms+(a&&a.sign));
const withSequence=(...a)=>{const list=a.filter(isMove);return move((from,at)=>{let i=0,run=null,value=from;return(t)=>{if(!list.length)return{value,done:true};run=run||list[i].begin(value,t);const s=run(t);value=s.value;if(s.done){i+=1;run=null;return{value,done:i>=list.length};}return s;};},"q"+list.map((x)=>x.sign).join());};
const withRepeat=(a,times=2,reverse=false,end)=>move((from,at)=>{let n=0,run=null,first=from,last=from,back=null;return(t)=>{
if(back){const p=clamp((t-back.at)/back.ms,0,1);const v=back.go(1-p);if(p<1)return{value:v,done:false};back=null;n+=1;run=null;if(times>0&&n>=times){if(end)end(true);return{value:v,done:true};}return{value:v,done:false};}
if(!run){run=steady(a).begin(first,t);run.at=t;}const s=run(t);if(!s.done)return s;last=s.value;const ms=Math.max(16,t-run.at);n+=1;run=null;
if(times>0&&n>=times){if(end)end(true);return{value:last,done:true};}if(reverse)back={at:t,ms,go:between(first,last)};return{value:s.value,done:false};};},"r"+times+reverse+(a&&a.sign));
const useTurn=()=>{};
const makeMutable=(first)=>{let value=first,run=null;const heard=new Map();
const set=(v)=>{if(v===value)return;value=v;for(const f of heard.values())f(v);changed();};
const self={__shared:true,get value(){return value;},set value(v){if(!isMove(v)){run=null;set(v);return;}const mine=v.begin(value,now());run=mine;const step=()=>{if(run!==mine)return;const s=mine(now());if(run!==mine)return;set(s.value);if(s.done){if(run===mine)run=null;}else tick(step);};step();},
get:()=>value,set:(v)=>{self.value=typeof v==="function"?v(value):v;},modify(f){const v=f?f(value):value;value=v;for(const g of heard.values())g(v);changed();},addListener:(id,f)=>heard.set(id,f),removeListener:(id)=>heard.delete(id),stop(){run=null;}};return self;};
const useSharedValue=(first)=>{const r=useRef(null);if(!r.current)r.current=makeMutable(first);return r.current;};
const useWatch=(f)=>{const last=useRef(f);last.current=f;useEffect(()=>{const w=()=>last.current();watchers.add(w);return()=>{watchers.delete(w);};},[]);};
const useDerivedValue=(f)=>{const last=useRef(f);last.current=f;return useMemo(()=>({__shared:true,get value(){const v=last.current();return isMove(v)?v.begin(0,-1e9)(now()).value:v;},get(){return this.value;},addListener(){},removeListener(){}}),[]);};
const useAnimatedStyle=(f)=>{const r=useRef(null);if(!r.current)r.current={__live:f};r.current.__live=f;return r.current;};
const useAnimatedReaction=(ask,act)=>{const was=useRef(null);useWatch(()=>{const v=ask();if(JSON.stringify(v)!==JSON.stringify(was.current)){const p=was.current;was.current=v;act(v,p);}});useEffect(()=>{const v=ask();if(was.current===null){was.current=v;act(v,null);}},[]);};
const useFrameCallback=(f,auto=true)=>{const last=useRef(f);last.current=f;const c=useMemo(()=>{let on=false,first=null,before=null;const loop=(t)=>{if(!on)return;if(first===null)first=t;last.current({timestamp:t,timeSincePreviousFrame:before===null?null:t-before,timeSinceFirstFrame:t-first});before=t;tick(loop);};
return{get isActive(){return on;},setActive(v){if(v===on)return;on=v;before=null;if(on)tick(loop);},callbackId:1};},[]);useEffect(()=>{c.setActive(auto);return()=>c.setActive(false);},[]);return c;};
const interpolate=(x,from,to,how)=>{const mode=(side)=>{const m=how&&typeof how==="object"?how[side]:how;return m||"extend";};let i=1;while(i<from.length-1&&x>from[i])i+=1;const a=from[i-1],b=from[i];let t=b===a?0:(x-a)/(b-a);
if(x<from[0]){if(mode("extrapolateLeft")==="clamp")return to[0];if(mode("extrapolateLeft")==="identity")return x;}if(x>from[from.length-1]){if(mode("extrapolateRight")==="clamp")return to[to.length-1];if(mode("extrapolateRight")==="identity")return x;}return to[i-1]+(to[i]-to[i-1])*t;};
const interpolateColor=(x,from,to)=>{let i=1;while(i<from.length-1&&x>from[i])i+=1;return between(to[i-1],to[i])(clamp((x-from[i-1])/((from[i]-from[i-1])||1),0,1));};
/** A style that holds moves of its own ({ opacity: withTiming(1) }): each place keeps its own running value. */
const settle=(v,path,own)=>{if(isMove(v)){const m=own.get(path)||{};own.set(path,m);if(m.key!==v.sign){const fresh=m.value===undefined;m.key=v.sign;/* a plain way to a value starts there */if(fresh&&v.to!==undefined)m.value=v.to;else{if(fresh)m.value=/opacity|scale/i.test(path)?1:0;m.run=v.begin(m.value,now());}}if(m.run){const s=m.run(now());m.value=s.value;if(s.done)m.run=null;else own.busy=true;}return m.value;}
if(Array.isArray(v))return v.map((x,i)=>settle(x,path+"/"+i,own));if(v&&typeof v==="object"&&!v.__shared){const o={};for(const k in v)o[k]=settle(v[k],path+"/"+k,own);return o;}
if(own.has(path)){const m=own.get(path);m.value=v;m.run=null;m.key=null;}return v&&v.__shared?v.value:v;};
const flat=(s)=>Array.isArray(s)?s.flatMap(flat):s?[s]:[];
const enter=(el,o,out)=>{if(!el||!el.animate||!o)return;const f=/^Fade/.test(o.kind)?{opacity:0}:{opacity:0};const far=/(Down|Up|Left|Right)$/.exec(o.kind);const size=/^(?:Slide|Bounce|Light)/.test(o.kind)?120:26;
if(far)f.transform={Down:"translateY("+size+"px)",Up:"translateY(-"+size+"px)",Left:"translateX(-"+size+"px)",Right:"translateX("+size+"px)"}[far[1]];else if(/^(?:Zoom|Bounce|Stretch|Pinwheel)/.test(o.kind))f.transform="scale(0)";else if(/^Flip/.test(o.kind))f.transform="rotateY(90deg)";
el.animate([f,{}],{duration:o.ms||(o.spring?500:350),delay:o.wait||0,easing:o.spring||/^Bounce/.test(o.kind)?"cubic-bezier(.3,1.5,.5,1)":"ease-out",fill:"backwards"});};
const createAnimatedComponent=(C)=>{const A=forwardRef(({style,animatedProps,entering,exiting,layout,...p},ref)=>{const[,again]=useReducer((n)=>n+1,0);const el=useRef(null),own=useRef(null),shown=useRef("");if(!own.current)own.current=new Map();
const live=flat(style).filter((s)=>s.__live),plain=flat(style).filter((s)=>!s.__live);
const read=()=>{own.current.busy=false;const raw=live.map((s)=>s.__live());const made=raw.map((r,i)=>settle(r,String(i),own.current));const more=animatedProps&&animatedProps.__live?settle(animatedProps.__live(),"p",own.current):null;return{made,more,text:JSON.stringify([made,more])};};
const seen=read();shown.current=seen.text;
useWatch(()=>{if(!live.length&&!animatedProps)return;const s=read();if(s.text!==shown.current||own.current.busy)again();});
useEffect(()=>{if(!own.current.busy)return undefined;const id=tick(again);return()=>cancelAnimationFrame(id);});
useEffect(()=>{enter(el.current&&(el.current.animate?el.current:null),entering);},[]);
return h(C,{...p,...(seen.more||{}),ref:(n)=>{el.current=n;if(typeof ref==="function")ref(n);else if(ref)ref.current=n;},style:[...plain,...seen.made]});});A.displayName="Animated";return A;};
const step=(kind,o={})=>new Proxy(function(){},{get:(t,k)=>k==="kind"?kind:k==="ms"?o.ms:k==="wait"?o.wait:k==="spring"?o.spring:k==="then"||typeof k==="symbol"||k==="$$typeof"||k==="toJSON"?undefined:(v)=>step(kind,k==="duration"?{...o,ms:v}:k==="delay"?{...o,wait:v}:/^springify$/.test(k)?{...o,spring:true}:o),construct:()=>step(kind,o)});
const Animated={View:createAnimatedComponent(RN.View),Text:createAnimatedComponent(RN.Text),Image:createAnimatedComponent(RN.Image),ScrollView:createAnimatedComponent(RN.ScrollView),FlatList:createAnimatedComponent(RN.FlatList),createAnimatedComponent};
const same=(f)=>f;
const api={__esModule:true,...Animated,default:Animated,Easing,withTiming,withSpring,withDecay,withDelay,withSequence,withRepeat,makeMutable,useSharedValue,useDerivedValue,useAnimatedStyle,useAnimatedProps:useAnimatedStyle,useAnimatedReaction,useFrameCallback,interpolate,interpolateColor,clamp,
cancelAnimation:(v)=>v&&v.stop&&v.stop(),runOnJS:same,runOnUI:same,scheduleOnRN:(f,...a)=>f(...a),scheduleOnUI:(f,...a)=>f(...a),Extrapolation:{CLAMP:"clamp",EXTEND:"extend",IDENTITY:"identity"},Extrapolate:{CLAMP:"clamp",EXTEND:"extend",IDENTITY:"identity"},useAnimatedRef:()=>useRef(null),useReducedMotion:()=>matchMedia("(prefers-reduced-motion: reduce)").matches,
useAnimatedScrollHandler:(o)=>{const f=typeof o==="function"?o:o.onScroll;return(e)=>f&&f(e.nativeEvent);},useScrollViewOffset:()=>useSharedValue(0),useAnimatedKeyboard:()=>({height:makeMutable(0),state:makeMutable(0)}),useAnimatedSensor:()=>({sensor:makeMutable({x:0,y:0,z:0})}),measure:nothing,scrollTo(){},isSharedValue:(v)=>Boolean(v&&v.__shared),ReduceMotion:{System:"system",Always:"always",Never:"never"},
withClamp:(o,a)=>a,configureReanimatedLogger(){},ReanimatedLogLevel:{warn:1,error:2},enableLayoutAnimations(){},setUpTests(){},createWorkletRuntime:nothing,useEvent:nothing,useHandler:nothing};
module.exports=api;
for(const kind of"Fade Slide Zoom Bounce Flip Stretch Rotate Roll Pinwheel LightSpeed".split(" "))for(const way of["In","Out"])for(const side of["","Down","Up","Left","Right","Rotate","Easy","X","XUp","XDown","Y","EasyX","EasyY","EasyUp","EasyDown","EasyLeft","EasyRight","DownLeft","DownRight","UpLeft","UpRight"])api[kind+way+side]=step(kind+way+side);
for(const kind of["Layout","LinearTransition","SequencedTransition","FadingTransition","JumpingTransition","CurvedTransition","EntryExitTransition","Keyframe"])api[kind]=step(kind);
`;

/** Touch: the calls of react-native-gesture-handler on the browser's own pointer. */
const TOUCH = String.raw`${HEAD}
const RN=require("react-native");
const State={UNDETERMINED:0,FAILED:1,BEGAN:2,CANCELLED:3,ACTIVE:4,END:5},Directions={RIGHT:1,LEFT:2,UP:4,DOWN:8};
const gesture=(type)=>{const o={type,calls:{},set:{}};const p=new Proxy(o,{get:(t,k)=>k in t?t[k]:k==="then"||typeof k==="symbol"?undefined:(v)=>{if(typeof v==="function")t.calls[k]=v;else t.set[k]=v===undefined?true:v;return p;}});return p;};
const several=(how)=>(...list)=>({type:"several",how,list});
const Gesture={Pan:()=>gesture("pan"),Tap:()=>gesture("tap"),LongPress:()=>gesture("long"),Fling:()=>gesture("fling"),Pinch:()=>gesture("pinch"),Rotation:()=>gesture("rotation"),Native:()=>gesture("native"),Manual:()=>gesture("manual"),Hover:()=>gesture("hover"),ForceTouch:()=>gesture("force"),Race:several("race"),Simultaneous:several("both"),Exclusive:several("first")};
const all=(g)=>!g?[]:Array.isArray(g)?g.flatMap(all):g.type==="several"?g.list.flatMap(all):[g];
const track=(host,given)=>{const get=()=>{const g=given();all(g).forEach((x,i)=>{x.at=i;});return g;};const down=new Map();let px={},py={};let start=null,on=new Map(),taps=0,wait=null,hold=null,first=null;
const spot=(e)=>{const r=(host.firstElementChild||host).getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,absoluteX:e.clientX,absoluteY:e.clientY};};
const event=(e,more)=>{const s=spot(e),last=start.last,dt=Math.max(1,e.timeStamp-last.t);if(e.timeStamp>last.t){start.vx=(e.clientX-last.x)/dt*1000;start.vy=(e.clientY-last.y)/dt*1000;start.last={x:e.clientX,y:e.clientY,t:e.timeStamp};}
return{...s,translationX:e.clientX-start.x,translationY:e.clientY-start.y,velocityX:start.vx||0,velocityY:start.vy||0,numberOfPointers:down.size||1,scale:1,rotation:0,...more};};
const say=(g,name,...a)=>{const f=g.calls[name];if(f)f(...a);};
const apart=()=>{const[a,b]=[...down.values()];return{d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,r:Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX),focalX:(a.clientX+b.clientX)/2,focalY:(a.clientY+b.clientY)/2};};
const range=(v,d)=>v===undefined?[-d,d]:Array.isArray(v)?v:v<0?[v,Infinity]:[-Infinity,v];
const begin=(e)=>{if(e.button)return;down.set(e.pointerId,e);
if(down.size===2){first=apart();for(const g of all(get()))if((g.type==="pinch"||g.type==="rotation")&&g.set.enabled!==false){on.set(g.at,"on");say(g,"onBegin",event(e));say(g,"onStart",event(e,{scale:1,rotation:0,...first}));}return;}
if(down.size>1)return;start={x:e.clientX,y:e.clientY,t:e.timeStamp,last:{x:e.clientX,y:e.clientY,t:e.timeStamp},far:0};on=new Map();
for(const g of all(get())){if(g.set.enabled===false)continue;say(g,"onTouchesDown",{allTouches:[spot(e)],changedTouches:[spot(e)]},{activate(){},fail(){},begin(){},end(){}});say(g,"onBegin",event(e));if(g.type==="pan"&&g.set.minDistance===0){on.set(g.at,"on");say(g,"onStart",event(e));}}
hold=setTimeout(()=>{for(const g of all(get()))if((g.type==="long"||(g.type==="pan"&&g.set.activateAfterLongPress))&&g.set.enabled!==false&&start&&start.far<12){on.set(g.at,"on");say(g,"onStart",event(e));}},(all(get()).find((g)=>g.type==="long")||{set:{}}).set.minDuration||500);};
const go=(e)=>{if(!down.has(e.pointerId)||!start)return;down.set(e.pointerId,e);if(down.size===2&&first){const n=apart();for(const g of all(get()).filter((x)=>on.has(x.at)))if(g.type==="pinch"||g.type==="rotation"){const v=event(e,{scale:n.d/first.d,rotation:n.r-first.r,focalX:n.focalX,focalY:n.focalY});say(g,"onUpdate",v);say(g,"onChange",v);}return;}
const v=event(e),dx=v.translationX,dy=v.translationY;start.far=Math.max(start.far,Math.hypot(dx,dy));
for(const g of all(get())){if(g.set.enabled===false)continue;say(g,"onTouchesMove",{allTouches:[spot(e)],changedTouches:[spot(e)]},{activate(){},fail(){},begin(){},end(){}});if(g.type!=="pan"||on.get(g.at)==="off")continue;
if(!on.has(g.at)){const X=g.set.activeOffsetX,Y=g.set.activeOffsetY,fx=g.set.failOffsetX,fy=g.set.failOffsetY;if((fx!==undefined&&(dx<range(fx)[0]||dx>range(fx)[1]))||(fy!==undefined&&(dy<range(fy)[0]||dy>range(fy)[1]))){on.set(g.at,"off");continue;}
const over=X!==undefined||Y!==undefined?(X!==undefined&&(dx<range(X)[0]||dx>range(X)[1]))||(Y!==undefined&&(dy<range(Y)[0]||dy>range(Y)[1])):start.far>=(g.set.minDistance===undefined?8:g.set.minDistance);if(!over||g.set.activateAfterLongPress)continue;on.set(g.at,"on");say(g,"onStart",v);}
const c={...v,changeX:e.clientX-(px[g.at]===undefined?start.x:px[g.at]),changeY:e.clientY-(py[g.at]===undefined?start.y:py[g.at])};px[g.at]=e.clientX;py[g.at]=e.clientY;say(g,"onUpdate",c);say(g,"onChange",c);}};
const end=(e)=>{if(!down.has(e.pointerId)||!start)return;const v=event(e);down.delete(e.pointerId);if(down.size){first=null;return;}clearTimeout(hold);const ok=e.type!=="pointercancel",quick=e.timeStamp-start.t,list=all(get());
for(const g of list){if(g.set.enabled===false)continue;say(g,"onTouchesUp",{allTouches:[],changedTouches:[spot(e)]},{activate(){},fail(){},begin(){},end(){}});px[g.at]=py[g.at]=undefined;if(on.get(g.at)==="on"){say(g,"onEnd",v,ok);say(g,"onFinalize",v,ok);}
else if(g.type==="fling"&&ok&&start.far>30&&quick<700){const dx=v.translationX,dy=v.translationY,way=Math.abs(dx)>Math.abs(dy)?dx>0?1:2:dy>0?8:4;if((g.set.direction||1)&way){say(g,"onStart",v);say(g,"onEnd",v,true);}say(g,"onFinalize",v,true);}
else if(g.type!=="tap")say(g,"onFinalize",v,false);}
const tapped=list.filter((g)=>g.type==="tap"&&g.set.enabled!==false);if(ok&&tapped.length&&start.far<12&&!list.some((g)=>on.get(g.at)==="on")&&quick<(tapped[0].set.maxDuration||500)){taps+=1;const most=Math.max(...tapped.map((g)=>g.set.numberOfTaps||1));clearTimeout(wait);
const fire=()=>{const n=taps;taps=0;for(const g of tapped)if((g.set.numberOfTaps||1)===n||(n>most&&(g.set.numberOfTaps||1)===most)){say(g,"onStart",v);say(g,"onEnd",v,true);say(g,"onFinalize",v,true);}};if(taps>=most)fire();else wait=setTimeout(fire,260);}
start=null;first=null;};
host.addEventListener("pointerdown",begin);addEventListener("pointermove",go);addEventListener("pointerup",end);addEventListener("pointercancel",end);
return()=>{host.removeEventListener("pointerdown",begin);removeEventListener("pointermove",go);removeEventListener("pointerup",end);removeEventListener("pointercancel",end);clearTimeout(hold);clearTimeout(wait);};};
const GestureDetector=({gesture:g,children})=>{const host=useRef(null),last=useRef(g);last.current=g;useEffect(()=>{const el=host.current;const box=el.firstElementChild;if(box&&all(g).some((x)=>x.type!=="tap"&&x.type!=="native")){box.style.touchAction="none";box.style.userSelect="none";}return track(el,()=>last.current);},[]);return h("div",{ref:host,style:{display:"contents"}},children);};
const old=(type)=>({children,onGestureEvent,onHandlerStateChange,onActivated,onBegan,onEnded,enabled,direction,numberOfTaps,minDurationMs,minDist})=>{const last=useRef({});last.current={onGestureEvent,onHandlerStateChange,onActivated,onBegan,onEnded};
const g=useMemo(()=>{const o=Gesture[type]();const tell=(state,was,v)=>{const c=last.current,e={nativeEvent:{...v,state,oldState:was}};if(c.onHandlerStateChange)c.onHandlerStateChange(e);if(state===4&&c.onActivated)c.onActivated(e);if(state===5&&c.onEnded)c.onEnded(e);if(state===2&&c.onBegan)c.onBegan(e);};
o.onBegin((v)=>tell(2,0,v));o.onStart((v)=>tell(4,2,v));o.onUpdate((v)=>{const f=last.current.onGestureEvent;if(typeof f==="function")f({nativeEvent:{...v,state:4}});});o.onEnd((v)=>tell(5,4,v));if(direction)o.direction(direction);if(numberOfTaps)o.numberOfTaps(numberOfTaps);if(minDurationMs)o.minDuration(minDurationMs);if(minDist!==undefined)o.minDistance(minDist);return o;},[]);g.set.enabled=enabled!==false;
return h(GestureDetector,{gesture:g},children);};
const Root=forwardRef(({style,...p},ref)=>h(RN.View,{...p,ref,style:[{flex:1},style]}));
const use=(type)=>(o={})=>{const g=Gesture[type]();for(const[k,v]of Object.entries(o))g[k](v&&v.__shared?v.value:v);return g;};
module.exports={__esModule:true,State,Directions,Gesture,GestureDetector,GestureHandlerRootView:Root,gestureHandlerRootHOC:(C)=>(p)=>h(Root,{},h(C,p)),PanGestureHandler:old("Pan"),TapGestureHandler:old("Tap"),LongPressGestureHandler:old("LongPress"),FlingGestureHandler:old("Fling"),PinchGestureHandler:old("Pinch"),RotationGestureHandler:old("Rotation"),NativeViewGestureHandler:({children})=>children,
usePanGesture:use("Pan"),useTapGesture:use("Tap"),useLongPressGesture:use("LongPress"),useFlingGesture:use("Fling"),usePinchGesture:use("Pinch"),useRotationGesture:use("Rotation"),useSimultaneousGestures:Gesture.Simultaneous,useExclusiveGestures:Gesture.Exclusive,useCompetingGestures:Gesture.Race,
ScrollView:RN.ScrollView,FlatList:RN.FlatList,Switch:RN.Switch,TextInput:RN.TextInput,TouchableOpacity:RN.TouchableOpacity,TouchableHighlight:RN.TouchableHighlight,TouchableWithoutFeedback:RN.TouchableWithoutFeedback,TouchableNativeFeedback:RN.TouchableOpacity,Pressable:RN.Pressable,RectButton:RN.TouchableOpacity,BorderlessButton:RN.TouchableOpacity,BaseButton:RN.TouchableOpacity,Swipeable:RN.View,DrawerLayout:RN.View,RefreshControl:RN.RefreshControl};
`;

const PARTS = String.raw`${HEAD}
const RN=require("react-native");
const from=(s)=>!s?"":typeof s==="string"?s:s.uri||s.default||"";
/** Sound, by the calls of expo-av. */
class Sound{constructor(){this.a=new Audio();this.a.preload="auto";this.tell=null;for(const n of["timeupdate","play","pause","ended"])this.a.addEventListener(n,()=>this.tell&&this.tell(this.state(n==="ended")));}
static async createAsync(source,first,tell){const s=new Sound();s.tell=tell||null;const status=await s.loadAsync(source,first);return{sound:s,status};}
state(end){return{isLoaded:Boolean(this.a.src),isPlaying:!this.a.paused,didJustFinish:Boolean(end),positionMillis:this.a.currentTime*1000,durationMillis:(this.a.duration||0)*1000,volume:this.a.volume,isLooping:this.a.loop,isMuted:this.a.muted,rate:this.a.playbackRate};}
async loadAsync(source,o={}){this.a.src=from(source);await this.setStatusAsync(o);return this.state();}
async setStatusAsync(o={}){if(o.volume!==undefined)this.a.volume=Math.min(1,Math.max(0,o.volume));if(o.isLooping!==undefined)this.a.loop=o.isLooping;if(o.isMuted!==undefined)this.a.muted=o.isMuted;if(o.rate)this.a.playbackRate=o.rate;if(o.positionMillis!==undefined)this.a.currentTime=o.positionMillis/1000;if(o.shouldPlay)this.start();else if(o.shouldPlay===false)this.a.pause();return this.state();}
start(){const p=this.a.play();if(p)p.catch(()=>{});}async playAsync(){this.start();return this.state();}async replayAsync(o){this.a.currentTime=0;if(o)await this.setStatusAsync(o);this.start();return this.state();}async playFromPositionAsync(ms){this.a.currentTime=ms/1000;this.start();return this.state();}
async pauseAsync(){this.a.pause();return this.state();}async stopAsync(){this.a.pause();this.a.currentTime=0;return this.state();}async unloadAsync(){this.a.pause();this.a.removeAttribute("src");return this.state();}async setPositionAsync(ms){this.a.currentTime=ms/1000;return this.state();}
async setVolumeAsync(volume){return this.setStatusAsync({volume});}async setIsLoopingAsync(isLooping){return this.setStatusAsync({isLooping});}async setIsMutedAsync(isMuted){return this.setStatusAsync({isMuted});}async setRateAsync(rate){return this.setStatusAsync({rate});}async getStatusAsync(){return this.state();}setOnPlaybackStatusUpdate(f){this.tell=f;}}
const player=(source)=>{const a=new Audio(from(source));a.preload="auto";const p={get playing(){return!a.paused;},get volume(){return a.volume;},set volume(v){a.volume=Math.min(1,Math.max(0,v));},get loop(){return a.loop;},set loop(v){a.loop=v;},get muted(){return a.muted;},set muted(v){a.muted=v;},get currentTime(){return a.currentTime;},get duration(){return a.duration||0;},isLoaded:true,
play(){if(a.ended)a.currentTime=0;const w=a.play();if(w)w.catch(()=>{});},pause(){a.pause();},seekTo:async(s)=>{a.currentTime=s;},replace(s){a.src=from(s);},remove(){a.pause();},release(){a.pause();},setPlaybackRate(r){a.playbackRate=r;},addListener:()=>({remove(){}})};return p;};
const usePlayer=(source)=>{const p=useMemo(()=>player(source),[]);useEffect(()=>()=>p.pause(),[]);return p;};
const guard=(name)=>new Proxy({},{get:(t,k)=>k==="then"?undefined:/^[A-Z]/.test(String(k))?nothing:later});
/** Colors from one end to the other, by the calls of expo-linear-gradient. */
const LinearGradient=forwardRef(({colors=[],locations,start,end,style,...p},ref)=>{const at=(v,d)=>!v?d:Array.isArray(v)?{x:v[0],y:v[1]}:v,s=at(start,{x:.5,y:0}),e=at(end,{x:.5,y:1});const turn=Math.atan2(e.y-s.y,e.x-s.x)*180/Math.PI+90;
return h(RN.View,{...p,ref,style:[style,{backgroundImage:"linear-gradient("+turn+"deg, "+colors.map((c,i)=>c+(locations?" "+locations[i]*100+"%":"")).join(", ")+")"}]});});
/** Letters: a file of the project, or one of Google's fonts, which the page brings under its own name. */
const known=new Set();const letters=async(map,file)=>{if(typeof map==="string")map={[map]:file};for(const[name,what]of Object.entries(map||{})){if(known.has(name)||!what)continue;known.add(name);try{
if(what.google){const all=Array.from(document.querySelectorAll("style"),(s)=>s.textContent).join("").match(/@font-face\{[^}]*\}/g)||[];const own=all.filter((r)=>r.includes('font-family:"'+what.google+'"'));const near=own.map((r)=>[Math.abs((parseInt((/font-weight:(\d+)/.exec(r)||[])[1])||400)-what.weight),r]).sort((a,b)=>a[0]-b[0])[0];const src=near&&/src:url\(([^)]+)\)/.exec(near[1]);if(src){const f=new FontFace(name,"url("+src[1]+")");document.fonts.add(await f.load());}}
else{const f=new FontFace(name,"url("+from(what)+")");document.fonts.add(await f.load());}}catch(e){}}};
const useFonts=(map)=>{const[ok,set]=useState(false);useEffect(()=>{let live=true;letters(map).then(()=>live&&set(true));return()=>{live=false;};},[]);return[ok,null];};
const buzz=(ms)=>async()=>{try{navigator.vibrate&&navigator.vibrate(ms);}catch(e){}};
const none={top:0,bottom:0,left:0,right:0},frame=()=>({x:0,y:0,width:innerWidth,height:innerHeight});
const kept=(space)=>({getItem:async(k)=>localStorage.getItem(space+k),setItem:async(k,v)=>localStorage.setItem(space+k,String(v)),removeItem:async(k)=>localStorage.removeItem(space+k)});
const K=kept("");const AsyncStorage={...K,mergeItem:async(k,v)=>localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)||"{}"),...JSON.parse(v)})),getAllKeys:async()=>Array.from({length:localStorage.length},(x,i)=>localStorage.key(i)),multiGet:async(ks)=>ks.map((k)=>[k,localStorage.getItem(k)]),multiSet:async(ps)=>ps.forEach(([k,v])=>localStorage.setItem(k,v)),multiRemove:async(ks)=>ks.forEach((k)=>localStorage.removeItem(k)),clear:async()=>localStorage.clear()};
const picture=({source,contentFit,contentPosition,placeholder,transition,cachePolicy,recyclingKey,resizeMode,style,...p},ref)=>h(RN.Image,{...p,ref,source:from(source),style,resizeMode:resizeMode||{cover:"cover",contain:"contain",fill:"stretch",none:"center"}[contentFit]||"cover"});
/** Drawings, by the calls of react-native-svg: a browser knows all of them. */
const shape=(tag)=>forwardRef(({onPress,onPressIn,onPressOut,style,testID,accessibilityLabel,rotation,origin,originX,originY,x,y,scale,transform,children,...p},ref)=>{const o={...p};const box=/^(?:svg|rect|text|tspan|image|use|foreignObject|mask|pattern)$/.test(tag);if(box){if(x!==undefined)o.x=x;if(y!==undefined)o.y=y;}
const list=[];if(!box&&(x||y))list.push("translate("+(x||0)+" "+(y||0)+")");if(Array.isArray(transform))for(const t of transform)for(const[k,v]of Object.entries(t))list.push(k==="translateX"?"translate("+v+" 0)":k==="translateY"?"translate(0 "+v+")":k==="rotate"?"rotate("+parseFloat(v)*(/rad/.test(v)?57.2958:1)+")":k+"("+v+")");else if(typeof transform==="string")list.push(transform);
const mid=origin?String(origin).split(/[,\s]+/):[originX||0,originY||0];if(rotation)list.push("rotate("+rotation+" "+mid.join(" ")+")");if(scale!==undefined)list.push("scale("+scale+")");if(list.length)o.transform=list.join(" ");if(o.xlinkHref||tag==="image")o.href=from(o.href||o.xlinkHref);delete o.xlinkHref;
return h(tag,{...o,ref,style:RN.StyleSheet.flatten(style),"aria-label":accessibilityLabel,onClick:onPress,onPointerDown:onPressIn,onPointerUp:onPressOut},children);});
const shapes={};for(const[name,tag]of Object.entries({Svg:"svg",Circle:"circle",Ellipse:"ellipse",G:"g",Text:"text",TSpan:"tspan",TextPath:"textPath",Path:"path",Polygon:"polygon",Polyline:"polyline",Line:"line",Rect:"rect",Use:"use",Image:"image",Symbol:"symbol",Defs:"defs",LinearGradient:"linearGradient",RadialGradient:"radialGradient",Stop:"stop",ClipPath:"clipPath",Pattern:"pattern",Mask:"mask",Filter:"filter",FeGaussianBlur:"feGaussianBlur",FeOffset:"feOffset",FeMerge:"feMerge",FeMergeNode:"feMergeNode",FeColorMatrix:"feColorMatrix",ForeignObject:"foreignObject",Marker:"marker"}))shapes[name]=shape(tag);
const register=(C)=>require("react-dom/client").createRoot(document.getElementById("root")).render(h(C,{}));
class MMKV{constructor(o={}){this.s=(o.id||"mmkv")+":";}set(k,v){localStorage.setItem(this.s+k,JSON.stringify(v));}get(k){const v=localStorage.getItem(this.s+k);return v===null?undefined:JSON.parse(v);}getString(k){return this.get(k);}getNumber(k){return this.get(k);}getBoolean(k){return this.get(k);}contains(k){return localStorage.getItem(this.s+k)!==null;}delete(k){localStorage.removeItem(this.s+k);}remove(k){this.delete(k);}clearAll(){for(const k of this.getAllKeys())this.delete(k);}getAllKeys(){return Object.keys(localStorage).filter((k)=>k.startsWith(this.s)).map((k)=>k.slice(this.s.length));}addOnValueChangedListener(){return{remove(){}};}}
const senses={isAvailableAsync:async()=>false,setUpdateInterval(){},addListener:()=>({remove(){}}),removeAllListeners(){},requestPermissionsAsync:async()=>({status:"denied",granted:false}),getPermissionsAsync:async()=>({status:"denied",granted:false})};
const tilt=(event,read)=>({...senses,isAvailableAsync:async()=>"DeviceMotionEvent"in window,addListener(f){const on=(e)=>{const v=read(e);if(v)f(v);};addEventListener(event,on);return{remove:()=>removeEventListener(event,on)};}});
const Haptics={impactAsync:buzz(12),notificationAsync:buzz([12,60,20]),selectionAsync:buzz(6),performAndroidHapticsAsync:buzz(10),ImpactFeedbackStyle:{Light:"light",Medium:"medium",Heavy:"heavy",Soft:"soft",Rigid:"rigid"},NotificationFeedbackType:{Success:"success",Warning:"warning",Error:"error"},AndroidHaptics:{}};
const ready={hideAsync:later,preventAutoHideAsync:async()=>true,setOptions(){},hide(){}};
const SETS={
"expo":{registerRootComponent:register,useEvent:nothing,useEventListener(){},isRunningInExpoGo:()=>false},
"expo-status-bar":{StatusBar:nothing,setStatusBarStyle(){},setStatusBarHidden(){}},
"react-native-safe-area-context":{SafeAreaProvider:({children})=>children,SafeAreaView:RN.View,SafeAreaInsetsContext:{Consumer:({children})=>children(none),Provider:({children})=>children},useSafeAreaInsets:()=>none,useSafeAreaFrame:frame,initialWindowMetrics:{insets:none,frame:frame()}},
"expo-linear-gradient":{LinearGradient},"react-native-linear-gradient":{default:LinearGradient,LinearGradient},
"expo-haptics":Haptics,"react-native-haptic-feedback":{default:{trigger:buzz(12)},trigger:buzz(12)},
"expo-av":{Audio:{Sound,setAudioModeAsync:later,setIsEnabledAsync:later,requestPermissionsAsync:async()=>({status:"denied",granted:false}),Recording:class{},INTERRUPTION_MODE_IOS_DO_NOT_MIX:1},InterruptionModeIOS:{},InterruptionModeAndroid:{},Video:forwardRef(({source,shouldPlay,isLooping,isMuted,useNativeControls,resizeMode,style,...p},ref)=>h("video",{ref,src:from(source),autoPlay:shouldPlay,loop:isLooping,muted:isMuted,controls:useNativeControls,playsInline:true,style:RN.StyleSheet.flatten(style)})),ResizeMode:{CONTAIN:"contain",COVER:"cover",STRETCH:"stretch"}},
"expo-audio":{useAudioPlayer:usePlayer,createAudioPlayer:player,useAudioPlayerStatus:(p)=>({playing:p.playing,isLoaded:true,currentTime:p.currentTime,duration:p.duration}),setAudioModeAsync:later,setIsAudioActiveAsync:later,AudioModule:guard(),useAudioRecorder:()=>({}),RecordingPresets:{}},
"@react-native-async-storage/async-storage":{default:AsyncStorage,...AsyncStorage,useAsyncStorage:(k)=>({getItem:()=>AsyncStorage.getItem(k),setItem:(v)=>AsyncStorage.setItem(k,v),removeItem:()=>AsyncStorage.removeItem(k)})},
"react-native-mmkv":{MMKV,createMMKV:(o)=>new MMKV(o)},
"expo-secure-store":{getItemAsync:K.getItem,setItemAsync:K.setItem,deleteItemAsync:K.removeItem,getItem:(k)=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),isAvailableAsync:async()=>true},
"expo-splash-screen":{default:ready,...ready},"expo-keep-awake":{useKeepAwake(){},activateKeepAwakeAsync:later,activateKeepAwake(){},deactivateKeepAwake(){}},
"expo-font":{useFonts,loadAsync:letters,isLoaded:(n)=>known.has(n)},"expo-asset":{Asset:{fromModule:(m)=>({uri:from(m),localUri:from(m),downloadAsync:later}),loadAsync:later},useAssets:(l)=>[[].concat(l).map((m)=>({uri:from(m),localUri:from(m)})),undefined]},
"expo-constants":{default:{expoConfig:{name:"Game",version:"1.0.0",extra:{}},statusBarHeight:0,platform:{web:{}},manifest:{},isDevice:false,executionEnvironment:"standalone"}},
"expo-blur":{BlurView:forwardRef(({intensity=50,tint,style,experimentalBlurMethod,...p},ref)=>h(RN.View,{...p,ref,style:[{backdropFilter:"blur("+intensity/6+"px)",backgroundColor:/dark/i.test(tint||"")?"rgba(20,20,24,.45)":"rgba(255,255,255,.2)"},style]}))},
"expo-image":{Image:Object.assign(forwardRef(picture),{prefetch:async()=>true,clearMemoryCache:later,clearDiskCache:later}),ImageBackground:({children,style,...p})=>h(RN.View,{style},h(picture,{...p,style:RN.StyleSheet.absoluteFill}),children)},
"expo-device":{isDevice:false,deviceName:"Browser",osName:"web",modelName:null,getDeviceTypeAsync:async()=>1,DeviceType:{UNKNOWN:0,PHONE:1,TABLET:2,DESKTOP:3}},"expo-crypto":{randomUUID:()=>crypto.randomUUID(),getRandomBytes:(n)=>crypto.getRandomValues(new Uint8Array(n)),digestStringAsync:async(a,t)=>t,CryptoDigestAlgorithm:{SHA256:"SHA-256"}},
"expo-sensors":{Accelerometer:tilt("devicemotion",(e)=>{const a=e.accelerationIncludingGravity;return a&&a.x!==null?{x:a.x/9.81,y:a.y/9.81,z:a.z/9.81}:null;}),Gyroscope:tilt("devicemotion",(e)=>{const r=e.rotationRate;return r&&r.beta!==null?{x:r.beta/57.3,y:r.gamma/57.3,z:r.alpha/57.3}:null;}),DeviceMotion:tilt("deviceorientation",(e)=>e.beta===null?null:{rotation:{alpha:e.alpha/57.3,beta:e.beta/57.3,gamma:e.gamma/57.3}}),Magnetometer:senses,Barometer:senses,Pedometer:senses,LightSensor:senses},
"expo-screen-orientation":{lockAsync:later,unlockAsync:later,getOrientationAsync:async()=>1,addOrientationChangeListener:()=>({remove(){}}),removeOrientationChangeListener(){},OrientationLock:{},Orientation:{}},"expo-navigation-bar":{setVisibilityAsync:later,setBackgroundColorAsync:later,setBehaviorAsync:later,setButtonStyleAsync:later},"expo-system-ui":{setBackgroundColorAsync:later},
"expo-linking":{createURL:(p)=>p,openURL:async(u)=>{window.open(u);},useURL:nothing,parse:()=>({})},"expo-web-browser":{openBrowserAsync:async(u)=>{window.open(u);return{type:"opened"};},maybeCompleteAuthSession(){}},"expo-clipboard":{setStringAsync:(t)=>navigator.clipboard.writeText(t).then(()=>true,()=>false),getStringAsync:async()=>""},"expo-sharing":{isAvailableAsync:async()=>false,shareAsync:later},
"expo-symbols":{SymbolView:({size=24,tintColor,style})=>h(RN.View,{style:[{width:size,height:size,borderRadius:size/2,borderWidth:2,borderColor:tintColor||"currentColor"},style]})},"expo-speech":{speak(t,o={}){try{const u=new SpeechSynthesisUtterance(t);u.rate=o.rate||1;u.pitch=o.pitch||1;if(o.language)u.lang=o.language;if(o.onDone)u.onend=o.onDone;speechSynthesis.speak(u);}catch(e){}},stop(){try{speechSynthesis.cancel();}catch(e){}},isSpeakingAsync:async()=>false},
"expo-localization":{getLocales:()=>[{languageCode:navigator.language.slice(0,2),languageTag:navigator.language}],locale:navigator.language,useLocales:()=>[{languageCode:navigator.language.slice(0,2)}]},"expo-application":{nativeApplicationVersion:"1.0.0"},"expo-updates":{reloadAsync:async()=>location.reload(),checkForUpdateAsync:async()=>({isAvailable:false})},"expo-store-review":{isAvailableAsync:async()=>false,requestReview:later},
"react-native-svg":{...shapes,default:shapes.Svg,SvgXml:({xml,width,height,style})=>h("div",{style:{width,height,...RN.StyleSheet.flatten(style)},dangerouslySetInnerHTML:{__html:xml}})},
"react-native-screens":{enableScreens(){},Screen:RN.View,ScreenContainer:RN.View},"react-native-worklets":{runOnJS:(f)=>f,runOnUI:(f)=>f,scheduleOnRN:(f,...a)=>f(...a),scheduleOnUI:(f,...a)=>f(...a)},"nativewind":{styled:(C)=>C,cssInterop:(C)=>C,remapProps:(C)=>C,useColorScheme:()=>({colorScheme:RN.useColorScheme(),setColorScheme(){},toggleColorScheme(){}}),vars:(v)=>v},
"react-native-confetti-cannon":{default:nothing},"react-native-url-polyfill":{}};
module.exports=SETS;
`;

/** Icons by a name in kebab case, from whichever set: the nearest drawing we have, see iconFor(). */
const VECTORS = String.raw`${HEAD}
const RN=require("react-native"),ICONS=__VECTORS__;
const Icon=forwardRef(({name,size=24,color="#000",style,onPress,suppressHighlighting,...p},ref)=>{const full=/(?:-sharp|-solid)?$/.test(name||"")&&/^(?:heart|star|play|pause|square|circle|bookmark|flame|flash)$/.test(name||"");
const s=RN.StyleSheet.flatten(style)||{};const c=s.color||color;return h("svg",{ref,xmlns:"http://www.w3.org/2000/svg",width:s.fontSize||size,height:s.fontSize||size,viewBox:"0 0 24 24",fill:full?c:"none",stroke:c,strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",onClick:onPress,"aria-hidden":!p.accessibilityLabel,"aria-label":p.accessibilityLabel,style:{flexShrink:0,...s,color:undefined,fontSize:undefined,transform:undefined,margin:s.margin}},(ICONS[name]||[["circle",{cx:12,cy:12,r:9}]]).map(([tag,a],i)=>h(tag,{...a,key:i})));});
Icon.glyphMap={};Icon.font={};Icon.loadFont=later;Icon.Button=({children,name,size,color="#fff",backgroundColor="#2457e6",...p})=>h(RN.TouchableOpacity,{...p,style:{flexDirection:"row",alignItems:"center",gap:8,padding:10,borderRadius:8,backgroundColor}},h(Icon,{name,size,color}),typeof children==="string"?h(RN.Text,{style:{color,fontWeight:"600"}},children):children);
module.exports={__esModule:true,default:Icon,createIconSet:()=>Icon,createIconSetFromIcoMoon:()=>Icon};for(const n of"Ionicons MaterialIcons MaterialCommunityIcons FontAwesome FontAwesome5 FontAwesome6 Feather AntDesign Entypo EvilIcons Foundation Octicons SimpleLineIcons Zocial Fontisto".split(" "))module.exports[n]=Icon;
`;

/** Pages: expo-router by the project's files, and React Navigation by its lists of screens. */
const ROUTER = String.raw`${HEAD}
const RN=require("react-native"),N=require("nexora/next-pages"),{go,back,here,useHere,canGoBack}=N.core;
const Inside=createContext(null);
const address=(to)=>{if(typeof to!=="object"||!to)return String(to||"/").replace(/\/\([^)]*\)/g,"").replace(/\/index$/,"")||"/";let path=String(to.pathname||"/").replace(/\/\([^)]*\)/g,"").replace(/\/index$/,"")||"/";const q=new URLSearchParams();for(const[k,v]of Object.entries(to.params||{})){if(v===undefined)continue;if(path.includes("["+k+"]"))path=path.replace("["+k+"]",encodeURIComponent(v));else q.set(k,String(v));}return path+(String(q)?"?"+q:"");};
const router={push:(to)=>go(address(to)),navigate:(to)=>go(address(to)),replace:(to)=>go(address(to),{replace:true}),back:()=>back(),canGoBack,dismiss:()=>back(),dismissAll:()=>go("/",{replace:true}),dismissTo:(to)=>go(address(to)),setParams:(p)=>{const now=here(),q=new URLSearchParams(now.searchStr);for(const[k,v]of Object.entries(p))q.set(k,String(v));go(now.pathname+"?"+q,{replace:true});},prefetch(){}};
const useParams=()=>{const now=useHere();return useMemo(()=>({...Object.fromEntries(new URLSearchParams(now.searchStr)),...(now.params||{})}),[now]);};
const inPage=(kids)=>React.Children.toArray(kids).filter((k)=>k&&k.props&&k.props.name!==undefined).map((k)=>k.props);
const Child=()=>useContext(Inside);
const named=(path)=>path.replace(/^\/+/,"").replace(/^\([^)]*\)\/?/,"")||"index";
const plain=(name)=>"/"+String(name).replace(/\([^)]*\)\/?/g,"").replace(/(?:^|\/)index$/,"");
const Own=createContext(null);
const Bar=({title,o})=>h(RN.View,{style:[{height:52,flexDirection:"row",alignItems:"center",paddingHorizontal:8,backgroundColor:"#fff",borderBottomWidth:1,borderBottomColor:"rgba(0,0,0,.1)"},o.headerStyle]},canGoBack()?h(RN.TouchableOpacity,{onPress:()=>back(),accessibilityLabel:"Back",style:{width:44,height:44,alignItems:"center",justifyContent:"center"}},h(RN.Text,{style:{fontSize:26,color:o.headerTintColor||"#16181d"}},"\u2039")):h(RN.View,{style:{width:12}}),h(RN.Text,{style:[{fontSize:18,fontWeight:"600",color:o.headerTintColor||"#16181d"},o.headerTitleStyle]},title));
const look=(v,a)=>typeof v==="function"?v(a):v||{};
function Stack({children,screenOptions}){const now=useHere(),child=Child();const[own,setOwn]=useState({});const mine=inPage(children).find((s)=>plain(s.name)===now.pathname);const a={route:{name:named(now.pathname),params:now.params||{}},navigation:useNavigation()};const o={...look(screenOptions,a),...look(mine&&mine.options,a),...(own.at===now.key?own.o:{})};
const nested=useContext(Own);const title=typeof o.headerTitle==="string"?o.headerTitle:o.title!==undefined?o.title:named(now.pathname);
return h(Own.Provider,{value:setOwn},h(RN.View,{style:[{flex:1},o.contentStyle]},o.headerShown===false||nested?null:o.header?o.header({options:o,route:a.route,navigation:a.navigation}):h(Bar,{title,o}),h(RN.View,{key:now.key,style:{flex:1}},child)));}
const Screen=({options})=>{const set=useContext(Own),now=useHere(),text=JSON.stringify(options||{},(k,v)=>typeof v==="function"?undefined:v);useEffect(()=>{if(set&&options)set({at:now.key,o:options});},[text,now.key]);return null;};
Stack.Screen=Screen;Stack.Protected=({guard,children})=>guard?children:null;
function Tabs({children,screenOptions}){const now=useHere(),child=Child(),list=inPage(children),navigation=useNavigation();const shown=list.map((s)=>({...s,o:{...look(screenOptions,{route:{name:s.name},navigation}),...look(s.options,{route:{name:s.name},navigation})}})).filter((s)=>s.o.href!==null);const cur=shown.find((s)=>plain(s.name)===now.pathname)||shown[0]||{o:look(screenOptions,{route:{name:"index"},navigation})};const o=cur.o;
const hidden=o.tabBarStyle&&RN.StyleSheet.flatten(o.tabBarStyle).display==="none";
return h(RN.View,{style:{flex:1}},o.headerShown===false?null:h(Bar,{title:o.title||named(cur.name||""),o}),h(RN.View,{key:now.key,style:{flex:1}},child),hidden?null:h(RN.View,{accessibilityRole:"tablist",style:[{flexDirection:"row",minHeight:56,backgroundColor:"#fff",borderTopWidth:1,borderTopColor:"rgba(0,0,0,.1)"},o.tabBarStyle,{position:"relative"}]},shown.map((s)=>{const on=s===cur,color=on?s.o.tabBarActiveTintColor||"#2457e6":s.o.tabBarInactiveTintColor||"#6b7280";return h(RN.TouchableOpacity,{key:s.name,accessibilityRole:"tab",accessibilityState:{selected:on},onPress:()=>go(plain(s.name)),style:{flex:1,alignItems:"center",justifyContent:"center",paddingVertical:6}},s.o.tabBarIcon?s.o.tabBarIcon({color,size:24,focused:on}):null,s.o.tabBarShowLabel===false?null:typeof s.o.tabBarLabel==="function"?s.o.tabBarLabel({focused:on,color}):h(RN.Text,{style:[{fontSize:11,color},s.o.tabBarLabelStyle]},s.o.tabBarLabel||s.o.title||named(s.name)));})));}
Tabs.Screen=Screen;Tabs.Protected=Stack.Protected;
const Link=forwardRef(({href,asChild,replace,push,children,onPress,style,...p},ref)=>{const press=(e)=>{if(onPress)onPress(e);const to=address(href);if(/^[a-z]+:/i.test(to))window.open(to);else go(to,{replace});};if(asChild){const one=React.Children.only(children);return React.cloneElement(one,{...p,ref,onPress:(e)=>{if(one.props.onPress)one.props.onPress(e);press(e);}});}return h(RN.Text,{...p,ref,style,accessibilityRole:"link",onPress:press},children);});
const useFocusEffect=(f)=>{useEffect(f,[f]);};
const useNavigation=()=>useMemo(()=>({navigate:(to,params)=>go(address(/^[/.]/.test(to)?{pathname:to,params}:{pathname:"/"+to,params})),push:(to,params)=>go(address({pathname:/^\//.test(to)?to:"/"+to,params})),replace:(to,params)=>go(address({pathname:/^\//.test(to)?to:"/"+to,params}),{replace:true}),goBack:()=>back(),canGoBack,reset(){go("/",{replace:true});},setOptions(){},addListener:()=>()=>{},getParent:()=>undefined,isFocused:()=>true,dispatch(){},popToTop:()=>go("/",{replace:true})}),[]);
const Redirect=({href})=>{useEffect(()=>{go(address(href),{replace:true});},[]);return null;};
const Pages=({pages,lost})=>h(N.Pages,{lost,pages:useMemo(()=>pages.map((p)=>({...p,frames:p.frames.map((F)=>({children})=>h(Inside.Provider,{value:children},h(F,{})))})),[])});
const theme=(dark)=>({dark,colors:dark?{primary:"#4c8dff",background:"#0d0f14",card:"#16181f",text:"#f2f3f7",border:"#2b2f38",notification:"#ff5a4d"}:{primary:"#2457e6",background:"#f4f5f8",card:"#fff",text:"#16181d",border:"#d9dce3",notification:"#d92d20"},fonts:{}});
const ThemeOf=createContext(theme(false)),ThemeProvider=({value,children})=>h(ThemeOf.Provider,{value:value||theme(false)},children);
const expo={Pages,Stack,Tabs,Drawer:Stack,Slot:Child,Link,Redirect,router,useRouter:()=>{useHere();return router;},useLocalSearchParams:useParams,useGlobalSearchParams:useParams,usePathname:()=>useHere().pathname,useSegments:()=>useHere().pathname.split("/").filter(Boolean),useFocusEffect,useNavigation,useRootNavigationState:()=>({key:"root"}),useIsFocused:()=>true,SplashScreen:{hideAsync:later,preventAutoHideAsync:later},ErrorBoundary:({error})=>h(RN.Text,{},String(error)),withLayoutContext:()=>Stack,ThemeProvider,DarkTheme:theme(true),DefaultTheme:theme(false)};
/** React Navigation keeps its own pile of screens. */
const Nav=createContext(null);let root=null;
const NavigationContainer=forwardRef(({children,theme:t},ref)=>{const nav=useMemo(()=>({current:null}),[]);root=nav;if(ref&&typeof ref==="object")ref.current={navigate:(...a)=>nav.current&&nav.current.navigate(...a),goBack:()=>nav.current&&nav.current.goBack(),reset:(...a)=>nav.current&&nav.current.reset(...a),isReady:()=>true};return h(ThemeProvider,{value:t},children);});
const Here=createContext(null);
const make=(tabs)=>()=>{const Item=()=>null,Group=({children})=>children;
const gather=(kids,more={})=>React.Children.toArray(kids).flatMap((k)=>!k||!k.props?[]:k.type===Item?[{...k.props,options:(a)=>({...look(more,a),...look(k.props.options,a)})}]:k.type===Group||k.type===React.Fragment?gather(k.props.children,k.props.screenOptions):[]);
const Navigator=({children,screenOptions,initialRouteName})=>{const up=useContext(Nav),list=gather(children);const[pile,setPile]=useState(()=>[{name:initialRouteName||list[0].name,params:(list.find((s)=>s.name===(initialRouteName||list[0].name))||{}).initialParams,key:1}]);const[own,setOwn]=useState({});const names=list.map((s)=>s.name).join();
const nav=useMemo(()=>{const has=(n)=>names.split(",").includes(n);const put=(n,params,how)=>{const name=typeof n==="object"?n.name:n,p=typeof n==="object"?n.params:params;if(!has(name)){if(up)up.navigate(name,p);return;}setPile((s)=>{const next={name,params:p,key:Date.now()+Math.random()};if(how==="replace")return[...s.slice(0,-1),next];const old=how==="push"?-1:s.findIndex((x)=>x.name===name);return old>=0&&!tabs?[...s.slice(0,old),{...s[old],params:p||s[old].params}]:[...s,next];});};
return{navigate:(n,p)=>put(n,p),push:(n,p)=>put(n,p,"push"),jumpTo:(n,p)=>put(n,p),replace:(n,p)=>put(n,p,"replace"),goBack:()=>setPile((s)=>{if(s.length>1)return s.slice(0,-1);if(up)up.goBack();return s;}),pop:(n=1)=>setPile((s)=>s.slice(0,Math.max(1,s.length-n))),popTo:(n,p)=>put(n,p),popToTop:()=>setPile((s)=>s.slice(0,1)),reset:(o)=>setPile((o.routes||[]).map((r,i)=>({name:r.name,params:r.params,key:Date.now()+i}))),canGoBack:()=>true,setOptions:(o)=>setOwn((w)=>({...w,...o})),setParams:(p)=>setPile((s)=>[...s.slice(0,-1),{...s[s.length-1],params:{...s[s.length-1].params,...p}}]),addListener:(n,f)=>{if(n==="focus")setTimeout(f,0);return()=>{};},isFocused:()=>true,getParent:()=>up,getState:()=>({index:0,routes:[]}),dispatch(a){if(typeof a==="object"&&a.run)a.run(this);}};},[names]);
if(!up&&root)root.current=nav;const cur=pile[pile.length-1],s=list.find((x)=>x.name===cur.name)||list[0];useEffect(()=>setOwn({}),[cur.key]);const route={name:cur.name,params:cur.params||s.initialParams,key:String(cur.key)},a={route,navigation:nav},o={...look(screenOptions,a),...s.options(a),...own};
const body=s.component?h(s.component,{navigation:nav,route}):typeof s.children==="function"?s.children({navigation:nav,route}):s.getComponent?h(s.getComponent(),{navigation:nav,route}):null;const title=typeof o.headerTitle==="string"?o.headerTitle:o.title||cur.name;
return h(Nav.Provider,{value:nav},h(Here.Provider,{value:route},h(RN.View,{style:{flex:1}},o.headerShown===false||(up&&!tabs)?null:h(RN.View,{style:[{height:52,flexDirection:"row",alignItems:"center",paddingHorizontal:8,backgroundColor:"#fff",borderBottomWidth:1,borderBottomColor:"rgba(0,0,0,.1)"},o.headerStyle]},pile.length>1&&!tabs?h(RN.TouchableOpacity,{onPress:nav.goBack,accessibilityLabel:"Back",style:{width:44,height:44,alignItems:"center",justifyContent:"center"}},h(RN.Text,{style:{fontSize:26,color:o.headerTintColor||"#16181d"}},"\u2039")):h(RN.View,{style:{width:12}}),h(RN.Text,{style:[{flex:1,fontSize:18,fontWeight:"600",color:o.headerTintColor||"#16181d"},o.headerTitleStyle]},title),o.headerRight?o.headerRight({}):null),
h(RN.View,{key:cur.key,style:{flex:1}},body),tabs?h(RN.View,{accessibilityRole:"tablist",style:[{flexDirection:"row",minHeight:56,backgroundColor:"#fff",borderTopWidth:1,borderTopColor:"rgba(0,0,0,.1)"},o.tabBarStyle]},list.map((t)=>{const on=t.name===cur.name,p={...look(screenOptions,{route:{name:t.name},navigation:nav}),...t.options({route:{name:t.name},navigation:nav})},color=on?p.tabBarActiveTintColor||"#2457e6":p.tabBarInactiveTintColor||"#6b7280";return h(RN.TouchableOpacity,{key:t.name,accessibilityRole:"tab",onPress:()=>nav.navigate(t.name),style:{flex:1,alignItems:"center",justifyContent:"center",paddingVertical:6}},p.tabBarIcon?p.tabBarIcon({color,size:24,focused:on}):null,p.tabBarShowLabel===false?null:h(RN.Text,{style:[{fontSize:11,color},p.tabBarLabelStyle]},typeof p.tabBarLabel==="string"?p.tabBarLabel:p.title||t.name));})):null)));};
return{Navigator,Screen:Item,Group};};
const act=(name)=>(...a)=>({type:name,run:(nav)=>nav[name]&&nav[name](...a)});
module.exports={expo,navigation:{NavigationContainer,createStack:make(false),createTabs:make(true),useNavigation:()=>useContext(Nav)||useNavigation(),useRoute:()=>useContext(Here)||{name:"",params:{}},useFocusEffect,useIsFocused:()=>true,useNavigationState:(f)=>f({index:0,routes:[]}),createNavigationContainerRef:()=>({current:null,isReady:()=>false,navigate(){}}),useNavigationContainerRef:()=>useRef(null),DefaultTheme:theme(false),DarkTheme:theme(true),ThemeProvider,useTheme:()=>useContext(ThemeOf),CommonActions:{navigate:act("navigate"),reset:act("reset"),goBack:act("goBack")},StackActions:{push:act("push"),replace:act("replace"),pop:act("pop"),popToTop:act("popToTop")},NavigationIndependentTree:({children})=>children}};
`;

/** react-native-game-engine: things in a list, and rules that move them once a frame. */
const ENGINE = String.raw`${HEAD}
const RN=require("react-native");
const draw=(things,screen,win)=>Object.keys(things).filter((k)=>things[k]&&things[k].renderer).map((k)=>{const e=things[k],r=e.renderer;return React.isValidElement(r)?React.cloneElement(r,{key:k,...e,screen,layout:win}):h(r.type||r,{key:k,...e,screen,layout:win});});
class GameEngine extends React.Component{constructor(p){super(p);this.things=null;this.touches=[];this.events=[];this.before=null;this.old=null;this.state={n:0};this.host=React.createRef();}
async componentDidMount(){this.live=true;let e=this.props.entities||{};if(typeof e==="function")e=e();this.things=await e;if(!this.live)return;const el=this.host.current;const add=(type)=>(ev)=>{const r=el.getBoundingClientRect();if(type==="start"){this.at={x:ev.clientX,y:ev.clientY,sx:ev.clientX,sy:ev.clientY,t:ev.timeStamp};}else if(!this.at)return;
const x=ev.clientX,y=ev.clientY,event={pageX:x,pageY:y,locationX:x-r.left,locationY:y-r.top,identifier:0,timestamp:ev.timeStamp},base={id:0,event,delta:type==="move"?{pageX:x-this.at.x,pageY:y-this.at.y,locationX:x-this.at.x,locationY:y-this.at.y,timestamp:ev.timeStamp-this.at.t}:undefined};this.touches.push({...base,type});
if(type==="end"){if(Math.hypot(x-this.at.sx,y-this.at.sy)<12)this.touches.push({...base,type:ev.timeStamp-this.at.t>600?"long-press":"press"});this.at=null;}else if(type==="move"){this.at.x=x;this.at.y=y;}};
this.on=[[el,"pointerdown",add("start")],[window,"pointermove",add("move")],[window,"pointerup",add("end")]];for(const[t,n,f]of this.on)t.addEventListener(n,f);if(el.firstChild)el.style.touchAction="none";if(this.props.running!==false)this.start();}
componentWillUnmount(){this.live=false;this.stop();for(const[t,n,f]of this.on||[])t.removeEventListener(n,f);}
componentDidUpdate(p){if(p.running!==this.props.running)this.props.running===false?this.stop():this.start();}
start=()=>{if(this.id)return;this.before=null;this.dispatch({type:"started"});const loop=(t)=>{this.id=requestAnimationFrame(loop);this.step(t);};this.id=requestAnimationFrame(loop);};
stop=()=>{if(!this.id)return;cancelAnimationFrame(this.id);this.id=0;this.dispatch({type:"stopped"});};
swap=async(e)=>{this.things=await(typeof e==="function"?e():e);this.setState((s)=>({n:s.n+1}));this.dispatch({type:"swapped"});};
dispatch=(e)=>{this.events.push(e);setTimeout(()=>this.props.onEvent&&this.props.onEvent(e),0);};publishEvent=this.dispatch;publish=this.dispatch;
step(t){const a={touches:this.touches,screen:RN.Dimensions.get("window"),layout:this.box,events:this.events,dispatch:this.dispatch,defer:this.dispatch,time:{current:t,previous:this.before,delta:this.before===null?16:Math.min(50,t-this.before),previousDelta:this.old}};this.touches=[];this.events=[];
this.things=(this.props.systems||[]).reduce((s,f)=>f(s,a)||s,this.things);this.old=a.time.delta;this.before=t;this.setState((s)=>({n:s.n+1}));}
render(){return h(RN.View,{ref:this.host,style:[{flex:1},this.props.style],className:this.props.className,onLayout:(e)=>{this.box=e.nativeEvent.layout;}},this.things?draw(this.things,RN.Dimensions.get("window"),this.box):null,h(RN.View,{pointerEvents:"box-none",style:RN.StyleSheet.absoluteFill},this.props.children));}}
class GameLoop extends React.Component{componentDidMount(){let before=null;const loop=(t)=>{this.id=requestAnimationFrame(loop);this.props.onUpdate&&this.props.onUpdate({touches:[],screen:RN.Dimensions.get("window"),time:{current:t,previous:before,delta:before===null?16:t-before}});before=t;};this.id=requestAnimationFrame(loop);}componentWillUnmount(){cancelAnimationFrame(this.id);}render(){return h(RN.View,{style:this.props.style},this.props.children);}}
module.exports={__esModule:true,GameEngine,GameLoop,default:GameEngine};
`;

export const PHONE_SHIMS = {
  'react-native-game-engine': { code: ENGINE },
  'lottie-react-native': { code: 'const{createElement:h,forwardRef,useRef,useImperativeHandle}=require("react"),RN=require("react-native"),L=require("lottie-react").default;exports.default=forwardRef(({source,autoPlay,loop=true,speed,onAnimationFinish,style},ref)=>{const p=useRef(null);useImperativeHandle(ref,()=>({play(){p.current&&p.current.goToAndPlay(0);},reset(){p.current&&p.current.goToAndStop(0);},pause(){p.current&&p.current.pause();},resume(){p.current&&p.current.play();}}));return typeof source==="object"&&source&&source.layers?h(L,{lottieRef:p,animationData:source,autoplay:Boolean(autoPlay),loop,onComplete:onAnimationFinish&&(()=>onAnimationFinish(false)),style:RN.StyleSheet.flatten(style)}):null;});' },
  // The same drawings, with looks in React Native's way of writing them
  'lucide-react-native': { code: 'const{createElement:h,forwardRef}=require("react"),RN=require("react-native"),L=require("lucide-react"),made={};module.exports=new Proxy({__esModule:true},{get:(t,k)=>k in t?t[k]:typeof k==="symbol"||k==="then"?undefined:typeof L[k]!=="function"&&!(L[k]&&L[k].$$typeof)?L[k]:made[k]=made[k]||forwardRef(({style,onPress,...p},ref)=>h(L[k],{...p,ref,onClick:onPress,style:RN.StyleSheet.flatten(style)})),has:()=>true});' },
  '@nkzw/create-context-hook': { code: 'const{createContext,createElement:h,useContext}=require("react");exports.default=(make,first)=>{const C=createContext(first);const Provider=({children})=>h(C.Provider,{value:make()},children);return[Provider,()=>useContext(C)];};' },
  '@react-native-community/slider': { code: 'const{createElement:h}=require("react"),RN=require("react-native");exports.default=({value,minimumValue=0,maximumValue=1,step,onValueChange,onSlidingComplete,minimumTrackTintColor,disabled,style})=>h("input",{type:"range",min:minimumValue,max:maximumValue,step:step||"any",defaultValue:value,disabled,onChange:(e)=>onValueChange&&onValueChange(Number(e.target.value)),onPointerUp:(e)=>onSlidingComplete&&onSlidingComplete(Number(e.target.value)),style:{accentColor:minimumTrackTintColor,...RN.StyleSheet.flatten(style)}});' },
  '@shopify/flash-list': { code: 'const RN=require("react-native");module.exports={__esModule:true,FlashList:RN.FlatList,MasonryFlashList:RN.FlatList};' },
  'react-native-modal': { code: 'const{createElement:h}=require("react"),RN=require("react-native");exports.default=({isVisible,onBackdropPress,onBackButtonPress,children,style})=>h(RN.Modal,{visible:Boolean(isVisible),transparent:true,animationType:"fade",onRequestClose:onBackButtonPress||onBackdropPress},h(RN.Pressable,{style:[{flex:1,justifyContent:"center",padding:20,backgroundColor:"rgba(0,0,0,.7)"},style],onPress:onBackdropPress},h(RN.Pressable,{onPress:(e)=>e.stopPropagation()},children)));' },
  'react-native': { code: NATIVE },
  'react-native-reanimated': { code: MOVES },
  'react-native-gesture-handler': { code: TOUCH },
  'nexora/phone-parts': { code: PARTS },
  'nexora/phone-pages': { code: ROUTER },
  '@expo/vector-icons': { code: VECTORS },
  'expo-router': { code: 'module.exports={__esModule:true,...require("nexora/phone-pages").expo};' },
  // What only a phone's own system can do: asked for, it says no
  'nexora/phone-none': { code: 'const no=()=>Promise.resolve({status:"denied",granted:false,canceled:true,cancelled:true,assets:[]});module.exports=new Proxy({__esModule:true},{get:(t,k)=>k==="__esModule"?true:k==="then"||typeof k==="symbol"?undefined:/^[A-Z]/.test(k)?new Proxy(function(){return null;},{get:(f,n)=>n==="prototype"?f.prototype:n==="$$typeof"||typeof n==="symbol"?undefined:n}):/^set\\w*Handler$|^add\\w*Listener$/.test(k)?()=>({remove(){}}):no,has:()=>true});' },
  '@react-navigation/native': { code: 'module.exports={__esModule:true,...require("nexora/phone-pages").navigation};' }
};
const sets = [...PARTS.matchAll(/^"([\w@/-]+)":|,"([\w@/-]+)":\{/gm)].map((m) => m[1] || m[2]);
for (const name of sets) PHONE_SHIMS[name] = { code: `module.exports={__esModule:true,...require("nexora/phone-parts")[${JSON.stringify(name)}]};` };
for (const [names, make] of [['native-stack stack drawer', 'createStack'], ['bottom-tabs material-top-tabs material-bottom-tabs', 'createTabs']]) {
  for (const n of names.split(' ')) {
    const call = `create${{ 'native-stack': 'NativeStack', stack: 'Stack', drawer: 'Drawer', 'bottom-tabs': 'BottomTab', 'material-top-tabs': 'MaterialTopTab', 'material-bottom-tabs': 'MaterialBottomTab' }[n]}Navigator`;
    PHONE_SHIMS[`@react-navigation/${n}`] = { code: `module.exports={__esModule:true,${call}:require("nexora/phone-pages").navigation.${make},CardStyleInterpolators:{},TransitionPresets:{},useBottomTabBarHeight:()=>56,useHeaderHeight:()=>52,HeaderBackButton:()=>null};` };
  }
}
PHONE_SHIMS['@react-navigation/elements'] = PHONE_SHIMS['@react-navigation/stack'];

const SCRIPT = /\.(?:tsx|jsx|ts|js)$/i;

/** The first file of a phone app: its App, or a list of the pages in app/. Null when it is none. */
export function phoneEntry(project) {
  const files = [...project.files.values()].filter((f) => SCRIPT.test(f.name) && f.text);
  if (!files.some((f) => /from\s*['"](?:react-native|expo-router)['"]|require\(\s*['"]react-native['"]/.test(f.text))) return null;
  const at = files.map((f) => /^((?:.*\/)?app\/)(?:\([\w-]+\)\/)*(?:index|_layout)\.(?:tsx|jsx|ts|js)$/.exec(f.name)?.[1]).filter(Boolean).sort((a, b) => a.length - b.length)[0];
  const app = files.filter((f) => /(?:^|\/)App\.(?:tsx|jsx|js|ts)$/.test(f.name)).sort((a, b) => a.name.length - b.name.length)[0];
  if (!at || !files.some((f) => /['"]expo-router['"]/.test(f.text))) return app || null;
  const inside = files.filter((f) => f.name.startsWith(at) && !/\+(?!not-found)[\w-]+\.\w+$/.test(f.name) && /\bexport\s+default\b|\bas\s+default\b/.test(f.text) && !/\.(?:ios|android|native)\.\w+$/.test(f.name));
  const lines = ["import { Pages } from 'expo-router';"];
  const names = new Map();
  const bring = (f) => {
    if (!names.has(f)) { names.set(f, `p${names.size}`); lines.push(`import ${names.get(f)} from './${f.name.slice(at.length).replace(SCRIPT, '')}';`); }
    return names.get(f);
  };
  const frames = inside.filter((f) => /(?:^|\/)_layout\.\w+$/.test(f.name));
  const list = inside.filter((f) => !frames.includes(f) && !/\+not-found/.test(f.name)).map((f) => {
    const own = f.name.slice(at.length).replace(SCRIPT, '');
    const path = own.split('/').filter((s) => !/^\(.*\)$/.test(s));
    if (path[path.length - 1] === 'index') path.pop();
    const around = frames.filter((x) => own.startsWith(x.name.slice(at.length).replace(/_layout\.\w+$/, ''))).sort((a, b) => a.name.length - b.name.length);
    return { depth: own.split('/').length, text: `{ path: ${JSON.stringify(`/${path.join('/')}`)}, view: ${bring(f)}, frames: [${around.map(bring).join(', ')}] }` };
  });
  if (!list.length) return null;
  const lost = inside.find((f) => /\+not-found/.test(f.name));
  const text = `${lines.join('\n')}\n${lost ? `import Lost from './${lost.name.slice(at.length).replace(SCRIPT, '')}';\n` : ''}const pages = [${list.map((p) => p.text).join(', ')}];\nexport default function Game() { return <Pages pages={pages}${lost ? ' lost={Lost}' : ''} />; }\n`;
  const entry = { name: `${at}nexora-start.jsx`, text };
  project.files.set(entry.name, entry);
  return entry;
}

/** What a phone app calls itself, from its app.json. */
export function phoneTitle(project) {
  for (const f of project.files.values()) {
    if (!/(?:^|\/)app\.json$/.test(f.name)) continue;
    try { const all = JSON.parse(f.text); const name = (all.expo || all).name; if (name && !/^(?:bolt-expo|my-app|expo|app|snack|project)[\w-]*$/i.test(name)) return String(name).replace(/[-_]+/g, ' ').slice(0, 48); } catch (_) { /* a broken one says nothing */ }
  }
  return '';
}
