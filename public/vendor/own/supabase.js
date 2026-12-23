/** Written by scripts/vendor-bundles.js: NexoraPlay's own stand-in for Supabase, see portal/creator/buildShims.js. */
globalThis.supabase = (function () { var exports = {};
const answer={data:null,count:null,error:{message:"This game has no database here"}};
const ask=()=>new Proxy(function(){},{get:(t,k)=>k==="then"?(ok)=>Promise.resolve(answer).then(ok):k==="catch"||k==="finally"?()=>ask():ask(),apply:()=>ask()});
const nobody={data:{session:null,user:null,subscription:{unsubscribe(){}}},error:null};
const auth=new Proxy({onAuthStateChange:()=>nobody},{get:(t,k)=>t[k]||(async()=>nobody)});
const channel={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>"ok",send:async()=>"ok",track:async()=>"ok",presenceState:()=>({})};
exports.createClient=()=>({auth,from:ask,rpc:ask,functions:{invoke:async()=>answer},storage:{from:()=>new Proxy({getPublicUrl:()=>({data:{publicUrl:""}})},{get:(t,k)=>t[k]||(async()=>answer)})},channel:()=>channel,removeChannel:async()=>"ok",removeAllChannels:async()=>[]});
return exports; })();
