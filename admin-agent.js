(() => {
  const root = document.getElementById('agentAdmin');
  const $ = selector => root.querySelector(selector);
  const agent = window.AgentRuntime;
  const accounts = window.FashAccountStore;
  const esc = value => String(value).replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[ch]);
  const money = fen => '¥' + (fen / 100).toFixed(2);
  const badge = (label, active = true) => `<span class="tag ${active ? '' : 'off'}">${esc(label)}</span>`;
  const metrics = items => `<div class="metrics">${items.map(([label,value]) =>
    `<div>${label}<strong>${value}</strong></div>`).join('')}</div>`;
  const table = (columns, rows) => `<div class="scroll"><table><thead><tr>${columns.map(col => `<th>${col}</th>`).join('')}</tr></thead>
    <tbody>${rows || `<tr><td colspan="${columns.length}">还没有调用记录，去 <a href="#agent-debug">调试工作台</a> 试一次。</td></tr>`}</tbody></table></div>`;
  let selected = 'sourcing', page, config, skill, logFilter = 'all', logSkill = '';
  const pages = {
    skills: ['Skill 管理','配置选品能力、预安装范围和每次成功执行的点数。', skills],
    debug: ['Agent 调试工作台','用选品助手的本地规则试跑任务。调试记日志，用户不扣点。', debug],
    tools: ['数据接口管理','管理选品模板依赖的示例接口。成本按每批调用估算，独立于用户点数。', tools],
    prompts: ['提示词管理','全局提示词统一规定数据范围，Skill 提示词补充具体任务和输出要求。', prompts],
    users: ['用户安装管理','按用户分配 Skill，同一个用户在不同空间共享安装状态。', users],
    logs: ['调用日志与费用统计','按调用记录汇总用户实扣点数与模拟接口成本。', logs]
  };
  function options(list, id) {
    return list.map(s => `<option value="${esc(s.id)}" ${s.id === id ? 'selected' : ''}>${esc(s.name)}${s.enabled === false ? '（已停用）' : ''}</option>`).join('');
  }
  const picker = () => `<label>选择 Skill<select id="pick">${options(config.skills, selected)}</select></label>`;
  function render(message = '') {
    page = location.hash.slice(7);
    const active = location.hash.startsWith('#agent-') && Object.hasOwn(pages, page);
    root.hidden = !active;
    document.getElementById('admin-overview').hidden = active;
    for (const link of document.querySelectorAll('.admin-nav a')) {
      if (!active && !link.hash.startsWith('#agent-')) continue;
      const current = active && link.hash === location.hash;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if (!active) return;
    config = agent.config();
    skill = config.skills.find(s => s.id === selected) || config.skills[0];
    selected = skill.id;
    const [title, intro, paint] = pages[page];
    root.innerHTML = `<div class="page-heading"><div><small>总后台　/　AGENT 管理</small><h1>${title}</h1><p>${intro}</p></div>
      <a class="primary-link" href="sourcing-assistant.html" target="_blank" rel="noopener">打开选品助手 ↗</a></div>
      <p role="status">${esc(message)}</p><div id="body"></div>`;
    paint($('#body'));
    if ($('#pick')) $('#pick').onchange = e => { selected = e.target.value; render(); };
  }
  function update(change, message = '配置已保存') {
    try {
      const latest = agent.config();
      if (JSON.stringify(latest) !== JSON.stringify(config)) throw Error('配置已在其他窗口变更，请刷新后再编辑。');
      change(latest);
      agent.save(latest);
      render(message);
    } catch (error) { $('[role=status]').textContent = error.message; }
  }
  function skills(body) {
    const all = config.skills;
    body.innerHTML = metrics([
      ['全部 Skill', all.length], ['已启用', all.filter(s => s.enabled).length],
      ['默认预装', all.filter(s => s.preload && s.enabled && s.id !== 'auto').length],
      ['待用户安装', all.filter(s => !s.preload && s.enabled).length]
    ]) + `<section><div class="bar"><h2>选品助手</h2><button id="add" class="primary">＋ 新增 Skill</button></div>
      ${table(['名称 / 版本','发布状态','安装方式','点数 / 次','操作'],all.map(s =>
      `<tr><td><b>${esc(s.name)}</b> <small>v${s.version}</small></td>
        <td>${badge(s.enabled ? '已启用' : '已停用', s.enabled)}</td>
        <td>${s.id === 'auto' ? '系统内置' : s.preload ? '默认预装' : '按需安装'}</td>
        <td><b>${s.points}</b> 点</td><td><button data-edit="${s.id}">编辑</button>
        <a href="#agent-debug" data-run="${s.id}">调试</a></td></tr>`).join(''))}
      <p>按当前选择的 Skill 收费，一轮检索和分析合计只收一次。安装免费，未得到有效结果不扣点。</p></section>`;
    $('#add').onclick = () => edit(body);
    root.querySelectorAll('[data-edit]').forEach(btn => btn.onclick = () =>
      edit(body, all.find(s => s.id === btn.dataset.edit)));
    root.querySelectorAll('[data-run]').forEach(btn => btn.onclick = () => { selected = btn.dataset.run; });
  }
  function edit(body, item) {
    const builtIn = item?.id === 'auto';
    body.innerHTML = `<form><div class="bar"><h2>${item ? '编辑' : '新增'} Skill</h2><button type="button" id="cancel">返回列表</button></div>
      <label>名称<input required maxlength="24" name="title" value="${esc(item?.name || '')}" ${builtIn ? 'readonly' : ''}></label>
      ${item ? `<p>执行模板 · ${esc(item.mode)}　／　依赖商品搜索、商品详情</p>` :
        `<label>执行模板<select name="template">${options(config.skills.filter(s => s.engine === s.id && s.id !== 'auto'),'sourcing')}</select></label>
          <p>从已有模板复制执行规则、示例、接口依赖和提示词。新 Skill 保存后可独立修改提示词。</p>`}
      <label>功能说明<input required name="detail" maxlength="90" value="${esc(item?.detail || '')}"></label>
      <label>每次成功扣点（0 为免费）<input type="number" required min="0" max="9999" name="rate" value="${item?.points ?? 2}"></label>
      <div class="row"><label><input type="checkbox" name="enabled" ${item?.enabled !== false ? 'checked' : ''} ${builtIn ? 'disabled' : ''}> 启用</label>
        <label><input type="checkbox" name="preload" ${item?.preload ? 'checked' : ''} ${builtIn ? 'disabled' : ''}> 默认预装</label></div>
      <p>预装变更立即影响没有单独安装记录的用户。停用后所有用户均无法调用。</p>
      <button class="primary">保存配置</button></form>`;
    $('#cancel').onclick = () => render();
    $('form').onsubmit = event => {
      event.preventDefault();
      const f = event.target.elements;
      update(data => {
        const name = f.title.value.trim(), detail = f.detail.value.trim();
        if (!name || !detail || data.skills.some(s => s.id !== item?.id && s.name === name)) throw Error('请填写唯一名称和功能说明。');
        const base = item || data.skills.find(s => s.id === f.template.value);
        const next = {...base, name, detail, points: f.rate.valueAsNumber, enabled: f.enabled.checked,
          preload: f.preload.checked, version: (item?.version || 0) + 1, id: item?.id || crypto.randomUUID()};
        if (item) data.skills[data.skills.findIndex(s => s.id === item.id)] = next;
        else data.skills.push(next);
        selected = next.id;
      });
    };
  }
  function debug(body) {
    body.innerHTML = `<div class="split"><form><h2>测试输入</h2>${picker()}
      <label>用户需求<textarea required rows="5" name="question">${esc(skill.engine === 'product' ? '分析通勤背包的第一个商品' : skill.example)}</textarea></label>
      <button class="primary">运行调试</button> <a href="#agent-logs">查看日志 →</a>
      <p>单轮测试支持针织上衣、通勤背包和保温杯，可测试已停用的 Skill。接口开关实际生效。</p></form>
      <section><h2>执行结果</h2><div id="trace"><p>运行后查看命中模板、接口明细和模拟答复。</p></div>
      <details><summary>提示词预览 · 不调用模型</summary><pre>${esc(config.global)}\n\n${esc(skill.prompt)}</pre></details></section></div>`;
    $('form').onsubmit = e => {
      e.preventDefault();
      const question = e.target.elements.question.value.trim();
      if (!question) return;
      const run = agent.execute(skill,question);
      accounts.recordAgent(agent.entry(skill,run,true));
      $('#trace').innerHTML = `${badge(run.status,run.status === '成功')}　${esc(skill.mode)} · v${skill.version}
        <p>调试 0 点　正式执行 ${run.points} 点　接口成本 ${money(run.cost)}</p>
        <p>${run.tools.map(t => esc(t.name) + (t.enabled ? '' : '（停用）')).join(' → ') || '未调用接口'}</p>
        ${run.error ? '' : run.replies.map(r => `<pre>${esc([r.summary, r.text].filter(Boolean).join('\n'))}</pre>` +
          (r.offers?.length ? `<details><summary>查看商品字段</summary><pre>${esc(JSON.stringify(r.offers,null,2))}</pre></details>` : '')).join('')}`;
    };
  }
  function tools(body) {
    body.innerHTML = `<form><h2>1688 示例接口</h2>${config.tools.map(t => `
      <fieldset><legend>${esc(t.name)} · ${t.id}</legend><p>返回字段　${esc(t.fields)}</p>
      <div class="row"><label>每批成本（分）<input name="${t.id}" type="number" required min="0" max="9999" value="${t.cost}"></label>
      <label><input type="checkbox" name="${t.id}On" ${t.enabled ? 'checked' : ''}> 启用</label></div></fieldset>`).join('')}
      <p>新检索依赖两个接口，停用任意一个将阻止整批检索。复用对话中的商品做分析不再请求接口。</p>
      <button class="primary">保存接口配置</button> <a href="#agent-debug">调试验证 →</a></form>`;
    $('form').onsubmit = e => {
      e.preventDefault();
      const f = e.target.elements;
      update(data => data.tools.forEach(t => { t.enabled = f[t.id+'On'].checked; t.cost = f[t.id].valueAsNumber; }));
    };
  }
  function prompts(body) {
    body.innerHTML = `<form>${picker()}<div class="split">
      <label>全局提示词<textarea rows="9" required name="global">${esc(config.global)}</textarea></label>
      <label>Skill 提示词 · v${skill.version}<textarea rows="9" required name="specific">${esc(skill.prompt)}</textarea></label></div>
      <p>全局约束优先。权限、接口开关与扣点由系统控制。编辑只影响调试预览，演示答复由本地规则生成。</p>
      <button class="primary">保存提示词</button> <a href="#agent-debug">预览组合效果 →</a></form>`;
    $('form').onsubmit = e => {
      e.preventDefault();
      const f = e.target.elements;
      update(data => {
        const global = f.global.value.trim(), prompt = f.specific.value.trim();
        if (!global || !prompt) throw Error('提示词不可为空');
        for (const s of data.skills) {
          if (data.global !== global || (s.id === selected && s.prompt !== prompt)) s.version++;
          if (s.id === selected) s.prompt = prompt;
        }
        data.global = global;
      });
    };
  }
  function users(body) {
    const members = accounts.read().workspaces.flatMap(space => space.members).filter(m => m.status === 'active');
    const unique = [...new Map(members.map(m => [m.id,m])).values()];
    const locked = selected === 'auto' || !skill.enabled;
    body.innerHTML = `<section>${picker()}<p>${locked ? '系统内置或已停用，无法更改安装。' : '勾选用户可批量安装或移除。移除后用户可自行重新安装。'}</p>
      ${table(['选择','用户','账号','安装来源'],unique.map(m => `
        <tr><td><input type="checkbox" aria-label="${esc(m.name)}" value="${esc(m.id)}" ${locked ? 'disabled' : ''}></td>
        <td>${esc(m.name)} ${m.id === accounts.SELF ? '（当前用户）' : ''}</td><td>${esc(m.email)}</td>
        <td>${badge(agent.assignment(skill,m.id) || '未安装',agent.installed(skill,m.id))}</td></tr>`).join(''))}
      <div class="row"><button class="primary" id="install" disabled>为所选用户安装</button><button id="remove" disabled>移除安装</button></div></section>`;
    const checked = () => [...root.querySelectorAll('input:checked')].map(el => el.value);
    $('table').onchange = () => { $('#install').disabled = $('#remove').disabled = !checked().length; };
    function apply(active) {
      const ids = checked();
      agent.assign(ids, selected, active);
      render(`已为 ${ids.length} 位用户${active ? '安装' : '移除'}「${skill.name}」`);
    }
    $('#install').onclick = () => apply(true);
    $('#remove').onclick = () => apply(false);
  }
  function logs(body) {
    const records = (accounts.read().agentLogs || []).filter(r =>
      (logFilter === 'all' || r.debug === (logFilter === 'debug')) && (!logSkill || r.skillId === logSkill)).reverse();
    const sum = key => records.reduce((total,r) => total + r[key],0);
    body.innerHTML = metrics([['调用次数',records.length],['成功次数',records.filter(r => r.status === '成功').length],
      ['用户实扣点数',sum('points')],['接口成本（含调试）',money(sum('cost'))]]) +
      `<section><div class="bar"><h2>调用明细</h2><div class="row">
      <select id="filter" aria-label="调用来源">${options([{id:'all',name:'全部来源'},{id:'user',name:'用户调用'},{id:'debug',name:'后台调试'}],logFilter)}</select>
      <select id="filterSkill" aria-label="按 Skill 筛选"><option value="">全部 Skill</option>${options(config.skills,logSkill)}</select></div></div>
      ${table(['时间 / 调用 ID','用户 / 空间','Skill','执行状态','实扣','接口成本'], records.map(r => `<tr>
        <td><details><summary>${new Date(r.at).toLocaleString('zh-CN')}</summary><small>${esc(r.id)}<br>${esc(r.tools.join(' → ') || '未调用接口')}</small></details></td>
        <td>${r.debug ? '后台调试' : esc(r.user)}<br><small>${esc(r.space)}</small></td><td>${esc(r.name)} · v${r.version}</td>
        <td>${badge(r.status,r.status === '成功')}</td><td>${r.points} 点</td><td>${money(r.cost)}</td></tr>`).join(''))}
      <p>展开时间可核对调用 ID 和接口。费用为示例估算，历史记录按调用当时费率保留。</p></section>`;
    $('#filter').onchange = e => { logFilter = e.target.value; render(); };
    $('#filterSkill').onchange = e => { logSkill = e.target.value; render(); };
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0,0); });
  window.addEventListener('storage', e => {
    if (!root.hidden && ['users','logs'].includes(page) && [agent.key,accounts.KEY].includes(e.key)) render();
  });
  render();
})();
