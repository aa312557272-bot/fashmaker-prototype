(() => {
 'use strict';
 const api = window.FashAccountStore;
 const form = document.getElementById('promotion-config');
 const feedback = document.getElementById('promotion-feedback');
 const {customer,promoter} = form.elements;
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

 try {
  const {rewards} = api.promotion();
  customer.value = rewards.customer;
  promoter.value = rewards.promoter;
 } catch (error) {
  feedback.textContent = error.message;
  form.querySelector('button').disabled = true;
 }

 form.addEventListener('input', () => { feedback.textContent = ''; });
 form.addEventListener('submit', event => {
  event.preventDefault();
  try {
   api.savePromotion({customer:customer.valueAsNumber,promoter:promoter.valueAsNumber});
   feedback.textContent = '已保存 · 后续注册使用新配置';
  } catch (error) {
   feedback.textContent = error.message;
  }
 });
})();
