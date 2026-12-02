
/* ---------------- 通用组件 ---------------- */
function badge(s){ return '<span class="badge b-'+ST[s].c+'">'+ST[s].t+'</span>'; }
function bar(p){ return '<div class="bar"><i style="width:'+Math.max(0,Math.min(100,p))+'%"></i></div>'; }
function empty(icon,txt){ return '<div class="empty"><b>'+icon+'</b>'+txt+'</div>'; }
function chips(key,items,def){
  var cur=ui.f[key]==null?def:ui.f[key];
  return '<div class="chips">'+items.map(function(it){ return '<button class="chip'+(cur===it[0]?' on':'')+'" data-act="chip" data-k="'+key+'" data-v="'+it[0]+'">'+esc(it[1])+(it[2]?'<i class="dot">'+it[2]+'</i>':'')+'</button>'; }).join('')+'</div>';
}
function seg(key,items,def){
  var cur=ui.f[key]==null?def:ui.f[key];
  return '<div class="seg">'+items.map(function(it){ return '<button class="'+(cur===it[0]?'on':'')+'" data-act="chip" data-k="'+key+'" data-v="'+it[0]+'">'+esc(it[1])+'</button>'; }).join('')+'</div>';
}
function fv(key,def){ return ui.f[key]==null?def:ui.f[key]; }
function search(key,ph){ return '<div class="search"><input class="inp" type="search" data-q="'+key+'" value="'+esc(ui.q[key]||'')+'" placeholder="'+esc(ph)+'" enterkeyhint="search"></div>'; }
function match(key){ var q=(ui.q[key]||'').trim().toLowerCase(); var a=Array.prototype.slice.call(arguments,1); return !q||a.some(function(x){return String(x||'').toLowerCase().indexOf(q)>=0;}); }
function lockTag(p){ return me&&!Api.can(me,p)&&Api.isStaff(me)?' <span class="lock-ic">🔒</span>':''; }
function relTag(r){ return r?'<span class="tag '+REL[r.type].c+'">'+REL[r.type].t+'</span>':''; }
function hunterStatus(u){ return u.status==='banned'?'<span class="badge b-red">已封禁</span>':u.status==='pending'?'<span class="badge b-amber">待审核</span>':(u.h.online?'<span class="badge b-green">在线</span>':'<span class="badge b-gray">离线</span>'); }
function certTag(c){ return {none:'<span class="tag">未提交资质</span>',pending:'<span class="tag amb">资质审核中</span>',approved:'<span class="tag acc">资质已认证</span>',rejected:'<span class="tag red">资质被驳回</span>'}[c]||''; }

