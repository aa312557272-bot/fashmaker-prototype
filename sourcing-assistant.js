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

  function renderChat() {
    closeGallery();
    const skill = skills.find((item) => item.id === skillId);
    $('pointQuote').textContent = `成功出结果 ${skill.points} 点 / 次 · ${FashAccountStore.current().name}余额 ${FashAccountStore.balance()} 点`;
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
      if (message.billing) node.append(element('small', `本轮 · ${message.billing.name} · ${message.billing.points} 点`, 'message-label'));
      return node;
    }));
    const latest = chat?.messages.findLast((message) => message.summary);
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
    const mention = [...skills].sort((a,b) => b.name.length - a.name.length).find((skill) => isInstalled(skill) &&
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
    const skill = runtime.config().skills.find(item => item.id === skillId);
    if (!skill || !isInstalled(skill) || skill.points !== skills.find(item => item.id === skillId)?.points) {
      lock(false);
      refreshSkills();
      $('notice').textContent = 'Skill 配置已更新，请核对后再发送。';
      return;
    }
    const run = runtime.execute(skill, question, previous, product, images);
    const entry = runtime.entry(skill, run, false);
    const replies = run.replies;
    const member = FashAccountStore.current().members.find(m => m.id === FashAccountStore.SELF);
    const quotaExceeded = member.quota != null && FashAccountStore.usage(entry.workspaceId, member.id) + run.points > member.quota;
    if (run.error || run.points > FashAccountStore.balance(entry.workspaceId) || (run.points && quotaExceeded)) {
      entry.status = run.error || (quotaExceeded ? '成员额度不足' : '积分不足');
      entry.points = 0;
      try { FashAccountStore.recordAgent(entry); }
      finally {
        lock(false);
        $('notice').textContent = entry.status + '，本次未扣点。';
      }
      return;
    }
    replies.at(-1).billing = entry;
    const next = {
      id: chat?.id || crypto.randomUUID(),
      title: chat?.title || (question || product?.name || '图片参考').slice(0, 60),
      updatedAt: Date.now(),
      skillId,
      messages: [...(chat?.messages || []), { ...user, skillId }, ...replies]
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
    const [headline, title, first, second, steps] = covers[skill.engine] || covers.sourcing;
    const cover = element('div', null, 'cover cover-' + skill.engine);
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

  function skillCard(skill) {
    const button = element('button', null, 'skill-card');
    button.type = 'button';
    button.append(element('strong', skill.name), element('span', skill.detail + ' · ' + skill.points + ' 点/次'));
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

  function renderSkills() {
    const available = skills.filter(isInstalled);
    $('galleryCards').replaceChildren(...skills.filter(skill => skill.enabled && skill.id !== 'auto').map(galleryCard));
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
