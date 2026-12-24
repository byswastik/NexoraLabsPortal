/**
 * Apps a game was made to run in (Farcaster, Telegram, Discord, Reddit, a phone app made with Capacitor)
 * and the accounts and tables such projects lean on (Clerk, Auth0, InstantDB, Convex). None of them is
 * around the game here. The game hears what it would hear in a plain browser with one player in it, and
 * what it keeps stays on the player's device. Written into a game only when its code asks for it.
 */
const FACE = '"data:image/svg+xml,"+encodeURIComponent(\'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#7c5cff"/><circle cx="5" cy="4" r="2" fill="#fff"/><path d="M1 10a4 4 0 0 1 8 0" fill="#fff"/></svg>\')';

/** Whatever is asked of it is granted and does nothing; `await` gets through it. `filled` puts real answers in front. */
const QUIET = `const quiet=()=>new Proxy(function(){},{get:(t,k)=>k==="then"||typeof k==="symbol"?undefined:k==="prototype"?t.prototype:k==="toString"||k==="toJSON"?()=>"":quiet(),apply:()=>quiet(),construct:()=>quiet()});
const filled=(o)=>new Proxy(o,{get:(t,k)=>k in t?t[k]:typeof k==="symbol"||k==="then"?undefined:quiet()});
const buzz=(ms)=>async()=>{try{navigator.vibrate&&navigator.vibrate(ms);}catch(e){}};
const FACE=${FACE};
`;
const quietly = (own) => ({ code: `${QUIET}module.exports=filled({__esModule:true,${own}});` });

const CLERK = `${QUIET}
const user=filled({id:"player",fullName:"Player",firstName:"Player",lastName:"",username:"player",imageUrl:FACE,hasImage:true,primaryEmailAddress:{emailAddress:"player@local"},emailAddresses:[{emailAddress:"player@local"}],publicMetadata:{},unsafeMetadata:{},createdAt:new Date(0),update:async(d)=>Object.assign(user,d)});
const state={isLoaded:true,isSignedIn:true},nobody=async()=>null,kids=({children})=>typeof children==="function"?null:children||null,none=()=>null;
const auth=()=>({...state,userId:"player",sessionId:"local",orgId:null,orgRole:null,has:()=>false,getToken:nobody,signOut:nobody});
module.exports=filled({__esModule:true,ClerkProvider:kids,ClerkLoaded:kids,ClerkLoading:none,SignedIn:kids,SignedOut:none,Protect:kids,SignIn:none,SignUp:none,SignInButton:none,SignUpButton:none,SignOutButton:none,UserButton:Object.assign(()=>null,{MenuItems:none,Action:none,Link:none}),UserProfile:none,RedirectToSignIn:none,AuthenticateWithRedirectCallback:none,OrganizationSwitcher:none,
useUser:()=>({...state,user}),useAuth:auth,auth:Object.assign(async()=>auth(),{protect:async()=>auth()}),currentUser:async()=>user,useSession:()=>({...state,session:{id:"local",user,getToken:nobody}}),useClerk:()=>filled({user,session:{id:"local"},loaded:true,signOut:nobody}),
useSignIn:()=>({isLoaded:true,signIn:quiet(),setActive:nobody}),useSignUp:()=>({isLoaded:true,signUp:quiet(),setActive:nobody}),useOrganization:()=>({isLoaded:true,organization:null}),clerkMiddleware:()=>none,createRouteMatcher:()=>()=>false});`;

