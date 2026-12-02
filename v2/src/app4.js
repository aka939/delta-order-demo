
/* ================= 打手端 ================= */
VIEWS.hunter.hall=function(){
  var s=D().settings, t=fv('htype','all');
  var list=Api.orders.visible(me).filter(function(o){return o.status==='hall'&&(t==='all'||o.type===t);});
  var head='<div class="card corner" style="margin-top:14px"><div class="row nw">'+av(me,44,true)+'<div style="flex:1;min-width:0"><div class="b">'+esc(me.name)+' <span class="tag" style="margin:0">'+LEVELS[me.h.level]+'</span></div>'+
    '<div class="xs mut">在手 '+Api.activeCount(me.id)+'/'+s.maxc+' · '+me.h.tags.join(' / ')+'</div></div>'+
    '<div style="text-align:center"><button class="sw'+(me.h.online?' on':'')+'" data-act="online" aria-label="在线开关"></button><div class="xs '+(me.h.online?'':'mut')+'" style="color:'+(me.h.online?'var(--acc)':'')+'">'+(me.h.online?'接单中':'已离线')+'</div></div></div></div>';
  if(me.status==='pending') head+='<div class="banner">⏳ 账号审核中。请到「我的」上传段位截图和资质材料并提交审核，管理员通过后即可上线接单。</div>';
  else if(!me.h.online) head+='<div class="banner info">打开右上角开关上线后，才能抢单和接收系统派单。</div>';
  return head+'<h2>大厅订单 <span class="tag">'+list.length+'</span></h2>'+chips('htype',[['all','全部']].concat(s.types.map(function(x){return [x.name,x.name];})),'all')+orderList(list,'大厅暂时没有订单，开着在线等系统派单吧',{grab:true});
};
VIEWS.hunter.mine=function(){
  var all=D().orders.filter(function(o){return o.hunterId===me.id;}).sort(function(a,b){return b.updated-a.updated;}), f=fv('hmine','active');
  var cnt=function(k){return all.filter(function(o){return o.status===k;}).length;};
  var list=all.filter(function(o){ return f==='all'||(f==='active'?ACTIVE.indexOf(o.status)>=0:o.status===f); });
  return '<div style="margin-top:14px"></div>'+chips('hmine',[['active','进行中 '+all.filter(function(o){return ACTIVE.indexOf(o.status)>=0;}).length],['assigned','待确认',cnt('assigned')],['review','待验收'],['dispute','申诉中'],['done','待结算'],['settled','已结算'],['all','全部']],'active')+
    orderList(list,'这里还没有订单');
};
VIEWS.hunter.msg=function(){
  var list=Api.notices.list(me);
  return '<div class="row" style="margin:14px 0 10px"><span class="mut sm">共 '+list.length+' 条</span><span class="sp"></span><button class="btn s" data-act="read-all">全部已读</button></div>'+noticesList(list);
};
VIEWS.hunter.earn=function(){
  var s=D().settings, mine=D().orders.filter(function(o){return o.hunterId===me.id;});
  var pend=mine.filter(function(o){return ['doing','review','done'].indexOf(o.status)>=0;}).reduce(function(a,o){return a+o.price*(100-s.commission)/100;},0);
  var total=mine.filter(function(o){return o.status==='settled';}).reduce(function(a,o){return a+o.net;},0);
  var led=D().ledger.filter(function(l){return l.userId===me.id;}).sort(function(a,b){return b.t-a.t;});
  var days=[]; for(var i=6;i>=0;i--){ var t=Date.now()-i*DAY; days.push({k:Store.ymd(t),l:(new Date(t).getMonth()+1)+'/'+new Date(t).getDate(),v:0}); }
  mine.forEach(function(o){ if(o.status==='settled') days.forEach(function(d){ if(Store.ymd(o.settledAt)===d.k) d.v+=o.net; }); });
  var mx=Math.max.apply(null,days.map(function(d){return d.v;}).concat([1]));
  var ws=D().withdrawals.filter(function(w){return w.hunterId===me.id;}).sort(function(a,b){return b.created-a.created;});
  var wst={pending:['审核中','amber'],paid:['已打款','green'],rejected:['已驳回','red']};
  return '<div class="card corner" style="margin-top:14px;background:linear-gradient(135deg,#22381a,#141b17)"><div class="xs mut">可提现余额</div><div class="price" style="font-size:32px;color:var(--acc)">'+money(me.h.balance)+'</div>'+
    '<div class="btns"><button class="btn p" data-act="withdraw">申请提现</button></div></div>'+
    '<div class="stats" style="margin-top:10px"><div class="stat"><div class="n amb">'+money(pend)+'</div><div class="l">待结算（预估）</div></div><div class="stat"><div class="n">'+money(total)+'</div><div class="l">累计结算收入</div></div>'+
    '<div class="stat"><div class="n">'+money(me.h.deposit)+'</div><div class="l">押金</div></div><div class="stat"><div class="n">'+(Api.rating(me)?Api.rating(me).toFixed(1):'—')+'</div><div class="l">评分（'+me.h.rc+' 条）</div></div></div>'+
    '<div class="card" style="margin-top:12px"><h3>📈 近 7 天结算收入</h3><div class="chart">'+days.map(function(d){return '<div><span>'+(d.v?Math.round(d.v):'')+'</span><i style="height:'+Math.round(d.v/mx*78)+'%"></i>'+d.l+'</div>';}).join('')+'</div></div>'+
    '<h2>提现记录</h2>'+(ws.length?'<div class="card">'+ws.map(function(w){return '<div class="row nw" style="padding:7px 0;border-bottom:1px solid var(--line)"><span style="flex:1">'+money(w.amount)+'</span><span class="xs mut">'+fmt(w.created)+'</span><span class="badge b-'+wst[w.status][1]+'">'+wst[w.status][0]+'</span></div>';}).join('')+'</div>':empty('🏧','还没有提现记录'))+
    '<h2>资金明细</h2>'+(led.length?'<div class="card">'+led.slice(0,30).map(function(l){return '<div class="row nw" style="padding:7px 0;border-bottom:1px solid var(--line)"><span style="flex:1" class="ellip">'+esc(l.type)+'</span><span class="xs mut">'+fmt(l.t)+'</span><b style="width:76px;text-align:right;color:'+(l.amount>0?'var(--acc)':'var(--red)')+'">'+(l.amount>0?'+':'')+money(l.amount)+'</b></div>';}).join('')+'</div>':empty('🧾','暂无资金流水'))+
    '<div class="note" style="margin-top:10px">提现为模拟流程：提交后由管理员审核「打款」。真实上线需对接持牌支付机构的分账/付款能力。</div>';
};
VIEWS.hunter.me=function(){
  var mk=function(k){return D().files.filter(function(f){return f.ownerId===me.id&&f.kind===k;});};
  var certs=mk('cert'), ranks=mk('rank');
  var certAct=me.h.cert==='pending'?'<span class="tag amb">审核中，请等待管理员处理</span>':'<button class="btn s p" data-act="submit-cert">提交资质审核</button>';
  return '<div class="card corner" style="margin-top:14px"><div class="row nw" style="gap:14px">'+
      '<label style="position:relative;cursor:pointer">'+av(me,68,true)+'<span style="position:absolute;right:-2px;bottom:-2px;background:var(--acc);color:#0b0f0d;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:13px">📷</span><input type="file" accept="image/*" data-up="avatar" style="position:absolute;inset:0;opacity:0;width:100%"></label>'+
      '<div style="flex:1;min-width:0"><div class="b" style="font-size:18px">'+esc(me.name)+'</div><div class="xs mut">'+me.phone+'</div><div style="margin-top:4px">'+hunterStatus(me)+' '+certTag(me.h.cert)+'</div></div></div>'+
    '<div class="kv" style="margin-top:12px"><span>等级</span><span>'+LEVELS[me.h.level]+'（管理员评定）</span><span>游戏段位</span><span>'+esc(me.h.rank||'未填写')+'</span><span>擅长</span><span>'+me.h.tags.map(function(t){return '<span class="tag acc">'+esc(t)+'</span>';}).join('')+'</span><span>简介</span><span>'+esc(me.h.bio||'—')+'</span><span>押金</span><span>'+money(me.h.deposit)+'</span></div>'+
    '<div class="btns"><button class="btn" data-act="edit-profile">✏️ 编辑资料</button></div></div>'+
    '<h2>🏅 段位 / 战绩截图 <span class="xs mut" style="font-weight:400">老板看资料时可见</span></h2>'+gallery(ranks,{up:'rank',upText:'上传截图',del:true})+
    '<h2>🪪 实名 / 资质材料 <span class="xs mut" style="font-weight:400">仅管理员可见</span></h2>'+gallery(certs,{up:'cert',upText:'上传材料',del:true})+
    '<div class="row" style="margin-top:10px">'+certAct+'<span class="xs mut">演示里请勿上传真实证件</span></div>'+
    (me.h.violations.length?'<h2>⚠️ 违规记录</h2><div class="card danger">'+me.h.violations.map(function(v){return '<div class="sm" style="padding:5px 0">'+fmt(v.t)+' · '+esc(v.txt)+(v.fine?' · 扣押金 '+money(v.fine):'')+'</div>';}).join('')+'</div>':'')+
    '<h2>设置</h2><div class="card"><div class="row nw"><span style="flex:1">在线接单</span><button class="sw'+(me.h.online?' on':'')+'" data-act="online" aria-label="在线开关"></button></div><div class="divider"></div><button class="btn d blk" data-act="logout">退出登录</button></div>';
};
function profileSheet(){
  sheet({title:'✏️ 编辑资料',ok:'保存',html:
    '<div class="field"><label class="fl">昵称</label><input class="inp" name="name" maxlength="12" value="'+esc(me.name)+'"></div>'+
    '<div class="field"><label class="fl">游戏段位</label><input class="inp" name="rank" maxlength="30" value="'+esc(me.h.rank)+'"></div>'+
    '<div class="field"><label class="fl">简介</label><textarea class="inp" name="bio" rows="3" maxlength="80">'+esc(me.h.bio)+'</textarea></div>'+
    '<div class="field"><label class="fl">擅长</label><div class="pick">'+D().settings.types.map(function(t){return '<label><input type="checkbox" name="tags" value="'+esc(t.name)+'"'+(me.h.tags.indexOf(t.name)>=0?' checked':'')+'><span>'+esc(t.name)+'</span></label>';}).join('')+'</div></div>',
    onOk:function(){ var r=Api.hunters.updateProfile(me,{name:sv('name'),rank:sv('rank'),bio:sv('bio'),tags:checks('tags')}); if(!r.ok){toast(r.msg,'err');return false;} toast('资料已保存'); render(); return true; }});
}

