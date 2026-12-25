(()=>{
'use strict';
const $=id=>document.getElementById(id),historyKey='fashmaker-remix-history';
const exampleImage='https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=650&q=85';
let state=fresh(),busy=false,parseVersion=0,recognizing=false;
function fresh(){return {mode:'structure',swaps:{},pixels:'480p',tier:'均衡',request:'',taskId:crypto.randomUUID(),productId:null,images:[],source:null,productName:'',productDesc:'',points:[],language:'简体中文',market:'中国大陆',model:'Seedance 2',resolution:'720P',ratio:'9:16',shots:[],adjustments:[],adjustRequest:'',stage:'form',result:null,link:''}}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el}
function capture(){state.modelConfig=window.FashCustomModels?.snapshot()||[];
if(full()){
  state.model=$('model').value
  state.link=$('videoLink').value
  return
}
for(const key of ['productName','productDesc','language','market','model','resolution','ratio','adjustRequest'])state[key]=$(key).value;state.link=$('videoLink').value;state.points=[...document.querySelectorAll('#sellingPoints input')].map(x=>x.value.trim()).filter(Boolean)}
const roles=['商品','人物','场景']
const full=()=>state.mode==='full'
const selected=(task)=>roles.filter(role=>task.swaps?.[role])
const title=task=>task.mode==='full'?(task.productName||selected(task).join('、'))+' · 完全复刻':task.productName+' · 结构复刻'
const params=t=>[t.source.platform,t.source.duration+' 秒',t.ratio,t.pixels,t.tier,t.model].join(' · ')
const steps=document.querySelector('.steps'),intro=document.querySelector('.config-scroll .muted')
const originalSteps=steps.textContent,originalIntro=intro.textContent
function syncMode(){
  const active=full()
  $('full').setAttribute('aria-pressed',active)
  $('structure').setAttribute('aria-pressed',!active)
  $('structureFields').hidden=active
  $('fullFields').hidden=!active
  $('compare').hidden=!active||state.stage!=='form'
  $('emptyStage').hidden=active||state.stage!=='form'
  intro.textContent=active?'只替换指定元素，保留原视频的动作、运镜与节奏。':originalIntro
  steps.textContent=active?'01 导入原视频　 →　 02 替换素材　 →　 03 视频结果':originalSteps
  document.querySelector('[for=videoLink]').firstChild.textContent=active?'原视频 ':'目标视频 '
  $('analyzeBtn').textContent=active?'✦ 生成视频':'✦ 生成复刻方案'
  if(active){
    $('request').value=state.request
    $('requirements').open=!!state.request
    $('count').textContent=state.request.length+'/200'
    renderSlots()
    settings()
  }
}
$('request').oninput=e=>{
  state.request=e.target.value
  $('count').textContent=state.request.length+'/200'
}
function settings(){
  for(const key of ['pixels','tier'])for(const btn of $(key).children){
    btn.setAttribute('aria-pressed',state[key]===btn.textContent)
    btn.onclick=()=>{state[key]=btn.textContent;settings()}
  }
  $('tierTip').textContent=state.tier==='均衡'?'适合单人、单场景和简单动作。':'适合复杂运镜、多主体互动和商品细节展示。'
}
function swap(role,src,product){
  state.swaps[role]=src
  if(role==='商品'){
    state.productId=src&&product?.id||null
    state.productName=src&&product?.name||''
  }
  renderSlots()
  validate()
}
function renderSlots(){
  $('slots').replaceChildren()
  for(const role of roles){
    const src=state.swaps[role],card=node('details'),row=node('div',undefined,'swap-row')
    card.open=!!src
    card.append(node('summary',role+'　'+(src?(role==='商品'&&state.productName||'已添加'):'添加参考图')),row)
    const file=node('input'),add=node('button',src?'更换':'本地上传','mini')
    file.type='file';file.hidden=true;file.accept='image/jpeg,image/png,image/webp'
    add.onclick=()=>file.click()
    file.onchange=async()=>{
      if(!file.files.length)return
      try{
        const data=await imageData(file.files[0])
        if(file.isConnected&&full()&&!busy&&state.stage==='form')swap(role,data)
      }catch(e){toast(e.message)}
      file.value=''
    }
    if(src){const img=node('img');img.src=src;img.alt=role;row.append(img)}
    row.append(file,add)
    if(role==='商品'){
      const pick=node('button','从商品库选择','mini')
      pick.onclick=()=>$('pickProduct').click()
      row.append(pick)
    }
    if(src){const remove=node('button','移除','mini');remove.onclick=()=>swap(role,null);row.append(remove)}
    $('slots').append(card)
  }
}
$('clearSwap').onclick=()=>{state.swaps={};swap('商品',null)}
$('structure').onclick=()=>switchMode(false)
$('full').onclick=()=>switchMode(true)
let otherDraft
function switchMode(active){
  if(active===full())return
  capture()
  const previous=state
  const next=otherDraft||fresh()
  if(!otherDraft&&active&&state.images.length){
    next.swaps.商品=state.images[0];next.productId=state.productId;next.productName=state.productName
  }
  Object.assign(next,{mode:active?'full':'structure',source:state.source,link:state.link,model:state.model,modelConfig:state.modelConfig})
  otherDraft=previous
  restore(next)
}
const samples=[['耳机','1505740420928-5e560c06d30e','1606220945770-b5b6c2c55bf1'],['香水','1608248543803-ba4f8c70ae0b','1594035910387-fea47794261f'],['背包','1576566588028-4147f3842f27','1553062407-98eeb64c6a62']]
function choose(i){
  const photo=id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=560&q=85'
  $('before').src=photo(samples[i][1]);$('after').src=photo(samples[i][2])
  Array.from($('samples').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  $('demoFull').onclick=()=>{
    reset()
    selectVideo({platform:'示例',title:samples[i][0]+'展示',duration:15,ratio:'9:16',demo:true,preview:$('before').src})
    swap('商品',$('after').src,{name:samples[i][0]})
    toast('示例已填入，可直接生成视频')
  }
}
samples.forEach(([label],i)=>{const b=node('button',label);b.onclick=()=>choose(i);$('samples').append(b)})
choose(0)

function validate(){
  if(full()){
    const hint=!state.source?'请先导入原视频':!selected(state).length?'请至少添加一类替换素材':'将替换'+selected(state).join('、')+'，直接生成演示结果'
    $('validationHint').textContent=hint
    $('analyzeBtn').disabled=busy||state.stage==='result'||!state.source||!selected(state).length
    return
  }
$('recognizeProductBox').hidden=!!state.productId;$('recognizeProduct').disabled=state.stage==='result'||!state.images.length||recognizing;$('recognizeProduct').textContent=recognizing?'正在识别…':'✦ AI 识别商品信息';const valid=!!state.source&&!!$('productName').value.trim()&&state.images.length>0;$('analyzeBtn').disabled=state.stage==='result'||!valid||busy;$('validationHint').textContent=!state.source?'请先导入目标视频':!$('productName').value.trim()||!state.images.length?'请添加商品名称和至少一张商品图':'已准备好，生成可编辑的结构复刻方案'}
function stage(value){state.stage=value;syncMode();document.querySelectorAll('.config input,.config textarea,.config select,.config button').forEach(control=>control.disabled=value==='result');if(value!=='result')validate();['emptyStage','planStage','resultStage'].forEach((id,i)=>$(id).hidden=(i===0&&full())||value!==['form','plan','result'][i]);document.querySelector('.layout').classList.toggle('plan-mode',value==='plan');document.querySelector('.layout').classList.toggle('result-mode',value==='result');$('stageLabel').textContent={form:'准备素材',plan:'结构复刻方案',result:'视频结果'}[value];document.querySelector('.workspace').scrollTop=0}
function point(value=''){const row=node('div',undefined,'point-row'),input=node('input'),remove=node('button','×');input.value=value;input.maxLength=200;input.placeholder='输入核心卖点';input.setAttribute('aria-label','核心卖点');remove.setAttribute('aria-label','删除卖点');remove.onclick=()=>row.remove();row.append(input,remove);$('sellingPoints').append(row)}
function renderImages(){$('imageList').replaceChildren();state.images.forEach((src,i)=>{const tile=node('div',undefined,'image-tile'),image=node('img'),remove=node('button','×');image.src=src;image.alt='商品图 '+(i+1);remove.setAttribute('aria-label','移除商品图 '+(i+1));remove.onclick=()=>{state.images.splice(i,1);renderImages();validate()};tile.append(image,remove);$('imageList').append(tile)});$('productOrigin').textContent=state.productId?'已关联商品库商品 · 修改名称不会影响关联':'手动上传 · 结果仅保存至 AI 生成';validate()}
function playableVideo(source,className){const video=node('video');video.src=source.videoData;video.controls=true;video.preload='metadata';video.className=className||'';return video}
function renderSource(){const box=$('sourceCard');box.hidden=!state.source;box.replaceChildren();$('sourcePreview').replaceChildren();if(!state.source)return;const source=state.source;box.append(node('strong',source.platform+' · '+source.title),node('small',source.videoData?`${Number(source.duration).toFixed(1)} 秒 · ${source.ratio} · 可播放原视频`:'15 秒 · 9:16 · 示例视频信息'));if(source.videoData){box.append(playableVideo(source));$('sourcePreview').append(playableVideo(source));$('sourceCaption').textContent='原视频可播放；下方策划仍为 15 秒示例结构'}else{$('sourcePreview').append(node('b','▷'),node('p',source.platform+' · 原视频预览'),node('small','演示预览，尚无真实视频文件'));$('sourceCaption').textContent='演示参考结构 · 15 秒'}const remove=node('button','移除视频','mini');remove.onclick=()=>{parseVersion++;state.source=null;$('videoFile').value='';renderSource();validate()};box.append(remove)}

function restore(data){parseVersion++;document.querySelector('.config-scroll').scrollTop=0;window.FashCustomModels?.restore(data.modelConfig);state=structuredClone(data);for(const key of ['productName','productDesc','language','market','model','resolution','ratio','adjustRequest'])$(key).value=state[key]||'';$('videoLink').value=state.link||'';$('sellingPoints').replaceChildren();state.points.forEach(point);renderSource();renderImages();if(state.shots.length)renderPlan();if(state.result)renderResult();stage(state.stage)}
function reset(){parseVersion++;$('recognitionHint').textContent='上传商品图后，可自动填写标题、卖点和描述，填写后可编辑。';otherDraft=null;restore({...fresh(),mode:state.mode});$('linkHint').textContent='支持平台分享短链与视频详情链接';$('productFile').value='';$('videoFile').value=''}
function platformFor(text){const found=text.match(/https?:\/\/[^\s<>"，。]+/i);if(!found)return null;try{const url=new URL(found[0]),host=url.hostname.toLowerCase();const domains=[['抖音',['douyin.com','iesdouyin.com']],['小红书',['xiaohongshu.com','xhslink.com']],['快手',['kuaishou.com','gifshow.com']]];const match=domains.find(([,list])=>list.some(d=>host===d||host.endsWith('.'+d)));return match?{platform:match[0],url:url.href}:null}catch{return null}}
$('videoLink').oninput=()=>{parseVersion++;if(!state.source?.sourceType||state.source.sourceType==='link')state.source=null;renderSource();$('linkHint').textContent='链接已修改，请重新拉取';validate()};
$('parseLink').onclick=async()=>{const parsed=platformFor($('videoLink').value);if(!parsed){$('linkHint').textContent='请输入抖音、小红书或快手的有效分享链接';return}const version=++parseVersion;$('parseLink').disabled=true;$('parseLink').textContent='拉取中…';await new Promise(r=>setTimeout(r,500));$('parseLink').disabled=false;$('parseLink').textContent='拉取视频';if(version!==parseVersion)return;state.source={...parsed,sourceType:'link',title:'商品展示参考视频',duration:15,ratio:'9:16',demo:true};$('linkHint').textContent='已载入示例信息；当前未实际抓取链接视频';renderSource();validate()};
function selectVideo(source){parseVersion++;state.source=source;state.link='';$('videoLink').value='';$('linkHint').textContent='已选择'+source.platform+'视频；可替换或移除';renderSource();validate()}
$('uploadVideo').onclick=()=>$('videoFile').click();
$('videoFile').onchange=async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;if(!/\.(mp4|mov|webm)$/i.test(file.name)||!['video/mp4','video/quicktime','video/webm',''].includes(file.type))return toast('请选择 MP4、MOV 或 WEBM 视频');if(file.size>100*1024*1024)return toast('视频不能超过 100 MB');const version=++parseVersion;$('uploadVideo').disabled=true;$('uploadVideo').textContent='读取中…';try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('视频读取失败'));reader.readAsDataURL(file)});const metadata=await new Promise((resolve,reject)=>{const video=document.createElement('video');const timer=setTimeout(()=>done(Error('视频读取超时，请更换文件')),15000);function done(error){clearTimeout(timer);video.removeAttribute('src');video.load();if(error)reject(error)}video.preload='metadata';video.onloadedmetadata=()=>{if(!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth){done(Error('无法读取视频信息'));return}const result={duration:video.duration,ratio:video.videoWidth+':'+video.videoHeight};clearTimeout(timer);video.onloadedmetadata=null;video.removeAttribute('src');video.load();resolve(result)};video.onerror=()=>done(Error('浏览器无法读取此视频，请换用 H.264 MP4 或 WEBM'));video.src=data});if(version!==parseVersion)return;const source={sourceType:'upload',platform:'本地上传',title:file.name,videoData:data,mime:file.type,size:file.size,...metadata,demo:false};const saved=await window.FashReferenceVideos.add(source);if(version!==parseVersion)return;selectVideo({...source,assetId:saved.id});toast('视频已导入，并保存到本机资产库')}catch(error){toast(error.message||'本地视频保存失败，请检查存储空间')}finally{$('uploadVideo').disabled=false;$('uploadVideo').textContent='↑ 本地上传'}};
$('pickVideo').onclick=async()=>{const box=$('videoOptions');box.replaceChildren(node('p','正在读取视频素材…'));$('videoDialog').showModal();try{const uploaded=await window.FashReferenceVideos.list();const generated=(window.FashGeneratedAssets?.read()||[]).filter(x=>x.type==='video');box.replaceChildren();if(!uploaded.length&&!generated.length)box.append(node('p','资产库暂无视频，请先从本地上传。'));uploaded.forEach(item=>{const button=node('button',undefined,'option'),label=node('span',item.title);label.append(node('small',Number(item.duration).toFixed(1)+' 秒 · 上传素材'));button.append(node('span','▷','video-option-icon'),label);button.onclick=()=>{selectVideo({...item,sourceType:'asset',platform:'资产库',assetId:item.id});$('videoDialog').close()};box.append(button)});generated.forEach(item=>{const button=node('button',undefined,'option'),image=node('img'),label=node('span',item.name);image.src=item.preview;image.alt=item.name;label.append(node('small','AI 生成 · 演示封面，无可播放文件'));button.append(image,label);button.onclick=()=>{selectVideo({sourceType:'asset',assetId:item.id,platform:'资产库',title:item.name,preview:item.preview,duration:15,ratio:'9:16',demo:true});$('videoDialog').close()};box.append(button)})}catch{box.replaceChildren(node('p','无法读取本地视频资产，请检查浏览器存储设置'))}};
$('productName').oninput=validate;$('addPoint').onclick=()=>point();
function productDraft(){return JSON.stringify({taskId:state.taskId,productId:state.productId,images:state.images,name:$('productName').value,desc:$('productDesc').value,points:[...document.querySelectorAll('#sellingPoints input')].map(x=>x.value)})}
$('recognizeProduct').onclick=async()=>{if(recognizing||state.productId||!state.images.length)return;const draft=productDraft(),name=$('productName').value.trim();recognizing=true;validate();$('recognitionHint').textContent='正在根据商品图片整理标题、卖点和描述（演示）…';try{await new Promise(resolve=>setTimeout(resolve,650));if(draft!==productDraft()){ $('recognitionHint').textContent='商品图片或填写内容已变化，请重新识别。';return}const title=name||'日常实用好物（示例）';$('productName').value=title;$('productDesc').value=`${title}，以商品图为展示参考，可围绕外观细节、整体造型及日常使用场景介绍商品。请按实际商品补充材质、规格和功能信息。`;$('sellingPoints').replaceChildren();['外观细节展示','整体造型呈现','日常场景搭配'].forEach(point);capture();$('recognitionHint').textContent='已填写演示标题、卖点和描述，可继续编辑；当前未调用真实图片识别服务。';toast('商品信息已填写（演示），可继续编辑')}catch{$('recognitionHint').textContent='填写失败，请重试；原有商品信息已保留。'}finally{recognizing=false;validate()}};
$('manualProduct').onclick=()=>{if(state.productId){state.productId=null;state.images=[];$('productName').value='';$('productDesc').value='';$('sellingPoints').replaceChildren();renderImages()}$('productFile').click()};$('uploadProduct').onclick=()=>$('productFile').click();
async function imageData(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('请选择不超过 10 MB 的 JPG、PNG 或 WEBP 图片');const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return canvas.toDataURL('image/jpeg',.85)}
$('productFile').onchange=async event=>{const files=[...event.target.files];if(files.length+state.images.length>6)toast('最多保留 6 张商品图，超出部分未添加');for(const file of files.slice(0,6-state.images.length)){try{state.images.push(await imageData(file))}catch(error){toast(error.message)}}event.target.value='';renderImages()};
function fillProduct(p){state.productId=p.id||null;state.images=(p.assets?.length?p.assets:[p.img]).filter(x=>typeof x==='string').slice(0,6);$('productName').value=p.name||'';$('productDesc').value=p.desc||'';$('sellingPoints').replaceChildren();(Array.isArray(p.usp)?p.usp:String(p.usp||'').split(/[、，,]/)).filter(Boolean).forEach(point);renderImages()}
$('pickProduct').onclick=()=>{let catalog=[];try{catalog=JSON.parse(localStorage.getItem('fashmaker-prototype-products')||'[]')}catch{}$('productOptions').replaceChildren();if(!catalog.length){$('productOptions').append(node('p','商品库暂无商品，请先在资产库添加商品，或使用手动上传。'));const link=node('a','打开商品库 →');link.href='asset-library.html';$('productOptions').append(link)}else catalog.forEach(p=>{const option=node('button',undefined,'option'),img=node('img'),label=node('span',p.name);img.src=p.img||p.assets?.[0]||'';img.alt=p.name;option.append(img,label);option.onclick=()=>{if(full()){
 const src=p.img||p.assets?.[0]
 if(!src)return toast('该商品没有可用图片')
 swap('商品',src,p)
}else fillProduct(p);$('productDialog').close()};$('productOptions').append(option)});$('productDialog').showModal()};
$('tryExample').onclick=()=>{reset();$('videoLink').value='https://www.douyin.com/video/7430000000000000000';state.source={platform:'抖音',url:$('videoLink').value,title:'商品展示参考视频',duration:15,ratio:'9:16',demo:true};fillProduct({name:'轻盈无线蓝牙耳机',desc:'轻巧入耳，适合通勤与日常使用',usp:'轻盈贴合、沉浸音质、长效续航',assets:[exampleImage]});renderSource();$('linkHint').textContent='已载入演示数据，可生成复刻方案';validate();toast('示例已填入，点击生成复刻方案')};
function renderPlan(){$('referenceProduct').replaceChildren();const image=node('img');image.src=state.images[0];image.alt='商品参考图';$('referenceProduct').append(image,node('span',state.productName));$('shots').replaceChildren();state.shots.forEach((shot,i)=>{const card=node('div',undefined,'shot'),area=node('textarea');area.value=shot.text;area.setAttribute('aria-label','镜头 '+(i+1)+' 策划内容');area.oninput=()=>shot.text=area.value;card.append(node('strong','镜头 '+(i+1)),node('small',shot.time),area);$('shots').append(card)})}
$('analyzeBtn').onclick=()=>{if(full())return generate();capture();if(!state.source||!state.productName.trim()||!state.images.length)return;const name=state.productName,usp=state.points.join('、')||state.productDesc||'商品特点';state.shots=[{time:'00:00–00:04',role:'开场钩子',text:`近景展示“${name}”，以自然的使用动作吸引注意，让商品迅速进入画面中心。沿用原视频的开场节奏，以${usp}建立主题。`},{time:'00:04–00:10',role:'卖点展开',text:`从整体画面切换至“${name}”的细节特写，再回到真实使用场景。重点呈现${usp}，保持商品外观一致，通过动作和景别变化推进叙事。`},{time:'00:10–00:15',role:'记忆收尾',text:`回到“${name}”的完整展示画面，强化核心卖点，以自然定格结束。内容面向${state.market}，字幕语言为${state.language}，配合轻快背景音乐与环境声。`}];state.adjustments=[];state.adjustRequest='';$('adjustRequest').value='';renderPlan();stage('plan');toast('结构方案已生成，可逐镜头编辑')};
$('backToForm').onclick=()=>{capture();stage('form')};$('viewAnalysis').onclick=()=>$('analysisDialog').showModal();$('adjustBtn').onclick=()=>{const text=$('adjustRequest').value.trim();if(!text)return toast('请先输入调整要求');state.adjustments.push(text);state.shots.forEach(s=>s.text+='\n调整要求：'+text);renderPlan();toast('已将调整要求写入各镜头，可继续编辑')};
function renderResult(){
document.querySelector('.result-caption').textContent=full()?'完全复刻 · 素材示意':'结构复刻 · 演示封面'
$('resultTitle').textContent=title(state);$('resultParams').textContent=full()?params(state):[state.source.platform,'15 秒',state.ratio,state.resolution,state.model,state.language].join(' · ');$('resultImage').src=state.result?.preview||state.images[0];$('resultPoster').style.aspectRatio=state.ratio.replace(':',' / ')}
// Complete snapshots use IndexedDB to preserve uploaded images without localStorage's small quota.
const dbReady=new Promise(resolve=>{try{const request=indexedDB.open('fashmaker-remix',1);request.onupgradeneeded=()=>request.result.createObjectStore('tasks',{keyPath:'taskId'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null)}catch{resolve(null)}});
async function storeSnapshot(snapshot){const db=await dbReady;if(db)return new Promise((resolve,reject)=>{const tx=db.transaction('tasks','readwrite');tx.objectStore('tasks').put(snapshot);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});const list=JSON.parse(localStorage.getItem(historyKey)||'[]');localStorage.setItem(historyKey,JSON.stringify([snapshot,...list.filter(x=>x.taskId!==snapshot.taskId)]))}
async function history(){const db=await dbReady;let list;if(db)list=await new Promise((resolve,reject)=>{const request=db.transaction('tasks').objectStore('tasks').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});else list=JSON.parse(localStorage.getItem(historyKey)||'[]');return list.sort((a,b)=>b.createdAt-a.createdAt)}
$('generateBtn').onclick=generate;async function generate(){if(busy)return;if(state.shots.some(s=>!s.text.trim()))return toast('请补全所有镜头内容');capture();busy=true;parseVersion++;
if(full()){
  state.ratio=state.source.ratio||'9:16'
  state.resolution=state.pixels
  $('analyzeBtn').textContent='正在生成演示结果…'
}
document.querySelector('main').inert=true;$('generateBtn').textContent='正在生成演示结果…';try{await new Promise(r=>setTimeout(r,700));state.result={preview:full()?state.swaps[selected(state)[0]]:state.images[0],demo:true};state.createdAt=Date.now();state.stage='result';const assets=await window.FashGeneratedAssets.add([{name:title(state),type:'video',source:'爆款复刻',preview:state.result.preview,productId:state.productId,productName:state.productName,taskId:state.taskId}]);state.result.assetId=assets[0]?.id;await storeSnapshot(structuredClone(state));renderResult();stage('result');toast('演示结果已生成，历史已保存')}catch(error){renderResult();stage('result');toast('结果已生成，但本地归档失败，请检查浏览器存储空间')}finally{busy=false;document.querySelector('main').inert=false;$('generateBtn').textContent='下一步 · 生成视频 →';validate()}};
function showDetail(item){$('historyItems').hidden=true;$('historyDetail').hidden=false;const box=$('historyDetail');box.replaceChildren();const back=node('button','← 返回历史','mini');back.onclick=()=>{$('historyItems').hidden=false;box.hidden=true};box.append(back,node('h3',title(item)));const grid=node('div',undefined,'history-detail-grid');(item.mode==='full'?[
 ['原视频',item.source.title],['链接',item.link||'—'],['替换素材',selected(item).join('、')],
 ['商品关联',item.productId||'未关联'],['生成要求',item.request||'无'],['生成设置',params(item)]
]:[['视频来源',item.source.sourceType==='upload'?'本地上传':item.source.sourceType==='asset'?'资产库':'平台链接'],['视频链接',item.link||'—'],['来源视频',item.source.platform+' · '+item.source.title],['商品名称',item.productName],['商品关联',item.productId||'纯上传素材'],['商品描述',item.productDesc||'未填写'],['卖点',item.points.join('、')||'未填写'],['生成设置',[item.language,item.market,item.model,item.resolution,item.ratio,'15 秒'].join(' · ')],['调整要求',item.adjustments.join('\n')||'无']]).forEach(([key,value])=>{const cell=node('div');cell.append(node('small',key),node('span',value));grid.append(cell)});box.append(grid);if(item.source.videoData)box.append(playableVideo(item.source,'history-source-video'));const imgs=node('div',undefined,'history-detail-images');(item.mode==="full"?selected(item).map(k=>item.swaps[k]):item.images).forEach(src=>{const img=node('img');img.src=src;img.alt=item.mode==='full'?selected(item)[imgs.children.length]:'历史商品图';imgs.append(img)});box.append(imgs);item.shots.forEach(s=>box.append(node('p',s.time+' · '+s.role+'\n'+s.text,'history-detail-shots')));const poster=node('img');poster.src=item.result.preview;poster.alt='历史视频演示封面';poster.className='history-result';box.append(node('p','结果预览 · 演示封面'),poster);const reuse=node('button','以此任务再次生成','primary');reuse.onclick=()=>{const copy=structuredClone(item);copy.taskId=crypto.randomUUID();copy.stage='form';copy.result=null;delete copy.createdAt;otherDraft=null;restore(copy);$('historyDialog').close();toast('已复制历史输入，可再次生成')};box.append(node('p'),reuse)}
$('historyBtn').onclick=async()=>{try{const list=await history();$('historyItems').replaceChildren();$('historyItems').hidden=false;$('historyDetail').hidden=true;if(!list.length)$('historyItems').textContent='还没有完成的复刻任务';list.forEach(item=>{const row=node('button',undefined,'option'),img=node('img'),label=node('span',title(item));img.src=item.result.preview;img.alt='历史结果封面';label.append(node('small',new Date(item.createdAt).toLocaleString('zh-CN')+' · '+item.source.platform+' · '+item.resolution));row.append(img,label);row.onclick=()=>showDetail(item);$('historyItems').append(row)});$('historyDialog').showModal()}catch{toast('无法读取本地历史，请检查浏览器存储设置')}};
$('newTask').onclick=reset;$('newResult').onclick=reset;document.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>$(button.dataset.close).close());
try{if(window.name.startsWith('fashmaker-asset-product:')){const product=JSON.parse(window.name.slice('fashmaker-asset-product:'.length));window.name='';fillProduct(product)}}catch{}
syncMode();validate();
if(new URLSearchParams(location.search).get('mode')==='full')switchMode(true);
})();