function orderCard(o,opts){
  opts=opts||{}; var r=role(), b=Api.user(o.bossId), h=Api.user(o.hunterId);
  var nf=o.files.length;
  var extra='';
  if(opts.grab){
    var why=Api.orders.grabCheck(me,o);
    extra='<div class="btns"><button class="btn p" data-act="grab" data-id="'+o.id+'"'+(why?' disabled':'')+'>⚡ 抢单</button>'+(why?'<span class="mut sm" style="align-self:center">'+esc(why)+'</span>':'<span class="mut sm" style="align-self:center">实得约 '+money(o.price*(100-D().settings.commission)/100)+'</span>')+'</div>';
  }
  return '<div class="card tap oc'+(o.status==='assigned'&&r==='hunter'?' hl':'')+(o.status==='dispute'?' danger':'')+'" data-act="go" data-page="order" data-id="'+o.id+'">'+
    '<div class="l1"><span class="ty">'+esc(o.type)+'</span><span class="tag">'+LEVELS[o.level]+'</span>'+(o.mode==='assign'?'<span class="tag acc">指定</span>':'')+'<span class="sp"></span>'+badge(o.status)+'</div>'+
    '<div class="row nw"><span class="no ellip">'+o.no+' · '+ago(o.created)+'</span><span class="sp"></span><span class="price">'+money(o.price)+'</span></div>'+
    '<div class="tg">'+esc(o.target)+'</div>'+
    (ACTIVE.indexOf(o.status)>=0&&o.status!=='assigned'?'<div class="row nw" style="margin-top:6px"><div style="flex:1">'+bar(o.progress)+'</div><span class="xs mut">'+o.progress+'%</span></div>':'')+
    '<div class="meta">'+(r!=='boss'?'<span>👑 '+esc(r==='hunter'&&o.status==='hall'?maskName(b&&b.name):(b?b.name:'—'))+'</span>':'')+(r!=='hunter'?'<span>🎮 '+esc(h?h.name:'待安排')+'</span>':'')+
    '<span>⏱ '+left(o.deadline)+'</span><span>'+esc(o.server)+'</span>'+(nf?'<span>📷 '+nf+'</span>':'')+'</div>'+extra+'</div>';
}
function orderList(list,emptyTxt,opts){ return list.length?list.map(function(o){return orderCard(o,opts);}).join(''):empty('📭',emptyTxt||'暂无订单'); }
function hunterLi(u,right){
  return '<div class="li" data-act="go" data-page="hunter" data-id="'+u.id+'">'+av(u,44,true)+'<div class="mid"><div class="t"><span class="ellip">'+esc(u.name)+'</span><span class="tag" style="margin:0">'+LEVELS[u.h.level]+'</span>'+hunterStatus(u)+'</div>'+
    '<div class="s">★ '+(Api.rating(u)?Api.rating(u).toFixed(1):'—')+' · '+u.h.tags.join(' / ')+'</div></div><div class="r">'+(right||'')+'</div></div>';
}
function bossLi(u,right){
  var v=Api.bosses.vip(u);
  return '<div class="li" data-act="go" data-page="boss" data-id="'+u.id+'">'+av(u,44)+'<div class="mid"><div class="t"><span class="ellip">'+esc(u.name)+'</span><span class="badge b-'+v[1]+'">'+v[0]+'</span>'+(u.status==='banned'?'<span class="badge b-red">已封禁</span>':'')+'</div>'+
    '<div class="s">余额 '+money(u.b.balance)+' · 累计消费 '+money(u.b.spent)+'</div></div><div class="r">'+(right||'')+'</div></div>';
}
function timeline(o){
  return '<ul class="tl">'+o.logs.slice().reverse().map(function(l){ return '<li><div><span class="w">'+esc(l.who)+'</span><span class="t">'+fmt(l.t)+'</span></div><div class="x">'+esc(l.txt)+'</div></li>'; }).join('')+'</ul>';
}
function noticesList(list){
  if(!list.length) return empty('🔕','暂无消息');
  return list.map(function(n){
    return '<div class="li"'+(n.orderId?' data-act="go" data-page="order" data-id="'+n.orderId+'"':'')+' style="align-items:flex-start'+(n.read?';opacity:.6':'')+'"><div class="ic" style="width:34px;height:34px;border-radius:10px;background:var(--card2);display:flex;align-items:center;justify-content:center;flex:none">'+(n.read?'📨':'📩')+'</div>'+
      '<div class="mid"><div style="font-size:14px;'+(n.read?'':'font-weight:700')+'">'+esc(n.txt)+'</div><div class="xs dim">'+ago(n.t)+(n.orderId?' · 查看订单 ›':'')+'</div></div>'+(n.read?'':'<i class="dot" style="align-self:center">新</i>')+'</div>';
  }).join('');
}
function persistBanner(){
  return Store.persistOk?'':'<div class="banner red">⚠️ 当前浏览器不允许本地保存（无痕模式或部分微信环境），刷新后会恢复成示例数据。</div>';
}

