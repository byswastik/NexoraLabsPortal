/**
 * Small pieces games from AI tools import that are not libraries of their own weight: icon and class
 * name helpers, and the plain parts of shadcn/ui. Written into the game only when it asks for them.
 */

import { ROUTE_SHIMS } from './buildRoutes.js';
import { SERVICE_SHIMS } from './buildServices.js';
import { PHONE_SHIMS } from './buildPhone.js';
import { PLATFORM_SHIMS } from './buildPlatforms.js';

/**
 * The files of a game, for code that asks for them while it runs: `'cards/' + i + '.png'`, Phaser's
 * loader, a model with its parts. A game's frame can fetch nothing, so every such question is answered
 * from the list in the page.
 */
export const FILES_SCRIPT = `(function(){
var files=__FILES__,names=Object.keys(files);
function find(u){
  u=String(u);if(/^(?:data|blob):/i.test(u))return u;
  var p=u.replace(/[?#].*$/,"");try{p=decodeURIComponent(p);}catch(e){}
  p=p.replace(/^[a-z]+:\\/\\/[^\\/]*\\//i,"").replace(/^(?:\\.{0,2}\\/)+/,"");
  if(!p)return u;
  if(files[p])return files[p];
  var near=names.filter(function(n){return n.slice(-p.length-1)==="/"+p||p.slice(-n.length-1)==="/"+n;}).sort(function(a,b){return b.length-a.length;});
  if(near.length)return files[near[0]];
  var last=p.split("/").pop(),same=names.filter(function(n){return n.split("/").pop()===last;});
  return same.length===1?files[same[0]]:u;
}
[[window.HTMLImageElement,"src"],[window.HTMLMediaElement,"src"],[window.HTMLSourceElement,"src"],[window.HTMLLinkElement,"href"]].forEach(function(one){
  var d=one[0]&&Object.getOwnPropertyDescriptor(one[0].prototype,one[1]);
  if(d&&d.set)Object.defineProperty(one[0].prototype,one[1],{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,find(v));}});
});
var put=Element.prototype.setAttribute;
Element.prototype.setAttribute=function(k,v){return put.call(this,k,/^(?:src|href)$/i.test(k)&&/^(?:img|image|audio|video|source|link)$/i.test(this.localName)?find(v):v);};
var Sound=window.Audio;
if(Sound){window.Audio=function Audio(u){var a=new Sound();if(u!==undefined){a.preload="auto";a.src=u;}return a;};window.Audio.prototype=Sound.prototype;}
var get=window.fetch;
window.fetch=function(what,how){var u=typeof what==="string"||what instanceof URL?String(what):what&&what.url||"",f=find(u);return f===u?get.call(window,what,how):get.call(window,f);};
var open=XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open=function(){var a=[].slice.call(arguments);a[1]=find(a[1]);return open.apply(this,a);};
var Face=window.FontFace;
if(Face){window.FontFace=function FontFace(n,s,d){return new Face(n,typeof s==="string"?s.replace(/url\\(\\s*(["']?)([^"')]+)\\1\\s*\\)/g,function(a,q,u){return "url("+find(u)+")";}):s,d);};window.FontFace.prototype=Face.prototype;}
})();`;

const ICON = `
const ICONS=__ICONS__;
`;

