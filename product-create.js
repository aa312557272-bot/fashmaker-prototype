// Manual product creation; extension entry is intentionally a placeholder.
const productStoreKey='fashmaker-prototype-products';
try{const saved=JSON.parse(localStorage.getItem(productStoreKey)||'null');if(Array.isArray(saved)){products=saved;renderProducts()}}catch(e){}
products.forEach((product,index)=>{if(!product.id)product.id=`product-${index}-${String(product.name||'').length}`});
function persistAssetProducts(){try{localStorage.setItem(productStoreKey,JSON.stringify(products))}catch(e){}}
// Persist initialized IDs so creation pickers share the same catalog on first visit.
persistAssetProducts();
const creationUI = document.createElement('div');
creationUI.innerHTML = `<dialog id="createProductDialog" class="create-dialog"><form id="createProductForm"><header><div><h2>添加商品</h2><p>手动录入商品信息，上传或选择商品素材</p></div><button type="button" data-close-create aria-label="关闭">×</button></header><div class="create-body"><label>商品名称 <em>*</em><input id="newProductName" required maxlength="120" placeholder="输入商品名称"></label><label>商品描述<textarea id="newProductDesc" placeholder="输入商品描述…" rows="3"></textarea></label><label>卖点</label><div id="newProductUsps"></div><button type="button" class="btn" id="newUspBtn">＋ 添加卖点</button><label class="create-material-label">素材 <em>*</em> <small>至少上传或选择 1 张图片</small></label><div id="newProductImages" class="create-images"></div><div class="create-material-actions"><button type="button" class="btn" id="newUploadBtn">↑ 上传素材</button><button type="button" class="btn" id="newLibraryBtn" aria-expanded="false">▧ 素材库</button><input id="newImageFiles" type="file" accept="image/*" multiple hidden></div><section id="newLibrary" hidden><p>选择商品图片，再次点击可取消选择</p><div id="newLibraryImages" class="create-library-grid"></div></section><p id="createError" role="alert"></p></div><footer><button type="button" class="btn" data-close-create>取消</button><button type="submit" class="btn primary">添加到商品库</button></footer></form></dialog>`;
document.body.append(creationUI);
const productActions = document.createElement('div');
productActions.className='product-create-actions';
productActions.hidden=true;
productActions.innerHTML='<button class="btn" type="button" id="extensionEntry" title="采集电商平台商品图片与信息，敬请期待">◉ 安装 Chrome 扩展</button><button class="btn" type="button" id="addProductEntry">＋ 添加商品</button>';
document.querySelector('.top-actions').prepend(productActions);
const previousSwitchMain = switchMain;
switchMain = function(next){previousSwitchMain(next);productActions.hidden=next!=='products';if(next==='products')renderProducts();syncSelection()};
document.querySelector('#extensionEntry').onclick=()=>toast('Chrome 扩展即将上线，用于采集电商商品图片和信息');
const createDialog=document.querySelector('#createProductDialog');
const createForm=document.querySelector('#createProductForm');
let newImages=[];
let uploadUrls=[];
function closeCreate(){createDialog.close();uploadUrls.forEach(url=>URL.revokeObjectURL(url));uploadUrls=[];newImages=[];}
document.querySelectorAll('[data-close-create]').forEach(b=>b.onclick=closeCreate);
createDialog.addEventListener('cancel',e=>{e.preventDefault();closeCreate()});
document.querySelector('#addProductEntry').onclick=()=>{createForm.reset();newImages=[];uploadUrls=[];document.querySelector('#newProductUsps').replaceChildren();document.querySelector('#createError').textContent='';document.querySelector('#newLibrary').hidden=true;document.querySelector('#newLibraryBtn').setAttribute('aria-expanded','false');renderNewImages();createDialog.showModal();document.querySelector('#newProductName').focus()};
document.querySelector('#newUspBtn').onclick=()=>{const row=document.createElement('div');row.className='usp-line';const input=document.createElement('input');input.className='usp-input';input.placeholder='输入商品卖点';input.setAttribute('aria-label','商品卖点');const remove=document.createElement('button');remove.type='button';remove.className='remove-usp';remove.textContent='×';remove.setAttribute('aria-label','删除卖点');remove.onclick=()=>row.remove();row.append(input,remove);document.querySelector('#newProductUsps').append(row);input.focus()};
function renderNewImages(){const holder=document.querySelector('#newProductImages');holder.replaceChildren();newImages.forEach(item=>{const tile=document.createElement('div');tile.className='create-image';const img=document.createElement('img');img.src=item.src;img.alt=item.name;const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','移除 '+item.name);remove.onclick=()=>{newImages=newImages.filter(x=>x.src!==item.src);renderNewImages();renderNewLibrary()};tile.append(img,remove);holder.append(tile)});}
function renderNewLibrary(){const holder=document.querySelector('#newLibraryImages');holder.replaceChildren();materials.filter(m=>m[1]!=='视频').forEach(m=>{const b=document.createElement('button');b.type='button';b.className='create-library-item';const selectedNow=newImages.some(x=>x.src===m[2]);b.classList.toggle('chosen',selectedNow);b.setAttribute('aria-pressed',String(selectedNow));const img=document.createElement('img');img.src=m[2];img.alt=m[0];const text=document.createElement('span');text.textContent=m[0];b.append(img,text);b.onclick=()=>{if(newImages.some(x=>x.src===m[2]))newImages=newImages.filter(x=>x.src!==m[2]);else newImages.push({name:m[0],src:m[2]});renderNewImages();renderNewLibrary()};holder.append(b)});}
document.querySelector('#newLibraryBtn').onclick=()=>{const lib=document.querySelector('#newLibrary');lib.hidden=!lib.hidden;document.querySelector('#newLibraryBtn').setAttribute('aria-expanded',String(!lib.hidden));renderNewLibrary()};
document.querySelector('#newUploadBtn').onclick=()=>document.querySelector('#newImageFiles').click();
const awaitFilePreview=file=>new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>resolve('');reader.readAsDataURL(file)});
document.querySelector('#newImageFiles').onchange=async e=>{for(const file of e.target.files){if(!file.type.startsWith('image/'))continue;const src=await awaitFilePreview(file);if(src)newImages.push({name:file.name,src})}renderNewImages();e.target.value=''};
createForm.onsubmit=e=>{e.preventDefault();const name=document.querySelector('#newProductName').value.trim();const error=document.querySelector('#createError');if(!name){error.textContent='请输入商品名称';return}if(!newImages.length){error.textContent='请至少上传或选择 1 张商品图片';return}if(products.some(p=>p.name===name)){error.textContent='已有同名商品，请调整商品名称';return}const origin=location.hash==='#sourcing-draft'?JSON.parse(sessionStorage.getItem('fm-sourcing-transfer')||'null'):null;const product={id:crypto.randomUUID(),...(origin?{researchTaskId:origin.task,candidateKey:origin.key}:{}),name,desc:document.querySelector('#newProductDesc').value.trim(),usp:[...document.querySelectorAll('#newProductUsps input')].map(x=>x.value.trim()).filter(Boolean).join('、'),img:newImages[0].src,assets:newImages.map(x=>x.src),n:newImages.length,date:new Date().toLocaleString('sv-SE').slice(0,16)};products.unshift(product);persistAssetProducts();newImages.forEach(i=>{if(!materials.some(m=>m[2]===i.src))materials.push([i.name,'上传素材',i.src])});uploadUrls=[];closeCreate();document.querySelector('#search').value='';batchMode=false;selected.clear();switchMain('products');applyView();toast('商品已添加到商品库')};

// The merchant supplies their own material before saving a researched item.
if(location.hash==='#sourcing-draft'){
  const transfer=JSON.parse(sessionStorage.getItem('fm-sourcing-transfer')||'null');
  if(transfer){
    document.querySelector('#addProductEntry').click();
    document.querySelector('#newProductName').value=transfer.name.slice(0,120);
    document.querySelector('#createError').textContent='来自选品研究，请补充自有商品图片并核实资料。';
    createDialog.addEventListener('close',()=>{sessionStorage.removeItem('fm-sourcing-transfer');history.replaceState(null,'',location.pathname+location.search)},{once:true});
  }
}
