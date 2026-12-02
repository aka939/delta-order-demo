
/* ================= 详情页（用户端 + 管理端共用订单详情） ================= */
PAGES.order=function(id){
  var o=Api.order(id); if(!o||!Api.orders.canSee(me,o)) return empty('🔒','订单不存在或无权查看');
  var r=role(), isH=me.id===o.hunterId, isB=me.id===o.bossId, staff=r==='staff';
  var files=o.files.map(Api.file).filter(Boolean), prog=files.filter(function(f){return f.kind==='progress';}), proof=files.filter(function(f){return f.kind==='proof';});
  var canUp=isH&&['doing','review','aftersale'].indexOf(o.status)>=0, canDel=isH&&['doing','review'].indexOf(o.status)>=0;
  var net=o.net||Api.netOf(o), ex=Api.extrasSum(o);
  var h='<div class="card" style="margin-top:12px"><div class="row nw"><span class="tag">'+esc(o.type)+'</span><span class="tag">'+LEVELS[o.level]+'</span>'+badge(o.status)+(o.parentId?'<span class="badge b-acc">续单</span>':'')+'<span class="sp"></span><b style="font-size:20px">'+money(o.price+ex)+'</b></div>'+
    '<div class="b" style="font-size:16px;margin:10px 0 8px">'+esc(o.target)+'</div><div class="kv">'+
    '<span>订单号</span><span>'+o.no+'</span><span>玩家 ID</span><span>'+esc(o.uid)+'</span><span>区服</span><span>'+esc(o.server)+'</span><span>截止</span><span>'+fmt(o.deadline)+' · '+left(o.deadline)+'</span><span>派单方式</span><span>'+MODE[o.mode]+'</span>'+
    '<span>发单人</span><span>'+esc(Api.name(o.bossId))+'</span><span>接单人</span><span>'+(o.hunterId?esc(Api.name(o.hunterId)):'—')+'</span>'+(o.note?'<span>备注</span><span>'+esc(o.note)+'</span>':'')+
    (ex?'<span>补追缴</span><span>'+money(ex)+'</span>':'')+((isH||staff)&&o.hunterId?'<span>接单人实得</span><span>'+money(net)+(o.net?'':'（按当前费率预估）')+'</span>':'')+
    (o.parentId?'<span>原订单</span><span><a href="#" data-act="go" data-page="order" data-id="'+o.parentId+'">查看原单 ›</a></span>':'')+'</div></div>';
  if(o.status==='cancelReq'&&o.cancelReq) h+='<div class="banner red"><b>'+esc(Api.name(o.cancelReq.by))+' 申请取消</b>：'+esc(o.cancelReq.reason)+'<br><span class="xs">'+(o.cancelReq.by===me.id?'等待对方或客服处理':'对方同意后全额退款；拒绝则订单继续')+'</span></div>';
  if(o.after) h+='<div class="banner '+(o.status==='aftersale'?'red':'green')+'"><b>售后'+(o.status==='aftersale'?'处理中':'已处理')+'</b>：'+esc(Api.name(o.after.by))+' · '+esc(o.after.reason)+(o.after.decision?'<br>处理结果：'+({continue:'继续服务',complete:'判定完成',refund:'退款'}[o.after.decision])+(o.after.note?'（'+esc(o.after.note)+'）':''):'')+'</div>';
  if(o.extras&&o.extras.length) h+='<div class="card"><h3>补追缴记录</h3>'+o.extras.map(function(x){return '<div class="row nw sm" style="padding:4px 0"><span class="badge '+(x.kind==='追缴'?'b-red':'b-amb')+'">'+x.kind+'</span><span class="mid">'+esc(x.note)+'</span><b>'+money(x.amt)+'</b></div>';}).join('')+'</div>';
  if(o.hunterId&&o.status!=='cancel') h+='<div class="card"><div class="row nw" style="margin-bottom:8px"><b class="mid">服务进度</b><b class="acc">'+o.progress+'%</b></div><div class="bar"><i style="width:'+o.progress+'%"></i></div></div>';
  if(o.hunterId&&(files.length||canUp)) h+='<div class="card"><h3>📷 进度截图 <span class="tag">'+prog.length+'</span></h3>'+gallery(prog,{up:canUp?'progress':'',upText:'上传进度',del:canDel,order:o.id,empty:'暂无进度截图'})+
    '<h3 style="margin-top:12px">✅ 完成凭证 <span class="tag">'+proof.length+'</span></h3>'+gallery(proof,{up:canUp?'proof':'',upText:'上传凭证',del:canDel,order:o.id,empty:'提交完成前需上传至少 1 张'})+'</div>';
  if(o.rating) h+='<div class="card"><h3>评价</h3><div>'+starText(o.rating.stars)+' <span class="sm">'+esc(o.rating.text||'')+'</span></div></div>';
  if(staff&&o.dispatchInfo) h+='<div class="card"><h3>🤖 自动派单候选</h3>'+o.dispatchInfo.map(function(x,i){return '<div class="row nw sm" style="padding:3px 0"><span class="mid">'+(i+1)+'. '+esc(Api.name(x.id))+'</span><b>'+x.score+' 分</b></div>';}).join('')+'</div>';
  h+='<div class="card"><h3>订单时间线</h3>'+timeline(o.logs)+'</div>';
  var acts=orderActions(o,isH,isB,staff);
  if(acts) h+='<div class="actbar"><div class="in">'+acts+'</div></div>';
  return h;
};
function orderActions(o,isH,isB,staff){
  var a=[], B=function(act,txt,cls){ a.push('<button class="btn '+(cls||'')+'" data-act="'+act+'" data-id="'+o.id+'">'+txt+'</button>'); }, s=o.status;
  if(staff){
    if(s==='hall'&&can('order.assign')){ B('redispatch','🤖 重新派单'); B('assign','手动指派','p'); }
    if((s==='assigned'||s==='doing')&&can('order.assign')) B('assign','改派');
    if(s==='cancelReq'&&can('order.cancel')){ B('cr-no','驳回取消'); B('cr-ok','同意取消并退款','dd'); }
    if(s==='aftersale'&&can('aftersale.handle')) B('resolve','⚖️ 处理售后','p');
    if(s==='done'&&can('settle.handle')) B('settle','💸 结算','p');
    if(['doing','review','cancelReq','aftersale'].indexOf(s)>=0&&o.hunterId&&can('order.manual')) B('manual','手动结单');
    if(o.hunterId&&['cancel','asdone','hall'].indexOf(s)<0&&can('order.extra')) B('extra','追缴');
    if(['hall','assigned','doing'].indexOf(s)>=0&&can('order.cancel')) B('cancel','取消并退款','d');
    return a.join('');
  }
  if(s==='hall'&&!isB) B('grab','⚡ 抢单','p');
  if(isH&&s==='assigned'){ B('refuse','拒绝','d'); B('accept','✅ 接单','p'); }
  if(isH&&s==='doing'){ B('cr-req','申请取消','ghost'); B('progress','更新进度'); B('submit','提交完成','p'); }
  if(isH&&(s==='review'||s==='done')) B('after','售后','ghost');
  if(isB&&(s==='hall'||s==='assigned')) B('cancel','取消订单','d');
  if(isB&&s==='doing'){ B('cr-req','申请取消','ghost'); B('after','售后','ghost'); B('extra','补款'); }
  if(isB&&s==='review'){ B('after','售后','ghost'); B('rework','退回'); B('confirm','✅ 验收','p'); }
  if(s==='cancelReq'&&o.cancelReq&&o.cancelReq.by!==me.id&&(isB||isH)){ B('cr-no','拒绝取消'); B('cr-ok','同意取消','dd'); }
  if(isB&&['done','settled','manual','asdone'].indexOf(s)>=0){ if(!o.rating) B('rate','⭐ 评价','amb'); if(s==='settled'||s==='done') B('after','售后','ghost'); B('renew','续单','p'); if(s!=='asdone') B('extra','补款'); }
  if(isB&&o.hunterId&&!Api.relations.of(me.id,o.hunterId)&&s!=='hall') a.push('<button class="btn" data-act="fav" data-id="'+o.hunterId+'">☆ 收藏</button>');
  return a.join('');
}
PAGES.newOrder=function(){ return '<div style="height:12px"></div>'+(role()==='staff'?orderForm('staff'):orderForm('user')); };
PAGES.staffOrder=function(){ return '<div style="height:12px"></div>'+orderForm('staff'); };