/* ---------------- 登录页 ---------------- */
var DEMO={
  staff:[['13800000001','超级管理员','管理员 · 全部权限'],['13800000002','客服·小美','客服 · 权限受限']],
  hunter:[['13900000001','夜鹰','3 级 · 护航/摸金/排位'],['13900000002','老K','2 级 · 跑刀/摸金'],['13900000006','新人小王','待审核账号']],
  boss:[['13700000001','张老板','有专属打手 · 余额充足'],['13700000003','Cathy','余额较少'],['13700000004','王总','钻石 VIP']]
};
function loginView(){
  var e=ui.entry, isCode=ui.loginMode==='code';
  var ents=[['staff','🛡️','管理端','管理员 / 客服'],['hunter','🎯','打手','接单赚钱'],['boss','👑','老板','发单派单']];
  return '<div class="login">'+
    '<div class="brand"><div class="logo"><i></i></div><div><h1>三角洲接单台</h1><p>派单 · 接单 · 结算一体化（演示版 v2）</p></div></div>'+
    '<div class="entries">'+ents.map(function(x){ return '<button class="entry'+(e===x[0]?' on':'')+'" data-act="entry" data-v="'+x[0]+'"><b>'+x[1]+'</b><span>'+x[2]+'</span><small>'+x[3]+'</small></button>'; }).join('')+'</div>'+
    '<div class="card corner">'+
      '<div class="seg"><button class="'+(isCode?'':'on')+'" data-act="loginmode" data-v="pwd">密码登录</button><button class="'+(isCode?'on':'')+'" data-act="loginmode" data-v="code">验证码登录</button></div>'+
      '<form data-form="login" autocomplete="off">'+
        '<div class="field"><label class="fl">手机号</label><input class="inp" name="phone" type="tel" inputmode="numeric" maxlength="11" placeholder="请输入 11 位手机号" value="'+esc(ui.loginPhone||'')+'"></div>'+
        (isCode?'<div class="field"><label class="fl">验证码</label><div class="codebox"><input class="inp" name="secret" inputmode="numeric" maxlength="6" placeholder="6 位验证码"><button type="button" class="btn" data-act="sendcode">获取验证码</button></div></div>':
          '<div class="field"><label class="fl">密码</label><input class="inp" name="secret" type="password" placeholder="请输入密码"></div>')+
        '<button class="btn p blk" type="submit" style="height:48px;font-size:16px">登录'+({staff:'管理端',hunter:'打手端',boss:'老板端'}[e])+'</button>'+
      '</form>'+
      '<div class="row" style="margin-top:12px;font-size:13px">'+(e==='staff'?'<span class="mut">管理员和客服共用此入口，登录后按权限显示功能</span>':'<span class="mut">还没有账号？</span><a href="javascript:void 0" data-act="register">注册'+(e==='hunter'?'成为打手':'老板账号')+'</a>')+'</div>'+
    '</div>'+
    '<h2 style="font-size:14px">演示账号 <span class="mut xs" style="font-weight:400">（密码均为 123456，点一下直接登录）</span></h2>'+
    '<div class="demo-acc">'+DEMO[e].map(function(a){ var u=D().users.filter(function(x){return x.phone===a[0];})[0];
      return '<div class="li" data-act="quick" data-phone="'+a[0]+'">'+(u?av(u,36):'')+'<div class="mid"><div class="t">'+esc(a[1])+'</div><div class="s">'+a[0]+' · '+esc(a[2])+'</div></div><span class="btn s">一键登录</span></div>'; }).join('')+'</div>'+
    persistBanner()+
    '<div class="banner info">ℹ️ 这是纯前端演示：所有数据都是虚构示例，只保存在你这台设备的浏览器里；验证码、支付、提现均为模拟。</div>'+
    '<div class="foot">© 演示原型 · 不收集任何真实信息 · <a href="javascript:void 0" data-act="reset">重置演示数据</a></div>'+
  '</div>';
}
function registerSheet(){
  var isH=ui.entry==='hunter';
  sheet({title:isH?'🎯 注册打手':'👑 注册老板',ok:'注册并登录',html:
    '<div class="field"><label class="fl">手机号</label><input class="inp" name="phone" type="tel" inputmode="numeric" maxlength="11" placeholder="11 位手机号（演示用，可随便填）"></div>'+
    '<div class="field"><label class="fl">昵称</label><input class="inp" name="name" maxlength="12" placeholder="平台上显示的名字"></div>'+
    '<div class="field"><label class="fl">密码</label><input class="inp" name="pwd" type="password" placeholder="至少 6 位"></div>'+
    (isH?'<div class="field"><label class="fl">游戏段位</label><input class="inp" name="rank" maxlength="30" placeholder="如：烽火地带 钻石Ⅰ"></div>'+
      '<div class="field"><label class="fl">擅长（可多选）</label><div class="pick">'+D().settings.types.map(function(t){return '<label><input type="checkbox" name="tags" value="'+esc(t.name)+'"><span>'+esc(t.name)+'</span></label>';}).join('')+'</div></div>'+
      '<div class="note">注册后需要管理员审核；登录后可在「我的」上传段位截图和实名/资质材料。真实上线还需短信验证、实名认证与用户协议。</div>':
      '<div class="note">注册后余额为 0，可在「我的」里模拟充值后发单。</div>'),
    onOk:function(){
      var r=Api.auth.register(ui.entry,{phone:sv('phone'),name:sv('name'),pwd:sv('pwd'),rank:sv('rank'),tags:checks('tags')});
      if(!r.ok){ toast(r.msg,'err'); return false; }
      toast('注册成功，欢迎 '+r.data.name); ui.stack=[]; ui.tab={}; render(); return true;
    }});
}

