// Shared browser-local account demo. No payment, email or remote account requests.
(()=>{'use strict';if(window.FashAccountStore)return;
const KEY='fashmaker-account-center-v1',SELF='user-ricky',uid=prefix=>prefix+'-'+crypto.randomUUID();
const clone=value=>structuredClone(value),now=()=>Date.now();
function initial(){
 const at=Date.parse('2026-11-13T10:00:00+08:00'),owner=()=>({id:SELF,name:'Ricky Tang',email:'ricky@example.com',note:'团队创建者',role:'owner',status:'active',joinedAt:at-86400000*30,lastLoginAt:at,quota:null});
 const workspaces=[{id:'personal',name:'个人账户',kind:'personal',plan:'自定义模型版',createdAt:at,members:[owner()]},{id:'team-studio',name:'内容工作室',kind:'team',plan:'团队版 · 演示',createdAt:at,members:[owner(),{id:'user-lin',name:'林小夏',email:'lin@example.com',note:'内容运营',role:'member',status:'active',joinedAt:at-86400000*8,lastLoginAt:at-3600000,quota:2000}]},{id:'team-brand',name:'品牌运营组',kind:'team',plan:'团队版 · 演示',createdAt:at,members:[owner()]}];
 const ledger=[],orders=[];
 for(const w of workspaces){const team=w.kind==='team',base=team?3800:400;let offset=0;const add=(id,title,type,delta,memberId=SELF,extra={})=>{ledger.push({id:w.id+'-'+id,workspaceId:w.id,title,type,delta,memberId,memberName:memberId===SELF?'Ricky Tang':'林小夏',memberEmail:memberId===SELF?'ricky@example.com':'lin@example.com',at:at-86400000*6+offset++*3600000,demo:true,...extra})};
  add('initial',team?'新手积分包充值（示例）':'新用户赠送积分（示例）',team?'recharge':'gift',base,SELF,team?{orderId:w.id+'-order-1'}:{});
  add('invite','邀请好友注册奖励（示例）','invite_reward',100);
  add('consume-1','穿搭分离 · 商品平铺图','consume',-80,w.id==='team-studio'?'user-lin':SELF);
  add('consume-2','商品生视频 · 生成任务','consume',-50);
  add('refund-1','商品生视频任务失败退款','refund',50,SELF,{relatedId:w.id+'-consume-2'});
  if(team)orders.push({id:w.id+'-order-1',workspaceId:w.id,title:'新手积分包（示例）',type:'credits',period:'单次',amountCents:3800,status:'paid',createdAt:at-86400000*6,paidAt:at-86400000*6,memberId:SELF,memberName:'Ricky Tang',baseCredits:3800,bonusCredits:0,demo:true});
 }
 return{version:1,currentWorkspaceId:'personal',workspaces,ledger,orders};
}
function read(){const raw=localStorage.getItem(KEY);if(!raw){const data=initial();localStorage.setItem(KEY,JSON.stringify(data));return data}const data=JSON.parse(raw);if(data.version!==1||!Array.isArray(data.workspaces)||!Array.isArray(data.ledger)||!Array.isArray(data.orders)||!data.workspaces.some(w=>w.id===data.currentWorkspaceId))throw Error('账户演示数据无法读取，请检查浏览器存储');return data}
function save(fn){const data=read(),result=fn(data);localStorage.setItem(KEY,JSON.stringify(data));window.dispatchEvent(new Event('fashmaker-account-changed'));return clone(result)}
const workspace=(data,id)=>{const w=data.workspaces.find(w=>w.id===(id||data.currentWorkspaceId));if(!w)throw Error('空间不存在');return w};
function editable(data,id){const w=workspace(data,id),actor=w.members.find(m=>m.id===SELF&&m.status==='active');if(w.kind!=='team')throw Error('个人账户不支持团队成员管理');if(!actor||!['owner','admin'].includes(actor.role))throw Error('当前成员没有管理权限');return w}
function validate(fields){const email=String(fields.email||'').trim().toLowerCase(),note=String(fields.note||'').trim(),role=fields.role||'member',raw=fields.quota;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw Error('请填写有效邮箱');if(note.length>100)throw Error('备注不能超过100字符');if(!['member','admin'].includes(role))throw Error('请选择管理员或成员');const quota=raw===''||raw===null||raw===undefined?null:Number(raw);if(quota!==null&&(!Number.isSafeInteger(quota)||quota<0))throw Error('额度上限须为非负整数，留空表示不限');return{email,note,role,quota}}
const api={KEY,SELF,read:()=>clone(read()),current:()=>clone(workspace(read())),balance(id){const d=read(),w=workspace(d,id);return d.ledger.filter(l=>l.workspaceId===w.id).reduce((sum,l)=>sum+l.delta,0)},usage(id,memberId){const d=read();return Math.max(0,-d.ledger.filter(l=>l.workspaceId===id&&l.memberId===memberId&&['consume','refund'].includes(l.type)).reduce((sum,l)=>sum+l.delta,0))},switchWorkspace(id){return save(d=>{workspace(d,id);d.currentWorkspaceId=id;return id})},createTeam(name){name=String(name||'').trim();if(!name||name.length>50)throw Error('团队名称必填，最多50字符');return save(d=>{if(d.workspaces.some(w=>w.kind==='team'&&w.name===name))throw Error('已有同名团队，请使用其他名称');const at=now(),w={id:uid('team'),name,kind:'team',plan:'团队版 · 演示',createdAt:at,members:[{id:SELF,name:'Ricky Tang',email:'ricky@example.com',note:'团队创建者',role:'owner',status:'active',joinedAt:at,lastLoginAt:at,quota:null}]};d.workspaces.push(w);d.currentWorkspaceId=w.id;return w})},invite(id,fields){const input=validate(fields);return save(d=>{const w=editable(d,id);if(w.members.some(m=>m.email.toLowerCase()===input.email&&['active','invited'].includes(m.status)))throw Error('该邮箱已在团队或已有待加入邀请');const m={id:uid('member'),name:input.email.split('@')[0],...input,status:'invited',invitedAt:now(),joinedAt:null,lastLoginAt:null,token:uid('invite')};w.members.push(m);return m})},editMember(id,memberId,fields){const input=validate(fields);return save(d=>{const w=editable(d,id),m=w.members.find(m=>m.id===memberId);if(!m||m.role==='owner'||!['active','invited'].includes(m.status))throw Error('该成员不可编辑');Object.assign(m,{note:input.note,role:input.role,quota:input.quota});return m})},removeMember(id,memberId){return save(d=>{const w=editable(d,id),m=w.members.find(m=>m.id===memberId);if(!m||m.role==='owner'||!['active','invited'].includes(m.status))throw Error('该成员不可移除');m.status=m.status==='invited'?'canceled':'removed';delete m.token;return m})},acceptInvite(id,memberId,token){return save(d=>{const w=editable(d,id),m=w.members.find(m=>m.id===memberId);if(!m||m.status!=='invited'||m.token!==token)throw Error('邀请已取消、已接受或无效');m.status='active';m.joinedAt=now();m.lastLoginAt=null;delete m.token;return m})},inviteUrl(id,memberId){const w=workspace(read(),id),m=w.members.find(m=>m.id===memberId);if(!m||m.status!=='invited'||!m.token)throw Error('邀请已失效');const url=new URL('account-center.html',location.href);url.search=new URLSearchParams({tab:'members',workspace:w.id,invite:m.token}).toString();return url.href}};
api.transferCredits=function(targetId,rawAmount,note='',requestId){const amount=Number(rawAmount);note=String(note).trim();if(!Number.isSafeInteger(amount)||amount<=0)throw Error('派送积分必须为大于0的整数');if(note.length>200)throw Error('备注不能超过200字符');return save(d=>{const transferId=requestId||uid('transfer');const existing=d.ledger.find(l=>l.transferId===transferId&&l.type==='transfer_out');if(existing){if(existing.counterpartyWorkspaceId!==targetId||existing.delta!==-amount||existing.note!==note)throw Error('派送单号重复但内容不一致');return{transferId,amount:-existing.delta,duplicate:true}}const source=workspace(d,'personal'),target=editable(d,targetId),actor=source.members.find(m=>m.id===SELF&&m.status==='active');if(!actor)throw Error('当前账号不可使用此个人账户');const balance=d.ledger.filter(l=>l.workspaceId===source.id).reduce((s,l)=>s+l.delta,0),targetBalance=d.ledger.filter(l=>l.workspaceId===target.id).reduce((s,l)=>s+l.delta,0);if(amount>balance)throw Error('个人账户剩余积分不足，请先充值');if(!Number.isSafeInteger(targetBalance+amount))throw Error('团队积分超出可用范围');const at=now(),outId=uid('flow'),inId=uid('flow'),base={transferId,sourceWorkspaceId:source.id,sourceWorkspaceName:source.name,targetWorkspaceId:target.id,targetWorkspaceName:target.name,memberId:SELF,memberName:actor.name,memberEmail:actor.email,note,at,demo:true};d.ledger.push({...base,id:outId,workspaceId:source.id,title:'个人派送积分至「'+target.name+'」',type:'transfer_out',delta:-amount,counterpartyWorkspaceId:target.id,counterpartyWorkspaceName:target.name,linkedLedgerId:inId},{...base,id:inId,workspaceId:target.id,title:'收到个人账户 '+actor.name+' 派送积分',type:'transfer_in',delta:amount,counterpartyWorkspaceId:source.id,counterpartyWorkspaceName:source.name,linkedLedgerId:outId});return{transferId,amount,sourceBalance:balance-amount,targetBalance:targetBalance+amount}})};
// Referral rewards and their ledger entries are committed together.
function promotion(data) {
 const saved = data.promotion;
 if (saved?.levels) return saved;
 const legacy = data.ledger.find(entry => entry.id === 'personal-invite');
 const records = legacy ? [{
  id: 'demo-lin', inviterId: SELF, name: '林小夏', at: legacy.at, role: 'customer',
  points: legacy.delta, consumed: 280, rechargeCents: 9900, ledgerId: legacy.id
 }] : [];
 const customerPoints = saved?.rewards?.customer ?? (saved?.rates ? saved.rates.customer * 10 : 100);
 const promoterPoints = saved?.rewards?.promoter ?? (saved?.rates ? saved.rates.promoter * 10 : 200);
 const actor = workspace(data, 'personal').members.find(member => member.id === SELF);
 return {
  customerPoints,
  levels: [{id:'promoter', name:'正式推广员', points:promoterPoints, recipientPoints:0}],
  agents: saved?.role === 'promoter' ? [{id:SELF, name:actor.name, email:actor.email, levelId:'promoter'}] : [],
  records: saved?.records ?? records
 };
}
function promotionIdentity(state, email) {
 const agent = state.agents.find(entry => entry.email === email);
 const level = state.levels.find(entry => entry.id === agent?.levelId);
 return level || {id:'customer',name:'普通用户',points:state.customerPoints,recipientPoints:0};
}
api.promotion = () => {
 const data = read(), state = promotion(data);
 const actor = workspace(data, 'personal').members.find(member => member.id === SELF);
 return clone({...state, identity:promotionIdentity(state,actor.email)});
};
api.agentInvitations = function(agentId) {
 const data = read(), state = promotion(data);
 const agent = state.agents.find(entry => entry.id === agentId);
 if (!agent) throw Error('代理员不存在');
 const actor = workspace(data, 'personal').members.find(member => member.id === SELF);
 // Older demo records were all created from the single personal account.
 const accountId = agent.email === actor.email ? actor.id : null;
 return clone(state.records.filter(record => (record.inviterId ?? SELF) === accountId)
  .sort((a,b) => b.at - a.at));
};
const cashOrderTypes = {membership:'购买版本', credits:'充值流量包'};
api.cashOrderTypes = Object.freeze(cashOrderTypes);
api.cashRewards = function(records) {
 const rows = records.flatMap(record => (record.cashOrders ?? []).map(order => ({...order, name:record.name})));
 const totalCents = rows.reduce((sum,order) => sum + order.rewardCents,0);
 const settledCents = rows.reduce((sum,order)=>sum + (order.settledAt ? order.rewardCents : 0),0);
 return {rows:rows.sort((a,b)=>b.at-a.at),totalCents,settledCents,pendingCents:totalCents-settledCents};
};
api.confirmReferralSettlement = function(agentId, orderId) {
 return save(data => {
  const state = promotion(data);
  const actor = workspace(data,'personal').members.find(member=>member.id===SELF);
  const agent = state.agents.find(entry=>entry.id===agentId && entry.email===actor.email);
  const order = state.records.filter(record=>(record.inviterId ?? SELF)===actor.id)
   .flatMap(record=>record.cashOrders ?? []).find(entry=>entry.id===orderId);
  if (!agent || !order || order.rewardCents <= 0) throw Error('找不到可结算的现金奖励');
  order.settledAt ??= now();
  data.promotion = state;
  return order;
 });
};
api.recordReferralPurchase = function(agentId, referralId, type, amountCents, orderId) {
 if (!Object.hasOwn(cashOrderTypes,type)) throw Error('请选择订单类型');
 if (!Number.isSafeInteger(amountCents) || amountCents <= 0) throw Error('实付金额须大于 0，最多两位小数');
 if (!orderId) throw Error('缺少订单编号');
 return save(data => {
  const state = promotion(data);
  const actor = workspace(data,'personal').members.find(member => member.id === SELF);
  const agent = state.agents.find(entry => entry.id === agentId && entry.email === actor.email);
  const record = state.records.find(entry => entry.id === referralId && (entry.inviterId ?? SELF) === actor.id);
  if (!agent || !record) throw Error('该受邀用户不属于此代理员');
  const duplicate = state.records.flatMap(entry=>entry.cashOrders ?? []).find(order=>order.id===orderId);
  if (duplicate) {
   if (duplicate.referralId !== referralId || duplicate.type !== type || duplicate.amountCents !== amountCents) throw Error('订单编号已存在');
   return duplicate;
  }
  const level = state.levels.find(entry => entry.id === agent.levelId);
  const rateBps = (type === 'membership' ? level.membershipBps : level.creditsBps) ?? 0;
  const rewardCents = Number((BigInt(amountCents) * BigInt(rateBps) + 5000n) / 10000n);
  const rechargeCents = record.rechargeCents + (type === 'credits' ? amountCents : 0);
  if (!Number.isSafeInteger(rechargeCents) ||
      !Number.isSafeInteger(api.cashRewards(state.records).totalCents + rewardCents)) throw Error('累计金额超出可用范围');
  const order = {id:orderId,referralId,type,amountCents,rateBps,rewardCents,at:now()};
  record.cashOrders ??= [];
  record.cashOrders.push(order);
  record.rechargeCents = rechargeCents;
  data.promotion = state;
  return order;
 });
};
api.saveCustomerReward = function(points) {
 if (!Number.isSafeInteger(points) || points < 0) throw Error('请输入非负整数积分');
 return save(data => {
  const state = promotion(data);
  if (state.levels.some(level => level.points <= points)) throw Error('普通用户奖励须低于所有代理级别');
  state.customerPoints = points;
  data.promotion = state;
  return points;
 });
};
api.saveAgentLevel = function({id, name, points, recipientPoints, membershipBps=0, creditsBps=0}) {
 name = name.trim();
 if (!name || name.length > 30) throw Error('请输入 1–30 字的级别名称');
 if (![points,recipientPoints].every(value => Number.isSafeInteger(value) && value >= 0)) {
  throw Error('两项奖励均须为非负整数积分');
 }
 if (![membershipBps,creditsBps].every(rate => Number.isInteger(rate) && rate >= 0 && rate <= 10000)) {
  throw Error('现金奖励比例须为 0–100%，最多两位小数');
 }
 return save(data => {
  const state = promotion(data);
  if (points <= state.customerPoints) throw Error('代理级别奖励须高于普通用户');
  if (name === '普通用户' || state.levels.some(level => level.id !== id && level.name.toLowerCase() === name.toLowerCase())) {
   throw Error('该级别名称已存在');
  }
  const existing = state.levels.find(level => level.id === id);
  if (id && !existing) throw Error('代理级别不存在');
  const level = existing || {id:uid('agent-level')};
  Object.assign(level,{name,points,recipientPoints,membershipBps,creditsBps});
  if (!existing) state.levels.push(level);
  data.promotion = state;
  return level;
 });
};
api.addAgent = function({name,email,levelId}) {
 name = name.trim();
 if (!name || name.length > 40) throw Error('请输入 1–40 字的代理员姓名');
 const input = validate({email});
 return save(data => {
  const state = promotion(data);
  if (!state.levels.some(level => level.id === levelId)) throw Error('请选择有效代理级别');
  if (state.agents.some(agent => agent.email === input.email)) throw Error('该邮箱已登记为代理员');
  const agent = {id:uid('agent'), name, email:input.email, levelId};
  state.agents.push(agent);
  data.promotion = state;
  return agent;
 });
};
api.referralCode = 'FM-RICKY';
api.registerReferral = function(code, rawName, rawEmail) {
 const name = rawName.trim(), email = rawEmail.trim().toLowerCase();
 if (code !== api.referralCode) throw Error('邀请链接无效');
 if (!name || name.length > 40) throw Error('请输入 1–40 字的昵称');
 if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Error('请输入有效的演示邮箱');
 return save(data => {
  const state = promotion(data);
  if (state.records.some(record => record.email === email) ||
      state.agents.some(agent => agent.email === email) ||
      data.workspaces.some(space => space.members.some(member => member.email.toLowerCase() === email))) {
   throw Error('该邮箱已有账户或邀请记录，请使用新的演示邮箱');
  }
  const actor = workspace(data, 'personal').members.find(member => member.id === SELF);
  const identity = promotionIdentity(state,actor.email);
  const points = identity.points, recipientPoints = identity.recipientPoints ?? 0;
  const balance = data.ledger.filter(entry => entry.workspaceId === 'personal').reduce((sum, entry) => sum + entry.delta, 0);
  if (!Number.isSafeInteger(balance + points)) throw Error('奖励超过个人积分余额上限');
  const id = uid('referral'), at = now(), ledgerId = points ? 'personal-' + id : null;
  const recipientLedgerId = recipientPoints ? 'recipient-' + id : null;
  const record = {id, inviterId: actor.id, name, email, at, role: identity.id, roleName: identity.name, points, recipientPoints, recipientLedgerId, consumed: 0, rechargeCents: 0, ledgerId};
  state.records.push(record);
  if (recipientLedgerId) {
   state.recipientLedger ??= [];
   state.recipientLedger.push({
    id:recipientLedgerId, recipientId:id, referralId:id, delta:recipientPoints,
    type:'invite_reward', at
   });
  }
  data.promotion = state;
  if (ledgerId) data.ledger.push({
   id: ledgerId, workspaceId: 'personal', memberId: SELF, memberName: actor.name,
   memberEmail: actor.email, title: '邀请好友注册奖励 · ' + name,
   type: 'invite_reward', delta: points, at, referralId: id, demo: true
  });
  return record;
 });
};
api.recordAgent = entry => save(data => {
  const space = workspace(data, entry.workspaceId);
  const member = space.members.find(item => item.id === SELF && item.status === 'active');
  if (!member) throw Error('空间成员不可用');
  data.agentLogs ??= [];
  if (data.agentLogs.some(item => item.id === entry.id)) return;
  if (!Number.isSafeInteger(entry.points) || entry.points < 0) throw Error('点数无效');
  if (entry.points) {
    if (entry.debug || entry.status !== '成功' || api.balance(space.id) < entry.points) throw Error('无法扣点');
    if (member.quota != null && api.usage(space.id, SELF) + entry.points > member.quota) throw Error('成员额度不足');
    data.ledger.push({
      id: entry.id, workspaceId: space.id, memberId: SELF, memberName: member.name, memberEmail: member.email,
      type: 'consume', title: '选品助手 · ' + entry.name, delta: -entry.points, at: entry.at, demo: true
    });
  }
  data.agentLogs.push({...entry, userId: member.id, user: member.name, space: space.name});
});
window.FashAccountStore=api;
window.addEventListener('storage',e=>{if(e.key===KEY)window.dispatchEvent(new Event('fashmaker-account-changed'))});
})();
