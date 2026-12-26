import _,{isValidElement as W,useRef as G,useLayoutEffect as _t,useEffect as yt,cloneElement as lt,useSyncExternalStore as Et,useState as ft}from"react";function mt(t){var o,a,s="";if(typeof t=="string"||typeof t=="number")s+=t;else if(typeof t=="object")if(Array.isArray(t)){var r=t.length;for(o=0;o<r;o++)t[o]&&(a=mt(t[o]))&&(s&&(s+=" "),s+=a)}else for(a in t)t[a]&&(s&&(s+=" "),s+=a);return s}function It(){for(var t,o,a=0,s="",r=arguments.length;a<r;a++)(t=arguments[a])&&(o=mt(t))&&(s&&(s+=" "),s+=o);return s}var A=It;var J=t=>typeof t=="number"&&!isNaN(t),U=t=>typeof t=="string",L=t=>typeof t=="function",et=t=>U(t)||L(t)?t:null,ct=t=>W(t)||U(t)||L(t)||J(t);function wt(t,o,a){a===void 0&&(a=300);let{scrollHeight:s,style:r}=t;requestAnimationFrame(()=>{r.minHeight="initial",r.height=s+"px",r.transition=`all ${a}ms`,requestAnimationFrame(()=>{r.height="0",r.padding="0",r.margin="0",setTimeout(o,a)})})}function rt(t){let{enter:o,exit:a,appendPosition:s=!1,collapse:r=!0,collapseDuration:c=300}=t;return function(e){let{children:v,position:y,preventExitTransition:x,done:d,nodeRef:k,isIn:h,playToast:E}=e,p=s?`${o}--${y}`:o,f=s?`${a}--${y}`:a,T=G(0);return _t(()=>{let m=k.current,l=p.split(" "),n=u=>{u.target===k.current&&(E(),m.removeEventListener("animationend",n),m.removeEventListener("animationcancel",n),T.current===0&&u.type!=="animationcancel"&&m.classList.remove(...l))};m.classList.add(...l),m.addEventListener("animationend",n),m.addEventListener("animationcancel",n)},[]),yt(()=>{let m=k.current,l=()=>{m.removeEventListener("animationend",l),r?wt(m,d,c):d()};h||(x?l():(T.current=1,m.className+=` ${f}`,m.addEventListener("animationend",l)))},[h]),_.createElement(_.Fragment,null,v)}}function pt(t,o){return t!=null?{content:t.content,containerId:t.props.containerId,id:t.props.toastId,theme:t.props.theme,type:t.props.type,data:t.props.data||{},isLoading:t.props.isLoading,icon:t.props.icon,status:o}:{}}var w=new Map,K=[],dt=new Set,Ct=t=>dt.forEach(o=>o(t)),gt=()=>w.size>0;function bt(t,o){var a;if(o)return!((a=w.get(o))==null||!a.isToastActive(t));let s=!1;return w.forEach(r=>{r.isToastActive(t)&&(s=!0)}),s}function vt(t,o){ct(t)&&(gt()||K.push({content:t,options:o}),w.forEach(a=>{a.buildToast(t,o)}))}function ut(t,o){w.forEach(a=>{o!=null&&o!=null&&o.containerId?o?.containerId===a.id&&a.toggle(t,o?.id):a.toggle(t,o?.id)})}function Lt(t){let{subscribe:o,getSnapshot:a,setProps:s}=G((function(c){let e=c.containerId||1;return{subscribe(v){let y=(function(d,k,h){let E=1,p=0,f=[],T=[],m=[],l=k,n=new Map,u=new Set,N=()=>{m=Array.from(n.values()),u.forEach(i=>i())},D=i=>{T=i==null?[]:T.filter(g=>g!==i),N()},I=i=>{let{toastId:g,onOpen:C,updateId:R,children:B}=i.props,Y=R==null;i.staleId&&n.delete(i.staleId),n.set(g,i),T=[...T,i.props.toastId].filter(S=>S!==i.staleId),N(),h(pt(i,Y?"added":"updated")),Y&&L(C)&&C(W(B)&&B.props)};return{id:d,props:l,observe:i=>(u.add(i),()=>u.delete(i)),toggle:(i,g)=>{n.forEach(C=>{g!=null&&g!==C.props.toastId||L(C.toggle)&&C.toggle(i)})},removeToast:D,toasts:n,clearQueue:()=>{p-=f.length,f=[]},buildToast:(i,g)=>{if((P=>{let{containerId:O,toastId:z,updateId:$}=P,F=O?O!==d:d!==1,V=n.has(z)&&$==null;return F||V})(g))return;let{toastId:C,updateId:R,data:B,staleId:Y,delay:S}=g,j=()=>{D(C)},tt=R==null;tt&&p++;let M={...l,style:l.toastStyle,key:E++,...Object.fromEntries(Object.entries(g).filter(P=>{let[O,z]=P;return z!=null})),toastId:C,updateId:R,data:B,closeToast:j,isIn:!1,className:et(g.className||l.toastClassName),bodyClassName:et(g.bodyClassName||l.bodyClassName),progressClassName:et(g.progressClassName||l.progressClassName),autoClose:!g.isLoading&&(X=g.autoClose,q=l.autoClose,X===!1||J(X)&&X>0?X:q),deleteToast(){let P=n.get(C),{onClose:O,children:z}=P.props;L(O)&&O(W(z)&&z.props),h(pt(P,"removed")),n.delete(C),p--,p<0&&(p=0),f.length>0?I(f.shift()):N()}};var X,q;M.closeButton=l.closeButton,g.closeButton===!1||ct(g.closeButton)?M.closeButton=g.closeButton:g.closeButton===!0&&(M.closeButton=!ct(l.closeButton)||l.closeButton);let Q=i;W(i)&&!U(i.type)?Q=lt(i,{closeToast:j,toastProps:M,data:B}):L(i)&&(Q=i({closeToast:j,toastProps:M,data:B}));let H={content:Q,props:M,staleId:Y};l.limit&&l.limit>0&&p>l.limit&&tt?f.push(H):J(S)?setTimeout(()=>{I(H)},S):I(H)},setProps(i){l=i},setToggle:(i,g)=>{n.get(i).toggle=g},isToastActive:i=>T.some(g=>g===i),getSnapshot:()=>m}})(e,c,Ct);w.set(e,y);let x=y.observe(v);return K.forEach(d=>vt(d.content,d.options)),K=[],()=>{x(),w.delete(e)}},setProps(v){var y;(y=w.get(e))==null||y.setProps(v)},getSnapshot(){var v;return(v=w.get(e))==null?void 0:v.getSnapshot()}}})(t)).current;s(t);let r=Et(o,a,a);return{getToastToRender:function(c){if(!r)return[];let e=new Map;return t.newestOnTop&&r.reverse(),r.forEach(v=>{let{position:y}=v.props;e.has(y)||e.set(y,[]),e.get(y).push(v)}),Array.from(e,v=>c(v[0],v[1]))},isToastActive:bt,count:r?.length}}function Ot(t){let[o,a]=ft(!1),[s,r]=ft(!1),c=G(null),e=G({start:0,delta:0,removalDistance:0,canCloseOnClick:!0,canDrag:!1,didMove:!1}).current,{autoClose:v,pauseOnHover:y,closeToast:x,onClick:d,closeOnClick:k}=t;var h,E;function p(){a(!0)}function f(){a(!1)}function T(n){let u=c.current;e.canDrag&&u&&(e.didMove=!0,o&&f(),e.delta=t.draggableDirection==="x"?n.clientX-e.start:n.clientY-e.start,e.start!==n.clientX&&(e.canCloseOnClick=!1),u.style.transform=`translate3d(${t.draggableDirection==="x"?`${e.delta}px, var(--y)`:`0, calc(${e.delta}px + var(--y))`},0)`,u.style.opacity=""+(1-Math.abs(e.delta/e.removalDistance)))}function m(){document.removeEventListener("pointermove",T),document.removeEventListener("pointerup",m);let n=c.current;if(e.canDrag&&e.didMove&&n){if(e.canDrag=!1,Math.abs(e.delta)>e.removalDistance)return r(!0),t.closeToast(),void t.collapseAll();n.style.transition="transform 0.2s, opacity 0.2s",n.style.removeProperty("transform"),n.style.removeProperty("opacity")}}(E=w.get((h={id:t.toastId,containerId:t.containerId,fn:a}).containerId||1))==null||E.setToggle(h.id,h.fn),yt(()=>{if(t.pauseOnFocusLoss)return document.hasFocus()||f(),window.addEventListener("focus",p),window.addEventListener("blur",f),()=>{window.removeEventListener("focus",p),window.removeEventListener("blur",f)}},[t.pauseOnFocusLoss]);let l={onPointerDown:function(n){if(t.draggable===!0||t.draggable===n.pointerType){e.didMove=!1,document.addEventListener("pointermove",T),document.addEventListener("pointerup",m);let u=c.current;e.canCloseOnClick=!0,e.canDrag=!0,u.style.transition="none",t.draggableDirection==="x"?(e.start=n.clientX,e.removalDistance=u.offsetWidth*(t.draggablePercent/100)):(e.start=n.clientY,e.removalDistance=u.offsetHeight*(t.draggablePercent===80?1.5*t.draggablePercent:t.draggablePercent)/100)}},onPointerUp:function(n){let{top:u,bottom:N,left:D,right:I}=c.current.getBoundingClientRect();n.nativeEvent.type!=="touchend"&&t.pauseOnHover&&n.clientX>=D&&n.clientX<=I&&n.clientY>=u&&n.clientY<=N?f():p()}};return v&&y&&(l.onMouseEnter=f,t.stacked||(l.onMouseLeave=p)),k&&(l.onClick=n=>{d&&d(n),e.canCloseOnClick&&x()}),{playToast:p,pauseToast:f,isRunning:o,preventExitTransition:s,toastRef:c,eventHandlers:l}}function zt(t){let{delay:o,isRunning:a,closeToast:s,type:r="default",hide:c,className:e,style:v,controlledProgress:y,progress:x,rtl:d,isIn:k,theme:h}=t,E=c||y&&x===0,p={...v,animationDuration:`${o}ms`,animationPlayState:a?"running":"paused"};y&&(p.transform=`scaleX(${x})`);let f=A("Toastify__progress-bar",y?"Toastify__progress-bar--controlled":"Toastify__progress-bar--animated",`Toastify__progress-bar-theme--${h}`,`Toastify__progress-bar--${r}`,{"Toastify__progress-bar--rtl":d}),T=L(e)?e({rtl:d,type:r,defaultClassName:f}):A(f,e),m={[y&&x>=1?"onTransitionEnd":"onAnimationEnd"]:y&&x<1?null:()=>{k&&s()}};return _.createElement("div",{className:"Toastify__progress-bar--wrp","data-hidden":E},_.createElement("div",{className:`Toastify__progress-bar--bg Toastify__progress-bar-theme--${h} Toastify__progress-bar--${r}`}),_.createElement("div",{role:"progressbar","aria-hidden":E?"true":"false","aria-label":"notification timer",className:T,style:p,...m}))}var Nt=1,Tt=()=>""+Nt++;function Pt(t){return t&&(U(t.toastId)||J(t.toastId))?t.toastId:Tt()}function Z(t,o){return vt(t,o),o.toastId}function st(t,o){return{...o,type:o&&o.type||t,toastId:Pt(o)}}function ot(t){return(o,a)=>Z(o,st(t,a))}function b(t,o){return Z(t,st("default",o))}b.loading=(t,o)=>Z(t,st("default",{isLoading:!0,autoClose:!1,closeOnClick:!1,closeButton:!1,draggable:!1,...o})),b.promise=function(t,o,a){let s,{pending:r,error:c,success:e}=o;r&&(s=U(r)?b.loading(r,a):b.loading(r.render,{...a,...r}));let v={isLoading:null,autoClose:null,closeOnClick:null,closeButton:null,draggable:null},y=(d,k,h)=>{if(k==null)return void b.dismiss(s);let E={type:d,...v,...a,data:h},p=U(k)?{render:k}:k;return s?b.update(s,{...E,...p}):b(p.render,{...E,...p}),h},x=L(t)?t():t;return x.then(d=>y("success",e,d)).catch(d=>y("error",c,d)),x},b.success=ot("success"),b.info=ot("info"),b.error=ot("error"),b.warning=ot("warning"),b.warn=b.warning,b.dark=(t,o)=>Z(t,st("default",{theme:"dark",...o})),b.dismiss=function(t){(function(o){var a;if(gt()){if(o==null||U(a=o)||J(a))w.forEach(s=>{s.removeToast(o)});else if(o&&("containerId"in o||"id"in o)){let s=w.get(o.containerId);s?s.removeToast(o.id):w.forEach(r=>{r.removeToast(o.id)})}}else K=K.filter(s=>o!=null&&s.options.toastId!==o)})(t)},b.clearWaitingQueue=function(t){t===void 0&&(t={}),w.forEach(o=>{!o.props.limit||t.containerId&&o.id!==t.containerId||o.clearQueue()})},b.isActive=bt,b.update=function(t,o){o===void 0&&(o={});let a=((s,r)=>{var c;let{containerId:e}=r;return(c=w.get(e||1))==null?void 0:c.toasts.get(s)})(t,o);if(a){let{props:s,content:r}=a,c={delay:100,...s,...o,toastId:o.toastId||t,updateId:Tt()};c.toastId!==t&&(c.staleId=t);let e=c.render||r;delete c.render,Z(e,c)}},b.done=t=>{b.update(t,{progress:1})},b.onChange=function(t){return dt.add(t),()=>{dt.delete(t)}},b.play=t=>ut(!0,t),b.pause=t=>ut(!1,t);var $t=typeof window<"u"?_t:yt,at=t=>{let{theme:o,type:a,isLoading:s,...r}=t;return _.createElement("svg",{viewBox:"0 0 24 24",width:"100%",height:"100%",fill:o==="colored"?"currentColor":`var(--toastify-icon-color-${a})`,...r})},it={info:function(t){return _.createElement(at,{...t},_.createElement("path",{d:"M12 0a12 12 0 1012 12A12.013 12.013 0 0012 0zm.25 5a1.5 1.5 0 11-1.5 1.5 1.5 1.5 0 011.5-1.5zm2.25 13.5h-4a1 1 0 010-2h.75a.25.25 0 00.25-.25v-4.5a.25.25 0 00-.25-.25h-.75a1 1 0 010-2h1a2 2 0 012 2v4.75a.25.25 0 00.25.25h.75a1 1 0 110 2z"}))},warning:function(t){return _.createElement(at,{...t},_.createElement("path",{d:"M23.32 17.191L15.438 2.184C14.728.833 13.416 0 11.996 0c-1.42 0-2.733.833-3.443 2.184L.533 17.448a4.744 4.744 0 000 4.368C1.243 23.167 2.555 24 3.975 24h16.05C22.22 24 24 22.044 24 19.632c0-.904-.251-1.746-.68-2.44zm-9.622 1.46c0 1.033-.724 1.823-1.698 1.823s-1.698-.79-1.698-1.822v-.043c0-1.028.724-1.822 1.698-1.822s1.698.79 1.698 1.822v.043zm.039-12.285l-.84 8.06c-.057.581-.408.943-.897.943-.49 0-.84-.367-.896-.942l-.84-8.065c-.057-.624.25-1.095.779-1.095h1.91c.528.005.84.476.784 1.1z"}))},success:function(t){return _.createElement(at,{...t},_.createElement("path",{d:"M12 0a12 12 0 1012 12A12.014 12.014 0 0012 0zm6.927 8.2l-6.845 9.289a1.011 1.011 0 01-1.43.188l-4.888-3.908a1 1 0 111.25-1.562l4.076 3.261 6.227-8.451a1 1 0 111.61 1.183z"}))},error:function(t){return _.createElement(at,{...t},_.createElement("path",{d:"M11.983 0a12.206 12.206 0 00-8.51 3.653A11.8 11.8 0 000 12.207 11.779 11.779 0 0011.8 24h.214A12.111 12.111 0 0024 11.791 11.766 11.766 0 0011.983 0zM10.5 16.542a1.476 1.476 0 011.449-1.53h.027a1.527 1.527 0 011.523 1.47 1.475 1.475 0 01-1.449 1.53h-.027a1.529 1.529 0 01-1.523-1.47zM11 12.5v-6a1 1 0 012 0v6a1 1 0 11-2 0z"}))},spinner:function(){return _.createElement("div",{className:"Toastify__spinner"})}},Dt=t=>{let{isRunning:o,preventExitTransition:a,toastRef:s,eventHandlers:r,playToast:c}=Ot(t),{closeButton:e,children:v,autoClose:y,onClick:x,type:d,hideProgressBar:k,closeToast:h,transition:E,position:p,className:f,style:T,bodyClassName:m,bodyStyle:l,progressClassName:n,progressStyle:u,updateId:N,role:D,progress:I,rtl:i,toastId:g,deleteToast:C,isIn:R,isLoading:B,closeOnClick:Y,theme:S}=t,j=A("Toastify__toast",`Toastify__toast-theme--${S}`,`Toastify__toast--${d}`,{"Toastify__toast--rtl":i},{"Toastify__toast--close-on-click":Y}),tt=L(f)?f({rtl:i,position:p,type:d,defaultClassName:j}):A(j,f),M=(function(H){let{theme:P,type:O,isLoading:z,icon:$}=H,F=null,V={theme:P,type:O};return $===!1||(L($)?F=$({...V,isLoading:z}):W($)?F=lt($,V):z?F=it.spinner():(kt=>kt in it)(O)&&(F=it[O](V))),F})(t),X=!!I||!y,q={closeToast:h,type:d,theme:S},Q=null;return e===!1||(Q=L(e)?e(q):W(e)?lt(e,q):(function(H){let{closeToast:P,theme:O,ariaLabel:z="close"}=H;return _.createElement("button",{className:`Toastify__close-button Toastify__close-button--${O}`,type:"button",onClick:$=>{$.stopPropagation(),P($)},"aria-label":z},_.createElement("svg",{"aria-hidden":"true",viewBox:"0 0 14 16"},_.createElement("path",{fillRule:"evenodd",d:"M7.71 8.23l3.75 3.75-1.48 1.48-3.75-3.75-3.75 3.75L1 11.98l3.75-3.75L1 4.48 2.48 3l3.75 3.75L9.98 3l1.48 1.48-3.75 3.75z"})))})(q)),_.createElement(E,{isIn:R,done:C,position:p,preventExitTransition:a,nodeRef:s,playToast:c},_.createElement("div",{id:g,onClick:x,"data-in":R,className:tt,...r,style:T,ref:s},_.createElement("div",{...R&&{role:D},className:L(m)?m({type:d}):A("Toastify__toast-body",m),style:l},M!=null&&_.createElement("div",{className:A("Toastify__toast-icon",{"Toastify--animate-icon Toastify__zoom-enter":!B})},M),_.createElement("div",null,v)),Q,_.createElement(zt,{...N&&!X?{key:`pb-${N}`}:{},rtl:i,theme:S,delay:y,isRunning:o,isIn:R,closeToast:h,hide:k,type:d,style:u,className:n,controlledProgress:X,progress:I||0})))},nt=function(t,o){return o===void 0&&(o=!1),{enter:`Toastify--animate Toastify__${t}-enter`,exit:`Toastify--animate Toastify__${t}-exit`,appendPosition:o}},Rt=rt(nt("bounce",!0)),Ht=rt(nt("slide",!0)),Ft=rt(nt("zoom")),Ut=rt(nt("flip")),Mt={position:"top-right",transition:Rt,autoClose:5e3,closeButton:!0,pauseOnHover:!0,pauseOnFocusLoss:!0,draggable:"touch",draggablePercent:80,draggableDirection:"x",role:"alert",theme:"light"};function Yt(t){let o={...Mt,...t},a=t.stacked,[s,r]=ft(!0),c=G(null),{getToastToRender:e,isToastActive:v,count:y}=Lt(o),{className:x,style:d,rtl:k,containerId:h}=o;function E(f){let T=A("Toastify__toast-container",`Toastify__toast-container--${f}`,{"Toastify__toast-container--rtl":k});return L(x)?x({position:f,rtl:k,defaultClassName:T}):A(T,et(x))}function p(){a&&(r(!0),b.play())}return $t(()=>{if(a){var f;let T=c.current.querySelectorAll('[data-in="true"]'),m=12,l=(f=o.position)==null?void 0:f.includes("top"),n=0,u=0;Array.from(T).reverse().forEach((N,D)=>{let I=N;I.classList.add("Toastify__toast--stacked"),D>0&&(I.dataset.collapsed=`${s}`),I.dataset.pos||(I.dataset.pos=l?"top":"bot");let i=n*(s?.2:1)+(s?0:m*D);I.style.setProperty("--y",`${l?i:-1*i}px`),I.style.setProperty("--g",`${m}`),I.style.setProperty("--s",""+(1-(s?u:0))),n+=I.offsetHeight,u+=.025})}},[s,y,a]),_.createElement("div",{ref:c,className:"Toastify",id:h,onMouseEnter:()=>{a&&(r(!1),b.pause())},onMouseLeave:p},e((f,T)=>{let m=T.length?{...d}:{...d,pointerEvents:"none"};return _.createElement("div",{className:E(f),style:m,key:`container-${f}`},T.map(l=>{let{content:n,props:u}=l;return _.createElement(Dt,{...u,stacked:a,collapseAll:p,isIn:v(u.toastId,u.containerId),style:u.style,key:`toast-${u.key}`},n)}))}))}var ht=`:root {
  --toastify-color-light: #fff;
  --toastify-color-dark: #121212;
  --toastify-color-info: #3498db;
  --toastify-color-success: #07bc0c;
  --toastify-color-warning: #f1c40f;
  --toastify-color-error: #e74c3c;
  --toastify-color-transparent: rgba(255, 255, 255, 0.7);
  --toastify-icon-color-info: var(--toastify-color-info);
  --toastify-icon-color-success: var(--toastify-color-success);
  --toastify-icon-color-warning: var(--toastify-color-warning);
  --toastify-icon-color-error: var(--toastify-color-error);
  --toastify-toast-width: 320px;
  --toastify-toast-offset: 16px;
  --toastify-toast-top: max(var(--toastify-toast-offset), env(safe-area-inset-top));
  --toastify-toast-right: max(var(--toastify-toast-offset), env(safe-area-inset-right));
  --toastify-toast-left: max(var(--toastify-toast-offset), env(safe-area-inset-left));
  --toastify-toast-bottom: max(var(--toastify-toast-offset), env(safe-area-inset-bottom));
  --toastify-toast-background: #fff;
  --toastify-toast-min-height: 64px;
  --toastify-toast-max-height: 800px;
  --toastify-toast-bd-radius: 6px;
  --toastify-font-family: sans-serif;
  --toastify-z-index: 9999;
  --toastify-text-color-light: #757575;
  --toastify-text-color-dark: #fff;
  --toastify-text-color-info: #fff;
  --toastify-text-color-success: #fff;
  --toastify-text-color-warning: #fff;
  --toastify-text-color-error: #fff;
  --toastify-spinner-color: #616161;
  --toastify-spinner-color-empty-area: #e0e0e0;
  --toastify-color-progress-light: linear-gradient(
    to right,
    #4cd964,
    #5ac8fa,
    #007aff,
    #34aadc,
    #5856d6,
    #ff2d55
  );
  --toastify-color-progress-dark: #bb86fc;
  --toastify-color-progress-info: var(--toastify-color-info);
  --toastify-color-progress-success: var(--toastify-color-success);
  --toastify-color-progress-warning: var(--toastify-color-warning);
  --toastify-color-progress-error: var(--toastify-color-error);
  --toastify-color-progress-bgo: 0.2;
}

.Toastify__toast-container {
  z-index: var(--toastify-z-index);
  -webkit-transform: translate3d(0, 0, var(--toastify-z-index));
  position: fixed;
  padding: 4px;
  width: var(--toastify-toast-width);
  box-sizing: border-box;
  color: #fff;
}
.Toastify__toast-container--top-left {
  top: var(--toastify-toast-top);
  left: var(--toastify-toast-left);
}
.Toastify__toast-container--top-center {
  top: var(--toastify-toast-top);
  left: 50%;
  transform: translateX(-50%);
}
.Toastify__toast-container--top-right {
  top: var(--toastify-toast-top);
  right: var(--toastify-toast-right);
}
.Toastify__toast-container--bottom-left {
  bottom: var(--toastify-toast-bottom);
  left: var(--toastify-toast-left);
}
.Toastify__toast-container--bottom-center {
  bottom: var(--toastify-toast-bottom);
  left: 50%;
  transform: translateX(-50%);
}
.Toastify__toast-container--bottom-right {
  bottom: var(--toastify-toast-bottom);
  right: var(--toastify-toast-right);
}

@media only screen and (max-width : 480px) {
  .Toastify__toast-container {
    width: 100vw;
    padding: 0;
    left: env(safe-area-inset-left);
    margin: 0;
  }
  .Toastify__toast-container--top-left, .Toastify__toast-container--top-center, .Toastify__toast-container--top-right {
    top: env(safe-area-inset-top);
    transform: translateX(0);
  }
  .Toastify__toast-container--bottom-left, .Toastify__toast-container--bottom-center, .Toastify__toast-container--bottom-right {
    bottom: env(safe-area-inset-bottom);
    transform: translateX(0);
  }
  .Toastify__toast-container--rtl {
    right: env(safe-area-inset-right);
    left: initial;
  }
}
.Toastify__toast {
  --y: 0;
  position: relative;
  -ms-touch-action: none;
      touch-action: none;
  min-height: var(--toastify-toast-min-height);
  box-sizing: border-box;
  margin-bottom: 1rem;
  padding: 8px;
  border-radius: var(--toastify-toast-bd-radius);
  box-shadow: 0px 4px 12px rgba(0, 0, 0, 0.1);
  display: -ms-flexbox;
  display: flex;
  -ms-flex-pack: justify;
      justify-content: space-between;
  max-height: var(--toastify-toast-max-height);
  font-family: var(--toastify-font-family);
  cursor: default;
  direction: ltr;
  /* webkit only issue #791 */
  z-index: 0;
  overflow: hidden;
}
.Toastify__toast--stacked {
  position: absolute;
  width: 100%;
  transform: translate3d(0, var(--y), 0) scale(var(--s));
  transition: transform 0.3s;
}
.Toastify__toast--stacked[data-collapsed] .Toastify__toast-body, .Toastify__toast--stacked[data-collapsed] .Toastify__close-button {
  transition: opacity 0.1s;
}
.Toastify__toast--stacked[data-collapsed=false] {
  overflow: visible;
}
.Toastify__toast--stacked[data-collapsed=true]:not(:last-child) > * {
  opacity: 0;
}
.Toastify__toast--stacked:after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  height: calc(var(--g) * 1px);
  bottom: 100%;
}
.Toastify__toast--stacked[data-pos=top] {
  top: 0;
}
.Toastify__toast--stacked[data-pos=bot] {
  bottom: 0;
}
.Toastify__toast--stacked[data-pos=bot].Toastify__toast--stacked:before {
  transform-origin: top;
}
.Toastify__toast--stacked[data-pos=top].Toastify__toast--stacked:before {
  transform-origin: bottom;
}
.Toastify__toast--stacked:before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 100%;
  transform: scaleY(3);
  z-index: -1;
}
.Toastify__toast--rtl {
  direction: rtl;
}
.Toastify__toast--close-on-click {
  cursor: pointer;
}
.Toastify__toast-body {
  margin: auto 0;
  -ms-flex: 1 1 auto;
      flex: 1 1 auto;
  padding: 6px;
  display: -ms-flexbox;
  display: flex;
  -ms-flex-align: center;
      align-items: center;
}
.Toastify__toast-body > div:last-child {
  word-break: break-word;
  -ms-flex: 1;
      flex: 1;
}
.Toastify__toast-icon {
  -webkit-margin-end: 10px;
          margin-inline-end: 10px;
  width: 20px;
  -ms-flex-negative: 0;
      flex-shrink: 0;
  display: -ms-flexbox;
  display: flex;
}

.Toastify--animate {
  animation-fill-mode: both;
  animation-duration: 0.5s;
}

.Toastify--animate-icon {
  animation-fill-mode: both;
  animation-duration: 0.3s;
}

@media only screen and (max-width : 480px) {
  .Toastify__toast {
    margin-bottom: 0;
    border-radius: 0;
  }
}
.Toastify__toast-theme--dark {
  background: var(--toastify-color-dark);
  color: var(--toastify-text-color-dark);
}
.Toastify__toast-theme--light {
  background: var(--toastify-color-light);
  color: var(--toastify-text-color-light);
}
.Toastify__toast-theme--colored.Toastify__toast--default {
  background: var(--toastify-color-light);
  color: var(--toastify-text-color-light);
}
.Toastify__toast-theme--colored.Toastify__toast--info {
  color: var(--toastify-text-color-info);
  background: var(--toastify-color-info);
}
.Toastify__toast-theme--colored.Toastify__toast--success {
  color: var(--toastify-text-color-success);
  background: var(--toastify-color-success);
}
.Toastify__toast-theme--colored.Toastify__toast--warning {
  color: var(--toastify-text-color-warning);
  background: var(--toastify-color-warning);
}
.Toastify__toast-theme--colored.Toastify__toast--error {
  color: var(--toastify-text-color-error);
  background: var(--toastify-color-error);
}

.Toastify__progress-bar-theme--light {
  background: var(--toastify-color-progress-light);
}
.Toastify__progress-bar-theme--dark {
  background: var(--toastify-color-progress-dark);
}
.Toastify__progress-bar--info {
  background: var(--toastify-color-progress-info);
}
.Toastify__progress-bar--success {
  background: var(--toastify-color-progress-success);
}
.Toastify__progress-bar--warning {
  background: var(--toastify-color-progress-warning);
}
.Toastify__progress-bar--error {
  background: var(--toastify-color-progress-error);
}
.Toastify__progress-bar-theme--colored.Toastify__progress-bar--info, .Toastify__progress-bar-theme--colored.Toastify__progress-bar--success, .Toastify__progress-bar-theme--colored.Toastify__progress-bar--warning, .Toastify__progress-bar-theme--colored.Toastify__progress-bar--error {
  background: var(--toastify-color-transparent);
}

.Toastify__close-button {
  color: #fff;
  background: transparent;
  outline: none;
  border: none;
  padding: 0;
  cursor: pointer;
  opacity: 0.7;
  transition: 0.3s ease;
  -ms-flex-item-align: start;
      align-self: flex-start;
  z-index: 1;
}
.Toastify__close-button--light {
  color: #000;
  opacity: 0.3;
}
.Toastify__close-button > svg {
  fill: currentColor;
  height: 16px;
  width: 14px;
}
.Toastify__close-button:hover, .Toastify__close-button:focus {
  opacity: 1;
}

@keyframes Toastify__trackProgress {
  0% {
    transform: scaleX(1);
  }
  100% {
    transform: scaleX(0);
  }
}
.Toastify__progress-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: var(--toastify-z-index);
  opacity: 0.7;
  transform-origin: left;
  border-bottom-left-radius: var(--toastify-toast-bd-radius);
}
.Toastify__progress-bar--animated {
  animation: Toastify__trackProgress linear 1 forwards;
}
.Toastify__progress-bar--controlled {
  transition: transform 0.2s;
}
.Toastify__progress-bar--rtl {
  right: 0;
  left: initial;
  transform-origin: right;
  border-bottom-left-radius: initial;
  border-bottom-right-radius: var(--toastify-toast-bd-radius);
}
.Toastify__progress-bar--wrp {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 5px;
  border-bottom-left-radius: var(--toastify-toast-bd-radius);
}
.Toastify__progress-bar--wrp[data-hidden=true] {
  opacity: 0;
}
.Toastify__progress-bar--bg {
  opacity: var(--toastify-color-progress-bgo);
  width: 100%;
  height: 100%;
}

.Toastify__spinner {
  width: 20px;
  height: 20px;
  box-sizing: border-box;
  border: 2px solid;
  border-radius: 100%;
  border-color: var(--toastify-spinner-color-empty-area);
  border-right-color: var(--toastify-spinner-color);
  animation: Toastify__spin 0.65s linear infinite;
}

@keyframes Toastify__bounceInRight {
  from, 60%, 75%, 90%, to {
    animation-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
  }
  from {
    opacity: 0;
    transform: translate3d(3000px, 0, 0);
  }
  60% {
    opacity: 1;
    transform: translate3d(-25px, 0, 0);
  }
  75% {
    transform: translate3d(10px, 0, 0);
  }
  90% {
    transform: translate3d(-5px, 0, 0);
  }
  to {
    transform: none;
  }
}
@keyframes Toastify__bounceOutRight {
  20% {
    opacity: 1;
    transform: translate3d(-20px, var(--y), 0);
  }
  to {
    opacity: 0;
    transform: translate3d(2000px, var(--y), 0);
  }
}
@keyframes Toastify__bounceInLeft {
  from, 60%, 75%, 90%, to {
    animation-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
  }
  0% {
    opacity: 0;
    transform: translate3d(-3000px, 0, 0);
  }
  60% {
    opacity: 1;
    transform: translate3d(25px, 0, 0);
  }
  75% {
    transform: translate3d(-10px, 0, 0);
  }
  90% {
    transform: translate3d(5px, 0, 0);
  }
  to {
    transform: none;
  }
}
@keyframes Toastify__bounceOutLeft {
  20% {
    opacity: 1;
    transform: translate3d(20px, var(--y), 0);
  }
  to {
    opacity: 0;
    transform: translate3d(-2000px, var(--y), 0);
  }
}
@keyframes Toastify__bounceInUp {
  from, 60%, 75%, 90%, to {
    animation-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
  }
  from {
    opacity: 0;
    transform: translate3d(0, 3000px, 0);
  }
  60% {
    opacity: 1;
    transform: translate3d(0, -20px, 0);
  }
  75% {
    transform: translate3d(0, 10px, 0);
  }
  90% {
    transform: translate3d(0, -5px, 0);
  }
  to {
    transform: translate3d(0, 0, 0);
  }
}
@keyframes Toastify__bounceOutUp {
  20% {
    transform: translate3d(0, calc(var(--y) - 10px), 0);
  }
  40%, 45% {
    opacity: 1;
    transform: translate3d(0, calc(var(--y) + 20px), 0);
  }
  to {
    opacity: 0;
    transform: translate3d(0, -2000px, 0);
  }
}
@keyframes Toastify__bounceInDown {
  from, 60%, 75%, 90%, to {
    animation-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
  }
  0% {
    opacity: 0;
    transform: translate3d(0, -3000px, 0);
  }
  60% {
    opacity: 1;
    transform: translate3d(0, 25px, 0);
  }
  75% {
    transform: translate3d(0, -10px, 0);
  }
  90% {
    transform: translate3d(0, 5px, 0);
  }
  to {
    transform: none;
  }
}
@keyframes Toastify__bounceOutDown {
  20% {
    transform: translate3d(0, calc(var(--y) - 10px), 0);
  }
  40%, 45% {
    opacity: 1;
    transform: translate3d(0, calc(var(--y) + 20px), 0);
  }
  to {
    opacity: 0;
    transform: translate3d(0, 2000px, 0);
  }
}
.Toastify__bounce-enter--top-left, .Toastify__bounce-enter--bottom-left {
  animation-name: Toastify__bounceInLeft;
}
.Toastify__bounce-enter--top-right, .Toastify__bounce-enter--bottom-right {
  animation-name: Toastify__bounceInRight;
}
.Toastify__bounce-enter--top-center {
  animation-name: Toastify__bounceInDown;
}
.Toastify__bounce-enter--bottom-center {
  animation-name: Toastify__bounceInUp;
}

.Toastify__bounce-exit--top-left, .Toastify__bounce-exit--bottom-left {
  animation-name: Toastify__bounceOutLeft;
}
.Toastify__bounce-exit--top-right, .Toastify__bounce-exit--bottom-right {
  animation-name: Toastify__bounceOutRight;
}
.Toastify__bounce-exit--top-center {
  animation-name: Toastify__bounceOutUp;
}
.Toastify__bounce-exit--bottom-center {
  animation-name: Toastify__bounceOutDown;
}

@keyframes Toastify__zoomIn {
  from {
    opacity: 0;
    transform: scale3d(0.3, 0.3, 0.3);
  }
  50% {
    opacity: 1;
  }
}
@keyframes Toastify__zoomOut {
  from {
    opacity: 1;
  }
  50% {
    opacity: 0;
    transform: translate3d(0, var(--y), 0) scale3d(0.3, 0.3, 0.3);
  }
  to {
    opacity: 0;
  }
}
.Toastify__zoom-enter {
  animation-name: Toastify__zoomIn;
}

.Toastify__zoom-exit {
  animation-name: Toastify__zoomOut;
}

@keyframes Toastify__flipIn {
  from {
    transform: perspective(400px) rotate3d(1, 0, 0, 90deg);
    animation-timing-function: ease-in;
    opacity: 0;
  }
  40% {
    transform: perspective(400px) rotate3d(1, 0, 0, -20deg);
    animation-timing-function: ease-in;
  }
  60% {
    transform: perspective(400px) rotate3d(1, 0, 0, 10deg);
    opacity: 1;
  }
  80% {
    transform: perspective(400px) rotate3d(1, 0, 0, -5deg);
  }
  to {
    transform: perspective(400px);
  }
}
@keyframes Toastify__flipOut {
  from {
    transform: translate3d(0, var(--y), 0) perspective(400px);
  }
  30% {
    transform: translate3d(0, var(--y), 0) perspective(400px) rotate3d(1, 0, 0, -20deg);
    opacity: 1;
  }
  to {
    transform: translate3d(0, var(--y), 0) perspective(400px) rotate3d(1, 0, 0, 90deg);
    opacity: 0;
  }
}
.Toastify__flip-enter {
  animation-name: Toastify__flipIn;
}

.Toastify__flip-exit {
  animation-name: Toastify__flipOut;
}

@keyframes Toastify__slideInRight {
  from {
    transform: translate3d(110%, 0, 0);
    visibility: visible;
  }
  to {
    transform: translate3d(0, var(--y), 0);
  }
}
@keyframes Toastify__slideInLeft {
  from {
    transform: translate3d(-110%, 0, 0);
    visibility: visible;
  }
  to {
    transform: translate3d(0, var(--y), 0);
  }
}
@keyframes Toastify__slideInUp {
  from {
    transform: translate3d(0, 110%, 0);
    visibility: visible;
  }
  to {
    transform: translate3d(0, var(--y), 0);
  }
}
@keyframes Toastify__slideInDown {
  from {
    transform: translate3d(0, -110%, 0);
    visibility: visible;
  }
  to {
    transform: translate3d(0, var(--y), 0);
  }
}
@keyframes Toastify__slideOutRight {
  from {
    transform: translate3d(0, var(--y), 0);
  }
  to {
    visibility: hidden;
    transform: translate3d(110%, var(--y), 0);
  }
}
@keyframes Toastify__slideOutLeft {
  from {
    transform: translate3d(0, var(--y), 0);
  }
  to {
    visibility: hidden;
    transform: translate3d(-110%, var(--y), 0);
  }
}
@keyframes Toastify__slideOutDown {
  from {
    transform: translate3d(0, var(--y), 0);
  }
  to {
    visibility: hidden;
    transform: translate3d(0, 500px, 0);
  }
}
@keyframes Toastify__slideOutUp {
  from {
    transform: translate3d(0, var(--y), 0);
  }
  to {
    visibility: hidden;
    transform: translate3d(0, -500px, 0);
  }
}
.Toastify__slide-enter--top-left, .Toastify__slide-enter--bottom-left {
  animation-name: Toastify__slideInLeft;
}
.Toastify__slide-enter--top-right, .Toastify__slide-enter--bottom-right {
  animation-name: Toastify__slideInRight;
}
.Toastify__slide-enter--top-center {
  animation-name: Toastify__slideInDown;
}
.Toastify__slide-enter--bottom-center {
  animation-name: Toastify__slideInUp;
}

.Toastify__slide-exit--top-left, .Toastify__slide-exit--bottom-left {
  animation-name: Toastify__slideOutLeft;
  animation-timing-function: ease-in;
  animation-duration: 0.3s;
}
.Toastify__slide-exit--top-right, .Toastify__slide-exit--bottom-right {
  animation-name: Toastify__slideOutRight;
  animation-timing-function: ease-in;
  animation-duration: 0.3s;
}
.Toastify__slide-exit--top-center {
  animation-name: Toastify__slideOutUp;
  animation-timing-function: ease-in;
  animation-duration: 0.3s;
}
.Toastify__slide-exit--bottom-center {
  animation-name: Toastify__slideOutDown;
  animation-timing-function: ease-in;
  animation-duration: 0.3s;
}

@keyframes Toastify__spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/*# sourceMappingURL=ReactToastify.css.map */`;var xt=document.createElement("style");xt.textContent=ht;document.head.append(xt);export{Rt as Bounce,Ut as Flip,it as Icons,Ht as Slide,Yt as ToastContainer,Ft as Zoom,wt as collapseToast,rt as cssTransition,b as toast,Ot as useToast,Lt as useToastContainer};