/* ================= 老板端 ================= */
VIEWS.boss.post=function(){
  return '<div class="card corner" style="margin-top:14px;background:linear-gradient(135deg,#3a2b07,#141b17)"><div class="row nw"><div style="flex:1"><div class="xs mut">账户余额</div><div class="price" style="font-size:26px">'+money(me.b.balance)+'</div></div><button class="btn amb" data-act="recharge">充值</button></div></div>'+
    '<h2>发布订单</h2><div class="card">'+orderForm('boss')+'</div>';
};
VIEWS.boss.orders=function(){
  var all=D().orders.filter(function(o){return o.bossId===me.id;}).sort(function(a,b){return b.updated-a.updated;}), f=fv('borders','all');
  var cnt=function(k){return all.filter(function(o){return o.status===k;}).length;};
  var list=all.filter(function(o){ return (f==='all'||(f==='active'?['hall','assigned','doing'].indexOf(o.status)>=0:o.status===f))&&match('borders',o.no,o.target,o.type,Api.name(o.hunterId)); });
  return '<div style="margin-top:14px"></div>'+search('borders','搜索单号 / 打手 / 目标')+
    chips('borders',[['all','全部'],['active','进行中'],['review','待验收',cnt('review')],['dispute','申诉中'],['done','已完成'],['settled','已结算'],['cancel','已取消']],'all')+orderList(list,'还没有订单，去「发单」发布第一单吧');
};
VIEWS.boss.hunters=function(){
  var f=fv('bh','mine'), t=fv('bht','all');
  var hs=Api.hunters.list().filter(function(h){return h.status==='active';});
  var rel=function(h){return Api.relations.of(me.id,h.id);};
  var list=hs.filter(function(h){ var r=rel(h);
    if(f==='mine'&&!(r&&r.type!=='blacklist')) return false;
    if(f==='black'&&!(r&&r.type==='blacklist')) return false;
    if(f==='all'&&r&&r.type==='blacklist') return false;
    return (t==='all'||h.h.tags.indexOf(t)>=0)&&match('bh',h.name,h.h.rank,h.h.tags.join(' '));
  }).sort(function(a,b){ var ra=rel(a),rb=rel(b); var w=function(r){return r?(r.type==='exclusive'?0:1):2;}; return (w(ra)-w(rb))||(Api.rating(b)-Api.rating(a)); });
  var nMine=hs.filter(function(h){var r=rel(h);return r&&r.type!=='blacklist';}).length, nBlack=hs.filter(function(h){var r=rel(h);return r&&r.type==='blacklist';}).length;
  return '<div style="margin-top:14px">'+seg('bh',[['mine','我的打手 '+nMine],['all','全部打手'],['black','黑名单 '+nBlack]],'mine')+'</div>'+search('bh','搜索打手昵称 / 段位')+
    chips('bht',[['all','全部类型']].concat(D().settings.types.map(function(x){return [x.name,x.name];})),'all')+
    (list.length?list.map(function(h){ var r=rel(h), n=Api.relations.coop(me.id,h.id), done=D().orders.filter(function(o){return o.hunterId===h.id&&o.status==='settled';}).length;
      return '<div class="card"><div class="row nw" style="gap:12px" data-act="go" data-page="hunter" data-id="'+h.id+'">'+av(h,52,true)+'<div style="flex:1;min-width:0"><div class="row nw" style="gap:6px"><b class="ellip">'+esc(h.name)+'</b><span class="tag" style="margin:0">'+LEVELS[h.h.level]+'</span>'+relTag(r)+'</div>'+
        '<div class="xs" style="margin-top:2px">'+starText(Api.rating(h))+' <span class="mut">'+(Api.rating(h)?Api.rating(h).toFixed(1):'—')+'（'+h.h.rc+'）· 完成 '+done+' 单'+(n?' · 与我合作 '+n+' 单':'')+'</span></div>'+
        '<div class="xs mut ellip">'+esc(h.h.rank)+'</div><div style="margin-top:4px">'+h.h.tags.map(function(x){return '<span class="tag">'+esc(x)+'</span>';}).join('')+'</div></div></div>'+
        '<div class="btns">'+(f==='black'?'<button class="btn s" data-act="unblack" data-id="'+h.id+'">移出黑名单</button>':
          '<button class="btn s" data-act="go" data-page="hunter" data-id="'+h.id+'">看资料</button>'+(r&&r.type==='exclusive'?'':'<button class="btn s" data-act="fav" data-id="'+h.id+'">'+(r&&r.type==='favorite'?'取消常用':'☆ 设为常用')+'</button>')+'<button class="btn s p" data-act="assign-to" data-id="'+h.id+'">指定派单</button>')+'</div></div>'; }).join(''):
      empty(f==='mine'?'⭐':'🔍',f==='mine'?'还没有专属/常用打手，去「全部打手」里挑几个设为常用吧':'没有符合条件的打手'));
};
VIEWS.boss.msg=VIEWS.hunter.msg;
VIEWS.boss.me=function(){
  var v=Api.bosses.vip(me), led=D().ledger.filter(function(l){return l.userId===me.id;}).sort(function(a,b){return b.t-a.t;});
  var os=D().orders.filter(function(o){return o.bossId===me.id;});
  var rels=D().relations.filter(function(r){return r.bossId===me.id;});
  return '<div class="card corner" style="margin-top:14px"><div class="row nw" style="gap:14px"><label style="position:relative;cursor:pointer">'+av(me,64)+'<span style="position:absolute;right:-2px;bottom:-2px;background:var(--amb);color:#0b0f0d;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-size:12px">📷</span><input type="file" accept="image/*" data-up="avatar" style="position:absolute;inset:0;opacity:0;width:100%"></label>'+
    '<div style="flex:1;min-width:0"><div class="b" style="font-size:18px">'+esc(me.name)+' <span class="badge b-'+v[1]+'">'+v[0]+' VIP</span></div><div class="xs mut">'+me.phone+'</div></div></div>'+
    '<div class="stats" style="margin-top:12px"><div class="stat"><div class="n amb">'+money(me.b.balance)+'</div><div class="l">余额</div></div><div class="stat"><div class="n">'+money(me.b.spent)+'</div><div class="l">累计消费</div></div><div class="stat"><div class="n">'+os.length+'</div><div class="l">订单数</div></div><div class="stat"><div class="n">'+rels.filter(function(r){return r.type!=='blacklist';}).length+'</div><div class="l">专属/常用打手</div></div></div>'+
    '<div class="btns"><button class="btn amb" data-act="recharge">💰 充值（模拟）</button></div></div>'+
    '<div class="note" style="margin-top:10px">VIP 等级按累计消费：白银 ¥500 / 黄金 ¥2000 / 钻石 ¥5000（示例规则）。专属打手由客服绑定，常用和黑名单可以自己设置。</div>'+
    '<h2>资金明细</h2>'+(led.length?'<div class="card">'+led.slice(0,30).map(function(l){return '<div class="row nw" style="padding:7px 0;border-bottom:1px solid var(--line)"><span style="flex:1" class="ellip">'+esc(l.type)+'</span><span class="xs mut">'+fmt(l.t)+'</span><b style="width:76px;text-align:right;color:'+(l.amount>0?'var(--acc)':'var(--red)')+'">'+(l.amount>0?'+':'')+money(l.amount)+'</b></div>';}).join('')+'</div>':empty('🧾','暂无资金流水'))+
    '<h2>设置</h2><div class="card"><button class="btn d blk" data-act="logout">退出登录</button></div>';
};
function rechargeSheet(){
  sheet({title:'💰 充值（模拟）',ok:'确认充值',cls:'amb',html:
    '<div class="pick">'+[100,300,500,1000,2000].map(function(a,i){return '<label><input type="radio" name="amt" value="'+a+'"'+(i===1?' checked':'')+'><span>¥'+a+'</span></label>';}).join('')+'</div>'+
    '<div class="note" style="margin-top:12px">演示中不会产生任何真实扣款。真实上线需接入持牌支付机构，并注意资金托管合规。</div>',
    onOk:function(){ var r=Api.bosses.recharge(me,+checks('amt')[0]); if(!r.ok){toast(r.msg,'err');return false;} toast('充值成功，余额 '+money(me.b.balance)); render(); return true; }});
}
