/**
 * Projects of several pages. App builders write them for a server (TanStack Start, which Lovable uses,
 * and Next.js); a game is one page in one file, so here a small router keeps the pages in memory and
 * shows one after another. Written into a game only when its code asks for it.
 */

const CORE = String.raw`
const React=require("react");
const{createElement:h,createContext,useContext,useState,useEffect,useMemo,useCallback,useSyncExternalStore,Component,Suspense,forwardRef}=React;
const read=(to)=>{const u=new URL(String(to||"/"),"https://game"+here().pathname);const search={};
for(const[k,v]of u.searchParams)search[k]=/^(?:true|false|null|-?\d+(?:\.\d+)?|[[{"].*)$/.test(v)?(()=>{try{return JSON.parse(v);}catch(e){return v;}})():v;
return{pathname:decodeURI(u.pathname).replace(/(.)\/+$/,"$1"),search,searchStr:u.search,hash:u.hash.slice(1),state:{},href:u.pathname+u.search+u.hash,key:Math.random().toString(36).slice(2)};};
let stack=[{pathname:"/",search:{},searchStr:"",hash:"",state:{},href:"/",key:"first"}],at=0;
const here=()=>stack[at],heard=new Set(),tell=()=>{for(const f of[...heard])f();},listen=(f)=>{heard.add(f);return()=>heard.delete(f);};
const go=(to,{replace,state}={})=>{const next=typeof to==="object"?to:read(to);if(state)next.state=state;
if(replace)stack[at]=next;else{stack=[...stack.slice(0,at+1),next];at+=1;}tell();try{window.scrollTo(0,0);}catch(e){}};
const back=(n=1)=>{const next=Math.max(0,Math.min(stack.length-1,at-n));if(next!==at){at=next;tell();}};
const useHere=()=>useSyncExternalStore(listen,here,here);
const again=()=>{stack[at]={...here(),key:Math.random().toString(36).slice(2)};tell();};
const Now=createContext(null);
class Guard extends Component{constructor(p){super(p);this.state={error:null};}
static getDerivedStateFromError(error){return{error};}
componentDidCatch(e){if(e&&e.isRedirect)go(e.href||e.to,{replace:true});}
componentDidUpdate(p){if(p.at!==this.props.at&&this.state.error)this.setState({error:null});}
render(){const e=this.state.error;if(!e)return this.props.children;if(e.isRedirect)return null;
if(e.isNotFound&&this.props.lost)return h(this.props.lost,{});
if(this.props.broken)return h(this.props.broken,{error:e,reset:()=>this.setState({error:null})});throw e;}}
`;

