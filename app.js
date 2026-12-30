const fileInput=document.getElementById('videoFile');
const preview=document.getElementById('preview');
const makeBtn=document.getElementById('makeBtn');
const statusEl=document.getElementById('status');
const download=document.getElementById('download');
let selectedFile=null;
fileInput.addEventListener('change',()=>{
  selectedFile=fileInput.files[0]||null;
  download.hidden=true;
  if(!selectedFile)return;
  preview.src=URL.createObjectURL(selectedFile);
  preview.hidden=false;
  document.getElementById('fileName').textContent=selectedFile.name;
  document.getElementById('end').value=Math.min(30,Math.floor( selectedFile.size ? 30 : 30));
  makeBtn.disabled=false;
  statusEl.textContent='वीडियो चुना गया। अब क्लिप बनाएं।';
});
makeBtn.addEventListener('click',async()=>{
  if(!selectedFile)return;
  const start=Number(document.getElementById('start').value);
  const end=Number(document.getElementById('end').value);
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start){statusEl.textContent='सही start और end समय डालें।';return;}
  if(!window.FFmpegWASM||!window.FFmpegUtil){statusEl.textContent='वीडियो इंजन लोड नहीं हुआ। इंटरनेट कनेक्शन जाँचें और पेज reload करें।';return;}
  makeBtn.disabled=true;download.hidden=true;statusEl.textContent='वीडियो इंजन लोड हो रहा है… पहली बार थोड़ा समय लग सकता है।';
  try{
    const {FFmpeg}=FFmpegWASM;
    const {fetchFile,toBlobURL}=FFmpegUtil;
    const ffmpeg=new FFmpeg();
    ffmpeg.on('log',({message})=>{if(message)statusEl.textContent=message.slice(-150);});
    const base='https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    await ffmpeg.load({coreURL:await toBlobURL(base+'/ffmpeg-core.js','text/javascript'),wasmURL:await toBlobURL(base+'/ffmpeg-core.wasm','application/wasm')});
    const ext=(selectedFile.name.split('.').pop()||'mp4').replace(/[^a-z0-9]/gi,'');
    await ffmpeg.writeFile('input.'+ext,await fetchFile(selectedFile));
    const args=['-ss',String(start),'-i','input.'+ext,'-t',String(end-start),'-c:v','libx264','-preset','ultrafast','-c:a','aac','-movflags','+faststart'];
    if(document.getElementById('vertical').checked)args.push('-vf',"scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280");
    args.push('output.mp4');
    statusEl.textContent='क्लिप तैयार हो रही है…';
    await ffmpeg.exec(args);
    const data=await ffmpeg.readFile('output.mp4');
    const blob=new Blob([data.buffer],{type:'video/mp4'});
    if(download.dataset.url)URL.revokeObjectURL(download.dataset.url);
    const url=URL.createObjectURL(blob);download.href=url;download.dataset.url=url;download.hidden=false;
    statusEl.textContent='क्लिप तैयार है। डाउनलोड करके चेक करें।';
    await ffmpeg.terminate();
  }catch(err){statusEl.textContent='क्लिप नहीं बन पाई: '+(err?.message||'कृपया छोटी वीडियो से फिर कोशिश करें।');}
  finally{makeBtn.disabled=false;}
});