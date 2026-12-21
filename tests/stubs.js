const _ls={}; const localStorage={getItem:k=>k in _ls?_ls[k]:null,setItem:(k,v)=>{_ls[k]=String(v)}};
const listeners={}; const appEl={innerHTML:'',addEventListener:(t,f)=>{listeners[t]=f},contains:()=>false,querySelectorAll:()=>[]};
const document={getElementById:()=>appEl,activeElement:null,addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,body:{appendChild(){}},hidden:false,createElement:()=>({})};
const window={addEventListener(){},scrollTo(){},scrollY:0,scrollBy(){}};
const location={search:'',reload(){}}; const URLSearchParams=function(){return{get:()=>null}};
const queueMicrotask=f=>{pendingMT.push(f)}; const pendingMT=[]; const errs=[];
const setTimeout=(f)=>0, clearTimeout=()=>{};