/** TanStack Router and Start: the calls their pages make, on top of CORE. */
const TANSTACK = String.raw`
const kids=(c)=>!c?[]:Array.isArray(c)?c:Object.values(c);
class Route{constructor(id,options){this.id=id||"";this.options=options||{};this.children=[];this.isRoot=false;
for(const[name,pick]of Object.entries({useLoaderData:(n)=>n.data.get(this),useParams:(n)=>n.params,useSearch:(n)=>n.search,useRouteContext:(n)=>n.context,useMatch:(n)=>n,useLoaderDeps:()=>({})}))this[name]=(o)=>{const v=pick(useContext(Now));return o&&o.select?o.select(v):v;};
this.useNavigate=useNavigate;this.Link=Link;}
get path(){return this.options.path||"";}get to(){return this.fullPath;}
get fullPath(){return("/"+trail(this).join("/")).replace(/\/+/g,"/");}
get parent(){return this.options.getParentRoute?this.options.getParentRoute():null;}
update(o){if(o.id!==undefined)this.id=o.id;Object.assign(this.options,o);return this;}
lazy(load){this.later=load;return this;}
addChildren(c){this.children=kids(c);for(const k of this.children)if(!k.options.getParentRoute)k.options.getParentRoute=()=>this;return this;}
_addFileChildren(c){return this.addChildren(c);}_addFileTypes(){return this;}}
const trail=(r)=>{const up=r.isRoot?null:r.parent;const own=(r.options.path===undefined?(/^\/?_/.test(r.id)?"":r.isRoot?"":r.id):r.options.path).split("/").filter((s)=>s&&!/^_|^\(.*\)$/.test(s)).map((s)=>s.replace(/_$/,""));return[...(up?trail(up):[]),...own];};
const all=(r)=>[r,...r.children.flatMap(all)];
const find=(tree,pathname)=>{const want=pathname.split("/").filter(Boolean);let best=null;
for(const r of all(tree)){if(r.isRoot)continue;const have=trail(r),params={};let score=0,ok=true;
for(let i=0;i<have.length&&ok;i+=1){const s=have[i],name=/^\{?\$([\w-]*)\}?$/.exec(s);
if(name&&!name[1]){params._splat=params["*"]=want.slice(i).join("/");score+=1;break;}
if(want[i]===undefined)ok=/^\{-\$/.test(s);else if(name){params[name[1]]=decodeURIComponent(want[i]);score+=2;}else if(s===want[i])score+=3;else ok=false;}
if(!ok||(want.length>have.length&&params._splat===undefined))continue;
const leaf=r.options.path==="/"||!r.children.length;if(leaf)score+=.5;
if(!best||score>best.score)best={score,route:r,params};}
if(!best)return{chain:[tree],params:{},lost:want.length>0};
const chain=[];for(let r=best.route;r;r=r.isRoot?null:r.parent)chain.unshift(r);
return{chain,params:best.params,lost:false};};
const checked=(chain,search)=>{let out={...search};for(const r of chain){const v=r.options.validateSearch;if(!v)continue;
try{out={...out,...(typeof v==="function"?v(out):v.parse?v.parse(out):(v["~standard"].validate(out).value||{}))};}catch(e){}}return out;};
const Link=forwardRef(({to=".",from,params,search,hash,state,replace,preload,preloadDelay,resetScroll,hashScrollIntoView,viewTransition,startTransition,reloadDocument,mask,ignoreBlocker,activeOptions,activeProps,inactiveProps,disabled,children,className,style,onClick,target,...rest},ref)=>{
const now=useHere(),href=address({to,params,search,hash}),path=href.replace(/[?#].*$/,"");
const on=path===now.pathname||(!(activeOptions&&activeOptions.exact)&&path!=="/"&&now.pathname.startsWith(path+"/"));
const own=on?activeProps:inactiveProps,more=(typeof own==="function"?own():own)||{};
const out=/^[a-z]+:|^\/\//i.test(String(to));
return h("a",{...rest,...more,ref,href:out?to:"#",target:out?target||"_blank":undefined,style:{...style,...more.style},className:[className,more.className].filter(Boolean).join(" ")||undefined,"data-status":on?"active":undefined,"aria-current":on?"page":undefined,
onClick:(e)=>{if(onClick)onClick(e);if(out||e.defaultPrevented)return;e.preventDefault();if(!disabled)go(href,{replace,state});}},typeof children==="function"?children({isActive:on,isTransitioning:false}):children);});
const address=({to,params,search,hash})=>{const now=here();let path=to===undefined||to==="."?now.pathname:String(to);
const known=typeof params==="function"?params(now.params||{}):params||{};
path=path.replace(/\{?\$([\w-]*)\}?/g,(a,n)=>encodeURIComponent(known[n||"_splat"]??"")).split("/").filter((s)=>!/^_/.test(s)).join("/")||"/";
if(!path.startsWith("/"))path=new URL(path,"https://game"+now.pathname.replace(/\/?$/,"/")).pathname;
const s=search===true?now.search:typeof search==="function"?search(now.search):search,q=new URLSearchParams();
for(const[k,v]of Object.entries(s||{}))if(v!==undefined)q.set(k,typeof v==="string"?v:JSON.stringify(v));
return path+(q.size||String(q)?"?"+q:"")+(hash?"#"+hash:"");};
const move=(o)=>{if(typeof o==="string")go(o);else if(o&&o.href)go(o.href,o);else if(o)go(address(o),o);return Promise.resolve();};
const useNavigate=()=>useCallback((o)=>move(o),[]);
let router=null;
const createRouter=(options={})=>{router={options,routeTree:options.routeTree,get state(){return{location:here(),status:"idle",isLoading:false,matches:[],resolvedLocation:here()};},get latestLocation(){return here();},
navigate:move,buildLocation:(o)=>({href:address(o),pathname:address(o).replace(/[?#].*$/,"")}),invalidate(){again();return Promise.resolve();},load:()=>Promise.resolve(),preloadRoute:()=>Promise.resolve(),subscribe:(name,f)=>listen(typeof f==="function"?f:name),update(o){Object.assign(options,o);return router;},
history:{get location(){return here();},push:(to)=>go(to),replace:(to)=>go(to,{replace:true}),back:()=>back(),forward:()=>back(-1),go:(n)=>back(-n),canGoBack:()=>at>0,subscribe:listen,length:1},matchRoute:()=>false,basepath:"/"};return router;};
function Outlet(){const n=useContext(Now);return n&&n.index+1<n.chain.length?h(Page,{now:{...n,index:n.index+1}}):n&&n.lost&&n.index===0?h(n.lostPage,{}):null;}
function Page({now}){const o=now.chain[now.index].options,View=o.component||Outlet;return h(Now.Provider,{value:now},h(Guard,{at:now.key,broken:o.errorComponent,lost:o.notFoundComponent},h(Suspense,{fallback:o.pendingComponent?h(o.pendingComponent,{}):null},h(View,{}))));}
const Lost=()=>h("p",{style:{padding:24}},"404");
function RouterProvider({router:given,context,children}){const r=given||router,tree=r.options.routeTree||r.routeTree,now=useHere();
const found=useMemo(()=>find(tree,now.pathname),[tree,now.pathname]);
const search=checked(found.chain,now.search);
const loads=found.chain.some((x)=>x.options.loader||x.options.beforeLoad||x.later);
const base={...(r.options.context||{}),...(context||{})};
const[done,setDone]=useState(null);
useEffect(()=>{if(!loads)return undefined;let live=true;(async()=>{const data=new Map(),ctx={...base,queryClient:base.queryClient};
try{for(const x of found.chain){if(x.later&&!x.took){const m=await x.later();Object.assign(x.options,(m.options||(m.Route&&m.Route.options)||m));x.took=true;}
const deps=x.options.loaderDeps?x.options.loaderDeps({search}):{},ask={params:found.params,context:ctx,location:now,search,deps,cause:"enter",preload:false,abortController:new AbortController(),navigate:move,route:x};
if(x.options.beforeLoad)Object.assign(ctx,await x.options.beforeLoad(ask)||{});
const load=x.options.loader&&(x.options.loader.handler||x.options.loader);if(load)data.set(x,await load(ask));}
if(live)setDone({key:now.key,data,context:ctx});}
catch(e){if(!live)return;if(e&&e.isRedirect)go(e.href||address(e),{replace:true});else setDone({key:now.key,data,context:ctx,error:e});}})();return()=>{live=false;};},[now.key,loads,found]);
if(loads&&(!done||done.key!==now.key)){const Wait=found.chain.map((x)=>x.options.pendingComponent).filter(Boolean).pop()||r.options.defaultPendingComponent;return Wait?h(Wait,{}):null;}
now.params=found.params;
const value={chain:found.chain,index:0,key:now.key,params:found.params,search,data:loads?done.data:new Map(),context:loads?done.context:base,lost:found.lost,lostPage:tree.options.notFoundComponent||r.options.defaultNotFoundComponent||Lost};
if(loads&&done.error){const Bad=done.error.isNotFound?value.lostPage:found.chain.map((x)=>x.options.errorComponent).filter(Boolean).pop()||r.options.defaultErrorComponent;if(!Bad)throw done.error;return h(Now.Provider,{value},h(Bad,{error:done.error,reset:again}));}
const page=h(Page,{now:value});const Wrap=r.options.Wrap,Inner=r.options.InnerWrap;
return h(Now.Provider,{value},Wrap?h(Wrap,{},Inner?h(Inner,{},page):page):Inner?h(Inner,{},page):page);}
const choose=(v,o)=>o&&o.select?o.select(v):v;
const root=(options)=>{const r=new Route("__root__",options);r.isRoot=true;return r;};
const nothing=()=>null;
module.exports={__esModule:true,Outlet,Link,RouterProvider,createRouter,useNavigate,
createFileRoute:(id)=>(options)=>new Route(id,options),createLazyFileRoute:(id)=>(options)=>new Route(id,options),createLazyRoute:(id)=>(options)=>new Route(id,options),
createRoute:(o)=>new Route(o.id||o.path,o),createRootRoute:(o)=>root(o),createRootRouteWithContext:()=>(o)=>root(o),rootRouteId:"__root__",
useRouter:()=>router,useRouterState:(o)=>{const location=useHere();return choose({location,status:"idle",isLoading:false,isTransitioning:false,matches:(useContext(Now)||{chain:[]}).chain.map((r)=>({id:r.id,routeId:r.id,pathname:r.fullPath})),resolvedLocation:location},o);},
useLocation:(o)=>choose(useHere(),o),useParams:(o)=>choose((useContext(Now)||{}).params||{},o),useSearch:(o)=>choose((useContext(Now)||{}).search||{},o),useRouteContext:(o)=>choose((useContext(Now)||{}).context||{},o),
useLoaderData:(o)=>{const n=useContext(Now),r=n.chain.find((x)=>o&&x.id===o.from)||n.chain[n.index];return choose(n.data.get(r),o);},
useMatch:(o)=>{const n=useContext(Now);return choose({params:n.params,search:n.search,context:n.context,pathname:here().pathname,loaderData:n.data.get(n.chain[n.index])},o);},
useMatches:(o)=>choose((useContext(Now)||{chain:[]}).chain.map((r)=>({id:r.id,routeId:r.id,pathname:r.fullPath})),o),
useMatchRoute:()=>{const now=useHere();return({to,fuzzy}={})=>now.pathname===to||(fuzzy&&now.pathname.startsWith(to))?{}:false;},useCanGoBack:()=>{useHere();return at>0;},useBlocker:()=>({status:"idle"}),
getRouteApi:(id)=>{const pick=(f)=>(o)=>{const n=useContext(Now);return choose(f(n,n.chain.find((x)=>x.id===id||x.fullPath===id)),o);};return{useLoaderData:pick((n,r)=>n.data.get(r)),useParams:pick((n)=>n.params),useSearch:pick((n)=>n.search),useRouteContext:pick((n)=>n.context),useNavigate};},
Navigate:(o)=>{useEffect(()=>{go(address(o),{replace:true,...o});},[]);return null;},
redirect:(o)=>{const e=Object.assign(new Error("redirect"),o,{isRedirect:true});if(!e.href)e.href=address(o);if(o.throw)throw e;return e;},isRedirect:(e)=>Boolean(e&&e.isRedirect),notFound:(o)=>{const e=Object.assign(new Error("not found"),o,{isNotFound:true});if(o&&o.throw)throw e;return e;},isNotFound:(e)=>Boolean(e&&e.isNotFound),
HeadContent:nothing,Scripts:nothing,ScrollRestoration:nothing,Meta:nothing,TanStackRouterDevtools:nothing,ErrorComponent:({error})=>h("pre",{style:{padding:24}},String(error&&error.message||error)),DefaultGlobalNotFound:Lost,ClientOnly:({children})=>children,
CatchBoundary:({children,errorComponent})=>h(Guard,{broken:errorComponent},children),lazyRouteComponent:(load,name)=>React.lazy(async()=>{const m=await load();return{default:m[name||"default"]};}),linkOptions:(o)=>o,
createMemoryHistory:()=>({}),createBrowserHistory:()=>({}),createHashHistory:()=>({}),stripSearchParams:()=>(o)=>o.next(o.search),retainSearchParams:()=>(o)=>o.next(o.search),createLink:(C)=>(p)=>h(Link,p),useLinkProps:(o)=>({href:"#",onClick:(e)=>{e.preventDefault();move(o);}}),defaultParseSearch:(s)=>read("/"+s).search,defaultStringifySearch:(s)=>address({to:"/",search:s}).slice(1)};
`;

