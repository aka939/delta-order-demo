
/* ================= 交互 ================= */
function viewer(fid){ var f=Api.file(fid); if(!f) return; $('#viewer').innerHTML='<div class="viewer" data-act="viewer-close"><img src="'+fileSrc(f)+'" alt=""><p>'+esc(FILEKIND[f.kind]+' · '+Api.name(f.ownerId)+' · '+fmt(f.created))+(f.data?'':'（示例图）')+'</p><button class="btn">关闭</button></div>'; }
function resetUi(){ ui.stack=[]; ui.tab={}; ui.f={}; ui.q={}; ui.draft={}; }
function userOptions(o,cur){
  return Api.users.list().filter(function(h){return h.status==='active'&&h.id!==o.bossId&&!Api.isBlack(o.bossId,h.id);}).sort(function(a,b){return (b.online-a.online)||(Api.rating(b)-Api.rating(a));}).map(function(h){
    var r=Api.relations.of(o.bossId,h.id), g=Api.takeGate(h).length;
    return '<option value="'+h.id+'"'+(h.id===cur?' selected':'')+'>'+(h.online?'🟢':'⚪')+(r?'【'+REL[r.type].t+'】':'')+esc(h.name)+' · '+LEVELS[h.level]+' · 在手 '+Api.activeCount(h.id)+(g?' · 未达接单门槛':'')+'</option>';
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
    var r=oid?Api.orders.attach(me,oid,kind,data):Api.users.addFile(me,kind,data);
    run(r,FILEKIND[kind]+'已上传（压缩后约 '+Math.max(1,Math.round(data.length*0.75/1024))+' KB）');
  }).catch(function(e){ loading(false); toast((e&&e.message)||'上传失败','err'); });
}
function rateSheet(id){
  sheet({title:'⭐ 评价接单人',ok:'提交评价',cls:'amb',html:'<div style="display:flex;justify-content:center;margin:6px 0 12px">'+starsHtml(5)+'</div><div class="pick" style="margin-bottom:10px">'+['技术好','速度快','态度好','沟通顺畅'].map(function(x){return '<label><input type="checkbox" name="kw" value="'+x+'"><span>'+x+'</span></label>';}).join('')+'</div><textarea class="inp" name="cm" rows="2" maxlength="60" placeholder="说点什么（可选）"></textarea>',
    onOk:function(){ var v=+$('#modal .stars').getAttribute('data-val'), txt=[checks('kw').join('、'),sv('cm')].filter(Boolean).join('，'); return run(Api.orders.rate(me,id,v,txt),'感谢评价'); }});
}
function reasonSheet(title,ok,ph,fn,cls){ sheet({title:title,ok:ok,cls:cls||'p',html:'<div class="field"><textarea class="inp" name="reason" rows="3" maxlength="120" placeholder="'+esc(ph)+'"></textarea></div>',onOk:function(){ return fn(sv('reason')); }}); }
function phoneSheet(){
  sheet({title:'绑定手机号（模拟）',ok:'绑定',html:'<div class="field"><label class="fl">手机号</label><input class="inp" name="phone" type="tel" maxlength="11" value="'+esc(me.phone)+'"></div><div class="field"><label class="fl">验证码</label><div class="codebox"><input class="inp" name="code" maxlength="6" inputmode="numeric"><button type="button" class="btn" data-act="sendcode2">获取验证码</button></div></div>',
    onOk:function(){ return run(Api.users.bindPhone(me,sv('phone'),sv('code')),'手机号已绑定'); }});
}
function depPaySheet(){
  var need=Math.max(0,D().settings.depositMin-me.deposit);
  sheet({title:'缴纳保证金',ok:'从余额缴纳',html:'<div class="field"><label class="fl">金额（账户余额 '+money(me.balance)+'）</label><input class="inp" type="number" name="amt" value="'+(need||100)+'"></div><div class="note">'+(need?'还差 '+money(need)+' 达到接单 / 拼单门槛。':'已达到门槛。')+'余额不足时请先在钱包充值（模拟）。</div>',
    onOk:function(){ return run(Api.users.payDeposit(me,sv('amt')),'保证金已缴纳'); }});
}
function startCode(btn,phone){
  var r=Api.auth.sendCode(phone); if(!r.ok){ toast(r.msg,'err'); return null; }
  toast('【模拟短信】验证码 '+r.data+'，已自动填入'); btn.disabled=true; var n=60; btn.textContent=n+'s';
  var tm=setInterval(function(){ n--; if(!document.body.contains(btn)||n<=0){ clearInterval(tm); btn.disabled=false; btn.textContent='获取验证码'; } else btn.textContent=n+'s'; },1000);
  return r.data;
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
  e.stopPropagation();
  var o=id?Api.order(id):null, s=D().settings, c;
  switch(act){
    /* 登录 */
    case 'entry': ui.entry=el.getAttribute('data-v'); ui.loginPhone=''; render(); break;
    case 'loginmode': ui.loginMode=el.getAttribute('data-v'); var ph=$('[name=phone]'); ui.loginPhone=ph?ph.value:''; render(); break;
    case 'sendcode': var code=startCode(el,$('[name=phone]').value.trim()); if(code) $('[name=secret]').value=code; break;
    case 'sendcode2': var code2=startCode(el,sv('phone')); if(code2) $('#modal [name=code]').value=code2; break;
    case 'quick': var rr=Api.auth.login(ui.entry,el.getAttribute('data-phone'),'123456','pwd'); if(!rr.ok) return toast(rr.msg,'err'); resetUi(); toast('欢迎，'+rr.data.name); render(); window.scrollTo(0,0); break;
    case 'register': registerSheet(); break;
    case 'logout': confirmBox('退出登录','确定退出当前账号吗？',function(){ Api.auth.logout(); resetUi(); render(); window.scrollTo(0,0); return true; },'dd','退出'); break;
    case 'reset': confirmBox('重置演示数据','会清除所有新增的订单、图片、拼单和账号，恢复为初始示例数据，并退出登录。',function(){ Store.reset(); resetUi(); toast('已重置'); render(); return true; },'dd','重置'); break;
    /* 导航 */
    case 'tab': setTab(el.getAttribute('data-tab')); break;
    case 'back': back(); break;
    case 'go': go(el.getAttribute('data-page'),id); break;
    case 'go-replace': ui.stack.pop(); go(el.getAttribute('data-page'),id); break;
    case 'chip': ui.f[el.getAttribute('data-k')]=el.getAttribute('data-v'); render(); break;
    case 'jump':
      if(role()==='user'){ ui.f.oside=el.getAttribute('data-side'); ui.f.og=el.getAttribute('data-g'); setTab('orders'); }
      else { var k=el.getAttribute('data-k'), v2=el.getAttribute('data-v'); if(k==='users') ui.f.uf=v2; else ui.f.sg=v2; setTab(k); }
      break;
    case 'read-all': run(Api.notices.readAll(me),'已全部标为已读'); break;
    /* 接单方 */
    case 'grab': if(run(Api.orders.grab(me,id),'抢单成功！')){ ui.tab.user='orders'; ui.f.oside='take'; ui.f.og='all'; ui.stack=[{page:'order',id:id}]; render(); window.scrollTo(0,0); } break;
    case 'accept': run(Api.orders.accept(me,id),'已接单，开始服务吧'); break;
    case 'refuse': sheet({title:'拒绝订单',ok:'确认拒绝',cls:'dd',html:'<div class="pick">'+['时间冲突','不擅长此类型','价格不合适','其他'].map(function(x,i){return '<label><input type="radio" name="why" value="'+x+'"'+(i===0?' checked':'')+'><span>'+x+'</span></label>';}).join('')+'</div><div class="note" style="margin-top:10px">拒绝后系统会自动改派给其他人。</div>',
      onOk:function(){ return run(Api.orders.refuse(me,id,checks('why')[0]),'已拒绝'); }}); break;
    case 'progress': sheet({title:'更新进度',ok:'更新',html:'<div class="field"><label class="fl">当前进度 <b data-rv>'+Math.min(95,o.progress)+'</b>%</label><input type="range" name="pct" min="0" max="95" step="5" value="'+Math.min(95,o.progress)+'" data-range style="width:100%;accent-color:#3d5afe"></div><div class="field"><label class="fl">进度说明</label><input class="inp" name="note" maxlength="60" placeholder="如：已成功撤离 1 次"></div><div class="note">截图请在订单页「进度截图」上传，发单人实时可见。</div>',
      onOk:function(){ return run(Api.orders.progress(me,id,+sv('pct'),sv('note')),'进度已更新'); }}); break;
    case 'submit':
      var pc=o.files.map(Api.file).filter(function(f){return f&&f.kind==='proof';}).length;
      if(!pc){ toast('请先在「完成凭证」里上传至少 1 张截图','err'); var up=$('input[data-up="proof"]'); if(up) up.closest('.card').scrollIntoView({behavior:'smooth',block:'center'}); break; }
      sheet({title:'提交完成',ok:'提交验收',html:'<div class="note" style="margin-bottom:10px">已上传 <b>'+pc+'</b> 张完成凭证。</div><div class="field"><label class="fl">完成说明</label><textarea class="inp" name="note" rows="3" maxlength="100" placeholder="如：已完成 2 次撤离，结算截图见凭证"></textarea></div>',
        onOk:function(){ return run(Api.orders.submit(me,id,sv('note')),'已提交，等待发单人验收'); }}); break;
    case 'cr-req': reasonSheet('申请取消','提交申请','请说明原因，对方同意后全额退款给发单人',function(r){ return run(Api.orders.requestCancel(me,id,r),'已提交取消申请'); },'dd'); break;
    case 'cr-ok': confirmBox('同意取消','同意后订单取消，款项全额退回发单人。',function(){ return run(Api.orders.respondCancel(me,id,true),'订单已取消'); },'dd','同意取消'); break;
    case 'cr-no': confirmBox('拒绝取消','拒绝后订单回到原状态继续进行。',function(){ return run(Api.orders.respondCancel(me,id,false),'已拒绝，订单继续'); }); break;
    case 'after': reasonSheet('⚖️ 发起售后','提交售后','请描述问题，客服会介入处理（继续服务 / 判定完成 / 退款）',function(r){ return run(Api.orders.afterSale(me,id,r),'售后已提交'); },'dd'); break;
    /* 发单方 */
    case 'cancel': confirmBox('取消订单','确定取消「'+esc(o.target)+'」吗？已付 '+money(o.price+Api.extrasSum(o))+' 将退回发单人余额。',function(){ return run(Api.orders.cancel(me,id,role()==='staff'?'客服取消':''),'订单已取消'); },'dd','取消订单'); break;
    case 'confirm': confirmBox('验收通过','确认对方已完成「'+esc(o.target)+'」？确认后进入结算。',function(){ if(!run(Api.orders.confirm(me,id),'已验收')) return true; rateSheet(id); return 'keep'; },'p','确认验收'); break;
    case 'rework': reasonSheet('退回订单','退回给接单人','如：还差 1 次撤离',function(r){ return run(Api.orders.rework(me,id,r),'已退回'); }); break;
    case 'rate': rateSheet(id); break;
    case 'renew': confirmBox('续单','按原需求和价格（'+money(o.price)+'）再下一单，并指定给 '+esc(Api.name(o.hunterId))+'。',function(){ var r=Api.orders.renew(me,id); if(!r.ok){ toast(r.msg,'err'); return true; } toast('续单已发布'); ui.stack=[{page:'order',id:r.data.id}]; render(); return true; },'p','确认续单'); break;
    case 'extra': var st=role()==='staff';
      sheet({title:st?'向发单人追缴':'补款给接单人',ok:'确定',html:'<div class="field"><label class="fl">金额（元）</label><input class="inp" type="number" name="amt" placeholder="如 20"></div><div class="field"><label class="fl">说明</label><input class="inp" name="note" maxlength="40" placeholder="'+(st?'如：超时加时费':'如：加做 1 局')+'"></div><div class="note">从发单人余额扣除，'+(['settled','manual'].indexOf(o.status)>=0?'按费率直接到账接单人。':'结算时一并给到接单人。')+'</div>',
        onOk:function(){ return run(Api.orders.extra(me,id,sv('amt'),sv('note')),st?'已追缴':'已补款'); }}); break;
    case 'fav': var rel=Api.relations.of(me.id,id); if(rel&&rel.type==='favorite') run(Api.relations.remove(me,rel.id),'已取消收藏'); else run(Api.relations.set(me,me.id,id,'favorite'),'已收藏'); break;
    case 'black': confirmBox('拉黑','拉黑后 '+esc(Api.name(id))+' 将看不到、也接不到你的订单（可在「其他 › 我的关系」恢复）。',function(){ return run(Api.relations.set(me,me.id,id,'blacklist'),'已拉黑'); },'dd','拉黑'); break;
    case 'unblack': var rb=Api.relations.of(me.id,id); if(rb) run(Api.relations.remove(me,rb.id),'已移出黑名单'); break;
    case 'assign-to': if(!ui.draft.user) orderForm('user'); var hh=Api.user(id); ui.draft.user.mode='assign'; ui.draft.user.hunterId=id; if(hh&&hh.tags.indexOf(ui.draft.user.type)<0){ ui.draft.user.type=hh.tags[0]; ui.draft.user.touched=false; }
      ui.stack=[{page:'newOrder'}]; render(); window.scrollTo(0,0); toast('已选择 '+(hh?hh.name:'')+'，填写需求后发布'); break;
    case 'ofilter': sheet({title:'筛选',ok:'应用',html:'<div class="field"><label class="fl">需求类型</label><div class="pick">'+[['all','全部']].concat(s.types.map(function(t){return [t.name,t.name];})).map(function(x){return '<label><input type="radio" name="ot" value="'+esc(x[0])+'"'+(fv('otype','all')===x[0]?' checked':'')+'><span>'+esc(x[1])+'</span></label>';}).join('')+'</div></div>'+
      '<div class="field"><label class="fl">排序</label><div class="pick"><label><input type="radio" name="os" value="new"'+(fv('osort','new')==='new'?' checked':'')+'><span>最新</span></label><label><input type="radio" name="os" value="price"'+(fv('osort','new')==='price'?' checked':'')+'><span>金额从高到低</span></label></div></div>',
      onOk:function(){ ui.f.otype=checks('ot')[0]; ui.f.osort=checks('os')[0]; render(); return true; }}); break;
    /* 组队 */
    case 'team-refresh': Api.teams.sweep(); render(); toast('已刷新'); break;
    case 'team-new': if(me.deposit<s.depositMin){ confirmBox('保证金不足','发布拼单需保证金达到 '+money(s.depositMin)+'，你当前 '+money(me.deposit)+'。',function(){ depPaySheet(); return 'keep'; },'p','去缴纳'); break; }
      sheet({title:'发布拼单',ok:'发布',html:'<div class="field"><label class="fl">标题</label><input class="inp" name="title" maxlength="24" placeholder="如：找稳定队友长期租号打"></div><div class="field"><label class="fl">描述</label><textarea class="inp" name="desc" rows="3" maxlength="120" placeholder="时间、段位要求、玩法"></textarea></div>'+
        '<div class="grid2"><div class="field"><label class="fl">需要人数</label><input class="inp" type="number" name="need" value="2" min="1" max="4"></div><div class="field"><label class="fl">语音频道链接</label><input class="inp" name="voice" placeholder="选填，示例链接"></div></div><div class="note">发布满 '+s.teamTTL+' 小时无人申请自动作废；首位申请后 '+s.teamAfterApply+' 小时内需点「拼单成功」。</div>',
        onOk:function(){ var r=Api.teams.publish(me,{title:sv('title'),desc:sv('desc'),need:sv('need'),voice:sv('voice')}); if(!run(r,'拼单已发布')) return false; ui.f.ttab='mine'; render(); return true; }}); break;
    case 'team-apply': var x=Api.team(id); if(me.deposit<s.depositMin){ confirmBox('保证金不足','申请拼单需保证金达到 '+money(s.depositMin)+'，你当前 '+money(me.deposit)+'。',function(){ depPaySheet(); return 'keep'; },'p','去缴纳'); break; } confirmBox('申请拼单','申请「'+esc(x.title)+'」？申请后可查看语音频道邀请链接；发布人需在 '+s.teamAfterApply+' 小时内确认。',function(){ return run(Api.teams.apply(me,id),'已申请，可查看语音链接'); }); break;
    case 'team-ok': confirmBox('拼单成功','确认与申请人组队成功？',function(){ return run(Api.teams.success(me,id),'拼单成功'); }); break;
    case 'team-close': confirmBox('关闭拼单','确定关闭该拼单？',function(){ return run(Api.teams.close(me,id),'已关闭'); },'dd','关闭'); break;
    /* 我的 */
    case 'contact': sheet({title:'联系客服',ok:false,html:'<div class="kv"><span>客服热线</span><span>'+esc(s.hotline)+'</span><span>工作时间</span><span>'+esc(s.workTime)+'</span><span>在线客服</span><span>正式版可接入企业微信 / 在线客服系统</span></div>'}); break;
    case 'about': sheet({title:'关于',ok:false,html:'<p class="sm mut" style="line-height:1.8">'+APP_NAME+'（演示 v3）<br>一个账号既能发单也能接单；管理端分超级管理员与客服，客服按权限点授权。<br>本页面为纯前端原型，数据只保存在本机浏览器。</p>'}); break;
    case 'clear-cache': confirmBox('清理缓存','清除筛选条件、搜索词和未提交的表单草稿（不会删除订单和账号）。',function(){ ui.f={}; ui.q={}; ui.draft={}; toast('缓存已清理'); render(); return true; }); break;
    case 'todo': var t=el.getAttribute('data-v');
      if(t==='phone') phoneSheet(); else if(t==='real') go('real'); else if(t==='contract') go('contract','take'); else if(t==='deposit') depPaySheet();
      else if(t==='voice') sheet({title:'绑定语音账号',ok:'绑定',html:'<div class="field"><label class="fl">语音平台账号 / ID</label><input class="inp" name="v" maxlength="20" value="'+esc(me.voice)+'" placeholder="示例：name#1234"></div><div class="note">用于拼单时加入语音频道（演示）。</div>',onOk:function(){ return run(Api.users.bindVoice(me,sv('v')),'已绑定'); }});
      break;
    case 'dep-pay': depPaySheet(); break;
    case 'dep-back': sheet({title:'保证金转回余额',ok:'提交申请',html:'<div class="field"><label class="fl">金额（保证金 '+money(me.deposit)+'）</label><input class="inp" type="number" name="amt" value="'+me.deposit+'"></div><div class="note">需没有进行中的接单，由平台审核后到账。低于 '+money(s.depositMin)+' 将无法接单和拼单。</div>',
      onOk:function(){ return run(Api.users.depositBack(me,sv('amt')),'已提交，等待审核'); }}); break;
    case 'recharge': rechargeSheet(); break;
    case 'withdraw': sheet({title:'申请提现',ok:'提交申请',html:'<div class="field"><label class="fl">提现金额（可提 '+money(me.balance)+'）</label><input class="inp" name="amt" type="number" inputmode="decimal" value="'+Math.floor(me.balance)+'"></div><div class="note">模拟流程：提交后由平台审核打款，最低 ¥10。</div>',
      onOk:function(){ return run(Api.users.withdraw(me,sv('amt')),'提现申请已提交'); }}); break;
    case 'sign': if(!$('#agree')||!$('#agree').checked){ toast('请先勾选同意条款','err'); break; } run(Api.users.signContract(me,el.getAttribute('data-v')),'签署成功'); break;
    case 'rmfile': var fid=el.getAttribute('data-fid'), ord=el.getAttribute('data-order');
      confirmBox('删除图片','确定删除这张图片吗？',function(){ return run(ord?Api.orders.removeFile(me,ord,fid):Api.users.removeFile(me,fid),'已删除'); },'dd','删除'); break;
    /* 管理端 */
    case 'redispatch': var rd=Api.orders.redispatch(me,id); if(run(rd)) toast(rd.data.status==='assigned'?'已派给 '+Api.name(rd.data.hunterId):'仍没有合适的人，订单留在大厅',rd.data.status==='assigned'?'':'warn'); break;
    case 'assign': sheet({title:o.status==='hall'?'手动指派':'改派订单',ok:'确定',html:'<div class="field"><label class="fl">选择接单人（已排除发单人及其黑名单）</label><select class="inp" name="hid">'+userOptions(o,o.hunterId)+'</select></div>',
      onOk:function(){ return run(Api.orders.assign(me,id,sv('hid')),'已派单'); }}); break;
    case 'resolve': sheet({title:'⚖️ 处理售后',ok:'提交处理',html:'<div class="note" style="margin-bottom:10px">'+esc(Api.name(o.after.by))+'：'+esc(o.after.reason)+'</div><div class="modes">'+
        [['continue','继续服务','回到进行中（已结算订单不可选）'],['complete','判定完成','未结算 → 待结算；已结算 → 售后完成'],['refund','退款','全额退回发单人，已结算的从接单人扣回']].map(function(x,i){return '<label'+(i===0?' class="on"':'')+'><input type="radio" name="dec" value="'+x[0]+'"'+(i===0?' checked':'')+'><div><b>'+x[1]+'</b><small>'+x[2]+'</small></div></label>';}).join('')+
        '</div><div class="field" style="margin-top:10px"><label class="fl">处理说明</label><input class="inp" name="note" maxlength="60"></div>',
      onOk:function(){ return run(Api.orders.resolveAfter(me,id,checks('dec')[0],sv('note')),'售后已处理'); }}); break;
    case 'settle': run(Api.orders.settle(me,id),'结算完成'); break;
    case 'settle-all': var ds=D().orders.filter(function(x){return x.status==='done';}); confirmBox('一键结算','将结算 '+ds.length+' 个订单。',function(){ c=0; ds.forEach(function(x){ if(Api.orders.settle(me,x.id).ok) c++; }); toast('已结算 '+c+' 单'); render(); return true; }); break;
    case 'manual': reasonSheet('手动结单','确认结单','说明原因，如：双方确认已完成，线下沟通结单',function(r){ return run(Api.orders.manualClose(me,id,r),'已手动结单并结算'); }); break;
    case 'audit-pass': confirmBox('实人通过','确认 '+esc(Api.name(id))+' 的实人材料无误？',function(){ return run(Api.users.audit(me,id,true),'已通过'); }); break;
    case 'audit-reject': reasonSheet('驳回实人','驳回','如：材料不清晰',function(r){ return run(Api.users.audit(me,id,false,r),'已驳回'); },'dd'); break;
    case 'u-edit': var ue=Api.user(id);
      sheet({title:'编辑：'+esc(ue.name),ok:'保存',html:'<div class="field"><label class="fl">等级</label><div class="pick">'+[1,2,3].map(function(l){return '<label><input type="radio" name="lv" value="'+l+'"'+(ue.level===l?' checked':'')+'><span>'+LEVELS[l]+'</span></label>';}).join('')+'</div></div>'+
        '<div class="field"><label class="fl">擅长标签</label><div class="pick">'+s.types.map(function(t){return '<label><input type="checkbox" name="tags" value="'+esc(t.name)+'"'+(ue.tags.indexOf(t.name)>=0?' checked':'')+'><span>'+esc(t.name)+'</span></label>';}).join('')+'</div></div><div class="note">费率档按近 30 天接单完成金额自动计算，可在「系统设置」调整阶梯。</div>',
        onOk:function(){ return run(Api.users.edit(me,id,{level:+checks('lv')[0],tags:checks('tags')}),'已保存'); }}); break;
    case 'u-vio': sheet({title:'记录违规',ok:'记录',cls:'dd',html:'<div class="field"><label class="fl">违规内容</label><input class="inp" name="txt" maxlength="40" placeholder="如：超时未完成且未报备"></div><div class="field"><label class="fl">扣保证金（元）</label><input class="inp" type="number" name="fine" min="0" value="0"></div>',
      onOk:function(){ return run(Api.users.violate(me,id,sv('txt'),+sv('fine')),'已记录'); }}); break;
    case 'ban': reasonSheet('封禁：'+esc(Api.name(id)),'封禁','封禁原因，如：多次违规',function(r){ return run(Api.users.ban(me,id,true,r),'已封禁'); },'dd'); break;
    case 'unban': confirmBox('解封','确定解封 '+esc(Api.name(id))+'？',function(){ return run(Api.users.ban(me,id,false),'已解封'); }); break;
    case 'adjust': sheet({title:'调整余额：'+esc(Api.name(id)),ok:'确定',html:'<div class="field"><label class="fl">金额（正数增加，负数扣减）</label><input class="inp" type="number" name="delta" placeholder="如 100 或 -50"></div><div class="field"><label class="fl">原因</label><input class="inp" name="note" maxlength="30"></div>',
      onOk:function(){ return run(Api.users.adjust(me,id,+sv('delta'),sv('note')),'余额已调整'); }}); break;
    case 'rel-add': relSheet({}); break;
    case 'rel-add-u': relSheet({bossId:id}); break;
    case 'rel-type': var rt=D().relations.filter(function(x){return x.id===id;})[0]; if(rt) relSheet({bossId:rt.bossId,hunterId:rt.hunterId,type:rt.type}); break;
    case 'rel-remove': var r2=D().relations.filter(function(x){return x.id===id;})[0];
      confirmBox('解除关系','解除 '+esc(Api.name(r2.bossId))+' → '+esc(Api.name(r2.hunterId))+' 的「'+REL[r2.type].t+'」？',function(){ return run(Api.relations.remove(me,id),'已解除'); },'dd','解除'); break;
    case 'wd-ok': confirmBox('通过提现','确认已打款（模拟）？',function(){ return run(Api.finance.withdraw(me,id,true),'已通过'); }); break;
    case 'wd-no': confirmBox('驳回提现','驳回后金额退回用户余额。',function(){ return run(Api.finance.withdraw(me,id,false),'已驳回'); },'dd','驳回'); break;
    case 'dp-ok': confirmBox('通过转回','保证金将转回用户余额。',function(){ return run(Api.finance.deposit(me,id,true),'已通过'); }); break;
    case 'dp-no': confirmBox('驳回转回','确定驳回？',function(){ return run(Api.finance.deposit(me,id,false),'已驳回'); },'dd','驳回'); break;
    case 'ann-new': sheet({title:'发布公告',ok:'发布',html:'<div class="field"><label class="fl">标题</label><input class="inp" name="t" maxlength="30"></div><div class="field"><label class="fl">内容</label><textarea class="inp" name="b" rows="3" maxlength="200"></textarea></div><label class="row nw sm"><input type="checkbox" name="top" value="1"> 置顶（显示在大厅顶部）</label>',
      onOk:function(){ return run(Api.content.announce(me,sv('t'),sv('b'),checks('top').length>0),'公告已发布'); }}); break;
    case 'ann-del': confirmBox('删除公告','确定删除？',function(){ return run(Api.content.removeAnn(me,id),'已删除'); },'dd','删除'); break;
    case 'act-new': sheet({title:'发布活动',ok:'发布',html:'<div class="field"><label class="fl">活动名称</label><input class="inp" name="t" maxlength="20"></div><div class="field"><label class="fl">说明</label><input class="inp" name="d" maxlength="60"></div><div class="field"><label class="fl">奖励</label><input class="inp" name="r" maxlength="40"></div><div class="grid2"><div class="field"><label class="fl">持续天数</label><input class="inp" type="number" name="days" value="7"></div><label class="row nw sm" style="margin-top:24px"><input type="checkbox" name="bn" value="1"> 「我的」页横幅</label></div>',
      onOk:function(){ return run(Api.content.activity(me,{title:sv('t'),desc:sv('d'),reward:sv('r'),days:sv('days'),banner:checks('bn').length>0}),'活动已发布'); }}); break;
    case 'staff-new': sheet({title:'新增客服',ok:'创建',html:'<div class="grid2"><div class="field"><label class="fl">名称</label><input class="inp" name="n" maxlength="10" placeholder="客服·小李"></div><div class="field"><label class="fl">手机号（登录用）</label><input class="inp" name="p" maxlength="11" inputmode="numeric"></div></div><div class="xs mut" style="margin-bottom:8px">初始密码 123456。勾选权限点：</div>'+
        PERM_GROUPS.map(function(g){return '<div class="xs b" style="margin:8px 0 4px">'+g[0]+'</div><div class="perm">'+g[1].map(function(p){var on=CS_DEFAULT.indexOf(p[0])>=0;return '<label class="'+(on?'on':'')+'"><input type="checkbox" name="perm" value="'+p[0]+'"'+(on?' checked':'')+'><span>'+p[1]+'</span></label>';}).join('')+'</div>';}).join(''),
      onOk:function(){ var r=Api.staff.create(me,{name:sv('n'),phone:sv('p'),perms:checks('perm')}); if(!run(r,'客服已创建')) return false; return true; }}); break;
    case 'staff-pwd': confirmBox('重置密码','重置为 123456？',function(){ return run(Api.staff.resetPwd(me,id),'已重置'); }); break;
    case 'perm-preset': var pv=el.getAttribute('data-v'); $$('form[data-form=perms] input[name=perm]').forEach(function(cb){ cb.checked=pv==='all'||(pv==='def'&&CS_DEFAULT.indexOf(cb.value)>=0); cb.parentNode.classList.toggle('on',cb.checked); }); toast('已勾选，记得点「保存权限」'); break;
  }
}
function onInput(e){
  var t=e.target;
  if(t.hasAttribute&&t.hasAttribute('data-range')){ var l=$('#modal [data-rv]'); if(l) l.textContent=t.value; return; }
  var q=t.getAttribute&&t.getAttribute('data-q');
  if(q){ if(ui.composing||e.isComposing) return; ui.q[q]=t.value; ui.focus={k:q,pos:t.selectionStart||t.value.length}; render(); return; }
  var form=t.form&&t.form.getAttribute('data-form');
  if((form==='user'||form==='staff')&&ui.draft[form]&&t.name&&t.type!=='radio'){ ui.draft[form][t.name]=t.value; if(t.name==='price'){ ui.draft[form].touched=true; var btn=t.form.querySelector('button[type=submit]'); if(btn&&form==='user') btn.textContent='支付并发布 '+money(+t.value||0); } }
}
function onChange(e){
  var t=e.target;
  if(t.matches&&t.matches('input[type=file][data-up]')) return handleUpload(t);
  var swk=t.getAttribute&&t.getAttribute('data-sw');
  if(swk){
    if(swk==='online') run(Api.users.setOnline(me,t.checked),t.checked?'已切换为接单中':'已切换为休息中')||(t.checked=!t.checked);
    else if(swk==='staff') run(Api.staff.setStatus(me,t.getAttribute('data-id'),t.checked),t.checked?'客服已启用':'客服已停用');
    else run(Api.users.setFlag(me,swk,t.checked),swk==='dnd'?(t.checked?'已开启免打扰':'已关闭免打扰'):(t.checked?'已开启接取播报':'已关闭接取播报'));
    return;
  }
  if(t.name==='perm'&&t.parentNode) t.parentNode.classList.toggle('on',t.checked);
  var form=t.form&&t.form.getAttribute('data-form');
  if((form==='user'||form==='staff')&&ui.draft[form]&&t.name){
    var d=ui.draft[form]; d[t.name]=t.value;
    if(t.name==='type'||t.name==='level') d.touched=false;
    if(t.name==='bossId') d.hunterId='';
    if(['type','level','mode','bossId','hunterId'].indexOf(t.name)>=0) render();
  }
  if(t.name==='dec'){ $$('#modal .modes label').forEach(function(l){ l.classList.toggle('on',l.contains(t)); }); }
}
function onSubmit(e){
  var f=e.target, k=f.getAttribute('data-form'); if(!k) return; e.preventDefault();
  var E=f.elements;
  if(k==='login'){
    var r=Api.auth.login(ui.entry,E.phone.value,E.secret.value,ui.loginMode); if(!r.ok) return toast(r.msg,'err');
    resetUi(); toast('欢迎，'+r.data.name); render(); window.scrollTo(0,0); return;
  }
  if(k==='user'||k==='staff') return submitOrderForm(k);
  if(k==='real') return run(Api.users.submitReal(me,E.rn.value.trim(),E.tail.value.trim()),'已提交，等待审核');
  if(k==='profile'){ if(run(Api.users.update(me,{name:E.name.value.trim(),rank:E.rank.value.trim(),bio:E.bio.value.trim(),tags:$$('input[name=tags]:checked',f).map(function(x){return x.value;})}),'资料已保存')) back(); return; }
  if(k==='perms'){ var id=f.getAttribute('data-id'); run(Api.staff.setPerms(me,id,$$('input[name=perm]:checked',f).map(function(x){return x.value;})),'权限已保存，客服重新进入页面即生效'); return; }
  if(k==='settings'){
    var s=D().settings;
    run(Api.settings.update(me,{auto:E.auto.checked,depositMin:+E.depositMin.value,freePost:+E.freePost.value,maxc:+E.maxc.value,
      tiers:s.tiers.map(function(t,i){return {name:E['tn'+i].value.trim()||t.name,min:+E['tm'+i].value,rate:+E['tr'+i].value};}),
      types:s.types.map(function(t,i){return {name:E['yn'+i].value.trim()||t.name,base:+E['yb'+i].value||t.base,desc:t.desc};})}),'设置已保存');
  }
}
function safe(fn){ return function(e){ try{ fn(e); }catch(err){ console.error(err); toast('出错了：'+(err&&err.message||err),'err'); } }; }
document.addEventListener('click',safe(onClick));
document.addEventListener('input',safe(onInput));
document.addEventListener('change',safe(onChange));
document.addEventListener('submit',safe(onSubmit));
document.addEventListener('compositionstart',function(e){ if(e.target.getAttribute&&e.target.getAttribute('data-q')) ui.composing=true; });
document.addEventListener('compositionend',function(e){ var q=e.target.getAttribute&&e.target.getAttribute('data-q'); if(q){ ui.composing=false; ui.q[q]=e.target.value; ui.focus={k:q,pos:e.target.value.length}; render(); } });
window.addEventListener('resize',function(){ if(me&&ui.bp&&ui.bp!==bp()) render(); else afterRender(); });
/* 拼单倒计时 */
setInterval(function(){ var els=$$('[data-cd]'); if(!els.length) return; var expired=false; els.forEach(function(x){ var ms=+x.getAttribute('data-cd')-Date.now(); if(ms<=0) expired=true; x.textContent=hms(ms); }); if(expired&&!$('#modal .sheet')){ Api.teams.sweep(); render(); } },1000);
window.__demo={Store:Store,Api:Api,ui:ui,render:render};
try{ render(); }
catch(err){ document.getElementById('app').innerHTML='<div class="login"><div class="banner red">页面加载出错，请点击重置：'+esc(err&&err.message||err)+'</div><button class="btn" onclick="try{localStorage.removeItem(\'delta_v3_db\');localStorage.removeItem(\'delta_v3_session\')}catch(e){};location.reload()">重置并刷新</button></div>'; }
})();
