
/* ================= 详情页 ================= */
var PAGES={};
PAGES.order=function(id){
  var o=Api.order(id); if(!o||!Api.orders.canSee(me,o)) return empty('🔒','订单不存在或你无权查看');
  var r=role(), b=Api.user(o.bossId), h=Api.user(o.hunterId), isOwnerH=h&&h.id===me.id, isOwnerB=b.id===me.id;
  var reveal=r==='staff'||isOwnerB||isOwnerH;
  var rel=h?Api.relations.of(b.id,h.id):null;
  var files=o.files.map(Api.file).filter(Boolean);
  var prog=files.filter(function(f){return f.kind==='progress';}), proof=files.filter(function(f){return f.kind==='proof';});
  var canUp=isOwnerH&&['doing','review','dispute'].indexOf(o.status)>=0, canDel=isOwnerH&&o.status==='doing';
  var dsp=o.disputeId?D().disputes.filter(function(d){return d.id===o.disputeId;})[0]:null;
  var html='<div class="card corner oc" style="margin-top:14px"><div class="l1"><span class="ty" style="font-size:19px">'+esc(o.type)+'</span><span class="tag">'+LEVELS[o.level]+'</span><span class="sp"></span>'+badge(o.status)+'</div>'+
    '<div class="row nw"><span class="no">'+o.no+'</span><span class="sp"></span><span class="price" style="font-size:24px">'+money(o.price)+'</span></div>'+
    '<div style="font-size:16px;font-weight:700;margin:8px 0 10px">'+esc(o.target)+'</div>'+
    '<div class="kv"><span>区服</span><span>'+esc(o.server)+'</span><span>游戏账号</span><span>'+(reveal?esc(o.uid)+'（'+esc(o.login)+'）':esc(o.uid.slice(0,2))+'***（接单后可见）')+'</span>'+
    '<span>截止</span><span>'+fmt(o.deadline)+' · '+left(o.deadline)+'</span><span>派单方式</span><span>'+MODE[o.mode]+'</span><span>支付</span><span>'+(o.payMethod==='balance'?'余额支付（平台托管）':'线下收款')+'</span>'+
    (o.note?'<span>备注</span><span>'+esc(o.note)+'</span>':'')+(r==='hunter'||o.status==='settled'?'<span>打手实得</span><span>'+money(o.net||o.price*(100-D().settings.commission)/100)+(o.net?'':'（预估）')+'</span>':'')+'</div></div>';
  html+='<div class="card"><h3>参与方</h3>'+
    '<div class="row nw" style="gap:10px"'+(r==='staff'?' data-act="go" data-page="boss" data-id="'+b.id+'"':'')+'>'+av(b,38)+'<div style="flex:1;min-width:0"><div class="b">'+esc(r==='hunter'&&!isOwnerH?maskName(b.name):b.name)+'</div><div class="xs mut">老板'+(r==='staff'?' · '+b.phone:'')+'</div></div>'+(r==='staff'?'<span class="dim">›</span>':'')+'</div>'+
    '<div style="text-align:center;margin:6px 0" class="xs mut">'+(rel?'⇅ '+relTag(rel):'⇅')+'</div>'+
    (h?'<div class="row nw" style="gap:10px"'+(r!=='hunter'?' data-act="go" data-page="hunter" data-id="'+h.id+'"':'')+'>'+av(h,38,true)+'<div style="flex:1;min-width:0"><div class="b">'+esc(h.name)+' <span class="tag" style="margin:0">'+LEVELS[h.h.level]+'</span></div><div class="xs mut">打手 · ★'+(Api.rating(h)?Api.rating(h).toFixed(1):'—')+(o.status==='assigned'?' · 等待确认':'')+'</div></div>'+(r!=='hunter'?'<span class="dim">›</span>':'')+'</div>':
      '<div class="note">'+(o.status==='hall'?'📢 在接单大厅等待打手抢单':'尚未安排打手')+'</div>')+'</div>';
  if(h&&['doing','review','dispute','done','settled'].indexOf(o.status)>=0) html+='<div class="card"><h3>服务进度 <span class="sp"></span><b style="color:var(--acc)">'+o.progress+'%</b></h3>'+bar(o.progress)+'</div>';
  if(r==='staff'&&o.dispatchInfo) html+='<div class="card"><h3>🤖 自动派单依据 <span class="sp"></span><span class="xs">候选 '+o.dispatchInfo.cands+' 人</span></h3>'+o.dispatchInfo.parts.map(function(p){return '<div class="hbar"><em>'+esc(p[0])+'</em>'+bar(p[1]/35*100)+'<b style="width:40px">+'+p[1]+'</b></div>';}).join('')+'<div class="sm" style="margin-top:6px">总分 <b style="color:var(--acc)">'+o.dispatchInfo.total+'</b> → '+esc(o.dispatchInfo.hunter)+'</div></div>';
  if(h||files.length){
    html+='<div class="card"><h3>📷 进度截图 <span class="xs mut" style="font-weight:400">'+prog.length+' 张</span></h3>'+gallery(prog,{up:canUp?'progress':'',upText:'上传进度',del:canDel,order:o.id,empty:'打手还没有上传进度截图'})+
      '<h3 style="margin-top:14px">✅ 完成凭证 <span class="xs mut" style="font-weight:400">'+proof.length+' 张</span></h3>'+gallery(proof,{up:canUp?'proof':'',upText:'上传凭证',del:canDel,order:o.id,empty:'提交完成前需上传至少 1 张凭证'})+'</div>';
  }
  if(dsp) html+='<div class="card danger"><h3>⚖️ 申诉 <span class="sp"></span>'+(dsp.status==='open'?'<span class="badge b-red">待处理</span>':'<span class="badge b-green">已处理</span>')+'</h3><div class="sm">'+esc(Api.name(dsp.by))+' · '+fmt(dsp.created)+'</div><div style="margin:6px 0">'+esc(dsp.reason)+'</div>'+(dsp.resolution?'<div class="note">处理结果：'+esc(dsp.resolution)+'</div>':'')+'</div>';
  if(o.rating) html+='<div class="card"><h3>⭐ 老板评价</h3><div style="font-size:20px">'+starText(o.rating)+'</div>'+(o.comment?'<div style="margin-top:4px">'+esc(o.comment)+'</div>':'')+'</div>';
  html+='<div class="card"><h3>🕒 订单时间线</h3>'+timeline(o)+'</div>';
  var acts=orderActions(o,r,isOwnerH,isOwnerB);
  if(acts) html+='<div class="actbar"><div class="btns">'+acts+'</div></div>';
  return html;
};
function orderActions(o,r,isH,isB){
  var a=[], B=function(act,txt,cls,perm){ a.push('<button class="btn '+(cls||'')+(perm&&!Api.can(me,perm)?' lock':'')+'" data-act="'+act+'" data-id="'+o.id+'">'+txt+(perm?lockTag(perm):'')+'</button>'); };
  if(r==='hunter'){
    if(o.status==='hall'){ var why=Api.orders.grabCheck(me,o); a.push('<button class="btn p" data-act="grab" data-id="'+o.id+'"'+(why?' disabled':'')+'>⚡ 抢单'+(why?'（'+esc(why)+'）':'')+'</button>'); }
    if(isH&&o.status==='assigned'){ B('refuse','拒绝','d'); B('accept','✅ 接受订单','p'); }
    if(isH&&o.status==='doing'){ B('dispute','申诉','ghost'); B('progress','更新进度'); B('submit','提交完成','p'); }
    if(isH&&o.status==='review') B('dispute','申诉','ghost');
  }
  if(r==='boss'&&isB){
    if(o.status==='hall'||o.status==='assigned') B('cancel','取消订单','d');
    if(o.status==='doing') B('dispute','申诉','d');
    if(o.status==='review'){ B('dispute','申诉','ghost'); B('rework','退回'); B('confirm','✅ 验收通过','p'); }
    if((o.status==='done'||o.status==='settled')&&!o.rating) B('rate','⭐ 评价打手','amb');
    if(o.hunterId&&['doing','review','done','settled'].indexOf(o.status)>=0){ var rel=Api.relations.of(me.id,o.hunterId); if(!rel) a.push('<button class="btn" data-act="fav" data-id="'+o.hunterId+'">☆ 设为常用打手</button>'); }
  }
  if(r==='staff'){
    if(o.status==='hall') B('redispatch','🤖 重新派单','','order.reassign');
    if(['hall','assigned','doing'].indexOf(o.status)>=0) B('reassign',o.status==='hall'?'手动指派':'改派','','order.reassign');
    if(o.status==='dispute') B('resolve-order','⚖️ 处理申诉','p','dispute.resolve');
    if(o.status==='done') B('settle','💸 结算','p','order.settle');
    if(['hall','assigned','doing','dispute'].indexOf(o.status)>=0) B('cancel','取消并退款','d','order.cancel');
  }
  return a.join('');
}
PAGES.hunter=function(id){
  var h=Api.user(id); if(!h||h.role!=='hunter') return empty('🤔','打手不存在');
  var r=role(), ranks=D().files.filter(function(f){return f.ownerId===h.id&&f.kind==='rank';}), certs=D().files.filter(function(f){return f.ownerId===h.id&&f.kind==='cert';});
  var reviews=D().orders.filter(function(o){return o.hunterId===h.id&&o.rating;}).sort(function(a,b){return b.updated-a.updated;});
  var done=D().orders.filter(function(o){return o.hunterId===h.id&&o.status==='settled';});
  var head='<div class="card corner" style="margin-top:14px"><div class="row nw" style="gap:14px">'+av(h,72,true)+'<div style="flex:1;min-width:0"><div class="b" style="font-size:19px">'+esc(h.name)+'</div>'+
    '<div style="margin:4px 0">'+hunterStatus(h)+' <span class="tag" style="margin:0">'+LEVELS[h.h.level]+'</span> '+(r==='boss'?relTag(Api.relations.of(me.id,h.id)):certTag(h.h.cert))+'</div>'+
    '<div class="xs">'+starText(Api.rating(h))+' <span class="mut">'+(Api.rating(h)?Api.rating(h).toFixed(2):'—')+' · '+h.h.rc+' 条评价 · 完成 '+done.length+' 单</span></div></div></div>'+
    '<div class="kv" style="margin-top:12px"><span>游戏段位</span><span>'+esc(h.h.rank||'—')+'</span><span>擅长</span><span>'+h.h.tags.map(function(t){return '<span class="tag acc">'+esc(t)+'</span>';}).join('')+'</span><span>简介</span><span>'+esc(h.h.bio||'—')+'</span>'+
    (r==='staff'?'<span>手机</span><span>'+h.phone+'</span><span>注册</span><span>'+fmt(h.created)+'</span><span>押金</span><span>'+money(h.h.deposit)+'</span><span>余额</span><span>'+money(h.h.balance)+'</span><span>在手订单</span><span>'+Api.activeCount(h.id)+' / '+D().settings.maxc+'</span>':'')+'</div></div>';
  var html=head+'<h2>🏅 段位 / 战绩截图</h2>'+gallery(ranks,{empty:'暂未上传'});
  if(r==='boss'){
    var rel=Api.relations.of(me.id,h.id);
    html+='<h2>💬 老板评价 <span class="tag">'+reviews.length+'</span></h2>'+(reviews.length?'<div class="card">'+reviews.slice(0,10).map(function(o){return '<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row nw"><b class="sm">'+esc(maskName(Api.name(o.bossId)))+'</b><span class="xs">'+starText(o.rating)+'</span><span class="sp"></span><span class="xs dim">'+esc(o.type)+' · '+ago(o.updated)+'</span></div>'+(o.comment?'<div class="sm" style="margin-top:2px">'+esc(o.comment)+'</div>':'')+'</div>';}).join('')+'</div>':empty('💬','还没有评价'));
    html+='<div class="actbar"><div class="btns">'+(rel&&rel.type==='blacklist'?'<button class="btn" data-act="unblack" data-id="'+h.id+'">移出黑名单</button>':
      '<button class="btn d" data-act="black" data-id="'+h.id+'">拉黑</button>'+(rel&&rel.type==='exclusive'?'':'<button class="btn" data-act="fav" data-id="'+h.id+'">'+(rel&&rel.type==='favorite'?'取消常用':'☆ 常用')+'</button>')+'<button class="btn p" data-act="assign-to" data-id="'+h.id+'">🎯 指定派单</button>')+'</div></div>';
    return html;
  }
  /* 管理端 */
  var rels=D().relations.filter(function(x){return x.hunterId===h.id;});
  var os=D().orders.filter(function(o){return o.hunterId===h.id;}).sort(function(a,b){return b.created-a.created;});
  var B=function(act,txt,cls,perm){ return '<button class="btn s '+(cls||'')+(Api.can(me,perm)?'':' lock')+'" data-act="'+act+'" data-id="'+h.id+'">'+txt+lockTag(perm)+'</button>'; };
  html+='<h2>🪪 实名 / 资质材料 '+certTag(h.h.cert)+'</h2>'+gallery(certs,{empty:'未上传资质材料'});
  html+='<div class="card" style="margin-top:12px"><h3>管理操作</h3><div class="btns" style="margin-top:0">'+
    ((h.status==='pending'||h.h.cert==='pending')?B('audit-pass','✅ 审核通过','p','user.audit')+B('audit-reject','驳回','d','user.audit'):'')+
    B('h-edit','编辑等级/标签/押金','','user.edit')+B('h-vio','记违规','','user.edit')+
    (h.status==='banned'?B('unban','解封','','user.ban'):B('ban','封禁','d','user.ban'))+B('rel-add-h','绑定关系','','relation.edit')+'</div></div>';
  html+='<h2>⚠️ 违规记录 <span class="tag">'+h.h.violations.length+'</span></h2>'+(h.h.violations.length?'<div class="card danger">'+h.h.violations.map(function(v){return '<div class="sm" style="padding:5px 0">'+fmt(v.t)+' · '+esc(v.txt)+(v.fine?' · 扣押金 '+money(v.fine):'')+'</div>';}).join('')+'</div>':'<div class="note">无违规记录</div>');
  html+='<h2>🔗 关系 <span class="tag">'+rels.length+'</span></h2>'+(rels.length?rels.map(relCard).join(''):'<div class="note">暂无绑定关系</div>');
  html+='<h2>📦 订单 <span class="tag">'+os.length+'</span></h2>'+orderList(os.slice(0,10),'暂无订单');
  return html;
};
PAGES.boss=function(id){
  var b=Api.user(id); if(!b||b.role!=='boss'||role()!=='staff') return empty('🤔','老板不存在');
  var v=Api.bosses.vip(b), rels=D().relations.filter(function(x){return x.bossId===b.id;}), os=D().orders.filter(function(o){return o.bossId===b.id;}).sort(function(a,c){return c.created-a.created;});
  var B=function(act,txt,cls,perm){ return '<button class="btn s '+(cls||'')+(Api.can(me,perm)?'':' lock')+'" data-act="'+act+'" data-id="'+b.id+'">'+txt+lockTag(perm)+'</button>'; };
  return '<div class="card corner" style="margin-top:14px"><div class="row nw" style="gap:14px">'+av(b,64)+'<div style="flex:1;min-width:0"><div class="b" style="font-size:19px">'+esc(b.name)+' <span class="badge b-'+v[1]+'">'+v[0]+'</span>'+(b.status==='banned'?' <span class="badge b-red">已封禁</span>':'')+'</div><div class="xs mut">'+b.phone+' · 注册 '+fmt(b.created)+'</div></div></div>'+
    '<div class="stats" style="margin-top:12px"><div class="stat"><div class="n amb">'+money(b.b.balance)+'</div><div class="l">余额</div></div><div class="stat"><div class="n">'+money(b.b.spent)+'</div><div class="l">累计消费</div></div><div class="stat"><div class="n">'+os.length+'</div><div class="l">订单</div></div><div class="stat"><div class="n">'+rels.length+'</div><div class="l">关系</div></div></div>'+
    '<div class="btns">'+B('adjust','调整余额','','balance.adjust')+B('rel-add-b','绑定打手','p','relation.edit')+(b.status==='banned'?B('unban','解封','','user.ban'):B('ban','封禁','d','user.ban'))+'</div></div>'+
    '<h2>🔗 打手关系 <span class="tag">'+rels.length+'</span></h2>'+(rels.length?rels.map(relCard).join(''):'<div class="note">暂无专属/常用/黑名单打手</div>')+
    '<h2>📦 订单 <span class="tag">'+os.length+'</span></h2>'+orderList(os.slice(0,12),'暂无订单');
};
PAGES.disputes=function(){
  var ds=D().disputes.slice().sort(function(a,b){return (a.status==='open'?0:1)-(b.status==='open'?0:1)||b.created-a.created;});
  return '<div style="margin-top:14px"></div>'+(Api.can(me,'dispute.resolve')?'':'<div class="banner">🔒 客服可查看申诉，裁决需管理员。</div>')+
    (ds.length?ds.map(function(d){ var o=Api.order(d.orderId);
      return '<div class="card'+(d.status==='open'?' danger':'')+'"><div class="row nw"><b style="flex:1" class="ellip">'+esc(o.type)+' · '+esc(o.target)+'</b>'+(d.status==='open'?'<span class="badge b-red">待处理</span>':'<span class="badge b-green">已处理</span>')+'</div>'+
        '<div class="xs mut" style="margin:4px 0">'+o.no+' · 发起人 '+esc(Api.name(d.by))+' · '+ago(d.created)+'</div><div class="sm">'+esc(d.reason)+'</div>'+(d.resolution?'<div class="note" style="margin-top:6px">'+esc(d.resolution)+'</div>':'')+
        '<div class="btns"><button class="btn s" data-act="go" data-page="order" data-id="'+o.id+'">查看订单</button>'+(d.status==='open'?'<button class="btn s p'+(Api.can(me,'dispute.resolve')?'':' lock')+'" data-act="resolve" data-id="'+d.id+'">处理'+lockTag('dispute.resolve')+'</button>':'')+'</div></div>'; }).join(''):empty('⚖️','没有申诉'));
};
PAGES.settle=function(){
  var list=D().orders.filter(function(o){return o.status==='done';}), c=D().settings.commission;
  var sum=list.reduce(function(a,o){return a+o.price;},0);
  var recent=D().orders.filter(function(o){return o.status==='settled';}).sort(function(a,b){return b.settledAt-a.settledAt;}).slice(0,8);
  return '<div class="stats" style="margin-top:14px"><div class="stat"><div class="n">'+list.length+'</div><div class="l">待结算订单</div></div><div class="stat"><div class="n amb">'+money(sum)+'</div><div class="l">订单金额</div></div><div class="stat"><div class="n">'+money(sum*(100-c)/100)+'</div><div class="l">应付打手</div></div><div class="stat"><div class="n">'+money(sum*c/100)+'</div><div class="l">平台抽成 '+c+'%</div></div></div>'+
    (list.length?'<div class="btns"><button class="btn p blk'+(Api.can(me,'order.settle')?'':' lock')+'" data-act="settle-all">一键结算全部'+lockTag('order.settle')+'</button></div>':'')+
    '<h2>待结算</h2>'+(list.length?list.map(function(o){return '<div class="card"><div class="row nw"><div style="flex:1;min-width:0" data-act="go" data-page="order" data-id="'+o.id+'"><div class="b ellip">'+esc(o.type)+' · '+esc(o.target)+'</div><div class="xs mut">'+o.no+' · '+esc(Api.name(o.hunterId))+' · 实得 '+money(o.price*(100-c)/100)+'</div></div><button class="btn s p'+(Api.can(me,'order.settle')?'':' lock')+'" data-act="settle" data-id="'+o.id+'">结算'+lockTag('order.settle')+'</button></div></div>';}).join(''):empty('✅','没有待结算订单'))+
    '<h2>最近结算</h2>'+(recent.length?'<div class="card">'+recent.map(function(o){return '<div class="row nw" style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="ellip" style="flex:1">'+esc(Api.name(o.hunterId))+' · '+esc(o.type)+'</span><span class="xs mut">'+fmt(o.settledAt)+'</span><b style="width:66px;text-align:right">'+money(o.net)+'</b></div>';}).join('')+'</div>':'');
};
PAGES.withdraws=function(){
  var ws=D().withdrawals.slice().sort(function(a,b){return (a.status==='pending'?0:1)-(b.status==='pending'?0:1)||b.created-a.created;});
  var st={pending:['待审核','amber'],paid:['已打款','green'],rejected:['已驳回','red']};
  return '<div class="note" style="margin-top:14px">模拟流程：打手申请时已从余额冻结；通过即视为已打款，驳回会退回余额。</div><div style="margin-top:10px"></div>'+
    (ws.length?ws.map(function(w){ var h=Api.user(w.hunterId);
      return '<div class="card"><div class="row nw">'+av(h,36)+'<div style="flex:1;min-width:0"><div class="b">'+esc(h.name)+' · '+money(w.amount)+'</div><div class="xs mut">'+fmt(w.created)+' · 当前余额 '+money(h.h.balance)+'</div></div><span class="badge b-'+st[w.status][1]+'">'+st[w.status][0]+'</span></div>'+
        (w.status==='pending'?'<div class="btns"><button class="btn s d'+(Api.can(me,'withdraw.handle')?'':' lock')+'" data-act="wd-no" data-id="'+w.id+'">驳回'+lockTag('withdraw.handle')+'</button><button class="btn s p'+(Api.can(me,'withdraw.handle')?'':' lock')+'" data-act="wd-ok" data-id="'+w.id+'">通过并打款'+lockTag('withdraw.handle')+'</button></div>':'')+'</div>'; }).join(''):empty('🏧','没有提现申请'));
};
PAGES.settings=function(){
  var s=D().settings, u=Store.usage(), canS=Api.can(me,'settings');
  return (canS?'':'<div class="banner" style="margin-top:14px">🔒 客服只能查看设置，修改需管理员。</div>')+
    '<form data-form="settings" style="margin-top:14px"><div class="card"><h3>派单与结算</h3>'+
    '<div class="row nw" style="margin-bottom:12px"><div style="flex:1"><div class="b">自动派单</div><div class="xs mut">关闭后「系统派单」的订单直接进大厅</div></div><label><input type="checkbox" name="auto"'+(s.auto?' checked':'')+' style="width:22px;height:22px;accent-color:#b6f24a"></label></div>'+
    '<div class="grid2"><div class="field"><label class="fl">平台抽成（%）</label><input class="inp" type="number" name="commission" min="0" max="60" value="'+s.commission+'"></div><div class="field"><label class="fl">每人同时接单上限</label><input class="inp" type="number" name="maxc" min="1" max="10" value="'+s.maxc+'"></div></div></div>'+
    '<div class="card"><h3>订单类型与基础价（老板发单时的建议价 = 基础价 × 难度系数）</h3>'+s.types.map(function(t,i){return '<div class="grid2" style="margin-bottom:8px"><input class="inp" name="tname'+i+'" value="'+esc(t.name)+'" maxlength="8"><input class="inp" type="number" name="tbase'+i+'" value="'+t.base+'" min="1"></div>';}).join('')+
    '<div class="xs mut">难度系数：普通 ×'+s.levelMul[1]+' / 进阶 ×'+s.levelMul[2]+' / 高难 ×'+s.levelMul[3]+'</div></div>'+
    '<button class="btn p blk'+(canS?'':' lock')+'" type="submit" style="margin-top:12px;height:48px">保存设置'+lockTag('settings')+'</button></form>'+
    '<div class="card" style="margin-top:12px"><h3>演示存储</h3><div class="sm">本地数据约 '+(u.chars/1e6).toFixed(2)+' M 字符（上限约 '+(STORAGE_SOFT_LIMIT/1e6).toFixed(1)+' M），含上传图片 '+u.files+' 张；'+(Store.persistOk?'已保存到本机浏览器':'<b style="color:var(--red)">当前仅保存在内存</b>')+'。</div><div class="btns"><button class="btn d" data-act="reset">重置演示数据</button></div></div>';
};
PAGES.oplog=function(){
  if(!Api.can(me,'oplog')) return '<div class="banner" style="margin-top:14px">🔒 操作日志仅管理员可查看。</div>';
  var l=D().oplogs.slice().sort(function(a,b){return b.t-a.t;});
  return '<div class="card" style="margin-top:14px">'+(l.length?'<ul class="tl">'+l.map(function(x){return '<li><div><span class="w">'+esc(x.who)+'</span><span class="t">'+fmt(x.t)+'</span></div><div class="x">'+esc(x.txt)+'</div></li>';}).join('')+'</ul>':'暂无')+'</div>';
};
PAGES.notices=function(){ return VIEWS.hunter.msg(); };
PAGES.newOrder=function(){
  if(!Api.can(me,'order.create')) return empty('🔒','无权限');
  return '<div class="banner info" style="margin-top:14px">✍️ 客服代录：老板在微信/电话下单后，由客服录入并选择派单方式。</div><div class="card">'+orderForm('staff')+'</div>';
};