// Functions meant for the server run where the game runs: it has no server
const START = String.raw`
const chain=()=>{let check=(d)=>d;const one=async(o)=>{throw new Error("no handler");};
const c=Object.assign(one,{validator(v){check=(d)=>(typeof v==="function"?v(d):v.parse?v.parse(d):d);return c;},middleware(){return c;},client(){return c;},server(){return c;},type(){return c;},
handler(run){return Object.assign(async(o)=>run({data:check(o&&o.data),context:{},signal:new AbortController().signal}),{url:""});}});c.inputValidator=c.validator;return c;};
const nothing=()=>null,same=(f)=>f;
module.exports={__esModule:true,createServerFn:chain,createMiddleware:chain,createStart:(f)=>f,useServerFn:same,createServerOnlyFn:same,createClientOnlyFn:same,createServerFileRoute:()=>({methods:nothing}),createServerRootRoute:nothing,
createIsomorphicFn:()=>{let run=()=>undefined;const c=Object.assign((...a)=>run(...a),{client(f){run=f;return c;},server(){return c;}});return c;},
getRequest:()=>new Request("https://game/"),getWebRequest:()=>new Request("https://game/"),getRequestHeader:nothing,getRequestHeaders:()=>({}),getHeaders:()=>({}),getHeader:nothing,setResponseStatus:nothing,setResponseHeader:nothing,setHeader:nothing,getCookie:nothing,setCookie:nothing,deleteCookie:nothing,
json:(d)=>d,StartClient:nothing,StartServer:nothing,Meta:nothing,Scripts:nothing,createStartHandler:()=>nothing,defaultStreamHandler:nothing,createHandler:nothing,hydrateStart:nothing};
`;