const UI = `
const{createElement:h,forwardRef}=require("react");
const{twMerge:join}=require("clsx");
const part=(tag,look)=>forwardRef(({className,...p},ref)=>h(tag,{ref,className:join(look,className),...p}));
const SIZES={default:"h-10 px-4 py-2",sm:"h-9 px-3 text-sm",lg:"h-11 px-8",icon:"h-10 w-10"};
const LOOKS={default:"bg-slate-900 text-white hover:bg-slate-800",destructive:"bg-red-600 text-white hover:bg-red-500",outline:"border border-slate-300 bg-transparent hover:bg-slate-100 hover:text-slate-900",secondary:"bg-slate-100 text-slate-900 hover:bg-slate-200",ghost:"hover:bg-slate-100 hover:text-slate-900",link:"text-slate-900 underline-offset-4 hover:underline"};
exports.Button=forwardRef(({className,variant="default",size="default",asChild,...p},ref)=>h("button",{ref,className:join("inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",LOOKS[variant]||LOOKS.default,SIZES[size]||SIZES.default,className),...p}));
exports.Card=part("div","rounded-lg border border-slate-200 bg-white text-slate-950 shadow-sm");
exports.CardHeader=part("div","flex flex-col space-y-1.5 p-6");
exports.CardTitle=part("h3","text-2xl font-semibold leading-none tracking-tight");
exports.CardDescription=part("p","text-sm text-slate-500");
exports.CardContent=part("div","p-6 pt-0");
exports.CardFooter=part("div","flex items-center p-6 pt-0");
exports.Badge=forwardRef(({className,variant="default",...p},ref)=>h("div",{ref,className:join("inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold",LOOKS[variant]||LOOKS.default,className),...p}));
exports.Alert=part("div","relative w-full rounded-lg border border-slate-200 p-4");
exports.AlertTitle=part("h5","mb-1 font-medium leading-none tracking-tight");
exports.AlertDescription=part("div","text-sm");
exports.Input=part("input","flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900");
exports.Label=part("label","text-sm font-medium leading-none");
exports.Separator=part("div","h-px w-full shrink-0 bg-slate-200");
exports.Progress=forwardRef(({className,value=0,max=100,...p},ref)=>h("div",{ref,role:"progressbar","aria-valuenow":value,className:join("relative h-4 w-full overflow-hidden rounded-full bg-slate-200",className),...p},h("div",{className:"h-full bg-slate-900 transition-all",style:{width:Math.max(0,Math.min(100,value/max*100))+"%"}})));
exports.Slider=forwardRef(({className,value,defaultValue,onValueChange,min=0,max=100,step=1,disabled},ref)=>h("input",{ref,type:"range",min,max,step,disabled,className:join("w-full",className),...(value?{value:value[0]}:{defaultValue:(defaultValue||[min])[0]}),onChange:(e)=>onValueChange&&onValueChange([Number(e.target.value)])}));
exports.Switch=forwardRef(({className,checked,defaultChecked,onCheckedChange,...p},ref)=>h("input",{ref,type:"checkbox",role:"switch",checked,defaultChecked,className:join("h-5 w-5",className),onChange:(e)=>onCheckedChange&&onCheckedChange(e.target.checked),...p}));
`;