/* ---------------- 外壳 ---------------- */
function render(){
  me=Api.auth.me();
  var app=$('#app');
  if(!me){ document.body.classList.remove('has-shell'); app.innerHTML=loginView(); afterRender(); return; }
  document.body.classList.add('has-shell');
  var r=role(), tab=curTab(), top=ui.stack[ui.stack.length-1], body='', title='';
  if(top){
    var fn=PAGES[top.page]; title=PAGE_TITLE[top.page]||'';
    body=fn?fn(top.id):empty('🤔','页面不存在');
  } else { title=TAB_TITLE[tab]; body=VIEWS[r][tab](); }
  var pill=me.role==='admin'?'<span class="rolepill">管理员</span>':me.role==='cs'?'<span class="rolepill cs">客服</span>':me.role==='hunter'?'<span class="rolepill">打手</span>':'<span class="rolepill boss">老板</span>';
  var unread=Api.notices.unread(me);
  var head='<header class="top"><div class="in">'+(top?'<button class="iconbtn" data-act="back" aria-label="返回">‹</button>':av(me,34))+
    '<h1>'+esc(title)+'</h1>'+pill+(r==='staff'?'<button class="iconbtn" data-act="go" data-page="notices" aria-label="消息">🔔'+(unread?'<i class="dot">'+unread+'</i>':'')+'</button>':'')+'</div></header>';
  var badges=tabBadges(r,unread);
  var tabs='<nav class="tabs"><div class="in">'+TABS[r].map(function(t){ return '<button class="'+(!top&&tab===t[0]?'on':'')+'" data-act="tab" data-tab="'+t[0]+'"><b>'+t[1]+'</b>'+t[2]+(badges[t[0]]?'<i class="dot">'+badges[t[0]]+'</i>':'')+'</button>'; }).join('')+'</div></nav>';
  app.innerHTML=head+'<main class="wrap" id="main">'+persistBanner()+body+'</main>'+tabs;
  afterRender();
}
function tabBadges(r,unread){
  var b={};
  if(r==='staff'){ var s=Api.stats(); b.users=s.pendingHunters; b.more=(Api.can(me,'dispute.resolve')?s.disputes+s.withdraws+s.toSettle:0); b.orders=s.hall; }
  if(r==='hunter'){ b.mine=D().orders.filter(function(o){return o.hunterId===me.id&&o.status==='assigned';}).length; b.msg=unread; b.hall=me.status==='active'?D().orders.filter(function(o){return o.status==='hall'&&!Api.orders.grabCheck(me,o);}).length:0; }
  if(r==='boss'){ b.orders=D().orders.filter(function(o){return o.bossId===me.id&&o.status==='review';}).length; b.msg=unread; }
  return b;
}
function afterRender(){
  var h=$('.top'); if(h) document.documentElement.style.setProperty('--head-h',(h.offsetHeight-(parseFloat(getComputedStyle(h).paddingTop)||0))+'px');
  if(ui.focus){ var el=$('[data-q="'+ui.focus.k+'"]'); if(el){ el.focus(); try{ el.setSelectionRange(ui.focus.pos,ui.focus.pos); }catch(e){} } ui.focus=null; }
}