const NEXT = String.raw`
const held=(p)=>Object.assign(Promise.resolve(p),p,{status:"fulfilled",value:p});
const fit=(pages,pathname)=>{const want=pathname.split("/").filter(Boolean);let best=null;
for(const p of pages){const params={};let score=0,ok=true;const have=p.path.split("/").filter(Boolean);
for(let i=0;i<have.length&&ok;i+=1){const m=/^\[{1,2}(\.\.\.)?([^\]]+)\]{1,2}$/.exec(have[i]);
if(m&&m[1]){params[m[2]]=want.slice(i);score+=1;break;}if(want[i]===undefined)ok=false;else if(m){params[m[2]]=decodeURIComponent(want[i]);score+=2;}else if(have[i]===want[i])score+=3;else ok=false;}
if(!ok||(want.length>have.length&&!/\[\.\.\./.test(p.path)))continue;if(!best||score>best.score)best={score,page:p,params};}return best;};
function Pages({pages,lost}){const now=useHere(),hit=fit(pages,now.pathname),q=Object.fromEntries(new URLSearchParams(now.searchStr));
if(!hit)return lost?h(lost,{}):h("p",{style:{padding:24}},"404");
now.params=hit.params;let page=h(hit.page.view,{params:held(hit.params),searchParams:held(q)});
for(const Frame of[...hit.page.frames].reverse())page=h(Frame,{params:held(hit.params)},page);
return h(Now.Provider,{value:{params:hit.params}},h(Guard,{at:now.key},h(Suspense,{fallback:null},page)));}
const Link=forwardRef(({href,prefetch,replace,scroll,shallow,passHref,legacyBehavior,as,onClick,onNavigate,...p},ref)=>{const to=typeof href==="object"&&href?(href.pathname||"/")+(href.query?"?"+new URLSearchParams(href.query):""):String(href||"/"),out=/^[a-z]+:|^\/\//i.test(to);
return h("a",{...p,ref,href:out?to:"#",target:out?p.target||"_blank":undefined,onClick:(e)=>{if(onClick)onClick(e);if(out||e.defaultPrevented)return;e.preventDefault();if(!to.startsWith("#"))go(to,{replace});}});});
const router={push:(to)=>go(typeof to==="object"?to.pathname||"/":to),replace:(to)=>go(to,{replace:true}),back:()=>back(),forward:()=>back(-1),refresh:again,prefetch(){return Promise.resolve();},events:{on(){},off(){},emit(){}},get pathname(){return here().pathname;},get asPath(){return here().href;},get query(){return{...here().search,...here().params};},isReady:true};
const turn=(to)=>{throw Object.assign(new Error("redirect"),{isRedirect:true,href:to});};
module.exports={__esModule:true,core:{go,back,here,useHere,canGoBack:()=>at>0},Pages,Link,default:Link,useRouter:()=>{useHere();return router;},usePathname:()=>useHere().pathname,useSearchParams:()=>{const s=useHere().searchStr;return useMemo(()=>new URLSearchParams(s),[s]);},useParams:()=>{useHere();return(useContext(Now)||{}).params||{};},
useSelectedLayoutSegment:()=>useHere().pathname.split("/")[1]||null,useSelectedLayoutSegments:()=>useHere().pathname.split("/").filter(Boolean),redirect:turn,permanentRedirect:turn,notFound(){throw Object.assign(new Error("not found"),{isNotFound:true});},RedirectType:{push:"push",replace:"replace"},withRouter:(C)=>(p)=>h(C,{...p,router})};
`;

