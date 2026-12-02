
/* ================= 管理端（超级管理员 / 客服，按权限点显示） ================= */
function noPerm(p){ return empty('🔒','无权限：'+(PERM_NAME[p]||p)+'<br><span class="xs">请联系超级管理员授权</span>'); }
VIEWS.staff.dash=function(){
  var s=Api.stats(), mx=Math.max.apply(null,s.days.map(function(d){return d.v;}).concat([1]));
  function todo(n,l,perm,act,a,b){ if(!can(perm)) return ''; return '<button class="'+(n?'on':'')+'" data-act="'+act+'" '+(act==='go'?'data-page="'+a+'"':'data-k="'+a+'" data-v="'+b+'"')+'><div class="n">'+n+'</div><div class="l">'+l+'</div></button>'; }
  var todos=todo(s.realPending,'实人待审','user.audit','jump','users','real')+todo(s.cancelReq,'取消申请','order.cancel','go','after')+todo(s.after,'售后中','aftersale.handle','go','after')+
    todo(s.toSettle,'待结算','settle.handle','go','settle')+todo(s.withdraws,'提现待审','finance.withdraw','go','withdraws')+todo(s.deposits,'保证金待审','finance.deposit','go','deposits')+todo(s.hall,'大厅待接','order.view','jump','orders','wait');
  return '<div class="card" style="margin-top:12px"><div class="row nw">'+av(me,44)+'<div class="mid"><div class="b">你好，'+esc(me.name)+'</div><div class="xs mut">'+(Api.isSuper(me)?'超级管理员：拥有全部权限，可在「更多 › 客服账号与权限」给客服授权':'客服：已授权 '+me.staff.perms.length+' 项权限，未授权的菜单和按钮不会显示')+'</div></div></div></div>'+
    (todos?'<h2>待办</h2><div class="todo">'+todos+'</div>':'')+
    '<h2>概况</h2><div class="stats"><div class="stat"><div class="n">'+s.todayN+'</div><div class="l">今日新订单</div></div><div class="stat"><div class="n">'+s.active+'</div><div class="l">进行中</div></div><div class="stat"><div class="n">'+money(s.gmv)+'</div><div class="l">累计完成金额</div></div><div class="stat"><div class="n">'+s.online+' / '+s.users+'</div><div class="l">接单中 / 用户数</div></div></div>'+
    '<h2>近 7 天下单金额</h2><div class="card"><div class="chart">'+s.days.map(function(d){var x=new Date(d.t);return '<div><span>'+(d.v?Math.round(d.v):'')+'</span><i style="height:'+Math.round(d.v/mx*70)+'%"></i>'+(x.getMonth()+1)+'/'+x.getDate()+'</div>';}).join('')+'</div></div>';
};
VIEWS.staff.orders=function(){
  var g=fv('sg','all'), base=D().orders.filter(function(o){return match('sq',[o.no,o.uid,o.target,Api.name(o.bossId),Api.name(o.hunterId)]);}).sort(function(a,b){return b.updated-a.updated;});
  var list=base.filter(function(o){return Api.orders.inGroup(o,g);});
  return '<div style="height:12px"></div>'+search('sq','搜索订单号 / 玩家ID / 用户',can('order.create')?'<button class="btn p" data-act="go" data-page="staffOrder" style="height:38px;flex:none">＋ 代客录单</button>':'')+
    chips('sg',GROUPS.map(function(x){return [x[0],x[1],base.filter(function(o){return Api.orders.inGroup(o,x[0]);}).length];}),'all')+orderList(list.slice(0,60),'没有符合条件的订单');
};
VIEWS.staff.users=function(){
  var f=fv('uf','all'), list=Api.users.list().filter(function(u){
    if(f==='online'&&!(u.online&&u.status==='active')) return false; if(f==='real'&&u.real.status!=='pending') return false; if(f==='gate'&&!Api.takeGate(u).length) return false; if(f==='banned'&&u.status!=='banned') return false;
    return match('uq',[u.name,u.phone,u.id]); });
  return '<div style="height:12px"></div>'+search('uq','搜索昵称 / 手机号 / ID')+chips('uf',[['all','全部'],['online','接单中'],['real','实人待审'],['gate','接单未达标'],['banned','已封禁']],'all')+
    (list.length?(isWide()?userTable(list):list.map(function(u){ var st=Api.users.stats(u); return userLi(u,'发单 '+st.postN+' · 接单 '+st.takeN+' · 余额 '+money(u.balance)+' · 保证金 '+money(u.deposit)+(u.real.status==='pending'?' · 实人待审':'')); }).join('')):empty('👥','没有找到用户'));
};
VIEWS.staff.teams=function(){
  Api.teams.sweep(); var f=fv('tf','open'), list=D().teams.filter(function(x){return f==='all'||x.status===f;}).sort(function(a,b){return b.created-a.created;});
  return '<div style="height:12px"></div>'+chips('tf',[['open','拼单中'],['success','成功'],['expired','已作废'],['closed','已关闭'],['all','全部']],'open')+
    (list.length?'<div class="card-grid">'+list.map(function(x){ var dl=Api.teams.deadline(x); return '<div class="card tm"><div class="row nw"><span class="xs mut mid">'+x.no+' · 发布人 '+esc(Api.name(x.by))+'</span><span class="badge '+(x.status==='open'?'b-blue':x.status==='success'?'b-green':'b-gray')+'">'+{open:'拼单中',success:'拼单成功',expired:'已作废',closed:'已关闭'}[x.status]+'</span></div><div class="b" style="margin-top:6px">'+esc(x.title)+'</div><div class="sm mut">'+esc(x.desc)+'</div>'+
      '<div class="xs mut" style="margin-top:6px">申请人：'+(x.apps.length?x.apps.map(function(p){return esc(Api.name(p.uid));}).join('、'):'无')+(x.status==='open'?' · 作废倒计时 <span class="cd" data-cd="'+dl+'">'+hms(dl-Date.now())+'</span>':'')+'</div>'+
      (x.status==='open'?'<div class="btns"><button class="btn s d" data-act="team-close" data-id="'+x.id+'">关闭拼单</button></div>':'')+'</div>'; }).join('')+'</div>':empty('🤝','暂无拼单'));
};
VIEWS.staff.more=function(){
  var s=Api.stats();
  var items=[['after','⚖️','售后与取消申请','售后中 '+s.after+' · 申请取消 '+s.cancelReq,s.after+s.cancelReq,can('aftersale.handle')||can('order.cancel')],['settle','💸','结算中心','待结算 '+s.toSettle,s.toSettle,can('settle.handle')],
    ['withdraws','🏧','提现审核','待审核 '+s.withdraws,s.withdraws,can('finance.withdraw')],['deposits','🛡️','保证金审核','转回申请 '+s.deposits,s.deposits,can('finance.deposit')],['rel','🔗','用户关系','专属 / 收藏 / 黑名单',0,can('relation.edit')],
    ['staffOrder','📝','代客录单','为用户录入订单',0,can('order.create')],['content','📢','公告与活动','发布公告、活动',0,can('content.notice')],['settings','⚙️','系统设置','保证金门槛、费率阶梯、派单规则',0,can('settings.edit')],
    ['oplog','📜','操作日志','管理端操作记录',0,can('log.view')],['staffs','🧑‍💼','客服账号与权限','新增 / 停用客服，勾选权限点',0,can('staff.manage')],['notices','🔔','消息通知','',Api.notices.unread(me),true]].filter(function(x){return x[5];});
  var u=Store.usage();
  return '<div style="height:12px"></div><div class="menu">'+items.map(function(x){return '<div class="li" data-act="go" data-page="'+x[0]+'"><div class="ic">'+x[1]+'</div><div class="mid"><div class="t">'+x[2]+'</div>'+(x[3]?'<div class="s">'+x[3]+'</div>':'')+'</div>'+(x[4]?'<span class="badge b-red">'+x[4]+'</span>':'')+'<span class="dim">›</span></div>';}).join('')+'</div>'+
    '<h2>我的权限</h2><div class="card">'+(Api.isSuper(me)?'<div class="sm">超级管理员：全部权限</div>':(me.staff.perms.length?'<div class="row" style="gap:6px">'+me.staff.perms.map(function(p){return '<span class="badge b-acc">'+esc(PERM_NAME[p])+'</span>';}).join('')+'</div>':'<div class="sm mut">暂无权限</div>'))+'</div>'+
    '<div class="menu"><div class="li" data-act="reset"><div class="ic">♻️</div><div class="mid"><div class="t">重置演示数据</div><div class="s">本地占用约 '+Math.round(u.bytes/1024)+' KB · 已上传图片 '+u.files+' 张</div></div></div><div class="li" data-act="logout"><div class="ic">🚪</div><div class="mid"><div class="t">退出登录</div></div></div></div>';
};
function staffUser(id){
  if(!can('user.view')) return noPerm('user.view');
  var u=Api.user(id); if(!u||u.kind!=='user') return empty('🤔','用户不存在');
  var st=Api.users.stats(u), rels=D().relations.filter(function(r){return r.bossId===u.id||r.hunterId===u.id;}), tier=Api.tierOf(u), side=fv('usd','post'), os=Api.orders.mine(u,side);
  var B=function(act,txt,perm,cls){ return can(perm)?'<button class="btn s '+(cls||'')+'" data-act="'+act+'" data-id="'+u.id+'">'+txt+'</button>':''; };
  var acts=(u.real.status==='pending'?B('audit-pass','✅ 实人通过','user.audit','p')+B('audit-reject','驳回实人','user.audit','d'):'')+B('u-edit','编辑等级/标签','user.edit')+B('adjust','调整余额','finance.balance')+B('u-vio','记违规','user.ban')+
    (u.status==='banned'?B('unban','解封','user.ban'):B('ban','封禁','user.ban','d'))+B('rel-add-u','绑定关系','relation.edit');
  return '<div class="card" style="margin-top:12px"><div class="prof">'+av(u,54)+'<div class="mid"><div class="nm">'+esc(u.name)+(u.status==='banned'?' <span class="badge b-red">已封禁</span>':'')+'</div><div class="xs mut">ID '+u.id.toUpperCase()+' · '+u.phone+' · 注册 '+fmt(u.created)+'</div></div></div>'+
    '<div class="row" style="gap:6px;margin-top:10px"><span class="badge '+(u.phoneBound?'b-green':'b-red')+'">手机号'+(u.phoneBound?'已绑定':'未绑定')+'</span>'+realTag(u)+'<span class="badge '+(u.contract==='signed'?'b-green':'b-gray')+'">接单合同'+(u.contract==='signed'?'已签':'未签')+'</span><span class="badge '+(u.postContract==='signed'?'b-green':'b-gray')+'">发单合同'+(u.postContract==='signed'?'已签':'未签')+'</span><span class="badge b-acc">费率 '+tier.cur.name+' '+tier.cur.rate+'%</span><span class="tag">'+LEVELS[u.level]+' · '+esc(u.tags.join('/'))+'</span></div>'+
    (acts?'<div class="btns">'+acts+'</div>':'')+'</div>'+
    '<h2>资金</h2><div class="stats c3"><div class="stat"><div class="n">'+money(u.balance)+'</div><div class="l">余额</div></div><div class="stat"><div class="n">'+money(u.deposit)+'</div><div class="l">保证金</div></div><div class="stat"><div class="n">'+(Api.takeGate(u).length?'<span class="red">未达标</span>':'<span class="green">可接单</span>')+'</div><div class="l">接单门槛</div></div></div>'+
    '<h2>发单数据 / 接单数据</h2><div class="grid2"><div class="card" style="margin:0"><div class="xs mut">作为发单人</div><div class="b" style="font-size:18px">'+money(st.postAmt)+'</div><div class="xs mut">共 '+st.postN+' 单 · 完成 '+st.postDone+' · 进行中 '+st.posting+'</div></div>'+
      '<div class="card" style="margin:0"><div class="xs mut">作为接单人</div><div class="b" style="font-size:18px">'+money(st.takeAmt)+'</div><div class="xs mut">共 '+st.takeN+' 单 · 完成 '+st.takeDone+' · 进行中 '+st.taking+'<br>评分 '+(Api.rating(u)?Api.rating(u).toFixed(1):'—')+' · 好评 '+st.good+' · 差评 '+st.bad+'</div></div></div>'+
    '<h2>资料与实人材料</h2><div class="card"><h3>段位截图</h3>'+gallery(u.rankFiles,{empty:'未上传'})+'<h3 style="margin-top:10px">实人 / 资质材料</h3>'+gallery(u.certFiles,{empty:'未上传'})+(u.real.name?'<div class="xs mut" style="margin-top:6px">认证姓名：'+esc(u.real.name)+'</div>':'')+'</div>'+
    '<h2>违规记录 <span class="tag">'+u.vio.length+'</span></h2>'+(u.vio.length?'<div class="card">'+u.vio.map(function(v){return '<div class="sm" style="padding:3px 0">'+fmt(v.t)+' · '+esc(v.txt)+(v.fine?' · 扣保证金 '+money(v.fine):'')+'</div>';}).join('')+'</div>':'<div class="note">无违规记录</div>')+
    '<h2>用户关系 <span class="tag">'+rels.length+'</span></h2>'+(rels.length?rels.map(relCard).join(''):'<div class="note">暂无</div>')+
    '<h2>订单</h2>'+seg('usd',[['post','发出的 '+st.postN],['take','接取的 '+st.takeN]],'post')+orderList(os.slice(0,10),'暂无订单');
}
function relCard(r){
  var b=Api.user(r.bossId), h=Api.user(r.hunterId), ed=can('relation.edit');
  return '<div class="card"><div class="row nw">'+av(b,34)+'<div class="mid"><div class="b sm ell">'+esc(b.name)+'</div><div class="xs mut">发单人</div></div>'+relTag(r)+'<span class="dim">→</span><div class="mid" style="text-align:right"><div class="b sm ell">'+esc(h.name)+'</div><div class="xs mut">接单人</div></div>'+av(h,34)+'</div>'+
    '<div class="xs mut" style="margin-top:8px">合作 '+Api.relations.coop(b.id,h.id)+' 单 · '+ago(r.created)+'建立'+(r.note?' · '+esc(r.note):'')+'</div>'+
    (ed?'<div class="btns"><button class="btn s" data-act="rel-type" data-id="'+r.id+'">改类型</button><button class="btn s d" data-act="rel-remove" data-id="'+r.id+'">解除</button></div>':'')+'</div>';
}
function relSheet(pre){
  var us=Api.users.list().filter(function(u){return u.status==='active';});
  sheet({title:'绑定用户关系',ok:'保存',html:'<div class="field"><label class="fl">发单人</label><select class="inp" name="bossId">'+us.map(function(u){return '<option value="'+u.id+'"'+(pre.bossId===u.id?' selected':'')+'>'+esc(u.name)+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label class="fl">接单人</label><select class="inp" name="hunterId">'+us.map(function(u){return '<option value="'+u.id+'"'+(pre.hunterId===u.id?' selected':'')+'>'+esc(u.name)+' · '+LEVELS[u.level]+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label class="fl">关系类型</label><div class="pick">'+Object.keys(REL).map(function(k){return '<label><input type="radio" name="type" value="'+k+'"'+((pre.type||'exclusive')===k?' checked':'')+'><span>'+REL[k].t+'</span></label>';}).join('')+'</div></div>'+
    '<div class="field"><label class="fl">备注</label><input class="inp" name="note" maxlength="30" placeholder="如：长期护航合作"></div><div class="note">专属：系统派单优先（+15 分）；收藏：+8 分；黑名单：接单人看不到也接不到该发单人的订单。</div>',
    onOk:function(){ return run(Api.relations.set(me,sv('bossId'),sv('hunterId'),checks('type')[0],sv('note')),'关系已保存'); }});
}
PAGES.after=function(){
  if(!can('aftersale.handle')&&!can('order.cancel')) return noPerm('aftersale.handle');
  var cr=D().orders.filter(function(o){return o.status==='cancelReq';}), af=D().orders.filter(function(o){return o.status==='aftersale';}), dn=D().orders.filter(function(o){return o.status==='asdone';});
  return '<h2>申请取消 <span class="tag">'+cr.length+'</span></h2>'+orderList(cr,'没有待处理的取消申请')+'<h2>售后中 <span class="tag">'+af.length+'</span></h2>'+orderList(af,'没有售后中的订单')+'<h2>售后完成 <span class="tag">'+dn.length+'</span></h2>'+orderList(dn.slice(0,5),'暂无');
};
PAGES.settle=function(){
  if(!can('settle.handle')) return noPerm('settle.handle');
  var list=D().orders.filter(function(o){return o.status==='done';});
  return '<div class="card" style="margin-top:12px"><div class="row nw"><div class="mid"><div class="b">待结算 '+list.length+' 单</div><div class="xs mut">合计 '+money(list.reduce(function(a,o){return a+o.price+Api.extrasSum(o);},0))+'，按接单人费率档扣服务费</div></div>'+(list.length?'<button class="btn p s" data-act="settle-all">一键结算</button>':'')+'</div></div>'+
    (list.length?list.map(function(o){return '<div class="card"><div class="row nw"><div class="mid"><div class="b sm ell">'+esc(o.target)+'</div><div class="xs mut">'+o.no+' · '+esc(Api.name(o.hunterId))+' · 实得 '+money(Api.netOf(o))+'</div></div><button class="btn s p" data-act="settle" data-id="'+o.id+'">结算</button></div></div>';}).join(''):empty('💸','没有待结算订单'));
};
PAGES.withdraws=function(){
  if(!can('finance.withdraw')) return noPerm('finance.withdraw');
  var a=D().withdrawals.slice().sort(function(x,y){return (x.status==='pending'?0:1)-(y.status==='pending'?0:1)||y.t-x.t;});
  return '<div style="height:12px"></div>'+(a.length?a.map(function(w){return '<div class="card"><div class="row nw"><div class="mid"><div class="b">'+esc(Api.name(w.userId))+' · '+money(w.amount)+'</div><div class="xs mut">'+fmt(w.t)+(w.handledBy?' · '+esc(w.handledBy):'')+'</div></div>'+(w.status==='pending'?'<button class="btn s" data-act="wd-no" data-id="'+w.id+'">驳回</button><button class="btn s p" data-act="wd-ok" data-id="'+w.id+'">通过</button>':({paid:'<span class="badge b-green">已打款</span>',rejected:'<span class="badge b-red">已驳回</span>'}[w.status]))+'</div></div>';}).join(''):empty('🏧','暂无提现申请'));
};
PAGES.deposits=function(){
  if(!can('finance.deposit')) return noPerm('finance.deposit');
  var a=D().depositReqs.slice().sort(function(x,y){return y.t-x.t;});
  return '<div class="note" style="margin-top:12px">用户申请把保证金转回余额；通过后若保证金低于门槛，将自动下线接单。</div><div style="height:10px"></div>'+(a.length?a.map(function(w){var u=Api.user(w.userId);return '<div class="card"><div class="row nw"><div class="mid"><div class="b">'+esc(u.name)+' 转回 '+money(w.amount)+'</div><div class="xs mut">当前保证金 '+money(u.deposit)+' · 在手订单 '+Api.activeCount(u.id)+' · '+fmt(w.t)+'</div></div>'+(w.status==='pending'?'<button class="btn s" data-act="dp-no" data-id="'+w.id+'">驳回</button><button class="btn s p" data-act="dp-ok" data-id="'+w.id+'">通过</button>':({done:'<span class="badge b-green">已通过</span>',rejected:'<span class="badge b-red">已驳回</span>'}[w.status]))+'</div></div>';}).join(''):empty('🛡️','暂无申请'));
};
PAGES.rel=function(){
  if(!can('relation.edit')) return noPerm('relation.edit');
  var t=fv('rt','all'), list=Api.relations.list().filter(function(r){return (t==='all'||r.type===t)&&match('rq',[Api.name(r.bossId),Api.name(r.hunterId),r.note]);});
  var cnt=function(k){return D().relations.filter(function(r){return r.type===k;}).length;};
  return '<div style="height:12px"></div>'+search('rq','搜索发单人 / 接单人 / 备注','<button class="btn p" data-act="rel-add" style="height:38px;flex:none">＋ 绑定</button>')+
    chips('rt',[['all','全部',D().relations.length],['exclusive','专属',cnt('exclusive')],['favorite','收藏',cnt('favorite')],['blacklist','黑名单',cnt('blacklist')]],'all')+(list.length?list.map(relCard).join(''):empty('🔗','暂无关系'));
};
PAGES.content=function(){
  if(!can('content.notice')) return noPerm('content.notice');
  return '<div class="btns" style="margin-top:12px"><button class="btn p" data-act="ann-new">＋ 发布公告</button><button class="btn" data-act="act-new">＋ 发布活动</button></div>'+
    '<h2>公告</h2>'+D().announcements.map(function(a){return '<div class="card"><div class="row nw"><b class="mid">'+(a.top?'<span class="badge b-red">置顶</span> ':'')+esc(a.title)+'</b><button class="btn s d" data-act="ann-del" data-id="'+a.id+'">删除</button></div><div class="sm mut" style="margin-top:4px">'+esc(a.body)+'</div></div>';}).join('')+
    '<h2>活动</h2>'+D().activities.map(function(a){return '<div class="card"><b>'+esc(a.title)+'</b>'+(a.banner?' <span class="badge b-acc">横幅</span>':'')+'<div class="sm mut">'+esc(a.desc)+'</div><div class="xs dim">'+fmt(a.start)+' ~ '+fmt(a.end)+'</div></div>';}).join('');
};
PAGES.settings=function(){
  if(!can('settings.edit')) return noPerm('settings.edit');
  var s=D().settings;
  return '<form data-form="settings" style="margin-top:12px"><div class="card"><h3>门槛与派单</h3><div class="row nw" style="margin-bottom:12px"><div class="mid"><div class="b">自动派单</div><div class="xs mut">关闭后「系统派单」直接进大厅</div></div><label class="sw"><input type="checkbox" name="auto"'+(s.auto?' checked':'')+'><i></i></label></div>'+
    '<div class="grid2"><div class="field"><label class="fl">保证金门槛（元）</label><input class="inp" type="number" name="depositMin" value="'+s.depositMin+'"></div><div class="field"><label class="fl">免签发单数</label><input class="inp" type="number" name="freePost" value="'+s.freePost+'"></div></div>'+
    '<div class="field"><label class="fl">每人同时接单上限</label><input class="inp" type="number" name="maxc" min="1" max="10" value="'+s.maxc+'"></div></div>'+
    '<div class="card"><h3>费率阶梯（示例）</h3>'+s.tiers.map(function(t,i){return '<div class="grid2" style="grid-template-columns:1fr 1fr 1fr;gap:6px"><div class="field"><label class="fl">档位</label><input class="inp" name="tn'+i+'" value="'+esc(t.name)+'"></div><div class="field"><label class="fl">30天≥（元）</label><input class="inp" type="number" name="tm'+i+'" value="'+t.min+'"></div><div class="field"><label class="fl">费率 %</label><input class="inp" type="number" name="tr'+i+'" value="'+t.rate+'"></div></div>';}).join('')+'</div>'+
    '<div class="card"><h3>需求类型与基础价（示例）</h3>'+s.types.map(function(t,i){return '<div class="grid2"><div class="field"><label class="fl">类型</label><input class="inp" name="yn'+i+'" value="'+esc(t.name)+'"></div><div class="field"><label class="fl">基础价</label><input class="inp" type="number" name="yb'+i+'" value="'+t.base+'"></div></div>';}).join('')+'</div>'+
    '<button class="btn p blk" type="submit" style="height:46px">保存设置</button></form>';
};
PAGES.oplog=function(){
  if(!can('log.view')) return noPerm('log.view');
  var a=D().oplogs.slice().sort(function(x,y){return y.t-x.t;});
  return '<div style="height:12px"></div><div class="card">'+timeline(a.slice(0,80).reverse().map(function(l){return {who:l.who,t:l.t,txt:l.txt};}))+'</div>';
};
PAGES.staffs=function(){
  if(!can('staff.manage')) return noPerm('staff.manage');
  return '<div class="banner blue" style="margin-top:12px">超级管理员拥有全部权限；客服只拥有被勾选的权限点，未授权的菜单和按钮不显示，接口也会拒绝。</div>'+
    '<button class="btn p blk" data-act="staff-new" style="margin-bottom:10px">＋ 新增客服</button>'+
    Api.staff.list().map(function(u){ var sup=u.staff.role==='super';
      return '<div class="li"'+(sup?'':' data-act="go" data-page="staffEdit" data-id="'+u.id+'"')+'>'+av(u,40)+'<div class="mid"><div class="t">'+esc(u.name)+' '+(sup?'<span class="badge b-acc">超级管理员</span>':'<span class="badge b-blue">客服</span>')+(u.status==='disabled'?' <span class="badge b-gray">已停用</span>':'')+'</div><div class="s">'+u.phone+' · '+(sup?'全部权限':u.staff.perms.length+' 项权限')+'</div></div>'+(sup?'':'<span class="dim">›</span>')+'</div>'; }).join('');
};
PAGES.staffEdit=function(id){
  if(!can('staff.manage')) return noPerm('staff.manage');
  var u=Api.user(id); if(!u||!Api.isStaff(u)||u.staff.role!=='cs') return empty('🤔','客服不存在');
  return '<div class="card" style="margin-top:12px"><div class="row nw">'+av(u,44)+'<div class="mid"><div class="b">'+esc(u.name)+'</div><div class="xs mut">'+u.phone+' · 已授权 '+u.staff.perms.length+' 项</div></div><span class="xs mut">'+(u.status==='active'?'启用':'停用')+'</span>'+sw('staff',u.status==='active',' data-id="'+u.id+'"')+'</div>'+
    '<div class="btns"><button class="btn s" data-act="perm-preset" data-v="all">全选</button><button class="btn s" data-act="perm-preset" data-v="def">默认（客服基础）</button><button class="btn s" data-act="perm-preset" data-v="none">清空</button><button class="btn s ghost" data-act="staff-pwd" data-id="'+u.id+'">重置密码</button></div></div>'+
    '<form data-form="perms" data-id="'+u.id+'">'+PERM_GROUPS.map(function(g){return '<h2>'+g[0]+'</h2><div class="perm">'+g[1].map(function(p){var on=u.staff.perms.indexOf(p[0])>=0;return '<label class="'+(on?'on':'')+'"><input type="checkbox" name="perm" value="'+p[0]+'"'+(on?' checked':'')+'><span>'+p[1]+'</span></label>';}).join('')+'</div>';}).join('')+
    '<div class="note" style="margin-top:12px">「客服账号与权限」只属于超级管理员，不能授予客服。</div><button class="btn p blk" type="submit" style="height:46px;margin-top:12px">保存权限</button></form>';
};