/** InstantDB: every "namespace" is a list in the player's browser, and a question hears of each change. */
const INSTANT = `${QUIET}
const React=require("react"),KEY="instant:rows";let all={};try{all=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){}
const heard=new Set(),newId=()=>globalThis.crypto&&crypto.randomUUID?crypto.randomUUID():"id-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);let version=0;
const fits=(r,w)=>Object.entries(w||{}).every(([k,v])=>k==="or"?v.some((x)=>fits(r,x)):k==="and"?v.every((x)=>fits(r,x)):v&&typeof v==="object"?("$in"in v||"in"in v?(v.$in||v.in).includes(r[k]):"$gt"in v?r[k]>v.$gt:"$gte"in v?r[k]>=v.$gte:"$lt"in v?r[k]<v.$lt:"$lte"in v?r[k]<=v.$lte:"$ne"in v||"$not"in v?r[k]!==("$ne"in v?v.$ne:v.$not):true):r[k]===v);
const ask=(q)=>{const out={};for(const[ns,o]of Object.entries(q||{})){const how=o&&o.$||{};let rows=Object.values(all[ns]||{}).filter((r)=>fits(r,how.where));const[by,dir]=Object.entries(how.order||{serverCreatedAt:"asc"})[0];const at=by==="serverCreatedAt"?"$at":by;rows.sort((a,b)=>(a[at]>b[at]?1:a[at]<b[at]?-1:0)*(dir==="desc"?-1:1));if(how.offset)rows=rows.slice(how.offset);if(how.limit||how.first)rows=rows.slice(0,how.limit||how.first);out[ns]=rows.map(({$at,...r})=>r);}return out;};
const step=(ns,id)=>{const me={ns,id,does:[]};for(const n of["update","merge","delete","link","unlink","create"])me[n]=(d)=>{me.does.push([n,d]);return me;};return me;};
const tx=new Proxy({},{get:(t,ns)=>new Proxy({},{get:(u,id)=>step(ns,id)})});
const transact=async(steps)=>{for(const s of[].concat(steps).flat()){const t=all[s.ns]=all[s.ns]||{};for(const[n,d]of s.does){if(n==="delete")delete t[s.id];else if(n==="update"||n==="merge"||n==="create")t[s.id]={$at:Date.now(),...t[s.id],...d,id:s.id};}}
version+=1;try{localStorage.setItem(KEY,JSON.stringify(all));}catch(e){}for(const f of[...heard])f();return{status:"synced"};};
const listen=(f)=>{heard.add(f);return()=>heard.delete(f);};const user={id:"player",email:"player@local"};
const init=()=>filled({tx,transact,useQuery:(q)=>{React.useSyncExternalStore(listen,()=>version);return{isLoading:false,error:null,data:q?ask(q):undefined,pageInfo:{}};},queryOnce:async(q)=>({data:ask(q),pageInfo:{}}),subscribeQuery:(q,f)=>{const g=()=>f({data:ask(q)});setTimeout(g,0);return listen(g);},
useAuth:()=>({isLoading:false,user,error:null}),useUser:()=>user,getAuth:async()=>user,SignedIn:({children})=>children,SignedOut:()=>null,useConnectionStatus:()=>"authenticated",getLocalId:async()=>"player",useLocalId:()=>"player",
room:()=>filled({usePresence:()=>({user:{},peers:{},isLoading:false,publishPresence(){}}),useSyncPresence(){},useTopicEffect(){},usePublishTopic:()=>()=>{},useTypingIndicator:()=>({active:[],setActive(){},inputProps:{}})}),rooms:quiet()});
module.exports=filled({__esModule:true,init,init_experimental:init,tx,id:newId,lookup:(k,v)=>k+":"+v,i:quiet()});`;

/** Convex keeps its functions on its own server: a list asked for is empty, a change says that nobody is there. */
const CONVEX = `${QUIET}
const kids=({children})=>children||null,gone=async()=>{throw new Error("This game has no server here");},still=async()=>null;const empty=[];
module.exports=filled({__esModule:true,ConvexReactClient:class{constructor(){return quiet();}},ConvexProvider:kids,ConvexProviderWithClerk:kids,ConvexProviderWithAuth:kids,ConvexAuthProvider:kids,ConvexAuthNextjsProvider:kids,Authenticated:kids,Unauthenticated:()=>null,AuthLoading:()=>null,
useQuery:(f,a)=>a==="skip"?undefined:empty,useQueries:()=>({}),usePaginatedQuery:()=>({results:empty,status:"Exhausted",isLoading:false,loadMore(){}}),useMutation:()=>Object.assign(still,{withOptimisticUpdate:()=>still}),useAction:()=>gone,useConvex:()=>quiet(),useConvexAuth:()=>({isLoading:false,isAuthenticated:true}),useAuthActions:()=>({signIn:still,signOut:still})});`;