export const ROUTE_SHIMS = {
  '@tanstack/react-router': { code: CORE + TANSTACK },
  '@tanstack/react-start': { code: START },
  'nexora/next-pages': { code: CORE + NEXT },
  'next/navigation': { code: 'module.exports=require("nexora/next-pages");' },
  'next/link': { code: 'exports.default=require("nexora/next-pages").Link;' },
  'next/router': { code: 'const n=require("nexora/next-pages");module.exports={__esModule:true,default:n.useRouter,useRouter:n.useRouter,withRouter:n.withRouter};' },
  '@tanstack/react-router-ssr-query': { code: 'module.exports={__esModule:true,setupRouterSsrQueryIntegration(){},routerWithQueryClient:(r)=>r};' },
  '@tanstack/zod-adapter': { code: 'module.exports={__esModule:true,zodValidator:(s)=>s.schema||s,fallback:(s,v)=>s.catch(v)};' },
  '@tanstack/react-router-devtools': { code: 'exports.TanStackRouterDevtools=exports.TanStackRouterDevtoolsPanel=exports.TanStackDevtools=exports.ReactQueryDevtools=exports.ReactQueryDevtoolsPanel=exports.default=()=>null;' }
};
for (const same of ['@tanstack/react-start/server', '@tanstack/react-start/client', '@tanstack/react-start/api', '@tanstack/start', '@tanstack/react-start/server-entry', '@tanstack/start-client-core', '@tanstack/start-server-core']) ROUTE_SHIMS[same] = ROUTE_SHIMS['@tanstack/react-start'];
for (const same of ['@tanstack/router-devtools', '@tanstack/react-devtools', '@tanstack/react-query-devtools', '@tanstack/react-query-devtools/production']) ROUTE_SHIMS[same] = ROUTE_SHIMS['@tanstack/react-router-devtools'];
ROUTE_SHIMS['@tanstack/react-query-with-router'] = ROUTE_SHIMS['@tanstack/react-router-ssr-query'];
ROUTE_SHIMS['@tanstack/router-core'] = ROUTE_SHIMS['@tanstack/react-router'];

