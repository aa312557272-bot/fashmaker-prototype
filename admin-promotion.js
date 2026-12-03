(() => {
 'use strict';
 const api = window.FashAccountStore;
 const form = document.getElementById('promotion-config');
 const feedback = document.getElementById('promotion-feedback');
 const {customer} = form.elements;
 const $ = id => document.getElementById(id);
 const levelForm = $('level-form'), agentForm = $('agent-form');
 let editingLevel;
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
   return cellRow([level.name, level.points.toLocaleString('zh-CN')+' 积分', edit]);
  }));
  const rows = agents.map(agent => cellRow([
   agent.name, agent.email, levels.find(level => level.id === agent.levelId).name
  ]));
  if (!rows.length) {
   const empty = cellRow(['暂无代理员']);
   empty.cells[0].colSpan = 3;
   rows.push(empty);
  }
  $('agent-list').replaceChildren(...rows);
 }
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
  id:editingLevel, name:fields.name.value, points:fields.points.valueAsNumber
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
