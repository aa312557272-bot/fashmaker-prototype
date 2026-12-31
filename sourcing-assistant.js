(() => {
  const $ = (id) => document.getElementById(id);
  const runtime = window.AgentRuntime;
  let skills = runtime.config().skills;
  let skillId = 'auto';
  let inConversation = false;
  let chat = null;
  let images = [];
  let product = null;
  let busy = false;
  let pending = null;
  let database;

  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function openDatabase() {
    if (!database) database = new Promise((resolve, reject) => {
      const request = indexedDB.open('fashmaker-sourcing-assistant', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('chats', { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      database = null;
      throw error;
    });
    return database;
  }

  async function storage(mode, run) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('chats', mode);
      const request = run(tx.objectStore('chats'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  function lock(value) {
    busy = value;
    for (const id of ['send', 'upload', 'chooseProduct', 'newChat', 'historyBtn', 'question', 'chooseSkill', 'openLibrary','criteriaBtn','savedItems']) {
      $(id).disabled = value;
    }
    renderDraft();
  }

  const analysisActions = [
    ['商品分析', '分析第一个商品'],
    ['竞品分析', '分析这批商品的竞品差异'],
    ['数据分析', '分析这批商品的价格、库存和销量数据']
  ];

  function attachment(name, src, remove) {
    const node = element('span', null, 'attachment');
    if (src) {
      const img = element('img');
      img.src = src;
      img.alt = '';
      node.append(img);
    }
    node.append(element('span', name));
    if (remove) {
      const button = element('button', '×');
      button.type = 'button';
      button.disabled = busy;
      button.setAttribute('aria-label', `移除 ${name}`);
      button.onclick = remove;
      node.append(button);
    }
    return node;
  }

  function renderDraft() {
    const nodes = images.map(({ name, src }, index) => attachment(name, src, () => {
      images.splice(index, 1);
      renderDraft();
    }));
    if (product) nodes.unshift(attachment(`商品库 · ${product.name}`, product.image, () => {
      product = null;
      renderDraft();
    }));
    $('attachments').replaceChildren(...nodes);
  }

  function offerImage(item, className) {
    const frame = element('div', null, className);
    if (!item.image) {
      frame.textContent = '暂无商品图';
      return frame;
    }
    const img = element('img');
    img.src = item.image;
    img.alt = item.imageIsIllustrative ? '同品类示意图' : item.name;
    img.loading = 'lazy';
    img.onerror = () => { frame.textContent = '图片暂不可用'; };
    frame.append(img);
    if (item.imageIsIllustrative) frame.append(element('small', '示意图', 'image-caption'));
    return frame;
  }

  function renderComparison(items) {
    const missing = '来源未提供';
    const number = (value) => Number.isFinite(value) ? `${value.toLocaleString('zh-CN')} 件` : missing;
    const panel = element('section', null, 'comparison');
    panel.append(element('h3', items.length > 1 ? '选品数据对比' : '选品数据概览'));
    const listed = items.filter((item) => item.listingStatus === '在售').length;
    const delisted = items.filter((item) => item.listingStatus === '已下架').length;
    const unknown = items.length - listed - delisted;
    const listing = [listed && `${listed} 件在售`, delisted && `${delisted} 件已下架`, unknown && `${unknown} 件状态未提供`]
      .filter(Boolean).join('，');
    panel.append(element('p', listing, 'comparison-note'));
    if (items.length > 1) {
      const prices = items.map((item) => item.price).filter(Number.isFinite);
      const stocks = items.filter((item) => Number.isFinite(item.stock));
      const sales = items.filter((item) => Number.isFinite(item.salesFloor));
      const top = (candidates, field) => candidates.reduce((best, item) => item[field] > best[field] ? item : best);
      const findings = [prices.length > 1 && `报价 ¥${Math.min(...prices)}–¥${Math.max(...prices)}`];
      if (stocks.length > 1) findings.push(`已知库存最高：${top(stocks, 'stock').name}（${number(top(stocks, 'stock').stock)}）`);
      if (sales.length > 1) findings.push(`展示销量下限最高：${top(sales, 'salesFloor').name}`);
      const description = findings.filter(Boolean).join('。');
      if (description) panel.append(element('p', description, 'comparison-note'));
    }

    const table = element('table');
    const head = table.createTHead().insertRow();
    head.append(element('th', '对比项'));
    for (const item of items) {
      const cell = element('th');
      cell.scope = 'col';
      cell.textContent = item.name;
      head.append(cell);
    }
    const rows = [
      ['上架状态', (item) => item.listingStatus || missing],
      ['展示价', (item) => item.priceLabel || (Number.isFinite(item.price) ? `¥${item.price}` : missing)],
      ['库存', (item) => number(item.stock)],
      ['展示销量', (item) => item.salesLabel || missing],
      ['采购热度', (item) => item.activityLabel || missing],
      ['供应商', (item) => item.supplier || missing],
      ['起订量', (item) => Number.isFinite(item.moq) ? `${item.moq} 件` : missing],
      ['首批货款（估算）', (item) => Number.isFinite(item.price) && Number.isFinite(item.moq)
        ? `¥${Number((item.price * item.moq).toFixed(2))}` : '无法估算'],
      ['打样前核对', (item) => item.risk || missing]
    ];
    const body = table.createTBody();
    for (const [name, value] of rows) {
      const row = body.insertRow();
      const label = element('th', name);
      label.scope = 'row';
      row.append(label, ...items.map((item) => element('td', value(item))));
    }
    const scroll = element('div', null, 'comparison-table');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', '商品数据表');
    scroll.append(table);
    panel.append(scroll);
    return panel;
  }

  function renderOffers(items) {
    const grid = element('div', null, 'offers');
    for (const item of items) {
      const card = element('article', null, 'offer');
      const body = element('div', null, 'offer-body');
      const title = element('strong', item.name, 'offer-title');
      title.title = item.name;
      const pricing = element('div', null, 'offer-pricing');
      pricing.append(element('strong', item.priceLabel || (Number.isFinite(item.price) ? `¥${item.price}` : '价格待核实')));
      if (item.salesLabel) pricing.append(element('small', item.salesLabel));
      body.append(title, pricing);
      if (item.activityLabel) body.append(element('small', item.activityLabel));
      if (item.supplier) body.append(element('small', item.supplier));
      if (Number.isFinite(item.moq)) body.append(element('small', `${item.moq} 件起订`));
      card.append(offerImage(item, 'offer-image'), body);
      grid.append(card);
    }
    return grid;
  }

  const board=$('studyBoard');
  const action=(label,fn,style)=>{
    const b=element('button',label,style);b.type='button';b.onclick=fn;return b;
  };
  const modes=[['找货源','找 60 元以内的通勤背包，查看库存和起订量'],['对比商品','对比保温杯的单价、库存和起订量'],['TikTok 选品','研究 TikTok 美国站通勤背包的价格和评价'],['Amazon 市场','分析亚马逊美国站保温杯的价格和评价']];
  for(const [label,q] of modes)$('scenes').append(action(label,()=>{
    if(!input.value.trim())input.value=q;
    input.focus();input.select();
  }));
  function closeBoard(){
    board.hidden=true;document.body.classList.remove('studying');
  }
  function openBoard(title){
    board.hidden=false;document.body.classList.add('studying');
    const head=element('header');
    head.append(element('h2',title),action('收起',closeBoard));
    board.replaceChildren(head);board.scrollTop=0;
  }
  const favoritesKey=()=> 'fm-research-saved:'+FashAccountStore.current().id;
  const favorites=()=>JSON.parse(localStorage.getItem(favoritesKey())||'[]');
  function candidate(item){
    const o=item.offer, card=element('section',null,'studyItem');
    const check=o.listingStatus==='已下架'||o.stock===0||o.stock<o.moq?'暂缓采购':o.listingStatus==='在售'&&o.stock>=o.moq?'可询价':'待核实';
    card.append(element('small',item.source+'  /  '+check),element('h3',o.name),
      element('strong',o.priceLabel||'价格未知'),element('span','   '+(o.salesLabel||o.activityLabel||'销量未知')));
    const detail=element('details');
    detail.append(element('summary','查看依据与风险'),element('p',item.summary),
      element('p',[o.supplier,o.listingStatus,'库存 '+(o.stock??'未知'),'起订 '+(o.moq??'未知'),o.moq&&Number.isFinite(o.price)?'首批约 ¥'+(o.price*o.moq).toFixed(2)+'（未含运费）':'',o.activityLabel].filter(Boolean).join(' · ')),
      element('p',o.risk||'需向供应商核实质量、供货与报价。评价数不能推算销量。'));
    card.append(detail);
    const calc=element('details');
    calc.innerHTML='<summary>单件利润试算</summary><small>按同一币种填写，含物流、佣金和其他成本</small>';
    const fields=['售价','采购价','其他成本'].map(label=>{
      const l=element('label',label), n=element('input');n.type='number';n.min=0;n.step='0.01';l.append(n);calc.append(l);return n;
    });
    if(Number.isFinite(o.price))fields[1].value=o.price;
    const out=element('strong','待补充金额');calc.append(out);
    calc.oninput=()=>{
      const [price,cost,extra]=fields.map(n=>n.valueAsNumber), profit=price-cost-extra;
      out.textContent=price>0&&cost>=0&&extra>=0?'预估贡献利润 '+profit.toFixed(2)+' · '+(profit/price*100).toFixed(1)+'%':'请填齐非负金额，售价须大于零';
    };
    const saved=()=>favorites().some(x=>x.key===item.key);
    const star=action(saved()?'取消收藏':'收藏',()=>{
      try{
        const keep=!saved();
        localStorage.setItem(favoritesKey(),JSON.stringify(keep?[item,...favorites()]:favorites().filter(x=>x.key!==item.key)));
        if(board.dataset.mode==='saved')showSaved();
        else star.textContent=keep?'取消收藏':'收藏';
      }catch{star.textContent='存储不足，未保存'}
    });
    const handoff=action('确认经营 →',()=>{
      if(!confirm('将「'+o.name+'」带到商品库编辑？仅预填名称，请补充自有图片和核实后的资料，保存后才创建商品。'))return;
      sessionStorage.setItem('fm-sourcing-transfer',JSON.stringify({name:o.name,key:item.key,task:item.task}));
      location.href='asset-library.html#sourcing-draft';
    },'primary');
    card.append(calc,star,handoff);
    if(item.topic)card.append(action('找 1688 同类货源',()=>{
      if(busy)return;
      if(!input.value.trim()){skillId='auto';renderChat();input.value='在1688找'+item.topic+'，核查库存和起订量'}
      closeBoard();input.focus();
    }));
    return card;
  }
  function showSaved(){
    if(busy)return;
    openBoard('选品收藏');board.dataset.mode='saved';
    const items=favorites();
    board.append(element('p',items.length?'本机快照 · '+items.length+' 件':'还没有收藏。在研究结果中点击「收藏」即可保存。'),...items.map(candidate));
  }
  $('savedItems').onclick=showSaved;
  function study(msg){
    if(pending)return;
    openBoard('选品研究');board.dataset.mode='study';
    $('conversation').scrollTop=$('conversation').scrollHeight;
    const versions=chat.messages.filter(m=>m.summary);
    const choose=element('select');choose.setAttribute('aria-label','研究批次');
    versions.forEach((m,i)=>choose.add(new Option('第 '+(i+1)+' 批 · '+m.summary,i,false,m===msg)));
    choose.onchange=()=>study(versions[choose.selectedIndex]);
    board.append(choose,element('small','本机模拟 · 切换批次仅回看，追问使用最新结果'));
    const items=msg.offers||[], source=msg.source||'1688';
    board.append(element('p','✓ 需求确认　✓ 样本筛选　✓ 汇总完成','studyPath'),element('h3',items.length+' 件候选  /  '+source),element('p',msg.text));
    if(msg.publicSource && items.length){
      const evidence=element('section',null,'studyItem');
      evidence.append(element('small','平台专项 · 仅依据本批公开示例'),element('h3',/TikTok|抖音/i.test(source)?'短视频带货验证':/Amazon|亚马逊/i.test(source)?'搜索需求验证':'公开报价对比'));
      for(const offer of items)evidence.append(element('p',[offer.name,offer.priceLabel||'价格未知',offer.activityLabel||'评价未知'].join(' · ')));
      evidence.append(element('p',/TikTok|抖音/i.test(source)?'建议比对实拍演示与达人带货分布。缺少视频成交、达人集中度与近期销量，暂不能判断增长。':/Amazon|亚马逊/i.test(source)?'建议核对核心搜索词、自然排名和差评主题。缺少搜索量和销量趋势，暂不能判断市场空间。':'需核实报价适用规格、时间及来源。'));
      board.append(evidence);
    }
    if(!items.length)board.append(element('p','本批暂无候选，可调整条件重新查询。'));
    if(items.length&&!msg.publicSource)board.append(renderComparison(items));
    for(const offer of items){
      const {image,...snapshot}=offer;
      board.append(candidate({offer:snapshot,source,topic:msg.publicSource?msg.topic:null,summary:msg.summary,task:chat.id,key:JSON.stringify([source,offer.name,offer.supplier])}));
    }
  }
  async function progress(){
    const box=element('article',null,'message assistant');
    box.setAttribute('aria-live','polite');
    let stop=false;
    const cancel=action('停止研究',()=>{stop=true;cancel.disabled=true});
    $('messages').append(box);
    const stages=['复核权限与预算','准备本地示例数据','准备对比与分析'];
    const bar=element('progress');bar.max=stages.length;
    for(const step of stages){
      bar.value=stages.indexOf(step)+1;
      box.replaceChildren(element('strong','模拟研究 '+bar.value+'/3 · '+step),bar,cancel);
      $('conversation').scrollTop=$('conversation').scrollHeight;
      await new Promise(done=>setTimeout(done,430));
      if(stop)break;
    }
    box.remove();return !stop;
  }
  function renderChat() {
    if(!inConversation)closeBoard();
    closeGallery();
    const skill = skills.find((item) => item.id === skillId);
    $('pointQuote').textContent = `${runtime.binding(runtime.config()).name} · 工具箱按次计点，扣点前确认 · ${FashAccountStore.current().name}余额 ${FashAccountStore.balance()} 点`;
    $('welcome').hidden = inConversation;
    hideMentions();
    $('chooseSkill').textContent = `${skill.name} ▾`;
    const destination = $(inConversation ? 'chatComposer' : 'homeComposer');
    if ($('composer').parentElement !== destination) destination.append($('composer'));
    const intro = $('chatIntro');
    intro.hidden = !inConversation || Boolean(chat) || Boolean(pending);
    if (!intro.hidden) {
      const example = element('button', skill.example);
      example.type = 'button';
      example.onclick = () => {
        if (busy) return;
        if (!$('question').value.trim()) $('question').value = skill.example;
        $('question').focus();
      };
      intro.replaceChildren(element('h2', skill.name), element('p', skill.detail), example);
    }
    $('messages').replaceChildren(...(chat?.messages || []).map((message) => {
      const node = element('article', null, `message ${message.role}`);
      node.append(element('span', message.role === 'user' ? '你' : '选品助手 · 示例分析', 'message-label'));
      if (message.analysisMode) {
        node.append(element('strong', message.analysisMode));
        if (message.analysisSource) node.append(element('p', message.analysisSource, 'comparison-note'));
      }
      if (message.text && !message.summary) {
        const text = message.role === 'assistant' && message.text.endsWith('已确认')
          ? message.text.replace(/^(联网搜索|网页读取|文件解析) · (Kimi Search|Tavily|Brave Search|Kimi Fetch|Firecrawl|Jina Reader|本地文本解析) · /gm, '$1 · ')
          : message.text;
        node.append(element('p', text));
      }
      if (message.summary) {
        node.append(element('strong', message.summary),action('打开研究工作台',()=>study(message),'studyLink'));
        if (message.offers.length) node.append(renderOffers(message.offers), renderComparison(message.offers));
        node.append(element('p', message.text));
      }
      if (message.images?.length || message.product) {
        const attachments = element('div', null, 'attachments');
        if (message.product) attachments.append(attachment(`商品库 · ${message.product.name}`, message.product.image));
        for (const image of message.images) attachments.append(attachment(image.name, image.src));
        node.append(attachments);
      }
      if (message.billing) node.append(element('small', `${message.billing.supplement ? '追加' : '本轮'} · ${message.billing.model ? message.billing.model+" · " : ""}${message.billing.name} · ${message.billing.points} 点`, 'message-label'));
      return node;
    }));
    if (pending) {
      $('messages').append(pending.user, pending.card);
      $('analysisActions').replaceChildren();
      $('conversation').scrollTop = $('conversation').scrollHeight;
      return;
    }
    const latest = chat?.messages.findLast((message) => message.summary);
    if (latest?.publicSource) {
      $('analysisActions').replaceChildren();
      if (latest.needsFetch && !latest.pageRead && runtime.config().common.web_fetch.enabled) {
        const read = element('button','补读原页核实');
        read.type = 'button';
        read.onclick = () => {
          if (busy || input.value.trim() || images.length || product) return input.focus();
          input.value = '请读取原页核实这批商品';
          $('composer').requestSubmit();
        };
        $('analysisActions').append(read);
      }
      $('conversation').scrollTop = $('conversation').scrollHeight;
      return;
    }
    $('analysisActions').replaceChildren(...(latest?.offers.length ? analysisActions.filter(([label]) => skills.some(item => item.mode === label && isInstalled(item))).map(([label, prompt]) => {
      const button = element('button', label);
      button.type = 'button';
      button.onclick = () => {
        if (busy) return;
        if ($('question').value.trim()) return $('question').focus();
        skillId = skills.find((skill) => skill.mode === label && isInstalled(skill)).id;
        renderChat();
        $('question').value = prompt;
        $('question').focus();
      };
      return button;
    }) : []));
    if (latest?.offers.length && latest.detailsFetched === false) {
      const extra = element('button', '补查库存与上架状态');
      extra.type = 'button';
      extra.onclick = () => {
        if (busy || input.value.trim() || images.length || product) return input.focus();
        input.value = '补查这批商品的库存与上架状态';
        $('composer').requestSubmit();
      };
      $('analysisActions').prepend(extra);
    }
    $('conversation').scrollTop = inConversation ? $('conversation').scrollHeight : 0;
  }

  const cf=$('criteriaForm'), fields=cf.elements, cd=$('criteriaDialog');
  let conditions={};
  function showFields(){
    const platform=fields.platform.value;
    for(const [id,visible] of [['marketFields',!!platform&&platform!=='1688'],['supplyFields',platform==='1688']]){
      $(id).disabled=$(id).hidden=!visible;
    }
    $('criteriaHint').hidden=!!platform;
    fields.high.setCustomValidity('');
  }
  fields.platform.onchange=showFields;
  cf.oninput=()=>fields.high.setCustomValidity('');
  function tags(){
    const c=conditions, labels={platform:c.platform,category:c.category,market:c.market,
      low:c.low&&'售价 ≥ '+c.low+' USD',high:c.high&&'售价 ≤ '+c.high+' USD',
      sales:c.sales&&'月销量 ≥ '+c.sales+' 件',price:c.price&&'单价 '+c.price+' 元以内',
      moq:c.moq&&'起订 '+c.moq+' 件以内',stock:c.stock&&'库存至少 '+c.stock+' 件',sort:c.sort,notes:c.notes&&'偏好 '+c.notes};
    return Object.entries(labels).filter(([,v])=>v);
  }
  function editConditions(key){
    if(busy)return;
    cf.reset();
    for(const [k,v] of Object.entries(conditions))fields[k].value=v;
    showFields();cd.showModal();fields[key].focus();
  }
  function drawTags(){
    $('criteriaTags').replaceChildren(...tags().map(([key,label])=>{
      const node=element('span'), remove=action('×',()=>{
        if(busy)return;
        delete conditions[key];
        if(key==='platform')for(const k of ['market','low','high','sales','price','moq','stock','sort'])delete conditions[k];
        drawTags();
      });
      remove.setAttribute('aria-label','移除'+label);
      node.append(action(label,()=>editConditions(key)),remove);return node;
    }));
  }
  $('criteriaBtn').onclick=()=>editConditions('platform');
  $('criteriaCancel').onclick=()=>cd.close();
  $('criteriaClear').onclick=()=>{cf.reset();showFields()};
  cf.onsubmit=e=>{
    e.preventDefault();
    const values=Object.fromEntries([...new FormData(cf)].map(([k,v])=>[k,v.trim()]).filter(([,v])=>v));
    if(values.low&&values.high&&+values.low>+values.high){
      fields.high.setCustomValidity('最高售价不能低于最低售价');fields.high.reportValidity();return;
    }
    conditions=values;drawTags();cd.close();input.focus();
  };
  function resetDraft() {
    conditions={};drawTags();
    images = [];
    product = null;
    $('question').value = '';
    $('notice').textContent = '';
    renderDraft();
  }

  function approve(plan, user, skill) {
    const extra = plan.supplement;
    const sent = element('article', null, 'message user');
    sent.append(element('span', '你', 'message-label'), element('p', user.text));
    if (user.product) sent.append(element('small', user.product.name));
    for (const image of user.images) sent.append(attachment(image.name, image.src));
    const card = element('article', null, 'message assistant usage-plan');
    const action = plan.tools[0].id === 'file_parse' ? '预览文件内容' : plan.tools[0].id.startsWith('web_') ? '核对公开信息' : extra ? '补查这批商品的详情' : ['auto','sourcing'].includes(skill.engine) ? '筛选货源' : skill.name;
    const intent = '我会针对「' + plan.intent + '」' + action + '。';
    const steps = plan.tools.map(t => t.name + ' · ' + t.fields);
    const rates = plan.charges.map(c => c.platform + ' 工具箱 · ' + c.count + ' 次 × ' + c.rate + ' 点').join('、');
    const total = (extra ? '预计追加 ' : '预计消耗 ') + plan.estimate + ' 点';
    const list = element('ol');
    list.append(...steps.map(step => element('li', step)));
    const actions = element('footer');
    const accept = element('button', (extra ? '确认追加 ' : '确认执行 ') + plan.estimate + ' 点', 'primary');
    const cancel = element('button', extra ? '不追加，保留已有结果' : '取消');
    const edit = element('button', '调整需求');
    accept.id = 'billingAccept';
    cancel.id = 'billingCancel';
    actions.append(accept, edit, cancel);
    card.append(element('span', '选品助手 · ' + (extra ? '追加查询' : '执行计划'), 'message-label'),
      element('strong', intent), element('p', plan.reason + '，计划调用 ' + steps.length + ' 次。'), list,
      element('span', rates, 'message-label'), element('strong', total),
      element('small', '当前余额 ' + FashAccountStore.balance() + ' 点 · 仅有效结果扣点，演示仅计工具箱费用', 'message-label'), actions);
    pending = {user: sent, card};
    inConversation = true;
    input.value = '';
    $('attachments').replaceChildren();
    renderChat();
    return new Promise(resolve => {
      function finish(choice) {
        document.removeEventListener('keydown', escape);
        pending = null;
        input.value = user.original;
        actions.remove();
        resolve({choice, text: [intent, ...steps, rates, total].join('\n')});
      }
      function escape(event) { if (event.key === 'Escape') finish('cancel'); }
      document.addEventListener('keydown', escape);
      accept.onclick = () => finish('accept');
      edit.onclick = () => finish('edit');
      cancel.onclick = () => finish('cancel');
    });
  }

  $('composer').onsubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    let question = $('question').value.trim();
    const mention = [...skills].sort((a,b) => b.name.length - a.name.length).find((skill) => isInstalled(skill) &&
      ['@', '＠'].some((prefix) => question.startsWith(prefix + skill.name)));
    if (mention) {
      skillId = mention.id;
      question = question.slice(mention.name.length + 1).trim();
      input.value = question;
      renderChat();
    }
    const original=question;
    if(tags().length){
      const platform=conditions.platform;
      if(platform && [['1688',/1688/],['Amazon',/amazon|亚马逊/i],['TikTok Shop',/tiktok|抖音/i]].some(([p,re])=>p!==platform&&re.test(question))){
        $('notice').textContent='文字与已选平台不一致，请修改条件或文字后再发送。';return;
      }
      if((conditions.low||conditions.high)&&!conditions.market){
        $('notice').textContent='请先在选品条件中选择美国站以核对美元报价。';return;
      }
      question=[question,tags().map(([,v])=>v).join(' · ')].filter(Boolean).join('\n');
    }
    if (!question && !images.length && !product) {
      $('notice').textContent = '请输入选品需求或添加附件。';
      return;
    }
    lock(true);
    const user = { role: 'user', text: question, original, conditions:{...conditions}, images, product };
    const previous = chat?.messages.findLast((message) => message.summary);
    const skill = runtime.config().skills.find(item => item.id === skillId);
    if (!skill || !isInstalled(skill) || skill.version !== skills.find(item => item.id === skillId)?.version) {
      lock(false);
      refreshSkills();
      $('notice').textContent = 'Skill 配置已更新，请核对后再发送。';
      return;
    }
    const workspaceId = FashAccountStore.current().id;
    const last = chat?.messages.at(-1);
    const request = last?.clarification && chat.skillId === skillId ? question + ' ' + last.clarification : question;
    const args = [skill, request, previous, product, images];
    const plan = runtime.plan(...args);
    const checkBudget = () => {
      const member = FashAccountStore.current().members.find(m => m.id === FashAccountStore.SELF);
      if (plan.estimate > FashAccountStore.balance(workspaceId)) return '积分不足';
      if (member.quota != null && FashAccountStore.usage(workspaceId, member.id) + plan.estimate > member.quota) return '成员额度不足';
      return '';
    };
    const transcript = [{...user, skillId}];
    let issue = plan.error || checkBudget();
    if (!issue && plan.estimate) {
      closeBoard();
      const snapshot = JSON.stringify(runtime.config());
      const approval = await approve(plan, user, skill);
      if (approval.choice !== 'accept' || snapshot !== JSON.stringify(runtime.config()) ||
          workspaceId !== FashAccountStore.current().id || skillId !== skill.id) {
        lock(false);
        renderChat();
        $('notice').textContent = approval.choice === 'accept' ? '配置或账户已变化，请重新确认报价。'
          : approval.choice === 'edit' ? '请调整需求后重新发送。' : plan.supplement ? '已保留原结果，未追加扣点。' : '已取消，未扣点。';
        input.focus();
        return;
      }
      transcript.push({role:'assistant', text: approval.text + '\n已确认'});
      if(!await progress() || snapshot!==JSON.stringify(runtime.config()) || workspaceId!==FashAccountStore.current().id){
        lock(false);renderChat();$('notice').textContent='研究已停止或配置变化，未扣点。';return;
      }
      issue = checkBudget();
    }
    const run = issue ? {...plan, status: issue, cost: 0, points: 0, tools: []} : runtime.execute(...args);
    for(const reply of run.replies||[]){
      if(reply.publicSource && (conditions.low||conditions.high)){
        const before=reply.offers.length;
        reply.offers=reply.offers.filter(o=>{
          if(!o.priceLabel?.startsWith('US$'))return false;
          const price=Number(o.priceLabel.slice(3));
          return price>=Number(conditions.low||0)&&price<=Number(conditions.high||Infinity);
        });
        if(before!==reply.offers.length)reply.text='按美元售价筛选，保留 '+reply.offers.length+' 件可核实报价的样本。';
      }
      if(reply.summary && conditions.sales)reply.text+=' 月销量未知，候选仅供核实，未确认达到销量门槛。';
      if(reply.summary && conditions.notes)reply.text+=' 经营偏好待核实。';
    }
    const entry = runtime.entry(skill, run, false);
    const replies = run.replies;
    if (issue) {
      entry.status = issue;
      entry.tools = [];
      entry.capabilities = [];
      entry.cost = 0;
      entry.points = 0;
      try { FashAccountStore.recordAgent(entry); }
      finally {
        lock(false);
        renderChat();
        $('notice').textContent = entry.status + '，本次未扣点。';
      }
      return;
    }
    if (!previous && run.reason === '需要补充检索条件' && /预算|元以内|库存|上架|起订|销量|亚马逊|amazon|淘宝|京东|联网/i.test(request)) {
      replies.at(-1).clarification = request.slice(0, 2000);
    }
    replies.at(-1).billing = entry;
    const next = {
      id: chat?.id || crypto.randomUUID(),
      title: chat?.title || (question || product?.name || images.find(i => i.content != null)?.name || '图片参考').slice(0, 60),
      updatedAt: Date.now(),
      skillId,
      messages: [...(chat?.messages || []), ...transcript, ...replies]
    };
    try {
      await storage('readwrite', (store) => store.put(next));
      try {
        FashAccountStore.recordAgent(entry);
      } catch (error) {
        await storage('readwrite', store => chat ? store.put(chat) : store.delete(next.id));
        throw error;
      }
      chat = next;
      inConversation = true;
      resetDraft();
      renderChat();
      const batch=replies.findLast(m=>m.summary);
      const analysis = replies.some(m => m.analysisMode && m.analysisSource);
      const result = batch || (analysis && previous);
      const research = analysis || /研究|对比|比较|分析|市场|深度|选品|竞品|趋势|评估|哪款更/.test(question);
      if (research && result?.offers?.length) study(result);
    } catch {
      renderChat();
      $('notice').textContent = '对话保存失败，输入已保留，请重试。';
    } finally {
      lock(false);
      if(board.hidden || innerWidth>1100)$('question').focus();
    }
  };

  $('question').onkeydown = (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (!menu.hidden && ['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'Escape') hideMentions();
      else if (event.key === 'Enter') menu.children[activeIndex].click();
      else highlight(activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      $('composer').requestSubmit();
    }
  };

  function showGallery(visible) {
    $('gallery').hidden = !visible;
    $('conversation').hidden = visible;
    $('chatComposer').hidden = visible;
    $('openLibrary').setAttribute('aria-pressed', String(visible));
    if (visible) {closeBoard();$('goBack').focus();}
  }

  function closeGallery() {
    if (location.hash === '#skills') history.replaceState(null, '', location.href.split('#')[0]);
    showGallery(false);
  }

  $('openLibrary').onclick = () => { location.hash = 'skills'; };
  window.addEventListener('hashchange', () => {
    if (location.hash === '#skills') showGallery(true);
    else renderChat();
  });
  $('goBack').onclick = () => {
    closeGallery();
    $('question').focus();
  };

  function galleryCard(skill) {
    const button = skillCard(skill, true);
    button.prepend(SkillCover.render(skill));
    const installed = isInstalled(skill);
    button.append(element('small', installed ? '已安装' : '安装', installed ? 'installed' : 'install'));
    if (!installed) {
      button.setAttribute('aria-label', '安装 ' + skill.name);
      button.onclick = () => {
        try {
          runtime.assign([FashAccountStore.SELF], skill.id, true, '用户安装');
          renderSkills();
          $('installStatus').textContent = skill.name + ' 已安装，可点击卡片使用。';
        } catch {
          $('installStatus').textContent = '安装失败，请检查浏览器存储权限。';
        }
      };
    }
    return button;
  }

  function skillCard(skill, gallery = false) {
    const button = element('button', null, 'skill-card');
    button.type = 'button';
    if (!gallery && skill.coverId) button.append(SkillCover.render(skill));
    button.append(element('strong', skill.name), element('span', skill.detail));
    button.onclick = () => {
      if (busy) return;
      skillId = skill.id;
      inConversation = true;
      if ($('skillDialog').open) $('skillDialog').close();
      renderChat();
      $('question').focus();
    };
    return button;
  }

  const isInstalled = skill => skill.enabled && runtime.installed(skill, FashAccountStore.SELF);
  function refreshSkills() {
    skills = runtime.config().skills;
    if (!skills.some(skill => skill.id === skillId && isInstalled(skill))) skillId = 'auto';
    renderSkills();
    if (location.hash !== '#skills') renderChat();
  }

  function renderCategoryList(id, items, categories, makeCard) {
    const tabs = $(id+'Tabs'), grid = $(id);
    const visible = new Set(items.map(s => s.categoryId));
    const choices = [{id:'', name:'全部'}, ...categories.filter(c => visible.has(c.id))];
    function select(categoryId) {
      tabs.dataset.active = categoryId;
      for (const btn of tabs.children) btn.setAttribute('aria-pressed', String(btn.dataset.id === categoryId));
      const matches = items.filter(s => !categoryId || s.categoryId === categoryId);
      grid.replaceChildren(...matches.map(makeCard));
      if (!matches.length) grid.append(element('p','暂无可用 Skill','message-label'));
    }
    tabs.replaceChildren(...choices.map(c => {
      const btn = element('button',c.name);
      btn.type = 'button';
      btn.dataset.id = c.id;
      btn.onclick = () => select(c.id);
      return btn;
    }));
    select(choices.some(c => c.id === tabs.dataset.active) ? tabs.dataset.active : '');
  }
  function renderSkills() {
    const available = skills.filter(isInstalled);
    const {categories} = runtime.config();
    renderCategoryList('galleryCards',skills.filter(skill => skill.enabled && skill.id !== 'auto'),categories,galleryCard);
    renderCategoryList('homeSkills',available.filter(s => s.id !== 'auto'),categories,s => skillCard(s));
    renderCategoryList('dialogSkills',available,categories,s => skillCard(s));
    if (!$('mentions').hidden) updateMentions();
  }

  const input = $('question');
  const menu = $('mentions');
  let activeIndex = 0;
  function hideMentions() {
    menu.hidden = true;
    input.removeAttribute('aria-activedescendant');
  }

  function highlight(index) {
    activeIndex = (index + menu.children.length) % menu.children.length;
    Array.from(menu.children).forEach((option, i) => option.setAttribute('aria-selected', String(i === activeIndex)));
    const active = menu.children[activeIndex];
    input.setAttribute('aria-activedescendant', active.id);
    active.scrollIntoView({ block: 'nearest' });
  }

  function updateMentions() {
    const end = input.selectionStart;
    const match = input.value.slice(0, end).match(/[@＠]([^@＠\n]*)$/);
    if (!match || document.activeElement !== input) return hideMentions();
    const term = match[1].trim().toLowerCase();
    const matches = skills.filter((skill) => isInstalled(skill) && skill.name.toLowerCase().includes(term));
    if (!matches.length) return hideMentions();
    menu.replaceChildren(...matches.map((skill) => {
      const option = element('button', skill.name);
      option.type = 'button';
      option.id = 'mention-' + skill.id;
      option.setAttribute('role', 'option');
      option.onmousedown = (event) => event.preventDefault();
      option.onclick = () => {
        input.setRangeText('', end - match[0].length, end, 'end');
        skillId = skill.id;
        renderChat();
        hideMentions();
        input.focus();
      };
      return option;
    }));
    menu.hidden = false;
    highlight(0);
  }

  input.oninput = input.onclick = updateMentions;
  input.onblur = () => setTimeout(() => {
    if (!menu.contains(document.activeElement)) hideMentions();
  }, 100);
  window.addEventListener('storage', (event) => {
    if (!event.key || [runtime.key, FashAccountStore.KEY].includes(event.key)) refreshSkills();
  });
  renderSkills();
  $('chooseSkill').onclick = () => $('skillDialog').showModal();

  function readImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, src: reader.result });
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  $('upload').onclick = () => $('files').click();
  $('files').onchange = async () => {
    const files = Array.from($('files').files);
    $('files').value = '';
    if (!files.length || busy) return;
    const doc = files.find(file => /\.(csv|txt)$/i.test(file.name));
    if (doc || images.some(i => i.content != null)) {
      if (!doc || product || images.length || files.length !== 1 || !doc.size || doc.size > 1024 * 1024) {
        $('notice').textContent = '请单独选择一个非空 TXT 或 CSV 文件，最大 1 MB。';
        return;
      }
      lock(true);
      try {
        const content = new TextDecoder('utf-8',{fatal:true}).decode(await doc.arrayBuffer());
        images.push({name:doc.name,content});
        $('notice').textContent = '仅本地预览，文件会随对话保存在本机。';
      } catch { $('notice').textContent = '请使用 UTF-8 编码的文本。'; }
      finally { lock(false); }
      return;
    }
    if (images.length + files.length > 4 || files.some((file) =>
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024 || !file.size)) {
      $('notice').textContent = '最多添加 4 张 JPG、PNG 或 WebP 图片，单张不超过 10 MB。';
      return;
    }
    lock(true);
    try {
      images.push(...await Promise.all(files.map(readImage)));
      $('notice').textContent = '';
    } catch {
      $('notice').textContent = '图片读取失败，请重新选择。';
    } finally {
      lock(false);
    }
  };

  function renderProducts() {
    let products;
    try {
      const stored = JSON.parse(localStorage.getItem('fashmaker-prototype-products') || 'null');
      products = Array.isArray(stored) ? stored : window.FashDemoCatalog.samples;
    } catch {
      products = window.FashDemoCatalog.samples;
    }
    const term = $('productSearch').value.trim().toLowerCase();
    const options = products.filter((item) => item.id && String(item.name).toLowerCase().includes(term)).map((item) => {
      const option = element('button', null, 'option');
      option.type = 'button';
      const label = element('span', item.name);
      if (item.desc) label.append(element('small', item.desc));
      option.append(label);
      option.onclick = () => {
        product = { productId: item.id, name: item.name, description: item.desc, sellingPoints: item.usp, image: item.assets?.[0] || item.img };
        $('productDialog').close();
        renderDraft();
      };
      return option;
    });
    $('productList').replaceChildren(...(options.length ? options : [element('p', '没有匹配的商品')]));
  }

  $('chooseProduct').onclick = () => {
    if (images.some(i => i.content != null)) { $('notice').textContent = '请先移除文本文件。'; return; }
    $('productSearch').value = '';
    renderProducts();
    $('productDialog').showModal();
  };
  $('productSearch').oninput = renderProducts;
  $('newChat').onclick = () => {
    chat = null;
    skillId = 'auto';
    inConversation = false;
    resetDraft();
    renderChat();
    $('question').focus();
  };

  $('historyBtn').onclick = async () => {
    if (busy) return;
    const dialog = $('historyDialog');
    const list = $('historyList');
    list.replaceChildren(element('p', '正在读取…'));
    dialog.showModal();
    try {
      const chats = await storage('readonly', (store) => store.getAll());
      const options = chats.sort((a, b) => b.updatedAt - a.updatedAt).map((item) => {
        const option = element('button', null, 'option');
        option.type = 'button';
        const label = element('span', item.title);
        label.append(element('small', new Date(item.updatedAt).toLocaleString('zh-CN')));
        option.append(label);
        option.onclick = () => {
          closeBoard();chat = item;
          inConversation = true;
          skillId = skills.some((skill) => skill.id === item.skillId && isInstalled(skill)) ? item.skillId : 'auto';
          resetDraft();
          renderChat();
          dialog.close();
          $('question').focus();
        };
        return option;
      });
      list.replaceChildren(...(options.length ? options : [element('p', '还没有历史对话')]));
    } catch {
      list.replaceChildren(element('p', '历史读取失败，请关闭后重试。'));
    }
  };

  document.querySelectorAll('[data-close]').forEach((button) => {
    button.onclick = () => button.closest('dialog').close();
  });
  const startOnSkills = location.hash === '#skills';
  if (startOnSkills) showGallery(true);
  else renderChat();
})();
