"use strict";
const policy=document.createElement("meta");
policy.httpEquiv="Content-Security-Policy";
policy.content="connect-src blob: data: "+new URL("play/",location.href).href+"; object-src 'none'; base-uri 'none'; form-action 'none'";
document.head.appendChild(policy);
window.mortalProfileScope="local";
const game={"version":"6-pages","framework":"play/23f7af91c1460d3f7ccc.framework.js","loader":"play/f57fe6e584e372ea6bba.loader.js","data":[{"url":"data-8eb75b755e62698221b2.bin","bytes":8404992},{"url":"data-c08b884cd533c4687cd5.bin","bytes":8404409},{"url":"data-98efb847fb0532171f0d.bin","bytes":8389191},{"url":"data-abc0ef4c3647d8f3e851.bin","bytes":8392917},{"url":"data-0634491f473c3027efbc.bin","bytes":8400683},{"url":"data-29789cd62a71cf9b3e65.bin","bytes":8391606},{"url":"data-7ee645c0a25ffdfd25d7.bin","bytes":8401994},{"url":"data-69bafea19650a0f549a4.bin","bytes":8404992},{"url":"data-43705b017348d76fd45f.bin","bytes":8404992},{"url":"data-a04e2d3ff554cf52ef4d.bin","bytes":8404992},{"url":"data-6dab54053307a691eaa1.bin","bytes":8404992},{"url":"data-cca93417e9519a5743a6.bin","bytes":8404992},{"url":"data-e6d5ae3f8fc64118ae7e.bin","bytes":8404992},{"url":"data-98d40b62f584ef8fddb6.bin","bytes":8404992},{"url":"data-dfa583bd2f13a0fd12dd.bin","bytes":8404992},{"url":"data-f8104806ace062b92608.bin","bytes":8389971},{"url":"data-8194139a258672652450.bin","bytes":8403629},{"url":"data-7a58848e7d3a69317664.bin","bytes":8404992},{"url":"data-9b1a9538ff8e5bb685e4.bin","bytes":8404992},{"url":"data-e5b6a8e00d3c16c1beeb.bin","bytes":8404992},{"url":"data-29c6a8a54b72d5d3d0cf.bin","bytes":8393157},{"url":"data-71cec8e1206d168fba48.bin","bytes":8395741},{"url":"data-00dcc4e33d167dfb7aec.bin","bytes":8392662},{"url":"data-1943cc0c77ef66682217.bin","bytes":8389256},{"url":"data-baa1443076743ead7d09.bin","bytes":2109327}],"wasm":[{"url":"wasm-bd584f9a36fd63c12d16.bin","bytes":8404992},{"url":"wasm-a3f3646715fc0aab4890.bin","bytes":6648456}]};
const get=id=>document.getElementById(id);
const statusLine=get("status"),enter=get("enter"),bar=get("bar"),canvas=get("duel"),cover=get("cover");
const size=(n)=>(n/1048576).toFixed(1)+" MB";
const all=[...game.data,...game.wasm], total=all.reduce((a,x)=>a+x.bytes,0);
get("note").textContent="首次下载约 "+size(total)+"　·　电脑浏览器　·　WebGPU";
const invite=get("contribution");
get("support").onclick=()=>invite.showModal();
get("stay").onclick=()=>invite.close();
invite.addEventListener("close",()=>{if(cover.hidden)canvas.focus()});
invite.addEventListener("keydown",ev=>ev.stopPropagation());
async function download(part) {
  for(let i=0;i<3;i++){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),90000);
    try {
      const res=await fetch("play/"+part.url,{credentials:"omit",redirect:"error",cache:i?"reload":"default",signal:controller.signal});
      if(!res.ok)throw Error("下载失败 "+res.status);
      const data=await res.arrayBuffer();
      if(data.byteLength!==part.bytes)throw Error("下载不完整");
      const hash=await crypto.subtle.digest("SHA-256",data);
      const tag=Array.from(new Uint8Array(hash,0,10),b=>b.toString(16).padStart(2,"0")).join("");
      if(!part.url.endsWith("-"+tag+".bin"))throw Error("资源校验失败");
      return data;
    } catch(e) {
      if(i===2)throw e;
      statusLine.textContent="网络波动，正在重试当前资源…";
      await new Promise(resolve=>setTimeout(resolve,750*(i+1)));
    } finally {clearTimeout(timeout)}
  }
}

let loaded=0;
function error(message) {
  cover.hidden=false;bar.hidden=true;enter.hidden=false;get("support").hidden=false;
  enter.innerText="重新载入";enter.onclick=()=>location.reload();
  statusLine.textContent=message;
}
async function load(file,type) {
  const buffers=[];
  for(const part of file){
    const buffer=await download(part);
    buffers.push(buffer);loaded+=part.bytes;
    statusLine.textContent="载入试剑台　"+size(loaded)+" / "+size(total);
    bar.value=loaded/total*.78;
  }
  const stream=new Blob(buffers).stream().pipeThrough(new DecompressionStream("gzip"));
  return URL.createObjectURL(await new Response(stream,{headers:{"Content-Type":type}}).blob());
}
enter.onclick=async()=>{
  enter.hidden=true;get("support").hidden=true;bar.hidden=false;
  if(!window.isSecureContext)return error("请通过 HTTPS 试玩链接打开，浏览器才能请求摄像头。");
  if(!navigator.gpu || !window.DecompressionStream)return error("当前浏览器无法运行手势识别，请在电脑上启用硬件加速，用新版 Chrome 或 Edge 打开。");
  try{
    if(!await navigator.gpu.requestAdapter())return error("未检测到可用的 WebGPU 显卡，请开启浏览器硬件加速后重试。");
    statusLine.textContent="正在载入五行斗法…";
    const loader=document.createElement("script");loader.src=game.loader;
    const ready=new Promise((resolve,reject)=>{loader.onload=resolve;loader.onerror=reject;});
    document.head.appendChild(loader);
    const [dataUrl,codeUrl]=await Promise.all([load(game.data,"application/octet-stream"),load(game.wasm,"application/wasm"),ready]);
    statusLine.textContent="正在装配试剑台…";
    let failed=false;
    try{
      await createUnityInstance(canvas,{dataUrl,codeUrl,frameworkUrl:game.framework,
        companyName:"JadePass",productName:"试剑台",productVersion:game.version,
        devicePixelRatio:Math.min(devicePixelRatio,1.35),
        showBanner:(message,type)=>{if(type==="error"){failed=true;error("载入失败。请在支持 WebGPU 的电脑上重试。");}console.warn(message);}
      },v=>{bar.value=.78+.22*v;});
      if(!failed){cover.hidden=true;canvas.focus();}
    }finally{URL.revokeObjectURL(dataUrl);URL.revokeObjectURL(codeUrl);}
  }catch(e){console.error(e);error("未能载入试剑台。请检查网络和浏览器硬件加速，关闭占用显存的其他页面后重试。");}
};
