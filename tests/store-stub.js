const firebaseConfig=null; const shared=false;
const watchSignIn=()=>{}, signIn=()=>{}, signOutShared=()=>{};
const _local={people:[],houses:[],plans:[],settings:null}; const puts=[];
async function openStore({onChange}){ queueMicrotask(()=>onChange(_local,{fromServer:true})); return {mode:'local',put:(c,o)=>puts.push(c+':'+o.id),remove:(c,id)=>puts.push('rm '+c+':'+id)}; }