PAGES.user=function(id){
  if(role()==='staff') return staffUser(id);
  var u=Api.user(id); if(!u||u.kind!=='user') return empty('🤔','用户不存在');
  var self=u.id===me.id, r=Api.relations.of(me.id,u.id), st=Api.users.stats(u);
  var revs=D().orders.filter(function(o){return o.hunterId===u.id&&o.rating;}).sort(function(a,b){return b.rating.t-a.rating.t;});
  return '<div class="card" style="margin-top:12px"><div class="prof">'+av(u,58)+'<div class="mid"><div class="nm">'+esc(u.name)+' '+relTag(r)+'</div><div class="xs mut">'+LEVELS[u.level]+' · '+esc(u.rank||'未填段位')+' · '+(u.online&&u.status==='active'?'<span class="green">接单中</span>':'休息中')+'</div></div></div>'+
    (u.bio?'<div class="sm mut" style="margin-top:10px">'+esc(u.bio)+'</div>':'')+'<div class="row" style="gap:6px;margin-top:10px">'+u.tags.map(function(t){return '<span class="tag">'+esc(t)+'</span>';}).join('')+(Api.takeGate(u).length?'<span class="badge b-gray">未完成接单认证</span>':'<span class="badge b-green">可接单</span>')+'</div>'+
    '<div class="stats c3" style="margin-top:12px"><div class="stat"><div class="n">'+(Api.rating(u)?Api.rating(u).toFixed(1):'—')+'</div><div class="l">评分</div></div><div class="stat"><div class="n">'+st.takeDone+'</div><div class="l">接单完成</div></div><div class="stat"><div class="n">'+Api.relations.coop(me.id,u.id)+'</div><div class="l">与我合作</div></div></div>'+
    (self?'':'<div class="btns"><button class="btn p" data-act="assign-to" data-id="'+u.id+'">🎯 指定他接单</button>'+(r&&r.type==='blacklist'?'<button class="btn" data-act="unblack" data-id="'+u.id+'">移出黑名单</button>':(r&&r.type==='exclusive'?'':'<button class="btn" data-act="fav" data-id="'+u.id+'">'+(r&&r.type==='favorite'?'取消收藏':'☆ 收藏')+'</button>')+'<button class="btn d" data-act="black" data-id="'+u.id+'">拉黑</button>')+'</div>')+'</div>'+
    '<h2>段位 / 战绩</h2>'+gallery(u.rankFiles,{empty:'暂未上传'})+
    '<h2>收到的评价 <span class="tag">'+revs.length+'</span></h2>'+(revs.length?'<div class="menu">'+revs.slice(0,8).map(function(o){return '<div class="li"><div class="mid"><div>'+starText(o.rating.stars)+' <span class="sm">'+esc(o.rating.text||'')+'</span></div><div class="s">'+esc(Api.name(o.bossId).slice(0,1))+'** · '+esc(o.type)+' · '+fmt(o.rating.t)+'</div></div></div>';}).join('')+'</div>':'<div class="note">暂无评价</div>');
};
PAGES.wallet=function(){
  var l=D().ledger.filter(function(x){return x.userId===me.id;}).sort(function(a,b){return b.t-a.t;}), w=D().withdrawals.filter(function(x){return x.userId===me.id;}).sort(function(a,b){return b.t-a.t;});
  return '<div class="card" style="margin-top:12px"><div class="xs mut">账户余额（发单支付、接单收入共用）</div><div style="font-size:28px;font-weight:700">'+money2(me.balance)+'</div><div class="btns"><button class="btn p" data-act="recharge">充值</button><button class="btn" data-act="withdraw">提现</button></div></div>'+
    (w.length?'<h2>提现记录</h2><div class="menu">'+w.map(function(x){return '<div class="li"><div class="mid"><div class="t">'+money(x.amount)+'</div><div class="s">'+fmt(x.t)+'</div></div>'+({pending:'<span class="badge b-amb">审核中</span>',paid:'<span class="badge b-green">已打款</span>',rejected:'<span class="badge b-red">已驳回</span>'}[x.status])+'</div>';}).join('')+'</div>':'')+
    '<h2>账单</h2>'+(l.length?'<div class="menu">'+l.slice(0,50).map(function(x){return '<div class="li"'+(x.orderId?' data-act="go" data-page="order" data-id="'+x.orderId+'"':'')+'><div class="mid"><div class="t">'+esc(x.type)+'</div><div class="s">'+fmt(x.t)+'</div></div><b class="'+(x.amount>0?'green':'')+'">'+(x.amount>0?'+':'')+money(x.amount)+'</b></div>';}).join('')+'</div>':empty('🧾','暂无账单'));
};
PAGES.deposit=function(){
  var s=D().settings, rq=D().depositReqs.filter(function(x){return x.userId===me.id;}).sort(function(a,b){return b.t-a.t;});
  return '<div class="card" style="margin-top:12px"><div class="xs mut">保证金余额</div><div style="font-size:28px;font-weight:700">'+money2(me.deposit)+'</div><div class="xs mut">账户余额 '+money(me.balance)+'</div><div class="btns"><button class="btn p" data-act="dep-pay">缴纳保证金</button><button class="btn" data-act="dep-back">转回余额</button></div></div>'+
    '<div class="note">· 接单、发布拼单、申请拼单需保证金达到 '+money(s.depositMin)+'<br>· 发单超过 '+s.freePost+' 单后，也需要保证金达到 '+money(s.depositMin)+'<br>· 违规可能扣除保证金；转回余额需没有进行中的接单，并由平台审核</div>'+
    (rq.length?'<h2>转回申请</h2><div class="menu">'+rq.map(function(x){return '<div class="li"><div class="mid"><div class="t">'+money(x.amount)+'</div><div class="s">'+fmt(x.t)+'</div></div>'+({pending:'<span class="badge b-amb">审核中</span>',done:'<span class="badge b-green">已到账</span>',rejected:'<span class="badge b-red">已驳回</span>'}[x.status])+'</div>';}).join('')+'</div>':'');
};
PAGES.rate=function(){
  var t=Api.tierOf(me), ts=D().settings.tiers, pct=t.next?Math.min(100,Math.round(t.v/t.next.min*100)):100;
  return '<div class="card" style="margin-top:12px"><div class="xs mut">当前费率档（平台服务费）</div><div style="font-size:24px;font-weight:700">'+esc(t.cur.name)+' · '+t.cur.rate+'%</div>'+
    '<div class="sm" style="margin:10px 0 6px">近 30 天接单完成 <b>'+money(t.v)+'</b>'+(t.next?'，再完成 '+money(t.next.min-t.v)+' 升级「'+esc(t.next.name)+'」':'，已是最高档')+'</div><div class="bar"><i style="width:'+pct+'%"></i></div></div>'+
    '<h2>费率阶梯</h2><div class="menu">'+ts.map(function(x){return '<div class="li"><div class="mid"><div class="t">'+esc(x.name)+(x.name===t.cur.name?' <span class="badge b-acc">当前</span>':'')+'</div><div class="s">近 30 天接单完成 ≥ '+money(x.min)+'</div></div><b>'+x.rate+'%</b></div>';}).join('')+'</div><div class="note">示例规则：结算时按接单人当前档位扣除平台服务费，实得 = 订单金额 ×（1 − 费率）。</div>';
};
PAGES.contract=function(kind){
  kind=kind||'take'; var s=D().settings, take=kind==='take', signed=take?me.contract==='signed':me.postContract==='signed', rs=Api.realState(me);
  var pre=take?[['绑定手机号',me.phoneBound,'phone'],['完成实人认证',rs==='ok','real']]:[['绑定手机号',me.phoneBound,'phone']];
  return '<div class="seg" style="margin-top:12px"><button class="'+(take?'on':'')+'" data-act="go-replace" data-page="contract" data-id="take">接单合同</button><button class="'+(!take?'on':'')+'" data-act="go-replace" data-page="contract" data-id="post">发单合同</button></div>'+
    '<div class="card"><div class="row nw"><b class="mid">'+(take?'接单服务合同（示例）':'发单服务合同（示例）')+'</b>'+(signed?'<span class="badge b-green">已签署</span>':'<span class="badge b-gray">未签署</span>')+'</div>'+
    '<div class="sm mut" style="margin-top:8px;line-height:1.8">'+(take?'1. 接单人需如实上传进度截图与完成凭证；<br>2. 禁止私下交易，违规将扣除保证金；<br>3. 平台按费率阶梯收取服务费，结算后到账；<br>4. 签署后恢复接单资格。':'1. 发单人需如实描述需求，订单款项由平台托管；<br>2. 前 '+s.freePost+' 单免签发单合同且免 '+money(s.depositMin)+' 保证金；当前有效发单 '+Api.postedCount(me)+' 单；<br>3. 恶意售后、拖延验收将影响信用。')+'</div>'+
    '<div class="note" style="margin-top:10px">这是演示用的示例条款，正式合同请由法务起草；正式版可接入电子签服务。</div></div>'+
    '<h2>签署前置条件</h2><div class="menu">'+pre.map(function(p){return '<div class="li" data-act="todo" data-v="'+p[2]+'"><div class="mid"><div class="t">'+p[0]+'</div></div>'+(p[1]?'<span class="badge b-green">已完成</span>':'<span class="btn s">去完成</span>')+'</div>';}).join('')+'</div>'+
    (signed?'':'<label class="row nw sm" style="margin:12px 2px"><input type="checkbox" id="agree" style="accent-color:var(--acc);width:18px;height:18px"> 我已阅读并同意以上条款</label><button class="btn p blk" style="height:46px" data-act="sign" data-v="'+kind+'">签署'+(take?'接单':'发单')+'合同</button>');
};
PAGES.real=function(){
  var rs=Api.realState(me);
  return '<div class="card" style="margin-top:12px"><div class="row nw"><b class="mid">实人认证</b>'+realTag(me)+'</div><div class="xs mut" style="margin-top:4px">'+(rs==='ok'?'有效期至 '+fmt(me.real.due):rs==='expired'?'认证已逾期，请重新提交':rs==='pending'?'已提交，等待平台审核':'接单前需要完成实人认证')+'</div></div>'+
    (rs==='pending'||rs==='ok'?'':'<div class="card"><h3>① 上传实人 / 资质材料</h3>'+gallery(me.certFiles,{up:'cert',upText:'上传材料',del:true})+'<div class="xs mut" style="margin-top:6px">演示里请上传任意截图，不要上传真实证件。</div>'+
      '<h3 style="margin-top:14px">② 填写信息</h3><form data-form="real"><div class="grid2"><div class="field"><label class="fl">姓名</label><input class="inp" name="rn" maxlength="10" placeholder="示例：张三"></div><div class="field"><label class="fl">证件号后 4 位</label><input class="inp" name="tail" maxlength="4" placeholder="如 1234"></div></div><button class="btn p blk" type="submit">提交认证</button></form></div>');
};
PAGES.ann=function(){ return '<div style="height:12px"></div>'+annList(); };
PAGES.act=function(){
  var b=Api.content.board(), myi=-1; b.forEach(function(x,i){ if(x.u.id===me.id) myi=i; });
  return '<div style="height:12px"></div>'+D().activities.map(function(a){ var on=a.end>Date.now(); return '<div class="card"><div class="row nw"><b class="mid">'+esc(a.title)+'</b>'+(on?'<span class="badge b-green">进行中</span>':'<span class="badge b-gray">已结束</span>')+'</div><div class="sm mut" style="margin-top:6px">'+esc(a.desc)+'</div>'+(a.reward?'<div class="sm" style="margin-top:6px">🎁 '+esc(a.reward)+'</div>':'')+'<div class="xs dim" style="margin-top:6px">'+fmt(a.start)+' ~ '+fmt(a.end)+'</div></div>'; }).join('')+
    '<h2>我的进度</h2><div class="card"><div class="sm">近 14 天接单金额 <b>'+money(myi>=0?b[myi].v:0)+'</b>，当前排名 <b>'+(myi>=0?'第 '+(myi+1)+' 名':'未上榜')+'</b></div></div>'+
    '<h2>榜单</h2><div class="menu">'+(b.length?b.slice(0,10).map(function(x,i){return '<div class="li"><b style="width:18px">'+(i+1)+'</b>'+av(x.u,32)+'<div class="mid t">'+esc(x.u.name)+'</div><b>'+money(x.v)+'</b></div>';}).join(''):'<div class="li">暂无数据</div>')+'</div>';
};
PAGES.invite=function(){
  var inv=Api.users.list().filter(function(u){return u.invitedBy===me.id;});
  return '<div class="card" style="margin-top:12px;text-align:center"><div class="xs mut">我的邀请码</div><div style="font-size:26px;font-weight:700;letter-spacing:2px">'+me.inviteCode+'</div><div class="xs mut">好友注册时填写即可绑定（奖励规则见活动中心）</div></div>'+
    '<h2>邀请记录 <span class="tag">'+inv.length+'</span></h2>'+(inv.length?'<div class="menu">'+inv.map(function(u){var st=Api.users.stats(u);return '<div class="li">'+av(u,34)+'<div class="mid"><div class="t">'+esc(u.name)+'</div><div class="s">注册于 '+fmt(u.created)+'</div></div>'+(st.postDone+st.takeDone?'<span class="badge b-green">已完成首单</span>':'<span class="badge b-gray">未完成首单</span>')+'</div>';}).join('')+'</div>':empty('🎟️','还没有邀请记录'));
};
PAGES.rels=function(){
  var t=fv('rtab','exclusive'), mine=D().relations.filter(function(r){return r.bossId===me.id&&r.type===t;}), fans=D().relations.filter(function(r){return r.hunterId===me.id&&r.type!=='blacklist';});
  return '<div style="height:12px"></div>'+seg('rtab',[['exclusive','我的专属'],['favorite','我的收藏'],['blacklist','黑名单']],'exclusive')+
    (mine.length?mine.map(function(r){var u=Api.user(r.hunterId);return '<div class="li" data-act="go" data-page="user" data-id="'+u.id+'">'+av(u,40)+'<div class="mid"><div class="t">'+esc(u.name)+' '+relTag(r)+'</div><div class="s">合作 '+Api.relations.coop(me.id,u.id)+' 单 · '+ago(r.created)+(r.note?' · '+esc(r.note):'')+'</div></div><span class="dim">›</span></div>';}).join(''):empty('🔗',t==='exclusive'?'暂无专属接单人（需联系客服设置）':t==='favorite'?'还没有收藏接单人':'黑名单为空'))+
    '<h2>把我设为专属 / 收藏的发单人 <span class="tag">'+fans.length+'</span></h2>'+(fans.length?'<div class="menu">'+fans.map(function(r){return '<div class="li">'+av(Api.user(r.bossId),32)+'<div class="mid t">'+esc(Api.name(r.bossId))+'</div>'+relTag(r)+'</div>';}).join('')+'</div>':'<div class="note">暂无</div>');
};
PAGES.find=function(){
  var s=D().settings, list=Api.users.list().filter(function(u){ var t=fv('ftype','all'); return u.id!==me.id&&u.status==='active'&&(t==='all'||u.tags.indexOf(t)>=0)&&(!fv('fon',0)||u.online)&&match('fq',[u.name,u.rank]); })
    .sort(function(a,b){ return (b.online-a.online)||(Api.rating(b)-Api.rating(a)); });
  return '<div style="height:12px"></div>'+search('fq','搜索昵称 / 段位','<button class="btn'+(fv('fon',0)?' p':'')+'" data-act="chip" data-k="fon" data-v="'+(fv('fon',0)?0:1)+'" style="height:38px;flex:none">只看接单中</button>')+
    chips('ftype',[['all','全部']].concat(s.types.map(function(t){return [t.name,t.name];})),'all')+(list.length?list.map(function(u){return userLi(u);}).join(''):empty('🔍','没有找到'));
};
PAGES.profile=function(){
  return '<form data-form="profile" style="margin-top:12px"><div class="card"><div class="field"><label class="fl">昵称</label><input class="inp" name="name" maxlength="12" value="'+esc(me.name)+'"></div>'+
    '<div class="field"><label class="fl">游戏段位</label><input class="inp" name="rank" maxlength="30" value="'+esc(me.rank)+'"></div><div class="field"><label class="fl">简介</label><textarea class="inp" name="bio" rows="3" maxlength="80">'+esc(me.bio)+'</textarea></div>'+
    '<div class="field"><label class="fl">擅长（影响系统派单）</label><div class="pick">'+D().settings.types.map(function(t){return '<label><input type="checkbox" name="tags" value="'+esc(t.name)+'"'+(me.tags.indexOf(t.name)>=0?' checked':'')+'><span>'+esc(t.name)+'</span></label>';}).join('')+'</div></div>'+
    '<button class="btn p blk" type="submit">保存</button></div></form>';
};
PAGES.settings2=function(){
  return '<div style="height:12px"></div><div class="menu"><div class="li" data-act="todo" data-v="phone"><div class="ic">📱</div><div class="mid"><div class="t">手机号</div><div class="s">'+(me.phoneBound?'已绑定 '+me.phone.slice(0,3)+'****'+me.phone.slice(-4):'未绑定')+'</div></div><span class="dim">›</span></div>'+
    '<div class="li" data-act="todo" data-v="real"><div class="ic">🪪</div><div class="mid"><div class="t">实人认证</div></div>'+realTag(me)+'</div>'+
    '<div class="li" data-act="todo" data-v="voice"><div class="ic">🎧</div><div class="mid"><div class="t">语音账号</div><div class="s">'+(me.voice?esc(me.voice):'未绑定')+'</div></div><span class="dim">›</span></div>'+
    '<div class="li"><div class="ic">📣</div><div class="mid"><div class="t">接取播报</div><div class="s">有人接取我的订单时顶部提醒</div></div>'+sw('broadcast',me.broadcast)+'</div>'+
    '<div class="li"><div class="ic">🔕</div><div class="mid"><div class="t">免打扰</div><div class="s">屏蔽顶部订单消息通知</div></div>'+sw('dnd',me.dnd)+'</div></div>'+
    '<div class="menu"><div class="li" data-act="reset"><div class="ic">♻️</div><div class="mid"><div class="t">重置演示数据</div></div></div><div class="li" data-act="logout"><div class="ic">🚪</div><div class="mid"><div class="t">退出登录</div></div></div></div>';
};
PAGES.notices=function(){ return '<div style="height:12px"></div>'+(Api.notices.unread(me)?'<div class="row" style="margin-bottom:8px"><span class="xs mut mid">'+Api.notices.unread(me)+' 条未读</span><button class="btn s ghost" data-act="read-all">全部已读</button></div>':'')+noticesList(); };
