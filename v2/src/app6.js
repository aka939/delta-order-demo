
/* ================= 交互 ================= */
function guard(p){ if(Api.can(me,p)) return true; toast('需要管理员权限：'+(PERM_NAME[p]||p),'err'); return false; }
function viewer(fid){ var f=Api.file(fid); if(!f) return; $('#viewer').innerHTML='<div class="viewer" data-act="viewer-close"><img src="'+fileSrc(f)+'" alt=""><p>'+esc(FILEKIND[f.kind]+' · '+Api.name(f.ownerId)+' · '+fmt(f.created))+(f.data?'':'（示例图）')+'</p><button class="btn">关闭</button></div>'; }
function hunterOptions(bossId,cur){
  var s=D().settings;
  return Api.hunters.list().filter(function(h){return h.status==='active'&&!Api.isBlack(bossId,h.id);}).sort(function(a,b){return (b.h.online-a.h.online)||(Api.rating(b)-Api.rating(a));}).map(function(h){
    var r=Api.relations.of(bossId,h.id);
    return '<option value="'+h.id+'"'+(h.id===cur?' selected':'')+'>'+(h.h.online?'🟢':'⚪')+(r?'【'+REL[r.type].t+'】':'')+esc(h.name)+' · '+LEVELS[h.h.level]+' · '+Api.activeCount(h.id)+'/'+s.maxc+' · '+h.h.tags.join('/')+'</option>';
  }).join('');
}
function handleUpload(input){
  var file=input.files&&input.files[0]; if(!file) return;
  var kind=input.getAttribute('data-up'), oid=input.getAttribute('data-order');
  input.value='';
  if(Store.usage().chars>STORAGE_SOFT_LIMIT){ toast('演示存储快满了，请先删除一些图片或重置演示数据','err'); return; }
  loading(true);
  var big=kind!=='avatar';
  compressImage(file,big?960:240,big?110000:24000).then(function(data){
    loading(false);
    var r=oid?Api.orders.attach(me,oid,kind,data):Api.hunters.addFile(me,kind,data);
    run(r,FILEKIND[kind]+'已上传（压缩后约 '+Math.max(1,Math.round(data.length*0.75/1024))+' KB）');
  }).catch(function(e){ loading(false); toast((e&&e.message)||'上传失败','err'); });
}