const TELEGRAM = `const keep=(k)=>"tg:"+k,said=(f,v)=>{if(typeof f==="function")setTimeout(()=>f(null,v),0);};
const app=filled({initData:"",initDataUnsafe:{},version:"8.0",platform:"web",colorScheme:"dark",themeParams:{bg_color:"#17212b",text_color:"#f5f5f5",hint_color:"#708499",link_color:"#6ab3f3",button_color:"#5288c1",button_text_color:"#ffffff",secondary_bg_color:"#232e3c"},isExpanded:true,isFullscreen:false,get viewportHeight(){return innerHeight;},get viewportStableHeight(){return innerHeight;},safeAreaInset:{top:0,bottom:0,left:0,right:0},contentSafeAreaInset:{top:0,bottom:0,left:0,right:0},isVersionAtLeast:()=>true,
HapticFeedback:{impactOccurred:buzz(10),notificationOccurred:buzz(25),selectionChanged:buzz(5)},showAlert(t,f){alert(t);if(f)f();},showConfirm(t,f){const ok=confirm(t);if(f)f(ok);},
CloudStorage:{setItem(k,v,f){localStorage.setItem(keep(k),v);said(f,true);},getItem(k,f){said(f,localStorage.getItem(keep(k))||"");},removeItem(k,f){localStorage.removeItem(keep(k));said(f,true);},getItems(l,f){said(f,Object.fromEntries(l.map((k)=>[k,localStorage.getItem(keep(k))||""])));},getKeys(f){said(f,Object.keys(localStorage).filter((k)=>k.startsWith("tg:")).map((k)=>k.slice(3)));}}});`;

const launch = 'const start={tgWebAppPlatform:"web",tgWebAppVersion:"8.0",tgWebAppThemeParams:{},platform:"web",version:"8.0",themeParams:{},initDataRaw:"",initData:undefined,tgWebAppData:undefined};';

