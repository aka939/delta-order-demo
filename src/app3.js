
/* ---------------- 发单表单（用户发单 / 客服代录共用） ---------------- */
function orderForm(kind){
  var s=D().settings, isStaff=kind==='staff';
  var d=ui.draft[kind]||(ui.draft[kind]={type:s.types[0].name,level:'1',server:SERVERS[0],login:'扫码登录',uid:'',target:'',price:'',deadline:localInput(Date.now()+DAY),note:'',mode:'assign',hunterId:'',bossId:'',touched:false});
  if(!d.touched) d.price=String(Api.orders.suggestPrice(d.type,+d.level));
  var bossId=isStaff?(d.bossId||Api.users.list().filter(function(u){return u.status==='active';})[0].id):me.id;
  if(isStaff&&!d.bossId) d.bossId=bossId;
  var hs=Api.users.list().filter(function(h){return h.status==='active'&&h.id!==bossId&&!Api.isBlack(bossId,h.id);});
  var rel=function(h){ return Api.relations.of(bossId,h.id); };
  var mine=hs.filter(function(h){var r=rel(h);return r&&r.type!=='blacklist';}).sort(function(a,b){return (rel(a).type==='exclusive'?0:1)-(rel(b).type==='exclusive'?0:1);});
  var others=hs.filter(function(h){return mine.indexOf(h)<0;}).sort(function(a,b){return Api.rating(b)-Api.rating(a);});
  var opt=function(h){ var r=rel(h), g=Api.takeGate(h).length;
    return '<option value="'+h.id+'"'+(d.hunterId===h.id?' selected':'')+'>'+(r?'【'+REL[r.type].t+'】':'')+esc(h.name)+' · '+LEVELS[h.level]+' · ★'+(Api.rating(h)?Api.rating(h).toFixed(1):'—')+(h.online?'':' · 休息中')+(g?' · 未完成接单认证':'')+'</option>'; };
  var hunterSel='<select class="inp" name="hunterId"><option value="">请选择接单人</option>'+(mine.length?'<optgroup label="我的专属 / 收藏">'+mine.map(opt).join('')+'</optgroup>':'')+'<optgroup label="全部用户（按评分）">'+others.map(opt).join('')+'</optgroup></select>';
  var sel=d.hunterId?Api.user(d.hunterId):null;
  var modes=[['assign','🎯 指定接单人','从专属 / 收藏里选，或在「其他 › 找接单人」看资料后指定'],['auto','🤖 系统派单','按在线、擅长、等级、负载、评分、关系自动挑人'],['hall','📢 放到大厅','满足接单条件的用户自行抢单']];
  var bossU=Api.user(bossId), pg=isStaff?[]:Api.postGate(me), used=Api.postedCount(bossU), free=s.freePost;
  return '<form data-form="'+kind+'" autocomplete="off">'+
    (isStaff?'<div class="field"><label class="fl">发单用户</label><select class="inp" name="bossId">'+Api.users.list().filter(function(b){return b.status==='active';}).map(function(b){return '<option value="'+b.id+'"'+(b.id===bossId?' selected':'')+'>'+esc(b.name)+'（'+b.phone.slice(-4)+' · 余额 '+money(b.balance)+'）</option>';}).join('')+'</select></div>':
      (pg.length?'<div class="banner red">已发 '+used+' 单，超过免签额度 '+free+' 单，需先'+esc(pg.join('、'))+'。<a href="#" data-act="go" data-page="contract" data-id="post">去签署 ›</a></div>':'<div class="banner blue">发单合同：当前有效发单 '+used+' 单，前 '+free+' 单免签发单合同且免 '+money(s.depositMin)+' 保证金。</div>'))+
    '<div class="field"><label class="fl">需求类型</label><div class="pick">'+s.types.map(function(t){return '<label><input type="radio" name="type" value="'+esc(t.name)+'"'+(d.type===t.name?' checked':'')+'><span>'+esc(t.name)+'</span></label>';}).join('')+'</div>'+
      '<div class="xs mut" style="margin-top:4px">'+esc((s.types.filter(function(t){return t.name===d.type;})[0]||{}).desc||'')+'</div></div>'+
    '<div class="field"><label class="fl">难度档位</label><div class="pick">'+[1,2,3].map(function(l){return '<label><input type="radio" name="level" value="'+l+'"'+(String(d.level)===String(l)?' checked':'')+'><span>'+LEVELS[l]+' ×'+s.levelMul[l]+'</span></label>';}).join('')+'</div></div>'+
    '<div class="grid2"><div class="field"><label class="fl">区服</label><select class="inp" name="server">'+SERVERS.map(function(x){return '<option'+(d.server===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select></div>'+
      '<div class="field"><label class="fl">登录方式</label><select class="inp" name="login">'+['扫码登录','账号密码','无需登录（陪玩）'].map(function(x){return '<option'+(d.login===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select></div></div>'+
    '<div class="field"><label class="fl">玩家 ID</label><input class="inp" name="uid" maxlength="30" placeholder="示例：玩家1234" value="'+esc(d.uid)+'"></div>'+
    '<div class="field"><label class="fl">目标 / 需求</label><input class="inp" name="target" maxlength="60" placeholder="如：零号大坝 连续撤离 3 次" value="'+esc(d.target)+'"></div>'+
    '<div class="grid2"><div class="field"><label class="fl">价格（元）<span class="dim"> 建议 '+money(Api.orders.suggestPrice(d.type,+d.level))+'</span></label><input class="inp" name="price" type="number" inputmode="decimal" min="1" value="'+esc(d.price)+'"></div>'+
      '<div class="field"><label class="fl">截止时间</label><input class="inp" name="deadline" type="datetime-local" value="'+esc(d.deadline)+'"></div></div>'+
    '<div class="field"><label class="fl">备注</label><textarea class="inp" name="note" rows="2" maxlength="120" placeholder="时间段、打法要求等（演示里不要填真实隐私）">'+esc(d.note)+'</textarea></div>'+
    '<div class="field"><label class="fl">派单方式</label><div class="modes">'+modes.map(function(m){return '<label class="'+(d.mode===m[0]?'on':'')+'"><input type="radio" name="mode" value="'+m[0]+'"'+(d.mode===m[0]?' checked':'')+'><div><b>'+m[1]+'</b><small>'+m[2]+'</small></div></label>';}).join('')+'</div></div>'+
    (d.mode==='assign'?'<div class="field"><label class="fl">指定接单人</label>'+hunterSel+
      (sel?'<div class="li" style="margin-top:8px" data-act="go" data-page="user" data-id="'+sel.id+'">'+av(sel,38)+'<div class="mid"><div class="t">'+esc(sel.name)+' '+relTag(rel(sel))+'</div><div class="s">★'+(Api.rating(sel)?Api.rating(sel).toFixed(1):'—')+' · '+esc(sel.rank)+' · 在手 '+Api.activeCount(sel.id)+'/'+s.maxc+'</div></div><span class="xs mut">资料 ›</span></div>':'')+'</div>':'')+
    '<div class="note">'+(isStaff?'代录订单从发单用户余额支付并托管。':'将从余额支付 <b>'+money(+d.price||0)+'</b>（当前余额 '+money(me.balance)+'），平台托管到结算；对方接单前可直接取消并全额退回。')+'</div>'+
    '<button class="btn p blk" type="submit" style="height:48px;font-size:16px;margin-top:12px">'+(isStaff?'录入订单':'支付并发布 '+money(+d.price||0))+'</button>'+
  '</form>';
}
function submitOrderForm(kind){
  var d=ui.draft[kind]; if(!d) return;
  var f={type:d.type,level:+d.level,server:d.server,uid:d.uid.trim(),target:d.target.trim(),price:parseFloat(d.price),deadline:d.deadline,note:d.note.trim(),mode:d.mode,hunterId:d.hunterId,bossId:d.bossId};
  if(kind==='user'&&me.balance<f.price){ confirmBox('余额不足','当前余额 '+money(me.balance)+'，本单需要 '+money(f.price)+'。去充值吗？',function(){ rechargeSheet(); return 'keep'; },'p','去充值'); return; }
  var r=Api.orders.create(me,f); if(!r.ok) return toast(r.msg,'err');
  delete ui.draft[kind];
  var o=r.data; toast(o.status==='assigned'?'已派给 '+Api.name(o.hunterId)+'，等待确认':'已发布到接单大厅');
  if(kind==='staff'){ ui.tab.staff='orders'; } else { ui.tab.user='orders'; ui.f.oside='post'; }
  ui.stack=[{page:'order',id:o.id}]; render(); window.scrollTo(0,0);
}
function rechargeSheet(){
  sheet({title:'充值（模拟）',ok:'确认充值',html:'<div class="pick">'+[100,300,500,1000,2000].map(function(a,i){return '<label><input type="radio" name="amt" value="'+a+'"'+(i===1?' checked':'')+'><span>¥'+a+'</span></label>';}).join('')+'</div><div class="note" style="margin-top:10px">演示环境不会真实扣款。正式版接入微信 / 支付宝支付。</div>',
    onOk:function(){ return run(Api.users.recharge(me,checks('amt')[0]),'充值成功（模拟）'); }});
}

/* ================= 用户端 ================= */
VIEWS.user.hall=function(){
  var s=D().settings, tier=Api.tierOf(me), mineAssigned=D().orders.filter(function(o){return o.hunterId===me.id&&o.status==='assigned';});
  var list=Api.orders.hall(me).filter(function(o){ var t=fv('htype','all'); return t==='all'||o.type===t; });
  var ann=D().announcements.filter(function(a){return a.top;})[0];
  return persistBanner()+(ann?'<div class="li" data-act="go" data-page="ann" style="margin-top:12px"><div class="ic">📢</div><div class="mid"><div class="sm b ell">'+esc(ann.title)+'</div></div><span class="dim">›</span></div>':'<div style="height:12px"></div>')+
    gateBanner('take')+
    '<div class="card"><div class="row nw"><div class="mid"><div class="b">接单状态：'+(me.online?'<span class="green">接单中</span>':'<span class="mut">休息中</span>')+'</div><div class="xs mut">在手 '+Api.activeCount(me.id)+'/'+s.maxc+' · 费率档 '+tier.cur.name+'（平台服务费 '+tier.cur.rate+'%）</div></div>'+sw('online',me.online)+'</div></div>'+
    (mineAssigned.length?'<h2>指定给我的 <span class="badge b-amb">'+mineAssigned.length+'</span></h2>'+mineAssigned.map(function(o){return orderCard(o,{side:'take'});}).join(''):'')+
    '<h2>可抢订单 <span class="tag">'+list.length+'</span></h2>'+chips('htype',[['all','全部']].concat(s.types.map(function(t){return [t.name,t.name];})),'all')+
    (list.length?'<div class="card-grid">'+list.map(function(o){return orderCard(o,{grab:1,side:'take'});}).join('')+'</div>':empty('🎯','暂时没有可抢的订单'));
};
VIEWS.user.orders=function(){
  var side=fv('oside','post'), g=fv('og','all'), all=Api.orders.mine(me,side);
  var base=all.filter(function(o){ var t=fv('otype','all'); return (t==='all'||o.type===t)&&match('oq',[o.uid,o.no,o.target]); });
  var list=base.filter(function(o){return Api.orders.inGroup(o,g);});
  if(fv('osort','new')==='price') list.sort(function(a,b){return b.price-a.price;});
  return '<div style="height:12px"></div>'+seg('oside',[['post','我的发单'],['take','我的接单']],'post')+
    search('oq','搜索玩家ID / 订单号','<button class="btn" data-act="ofilter" style="height:38px;flex:none">筛选'+((fv('otype','all')!=='all'||fv('osort','new')!=='new')?' ·':'')+'</button>')+
    '<div class="row nw" style="margin:-2px 2px 10px"><span class="sm mid">接取播报 <span class="xs mut">有人接取我的订单时顶部提醒</span></span>'+sw('broadcast',me.broadcast)+'</div>'+
    '<div class="ow"><div class="side">'+GROUPS.map(function(x){ var n=base.filter(function(o){return Api.orders.inGroup(o,x[0]);}).length; return '<button class="'+(x[0]===g?'on':'')+'" data-act="chip" data-k="og" data-v="'+x[0]+'">'+x[1]+'<em>'+n+'</em></button>'; }).join('')+'</div>'+
    '<div class="list">'+(list.length?orderList(list,null,{side:side}):empty('📭',side==='post'?'暂无派单记录':'暂无接单记录',side==='post'?'<button class="btn p s" style="margin-top:10px" data-act="go" data-page="newOrder">去发单</button>':'<button class="btn s" style="margin-top:10px" data-act="tab" data-tab="hall">去大厅接单</button>'))+'</div></div>'+
    '<button class="fab" data-act="go" data-page="newOrder" aria-label="发单">＋<small>发单</small></button>';
};
VIEWS.user.msg=function(){
  var t=fv('mtab','n');
  return '<div style="height:12px"></div>'+seg('mtab',[['n','订单消息'],['a','平台公告']],'n')+
    (t==='n'?(Api.notices.unread(me)?'<div class="row" style="margin-bottom:8px"><span class="xs mut mid">'+Api.notices.unread(me)+' 条未读</span><button class="btn s ghost" data-act="read-all">全部已读</button></div>':'')+noticesList():annList());
};
function annList(){ var a=D().announcements; return a.length?a.map(function(x){return '<div class="card">'+(x.top?'<span class="badge b-red">置顶</span> ':'')+'<b>'+esc(x.title)+'</b><div class="sm mut" style="margin-top:6px;line-height:1.7">'+esc(x.body)+'</div><div class="xs dim" style="margin-top:6px">'+fmt(x.t)+'</div></div>';}).join(''):empty('📢','暂无公告'); }
function teamCard(x){
  var mine=x.by===me.id, applied=x.apps.some(function(p){return p.uid===me.id;}), dl=Api.teams.deadline(x);
  var stTag={open:'<span class="badge b-blue">拼单中</span>',success:'<span class="badge b-green">拼单成功</span>',expired:'<span class="badge b-gray">已作废</span>',closed:'<span class="badge b-gray">已关闭</span>'}[x.status];
  var cd=x.status==='open'?'<div class="xs" style="margin-top:8px">'+(x.firstApply?'发布人确认截止倒计时 ':'无人申请自动作废倒计时 ')+'<span class="cd" data-cd="'+dl+'">'+hms(dl-Date.now())+'</span></div>':'';
  var voice=(mine||applied)?'<div class="note" style="margin-top:8px">🎧 语音频道邀请链接：<b>'+esc(x.voice)+'</b>（示例）</div>':'<div class="xs mut" style="margin-top:8px">🔒 申请后可查看语音频道邀请链接</div>';
  var btn='';
  if(x.status==='open'){
    if(mine) btn=(x.apps.length?'<button class="btn s p" data-act="team-ok" data-id="'+x.id+'">拼单成功</button>':'')+'<button class="btn s" data-act="team-close" data-id="'+x.id+'">关闭</button>';
    else btn=applied?'<button class="btn s" disabled>已申请</button>':'<button class="btn s p" data-act="team-apply" data-id="'+x.id+'">申请拼单</button>';
  }
  return '<div class="card tm"><div class="row nw"><span class="xs mut mid">请求编号 '+x.no+'</span>'+stTag+'</div><div class="b" style="font-size:15px;margin-top:6px">'+esc(x.title)+'</div><div class="sm mut" style="margin-top:4px">'+esc(x.desc)+'</div>'+
    '<div class="row xs mut" style="margin-top:8px;gap:12px"><span>发布人 '+esc(Api.name(x.by))+'</span><span>'+x.apps.length+' 人已申请</span><span>'+fmt(x.created)+'</span></div>'+
    (mine&&x.apps.length?'<div class="xs" style="margin-top:6px">申请人：'+x.apps.map(function(p){return esc(Api.name(p.uid));}).join('、')+'</div>':'')+cd+voice+(btn?'<div class="btns">'+btn+'</div>':'')+'</div>';
}
VIEWS.user.team=function(){
  var s=D().settings, tab=fv('ttab','open'), list=Api.teams.list(tab,me);
  return '<div class="row nw" style="margin:14px 0 10px"><b style="font-size:16px" class="mid">拼单大厅</b><button class="btn s ghost" data-act="team-refresh">↻ 刷新</button><button class="btn s p" data-act="team-new">＋ 发布拼单</button></div>'+
    '<div class="banner blue"><b>自动作废规则</b><br>· 发布满 '+s.teamTTL+' 小时无人申请，自动作废<br>· 首位用户申请后改为 '+s.teamAfterApply+' 小时倒计时，发布人未点「拼单成功」则自动作废<br>· 发布和申请双方保证金均需达到 '+money(s.depositMin)+'（你当前 '+money(me.deposit)+'）</div>'+
    seg('ttab',[['open','正在拼单'],['mine','我的发布'],['applied','我的申请']],'open')+
    (list.length?'<div class="card-grid">'+list.map(teamCard).join('')+'</div>':empty('👥',tab==='open'?'暂无正在进行的拼单':tab==='mine'?'你还没有发布过拼单':'你还没有申请过拼单'));
};
VIEWS.user.other=function(){
  var F=[['find','🔍','找接单人','看资料后指定下单'],['rels','🔗','我的关系','专属 / 收藏 / 黑名单'],['wallet','💳','钱包','余额与账单'],['deposit','🛡️','保证金','缴纳与转回'],['rate','📈','我的费率','阶梯与进度'],['act','🎁','活动中心','奖励、榜单、进度'],
    ['ann','📢','公告中心','平台规则与通知'],['invite','🎟️','邀请码记录','我的邀请码 '+me.inviteCode],['contract','📝','合同签署','接单 / 发单合同'],['contact','☎️','联系客服','热线与工作时间']];
  var board=Api.content.board().slice(0,3);
  return '<div style="height:12px"></div><div class="feat">'+F.map(function(x){ return '<button data-act="'+(x[0]==='contact'?'contact':'go')+'" data-page="'+x[0]+'"><span class="ic">'+x[1]+'</span><div><b>'+x[2]+'</b><small>'+esc(x[3])+'</small></div></button>'; }).join('')+'</div>'+
    '<h2>🏆 近 14 天接单榜</h2><div class="menu">'+(board.length?board.map(function(b,i){return '<div class="li" data-act="go" data-page="user" data-id="'+b.u.id+'"><b style="width:18px">'+(i+1)+'</b>'+av(b.u,34)+'<div class="mid"><div class="t">'+esc(b.u.name)+'</div></div><span class="b">'+money(b.v)+'</span></div>';}).join(''):'<div class="li">暂无数据</div>')+'</div>';
};
VIEWS.user.me=function(){
  var s=D().settings, st=Api.users.stats(me), todo=Api.users.todo(me), ad=D().activities.filter(function(a){return a.banner&&a.end>Date.now();})[0];
  var rs=Api.realState(me);
  return '<div class="card" style="margin-top:12px"><div class="prof"><label style="position:relative;cursor:pointer">'+av(me,58)+'<input type="file" accept="image/*" data-up="avatar" style="position:absolute;inset:0;opacity:0;width:100%"></label><div class="mid"><div class="nm ell">'+esc(me.name)+'</div><div class="xs mut">ID '+me.id.toUpperCase()+' · '+me.phone.slice(0,3)+'****'+me.phone.slice(-4)+'</div></div>'+
    '<button class="ib" data-act="go" data-page="profile" aria-label="编辑">✏️</button><button class="ib" data-act="tab" data-tab="msg" aria-label="通知">🔔</button><button class="ib" data-act="go" data-page="settings2" aria-label="设置">⚙️</button></div>'+
    '<div class="row" style="margin-top:10px;gap:6px"><span class="badge '+(me.phoneBound?'b-green':'b-red')+'">手机号 '+(me.phoneBound?'已绑定':'未绑定')+'</span><span class="badge '+(rs==='ok'?'b-green':rs==='pending'?'b-amb':'b-red')+'">实人 '+({ok:'已认证',pending:'审核中',expired:'已逾期',none:'未认证'}[rs])+'</span><span class="badge '+(me.contract==='signed'?'b-green':'b-gray')+'">接单合同 '+(me.contract==='signed'?'已签':'未签')+'</span><span class="badge b-acc">'+Api.tierOf(me).cur.name+'</span></div></div>'+
    (ad?'<div class="ad" data-act="go" data-page="act"><b>🎉 '+esc(ad.title)+'</b><p>'+esc(ad.desc)+'</p></div>':'')+
    '<div class="desk-split"><div>'+(todo.length?'<h2>待处理 <span class="badge b-amb">'+todo.length+'</span></h2><div class="pend">'+todo.map(function(x){return '<div class="li" data-act="todo" data-v="'+x[0]+'"><div class="mid"><div class="t">'+esc(x[1])+'</div><div class="s">'+esc(x[2])+'</div></div><span class="btn s">去处理</span></div>';}).join('')+'</div>':'<div class="banner green" style="margin-top:10px">✅ 认证、合同、保证金均已完成，可以正常接单。</div>')+
    '<h2>常用操作</h2><div class="card"><div class="grid4">'+[['wallet','💳','钱包',money(me.balance)],['deposit','🛡️','保证金',money2(me.deposit)],['rate','📈','我的费率',Api.tierOf(me).cur.rate+'%'],['contact','☎️','联系客服','']].map(function(x){return '<button data-act="'+(x[0]==='contact'?'contact':'go')+'" data-page="'+x[0]+'"><div class="ic">'+x[1]+'</div>'+x[2]+(x[3]?'<div class="xs mut">'+x[3]+'</div>':'')+'</button>';}).join('')+'</div></div>'+
    '</div><div><h2>订单概览</h2><div class="card"><div class="stats"><div class="stat"><div class="n">'+money(st.postAmt)+'</div><div class="l">派单总量（'+st.postN+' 单）</div></div><div class="stat"><div class="n">'+money(st.takeAmt)+'</div><div class="l">接单总量（'+st.takeN+' 单）</div></div></div>'+
      '<div class="stats c3" style="margin-top:8px">'+[['派单完成',st.postDone,'post','done'],['派单中',st.posting,'post','doing'],['接单完成',st.takeDone,'take','done'],['接单中',st.taking,'take','doing'],['售后中',st.after,'post','aftersale'],['好评 / 差评',st.good+' / '+st.bad,'take','all']].map(function(x){return '<div class="stat" data-act="jump" data-side="'+x[2]+'" data-g="'+x[3]+'" style="cursor:pointer"><div class="n">'+x[1]+'</div><div class="l">'+x[0]+'</div></div>';}).join('')+'</div></div>'+
    '<h2>我的保证金</h2><div class="card"><div class="row nw"><div class="mid"><div class="xs mut">保证金余额</div><div style="font-size:22px;font-weight:700">'+money2(me.deposit)+'</div><div class="xs mut">接单 / 拼单门槛 '+money(s.depositMin)+'</div></div><button class="btn s p" data-act="dep-pay">缴纳保证金</button><button class="btn s" data-act="dep-back">转回余额</button></div></div>'+
    '<h2>资料与认证材料</h2><div class="card"><h3>段位 / 战绩截图</h3>'+gallery(me.rankFiles,{up:'rank',upText:'上传段位',del:true})+'<h3 style="margin-top:12px">实人 / 资质材料 '+realTag(me)+'</h3>'+gallery(me.certFiles,{up:'cert',upText:'上传材料',del:true})+'</div>'+
    '<h2>平台工具</h2><div class="menu">'+
      tool('contact','☎️','联系方式','客服热线 '+s.hotline)+tool('ann','📢','公告中心','')+tool('act','🎁','活动中心','奖励、榜单、我的进度')+tool('invite','🎟️','邀请码记录','')+
      '<div class="li"><div class="ic">🔕</div><div class="mid"><div class="t">免打扰</div><div class="s">开启后屏蔽顶部订单消息通知</div></div>'+sw('dnd',me.dnd)+'</div>'+
      tool('contract','📝','合同签署',me.contract==='signed'?'接单合同已签署':'签署后恢复接单')+tool('contract-post','📄','发单合同','当前有效发单 '+Api.postedCount(me)+' 单，前 '+s.freePost+' 单免签')+
      tool('about','ℹ️','关于','')+tool('clear','🧹','清理缓存','')+tool('logout','🚪','退出登录','')+'</div>'+
    '</div></div><div class="foot">'+APP_NAME+' · 演示 '+VER+'</div>';
};
function tool(k,ic,t,s){ var act={contact:'contact',about:'about',clear:'clear-cache',logout:'logout'}[k];
  var attr=act?'data-act="'+act+'"':(k==='contract-post'?'data-act="go" data-page="contract" data-id="post"':'data-act="go" data-page="'+k+'"');
  return '<div class="li" '+attr+'><div class="ic">'+ic+'</div><div class="mid"><div class="t">'+t+'</div>'+(s?'<div class="s ell">'+esc(s)+'</div>':'')+'</div><span class="dim">›</span></div>'; }