/** The parts of shadcn/ui that open, close and switch. They stand on Radix, so they come only when asked for. */
const UI_MORE = `
const{createElement:h,forwardRef,useState}=require("react");
const R=require("radix-ui");
const{twMerge:join}=require("clsx");
const wrap=(tag,look,more)=>forwardRef(({className,...p},ref)=>h(tag,{ref,className:join(look,className),...more,...p}));
const PANEL="bg-white text-slate-950 border border-slate-200 shadow-lg dark:bg-slate-950 dark:text-slate-50 dark:border-slate-800";
const FIELD="flex h-10 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
const ROW="relative flex cursor-pointer select-none items-center rounded-sm px-3 py-1.5 text-sm outline-none data-[highlighted]:bg-slate-100 data-[highlighted]:text-slate-900 data-[disabled]:opacity-50";
const X=()=>h("span",{"aria-hidden":true},"\\u00d7");
const box=(N,look,close)=>forwardRef(({className,children,side,...p},ref)=>h(N.Portal,null,h(N.Overlay,{className:"fixed inset-0 z-50 bg-black/70"}),h(N.Content,{ref,className:join(look,PANEL,className),...p},children,close?h(N.Close,{className:"absolute right-4 top-3 text-xl leading-none opacity-70 hover:opacity-100","aria-label":"Close"},h(X)):null)));
const MIDDLE="fixed left-1/2 top-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg p-6";
const head=wrap("div","flex flex-col space-y-1.5"),foot=wrap("div","flex justify-end gap-2");
const say=(N)=>[wrap(N.Title,"text-lg font-semibold leading-none"),wrap(N.Description,"text-sm opacity-70")];
const D=R.Dialog,A=R.AlertDialog;
Object.assign(exports,{Dialog:D.Root,DialogTrigger:D.Trigger,DialogClose:D.Close,DialogPortal:D.Portal,DialogContent:box(D,MIDDLE,true),DialogHeader:head,DialogFooter:foot,DialogTitle:say(D)[0],DialogDescription:say(D)[1]});
Object.assign(exports,{Sheet:D.Root,SheetTrigger:D.Trigger,SheetClose:D.Close,SheetContent:box(D,"fixed inset-y-0 right-0 z-50 h-full w-3/4 max-w-sm p-6",true),SheetHeader:head,SheetFooter:foot,SheetTitle:say(D)[0],SheetDescription:say(D)[1]});
const PRESS="inline-flex h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-medium";
Object.assign(exports,{AlertDialog:A.Root,AlertDialogTrigger:A.Trigger,AlertDialogContent:box(A,MIDDLE),AlertDialogHeader:head,AlertDialogFooter:foot,AlertDialogTitle:say(A)[0],AlertDialogDescription:say(A)[1],AlertDialogAction:wrap(A.Action,PRESS+" bg-slate-900 text-white hover:bg-slate-800"),AlertDialogCancel:wrap(A.Cancel,PRESS+" border border-slate-300 hover:bg-slate-100")});
const T=R.Tabs;
Object.assign(exports,{Tabs:T.Root,TabsList:wrap(T.List,"inline-flex h-10 items-center justify-center rounded-md bg-slate-100 p-1 text-slate-500"),TabsTrigger:wrap(T.Trigger,"inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-slate-950 data-[state=active]:shadow-sm"),TabsContent:wrap(T.Content,"mt-2")});
const S=R.Select;
Object.assign(exports,{Select:S.Root,SelectGroup:S.Group,SelectValue:S.Value,SelectLabel:wrap(S.Label,"px-3 py-1.5 text-sm font-semibold"),SelectSeparator:wrap(S.Separator,"my-1 h-px bg-slate-200"),
SelectTrigger:forwardRef(({className,children,...p},ref)=>h(S.Trigger,{ref,className:join(FIELD,className),...p},children,h(S.Icon,{className:"ml-2 opacity-60"},"\\u25be"))),
SelectContent:forwardRef(({className,children,position="popper",...p},ref)=>h(S.Portal,null,h(S.Content,{ref,position,sideOffset:4,className:join("z-50 max-h-80 min-w-32 overflow-hidden rounded-md p-1",PANEL,className),...p},h(S.Viewport,null,children)))),
SelectItem:forwardRef(({className,children,...p},ref)=>h(S.Item,{ref,className:join(ROW,className),...p},h(S.ItemText,null,children)))});
const P=R.Tooltip;
const hint=(props)=>h(P.Root,props);
Object.assign(exports,{TooltipProvider:P.Provider,Tooltip:(p)=>h(P.Provider,{delayDuration:200},hint(p)),TooltipTrigger:P.Trigger,TooltipContent:forwardRef(({className,sideOffset=4,...p},ref)=>h(P.Portal,null,h(P.Content,{ref,sideOffset,className:join("z-50 rounded-md px-3 py-1.5 text-sm",PANEL,className),...p})))});
const O=R.Popover;
Object.assign(exports,{Popover:O.Root,PopoverTrigger:O.Trigger,PopoverAnchor:O.Anchor,PopoverContent:forwardRef(({className,align="center",sideOffset=4,...p},ref)=>h(O.Portal,null,h(O.Content,{ref,align,sideOffset,className:join("z-50 w-72 rounded-md p-4",PANEL,className),...p})))});
const M=R.DropdownMenu;
Object.assign(exports,{DropdownMenu:M.Root,DropdownMenuTrigger:M.Trigger,DropdownMenuGroup:M.Group,DropdownMenuRadioGroup:M.RadioGroup,DropdownMenuItem:wrap(M.Item,ROW),DropdownMenuCheckboxItem:wrap(M.CheckboxItem,ROW),DropdownMenuRadioItem:wrap(M.RadioItem,ROW),DropdownMenuLabel:wrap(M.Label,"px-3 py-1.5 text-sm font-semibold"),DropdownMenuSeparator:wrap(M.Separator,"my-1 h-px bg-slate-200"),DropdownMenuContent:forwardRef(({className,sideOffset=4,...p},ref)=>h(M.Portal,null,h(M.Content,{ref,sideOffset,className:join("z-50 min-w-32 rounded-md p-1",PANEL,className),...p})))});
const C=R.Checkbox,G=R.RadioGroup,L=R.Toggle,Q=R.ToggleGroup,V=R.Avatar,W=R.Accordion,Z=R.ScrollArea,K=R.Collapsible;
exports.Checkbox=forwardRef(({className,...p},ref)=>h(C.Root,{ref,className:join("h-5 w-5 shrink-0 rounded-sm border border-slate-500 data-[state=checked]:bg-slate-900 data-[state=checked]:text-white",className),...p},h(C.Indicator,{className:"flex items-center justify-center text-sm leading-none"},"\\u2713")));
Object.assign(exports,{RadioGroup:wrap(G.Root,"grid gap-2"),RadioGroupItem:forwardRef(({className,...p},ref)=>h(G.Item,{ref,className:join("h-5 w-5 rounded-full border border-slate-500",className),...p},h(G.Indicator,{className:"flex items-center justify-center text-xs leading-none"},"\\u25cf")))});
const LATCH="inline-flex h-10 items-center justify-center rounded-md px-3 text-sm font-medium data-[state=on]:bg-slate-200 data-[state=on]:text-slate-900";
Object.assign(exports,{Toggle:wrap(L.Root,LATCH),ToggleGroup:wrap(Q.Root,"flex items-center gap-1"),ToggleGroupItem:wrap(Q.Item,LATCH),Avatar:wrap(V.Root,"relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full"),AvatarImage:wrap(V.Image,"aspect-square h-full w-full"),AvatarFallback:wrap(V.Fallback,"flex h-full w-full items-center justify-center rounded-full bg-slate-200 text-slate-900")});
Object.assign(exports,{Accordion:W.Root,AccordionItem:wrap(W.Item,"border-b border-slate-200"),AccordionTrigger:forwardRef(({className,children,...p},ref)=>h(W.Header,{className:"flex"},h(W.Trigger,{ref,className:join("flex flex-1 items-center justify-between py-4 font-medium",className),...p},children,h("span",{"aria-hidden":true},"\\u25be")))),AccordionContent:wrap(W.Content,"overflow-hidden pb-4 text-sm"),Collapsible:K.Root,CollapsibleTrigger:K.Trigger,CollapsibleContent:K.Content});
Object.assign(exports,{ScrollArea:forwardRef(({className,children,...p},ref)=>h(Z.Root,{ref,className:join("relative overflow-hidden",className),...p},h(Z.Viewport,{className:"h-full w-full"},children))),ScrollBar:()=>null});
Object.assign(exports,{Textarea:wrap("textarea","min-h-20 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"),Skeleton:wrap("div","animate-pulse rounded-md bg-slate-200"),
Table:wrap("table","w-full text-sm"),TableHeader:wrap("thead",""),TableBody:wrap("tbody",""),TableRow:wrap("tr","border-b border-slate-200"),TableHead:wrap("th","h-10 px-2 text-left font-medium"),TableCell:wrap("td","p-2"),TableCaption:wrap("caption","mt-4 text-sm opacity-70")});
`;

