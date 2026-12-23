/**
 * Small pieces games from AI tools import that are not libraries of their own weight: icon and class
 * name helpers, and the plain parts of shadcn/ui. Written into the game only when it asks for them.
 */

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
  // A player has no account at the maker's database: every question to it is answered with "nothing there"
  '@supabase/supabase-js': { code: `
const answer={data:null,count:null,error:{message:"This game has no database here"}};
const ask=()=>new Proxy(function(){},{get:(t,k)=>k==="then"?(ok)=>Promise.resolve(answer).then(ok):k==="catch"||k==="finally"?()=>ask():ask(),apply:()=>ask()});
const nobody={data:{session:null,user:null,subscription:{unsubscribe(){}}},error:null};
const auth=new Proxy({onAuthStateChange:()=>nobody},{get:(t,k)=>t[k]||(async()=>nobody)});
const channel={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>"ok",send:async()=>"ok",track:async()=>"ok",presenceState:()=>({})};
exports.createClient=()=>({auth,from:ask,rpc:ask,functions:{invoke:async()=>answer},storage:{from:()=>new Proxy({getPublicUrl:()=>({data:{publicUrl:""}})},{get:(t,k)=>t[k]||(async()=>answer)})},channel:()=>channel,removeChannel:async()=>"ok",removeAllChannels:async()=>[]});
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
  'next/link': { code: `
const{createElement:h}=require("react");
exports.default=({href,prefetch,replace,scroll,...p})=>h("a",{href:"#",...p,onClick:(e)=>{e.preventDefault();p.onClick&&p.onClick(e);}});
` },
  'next/dynamic': { code: `
const{createElement:h,lazy,Suspense}=require("react");
exports.default=(load,{loading}={})=>{const Part=lazy(async()=>{const m=await(typeof load==="function"?load():load.loader());return{default:m.default||m};});return(p)=>h(Suspense,{fallback:loading?h(loading,{}):null},h(Part,p));};
` },
  'next/navigation': { code: `
const go={push(){},replace(){},back(){},forward(){},refresh(){},prefetch(){}};
module.exports={useRouter:()=>go,usePathname:()=>"/",useSearchParams:()=>new URLSearchParams(),useParams:()=>({}),redirect(){},notFound(){}};
` },
  'next/font/google': { code: `
module.exports=new Proxy({__esModule:true},{get:(t,name)=>name in t?t[name]:()=>({className:"",variable:"",style:{fontFamily:String(name).replace(/_/g," ")+", sans-serif"}})});
` },
  'next/head': { code: `exports.default=()=>null;` },
  'nexora/ui': {
    parts: ['button', 'card', 'badge', 'alert', 'input', 'label', 'separator', 'progress', 'slider', 'switch'],
    code: UI
  }
};
for (const same of ['classnames', 'tailwind-merge']) SHIMS[same] = SHIMS.clsx;
for (const same of ['next/script', '@vercel/analytics/react', '@vercel/analytics/next', '@vercel/analytics']) SHIMS[same] = { code: 'exports.default=exports.Analytics=exports.SpeedInsights=()=>null;' };
SHIMS['next/font/local'] = { code: 'exports.default=()=>({className:"",variable:"",style:{}});' };
SHIMS['next/router'] = SHIMS['next/navigation'];