function onClick(e){
  var el=e.target.closest?e.target.closest('[data-act]'):null; if(!el) return;
  var act=el.getAttribute('data-act'), id=el.getAttribute('data-id');
  if(act==='sheet-mask'){ if(e.target===el) closeSheet(); return; }
  if(act==='sheet-cancel'){ closeSheet(); return; }
  if(act==='sheet-ok'){ var keep=sheetCb?sheetCb():true; if(keep!==false) closeSheet(); return; }
  if(act==='viewer-close'){ $('#viewer').innerHTML=''; return; }
  if(act==='star'){ var box=el.parentNode, v=+el.getAttribute('data-v'); box.setAttribute('data-val',v); $$('b',box).forEach(function(b,i){ b.className=i<v?'on':''; }); return; }
  if(act==='view'){ if(e.target.closest('[data-act="rmfile"]')) return; viewer(el.getAttribute('data-fid')); return; }
  if(el.tagName==='A') e.preventDefault();
  var o=id?Api.order(id):null;
  switch(act){
    /* 登录 */
    case 'entry': ui.entry=el.getAttribute('data-v'); ui.loginPhone=''; render(); break;
    case 'loginmode': ui.loginMode=el.getAttribute('data-v'); var ph=$('[name=phone]'); ui.loginPhone=ph?ph.value:''; render(); break;
    case 'sendcode':
      var phone=$('[name=phone]').value.trim(), r=Api.auth.sendCode(phone);
      if(!r.ok) return toast(r.msg,'err');
      toast('【模拟短信】验证码 '+r.data+'，已自动填入');
      $('[name=secret]').value=r.data; el.disabled=true; var n=60; el.textContent=n+'s';
      var tm=setInterval(function(){ n--; if(!document.body.contains(el)||n<=0){ clearInterval(tm); el.disabled=false; el.textContent='获取验证码'; } else el.textContent=n+'s'; },1000);
      break;
    case 'quick':
      var q=el.getAttribute('data-phone'), entry=ui.entry, rr=Api.auth.login(entry,q,'123456','pwd');
      if(!rr.ok) return toast(rr.msg,'err');
      ui.stack=[]; ui.tab={}; ui.f={}; ui.q={}; toast('欢迎，'+rr.data.name); render(); window.scrollTo(0,0); break;
    case 'register': registerSheet(); break;
    case 'logout': confirmBox('退出登录','确定退出当前账号吗？',function(){ Api.auth.logout(); ui.stack=[]; ui.tab={}; ui.f={}; ui.q={}; ui.draft={}; render(); window.scrollTo(0,0); return true; },'d','退出'); break;
    case 'reset': confirmBox('重置演示数据','会清除所有新增的订单、图片和账号，恢复为初始示例数据，并退出登录。',function(){ Store.reset(); ui.stack=[]; ui.tab={}; ui.f={}; ui.q={}; ui.draft={}; toast('已重置'); render(); return true; },'d','重置'); break;
    /* 导航 */
    case 'tab': setTab(el.getAttribute('data-tab')); break;
    case 'back': back(); break;
    case 'go': go(el.getAttribute('data-page'),id); break;
    case 'chip': ui.f[el.getAttribute('data-k')]=el.getAttribute('data-v'); render(); break;
    case 'jump': var k=el.getAttribute('data-k'), v2=el.getAttribute('data-v'); if(k==='users'){ ui.f.useg='hunter'; ui.f.hfilter=v2; } else ui.f.ostatus=v2; setTab(k); break;
    case 'read-all': run(Api.notices.readAll(me),'已全部标为已读'); break;
    /* 打手 */
    case 'online': run(Api.hunters.setOnline(me,!me.h.online),!me.h.online?'已上线，可以接单了':'已下线'); break;
    case 'grab': e.stopPropagation(); if(run(Api.orders.grab(me,id),'抢单成功！')){ ui.tab.hunter='mine'; ui.stack=[{page:'order',id:id}]; render(); window.scrollTo(0,0); } break;
    case 'accept': run(Api.orders.accept(me,id),'已接单，开始服务吧'); break;
    case 'refuse': sheet({title:'拒绝订单',ok:'确认拒绝',cls:'d',html:'<div class="pick">'+['时间冲突','不擅长此类型','价格不合适','其他'].map(function(x,i){return '<label><input type="radio" name="why" value="'+x+'"'+(i===0?' checked':'')+'><span>'+x+'</span></label>';}).join('')+'</div><div class="note" style="margin-top:10px">拒绝后系统会自动改派给其他打手。</div>',
      onOk:function(){ return run(Api.orders.refuse(me,id,checks('why')[0]),'已拒绝，系统已重新派单'); }}); break;
    case 'progress': sheet({title:'更新进度',ok:'更新',html:'<div class="field"><label class="fl">当前进度 <b data-rv>'+Math.min(95,o.progress)+'</b>%</label><input type="range" name="pct" min="0" max="95" step="5" value="'+Math.min(95,o.progress)+'" data-range style="width:100%;accent-color:#b6f24a"></div>'+
      '<div class="field"><label class="fl">进度说明</label><input class="inp" name="note" maxlength="60" placeholder="如：已成功撤离 1 次"></div><div class="note">截图请在订单页「进度截图」里上传，老板实时可见。</div>',
      onOk:function(){ return run(Api.orders.progress(me,id,+sv('pct'),sv('note')),'进度已更新'); }}); break;
    case 'submit':
      var pc=o.files.map(Api.file).filter(function(f){return f&&f.kind==='proof';}).length;
      if(!pc){ toast('请先在「完成凭证」里上传至少 1 张截图','err'); var up=$('input[data-up="proof"]'); if(up) up.closest('.card').scrollIntoView({behavior:'smooth',block:'center'}); break; }
      sheet({title:'提交完成',ok:'提交给老板验收',html:'<div class="note" style="margin-bottom:10px">已上传 <b>'+pc+'</b> 张完成凭证。</div><div class="field"><label class="fl">完成说明</label><textarea class="inp" name="note" rows="3" maxlength="100" placeholder="如：已完成 3 次撤离，结算截图见凭证"></textarea></div>',
        onOk:function(){ return run(Api.orders.submit(me,id,sv('note')),'已提交，等待老板验收'); }}); break;
    case 'dispute': sheet({title:'⚖️ 发起申诉',ok:'提交申诉',cls:'d',html:'<div class="field"><label class="fl">申诉原因</label><textarea class="inp" name="reason" rows="3" maxlength="120" placeholder="请描述问题，客服/管理员会介入处理"></textarea></div><div class="note">申诉期间订单暂停，管理员可裁决：继续服务 / 判定完成 / 取消退款。</div>',
      onOk:function(){ return run(Api.orders.openDispute(me,id,sv('reason')),'申诉已提交'); }}); break;
    case 'rmfile': e.stopPropagation(); var fid=el.getAttribute('data-fid'), ord=el.getAttribute('data-order');
      confirmBox('删除图片','确定删除这张图片吗？',function(){ return run(ord?Api.orders.removeFile(me,ord,fid):Api.hunters.removeFile(me,fid),'已删除'); },'d','删除'); break;
    case 'edit-profile': profileSheet(); break;
    case 'submit-cert': run(Api.hunters.submitCert(me),'已提交审核，请等待管理员处理'); break;
    case 'withdraw': sheet({title:'🏧 申请提现',ok:'提交申请',html:'<div class="field"><label class="fl">提现金额（可提 '+money(me.h.balance)+'）</label><input class="inp" name="amt" type="number" inputmode="decimal" value="'+Math.floor(me.h.balance)+'"></div><div class="note">模拟流程：提交后由管理员审核打款，最低 ¥10。</div>',
      onOk:function(){ return run(Api.withdraw.request(me,sv('amt')),'提现申请已提交'); }}); break;
    /* 老板 */
    case 'recharge': rechargeSheet(); break;
    case 'cancel':
      if(Api.isStaff(me)&&!guard('order.cancel')) break;
      confirmBox('取消订单','确定取消「'+esc(o.target)+'」吗？'+(o.payMethod==='balance'?'已支付的 '+money(o.price)+' 将退回老板余额。':''),function(){ return run(Api.orders.cancel(me,id,Api.isStaff(me)?'管理员取消':'老板取消'),'订单已取消'); },'d','取消订单'); break;
    case 'confirm': confirmBox('验收通过','确认打手已完成「'+esc(o.target)+'」？确认后进入结算流程。',function(){ if(!run(Api.orders.confirm(me,id),'已验收')) return false; rateSheet(id); return false; },'p','确认完成'); break;
    case 'rework': sheet({title:'退回订单',ok:'退回给打手',html:'<div class="field"><label class="fl">退回原因</label><textarea class="inp" name="reason" rows="3" maxlength="100" placeholder="如：还差 1 次撤离"></textarea></div>',
      onOk:function(){ return run(Api.orders.rework(me,id,sv('reason')),'已退回打手'); }}); break;
    case 'rate': rateSheet(id); break;
    case 'fav': var rel=Api.relations.of(me.id,id);
      if(rel&&rel.type==='favorite') run(Api.relations.remove(me,rel.id),'已取消常用'); else run(Api.relations.set(me,me.id,id,'favorite'),'已设为常用打手'); break;
    case 'black': confirmBox('拉黑打手','拉黑后 '+esc(Api.name(id))+' 将看不到、也接不到你的订单（可在「打手 › 黑名单」恢复）。',function(){ return run(Api.relations.set(me,me.id,id,'blacklist'),'已拉黑'); },'d','拉黑'); break;
    case 'unblack': var rb=Api.relations.of(me.id,id); if(rb) run(Api.relations.remove(me,rb.id),'已移出黑名单'); break;
    case 'assign-to': if(!ui.draft.boss) orderForm('boss'); var hh=Api.user(id); ui.draft.boss.mode='assign'; ui.draft.boss.hunterId=id;
      if(hh&&hh.h.tags.indexOf(ui.draft.boss.type)<0){ ui.draft.boss.type=hh.h.tags[0]; }
      ui.tab.boss='post'; ui.stack=[]; render(); window.scrollTo(0,0); toast('已选择 '+(hh?hh.name:'')+'，填写需求后发布'); break;
    /* 管理端 */
    case 'redispatch': if(!guard('order.reassign')) break; var rd=Api.orders.redispatch(me,id); if(run(rd)) toast(rd.data.status==='assigned'?'已派给 '+Api.name(rd.data.hunterId):'仍没有合适打手，订单留在大厅',rd.data.status==='assigned'?'':'warn'); break;
    case 'reassign': if(!guard('order.reassign')) break;
      sheet({title:o.status==='hall'?'手动指派':'改派订单',ok:'确定',html:'<div class="field"><label class="fl">选择打手（已排除该老板黑名单）</label><select class="inp" name="hid">'+hunterOptions(o.bossId,o.hunterId)+'</select></div><div class="note">改派后订单进入「待打手确认」，原打手会收到通知。</div>',
        onOk:function(){ return run(Api.orders.reassign(me,id,sv('hid')),'已派单'); }}); break;
    case 'settle': if(!guard('order.settle')) break; run(Api.orders.settle(me,id),'结算完成'); break;
    case 'settle-all': if(!guard('order.settle')) break; var ds=D().orders.filter(function(x){return x.status==='done';});
      confirmBox('一键结算','将结算 '+ds.length+' 个订单给对应打手。',function(){ var c=0; ds.forEach(function(x){ if(Api.orders.settle(me,x.id).ok) c++; }); toast('已结算 '+c+' 单'); render(); return true; }); break;
    case 'resolve-order': case 'resolve':
      if(!guard('dispute.resolve')) break;
      var did=act==='resolve'?id:o.disputeId, dd=D().disputes.filter(function(x){return x.id===did;})[0]; if(!dd) break;
      sheet({title:'⚖️ 处理申诉',ok:'提交裁决',html:'<div class="note" style="margin-bottom:10px">'+esc(Api.name(dd.by))+'：'+esc(dd.reason)+'</div><div class="modes">'+
        [['continue','继续服务','订单回到进行中，打手继续完成'],['complete','判定完成','视为已完成，进入待结算'],['refund','取消并退款','订单取消，余额支付的金额退回老板']].map(function(x,i){return '<label'+(i===0?' class="on"':'')+'><input type="radio" name="dec" value="'+x[0]+'"'+(i===0?' checked':'')+'><div><b>'+x[1]+'</b><small>'+x[2]+'</small></div></label>';}).join('')+
        '</div><div class="field" style="margin-top:10px"><label class="fl">处理说明</label><input class="inp" name="note" maxlength="60" placeholder="如：已联系打手，今晚完成"></div>',
        onOk:function(){ return run(Api.orders.resolve(me,did,checks('dec')[0],sv('note')),'申诉已处理'); }}); break;
    case 'audit-pass': if(!guard('user.audit')) break; confirmBox('审核通过','确认 '+esc(Api.name(id))+' 的资料无误、允许接单？',function(){ return run(Api.hunters.audit(me,id,true),'已审核通过'); }); break;
    case 'audit-reject': if(!guard('user.audit')) break; sheet({title:'驳回资料',ok:'驳回',cls:'d',html:'<div class="field"><label class="fl">驳回原因</label><input class="inp" name="note" maxlength="40" placeholder="如：段位截图不清晰"></div>',onOk:function(){ return run(Api.hunters.audit(me,id,false,sv('note')),'已驳回'); }}); break;
    case 'h-edit': if(!guard('user.edit')) break; var he=Api.user(id);
      sheet({title:'编辑打手：'+esc(he.name),ok:'保存',html:'<div class="field"><label class="fl">等级</label><div class="pick">'+[1,2,3].map(function(l){return '<label><input type="radio" name="lv" value="'+l+'"'+(he.h.level===l?' checked':'')+'><span>'+LEVELS[l]+'</span></label>';}).join('')+'</div></div>'+
        '<div class="field"><label class="fl">接单标签</label><div class="pick">'+D().settings.types.map(function(t){return '<label><input type="checkbox" name="tags" value="'+esc(t.name)+'"'+(he.h.tags.indexOf(t.name)>=0?' checked':'')+'><span>'+esc(t.name)+'</span></label>';}).join('')+'</div></div>'+
        '<div class="field"><label class="fl">押金（元）</label><input class="inp" type="number" name="dep" min="0" value="'+he.h.deposit+'"></div>',
        onOk:function(){ return run(Api.hunters.edit(me,id,{level:+checks('lv')[0],tags:checks('tags'),deposit:+sv('dep')}),'已保存'); }}); break;
    case 'h-vio': if(!guard('user.edit')) break; sheet({title:'记录违规',ok:'记录',cls:'d',html:'<div class="field"><label class="fl">违规内容</label><input class="inp" name="txt" maxlength="40" placeholder="如：超时未完成且未报备"></div><div class="field"><label class="fl">罚款（从押金扣，元）</label><input class="inp" type="number" name="fine" min="0" value="0"></div>',
      onOk:function(){ return run(Api.hunters.violate(me,id,sv('txt'),+sv('fine')),'已记录'); }}); break;
    case 'ban': if(!guard('user.ban')) break; sheet({title:'封禁账号：'+esc(Api.name(id)),ok:'封禁',cls:'d',html:'<div class="field"><label class="fl">封禁原因</label><input class="inp" name="why" maxlength="40" placeholder="如：多次违规"></div><div class="note">封禁后无法登录和接单。打手有进行中订单时需先改派。</div>',
      onOk:function(){ return run(Api.hunters.ban(me,id,true,sv('why')),'已封禁'); }}); break;
    case 'unban': if(!guard('user.ban')) break; confirmBox('解封账号','确定解封 '+esc(Api.name(id))+'？',function(){ return run(Api.hunters.ban(me,id,false),'已解封'); }); break;
    case 'rel-add': if(!guard('relation.edit')) break; relSheet({}); break;
    case 'rel-add-h': if(!guard('relation.edit')) break; relSheet({hunterId:id}); break;
    case 'rel-add-b': if(!guard('relation.edit')) break; relSheet({bossId:id}); break;
    case 'rel-type': if(!guard('relation.edit')) break; var rt=D().relations.filter(function(x){return x.id===id;})[0]; if(rt) relSheet({bossId:rt.bossId,hunterId:rt.hunterId,type:rt.type}); break;
    case 'rel-remove': if(!guard('relation.edit')) break; var rr2=D().relations.filter(function(x){return x.id===id;})[0];
      confirmBox('解除关系','解除 '+esc(Api.name(rr2.bossId))+' ↔ '+esc(Api.name(rr2.hunterId))+' 的「'+REL[rr2.type].t+'」关系？',function(){ return run(Api.relations.remove(me,id),'已解除'); },'d','解除'); break;
    case 'adjust': if(!guard('balance.adjust')) break; sheet({title:'调整余额：'+esc(Api.name(id)),ok:'确定',html:'<div class="field"><label class="fl">调整金额（正数增加，负数扣减）</label><input class="inp" type="number" name="delta" placeholder="如 100 或 -50"></div><div class="field"><label class="fl">原因</label><input class="inp" name="note" maxlength="30" placeholder="如：线下补款"></div>',
      onOk:function(){ return run(Api.bosses.adjust(me,id,+sv('delta'),sv('note')),'余额已调整'); }}); break;
    case 'wd-ok': if(!guard('withdraw.handle')) break; confirmBox('通过提现','确认已线下打款（模拟）？',function(){ return run(Api.withdraw.handle(me,id,true),'已通过'); }); break;
    case 'wd-no': if(!guard('withdraw.handle')) break; confirmBox('驳回提现','驳回后金额退回打手余额。',function(){ return run(Api.withdraw.handle(me,id,false),'已驳回'); },'d','驳回'); break;
  }
}
function rateSheet(id){
  sheet({title:'⭐ 评价打手',ok:'提交评价',cls:'amb',html:'<div style="display:flex;justify-content:center;margin:6px 0 12px">'+starsHtml(5)+'</div><div class="pick" style="margin-bottom:10px">'+['技术好','速度快','态度好','沟通顺畅'].map(function(x){return '<label><input type="checkbox" name="kw" value="'+x+'"><span>'+x+'</span></label>';}).join('')+'</div><textarea class="inp" name="cm" rows="2" maxlength="60" placeholder="说点什么（可选）"></textarea>',
    onOk:function(){ var v=+$('#modal .stars').getAttribute('data-val'), txt=[checks('kw').join('、'),sv('cm')].filter(Boolean).join('，'); return run(Api.orders.rate(me,id,v,txt),'感谢评价'); }});
}
function onInput(e){
  var t=e.target;
  if(t.hasAttribute&&t.hasAttribute('data-range')){ var l=$('#modal [data-rv]'); if(l) l.textContent=t.value; return; }
  var q=t.getAttribute&&t.getAttribute('data-q');
  if(q){ if(ui.composing||e.isComposing) return; ui.q[q]=t.value; ui.focus={k:q,pos:t.selectionStart||t.value.length}; render(); return; }
  var form=t.form&&t.form.getAttribute('data-form');
  if((form==='boss'||form==='staff')&&ui.draft[form]&&t.name&&t.type!=='radio'){ ui.draft[form][t.name]=t.value; if(t.name==='price'){ ui.draft[form].touched=true; var btn=t.form.querySelector('button[type=submit]'); if(btn&&form==='boss') btn.textContent='支付并发布 '+money(+t.value||0); } }
}
function onChange(e){
  var t=e.target;
  if(t.matches&&t.matches('input[type=file][data-up]')) return handleUpload(t);
  var form=t.form&&t.form.getAttribute('data-form');
  if((form==='boss'||form==='staff')&&ui.draft[form]&&t.name){
    var d=ui.draft[form]; d[t.name]=t.value;
    if(t.name==='type'||t.name==='level') d.touched=false;
    if(t.name==='bossId') d.hunterId='';
    if(['type','level','mode','bossId','hunterId'].indexOf(t.name)>=0) render();
  }
  if(t.name==='dec'){ $$('#modal .modes label').forEach(function(l){ l.classList.toggle('on',l.contains(t)); }); }
}
function onSubmit(e){
  var f=e.target, k=f.getAttribute('data-form'); if(!k) return; e.preventDefault();
  if(k==='login'){
    var r=Api.auth.login(ui.entry,f.elements.phone.value,f.elements.secret.value,ui.loginMode);
    if(!r.ok) return toast(r.msg,'err');
    ui.stack=[]; ui.tab={}; ui.f={}; ui.q={}; toast('欢迎，'+r.data.name); render(); window.scrollTo(0,0); return;
  }
  if(k==='boss'||k==='staff') return submitOrderForm(k);
  if(k==='settings'){
    if(!guard('settings')) return;
    var types=D().settings.types.map(function(t,i){ return {name:f.elements['tname'+i].value.trim(),base:+f.elements['tbase'+i].value,desc:t.desc}; });
    run(Api.settings.update(me,{auto:f.elements.auto.checked,commission:+f.elements.commission.value,maxc:+f.elements.maxc.value,types:types}),'设置已保存');
  }
}
function safe(fn){ return function(e){ try{ fn(e); }catch(err){ console.error(err); toast('出错了：'+(err&&err.message||err),'err'); } }; }
document.addEventListener('click',safe(onClick));
document.addEventListener('input',safe(onInput));
document.addEventListener('change',safe(onChange));
document.addEventListener('submit',safe(onSubmit));
document.addEventListener('compositionstart',function(e){ if(e.target.getAttribute&&e.target.getAttribute('data-q')) ui.composing=true; });
document.addEventListener('compositionend',function(e){ var q=e.target.getAttribute&&e.target.getAttribute('data-q'); if(q){ ui.composing=false; ui.q[q]=e.target.value; ui.focus={k:q,pos:e.target.value.length}; render(); } });
window.addEventListener('resize',function(){ afterRender(); });
window.__demo={Store:Store,Api:Api,ui:ui,render:render};
try{ render(); }
catch(err){ document.getElementById('app').innerHTML='<div class="login"><div class="banner red">页面加载出错，请刷新重试或点击重置：'+esc(err&&err.message||err)+'</div><button class="btn" onclick="try{localStorage.removeItem(\'delta_v2_db\');localStorage.removeItem(\'delta_v2_session\')}catch(e){};location.reload()">重置并刷新</button></div>'; }
})();
