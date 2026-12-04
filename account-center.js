(()=>{'use strict';
const api=window.FashAccountStore,$=id=>document.getElementById(id),E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=n=>Number(n).toLocaleString('zh-CN');
const titles={credits:'积分明细',orders:'订单明细',members:'成员管理',promotion:'代理推广'},types={consume:'消费',refund:'退款',recharge:'充值',gift:'赠送',invite_reward:'邀请奖励',transfer_out:'派送支出',transfer_in:'派送收入'},orderTypes={membership:'会员',credits:'积分包'},orderStates={pending:'待支付',paid:'已支付',closed:'已关闭',refunded:'已退款'},roles={owner:'所有者',admin:'管理员',member:'成员'},states={active:'已加入',invited:'待加入',removed:'已移除',canceled:'已取消'};
const stamp=t=>t?new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'暂无';
let tab='credits',filters={},page=1,pageSize=20,editing=null,formWorkspace=null,toastTimer,lastWorkspace=null,transferRequestId=null,transferWorkspace=null;
function toast(message){$('accountToast').textContent=message;$('accountToast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('accountToast').style.display='none',3500)}
function safe(fn){try{return fn()}catch(error){toast(error.message)}}
function setUrl(){const url=new URL(location.href);url.searchParams.set('tab',tab);url.searchParams.set('workspace',api.current().id);history.replaceState(null,'',url)}
function resetFilters(){filters={query:'',type:'all',member:'all',start:'',end:'',status:'all',recharge:'all'};page=1}
function badge(text,cls=''){return `<span class="ac-badge ${cls}">${E(text)}</span>`}
function person(id,name,email){return `<div class="ac-person"><b>${E(name||id)}</b><small>${E(email||'')}</small></div>`}
function filterControl(label,id,html){return `<label>${label}${html}</label>`}
function option(value,label){return `<option value="${E(value)}">${E(label)}</option>`}
function select(id,items){return `<select id="${id}">${option('all','全部')}${Object.entries(items).map(([k,v])=>option(k,v)).join('')}</select>`}
function search(){return '<input id="accountSearch" type="search" placeholder="'+(tab==='members'?'搜索用户名或邮箱':tab==='credits'?'搜索流水号或标题':'搜索订单号或商品')+'">'}
function stat(label,value,note){return `<article class="ac-stat"><span>${label}</span><strong>${E(value)}</strong><small>${note}</small></article>`}
function ledgerRows(data,w){let balance=0;return data.ledger.filter(l=>l.workspaceId===w.id).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)).map(l=>({...l,balance:balance+=l.delta})).reverse()}
function render(){const data=api.read(),w=api.current();if(lastWorkspace!==w.id){resetFilters();lastWorkspace=w.id}setUrl();$('workspaceSelect').innerHTML=data.workspaces.map(s=>option(s.id,s.name+(s.kind==='team'?' · 团队':''))).join('');$('workspaceSelect').value=w.id;$('spaceLabel').textContent=tab==='promotion'?'个人账户 / 邀请有礼':w.name+(w.kind==='team'?' / 团队版演示空间':' / 个人空间');$('rechargeAccount').hidden=tab!=='credits';$('pageTitle').textContent=titles[tab];$('pageSubtitle').textContent={credits:'消费、退款、充值与邀请好友奖励，统一查看每一笔积分变动。',orders:'查看当前空间的会员、积分包订单及支付状态。',members:'管理当前团队的成员、邀请和积分额度。',promotion:'邀请新用户注册，查看奖励积分及受邀用户的消费和充值。'}[tab];document.querySelectorAll('[data-tab]').forEach(a=>{a.href='?tab='+a.dataset.tab+'&workspace='+encodeURIComponent(w.id);if(a.dataset.tab===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(tab==='promotion'){renderPromotion();return}
 if(tab==='members'&&w.kind==='personal'){$('accountBody').innerHTML='<div class="ac-panel ac-empty"><h2>个人账户无需成员管理</h2><p>团队管理仅在团队版空间提供。切换到一个团队，或创建新的团队演示空间。</p><button id="emptyCreate" class="ac-primary">＋ 创建团队</button></div>';$('emptyCreate').onclick=openTeam;return}
 const ledger=ledgerRows(data,w),summary=tab==='credits'?`<div class="ac-summary">${stat('当前剩余积分',num(api.balance(w.id)),'当前空间完整流水余额')}${stat('累计获得积分',num(ledger.filter(l=>l.delta>0&&l.type!=='refund').reduce((s,l)=>s+l.delta,0)),'充值、赠送、邀请奖励与派送收入')}${stat('累计净消费',num(Math.max(0,-ledger.filter(l=>['consume','refund'].includes(l.type)).reduce((s,l)=>s+l.delta,0))),'消费扣除已退回的积分')}</div>`:tab==='orders'?`<div class="ac-order-banner"><div><h2>${E(w.plan)}</h2><p>${w.kind==='team'?'此空间为团队版演示，支持管理成员。':'个人空间，不包含团队管理。'}</p></div><div><small>剩余积分</small><strong>${num(api.balance(w.id))}</strong></div></div>`:'';
 let controls=filterControl(tab==='members'?'用户名 / 邮箱':'搜索','accountSearch',search());
 if(tab==='credits'){controls+=filterControl('变动类型','creditType',select('creditType',{...types,transfer:'派送记录（收入 / 支出）'}));const members={};for(const l of ledger)members[l.memberId]=l.memberName;controls+=filterControl('成员','creditMember',select('creditMember',members))+filterControl('开始日期','dateStart','<input id="dateStart" type="date">')+filterControl('结束日期','dateEnd','<input id="dateEnd" type="date">')}
 if(tab==='orders')controls+=filterControl('订单类型','orderType',select('orderType',orderTypes))+filterControl('订单状态','orderStatus',select('orderStatus',orderStates));
 if(tab==='members')controls+=filterControl('成员状态','memberStatus',select('memberStatus',states));
 $('accountBody').innerHTML=summary+`<section class="ac-panel"><header class="ac-panel-heading"><div><h2>${titles[tab]}</h2><p>${tab==='credits'?'示例流水 · 邀请奖励属于收入，不是消费扣款':tab==='orders'?'示例订单仅展示，购买按钮不会生成已支付订单':'待加入邀请不会发送邮件，也不会产生好友奖励积分'}</p></div><div class="ac-header-actions">${tab==='members'?'<button id="inviteMember" class="ac-primary">＋ 邀请成员</button>':''}${tab==='credits'?'<button id="openTransferRecords">派送记录</button><button id="openTransfer" class="ac-primary">派送积分</button>':''}</div></header><div class="ac-filters">${controls}<button id="resetAccountFilters">重置筛选</button></div><div id="accountTable"></div></section>`;
 if(tab==='members')$('inviteMember').onclick=()=>openMember();$('accountSearch').value=filters.query;if($('openTransfer'))$('openTransfer').onclick=openTransfer;if($('openTransferRecords'))$('openTransferRecords').onclick=openTransferRecords;
 $('accountSearch').oninput=e=>{filters.query=e.target.value.trim().toLowerCase();page=1;draw()};
 const map={creditType:'type',creditMember:'member',dateStart:'start',dateEnd:'end',orderType:'type',orderStatus:'status',memberStatus:'status'};
 for(const [id,key] of Object.entries(map))if($(id)){$(id).value=filters[key];$(id).onchange=e=>{filters[key]=e.target.value;page=1;draw()}};
 $('resetAccountFilters').onclick=()=>{resetFilters();render()};draw();}
const promotionRoles = {customer:'普通用户', promoter:'正式推广员'};
function referralUrl() {
 const url = new URL('account-center.html', location.href);
 url.search = new URLSearchParams({tab:'promotion', ref:api.referralCode});
 return url.href;
}
const cashYuan = new Intl.NumberFormat('zh-CN',{style:'currency',currency:'CNY'});
function renderCashRewards(records, identity) {
 const {rows,totalCents,settledCents,pendingCents} = api.cashRewards(records);
 const money = cents => cashYuan.format(cents / 100);
 const headers = ['被邀请人','订单类型','实付金额','奖励比例','现金奖励','订单时间','线下结算'];
 return `<section class="ac-panel ac-cash-rewards">
  <header class="ac-panel-heading"><div><h2>现金奖励与结算</h2>
  <p>${identity.id === 'customer' ? '登记为代理员后，按所属级别计算现金奖励。' : '按受邀用户实付金额计奖，款项在线下结算。'}</p></div>
  <div class="ac-cash-rates"><span>购买版本 <b>${(identity.membershipBps ?? 0)/100}%</b></span><span>充值流量包 <b>${(identity.creditsBps ?? 0)/100}%</b></span></div></header>
  <dl class="ac-cash-summary">
   <div><dt>已线下结算</dt><dd>${money(settledCents)}</dd></div>
   <div><dt>待线下结算</dt><dd>${money(pendingCents)}</dd></div>
   <div><dt>累计现金奖励</dt><dd>${money(totalCents)}</dd></div>
  </dl>
  <div class="ac-table-wrap"><table class="ac-table"><thead><tr>${headers.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(order=>`<tr><td>${E(order.name)}</td><td>${E(api.cashOrderTypes[order.type])}</td><td>${money(order.amountCents)}</td>
  <td>${order.rateBps/100}%</td><td class="positive">${money(order.rewardCents)}</td><td>${stamp(order.at)}</td>
  <td>${order.settledAt ? badge('已结算') + '<br><small>' + stamp(order.settledAt) + '</small>' : badge(order.rewardCents > 0 ? '待结算' : '无奖励')}</td></tr>`).join('') ||
  '<tr><td colspan="7" class="ac-empty">暂无现金奖励记录</td></tr>'}</tbody></table></div>
 </section>`;
}
function renderPromotion() {
 const {identity,records} = api.promotion();
 const earned = records.reduce((sum,row) => sum + row.points, 0);
 const active = records.filter(row => row.consumed > 0).length;
 const controls = [
  filterControl('被邀请人','refSearch','<input id="refSearch" type="search" placeholder="搜索昵称">'),
  filterControl('注册开始日期','refStart','<input id="refStart" type="date">'),
  filterControl('注册结束日期','refEnd','<input id="refEnd" type="date">'),
  filterControl('消费情况','refSpend',select('refSpend',{yes:'已消费',no:'未消费'})),
  filterControl('充值情况','refRecharge',select('refRecharge',{yes:'已充值',no:'未充值'}))
 ].join('');
 $('accountBody').innerHTML = `
  <section class="ac-panel ac-referral">
   <div><div class="ac-referral-role">${badge(identity.name,identity.id==='customer'?'':'gold')}</div>
   <h2>每位有效注册，你获得 <strong>${num(identity.points)}</strong> 积分</h2>
   <p>新用户注册奖励 ${num(identity.recipientPoints ?? 0)} 积分</p></div>
   <div class="ac-referral-link"><label for="refLink">专属邀请链接</label>
   <div><input id="refLink" readonly value="${E(referralUrl())}"><button id="copyReferral" class="ac-primary">复制邀请链接</button></div>
   <a id="tryReferral" href="${E(referralUrl())}">模拟受邀注册 ↗</a></div>
  </section>
  <div class="ac-summary">${stat('累计有效邀请',num(records.length),'已完成注册的受邀用户')}${stat('累计获得奖励',num(earned),'已入账的推广积分')}${stat('已消费人数',num(active),'累计净消费积分大于 0')}</div>
  ${renderCashRewards(records,identity)}
  <section class="ac-panel"><header class="ac-panel-heading"><div><h2>邀请记录</h2><p>按注册时间倒序展示 · 消费与充值为受邀用户累计数据</p></div></header>
   <div class="ac-filters">${controls}<button id="resetReferral">重置筛选</button></div><div id="refTable"></div>
  </section>`;
 $('copyReferral').onclick = async () => {
  try { await navigator.clipboard.writeText(referralUrl()); toast('已复制邀请链接'); }
  catch { $('refLink').focus(); $('refLink').select(); toast('请手动复制选中的邀请链接'); }
 };
 $('refLink').onclick = e => e.target.select();
 $('tryReferral').onclick = e => {e.preventDefault();openReferralRegistration(api.referralCode);};
 for (const [id,key] of Object.entries({refSearch:'query',refStart:'start',refEnd:'end',refSpend:'status',refRecharge:'recharge'})) {
  const control = $(id);
  control.value = filters[key];
  control.addEventListener(id==='refSearch'?'input':'change', () => {
   filters[key] = control.value;
   drawPromotion(records);
  });
 }
 $('resetReferral').onclick = () => {resetFilters();renderPromotion();};
 drawPromotion(records);
}
function drawPromotion(records) {
 const query = filters.query.trim().toLowerCase();
 const start = filters.start ? Date.parse(filters.start+'T00:00:00+08:00') : -Infinity;
 const end = filters.end ? Date.parse(filters.end+'T23:59:59.999+08:00') : Infinity;
 const rows = records.filter(row => row.name.toLowerCase().includes(query) &&
  row.at >= start && row.at <= end &&
  (filters.status==='all'||(row.consumed>0)===(filters.status==='yes')) &&
  (filters.recharge==='all'||(row.rechargeCents>0)===(filters.recharge==='yes')))
  .sort((a,b) => b.at-a.at);
 const headers = ['被邀请人','注册时间','结算身份','邀请人获积分','新用户获积分','累计净消费','累计实付充值'];
 $('refTable').innerHTML = `<div class="ac-table-wrap"><table class="ac-table"><thead><tr>${headers.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
 ${rows.map(row => `<tr><td><b>${E(row.name)}</b></td><td>${stamp(row.at)}</td><td>${badge(row.roleName || promotionRoles[row.role])}</td>
 <td class="positive">${row.points?'+':''}${num(row.points)}</td>
 <td>${num(row.recipientPoints ?? 0)}</td><td>${num(row.consumed)} 积分</td><td>¥${(row.rechargeCents/100).toFixed(2)}</td></tr>`).join('') ||
 `<tr><td colspan="7" class="ac-empty">${start>end?'开始日期须早于或等于结束日期':'暂无符合条件的邀请记录'}</td></tr>`}</tbody></table></div>
 <footer class="ac-pagination"><span>共 ${rows.length} 条</span></footer>`;
}
function openReferralRegistration(code) {
 const dialog = $('accountDetail');
 $('detailTitle').textContent = '受邀注册 · 本地演示';
 if (code !== api.referralCode) {
  $('detailBody').textContent = '邀请链接无效';
 } else {
  $('detailBody').innerHTML = `<p>使用虚构昵称和邮箱模拟注册。预计获得 ${num(api.promotion().identity.recipientPoints ?? 0)} 积分。</p>
   <form id="refRegister"><label for="refName">新用户昵称</label><input id="refName" required maxlength="40">
   <label for="refEmail">新用户演示邮箱</label><input id="refEmail" type="email" required maxlength="254" placeholder="new-user@example.com">
   <p class="ac-form-error" id="refError" role="status"></p><footer><button type="submit" class="ac-primary">模拟注册</button></footer></form>`;
  $('refRegister').onsubmit = async e => {
   e.preventDefault();
   const submit = e.currentTarget.querySelector('button[type=submit]');
   submit.disabled = true;
   try {
    const name = $('refName').value, email = $('refEmail').value;
    const register = () => api.registerReferral(code,name,email);
    const record = await (navigator.locks ? navigator.locks.request('fashmaker-referral-registration',register) : register());
    dialog.close();
    const url = new URL(location.href);
    url.searchParams.delete('ref');
    history.replaceState(null,'',url);
    toast(`注册成功 · 新用户获得 ${num(record.recipientPoints)} 积分，邀请人获得 ${num(record.points)} 积分`);
   } catch(error) {
    $('refError').textContent = error.message;
    submit.disabled = false;
   }
  };
 }
 if (!dialog.open) dialog.showModal();
}
function draw(){const data=api.read(),w=api.current(),query=filters.query;let rows,headers;
 if(tab==='credits'){rows=ledgerRows(data,w).filter(l=>(filters.type==='all'||l.type===filters.type||(filters.type==='transfer'&&['transfer_in','transfer_out'].includes(l.type)))&&(filters.member==='all'||l.memberId===filters.member)&&(!query||(l.id+' '+l.title).toLowerCase().includes(query))&&(!filters.start||l.at>=Date.parse(filters.start+'T00:00:00+08:00'))&&(!filters.end||l.at<=Date.parse(filters.end+'T23:59:59.999+08:00')));headers=['流水号','标题','成员','变动类型','变动积分','剩余积分','变动时间']}
 else if(tab==='orders'){rows=data.orders.filter(o=>o.workspaceId===w.id&&(filters.type==='all'||o.type===filters.type)&&(filters.status==='all'||o.status===filters.status)&&(!query||(o.id+' '+o.title).toLowerCase().includes(query))).sort((a,b)=>b.createdAt-a.createdAt);headers=['订单号','商品 / 套餐','订单类型','购买周期','支付金额','状态','下单时间','支付时间','操作人','操作']}
 else{rows=w.members.filter(m=>(filters.status==='all'?['active','invited'].includes(m.status):m.status===filters.status)&&(!query||(m.name+' '+m.email).toLowerCase().includes(query)));headers=['成员','备注','角色','状态','加入时间','累计用量','额度上限','最后登录','操作']}
 const pages=Math.max(1,Math.ceil(rows.length/pageSize));page=Math.min(page,pages);const visible=rows.slice((page-1)*pageSize,page*pageSize);
 const cells=visible.map(row=>{if(tab==='credits')return `<tr><td><button class="ac-flow-detail" data-flow="${E(row.id)}">${E(row.id)}</button></td><td class="ac-title-cell">${E(row.title)}${row.relatedId?`<br><small>原流水：${E(row.relatedId)}</small>`:''}</td><td>${person(row.memberId,row.memberName,row.memberEmail)}</td><td>${badge(types[row.type])}</td><td class="${row.delta>0?'positive':'negative'}">${row.delta>0?'+':''}${num(row.delta)}</td><td>${num(row.balance)}</td><td>${stamp(row.at)}</td></tr>`;
 if(tab==='orders')return `<tr><td>${E(row.id)}</td><td class="ac-title-cell">${E(row.title)}</td><td>${orderTypes[row.type]}</td><td>${E(row.period)}</td><td>¥${(row.amountCents/100).toFixed(2)}</td><td>${badge(orderStates[row.status],row.status==='pending'?'pending':'')}</td><td>${stamp(row.createdAt)}</td><td>${stamp(row.paidAt)}</td><td>${E(row.memberName)}</td><td><button data-order="${E(row.id)}">详情</button></td></tr>`;
 const owner=row.role==='owner',pending=row.status==='invited',available=['active','invited'].includes(row.status);return `<tr><td>${person(row.id,row.name,row.email)}</td><td>${E(row.note||'—')}</td><td>${badge(roles[row.role],owner?'gold':'')}</td><td>${badge(states[row.status],pending?'pending':'')}</td><td>${stamp(row.joinedAt)}</td><td>${num(api.usage(w.id,row.id))}</td><td>${row.quota===null?'不限':num(row.quota)}</td><td>${stamp(row.lastLoginAt)}</td><td><div class="ac-row-actions">${owner?'<span>所有者</span>':available?`<button data-edit-member="${E(row.id)}">编辑</button>${pending?`<button data-copy-invite="${E(row.id)}">邀请链接</button><button data-accept-invite="${E(row.id)}">模拟接受</button>`:''}<button class="danger" data-remove-member="${E(row.id)}">${pending?'取消邀请':'移除'}</button>`:'—'}</div></td></tr>`;}).join('');
 $('accountTable').innerHTML=`<div class="ac-table-wrap"><table class="ac-table"><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${cells||`<tr><td colspan="${headers.length}" class="ac-empty">${tab==='orders'?'暂无符合条件的订单记录':'暂无符合条件的记录'}</td></tr>`}</tbody></table></div><footer class="ac-pagination"><span>共 ${rows.length} 条 · 当前空间数据</span><div><label for="accountPageSize">每页</label><select id="accountPageSize">${[5,10,20,50].map(n=>`<option ${n===pageSize?'selected':''}>${n}</option>`).join('')}</select><button id="accountPrev" ${page===1?'disabled':''}>上一页</button><span>${page} / ${pages}</span><button id="accountNext" ${page>=pages?'disabled':''}>下一页</button></div></footer>`;
 $('accountPageSize').onchange=e=>{pageSize=Number(e.target.value);page=1;draw()};$('accountPrev').onclick=()=>{page--;draw()};$('accountNext').onclick=()=>{page++;draw()};
 $('accountTable').onclick=e=>safe(()=>{const button=e.target.closest('button');if(!button)return;const id=button.dataset;const member=w.members.find(m=>m.id===(id.editMember||id.removeMember||id.copyInvite||id.acceptInvite));
 if(id.flow){const flow=ledgerRows(data,w).find(l=>l.id===id.flow);showDetails('积分流水详情',[['流水号',flow.id],['空间',w.name],['标题',flow.title],['成员',flow.memberName+' / '+flow.memberEmail],['类型',types[flow.type]],['变动积分',(flow.delta>0?'+':'')+num(flow.delta)],['剩余积分',num(flow.balance)],['变动时间',stamp(flow.at)],['关联流水',flow.relatedId||'—'],['关联订单',flow.orderId||'—'],['派送单号',flow.transferId||'—'],['来源',flow.sourceWorkspaceName||'—'],['接收团队',flow.targetWorkspaceName||'—'],['对方流水',flow.linkedLedgerId||'—'],['备注',flow.note||'—'],['说明','本地示例流水，不代表真实交易或已确认奖励额度']])}
 if(id.order){const o=data.orders.find(o=>o.id===id.order);showDetails('订单详情',[['订单号',o.id],['所属空间',w.name],['商品',o.title],['金额','¥'+(o.amountCents/100).toFixed(2)],['状态',orderStates[o.status]],['类型',orderTypes[o.type]],['周期',o.period],['下单时间',stamp(o.createdAt)],['支付时间',stamp(o.paidAt)],['操作人',o.memberName],['充值积分',o.baseCredits??'—'],['赠送积分',o.bonusCredits??'待定'],['说明','本地演示订单，无真实付款']])}
 if(id.editMember)openMember(member);
 if(id.removeMember&&confirm((member.status==='invited'?'取消此成员邀请？':'移除此成员？')+' 历史流水及成员归属仍会保留。')){api.removeMember(w.id,member.id);toast('已更新成员状态')}
 if(id.copyInvite)showInvite(w.id,member);
 if(id.acceptInvite){if(confirm('仅模拟对方接受邀请，不发送邮件，也不代表真实用户已加入。继续？')){api.acceptInvite(w.id,member.id,member.token);toast('已模拟加入当前团队')}}
 });}
function openTransfer(){const data=api.read(),current=api.current(),teams=data.workspaces.filter(w=>w.kind==='team'&&w.members.some(m=>m.id===api.SELF&&m.status==='active'&&['owner','admin'].includes(m.role)));if(!teams.length)return toast('请先创建团队，或切换到可管理的团队');transferWorkspace=current.id;transferRequestId='transfer-'+crypto.randomUUID();$('transferForm').reset();$('transferError').textContent='';$('confirmTransfer').disabled=false;$('transferSourceBalance').textContent=num(api.balance('personal'));$('transferTarget').innerHTML=teams.map(w=>option(w.id,w.name)).join('');$('transferTarget').value=teams.some(w=>w.id===current.id)?current.id:teams[0].id;updateTransferBalance();$('transferDialog').showModal()}
function updateTransferBalance(){safe(()=>{$('transferTargetBalance').textContent='当前团队积分：'+num(api.balance($('transferTarget').value))})}
function openTransferRecords(){const data=api.read(),w=api.current(),rows=data.ledger.filter(l=>l.workspaceId===w.id&&['transfer_out','transfer_in'].includes(l.type)).sort((a,b)=>b.at-a.at);$('transferRecordsCaption').textContent=w.name+' · '+rows.length+' 条派送记录；个人支出与团队收入通过同一派送单号关联。';$('transferRecordList').innerHTML='<div class="ac-table-wrap"><table class="ac-table"><thead><tr>'+['派送单号','来源账号','接收团队','变动积分','操作成员','派送时间','备注'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(l=>'<tr><td>'+E(l.transferId)+'</td><td>'+E(l.memberName)+' · '+E(l.sourceWorkspaceName)+'</td><td>'+E(l.targetWorkspaceName)+'</td><td class="'+(l.delta>0?'positive':'negative')+'">'+(l.delta>0?'+':'')+num(l.delta)+'</td><td>'+E(l.memberName)+'</td><td>'+stamp(l.at)+'</td><td>'+E(l.note||'—')+'</td></tr>').join('')+(rows.length?'':'<tr><td colspan="7" class="ac-empty">暂无派送记录；确认派送后会同时生成个人和团队流水。</td></tr>')+'</tbody></table></div>';$('transferRecordsDialog').showModal()}
$('transferTarget').onchange=updateTransferBalance;
$('transferForm').onsubmit=e=>{e.preventDefault();if($('confirmTransfer').disabled)return;try{if(transferWorkspace!==api.current().id)throw Error('当前空间已变化，请关闭后重新发起派送');$('confirmTransfer').disabled=true;const result=api.transferCredits($('transferTarget').value,$('transferAmount').value,$('transferNote').value,transferRequestId);$('transferDialog').close();toast('已派送 '+num(result.amount)+' 积分，个人与团队记录已同步')}catch(error){$('transferError').textContent=error.message;$('confirmTransfer').disabled=false}};
function showDetails(title,fields){$('detailTitle').textContent=title;$('detailBody').innerHTML='<dl>'+fields.map(([label,value])=>`<div class="ac-detail-grid"><dt>${E(label)}</dt><dd>${E(value)}</dd></div>`).join('')+'</dl>';$('accountDetail').showModal()}
function showInvite(workspaceId,member){const url=api.inviteUrl(workspaceId,member.id);$('detailTitle').textContent='本地演示邀请链接';$('detailBody').innerHTML=`<p>仅在同一浏览器中模拟邀请接受，不发送邮件，不连接线上账号。</p><p class="ac-copy-url">${E(url)}</p><button id="copyInviteUrl" class="ac-primary">复制邀请链接</button>`;$('accountDetail').showModal();$('copyInviteUrl').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copyInviteUrl').textContent='已复制'}catch{$('copyInviteUrl').textContent='请选中上方链接手动复制'}}}
function openTeam(){$('teamForm').reset();$('teamError').textContent='';$('teamDialog').showModal()}
function openMember(member){editing=member?.id||null;formWorkspace=api.current().id;$('memberForm').reset();$('memberError').textContent='';$('memberDialogTitle').textContent=editing?'编辑成员':'邀请成员';$('saveMember').textContent=editing?'保存修改':'创建邀请';$('memberEmail').disabled=!!editing;if(member){$('memberEmail').value=member.email;$('memberNote').value=member.note;$('memberRole').value=member.role;$('memberQuota').value=member.quota??''}$('memberDialog').showModal()}
$('teamForm').onsubmit=e=>{e.preventDefault();try{api.createTeam($('teamName').value);$('teamDialog').close();resetFilters();tab='members';render();toast('已创建团队演示空间')}catch(error){$('teamError').textContent=error.message}};
$('memberForm').onsubmit=e=>{e.preventDefault();try{if(formWorkspace!==api.current().id)throw Error('当前空间已变化，请关闭表单后在目标团队重新操作');const fields={email:$('memberEmail').value,note:$('memberNote').value,role:$('memberRole').value,quota:$('memberQuota').value};if(editing)api.editMember(formWorkspace,editing,fields);else api.invite(formWorkspace,fields);$('memberDialog').close();toast(editing?'已保存成员设置':'已创建待加入邀请，未发送邮件')}catch(error){$('memberError').textContent=error.message}};
$('createTeam').onclick=openTeam;$('workspaceSelect').onchange=e=>safe(()=>{resetFilters();api.switchWorkspace(e.target.value)});
$('rechargeAccount').onclick=()=>{if(window.FashAccountUI)window.FashAccountUI.openRecharge();else toast('充值模块加载中，请稍后再试')};
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>$(button.dataset.close).close();
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',()=>{if(document.activeElement===document.body){const target=dialog.id==='memberDialog'?$('inviteMember'):$('createTeam');(target||$('rechargeAccount')).focus()}});
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
document.querySelectorAll('[data-tab]').forEach(link=>link.onclick=e=>{e.preventDefault();tab=link.dataset.tab;resetFilters();const url=new URL(link.href);history.pushState(null,'',url);render()});
window.addEventListener('popstate',()=>safe(()=>{const params=new URLSearchParams(location.search);tab=titles[params.get('tab')]?params.get('tab'):'credits';resetFilters();if(params.get('workspace')&&params.get('workspace')!==api.current().id)api.switchWorkspace(params.get('workspace'));else render()}));
window.addEventListener('fashmaker-account-changed',()=>safe(()=>{render();if($('transferDialog').open){$('transferSourceBalance').textContent=num(api.balance('personal'));updateTransferBalance()}if($('transferRecordsDialog').open){$('transferRecordsDialog').close();openTransferRecords()}}));
try{const params=new URLSearchParams(location.search);tab=titles[params.get('tab')]?params.get('tab'):'credits';resetFilters();if(params.get('workspace'))api.switchWorkspace(params.get('workspace'));render();if(tab==='credits'&&types[params.get('type')]){filters.type=params.get('type');$('creditType').value=filters.type;draw()}if(tab==='promotion'&&params.has('ref'))openReferralRegistration(params.get('ref'));const token=params.get('invite');if(token&&tab==='members'){const w=api.current(),m=w.members.find(m=>m.token===token&&m.status==='invited');if(m){$('detailTitle').textContent='团队邀请 · 演示';$('detailBody').innerHTML=`<p>邀请 ${E(m.email)} 加入「${E(w.name)}」。仅模拟接受，不代表真实账号登录。</p><button id="acceptLinkInvite" class="ac-primary">模拟接受邀请</button>`;$('accountDetail').showModal();$('acceptLinkInvite').onclick=()=>safe(()=>{api.acceptInvite(w.id,m.id,token);$('accountDetail').close();const url=new URL(location.href);url.searchParams.delete('invite');history.replaceState(null,'',url);toast('已模拟接受团队邀请')})}else toast('该演示邀请已取消、已接受或不可用')}}catch(error){$('accountBody').innerHTML=`<div class="ac-critical">${E(error.message)}</div>`}
})();
