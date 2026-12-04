(() => {
 'use strict';
 const api = window.FashAccountStore;
 const form = document.getElementById('promotion-config');
 const feedback = document.getElementById('promotion-feedback');
 const {customer} = form.elements;
 const $ = id => document.getElementById(id);
 const levelForm = $('level-form'), agentForm = $('agent-form');
 const purchaseForm = $('purchase-form');
 let editingLevel, activeAgent, purchaseId;
 const overviewNav = document.querySelector('.admin-nav a[href="total-admin.html"]');
 const promotionNav = document.getElementById('promotion-nav');

 function updateNavigation() {
  const isPromotion = location.hash === '#promotion-settings';
  overviewNav.classList.toggle('active', !isPromotion);
  promotionNav.classList.toggle('active', isPromotion);
  (isPromotion ? overviewNav : promotionNav).removeAttribute('aria-current');
  (isPromotion ? promotionNav : overviewNav).setAttribute('aria-current','page');
 }
 window.addEventListener('hashchange', updateNavigation);
 updateNavigation();

 function cellRow(values) {
  const row = document.createElement('tr');
  for (const value of values) row.insertCell().append(value);
  return row;
 }
 function render() {
  const {customerPoints,levels,agents} = api.promotion();
  customer.value = customerPoints;
  $('agent-levels').replaceChildren(...levels.map(level => {
   const edit = document.createElement('button');
   edit.type = 'button';
   edit.textContent = '编辑';
   edit.onclick = () => openLevel(level);
   return cellRow([level.name, level.points.toLocaleString('zh-CN')+' 积分', (level.recipientPoints ?? 0).toLocaleString('zh-CN')+' 积分', percent(level.membershipBps), percent(level.creditsBps), edit]);
  }));
  const rows = agents.map(agent => {
   const details = document.createElement('button');
   details.type = 'button';
   details.textContent = '邀请明细';
   details.setAttribute('aria-label', '查看 ' + agent.name + ' 的邀请明细');
   details.onclick = () => openInvitations(agent);
   return cellRow([agent.name, agent.email, levels.find(level => level.id === agent.levelId).name, yuan.format(api.cashRewards(api.agentInvitations(agent.id)).totalCents / 100), details]);
  });
  if (!rows.length) {
   const empty = cellRow(['暂无代理员']);
   empty.cells[0].colSpan = 5;
   rows.push(empty);
  }
  $('agent-list').replaceChildren(...rows);
 }
 const registrationDate = new Intl.DateTimeFormat('zh-CN', {
  timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
 });
 const yuan = new Intl.NumberFormat('zh-CN', {style:'currency',currency:'CNY'});
 const percent = bps => ((bps ?? 0) / 100) + '%';
 function openInvitations(agent) {
  activeAgent = agent;
  purchaseId = crypto.randomUUID();
  openForm(purchaseForm);
  $('purchase-demo').open = false;
  $('agent-settlement-status').textContent = '';
  drawInvitations();
  $('agent-invitations').showModal();
 }
 function drawInvitations() {
  const agent = activeAgent;
  const invitations = api.agentInvitations(agent.id);
  $('agent-invitations-caption').textContent = `${agent.name} · ${agent.email} · 共 ${invitations.length} 条`;
  const rows = invitations.map(record => cellRow([
   record.name, (record.points > 0 ? '+' : '') + record.points.toLocaleString('zh-CN'),
   (record.recipientPoints ?? 0).toLocaleString('zh-CN'),
   record.consumed.toLocaleString('zh-CN') + ' 积分',
   yuan.format(record.rechargeCents / 100), registrationDate.format(record.at)
  ]));
  if (!rows.length) {
   const empty = cellRow(['该代理员暂无邀请记录']);
   empty.cells[0].colSpan = 6;
   rows.push(empty);
  }
  $('agent-invitation-rows').replaceChildren(...rows);
  const cash = api.cashRewards(invitations);
  $('agent-cash-total').textContent = yuan.format(cash.totalCents / 100);
  $('agent-cash-settled').textContent = yuan.format(cash.settledCents / 100);
  $('agent-cash-pending').textContent = yuan.format(cash.pendingCents / 100);
  const cashRows = cash.rows.map(order => {
   let settlement = order.settledAt ? '已结算 · ' + registrationDate.format(order.settledAt) : '无奖励';
   if (!order.settledAt && order.rewardCents > 0) {
    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.textContent = '确认已线下结算';
    confirmButton.onclick = () => {
     if (!window.confirm(`确认已在线下结算 ${yuan.format(order.rewardCents / 100)}？`)) return;
     const status = $('agent-settlement-status');
     try {
      api.confirmReferralSettlement(agent.id,order.id);
      drawInvitations();
      status.textContent = '已记录线下结算';
      status.focus();
     } catch (error) {
      status.textContent = error.message;
     }
    };
    settlement = confirmButton;
   }
   return cellRow([
    order.name, api.cashOrderTypes[order.type], yuan.format(order.amountCents / 100),
    percent(order.rateBps), yuan.format(order.rewardCents / 100), registrationDate.format(order.at), settlement
   ]);
  });
  if (!cashRows.length) {
   const empty = cellRow(['暂无现金奖励记录']);
   empty.cells[0].colSpan = 7;
   cashRows.push(empty);
  }
  $('agent-cash-rows').replaceChildren(...cashRows);
  $('purchase-demo').hidden = !invitations.length;
  const select = purchaseForm.elements.referralId;
  const selected = select.value;
  select.replaceChildren(...invitations.map(record=>new Option(record.name,record.id)));
  if (invitations.some(record=>record.id===selected)) select.value = selected;
 }
 purchaseForm.onsubmit = event => {
  event.preventDefault();
  const fields = purchaseForm.elements;
  const status = purchaseForm.querySelector('.promotion-error');
  try {
   const order = api.recordReferralPurchase(activeAgent.id, fields.referralId.value, fields.type.value,
    Math.round(fields.amount.valueAsNumber * 100), purchaseId);
   purchaseId = crypto.randomUUID();
   fields.amount.value = '';
   drawInvitations();
   const index = api.promotion().agents.findIndex(agent=>agent.id===activeAgent.id);
   $('agent-list').rows[index].cells[3].textContent = $('agent-cash-total').textContent;
   status.textContent = '已记录 · 现金奖励 ' + yuan.format(order.rewardCents / 100);
  } catch (error) {
   status.textContent = error.message;
  }
 };

 function openForm(form) {
  form.reset();
  form.querySelector('.promotion-error').textContent = '';
 }
 function openLevel(level) {
  openForm(levelForm);
  editingLevel = level?.id;
  $('level-dialog-title').textContent = level ? '编辑代理级别' : '新增代理级别';
  levelForm.elements.name.value = level?.name ?? '';
  levelForm.elements.points.value = level?.points ?? '';
  levelForm.elements.recipientPoints.value = level?.recipientPoints ?? 0;
  levelForm.elements.membershipRate.value = (level?.membershipBps ?? 0) / 100;
  levelForm.elements.creditsRate.value = (level?.creditsBps ?? 0) / 100;
  $('level-dialog').showModal();
 }
 function saveDialog(form, save) {
  form.onsubmit = event => {
   event.preventDefault();
   try {
    save(form.elements);
    form.closest('dialog').close();
    render();
    feedback.textContent = '已保存';
   } catch (error) {
    form.querySelector('.promotion-error').textContent = error.message;
   }
  };
 }
 $('add-level').onclick = () => openLevel();
 $('add-agent').onclick = () => {
  openForm(agentForm);
  agentForm.elements.levelId.replaceChildren(
   new Option('请选择代理级别',''),
   ...api.promotion().levels.map(level => new Option(level.name,level.id))
  );
  $('agent-dialog').showModal();
 };
 for (const button of document.querySelectorAll('.promotion-settings [data-close]')) {
  button.onclick = () => button.closest('dialog').close();
 }
 saveDialog(levelForm, fields => api.saveAgentLevel({
  id:editingLevel, name:fields.name.value, points:fields.points.valueAsNumber,
  recipientPoints:fields.recipientPoints.valueAsNumber,
  membershipBps:Math.round(fields.membershipRate.valueAsNumber * 100),
  creditsBps:Math.round(fields.creditsRate.valueAsNumber * 100)
 }));
 saveDialog(agentForm, fields => api.addAgent({
  name:fields.name.value, email:fields.email.value, levelId:fields.levelId.value
 }));
 try { render(); }
 catch (error) {
  feedback.textContent = error.message;
  for (const button of document.querySelectorAll('.promotion-settings button')) button.disabled = true;
 }
 form.addEventListener('submit', event => {
  event.preventDefault();
  try {
   api.saveCustomerReward(customer.valueAsNumber);
   feedback.textContent = '已保存 · 后续注册使用新配置';
  } catch (error) {
   feedback.textContent = error.message;
  }
 });
})();
