window.SkillCover = (() => {
  const covers = {
    auto: ['想找什么货？', '选品助手', '描述采购需求', '自动选择任务', '识别需求 → 找货 → 分析'],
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

  let database;
  function store(action, key, blob) {
    database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('fashmaker-skill-covers', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('covers');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return database.then(db => new Promise((resolve, reject) => {
      const tx = db.transaction('covers', action === 'get' ? 'readonly' : 'readwrite');
      const covers = tx.objectStore('covers');
      const request = action === 'put' ? covers.put(blob, key) : covers[action](key);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    }));
  }
  function template(engine) {
    const [headline, title, first, second, steps] = covers[engine] || covers.sourcing;
    const node = document.createElement('div');
    node.className = 'cover cover-' + engine;
    node.setAttribute('aria-hidden','true');
    node.innerHTML = `<b>${headline}</b><div class="sample"><b>${title}</b><div>${first}</div><div>${second}</div></div><div class="steps">${steps}</div>`;
    return node;
  }
  function render(skill, draft) {
    if (!draft && !skill.coverId) return template(skill.engine);
    const image = new Image();
    image.className = 'cover cover-' + skill.engine;
    image.alt = '';
    const fallback = () => image.replaceWith(template(skill.engine));
    const show = blob => {
      if (!blob) return fallback();
      const url = URL.createObjectURL(blob);
      image.onload = () => URL.revokeObjectURL(url);
      image.onerror = () => { URL.revokeObjectURL(url); fallback(); };
      image.src = url;
    };
    if (draft) show(draft);
    else store('get',skill.coverId).then(show).catch(fallback);
    return image;
  }
  return {render, read: key => store('get',key), save: (key,file) => store('put',key,file), remove: key => store('delete',key)};
})();
