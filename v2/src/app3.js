
/* ---------------- 发单表单（老板发单 / 客服代录共用） ---------------- */
function orderForm(kind){
  var s=D().settings, isStaff=kind==='staff';
  var d=ui.draft[kind]||(ui.draft[kind]={type:s.types[0].name,level:'1',server:SERVERS[0],login:'扫码登录',uid:'',target:'',price:'',deadline:localInput(Date.now()+DAY),note:'',mode:isStaff?'hall':'auto',hunterId:'',bossId:'',touched:false});
  if(!d.touched) d.price=String(Api.orders.suggestPrice(d.type,+d.level));
  var bossId=isStaff?(d.bossId||Api.bosses.list()[0].id):me.id;
  if(isStaff&&!d.bossId) d.bossId=bossId;
  var hs=Api.hunters.list().filter(function(h){return h.status==='active'&&!Api.isBlack(bossId,h.id);});
  var rel=function(h){ return Api.relations.of(bossId,h.id); };
  var mine=hs.filter(function(h){var r=rel(h);return r&&r.type!=='blacklist';}).sort(function(a,b){return (rel(a).type==='exclusive'?0:1)-(rel(b).type==='exclusive'?0:1);});
  var others=hs.filter(function(h){return mine.indexOf(h)<0;}).sort(function(a,b){return Api.rating(b)-Api.rating(a);});
  var opt=function(h){ var r=rel(h), full=Api.activeCount(h.id)>=s.maxc;
    return '<option value="'+h.id+'"'+(d.hunterId===h.id?' selected':'')+'>'+(r?'【'+REL[r.type].t+'】':'')+esc(h.name)+' · '+LEVELS[h.h.level]+' · ★'+(Api.rating(h)?Api.rating(h).toFixed(1):'—')+(h.h.online?'':' · 离线')+(full?' · 已满单':'')+'</option>'; };
  var hunterSel='<select class="inp" name="hunterId"><option value="">请选择打手</option>'+(mine.length?'<optgroup label="我的专属 / 常用">'+mine.map(opt).join('')+'</optgroup>':'')+'<optgroup label="全部打手（按评分）">'+others.map(opt).join('')+'</optgroup></select>';
  var sel=d.hunterId?Api.user(d.hunterId):null;
  var modes=[['assign','🎯 指定打手','从专属/常用打手里选，或在「打手」页看资料后指定'],['auto','🤖 系统自动派单','按在线、标签、等级、负载、评分、关系自动挑人'],['hall','📢 放到大厅抢单','符合条件的打手自行抢单']];
  return '<form data-form="'+kind+'" autocomplete="off">'+
    (isStaff?'<div class="field"><label class="fl">老板 / 客户</label><select class="inp" name="bossId">'+Api.bosses.list().filter(function(b){return b.status==='active';}).map(function(b){return '<option value="'+b.id+'"'+(b.id===bossId?' selected':'')+'>'+esc(b.name)+'（'+b.phone.slice(-4)+'）</option>';}).join('')+'</select></div>':'')+
    '<div class="field"><label class="fl">需求类型</label><div class="pick">'+s.types.map(function(t){return '<label><input type="radio" name="type" value="'+esc(t.name)+'"'+(d.type===t.name?' checked':'')+'><span>'+esc(t.name)+'</span></label>';}).join('')+'</div>'+
      '<div class="xs mut" style="margin-top:4px">'+esc((s.types.filter(function(t){return t.name===d.type;})[0]||{}).desc||'')+'</div></div>'+
    '<div class="field"><label class="fl">难度档位</label><div class="pick">'+[1,2,3].map(function(l){return '<label><input type="radio" name="level" value="'+l+'"'+(String(d.level)===String(l)?' checked':'')+'><span>'+LEVELS[l]+' ×'+s.levelMul[l]+'</span></label>';}).join('')+'</div></div>'+
    '<div class="grid2"><div class="field"><label class="fl">区服</label><select class="inp" name="server">'+SERVERS.map(function(x){return '<option'+(d.server===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select></div>'+
      '<div class="field"><label class="fl">登录方式</label><select class="inp" name="login">'+['扫码登录','账号密码','无需登录（陪玩）'].map(function(x){return '<option'+(d.login===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select></div></div>'+
    '<div class="field"><label class="fl">游戏昵称 / UID</label><input class="inp" name="uid" maxlength="30" placeholder="示例：夜行者1234" value="'+esc(d.uid)+'"></div>'+
    '<div class="field"><label class="fl">目标 / 需求</label><input class="inp" name="target" maxlength="60" placeholder="如：零号大坝 连续撤离 3 次" value="'+esc(d.target)+'"></div>'+
    '<div class="grid2"><div class="field"><label class="fl">价格（元）<span class="dim"> 建议 '+money(Api.orders.suggestPrice(d.type,+d.level))+'</span></label><input class="inp" name="price" type="number" inputmode="decimal" min="1" value="'+esc(d.price)+'"></div>'+
      '<div class="field"><label class="fl">截止时间</label><input class="inp" name="deadline" type="datetime-local" value="'+esc(d.deadline)+'"></div></div>'+
    '<div class="field"><label class="fl">备注</label><textarea class="inp" name="note" rows="2" maxlength="120" placeholder="时间段、打法要求等（演示里不要填真实隐私）">'+esc(d.note)+'</textarea></div>'+
    '<div class="field"><label class="fl">派单方式</label><div class="modes">'+modes.map(function(m){return '<label class="'+(d.mode===m[0]?'on':'')+'"><input type="radio" name="mode" value="'+m[0]+'"'+(d.mode===m[0]?' checked':'')+'><div><b>'+m[1]+'</b><small>'+m[2]+'</small></div></label>';}).join('')+'</div></div>'+
    (d.mode==='assign'?'<div class="field"><label class="fl">指定打手</label>'+hunterSel+
      (sel?'<div class="li" style="margin-top:8px" data-act="go" data-page="hunter" data-id="'+sel.id+'">'+av(sel,38,true)+'<div class="mid"><div class="t">'+esc(sel.name)+' '+relTag(rel(sel))+'</div><div class="s">★'+(Api.rating(sel)?Api.rating(sel).toFixed(1):'—')+' · '+esc(sel.h.rank)+' · 在手 '+Api.activeCount(sel.id)+'/'+s.maxc+'</div></div><span class="xs mut">资料 ›</span></div>':'')+
      (!isStaff?'<div class="xs mut" style="margin-top:6px">想先看看打手？<a href="javascript:void 0" data-act="tab" data-tab="hunters">去打手列表 ›</a></div>':'')+'</div>':'')+
    (isStaff?'<div class="note">客服代录视为<b>线下已收款</b>，不扣老板余额。</div>':
      '<div class="note">将从余额支付 <b>'+money(+d.price||0)+'</b>（当前余额 '+money(me.b.balance)+'），打手完成并结算前由平台托管；在打手接单前取消可全额退回。</div>')+
    '<button class="btn p blk" type="submit" style="height:50px;font-size:16px;margin-top:12px">'+(isStaff?'录入订单':'支付并发布 '+money(+d.price||0))+'</button>'+
  '</form>';
}
function submitOrderForm(kind){
  var d=ui.draft[kind]; if(!d) return;
  var f={type:d.type,level:+d.level,server:d.server,login:d.login,uid:d.uid.trim(),target:d.target.trim(),price:parseFloat(d.price),deadline:d.deadline?new Date(d.deadline).getTime():0,note:d.note.trim(),mode:d.mode,hunterId:d.hunterId,bossId:d.bossId};
  if(kind==='boss'&&me.b.balance<f.price){
    confirmBox('余额不足','当前余额 '+money(me.b.balance)+'，本单需要 '+money(f.price)+'。去充值吗？',function(){ closeSheet(); rechargeSheet(); return false; },'amb','去充值');
    return;
  }
  var r=Api.orders.create(me,f);
  if(!r.ok) return toast(r.msg,'err');
  delete ui.draft[kind];
  var o=r.data, msg=o.status==='assigned'?'已派给 '+Api.name(o.hunterId)+'，等待确认':o.status==='hall'?'已发布到接单大厅':'已发布';
  toast(msg);
  if(kind==='staff'){ ui.stack=[{page:'order',id:o.id}]; ui.tab.staff='orders'; }
  else { ui.tab.boss='orders'; ui.stack=[{page:'order',id:o.id}]; }
  render(); window.scrollTo(0,0);
}

/* ================= 管理端（管理员 / 客服） ================= */
var VIEWS={staff:{},hunter:{},boss:{}};
VIEWS.staff.dash=function(){
  var s=Api.stats(), isAdmin=me.role==='admin';
  var mx=Math.max.apply(null,s.days.map(function(d){return d.v;}).concat([1]));
  var smx=Math.max.apply(null,s.byStatus.map(function(x){return x[1];}).concat([1]));
  var top=Api.hunters.list().filter(function(h){return h.status==='active';}).map(function(h){
    var os=D().orders.filter(function(o){return o.hunterId===h.id&&o.status==='settled';});
    return {h:h,n:os.length,v:os.reduce(function(a,o){return a+o.net;},0)};
  }).sort(function(a,b){return b.v-a.v;}).slice(0,5);
  function todo(n,l,act,page,k,v){ return '<button class="'+(n?'on':'')+'" data-act="'+act+'" data-page="'+(page||'')+'" data-k="'+(k||'')+'" data-v="'+(v||'')+'"><div class="n">'+n+'</div><div class="l">'+l+'</div></button>'; }
  return '<div class="card corner" style="margin-top:14px"><div class="row nw">'+av(me,46)+'<div class="mid" style="flex:1;min-width:0"><div class="b">你好，'+esc(me.name)+'</div><div class="xs mut">'+(isAdmin?'管理员：拥有全部权限':'客服：可查看数据、代录订单、改派；审核/结算/封禁/关系绑定/设置需管理员')+'</div></div></div></div>'+
    '<h2>待办</h2><div class="todo">'+todo(s.pendingHunters,'打手待审核','jump','','users','pending')+todo(s.disputes,'申诉待处理','go','disputes')+todo(s.withdraws,'提现待审核','go','withdraws')+todo(s.toSettle,'订单待结算','go','settle')+todo(s.hall,'订单待抢','jump','','orders','hall')+'</div>'+
    '<h2>今日概况</h2><div class="stats">'+
      '<div class="stat"><div class="n">'+s.todayN+'</div><div class="l">今日新订单</div></div>'+
      '<div class="stat"><div class="n">'+s.active+'</div><div class="l">进行中订单</div></div>'+
      '<div class="stat"><div class="n amb">'+money(s.gmv)+'</div><div class="l">累计成交额</div></div>'+
      '<div class="stat"><div class="n">'+money(s.fee)+'</div><div class="l">平台抽成（已结算）</div></div>'+
      '<div class="stat"><div class="n">'+s.online+'/'+s.hunters+'</div><div class="l">在线打手</div></div>'+
      '<div class="stat"><div class="n">'+Api.bosses.list().length+'</div><div class="l">老板</div></div>'+
      '<div class="stat"><div class="n">'+D().relations.filter(function(r){return r.type!=='blacklist';}).length+'</div><div class="l">专属/常用关系</div></div>'+
      '<div class="stat"><div class="n">'+D().settings.commission+'%</div><div class="l">当前抽成</div></div></div>'+
    '<div class="card" style="margin-top:12px"><h3>📈 近 7 天成交额（元）</h3><div class="chart">'+s.days.map(function(d){return '<div><span>'+(d.v?Math.round(d.v):'')+'</span><i style="height:'+Math.round(d.v/mx*78)+'%"></i>'+d.l+'</div>';}).join('')+'</div></div>'+
    '<div class="card"><h3>📦 订单状态分布</h3>'+s.byStatus.map(function(x){return '<div class="hbar"><em>'+ST[x[0]].t+'</em>'+bar(x[1]/smx*100)+'<b>'+x[1]+'</b></div>';}).join('')+'</div>'+
    '<div class="card"><h3>🏆 打手收益榜</h3>'+top.map(function(x,i){return '<div class="row nw" style="padding:6px 0"><b style="width:18px;color:'+(i<3?'var(--amb)':'var(--mut)')+'">'+(i+1)+'</b>'+av(x.h,30,true)+'<span class="ellip" style="flex:1">'+esc(x.h.name)+'</span><span class="xs mut">'+x.n+' 单</span><b style="width:76px;text-align:right">'+money(x.v)+'</b></div>';}).join('')+'</div>';
};
VIEWS.staff.orders=function(){
  var all=Api.orders.visible(me), st=fv('ostatus','all');
  var cnt=function(k){return all.filter(function(o){return o.status===k;}).length;};
  var items=[['all','全部'],['hall','待抢单',cnt('hall')],['assigned','待确认'],['doing','进行中'],['review','待验收'],['dispute','申诉中',cnt('dispute')],['done','待结算',cnt('done')],['settled','已结算'],['cancel','已取消']];
  var list=all.filter(function(o){ return (st==='all'||o.status===st)&&match('orders',o.no,o.target,o.type,Api.name(o.bossId),Api.name(o.hunterId)); });
  return '<div class="row nw" style="margin-top:14px;gap:8px"><div style="flex:1;min-width:0">'+search('orders','搜索单号 / 老板 / 打手 / 目标')+'</div><button class="btn p" style="margin-bottom:10px" data-act="go" data-page="newOrder">＋ 代录</button></div>'+
    chips('ostatus',items,'all')+'<div class="xs mut" style="margin-bottom:8px">共 '+list.length+' 单</div>'+orderList(list,'没有符合条件的订单');
};
VIEWS.staff.users=function(){
  var segv=fv('useg','hunter');
  var h='<div style="margin-top:14px">'+seg('useg',[['hunter','打手 '+Api.hunters.list().length],['boss','老板 '+Api.bosses.list().length]],'hunter')+'</div>';
  if(segv==='hunter'){
    var hs=Api.hunters.list(), f=fv('hfilter','all');
    var items=[['all','全部'],['pending','待审核',hs.filter(function(u){return u.status==='pending'||u.h.cert==='pending';}).length],['online','在线'],['banned','已封禁']];
    var list=hs.filter(function(u){
      var ok=f==='all'||(f==='pending'&&(u.status==='pending'||u.h.cert==='pending'))||(f==='online'&&u.status==='active'&&u.h.online)||(f==='banned'&&u.status==='banned');
      return ok&&match('hunters',u.name,u.phone,u.h.tags.join(' '),u.h.rank);
    });
    h+=search('hunters','搜索昵称 / 手机号 / 标签')+chips('hfilter',items,'all')+
      (list.length?list.map(function(u){return hunterLi(u,'<div>余额 '+money(u.h.balance)+'</div><div>在手 '+Api.activeCount(u.id)+' 单</div>');}).join(''):empty('🔍','没有符合条件的打手'));
  } else {
    var bs=Api.bosses.list().filter(function(u){return match('bosses',u.name,u.phone);});
    h+=search('bosses','搜索昵称 / 手机号')+(bs.length?bs.map(function(u){
      var n=D().orders.filter(function(o){return o.bossId===u.id;}).length, rn=D().relations.filter(function(r){return r.bossId===u.id;}).length;
      return bossLi(u,'<div>'+n+' 单</div><div>关系 '+rn+'</div>');}).join(''):empty('🔍','没有符合条件的老板'));
  }
  return h;
};
VIEWS.staff.rel=function(){
  var rels=Api.relations.list(), t=fv('rtype','all');
  var cnt=function(k){return rels.filter(function(r){return r.type===k;}).length;};
  var list=rels.filter(function(r){ return (t==='all'||r.type===t)&&match('rel',Api.name(r.bossId),Api.name(r.hunterId),r.note); });
  var pairs={};
  D().orders.forEach(function(o){ if(o.hunterId&&(o.status==='settled'||o.status==='done')){ var k=o.bossId+'|'+o.hunterId; pairs[k]=pairs[k]||{b:o.bossId,h:o.hunterId,n:0,v:0}; pairs[k].n++; pairs[k].v+=o.price; } });
  var rank=Object.keys(pairs).map(function(k){return pairs[k];}).sort(function(a,b){return b.v-a.v;}).slice(0,8);
  return '<div class="banner info" style="margin-top:14px">🔗 专属 = 老板优先派给该打手（自动派单 +15 分）；常用 = 收藏（+8 分）；黑名单 = 该打手看不到也接不到这个老板的单。</div>'+
    '<div class="row nw" style="gap:8px"><div style="flex:1;min-width:0">'+search('rel','搜索老板 / 打手 / 备注')+'</div><button class="btn p'+(Api.can(me,'relation.edit')?'':' lock')+'" style="margin-bottom:10px" data-act="rel-add">＋ 绑定'+lockTag('relation.edit')+'</button></div>'+
    chips('rtype',[['all','全部 '+rels.length],['exclusive','专属 '+cnt('exclusive')],['favorite','常用 '+cnt('favorite')],['blacklist','黑名单 '+cnt('blacklist')]],'all')+
    (list.length?list.map(relCard).join(''):empty('🔗','没有符合条件的关系'))+
    '<h2>🤝 合作排行 <span class="xs mut" style="font-weight:400">按已完成订单金额</span></h2>'+
    (rank.length?'<div class="card">'+rank.map(function(p){ var r=Api.relations.of(p.b,p.h);
      return '<div class="row nw" style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="ellip" style="flex:1"><a href="javascript:void 0" data-act="go" data-page="boss" data-id="'+p.b+'">'+esc(Api.name(p.b))+'</a> ↔ <a href="javascript:void 0" data-act="go" data-page="hunter" data-id="'+p.h+'">'+esc(Api.name(p.h))+'</a> '+relTag(r)+'</span><span class="xs mut">'+p.n+' 单</span><b style="width:66px;text-align:right">'+money(p.v)+'</b></div>'; }).join('')+'</div>':empty('🤝','暂无合作记录'));
};
function relCard(r){
  var b=Api.user(r.bossId), h=Api.user(r.hunterId), n=Api.relations.coop(r.bossId,r.hunterId), canE=Api.isStaff(me);
  return '<div class="card"><div class="row nw" style="gap:10px">'+
    '<div class="row nw" style="flex:1;min-width:0;gap:6px" data-act="go" data-page="boss" data-id="'+b.id+'">'+av(b,34)+'<span class="ellip b">'+esc(b.name)+'</span></div>'+
    '<span class="tag '+REL[r.type].c+'" style="margin:0">'+(r.type==='blacklist'?'⛔ ':'⇄ ')+REL[r.type].t+'</span>'+
    '<div class="row nw" style="flex:1;min-width:0;gap:6px;justify-content:flex-end" data-act="go" data-page="hunter" data-id="'+h.id+'"><span class="ellip b">'+esc(h.name)+'</span>'+av(h,34,true)+'</div></div>'+
    '<div class="xs mut" style="margin-top:8px">合作 '+n+' 单 · '+ago(r.created)+'建立'+(r.note?' · '+esc(r.note):'')+'</div>'+
    (canE?'<div class="btns"><button class="btn s'+(Api.can(me,'relation.edit')?'':' lock')+'" data-act="rel-type" data-id="'+r.id+'">改类型'+lockTag('relation.edit')+'</button><button class="btn s d'+(Api.can(me,'relation.edit')?'':' lock')+'" data-act="rel-remove" data-id="'+r.id+'">解除'+lockTag('relation.edit')+'</button></div>':'')+'</div>';
}
function relSheet(pre){
  pre=pre||{};
  var bs=Api.bosses.list(), hs=Api.hunters.list().filter(function(h){return h.status!=='banned';});
  sheet({title:'🔗 绑定 / 设置关系',ok:'保存',html:
    '<div class="field"><label class="fl">老板</label><select class="inp" name="bossId">'+bs.map(function(b){return '<option value="'+b.id+'"'+(pre.bossId===b.id?' selected':'')+'>'+esc(b.name)+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label class="fl">打手</label><select class="inp" name="hunterId">'+hs.map(function(h){return '<option value="'+h.id+'"'+(pre.hunterId===h.id?' selected':'')+'>'+esc(h.name)+' · '+LEVELS[h.h.level]+(h.status==='pending'?' · 待审核':'')+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label class="fl">关系类型</label><div class="pick">'+Object.keys(REL).map(function(k,i){return '<label><input type="radio" name="type" value="'+k+'"'+((pre.type||'exclusive')===k?' checked':'')+'><span>'+REL[k].t+'</span></label>';}).join('')+'</div></div>'+
    '<div class="field"><label class="fl">备注</label><input class="inp" name="note" maxlength="30" placeholder="如：长期护航合作"></div>',
    onOk:function(){ var r=Api.relations.set(me,sv('bossId'),sv('hunterId'),checks('type')[0],sv('note')); if(!r.ok){toast(r.msg,'err');return false;} toast('关系已保存'); render(); return true; }});
}
VIEWS.staff.more=function(){
  var s=Api.stats();
  var items=[['disputes','⚖️','申诉处理','裁决继续服务 / 判定完成 / 退款',s.disputes,'dispute.resolve'],['settle','💸','结算中心','给已完成订单结算打手收益',s.toSettle,'order.settle'],
    ['withdraws','🏧','提现审核','打手提现申请（模拟打款）',s.withdraws,'withdraw.handle'],['newOrder','✍️','代录订单','客服帮老板录入线下订单',0,'order.create'],
    ['settings','⚙️','系统设置','抽成、接单上限、订单类型与价格档',0,'settings'],['oplog','📜','操作日志','谁在什么时间做了什么',0,'oplog'],['notices','🔔','消息通知','注册、申诉、提现等提醒',Api.notices.unread(me),'dashboard']];
  return '<div class="menu" style="margin-top:14px">'+items.map(function(x){ return '<div class="li" data-act="go" data-page="'+x[0]+'"><div class="ic">'+x[1]+'</div><div class="mid"><div class="t">'+x[2]+lockTag(x[5])+'</div><div class="s">'+x[3]+'</div></div>'+(x[4]?'<i class="dot">'+x[4]+'</i>':'')+'<span class="dim">›</span></div>'; }).join('')+'</div>'+
    '<h2>账号</h2><div class="card"><div class="row nw">'+av(me,40)+'<div style="flex:1;min-width:0"><div class="b">'+esc(me.name)+'</div><div class="xs mut">'+me.phone+' · '+(me.role==='admin'?'管理员':'客服')+'</div></div><button class="btn s d" data-act="logout">退出登录</button></div></div>'+
    '<div class="note" style="margin-top:10px">演示数据存储：约 '+(Store.usage().chars/1e6).toFixed(2)+' M 字符，图片 '+Store.usage().files+' 张。<a href="javascript:void 0" data-act="reset">重置演示数据</a></div>';
};
