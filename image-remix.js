(()=>{
'use strict'
const $=id=>document.getElementById(id)
function el(tag,text,click){
 const n=document.createElement(tag)
 if(text)n.textContent=text
 if(click)n.onclick=click
 return n
}
function picture(src,alt,click){
 const img=el('img',null,click)
 img.src=src;img.alt=alt
 return img
}
const limits={products:4,refs:20}
const fields=['points','request','market','language','ratio','quality','model','urls']
let task,busy=false,timer
function notify(message){
 clearTimeout(timer);$('msg').textContent=message;$('msg').hidden=false
 timer=setTimeout(()=>$('msg').hidden=true,3600)
}
function open(title,...children){
 $('heading').textContent=title;$('content').replaceChildren(...children)
 $('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
function preview(src,label){open(label,picture(src,label))}
for(const [id,values] of Object.entries({
 market:'美国、加拿大、英国、德国、法国、西班牙、意大利、日本、韩国、新加坡、马来西亚、泰国、越南、印度尼西亚、菲律宾、中国大陆、阿联酋、沙特阿拉伯',
 language:'英语、简体中文、西班牙语、德语、法语、意大利语、日语、韩语、泰语、越南语、印尼语、马来语、菲律宾语、阿拉伯语',
 ratio:'Auto、1:1、16:9、9:16、4:3、3:4、3:2、2:3、5:4、4:5、2:1、1:2、21:9、9:21、3:1、1:3'
}))for(const name of values.split('、'))$(id).add(new Option(name,name))

// Local illustration templates for the comparison gallery.
function poster(i,pink,plain=false){
 const c=el('canvas');c.width=c.height=720
 const g=c.getContext('2d'),ink=pink?'#a14468':'#682824'
 function gradient(x,y,w,h,colors){
  const grad=g.createLinearGradient(x,y,x+w,y+h)
  colors.forEach((color,k)=>grad.addColorStop(k/(colors.length-1),color))
  return grad
 }
 function rect(x,y,w,h,r,color){
  g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function text(str,x,y,size,font='Arial',color=ink){
  g.fillStyle=color;g.textAlign='center';g.font='bold '+size+'px '+font;g.fillText(str,x,y)
 }
 rect(0,0,720,720,0,gradient(0,0,520,720,pink?['#fffafa','#f4cfda','#fff5ec']:['#fffdf7','#eed6ba','#fcf7ed']))
 if(!plain){
  g.save();g.translate(320,650);g.rotate(-.21)
  rect(-500,0,1100,260,100,gradient(0,0,0,155,pink?['#e796b4','#ffdfeb','#c67b97']:['#b27150','#faddb0','#995135']))
  g.restore()
  const headings=pink?['Bruma de rosas','Ritual diario','Notas florales']:['Golden Hour','Daily Ritual','Botanical Notes']
  text(headings[i],360,142,52,'Georgia')
  text('—   F L O R A    /    0 '+(i+1)+'   —',360,178,16)
  const labels=pink?['ROSA','PÉTALOS','BRUMA','FLORAL']:['AMBER','PETALS','MIST','FLORAL']
  labels.forEach((s,j)=>{
   const x=i===0?(j%2?592:128):500,y=i===0?285+185*Math.floor(j/2):270+j*88
   if(i===0){text(['✧','◯','✳','✾'][j],x,y,55);text(s,x,y+43,20)}
   else{rect(357,y-40,285,65,i===1?2:32,i===1?'#ffffff99':ink+'19');text((i===1?'0'+(j+1)+'   /   ':'✧   ')+s,x,y,22)}
  })
 }
 g.translate(plain||i===0?360:185,plain?65:100)
 g.shadowColor='#4e121950';g.shadowBlur=28;g.shadowOffsetY=14
 rect(-149,499,298,32,16,'#fff3db')
 g.shadowColor='transparent'
 const glass=gradient(-100,0,200,0,pink?['#bf6382','#ffcfdf','#ee97b3','#ae486b']:['#50100c','#b53825','#80160e','#410908'])
 rect(-46,102,92,124,24,gradient(-46,0,92,0,['#886443','#ffedb8','#aa8158','#51321c']))
 rect(-61,89,122,75,12,glass)
 rect(-99,195,198,312,pink?76:35,glass)
 rect(-88,217,15,234,10,'#ffffff25')
 text('F L O R A',0,339,29,'Georgia','white')
 text(pink?'R O S E':'A M B E R',0,382,16,'Arial','white')
 text('50 ml',0,450,15,'Arial','white')
 return c.toDataURL('image/jpeg',.9)
}
const refs=[0,1,2].map(i=>poster(i,false)),samples=[0,1,2].map(i=>poster(i,true))
function gallery(images,labels){
 $('gallery').replaceChildren(...images.map((src,i)=>{
  const b=el('button',null,()=>preview(src,labels[i]))
  b.append(picture(src,labels[i]),el('span',labels[i]));return b
 }))
}
function demo(){
 $('status').textContent='风格对照示例';$('intro').hidden=false;$('showDemo').hidden=true
 gallery([...refs,...samples],['01 原图','02 原图','03 原图','01 西语复刻图','02 西语复刻图','03 西语复刻图'])
 $('use').hidden=false;$('note').textContent='使用示例商品与 3 张参考图填入配置'
}
$('showDemo').onclick=demo
$('use').onclick=()=>{
 reset();task.products=[poster(0,true,true)];task.refs=refs.slice()
 $('points').value='玫瑰粉色香氛喷雾，圆润瓶身，金色瓶颈，50 ml。'
 $('market').value='西班牙';$('language').value='西班牙语';render();notify('示例已填入，可生成 3 张演示图')
}
function level(index){
 task.level=index
 Array.from($('levels').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
}
Array.from($('levels').children).forEach((b,i)=>b.onclick=()=>level(i))
function tab(link){
 task.link=link;$('linkBox').hidden=!link
 $('uploads').setAttribute('aria-pressed',!link);$('links').setAttribute('aria-pressed',link)
 list('refs')
}
$('uploads').onclick=()=>tab(false);$('links').onclick=()=>tab(true)
function reset(old){
 task={products:[],refs:[],productId:null,productName:'',...structuredClone(old),taskId:crypto.randomUUID()}
 delete task.results;delete task.createdAt;delete task.assets
 for(const key of fields){
  const n=$(key)
  if(old)n.value=old[key]
  else if(n.tagName==='SELECT')n.selectedIndex=0
  else n.value=''
 }
 if(old)window.FashCustomModels?.restore(old.models)
 else window.FashCustomModels?.applyDefaults()
 $('extra').open=true;level(task.level||0);tab(!!task.link);render();demo()
 document.querySelector('.config-scroll').scrollTop=0
}
$('newTask').onclick=()=>reset()
function validate(){
 const n=task.refs.length
 const error=!task.products.length?'请添加商品图':!$('points').value.trim()?'请填写核心卖点':!n?'请添加风格参考图':'每张参考图对应 1 张主图'
 $('hint').textContent=error
 $('generate').disabled=busy||!task.products.length||!$('points').value.trim()||!n
 $('generate').textContent=busy?'处理中…':'✦ 生成'+(n?' '+n+' 张':'')
 $('extract').disabled=!task.products.length||busy
 $('count').textContent=$('request').value.length+'/200'
}
$('points').oninput=$('request').oninput=validate
$('extract').onclick=()=>{
 if($('points').value.trim()&&!confirm('用演示卖点覆盖现有内容？'))return
 $('points').value=task.usp||'核心卖点：简洁外观，方便日常搭配。\n视觉证据：参考商品图中的轮廓、颜色和细节。\n适用场景：日常使用、礼物展示。\n尺寸参数：未提供。'
 validate();notify('演示草稿，请核对后编辑')
}
function unbind(){task.productId=null;task.productName='';task.usp=''}
function render(){
 list('products');list('refs');validate()
 $('binding').replaceChildren()
 if(task.productId)$('binding').append(el('span','已关联 · '+task.productName),el('button','解除关联',()=>{unbind();render()}))
}
function list(key){
 const box=$(key),items=task[key],product=key==='products'
 $(key+'Count').textContent=items.length+'/'+limits[key]
 box.replaceChildren()
 if(items.length){
  const thumbs=el('div');thumbs.className='thumbs'
  items.forEach((src,i)=>{
   const tile=el('div'),name=(product?'商品图':'参考图')+(i+1)
   const remove=el('button','×',()=>{
    items.splice(i,1);if(product&&!items.length)unbind();render()
   })
   remove.ariaLabel='移除'+name
   tile.append(picture(src,name,()=>preview(src,name)),el('span',String(i+1)),remove);thumbs.append(tile)
  });box.append(thumbs)
 }
 if(!product&&task.link)return
 const drop=el('div'),actions=el('div'),file=el('input')
 file.type='file';file.multiple=true;file.accept='image/jpeg,image/png,image/webp';file.hidden=true
 drop.className='drop';actions.className='actions'
 if(items.length<limits[key]){
  if(!items.length){
   drop.innerHTML='<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 17a5 5 0 0 1 0-10 7 7 0 0 1 13 3 4 4 0 0 1 0 8M12 21V10m-4 4 4-4 4 4"/></svg>点击或拖拽上传图片'
   drop.append(el('small',product?'同一商品的不同角度，最多 4 张':'按上传顺序逐张复刻，最多 20 张'))
  }
  drop.onclick=e=>{if(!e.target.closest('button,input'))file.click()}
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
  drop.ondragleave=()=>drop.classList.remove('over')
  drop.ondrop=e=>{e.preventDefault();load(key,[...e.dataTransfer.files])}
  file.onchange=()=>load(key,[...file.files])
  actions.append(el('button',items.length?'＋ 追加':'选择文件',()=>file.click()),el('button','从资产库选择',()=>pick(key,false)))
 }
 if(product)actions.append(el('button','商品库',()=>pick(key,true)))
 if(actions.children.length){drop.append(actions,file);box.append(drop)}
}
function pick(key,catalog){
 const choices=el('div');choices.id='choices'
 const products=JSON.parse(localStorage.getItem('fashmaker-prototype-products')||'[]')
 const entries=catalog?products: FashGeneratedAssets.read().filter(x=>x.type==='image').map(x=>({img:x.preview,name:x.name})).concat(products.map(p=>({name:p.name,img:p.img||p.assets?.[0]})))
 for(const item of entries){
  const images=[...new Set([item.img,...(item.assets||[])].filter(s=>typeof s==='string'&&s))]
  if(!images.length)continue
  const b=el('button',null,()=>{
   if(catalog){
    task.products=images.slice(0,4);task.productId=item.id;task.productName=item.name
    task.usp=[item.name,item.desc,[item.usp].flat().join('、')].filter(Boolean).join('\n')
    $('points').value=task.usp
   }else task[key].push(images[0])
   $('modal').close();render()
  })
  b.append(picture(images[0],item.name),el('small',item.name));choices.append(b)
 }
 open(catalog?'选择商品 · 替换当前图包与卖点':'资产库 · 仅引用图片',choices.children.length?choices:el('p','暂无图片，可先本地上传。'))
}
async function lock(fn){
 if(busy)return
 busy=true;document.querySelector('main').inert=true;validate()
 try{await fn()}catch(e){notify(e.message)}
 finally{busy=false;document.querySelector('main').inert=false;render()}
}
function load(key,files){
 return lock(async()=>{
  let failed=0,remaining=[]
  for(let f of files){
   try{
    if(task[key].length>=limits[key])throw Error()
    if(typeof f==='string'){
     const url=new URL(f)
     if(url.protocol!=='https:')throw Error()
     const response=await fetch(url,{signal:AbortSignal.timeout(8000),credentials:'omit',referrerPolicy:'no-referrer'})
     if(!response.ok)throw Error()
     f=await response.blob()
    }
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10485760)throw Error()
    const img=await createImageBitmap(f),c=el('canvas')
    const scale=Math.min(1,1200/Math.max(img.width,img.height))
    c.width=Math.max(1,img.width*scale);c.height=Math.max(1,img.height*scale)
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
    task[key].push(c.toDataURL('image/webp',.88))
   }catch{failed++;if(typeof f==='string')remaining.push(f)}
  }
  if(files.some(f=>typeof f==='string'))$('urls').value=remaining.join('\n')
  if(failed)notify(failed+' 张未导入，请检查数量、格式、大小或链接跨域限制')
 })
}
$('importBtn').onclick=()=>{
 const urls=$('urls').value.trim().split(/\s+/)
 if(!urls[0])return notify('请先填写图片直链')
 load('refs',urls)
}
const database=new Promise(resolve=>{
 const req=indexedDB.open('fm-image-remix',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('tasks',{keyPath:'taskId'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>resolve(null)
})
async function records(snapshot){
 const db=await database
 if(!db)throw Error('本机历史存储不可用')
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tasks',snapshot?'readwrite':'readonly'),store=tx.objectStore('tasks')
  const req=snapshot?store.put(snapshot):store.getAll()
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(Error('无法保存历史，请检查本机存储空间'))
 })
}
function decode(src){
 return new Promise(resolve=>{
  const img=new Image()
  img.crossOrigin='anonymous'
  img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src
 })
}
async function compose(t,ref,product){
 const style=await decode(ref)
 if(!style||!product)return t.products[0]
 const c=el('canvas'),g=c.getContext('2d')
 const [w,h]=t.ratio==='Auto'?[style.width,style.height]:t.ratio.split(':').map(Number)
 c.width=Math.max(1,800*w/Math.max(w,h));c.height=Math.max(1,800*h/Math.max(w,h))
 const W=c.width,H=c.height
 g.drawImage(style,0,0,W,H)
 g.fillStyle=t.level?'#ffffff30':'#ffffffad';g.fillRect(0,0,W,H)
 const k=Math.min(W*.73/product.width,H*.72/product.height)
 g.shadowColor='#15151535';g.shadowBlur=18
 g.drawImage(product,(W-product.width*k)/2,(H-product.height*k)/2,product.width*k,product.height*k)
 g.shadowBlur=0;g.fillStyle='#14271fdd';g.fillRect(0,H*.88,W,H*.12)
 g.fillStyle='#fff';g.font='bold '+Math.min(W/18,H/20)+'px sans-serif';g.textAlign='center'
 g.fillText(t.points.trim().split('\n')[0].slice(0,32),W/2,H*.956,W*.91)
 return c.toDataURL('image/jpeg',.86)
}
$('generate').onclick=()=>lock(async()=>{
 const t=structuredClone(task)
 for(const key of fields)t[key]=$(key).value
 t.models=FashCustomModels.snapshot();t.createdAt=Date.now();t.results=[]
 const example=t.products.length===1&&t.refs.every((r,i)=>r===refs[i])&&t.products[0]===poster(0,true,true)&&t.ratio==='Auto'&&t.language==='西班牙语'&&!t.level
 const product=await decode(t.products[0])
 for(const [i,ref] of t.refs.entries()){
  $('hint').textContent='制作演示图 '+(i+1)+' / '+t.refs.length
  t.results.push(example?samples[i]:await compose(t,ref,product))
 }
 const urls=await Promise.all(t.results.map(async src=>src.startsWith('data:')?URL.createObjectURL(await (await fetch(src)).blob()):src))
 try{
  const assets=await FashGeneratedAssets.add(urls.map((preview,i)=>({
   name:(t.productName||'图片复刻')+' · '+t.createdAt+'-'+(i+1),source:'图片复刻',type:'image',taskId:t.taskId,productId:t.productId,productName:t.productName,preview
  })))
  t.assets=assets.map(a=>a.id)
 }finally{urls.forEach(url=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url)})}
 task.taskId=crypto.randomUUID()
 $('intro').hidden=$('use').hidden=true;$('showDemo').hidden=false
 $('status').textContent='演示结果 · '+t.results.length+' 张 · '+(t.level?'高度复刻':'参考排版')+' · '+t.quality+' / '+t.ratio
 $('note').textContent='按参考图顺序展示。本地模板仅模拟排版，未调用 AI 或翻译服务。'
 gallery(t.results,t.results.map((_,i)=>'复刻图 '+(i+1)))
 if(matchMedia('(max-width:850px)').matches)document.querySelector('.workspace').scrollIntoView()
 await records(t)
 const saved=FashGeneratedAssets.read().filter(x=>x.taskId===t.taskId)
 notify(saved.length===t.results.length?'已保存至历史和 AI 生成':'历史已保存，资产库空间不足')
})
$('historyBtn').onclick=async()=>{
 try{
  const data=(await records()).sort((a,b)=>b.createdAt-a.createdAt)
  open('图片复刻历史',...data.map(t=>el('button',new Date(t.createdAt).toLocaleString()+' · '+(t.productName||'上传商品')+' · '+t.results.length+' 张',()=>{
   const info=[t.productName||'未关联商品',t.level?'高度复刻':'参考排版',t.market,t.language,t.quality,t.ratio,FashCustomModels.label(t.model)]
   const contents=[el('button','← 返回历史',()=> $('historyBtn').onclick()),el('p',info.join(' · ')),el('p',t.points),el('p','统一要求：'+(t.request||'无'))]
   for(const [key,label] of [['products','商品图'],['refs','参考图'],['results','演示结果']]){
    const strip=el('div');strip.className='thumbs'
    t[key].forEach(src=>strip.append(picture(src,label,()=>{const img=picture(src,label);img.onclick=()=>img.remove();strip.after(img)})))
    contents.push(el('strong',label),strip)
   }
   open('任务详情',...contents,el('button','以此任务再次生成',()=>{$('modal').close();reset(t);notify('已复制为新任务')}))
  })))
  if(!data.length)$('content').textContent='还没有完成的任务'
 }catch(e){notify(e.message)}
}
reset()
})()