export const PLATFORM_SHIMS = {
  '@clerk/clerk-react': { code: CLERK },
  '@auth0/auth0-react': quietly('Auth0Provider:({children})=>children,withAuthenticationRequired:(C)=>C,useAuth0:()=>({isAuthenticated:true,isLoading:false,error:undefined,user:{sub:"player",name:"Player",nickname:"player",email:"player@local",picture:FACE},loginWithRedirect:async()=>{},loginWithPopup:async()=>{},logout(){},getAccessTokenSilently:async()=>""})'),
  '@instantdb/react': { code: INSTANT },
  'convex/react': { code: CONVEX },
  'convex/server': quietly('anyApi:quiet(),componentsGeneric:()=>quiet()'),
  '@farcaster/miniapp-sdk': { code: `${QUIET}const context=Promise.resolve({user:{fid:0,username:"player",displayName:"Player",pfpUrl:FACE},client:{clientFid:0,added:false,safeAreaInsets:{top:0,bottom:0,left:0,right:0}},location:undefined,features:{haptics:false}});
const sdk=filled({context,isInMiniApp:async()=>false,getCapabilities:async()=>[],wallet:{ethProvider:undefined,getEthereumProvider:async()=>undefined,getSolanaProvider:async()=>undefined},haptics:{impactOccurred:buzz(10),notificationOccurred:buzz(25),selectionChanged:buzz(5)}});module.exports=filled({__esModule:true,sdk,default:sdk});` },
  '@twa-dev/sdk': { code: `${QUIET}${TELEGRAM}module.exports=filled({__esModule:true,default:app,WebApp:app});` },
  '@telegram-apps/sdk': { code: `${QUIET}${launch}module.exports=filled({__esModule:true,retrieveLaunchParams:()=>start,useLaunchParams:()=>start,retrieveRawInitData:()=>"",useRawInitData:()=>"",useSignal:()=>undefined,isTMA:()=>false,init:()=>()=>{}});` },
  '@discord/embedded-app-sdk': quietly('patchUrlMappings(){},Events:quiet(),Common:quiet()'),
  '@devvit/client': quietly('navigateTo(){},showToast(){},context:{username:"player",userId:"player",postId:"post",subredditName:"games",postData:{}}'),
  '@capacitor/core': quietly('Capacitor:{isNativePlatform:()=>false,getPlatform:()=>"web",isPluginAvailable:()=>false,convertFileSrc:(x)=>x,registerPlugin:()=>quiet(),platform:"web",isNative:false},registerPlugin:()=>quiet(),WebPlugin:class{}'),
  '@capacitor/haptics': quietly('Haptics:{impact:buzz(12),notification:buzz(25),vibrate:async(o)=>buzz(o&&o.duration||300)(),selectionStart:buzz(0),selectionChanged:buzz(5),selectionEnd:buzz(0)},ImpactStyle:{Heavy:"HEAVY",Medium:"MEDIUM",Light:"LIGHT"},NotificationType:{Success:"SUCCESS",Warning:"WARNING",Error:"ERROR"}'),
  '@capacitor/preferences': { code: `const at=(k)=>"CapacitorStorage."+k;const Preferences={configure:async()=>{},get:async({key})=>({value:localStorage.getItem(at(key))}),set:async({key,value})=>localStorage.setItem(at(key),value),remove:async({key})=>localStorage.removeItem(at(key)),keys:async()=>({keys:Object.keys(localStorage).filter((k)=>k.startsWith(at(""))).map((k)=>k.slice(17))}),clear:async()=>{for(const k of Object.keys(localStorage))if(k.startsWith(at("")))localStorage.removeItem(k);},migrate:async()=>({migrated:[],existing:[]}),removeOld:async()=>{}};module.exports={__esModule:true,Preferences,Storage:Preferences};` },
  '@capacitor/app': quietly('App:filled({addListener:async()=>({remove:async()=>{}}),getInfo:async()=>({name:document.title,id:"game",build:"1",version:"1.0"}),getState:async()=>({isActive:true}),getLaunchUrl:async()=>undefined,exitApp:async()=>{}})'),
  '@capacitor/device': quietly('Device:filled({getInfo:async()=>({platform:"web",operatingSystem:"unknown",model:"browser",isVirtual:false}),getId:async()=>({identifier:"player"}),getLanguageCode:async()=>({value:navigator.language.slice(0,2)})})'),
  '@capacitor/network': quietly('Network:filled({getStatus:async()=>({connected:true,connectionType:"wifi"}),addListener:async()=>({remove:async()=>{}})})'),
  '@tonconnect/ui-react': quietly('TonConnectUIProvider:({children})=>children,TonConnectButton:()=>null,useTonWallet:()=>null,useTonAddress:()=>"",useTonConnectUI:()=>[quiet(),()=>{}],useTonConnectModal:()=>({state:{status:"closed"},open(){},close(){}})'),
  'react-howler': { code: `const{useEffect,useRef}=require("react"),{Howl}=require("howler");
const Player=({src,playing=true,loop=false,mute=false,volume=1,rate=1,onLoad,onPlay,onEnd,onPause,onStop,format})=>{const it=useRef(null),tune=[].concat(src).join();useEffect(()=>{const h=it.current=new Howl({src:[].concat(src),loop,mute,volume,rate,format,onload:onLoad,onplay:onPlay,onend:onEnd,onpause:onPause,onstop:onStop});if(playing)h.play();return()=>h.unload();},[tune]);
useEffect(()=>{const h=it.current;if(playing){if(!h.playing())h.play();}else h.pause();},[playing]);useEffect(()=>{it.current.mute(mute);it.current.volume(volume);it.current.loop(loop);it.current.rate(rate);},[mute,volume,loop,rate]);return null;};module.exports={__esModule:true,default:Player};` },
  '@tauri-apps/api': quietly('')
};
const same = (names, as) => { for (const n of names) PLATFORM_SHIMS[n] = PLATFORM_SHIMS[as]; };
same(['@clerk/nextjs', '@clerk/nextjs/server', '@clerk/react-router', '@clerk/tanstack-react-start', '@clerk/themes', '@clerk/clerk-expo', '@clerk/react'], '@clerk/clerk-react');
same(['@instantdb/core', '@instantdb/react-native', '@instantdb/admin'], '@instantdb/react');
same(['convex/react-clerk', 'convex/nextjs', '@convex-dev/auth/react', '@convex-dev/auth/nextjs'], 'convex/react');
same(['@farcaster/frame-sdk', '@farcaster/miniapp-core', '@farcaster/frame-core'], '@farcaster/miniapp-sdk');
same(['@telegram-apps/sdk-react', '@tma.js/sdk', '@tma.js/sdk-react', '@telegram-apps/bridge'], '@telegram-apps/sdk');
same(['@devvit/web/client', '@devvit/public-api'], '@devvit/client');
same(['@tauri-apps/api/core', '@tauri-apps/api/window', '@tauri-apps/api/event', '@capacitor/status-bar', '@capacitor/splash-screen', '@capacitor/screen-orientation', '@capacitor/keyboard', '@capacitor/share', '@capacitor/filesystem', '@capacitor/local-notifications', '@capacitor/toast',
  '@capacitor/dialog', '@capacitor/browser', '@capacitor/clipboard', '@capacitor/motion', '@capacitor-community/keep-awake', '@capacitor-community/admob', 'electron'], '@tauri-apps/api');