const TOAST = `
const{createElement:h}=require("react");
const sonner=require("sonner");
let shown=false;
exports.Toaster=exports.Sonner=(p)=>{shown=true;return h(sonner.Toaster,p);};
const show=()=>{if(shown)return;shown=true;const at=document.createElement("div");document.body.append(at);require("react-dom/client").createRoot(at).render(h(sonner.Toaster,{}));};
const toast=(what,more)=>{show();if(typeof what==="string")return sonner.toast(what,more);const{title,description,variant,duration,action}=what||{};const id=(variant==="destructive"?sonner.toast.error:sonner.toast)(title||description,{description:title?description:undefined,duration,action});return{id,dismiss:()=>sonner.toast.dismiss(id),update:()=>{}};};
exports.toast=Object.assign(toast,sonner.toast,{});
exports.useToast=()=>({toast,toasts:[],dismiss:(id)=>sonner.toast.dismiss(id)});
`;

export const SHIMS = {
  'lucide-react': { code: `${ICON}
const{createElement:h,forwardRef}=require("react");
for(const name of Object.keys(ICONS)){
exports[name]=forwardRef(({size=24,color="currentColor",strokeWidth=2,absoluteStrokeWidth,className="",children,...p},ref)=>h("svg",{ref,xmlns:"http://www.w3.org/2000/svg",width:size,height:size,viewBox:"0 0 24 24",fill:"none",stroke:color,strokeWidth:absoluteStrokeWidth?strokeWidth*24/size:strokeWidth,strokeLinecap:"round",strokeLinejoin:"round",className,...p},...ICONS[name].map(([tag,a],i)=>h(tag,{key:i,...a})),children));
}
` },
  'lucide-page': { code: `(function(){${ICON}
window.lucide={icons:ICONS,createIcons:function(o){
var root=o&&o.root||document,extra=o&&o.attrs||{};
root.querySelectorAll("[data-lucide]").forEach(function(el){
var name=el.getAttribute("data-lucide"),icon=ICONS[name];if(!icon||el.tagName.toLowerCase()==="svg")return;
var ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
var a={xmlns:ns,width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};
for(var k in a)svg.setAttribute(k,a[k]);
for(var e in extra)if(e!=="class")svg.setAttribute(e,extra[e]);
Array.prototype.forEach.call(el.attributes,function(x){svg.setAttribute(x.name,x.value);});
svg.setAttribute("class",["lucide lucide-"+name,el.getAttribute("class"),extra["class"]].filter(Boolean).join(" "));
icon.forEach(function(p){var c=document.createElementNS(ns,p[0]);for(var q in p[1])c.setAttribute(q,p[1][q]);svg.appendChild(c);});
el.replaceWith(svg);
});}};
})();` },
  clsx: { code: `
const flat=(a)=>a.flatMap((x)=>!x?[]:Array.isArray(x)?flat(x):typeof x==="object"?Object.keys(x).filter((k)=>x[k]):[String(x)]);
const clsx=(...a)=>flat(a).join(" ");
const what=(c)=>{const at=c.lastIndexOf(":")+1,n=c.slice(at).replace(/^[!-]/,"");
const g=/^text-(xs|sm|base|lg|\\d?xl)$/.test(n)?"size":/^text-(left|center|right|justify)$/.test(n)?"align":/^border(-[\\dxytrbl]+)?$/.test(n)?"w"+n.replace(/-\\d+$/,""):/^(bg|text|border|rounded|shadow|font|h|w|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|leading|tracking|z|opacity|size|min-h|min-w|max-w|max-h)(-|$)/.exec(n)?.[1];
return g?c.slice(0,at)+g:/^(flex|inline-flex|grid|block|inline-block|inline|hidden)$/.test(n)?c.slice(0,at)+"display":c;};
const twMerge=(...a)=>{const seen=new Set();return clsx(...a).split(/\\s+/).reverse().filter((c)=>{const w=what(c);if(seen.has(w))return false;seen.add(w);return true;}).reverse().join(" ");};
module.exports=Object.assign(clsx,{default:clsx,clsx,cn:twMerge,twMerge,twJoin:clsx,__esModule:true});
` },
  'class-variance-authority': { code: `
exports.cva=(base,{variants={},defaultVariants={},compoundVariants=[]}={})=>(props={})=>{
const pick={...defaultVariants,...Object.fromEntries(Object.entries(props||{}).filter(([,v])=>v!==undefined))};
return[base,...Object.keys(variants).map((k)=>variants[k][pick[k]]),...compoundVariants.filter((c)=>Object.keys(c).every((k)=>k==="class"||k==="className"||c[k]===pick[k])).map((c)=>c.class||c.className),pick.class,pick.className].flat().filter(Boolean).join(" ");};
` },
  // The kits of the AI services. A game cannot reach them from here, so each request is turned down, which
  // games answer with words of their own; the lists in a kit (Type.OBJECT, Modality.AUDIO) keep working.
  'nexora/ai': { code: `
const no=()=>Promise.reject(new Error("This game has no AI service here"));
const ask=()=>new Proxy(function(){},{get:(t,k)=>k==="then"?(ok,bad)=>no().then(ok,bad):k==="catch"?(bad)=>no().catch(bad):k==="finally"?(f)=>no().finally(f):typeof k==="symbol"?undefined:ask(),apply:()=>ask(),construct:()=>ask()});
const kit=new Proxy(function(){},{get:(t,k)=>k==="prototype"||typeof k==="symbol"?t[k]:String(k),apply:()=>ask(),construct:()=>ask()});
const own={__esModule:true,default:kit};
module.exports=new Proxy(own,{get:(t,k)=>k in t?t[k]:kit,has:()=>true});
` },
  // Table lists and server parts a page shares with its maker's server: any word is allowed and leads
  // nowhere, only a check of a value hands that value back.
  'nexora/server': { code: `
const any=()=>new Proxy(function(){},{get:(t,k)=>k==="then"||typeof k==="symbol"?undefined:k==="prototype"?t[k]:k==="parse"?(v)=>v:k==="safeParse"?(v)=>({success:true,data:v}):any(),apply:()=>any(),construct:()=>any()});
const all=any();module.exports=new Proxy({__esModule:true,default:all},{get:(t,k)=>k in t?t[k]:all,has:()=>true});
` },
  uuid: { code: `
const v4=()=>{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;return[...b].map((x,i)=>([4,6,8,10].includes(i)?"-":"")+x.toString(16).padStart(2,"0")).join("");};
module.exports={v4,v1:v4,v7:v4};
` },
  nanoid: { code: `
const abc="useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
const customAlphabet=(abc,size=21)=>(n=size)=>Array.from(crypto.getRandomValues(new Uint32Array(n)),(x)=>abc[x%abc.length]).join("");
module.exports={nanoid:customAlphabet(abc),customAlphabet,urlAlphabet:abc};
` },
  // Leva is a panel for the maker; players get the values it starts with
  leva: { code: `
const plain=(s)=>typeof s==="function"?plain(s()):Object.fromEntries(Object.entries(s||{}).flatMap(([k,v])=>v&&v.__folder?Object.entries(plain(v.__folder)):[[k,v&&typeof v==="object"&&!Array.isArray(v)?("value" in v?v.value:"options" in v?Object.values(v.options)[0]:v):v]]));
const useControls=(a,b,c)=>{const s=typeof a==="string"?b:a,{useState}=require("react"),[now,set]=useState(()=>plain(s));return typeof s==="function"?[now,(x)=>set((o)=>({...o,...x}))]:now;};
module.exports={useControls,folder:(x)=>({__folder:x}),button:()=>({}),Leva:()=>null,LevaPanel:()=>null,useCreateStore:()=>({}),levaStore:{}};
` },
  '@gsap/react': { code: `
const{useLayoutEffect,useRef}=require("react");const{gsap}=require("gsap");
const useGSAP=(run,more)=>{const o=Array.isArray(more)?{dependencies:more}:more||{};const own=useRef(null);own.current=own.current||gsap.context(()=>{});
useLayoutEffect(()=>{const c=gsap.context(run||(()=>{}),o.scope);return()=>c.revert();},o.dependencies||[]);
return{context:own.current,contextSafe:(f)=>f};};useGSAP.register=()=>{};
module.exports={useGSAP};
` },
  // Next.js wraps a page in its own parts; in a game they come down to plain ones
  'next/image': { code: `
const{createElement:h,forwardRef}=require("react");
exports.default=forwardRef(({src,fill,priority,quality,placeholder,blurDataURL,loader,unoptimized,style,...p},ref)=>h("img",{ref,src:src&&src.src||src,style:fill?{position:"absolute",inset:0,width:"100%",height:"100%",...style}:style,...p}));
` },
  'next/dynamic': { code: `
const{createElement:h,lazy,Suspense}=require("react");
exports.default=(load,{loading}={})=>{const Part=lazy(async()=>{const m=await(typeof load==="function"?load():load.loader());return{default:m.default||m};});return(p)=>h(Suspense,{fallback:loading?h(loading,{}):null},h(Part,p));};
` },
  'next/font/google': { code: `
module.exports=new Proxy({__esModule:true},{get:(t,name)=>name in t?t[name]:()=>({className:"",variable:"",style:{fontFamily:String(name).replace(/_/g," ")+", sans-serif"}})});
` },
  // Glasses cannot be reached from a frame of this kind: the scene is shown on the screen as it is
  '@react-three/xr': { code: `
const R=require("react");const quiet=()=>{};const state={session:null,mode:null,isPresenting:false,inputSourceStates:[],controllers:[],player:null};
const part=({children})=>R.createElement(R.Fragment,null,children),none=()=>null;
exports.createXRStore=()=>({getState:()=>state,subscribe:()=>quiet,setState:quiet,enterVR:quiet,enterAR:quiet,enterXR:quiet,destroy:quiet});
for(const n of ["XR","XROrigin","XRSpace","Interactive","RayGrab"])exports[n]=part;for(const n of ["VRButton","ARButton","XRButton","Controllers","Hands","XRDomOverlay","TeleportTarget","XRControllerModel","XRHandModel"])exports[n]=none;
exports.IfInSessionMode=({children,deny})=>deny?exports.XR({children}):null;exports.useXR=(pick)=>pick?pick(state):state;exports.useXRStore=()=>exports.createXRStore();
for(const n of ["useController","useXRInputSourceState","useXRInputSourceStateContext","useHitTest","useXREvent","useXRInputSourceEvent","useXRControllerLocomotion","useInteraction"])exports[n]=quiet;
exports.useXRSessionModeSupported=exports.useXRSessionSupported=()=>false;` },
  'next/head': { code: `exports.default=()=>null;` },
  'nexora/ui': {
    parts: ['button', 'card', 'badge', 'alert', 'input', 'label', 'separator', 'progress', 'slider', 'switch'],
    code: UI
  },
  'nexora/ui-more': {
    parts: ['dialog', 'sheet', 'alert-dialog', 'tabs', 'select', 'tooltip', 'popover', 'dropdown-menu', 'checkbox', 'radio-group', 'toggle', 'toggle-group', 'avatar', 'accordion', 'collapsible', 'scroll-area', 'textarea', 'skeleton', 'table'],
    code: UI_MORE
  },
  'nexora/toast': { parts: ['toaster', 'toast', 'sonner', 'use-toast'], code: TOAST },
  // Icons by the names other sets use, drawn with the nearest Lucide one, see iconFor() in buildGame.js
  'react-icons': { code: `
const ICONS=__REACT_ICONS__;
const{createElement:h}=require("react");
for(const name of Object.keys(ICONS)){
exports[name]=({size=/^Icon[A-Z]/.test(name)?24:"1em",color="currentColor",title,style,className,...p})=>h("svg",{xmlns:"http://www.w3.org/2000/svg",width:size,height:size,viewBox:"0 0 24 24",fill:"none",stroke:color,strokeWidth:2.4,strokeLinecap:"round",strokeLinejoin:"round",style:{display:"inline-block",verticalAlign:"-0.125em",...style},className,...p},title?h("title",null,title):null,...ICONS[name].map(([tag,a],i)=>h(tag,{key:i,...a})));
}
exports.IconContext={Provider:({children})=>children};
` }
};
for (const same of ['classnames', 'tailwind-merge']) SHIMS[same] = SHIMS.clsx;
for (const same of ['next/script', '@vercel/analytics/react', '@vercel/analytics/next', '@vercel/analytics', '@vercel/speed-insights', '@vercel/speed-insights/react', '@vercel/speed-insights/next']) SHIMS[same] = { code: 'exports.default=exports.Analytics=exports.SpeedInsights=()=>null;' };
SHIMS['next/font/local'] = { code: 'exports.default=()=>({className:"",variable:"",style:{}});' };
Object.assign(SHIMS, ROUTE_SHIMS, SERVICE_SHIMS, PHONE_SHIMS, PLATFORM_SHIMS);
SHIMS['nanoid/non-secure'] = SHIMS.nanoid;

