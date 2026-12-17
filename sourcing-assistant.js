(() => {
  const $ = (id) => document.getElementById(id);
  const catalog = [
    { key: '针织上衣', aliases: /针织|针织衫/, items: [
      ['轻薄圆领针织衫', 28, 20, '先核对浅色透度与洗后变形'],
      ['坑条通勤针织衫', 36, 10, '先核对尺码偏差与色差'],
      ['细针短袖针织衫', 43, 5, '适合少量拿样，先核对混批规则']
    ] },
    { key: '通勤背包', aliases: /背包|双肩包/, items: [
      ['轻量多隔层背包', 32, 20, '先测试拉链和肩带承重'],
      ['防泼水通勤背包', 46, 10, '向供应商确认防泼水测试条件'],
      ['大容量电脑双肩包', 58, 30, '确认电脑夹层适配尺寸']
    ] },
    { key: '随行保温杯', aliases: /保温杯|随行杯/, items: [
      ['便携不锈钢保温杯', 18.5, 30, '先核对食品接触材料和检测文件'],
      ['单手开盖随行杯', 24, 10, '先做倒置防漏测试'],
      ['大容量双层保温杯', 31, 5, '确认杯盖配件补货与保温时间']
    ] }
  ];
  const demoDisplay = new Map([
    ['轻薄圆领针织衫', ['售 1.2万+ 件', '100+ 人加购', '示例针织供应商 A', '在售', 840, 12000]],
    ['坑条通勤针织衫', ['售 3800+ 件', '50+ 人加购', '示例针织供应商 B', '在售', 240, 3800]],
    ['细针短袖针织衫', ['售 960+ 件', '', '示例针织供应商 C', '已下架', null, 960]],
    ['轻量多隔层背包', ['售 5200+ 件', '100+ 人加购', '示例箱包供应商 A', '在售', 1500, 5200]],
    ['防泼水通勤背包', ['售 1800+ 件', '', '示例箱包供应商 B', '在售', 0, 1800]],
    ['大容量电脑双肩包', ['售 720+ 件', '', '示例箱包供应商 C', null, null, 720]],
    ['便携不锈钢保温杯', ['售 8400+ 件', '100+ 人加购', '示例杯具供应商 A', '在售', 960, 8400]],
    ['单手开盖随行杯', ['售 2200+ 件', '', '示例杯具供应商 B', '在售', 480, 2200]],
    ['大容量双层保温杯', ['售 680+ 件', '', '示例杯具供应商 C', '已下架', null, 680]]
  ]);
  const skills = [
    { id: 'auto', name: '选品助手', detail: '描述你的采购需求，由助手识别找货或分析意图。', example: '找 40 元以内的针织上衣' },
    { id: 'sourcing', name: '1688 找货', detail: '按品类、预算、起订量和库存筛选候选货源。', example: '找 40 元以内的针织上衣' },
    { id: 'product', name: '商品分析', detail: '查看一款商品的报价、库存、起订量和拿样事项。', example: '分析第一个商品' },
    { id: 'competitor', name: '竞品分析', detail: '对比候选的上架状态、价格、库存与销量。', example: '分析通勤背包的竞品差异' },
    { id: 'data', name: '数据分析', detail: '统计候选的报价区间、均价、库存和销量。', example: '分析通勤背包的价格、库存和销量数据' },
    { id: 'quote', name: '低价筛选', detail: '按单价从低到高排列，核对对应起订量。', example: '通勤背包' },
    { id: 'trial', name: '小单试采', detail: '按起订量筛选可试单的在售商品。', example: '通勤背包' },
    { id: 'cost', name: '首批货款', detail: '按起订量估算各款首批货款，比较资金占用。', example: '通勤背包' },
    { id: 'supply', name: '库存核查', detail: '核查库存能否满足起订量，标出缺货和未知项。', example: '通勤背包' },
    { id: 'volume', name: '销量排行', detail: '按展示销量下限排序，查看各款销售表现。', example: '通勤背包' },
    { id: 'sample', name: '拿样检查', detail: '针对每款商品列出打样前需要核实的事项。', example: '通勤背包' },
    { id: 'supplier', optional: true, name: '供应商对照', detail: '按货源列出供应商和起订条件。', example: '通勤背包' },
    { id: 'shortage', optional: true, name: '补货缺口', detail: '计算现有库存距离起订量还差多少件。', example: '通勤背包' }
  ];
  let skillId = 'auto';
  let inConversation = false;
  let chat = null;
  let images = [];
  let product = null;
  let busy = false;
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
    for (const id of ['send', 'upload', 'chooseProduct', 'newChat', 'historyBtn', 'question', 'chooseSkill', 'openLibrary']) {
      $(id).disabled = value;
    }
    renderDraft();
  }

  function analyze(question, selected, attachments, previous) {
    const match = /上架|下架|库存|销量|销售|预算|单价|元以内|元以下|起订|首单|低价|最便宜|价格优先|小批量|试单|这些|这款|刚才|继续|上面/.test(question)
      && !/^(?:帮我)?(?:找|搜|换)/.test(question)
      ? catalog.find(({ key }) => key === previous?.category)
      : null;
    const category = catalog.find(({ aliases }) => aliases.test(selected?.name || ''));
    const group = catalog.find(({ aliases }) => aliases.test(question)) || (selected ? category : match);
    if (!group) {
      const text = selected
        ? `已引用「${selected.name}」。可以根据商品信息梳理采购条件：先确认核心卖点和规格，再询价、核对起订量及到货成本。当前示例库还没有该品类的货源。`
        : attachments.length
          ? '已收到参考图。当前演示只保存图片附件，请补充商品名称或关键词来筛选示例货源。'
          : '当前示例库支持针织上衣、通勤背包和保温杯。可以输入其中一个品类，并补充预算或起订要求。';
      return { role: 'assistant', text, offers: [] };
    }
    const continuing = group.key === previous?.category;
    const price = question.match(/(?:预算|单价)\s*[¥￥]?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*元\s*(?:以内|以下|封顶)/);
    const minimum = question.match(/(?:起订(?:量)?|首单)\s*(\d+)\s*件|(\d+)\s*件\s*(?:以内|以下)/);
    const maxPrice = price ? Number(price[1] || price[2]) : continuing ? previous.maxPrice : null;
    const maxMoq = minimum ? Number(minimum[1] || minimum[2]) : continuing ? previous.maxMoq : null;
    const listedOnly = /包含下架|不限上架状态/.test(question) ? false
      : /只看在售|只看上架|仅看在售|只要在售/.test(question) || Boolean(continuing && previous.listedOnly);
    const stockLimit = question.match(/(?:库存至少|库存不少于|至少有)\s*(\d+)\s*件/);
    const minStock = stockLimit ? Number(stockLimit[1]) : continuing ? previous.minStock : null;
    const sort = /库存优先|库存最多|大量备货/.test(question) ? 'stock'
      : /销量优先|销量最高|卖得最好/.test(question) ? 'sales'
      : /低价|最便宜|价格优先/.test(question) ? 'price'
      : /起订优先|起订量优先|小批量|试单/.test(question) ? 'moq'
      : continuing ? previous.sort : 'moq';
    const image = window.FashDemoCatalog.samples.find((item) => group.aliases.test(item.name))?.img;
    const offers = group.items.map(([name, price, moq, risk]) => {
      const [salesLabel, activityLabel, supplier, listingStatus, stock, salesFloor] = demoDisplay.get(name);
      return { name, price, moq, risk, image, imageIsIllustrative: true, priceLabel: `¥${price}`, salesLabel, activityLabel, supplier, listingStatus, stock, salesFloor };
    })
      .filter((item) => (maxPrice == null || item.price <= maxPrice) && (maxMoq == null || item.moq <= maxMoq)
        && (!listedOnly || item.listingStatus === '在售')
        && (minStock == null || (Number.isFinite(item.stock) && item.stock >= minStock)))
      .sort((a, b) => {
        if (sort === 'stock') return (b.stock ?? -1) - (a.stock ?? -1);
        if (sort === 'sales') return b.salesFloor - a.salesFloor;
        return sort === 'price' ? a.price - b.price : a.moq - b.moq;
      });
    const criteria = [maxPrice != null && `单价 ≤ ¥${maxPrice}`, maxMoq != null && `起订 ≤ ${maxMoq} 件`, listedOnly && '仅在售', minStock != null && `库存 ≥ ${minStock} 件`].filter(Boolean);
    const first = offers.find((item) => item.listingStatus === '在售' && item.stock >= item.moq);
    const priorities = { price: '低单价', moq: '低起订量', stock: '库存深度', sales: '展示销量下限' };
    const summary = `${group.key}${criteria.length ? ' · ' + criteria.join(' · ') : ''} · ${offers.length} 条示例货源`;
    const text = first
      ? `在已上架且示例库存满足起订量的候选中，按${priorities[sort]}可优先了解「${first.name}」。按示例单价和起订量估算，首批货款 ¥${Number((first.price * first.moq).toFixed(2))}。报价、运费、交期和混批条件需另行核实。`
      : offers.length
        ? '当前候选中暂无已确认上架且库存满足起订量的商品，建议先核实可下单状态和可用库存。'
        : '当前筛选条件下没有匹配的示例货源。可放宽预算、起订量、库存或上架条件后再试。';
    return { role: 'assistant', text, summary, offers, category: group.key, maxPrice, maxMoq, listedOnly, minStock, sort };
  }

  const analysisActions = [
    ['商品分析', '分析第一个商品'],
    ['竞品分析', '分析这批商品的竞品差异'],
    ['数据分析', '分析这批商品的价格、库存和销量数据']
  ];

  function analyzeResults(question, source, selectedMode) {
    const mode = selectedMode || ( /竞品/.test(question) ? '竞品分析'
      : /数据分析|统计|均价|平均价|价格分布|分析.*数据/.test(question) ? '数据分析'
      : (/商品分析|分析第|分析这个|分析这款|分析单品/.test(question)
        || (question.includes('分析') && source?.offers.some((item) => question.includes(item.name)))) ? '商品分析' : null);
    if (!mode) return null;
    const base = { role: 'assistant', analysisMode: mode, analysisSource: source?.summary };
    const offers = source?.offers || [];
    if (!offers.length) return { ...base, text: '当前没有可分析的货源。请先搜索商品，拿到结果后可以直接追问。' };
    const money = (value) => `¥${value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
    const price = (item) => item.priceLabel || (Number.isFinite(item.price) ? money(item.price) : '来源未提供');
    const stock = (item) => Number.isFinite(item.stock) ? `${item.stock.toLocaleString('zh-CN')} 件` : '来源未提供';
    const available = (item) => item.listingStatus === '在售' && Number.isFinite(item.stock)
      && Number.isFinite(item.moq) && item.stock >= item.moq;
    const reports = {
      低价筛选: { value: (item) => item.price, label: (item) => `${price(item)} · ${item.moq} 件起订` },
      小单试采: { value: (item) => available(item) ? item.moq : null, label: (item) => `${item.moq} 件起订 · 库存 ${stock(item)}` },
      首批货款: {
        value: (item) => Number.isFinite(item.price) && Number.isFinite(item.moq) ? item.price * item.moq : null,
        label: (item) => `${price(item)} × ${item.moq} 件，估算 ${money(item.price * item.moq)}（未计运费）`
      },
      库存核查: {
        label: (item) => `${item.listingStatus || '状态未知'} · 库存 ${stock(item)} · ${available(item) ? '满足起订' : '需核实可下单数量'}`
      },
      销量排行: { value: (item) => Number.isFinite(item.salesFloor) ? -item.salesFloor : null, label: (item) => `展示销量下限 ${item.salesFloor} 件` },
      供应商对照: { label: (item) => `${item.supplier || '供应商未知'} · ${item.moq ?? '未知'} 件起订` },
      补货缺口: { label: (item) => Number.isFinite(item.stock) && Number.isFinite(item.moq)
        ? `起订缺口 ${Math.max(0, item.moq - item.stock)} 件` : '库存或起订量未知' },
      拿样检查: { label: (item) => item.risk || '请核对规格与样品' }
    };
    const report = reports[mode];
    if (report) {
      const rows = report.value
        ? offers.filter((item) => Number.isFinite(report.value(item))).sort((a, b) => report.value(a) - report.value(b))
        : offers;
      const lines = rows.map((item) => `${item.name} · ${report.label(item)}`);
      return { ...base, text: lines.join('\n') || '本批暂无符合条件的候选，请核实来源数据或调整筛选条件。' };
    }
    if (mode === '商品分析') {
      const ordinal = question.match(/第\s*(\d+|[一二三])\s*(?:个|件|款|条)/);
      const index = ordinal ? (Number(ordinal[1]) || '一二三'.indexOf(ordinal[1]) + 1) - 1 : -1;
      const item = ordinal ? offers[index] : offers.find((offer) => question.includes(offer.name))
        || (offers.length === 1 ? offers[0] : null);
      if (!item) return { ...base, text: `请指定要分析的商品，例如「分析第一个商品」，或输入商品名称。当前有 ${offers.length} 条货源。` };
      const viable = item.listingStatus === '在售' && Number.isFinite(item.moq) && item.stock >= item.moq;
      return { ...base, text: [
        item.name,
        `上架：${item.listingStatus || '来源未提供'} · 价格：${price(item)} · 库存：${stock(item)} · 销量：${item.salesLabel || '来源未提供'}`,
        viable ? `库存满足 ${item.moq} 件起订量，可进一步询价或拿样。` : '请先确认可下单状态和可用库存。',
        item.risk
      ].filter(Boolean).join('\n') };
    }
    if (mode === '竞品分析') {
      if (offers.length < 2) return { ...base, text: '当前只有一条货源。请扩大检索范围，获取至少两条候选后再分析竞品差异。' };
      return { ...base, text: [
        ...offers.map((item) => `${item.name} · ${price(item)} · ${item.listingStatus || '上架状态未知'} · 库存 ${stock(item)} · ${item.salesLabel || '销量未知'}`),
        source.text
      ].join('\n') };
    }
    const prices = offers.map((item) => item.price).filter(Number.isFinite);
    const stocked = offers.filter((item) => Number.isFinite(item.stock));
    const sold = offers.filter((item) => Number.isFinite(item.salesFloor));
    const listed = offers.filter((item) => item.listingStatus === '在售').length;
    return { ...base, text: [
      `样本 ${offers.length} 条，确认在售 ${listed} 条。`,
      prices.length ? `报价区间 ${money(Math.min(...prices))}–${money(Math.max(...prices))}，算术均价 ${money(prices.reduce((total, value) => total + value, 0) / prices.length)}（${prices.length}/${offers.length} 条有可比较报价）。` : '来源未提供可比较报价。',
      stocked.length ? `${stocked.length} 条来源提供库存，其中 ${stocked.filter((item) => item.stock === 0).length} 条库存为 0，${offers.length - stocked.length} 条库存未知。` : '来源未提供库存。',
      sold.length ? `展示销量下限合计 ${sold.reduce((total, item) => total + item.salesFloor, 0).toLocaleString('zh-CN')} 件（${sold.length}/${offers.length} 条）。数据仅覆盖本轮示例商品。` : '来源未提供可汇总的销量数据。'
    ].join('\n') };
  }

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

  function renderChat() {
    closeGallery();
    const skill = skills.find((item) => item.id === skillId);
    $('welcome').hidden = inConversation;
    hideMentions();
    $('chooseSkill').textContent = `${skill.name} ▾`;
    const destination = $(inConversation ? 'chatComposer' : 'homeComposer');
    if ($('composer').parentElement !== destination) destination.append($('composer'));
    const intro = $('chatIntro');
    intro.hidden = !inConversation || Boolean(chat);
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
      if (message.text && !message.summary) node.append(element('p', message.text));
      if (message.summary) {
        node.append(element('strong', message.summary));
        if (message.offers.length) node.append(renderOffers(message.offers), renderComparison(message.offers));
        node.append(element('p', message.text));
      }
      if (message.images?.length || message.product) {
        const attachments = element('div', null, 'attachments');
        if (message.product) attachments.append(attachment(`商品库 · ${message.product.name}`, message.product.image));
        for (const image of message.images) attachments.append(attachment(image.name, image.src));
        node.append(attachments);
      }
      return node;
    }));
    const latest = chat?.messages.findLast((message) => message.summary);
    $('analysisActions').replaceChildren(...(latest?.offers.length ? analysisActions.map(([label, prompt]) => {
      const button = element('button', label);
      button.type = 'button';
      button.onclick = () => {
        if (busy) return;
        if ($('question').value.trim()) return $('question').focus();
        skillId = skills.find((skill) => skill.name === label).id;
        renderChat();
        $('question').value = prompt;
        $('question').focus();
      };
      return button;
    }) : []));
    $('conversation').scrollTop = $('conversation').scrollHeight;
  }

  function resetDraft() {
    images = [];
    product = null;
    $('question').value = '';
    $('notice').textContent = '';
    renderDraft();
  }

  $('composer').onsubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    let question = $('question').value.trim();
    const mention = skills.find((skill) => isInstalled(skill) &&
      ['@', '＠'].some((prefix) => question.startsWith(prefix + skill.name)));
    if (mention) {
      skillId = mention.id;
      question = question.slice(mention.name.length + 1).trim();
      input.value = question;
      renderChat();
    }
    if (!question && !images.length && !product) {
      $('notice').textContent = '请输入选品需求或添加附件。';
      return;
    }
    lock(true);
    const user = { role: 'user', text: question, images, product };
    const previous = chat?.messages.findLast((message) => message.summary);
    const refersToNewCategory = catalog.some(({ key, aliases }) => key !== previous?.category && aliases.test(question));
    const selectedMode = skills.find((skill) => skill.id === skillId).name;
    const specialized = !['auto', 'sourcing'].includes(skillId);
    const updatesFilters = /预算|元以内|元以下|起订|库存至少|库存不少于|只看在售|只看上架/.test(question);
    const canReuse = !product && !images.length && !refersToNewCategory && !updatesFilters;
    const followUp = canReuse && skillId !== 'sourcing'
      && analyzeResults(question, previous, specialized ? selectedMode : undefined);
    const replies = followUp ? [followUp] : [analyze(question, product, images, previous)];
    const result = replies[0];
    if (!followUp && result.offers.length && skillId !== 'sourcing') {
      const analysis = analyzeResults(question, result, specialized ? selectedMode : undefined);
      if (analysis) replies.push(analysis);
    }
    const next = {
      id: chat?.id || crypto.randomUUID(),
      title: chat?.title || (question || product?.name || '图片参考').slice(0, 60),
      updatedAt: Date.now(),
      skillId,
      messages: [...(chat?.messages || []), { ...user, skillId }, ...replies]
    };
    try {
      await storage('readwrite', (store) => store.put(next));
      chat = next;
      inConversation = true;
      resetDraft();
      renderChat();
    } catch {
      $('notice').textContent = '对话保存失败，输入已保留，请重试。';
    } finally {
      lock(false);
      $('question').focus();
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

  const covers = {
    sourcing: ['按预算筛货', '采购条件', '单价 ≤ ¥40', '起订 ≤ 20 件', '输入需求 → 筛货 → 比价'],
    product: ['适合拿样吗？', '单品档案', '单价 ¥32', '库存 1,500 件', '选商品 → 看库存 → 核对风险'],
    competitor: ['哪款更有优势？', '同类报价', '轻量背包 ¥32', '通勤背包 ¥46', '比较报价 → 核对销量 → 选款'],
    data: ['看懂价格分布', '样本概览', '均价 ¥45.33', '在售 2 / 3', '汇总样本 → 统计 → 解读'],
    quote: ['哪款报价低？', '报价排序', '¥32 / 件', '20 件起订', '核价 → 排序 → 看起订'],
    trial: ['小批量试单', '起订门槛', '10 件起订', '核对库存', '查在售 → 看起订 → 试采'],
    cost: ['首单要多少钱？', '货款估算', '¥32 × 20 件', '合计 ¥640', '核价 → 算货款 → 比成本'],
    supply: ['库存够下单吗？', '库存核对', '可用 1,500 件', '起订 20 件', '看库存 → 比起订 → 核缺口'],
    volume: ['哪些款卖得多？', '销量下限', '背包 5,200 件', '杯具 2,200 件', '读销量 → 排序 → 看热度'],
    supplier: ['谁在供货？', '供应商对照', '供应商 A', '起订 20 件', '看货源 → 查供应商 → 核起订'],
    shortage: ['还差多少件？', '库存缺口', '库存 0 件', '起订 10 件', '查库存 → 看起订 → 算缺口'],
    sample: ['拿样要查什么？', '检查清单', '拉链顺滑度', '肩带承重', '看款式 → 查风险 → 验样']
  };

  function showGallery(visible) {
    $('gallery').hidden = !visible;
    $('conversation').hidden = visible;
    $('chatComposer').hidden = visible;
    $('openLibrary').setAttribute('aria-pressed', String(visible));
    if (visible) $('goBack').focus();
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
    const button = skillCard(skill);
    const [headline, title, first, second, steps] = covers[skill.id];
    const cover = element('div', null, 'cover cover-' + skill.id);
    cover.setAttribute('aria-hidden', 'true');
    const sample = element('div', null, 'sample');
    sample.append(element('b', title), element('div', first), element('div', second));
    cover.append(element('b', headline), sample, element('div', steps, 'steps'));
    button.prepend(cover);
    const installed = isInstalled(skill);
    button.append(element('small', installed ? '已安装' : '安装', installed ? 'installed' : 'install'));
    if (!installed) {
      button.setAttribute('aria-label', '安装 ' + skill.name);
      button.onclick = () => {
        try {
          localStorage.setItem(installKey + skill.id, '1');
          renderSkills();
          $('installStatus').textContent = skill.name + ' 已安装，可点击卡片使用。';
        } catch {
          $('installStatus').textContent = '安装失败，请检查浏览器存储权限。';
        }
      };
    }
    return button;
  }

  function skillCard(skill) {
    const button = element('button', null, 'skill-card');
    button.type = 'button';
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

  const installKey = 'fashmaker-sourcing-installed:';
  function isInstalled(skill) {
    if (!skill.optional) return true;
    try {
      return localStorage.getItem(installKey + skill.id) === '1';
    } catch {
      return false;
    }
  }

  function renderSkills() {
    const available = skills.filter(isInstalled);
    $('galleryCards').replaceChildren(...skills.filter(({ id }) => id !== 'auto').map(galleryCard));
    $('homeSkills').replaceChildren(...available.filter(({ id }) => id !== 'auto').map(skillCard));
    $('dialogSkills').replaceChildren(...available.map(skillCard));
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
    if (!event.key || event.key.startsWith(installKey)) renderSkills();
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
          chat = item;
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
