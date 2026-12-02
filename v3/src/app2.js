
/* ---------------- 组件 ---------------- */
function badge(st){ var s=ST[st]||[st,'gray']; return '<span class="badge b-'+s[1]+'">'+s[0]+'</span>'; }
function empty(e,t,btn){ return '<div class="empty"><div class="e">'+e+'</div><p>'+t+'</p>'+(btn||'')+'</div>'; }
function chips(key,items,def){ var v=ui.f[key]==null?def:ui.f[key]; return '<div class="chips">'+items.map(function(x){return '<button class="chip'+(x[0]===v?' on':'')+'" data-act="chip" data-k="'+key+'" data-v="'+x[0]+'">'+x[1]+(x[2]!=null?' '+x[2]:'')+'</button>';}).join('')+'</div>'; }
function seg(key,items,def){ var v=ui.f[key]==null?def:ui.f[key]; return '<div class="seg">'+items.map(function(x){return '<button class="'+(x[0]===v?'on':'')+'" data-act="chip" data-k="'+key+'" data-v="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</div>'; }
function fv(key,def){ return ui.f[key]==null?def:ui.f[key]; }
function search(key,ph,extra){ return '<div class="search"><input class="inp" data-q="'+key+'" placeholder="'+esc(ph)+'" value="'+esc(ui.q[key]||'')+'" enterkeyhint="search">'+(extra||'')+'</div>'; }
function match(key,arr){ var q=String(ui.q[key]||'').trim().toLowerCase(); if(!q) return true; return arr.some(function(s){ return String(s||'').toLowerCase().indexOf(q)>=0; }); }
function relTag(r){ return r?'<span class="badge b-'+REL[r.type].c+'">'+REL[r.type].t+'</span>':''; }
function sw(act,on,extra){ return '<label class="sw"><input type="checkbox" data-sw="'+act+'"'+(on?' checked':'')+(extra||'')+'><i></i></label>'; }
function realTag(u){ var s=Api.realState(u); return {ok:'<span class="badge b-green">已认证</span>',pending:'<span class="badge b-amb">审核中</span>',expired:'<span class="badge b-red">已逾期</span>',none:'<span class="badge b-gray">未认证</span>'}[s]; }
function orderCard(o,opt){
  opt=opt||{}; var side=opt.side, other=side==='post'?o.hunterId:o.bossId;
  var who=side==='post'?(o.hunterId?'接单人 '+esc(Api.name(o.hunterId)):'等待接单'):side==='take'?'发单人 '+esc(Api.name(o.bossId)):esc(Api.name(o.bossId))+(o.hunterId?' → '+esc(Api.name(o.hunterId)):'');
  var foot='';
  if(opt.grab){ var why=Api.orders.grabCheck(me,o); foot='<div class="f"><span class="xs mut mid">'+(why?esc(why):'截止 '+left(o.deadline))+'</span><button class="btn s p" data-act="grab" data-id="'+o.id+'"'+(why?' disabled':'')+'>抢单</button></div>'; }
  else if(o.status==='assigned'&&o.hunterId===(me&&me.id)) foot='<div class="f"><span class="xs amb mid">指定你接单，请确认</span><button class="btn s" data-act="refuse" data-id="'+o.id+'">拒绝</button><button class="btn s p" data-act="accept" data-id="'+o.id+'">接单</button></div>';
  else if(o.status==='cancelReq'&&o.cancelReq&&me&&!Api.isStaff(me)&&o.cancelReq.by!==me.id) foot='<div class="f"><span class="xs red mid">对方申请取消，待你处理</span><button class="btn s" data-act="cr-no" data-id="'+o.id+'">拒绝</button><button class="btn s p" data-act="cr-ok" data-id="'+o.id+'">同意</button></div>';
  else if(o.status==='review'&&o.bossId===(me&&me.id)) foot='<div class="f"><span class="xs amb mid">接单人已提交完成，待你验收</span><button class="btn s p" data-act="go" data-page="order" data-id="'+o.id+'">去验收</button></div>';
  return '<div class="oc" data-act="go" data-page="order" data-id="'+o.id+'"><div class="h"><span class="tag">'+esc(o.type)+'</span><span class="tag">'+LEVELS[o.level]+'</span>'+badge(o.status)+
    (o.parentId?'<span class="badge b-acc">续单</span>':'')+(o.extras&&o.extras.length?'<span class="badge b-amb">补追缴</span>':'')+'<span class="pr">'+money(o.price+Api.extrasSum(o))+'</span></div>'+
    '<div class="tt">'+esc(o.target)+'</div><div class="m"><span>玩家ID '+esc(o.uid)+'</span><span>'+who+'</span><span>'+ago(o.created)+'</span>'+(['doing','review'].indexOf(o.status)>=0?'<span>进度 '+o.progress+'%</span>':'')+'</div>'+foot+'</div>';
}
function orderList(a,emptyTxt,opt){
  opt=opt||{};
  if(!a.length) return empty('📭',emptyTxt||'暂无订单');
  if(!isWide()) return a.map(function(o){return orderCard(o,opt);}).join('');
  return orderTable(a,opt);
}
function orderTable(a,opt){
  opt=opt||{}; var side=opt.side;
  var whoH=side==='post'?'接单人':side==='take'?'发单人':'发单 / 接单';
  return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>订单号</th><th>类型</th><th>需求</th><th>玩家ID</th><th>'+whoH+'</th><th style="text-align:right">金额</th><th>状态</th><th>时间</th></tr></thead><tbody>'+
    a.map(function(o){
      var who=side==='post'?(o.hunterId?esc(Api.name(o.hunterId)):'等待接单'):side==='take'?esc(Api.name(o.bossId)):esc(Api.name(o.bossId))+(o.hunterId?' → '+esc(Api.name(o.hunterId)):'');
      return '<tr data-act="go" data-page="order" data-id="'+o.id+'"><td class="mono">'+o.no+'</td><td>'+esc(o.type)+(o.parentId?' <span class="badge b-acc">续单</span>':'')+(o.extras&&o.extras.length?' <span class="badge b-amb">补</span>':'')+'</td><td class="ell-td" title="'+esc(o.target)+'">'+esc(o.target)+'</td><td>'+esc(o.uid)+'</td><td>'+who+'</td><td class="num">'+money(o.price+Api.extrasSum(o))+'</td><td>'+badge(o.status)+'</td><td class="mut nowrap">'+ago(o.created)+'</td></tr>';
    }).join('')+'</tbody></table></div>';
}
function userTable(list){
  return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>用户</th><th>手机</th><th>认证</th><th style="text-align:right">余额</th><th style="text-align:right">保证金</th><th>发单 / 接单</th><th>状态</th></tr></thead><tbody>'+
    list.map(function(u){ var st=Api.users.stats(u), rs=Api.realState(u);
      return '<tr data-act="go" data-page="user" data-id="'+u.id+'"><td><div class="row nw">'+av(u,28)+'<span class="b">'+esc(u.name)+'</span></div></td><td class="mono">'+u.phone+'</td><td>'+realTag(u)+'</td><td class="num">'+money(u.balance)+'</td><td class="num">'+money(u.deposit)+'</td><td>'+st.postN+' / '+st.takeN+'</td><td>'+(u.status==='banned'?'<span class="badge b-red">封禁</span>':u.online?'<span class="badge b-green">接单中</span>':'<span class="badge b-gray">休息</span>')+(rs==='pending'?' <span class="badge b-amb">实人待审</span>':'')+'</td></tr>';
    }).join('')+'</tbody></table></div>';
}
function userLi(u,sub){
  var r=me&&!Api.isStaff(me)?Api.relations.of(me.id,u.id):null;
  return '<div class="li" data-act="go" data-page="user" data-id="'+u.id+'">'+av(u,42)+'<div class="mid"><div class="t">'+esc(u.name)+' <span class="tag">'+LEVELS[u.level]+'</span> '+relTag(r)+(u.status==='banned'?' <span class="badge b-red">封禁</span>':'')+
    (u.online&&u.status==='active'?' <span class="badge b-green">接单中</span>':'')+'</div><div class="s ell">'+(sub||('★'+(Api.rating(u)||0).toFixed(1)+' · '+esc(u.tags.join('/'))+' · '+esc(u.rank||'未填段位')))+'</div></div><span class="dim">›</span></div>';
}
function timeline(logs){ return '<div class="tl">'+logs.slice().reverse().map(function(l){return '<div class="it"><div class="w">'+esc(l.who)+' · '+fmt(l.t)+'</div><div class="x">'+esc(l.txt)+'</div></div>';}).join('')+'</div>'; }
function noticesList(){
  var ns=Api.notices.list(me);
  if(!ns.length) return empty('🔕','暂无消息');
  return '<div class="menu">'+ns.slice(0,60).map(function(n){ return '<div class="li"'+(n.orderId?' data-act="go" data-page="order" data-id="'+n.orderId+'"':'')+'><div class="ic">'+(n.read?'📄':'🔵')+'</div><div class="mid"><div class="sm'+(n.read?' mut':'')+'">'+esc(n.txt)+'</div><div class="s">'+ago(n.t)+'</div></div>'+(n.orderId?'<span class="dim">›</span>':'')+'</div>'; }).join('')+'</div>';
}
function gateBanner(kind){
  var g=kind==='post'?Api.postGate(me):Api.takeGate(me); if(!g.length) return '';
  return '<div class="banner amb">'+(kind==='post'?'发单前需先：':'接单前需先：')+esc(g.join('、'))+'。<a href="#" data-act="tab" data-tab="me">去「我的 › 待处理」完成</a></div>';
}
function persistBanner(){ return Store.persistOk()?'':'<div class="banner amb">当前浏览器不允许本地存储（如无痕模式），数据只在本页面有效，刷新后恢复示例数据。</div>'; }

/* ---------------- 登录页 ---------------- */
var DEMO={
  user:[['13700000001','张三','已完成认证，发单 + 接单都有数据'],['13700000002','李四','张三的专属接单人'],['13700000003','王五','实人逾期、未签合同，演示门槛'],['13700000005','老K','余额充足的发单用户']],
  staff:[['13800000001','超级管理员','全部权限，可给客服授权'],['13800000002','客服·小美','默认 5 项权限'],['13800000003','客服·阿杰','仅 查看订单 / 查看用户']]
};
function loginView(){
  var isCode=ui.loginMode==='code', st=ui.entry==='staff';
  return '<div class="login">'+persistBanner()+
    '<div class="brand"><div class="lg">洲</div><div><b>'+APP_NAME+'</b><small>发单 · 接单 · 组队 一个账号搞定（演示 '+VER+')</small></div></div>'+
    '<div class="login-side"><div class="entries"><button class="'+(!st?'on':'')+'" data-act="entry" data-v="user"><b>👤 用户登录</b><small>同一账号可发单也可接单</small></button><button class="'+(st?'on':'')+'" data-act="entry" data-v="staff"><b>🛡️ 管理端</b><small>超级管理员 / 客服</small></button></div>'+
    '<div class="card"><div class="seg"><button class="'+(!isCode?'on':'')+'" data-act="loginmode" data-v="pwd">密码登录</button><button class="'+(isCode?'on':'')+'" data-act="loginmode" data-v="code">验证码登录</button></div>'+
      '<form data-form="login" autocomplete="off"><div class="field"><label class="fl">手机号</label><input class="inp" name="phone" type="tel" inputmode="numeric" maxlength="11" placeholder="请输入 11 位手机号" value="'+esc(ui.loginPhone||'')+'"></div>'+
      (isCode?'<div class="field"><label class="fl">验证码</label><div class="codebox"><input class="inp" name="secret" inputmode="numeric" maxlength="6" placeholder="6 位验证码"><button type="button" class="btn" data-act="sendcode">获取验证码</button></div></div>':
        '<div class="field"><label class="fl">密码</label><input class="inp" name="secret" type="password" placeholder="请输入密码"></div>')+
      '<button class="btn p blk" type="submit" style="height:46px">'+(st?'登录管理端':'登录')+'</button></form>'+
      (st?'<div class="xs mut" style="margin-top:10px">超级管理员拥有全部权限；客服只能看到被授权的菜单和操作。</div>':'<div class="row" style="margin-top:10px"><span class="xs mut mid">还没有账号？</span><a href="#" data-act="register" class="sm">注册新账号</a></div>')+'</div>'+
    '<h2>演示账号 <span class="xs mut" style="font-weight:400">密码均为 123456，点一下直接登录</span></h2>'+
    '<div class="menu">'+DEMO[ui.entry].map(function(a){ return '<div class="li" data-act="quick" data-phone="'+a[0]+'"><span class="av" style="width:36px;height:36px;font-size:15px;background:hsl('+hash(a[0])%360+',45%,60%)">'+esc(a[1].slice(-2,-1)==='·'?a[1].slice(-1):a[1].slice(0,1))+'</span><div class="mid"><div class="t">'+esc(a[1])+'</div><div class="s">'+a[0]+' · '+esc(a[2])+'</div></div><span class="btn s">登录</span></div>'; }).join('')+'</div>'+
    '</div><div class="note">这是纯前端演示：所有数据都是虚构示例，只保存在本机浏览器；验证码、充值、实人认证、合同、提现均为模拟。</div>'+
    '<div class="foot">演示原型 · 不收集任何真实信息 · <a href="#" data-act="reset">重置演示数据</a> · '+VER+'</div></div>';
}
function registerSheet(){
  sheet({title:'注册新账号',ok:'注册并登录',html:
    '<div class="field"><label class="fl">手机号</label><input class="inp" name="phone" type="tel" inputmode="numeric" maxlength="11" placeholder="11 位手机号（演示用，可随便填）"></div>'+
    '<div class="field"><label class="fl">昵称</label><input class="inp" name="name" maxlength="12" placeholder="平台上显示的名字"></div>'+
    '<div class="field"><label class="fl">密码</label><input class="inp" name="pwd" type="password" placeholder="至少 6 位"></div>'+
    '<div class="field"><label class="fl">邀请码（选填）</label><input class="inp" name="invite" maxlength="10" placeholder="如 YQU18"></div>'+
    '<div class="field"><label class="fl">擅长（接单时用，可多选）</label><div class="pick">'+D().settings.types.map(function(t){return '<label><input type="checkbox" name="tags" value="'+esc(t.name)+'"><span>'+esc(t.name)+'</span></label>';}).join('')+'</div></div>'+
    '<div class="note">注册后即可发单；接单需在「我的」完成手机号绑定、实人认证、签署合同并缴纳保证金（均为模拟）。</div>',
    onOk:function(){ var r=Api.auth.register({phone:sv('phone'),name:sv('name'),pwd:sv('pwd'),invite:sv('invite'),tags:checks('tags')}); if(!r.ok){ toast(r.msg,'err'); return false; } ui.stack=[]; ui.tab={}; toast('注册成功，欢迎 '+r.data.name); render(); return true; }});
}

/* ---------------- 外壳 ---------------- */
var VIEWS={user:{},staff:{}}, PAGES={};
function render(){
  me=Api.auth.me();
  var app=$('#app'), body=document.body;
  if(!me){ body.className=''; app.innerHTML=loginView(); $('#modal').innerHTML=''; return; }
  var r=role(), top=ui.stack[ui.stack.length-1], t=curTab(), html='', title;
  if(top&&PAGES[top.page]){ html=PAGES[top.page](top.id); title=PAGE_TITLE[top.page]||''; if(top.page==='user'&&r==='staff') title='用户详情'; }
  else { ui.stack=[]; html=VIEWS[r][t](); title=TAB_TITLE[t]; }
  ui.bp=bp();
  var unread=Api.notices.unread(me), hasAct=html.indexOf('class="actbar"')>=0;
  var head='<div class="top"><div class="in">'+(top?'<button class="ib" data-act="back" aria-label="返回">‹</button>':av(me,34))+'<h1>'+esc(title)+'</h1>'+
    (r==='staff'?'<span class="rolepill">'+(Api.isSuper(me)?'超级管理员':'客服')+'</span><button class="ib" data-act="go" data-page="notices" aria-label="消息">🔔'+(unread?'<i>'+unread+'</i>':'')+'</button>':
      '<span class="rolepill">'+(me.online?'接单中':'休息中')+'</span>')+'</div></div>';
  var tabs='<div class="tabs"><div class="in">'+tabsFor().map(function(x){ var n=tabBadge(x[0]); return '<button class="'+(x[0]===t&&!top?'on':'')+'" data-act="tab" data-tab="'+x[0]+'"><span class="e">'+x[1]+'</span>'+x[2]+(n?'<i class="dot">'+n+'</i>':'')+'</button>'; }).join('')+'</div></div>';
  body.className='has-shell bp-'+ui.bp+(hasAct?' has-act':'')+(r==='staff'?' is-staff':' is-user');
  app.innerHTML=sideNavHtml(r,t,top)+'<div class="workspace">'+head+'<div class="page">'+html+'</div></div>'+(hasAct?'':tabs);
  afterRender();
  if(r==='user'){ var p=Api.notices.pop(me); if(p) toast('📣 '+p.txt,'pop'); }
}
function staffMoreItems(){
  var s=Api.stats();
  return [['after','⚖️','售后与取消申请',s.after+s.cancelReq,can('aftersale.handle')||can('order.cancel')],['settle','💸','结算中心',s.toSettle,can('settle.handle')],
    ['withdraws','🏧','提现审核',s.withdraws,can('finance.withdraw')],['deposits','🛡️','保证金审核',s.deposits,can('finance.deposit')],['rel','🔗','用户关系',0,can('relation.edit')],
    ['staffOrder','📝','代客录单',0,can('order.create')],['content','📢','公告与活动',0,can('content.notice')],['settings','⚙️','系统设置',0,can('settings.edit')],
    ['oplog','📜','操作日志',0,can('log.view')],['staffs','🧑‍💼','客服账号与权限',0,can('staff.manage')],['notices','🔔','消息通知',Api.notices.unread(me),true]].filter(function(x){return x[4];});
}
function sideNavHtml(r,t,top){
  var page=top&&top.page, items=tabsFor().map(function(x){
    var on=!page&&x[0]===t, n=tabBadge(x[0]);
    return '<button class="nav-item'+(on?' on':'')+'" data-act="tab" data-tab="'+x[0]+'"><span class="e">'+x[1]+'</span>'+x[2]+(n?'<i class="dot">'+n+'</i>':'')+'</button>';
  }).join('');
  var extra='';
  if(r==='staff'){
    extra='<div class="nav-lab">管理</div>'+staffMoreItems().map(function(x){
      return '<button class="nav-item'+(page===x[0]?' on':'')+'" data-act="go" data-page="'+x[0]+'"><span class="e">'+x[1]+'</span>'+x[2]+(x[3]?'<i class="dot">'+x[3]+'</i>':'')+'</button>';
    }).join('');
  }
  return '<aside class="nav-side"><div class="nav-brand"><div class="lg">洲</div><div><b>'+APP_NAME+'</b><small>'+VER+(r==='staff'?' · 管理端':'')+'</small></div></div><div class="nav-scroll">'+items+extra+'</div>'+
    '<div class="nav-foot"><div class="who">'+av(me,32)+'<div class="mid"><div class="b ell sm">'+esc(me.name)+'</div><div class="xs mut">'+(r==='staff'?(Api.isSuper(me)?'超级管理员':'客服'):(me.online?'接单中':'休息中'))+'</div></div></div>'+
    (r==='user'?'<button class="btn p blk" style="margin-top:8px" data-act="go" data-page="newOrder">＋ 发布订单</button>':'')+
    '<button class="btn ghost blk" style="margin-top:6px" data-act="logout">退出登录</button></div></aside>';
}
function tabBadge(t){
  if(role()==='user'){
    if(t==='msg') return Api.notices.unread(me);
    if(t==='orders') return D().orders.filter(function(o){ return (o.hunterId===me.id&&o.status==='assigned')||(o.bossId===me.id&&o.status==='review')||(o.status==='cancelReq'&&o.cancelReq&&o.cancelReq.by!==me.id&&(o.bossId===me.id||o.hunterId===me.id)); }).length;
    if(t==='me') return Api.users.todo(me).filter(function(x){return x[0]!=='voice';}).length;
    return 0;
  }
  var s=Api.stats();
  if(t==='orders') return s.cancelReq+s.after; if(t==='users'&&can('user.audit')) return s.realPending; return 0;
}
function afterRender(){
  var top=$('.top'); if(top) document.documentElement.style.setProperty('--head-h',top.offsetHeight+'px');
  var ab=$('.actbar'); if(ab) document.documentElement.style.setProperty('--act-h',ab.offsetHeight+'px');
  if(ui.focus){ var el=$('[data-q="'+ui.focus.k+'"]'); if(el){ el.focus(); try{ el.setSelectionRange(ui.focus.pos,ui.focus.pos); }catch(e){} } ui.focus=null; }
}