/** The frame of a page made for a server is a whole document; inside a game it is a part like any other. */
const withoutDocument = (text) => text.replace(/<head\b[^>]*\/>|<head\b[^>]*>[\s\S]*?<\/head\s*>/g, '').replace(/<(\/?)(?:html|body)\b/g, '<$1div');
const SCRIPT = /\.(?:tsx|jsx|ts|js)$/i;

/** TanStack's list of pages, made again from the files: the one in the project may name parts a game does without. */
function routeTree(project, dir) {
  const files = [...project.files.values()].filter((f) => f.name.startsWith(`${dir}/`) && SCRIPT.test(f.name) && !/(?:^|\/)-/.test(f.name.slice(dir.length)));
  const rootFile = files.find((f) => /\/__root\.\w+$/.test(f.name));
  if (!rootFile) return null;
  const routes = [];
  for (const f of files) {
    if (f === rootFile || !/create(?:Lazy)?FileRoute\s*[(<]/.test(f.text)) continue;
    if (!/\bcomponent\s*:|\bbeforeLoad\b|\bloader\s*[:(]/.test(f.text)) continue; // an answer from the server, no page
    const lazy = /\.lazy\.\w+$/.test(f.name);
    const parts = f.name.slice(dir.length + 1).replace(SCRIPT, '').replace(/\.lazy$/, '').replace(/\[\.\]/g, '\0').split(/[/.]/).map((s) => s.replace(/\0/g, '.')).filter((s) => !/^\(.*\)$/.test(s));
    const index = parts[parts.length - 1] === 'index';
    if (index || parts[parts.length - 1] === 'route') parts.pop();
    routes.push({ file: f, parts, index, lazy, id: `/${parts.join('/')}${index && parts.length ? '/' : ''}` });
  }
  // A page and the half of it that is fetched later are one
  const list = routes.filter((r) => !(r.lazy && routes.some((o) => !o.lazy && o.id === r.id)));
  const lines = ["import { Route as root } from './__ROOT__';"];
  const code = [];
  const below = new Map([['root', []]]);
  list.forEach((r, i) => { r.name = `r${i}`; below.set(r.name, []); });
  for (const r of list) {
    lines.push(`import { Route as ${r.name} } from './${r.file.name.slice(dir.lastIndexOf('/') + 1).replace(SCRIPT, '')}';`);
    const late = routes.find((o) => o.lazy && o !== r && o.id === r.id);
    if (late) { lines.push(`import { Route as ${r.name}b } from './${late.file.name.slice(dir.lastIndexOf('/') + 1).replace(SCRIPT, '')}';`); code.push(`Object.assign(${r.name}.options, ${r.name}b.options);`); }
    const parent = list.filter((p) => p !== r && !p.index && (p.parts.length < r.parts.length || (r.index && p.parts.length === r.parts.length)) && p.parts.every((s, i) => s === r.parts[i])).sort((a, b) => b.parts.length - a.parts.length)[0];
    const own = r.parts.slice(parent ? parent.parts.length : 0).filter((s) => !s.startsWith('_')).join('/');
    code.push(`${r.name}.update({ id: ${JSON.stringify(r.id)}, path: ${JSON.stringify(r.index && !own ? '/' : own)}, getParentRoute: () => ${parent ? parent.name : 'root'} });`);
    below.get(parent ? parent.name : 'root').push(r.name);
  }
  for (const [name, kids] of [...below].reverse()) code.push(`${name}.addChildren([${kids.join(', ')}]);`);
  rootFile.text = withoutDocument(rootFile.text);
  lines[0] = lines[0].replace('./__ROOT__', `./${rootFile.name.slice(dir.lastIndexOf('/') + 1).replace(SCRIPT, '')}`);
  return list.length ? `${lines.join('\n')}\n${code.join('\n')}\nexport const routeTree = root;\n` : null;
}

/**
 * Gives a project of several pages its first file, the one its framework makes by itself. Returns that
 * file, or null when the project has its own way to start.
 */
export function pagesEntry(project, { hasPage = false } = {}) {
  const root = [...project.files.keys()].map((n) => /^((?:.*\/)?(?:src|app)\/)routes\/__root\.\w+$/.exec(n)).find(Boolean);
  if (root) {
    const top = root[1];
    const tree = routeTree(project, `${top}routes`);
    if (!tree) return null;
    for (const n of [...project.files.keys()]) if (n.startsWith(`${top}routeTree.gen.`)) project.files.delete(n);
    project.files.set(`${top}routeTree.gen.ts`, { name: `${top}routeTree.gen.ts`, text: tree });
    if (hasPage) return null;
    const own = [...project.files.keys()].find((n) => new RegExp(`^${top.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}router\\.[jt]sx?$`).test(n));
    const query = [...project.files.values()].some((f) => /@tanstack\/react-query['"]/.test(f.text || ''));
    const text = own
      ? `import * as made from './router';\nimport { RouterProvider } from '@tanstack/react-router';\nconst make = made.getRouter || made.createRouter || made.default;\nconst router = typeof make === 'function' ? make() : made.router || make;\nexport default function Game() { return <RouterProvider router={router} />; }\n`
      : `import { routeTree } from './routeTree.gen';\nimport { RouterProvider, createRouter } from '@tanstack/react-router';\n${query ? "import { QueryClient } from '@tanstack/react-query';\n" : ''}const router = createRouter({ routeTree, context: {${query ? ' queryClient: new QueryClient() ' : ''}} });\nexport default function Game() { return <RouterProvider router={router} />; }\n`;
    const entry = { name: `${top}nexora-start.jsx`, text };
    project.files.set(entry.name, entry);
    return entry;
  }
  if (hasPage) return null;
  // Next.js: app/page.tsx, app/play/page.tsx, each inside the layouts of its folders
  const app = ['app/', 'src/app/'].find((d) => [...project.files.keys()].some((n) => n.startsWith(d) && /^page\.(?:tsx|jsx|js)$/.test(n.slice(d.length))));
  if (!app) return null;
  const inApp = (file) => [...project.files.keys()].filter((n) => n.startsWith(app) && new RegExp(`(?:^|/)${file}\\.(?:tsx|jsx|js)$`).test(n));
  const pages = inApp('page');
  const frames = inApp('layout').filter((n) => /<\/(?!Script|Head)[A-Z]\w*\s*>|<(?!Analytics|SpeedInsights|Script|Head)[A-Z]\w*\b[^<>]*\/>/.test(project.files.get(n).text));
  if (pages.length < 2 && !frames.length) return null;
  const lines = ["import { Pages } from 'nexora/next-pages';"];
  const names = new Map();
  const bring = (n) => {
    if (!names.has(n)) {
      names.set(n, `p${names.size}`);
      lines.push(`import ${names.get(n)} from './${n.slice(app.length).replace(SCRIPT, '')}';`);
    }
    return names.get(n);
  };
  for (const n of frames) project.files.get(n).text = withoutDocument(project.files.get(n).text);
  const list = pages.map((n) => {
    const dir = n.slice(app.length).replace(/(?:^|\/)page\.\w+$/, '');
    const around = frames.filter((f) => `${dir}/`.startsWith(f.slice(app.length).replace(/layout\.\w+$/, ''))).sort((a, b) => a.length - b.length);
    return `{ path: ${JSON.stringify(`/${dir.split('/').filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith('@')).join('/')}`)}, view: ${bring(n)}, frames: [${around.map(bring).join(', ')}] }`;
  });
  const lost = inApp('not-found')[0];
  const text = `${lines.join('\n')}\n${lost ? `import Lost from './${lost.slice(app.length).replace(SCRIPT, '')}';\n` : ''}const pages = [${list.join(', ')}];\nexport default function Game() { return <Pages pages={pages}${lost ? ' lost={Lost}' : ''} />; }\n`;
  const entry = { name: `${app}nexora-start.jsx`, text };
  project.files.set(entry.name, entry);
  return entry;
}
