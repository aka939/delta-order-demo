/* =====================================================================
 * store.js —— 数据层（Store：本地存储；Api：业务接口）
 * 统一账号：同一个用户既能发单（作为老板）也能接单（作为打手）
 * 管理端：超级管理员（全部权限）+ 客服（按权限点授权）
 * 以后接真实后端：把 Api 里的函数换成 fetch('/api/...')，返回格式保持 {ok,data|msg}
 * ===================================================================== */
var ST = {
  hall:['待接单','blue'], assigned:['待确认','blue'], doing:['进行中','acc'], review:['待验收','amb'],
  done:['结算中','amb'], settled:['已完成','green'], cancel:['已取消','gray'], cancelReq:['申请取消','red'],
  aftersale:['售后中','red'], manual:['手动结单','green'], asdone:['售后完成','green']
};
var GROUPS = [
  ['all','全部',null],['wait','待接单',['hall','assigned']],['doing','进行中',['doing','review']],['settling','结算中',['done']],
  ['done','已完成',['settled']],['cancel','已取消',['cancel']],['cancelReq','申请取消',['cancelReq']],['aftersale','售后中',['aftersale']],
  ['manual','手动结单',['manual']],['asdone','售后完成',['asdone']],['renew','续单','renew'],['extra','补追缴','extra']
];
var ACTIVE = ['assigned','doing','review','cancelReq','aftersale'];
var FINISHED = ['settled','manual','asdone'];
var LEVELS = {1:'普通',2:'进阶',3:'高难'};
var SERVERS = ['手游·QQ区','手游·微信区','端游·QQ区','端游·微信区'];
var REL = {exclusive:{t:'专属',c:'acc'}, favorite:{t:'收藏',c:'blue'}, blacklist:{t:'黑名单',c:'red'}};
var MODE = {assign:'指定接单人', auto:'系统派单', hall:'大厅抢单'};
var FILEKIND = {avatar:'头像', rank:'段位/战绩', cert:'资质材料', progress:'进度截图', proof:'完成凭证'};
var MIN=60000, HOUR=3600000, DAY=86400000;
var STAFF_BOX = 'staff';
var PERM_GROUPS = [
  ['订单与售后',[['dash.view','数据看板'],['order.view','查看订单'],['order.create','代客录单'],['order.assign','指派 / 改派'],['order.cancel','取消订单 / 处理申请取消'],['order.manual','手动结单'],['order.extra','补追缴'],['aftersale.handle','售后处理'],['settle.handle','订单结算']]],
  ['用户',[['user.view','查看用户'],['user.audit','实人认证审核'],['user.edit','编辑等级 / 费率 / 标签'],['user.ban','违规与封禁'],['relation.edit','用户关系管理']]],
  ['资金',[['finance.withdraw','提现审核'],['finance.deposit','保证金审核'],['finance.balance','余额调整']]],
  ['运营',[['team.manage','拼单管理'],['content.notice','公告与活动'],['settings.edit','系统设置'],['log.view','操作日志']]]
];
var PERM_NAME = {'staff.manage':'客服账号与权限（仅超级管理员）'};
PERM_GROUPS.forEach(function(g){ g[1].forEach(function(p){ PERM_NAME[p[0]]=p[1]; }); });
var CS_DEFAULT = ['dash.view','order.view','order.create','order.assign','user.view'];

var Store = (function(){
  var KEY='delta_v3_db', SKEY='delta_v3_session';
  var mem={}, persistOk=true, warnFn=function(){};
  var lsAvail=(function(){try{var k='__dlt3';window.localStorage.setItem(k,'1');window.localStorage.removeItem(k);return true;}catch(e){return false;}})();
  if(!lsAvail) persistOk=false;
  function rget(k){ if(Object.prototype.hasOwnProperty.call(mem,k)) return mem[k]; if(!lsAvail) return null; try{return window.localStorage.getItem(k);}catch(e){return null;} }
  function rset(k,v){ mem[k]=v; if(!lsAvail){persistOk=false;return false;} try{window.localStorage.setItem(k,v);return true;}catch(e){return false;} }
  var db=null;
  function load(){
    try{ var s=rget(KEY); if(s){ var d=JSON.parse(s); if(d&&d.version===3&&d.users){db=d;return;} } }catch(e){}
    db=seed(); save();
  }
  function save(){
    var s=JSON.stringify(db);
    if(rset(KEY,s)){ if(lsAvail) persistOk=true; return; }
    if(!lsAvail) return;
    var pri={progress:0,proof:1,rank:2,cert:3,avatar:4};
    var cand=db.files.filter(function(f){return f.data;}).sort(function(a,b){return (pri[a.kind]-pri[b.kind])||(a.created-b.created);});
    var n=0;
    while(cand.length){
      var f=cand.shift(); f.data=null; f.evicted=true; n++;
      if(rset(KEY,JSON.stringify(db))){ persistOk=true; warnFn('本地空间不足，已清理 '+n+' 张较早的图片'); return; }
    }
    persistOk=false; warnFn('本地空间不足，本次修改只在当前页面有效');
  }
  function reset(){ db=seed(); save(); setSession(null); }
  function getSession(){ try{var s=rget(SKEY); return s?JSON.parse(s):null;}catch(e){return null;} }
  function setSession(o){ rset(SKEY, o?JSON.stringify(o):''); }
  function usage(){ var s=JSON.stringify(db); return {bytes:s.length*2, chars:s.length, files:db.files.filter(function(f){return f.data;}).length}; }

  /* ---------------- 示例数据（全部虚构） ---------------- */
  function seed(){
    var n=Date.now();
    var d={version:3,users:[],orders:[],files:[],relations:[],teams:[],ledger:[],withdrawals:[],depositReqs:[],notices:[],announcements:[],activities:[],oplogs:[],seq:{order:1000,team:200},
      settings:{auto:true,depositMin:500,freePost:20,maxc:3,teamTTL:24,teamAfterApply:6,hotline:'400-000-0000（示例）',workTime:'每天 10:00 - 次日 02:00',
        tiers:[{name:'普通',min:0,rate:20},{name:'银牌',min:2000,rate:18},{name:'金牌',min:5000,rate:15},{name:'钻石',min:10000,rate:12}],
        levelMul:{1:1,2:1.4,3:1.9},
        types:[{name:'护航',base:60,desc:'带队安全撤离、保物资'},{name:'跑刀',base:40,desc:'低成本跑图赚哈夫币'},{name:'代肝',base:80,desc:'任务/赛季通行证'},{name:'陪玩',base:30,desc:'娱乐开黑、教学'},{name:'摸金',base:100,desc:'指定物资/大红收集'}]}};
    var fid=0;
    function F(owner,kind,label,hue,orderId,t){ var f={id:'f'+(++fid),ownerId:owner,kind:kind,orderId:orderId||null,data:null,ph:label,hue:hue,created:t||n-DAY}; d.files.push(f); return f.id; }
    function U(id,phone,name,o){
      var u={id:id,kind:'user',phone:phone,pwd:'123456',name:name,avatar:null,status:o.status||'active',created:n-(o.age||60)*DAY,
        balance:o.bal||0,deposit:o.dep||0,phoneBound:o.pb!==false,real:{status:o.real||'ok',name:o.rn||'',due:n+(o.realDue||200)*DAY},
        contract:o.ct||'signed',postContract:o.pct||'none',voice:o.voice||'',online:!!o.online,level:o.level||1,tags:o.tags||['陪玩'],
        rank:o.rank||'',bio:o.bio||'',rs:o.rs||0,rc:o.rc||0,vio:o.vio||[],dnd:false,broadcast:true,inviteCode:'YQ'+id.toUpperCase()+'8',invitedBy:o.inv||null,
        rankFiles:[],certFiles:[],last:n-(o.idle||3)*HOUR};
      d.users.push(u); return u;
    }
    function S(id,phone,name,role,perms,status){ d.users.push({id:id,kind:'staff',phone:phone,pwd:'123456',name:name,avatar:null,status:status||'active',created:n-90*DAY,staff:{role:role,perms:perms||[]}}); }
    S('a1','13800000001','超级管理员','super');
    S('c1','13800000002','客服·小美','cs',CS_DEFAULT.slice());
    S('c2','13800000003','客服·阿杰','cs',['order.view','user.view']);
    var u1=U('u1','13700000001','张三',{bal:2000,dep:500,online:true,level:3,tags:['护航','摸金','陪玩'],rank:'烽火地带 巅峰',bio:'周末全天在线，也常发单找人陪练',rs:46,rc:10,voice:'zs#1024'});
    var u2=U('u2','13700000002','李四',{bal:320,dep:500,online:true,level:2,tags:['护航','跑刀','代肝'],rank:'烽火地带 钻石Ⅰ',bio:'稳定护航，截图及时',rs:93,rc:20,idle:6});
    var u3=U('u3','13700000003','王五',{bal:150,dep:0,pb:false,real:'expired',realDue:-2,ct:'none',tags:['跑刀'],rank:'烽火地带 铂金Ⅱ',age:20,inv:'u1'});
    var u4=U('u4','13700000004','Mochi',{bal:80,dep:500,online:true,level:2,tags:['陪玩','代肝'],rank:'烽火地带 钻石Ⅲ',rs:57,rc:12});
    var u5=U('u5','13700000005','老K',{bal:5000,dep:1000,online:false,level:3,tags:['摸金','护航'],rank:'烽火地带 巅峰',rs:140,rc:30,pct:'signed'});
    var u6=U('u6','13700000006','新人小王',{bal:0,dep:0,real:'pending',ct:'none',tags:['陪玩'],age:2,inv:'u2'});
    var u7=U('u7','13700000007','黑桃',{bal:20,dep:500,status:'banned',level:2,tags:['护航'],rs:20,rc:6,vio:[{t:n-5*DAY,txt:'私下交易',fine:100}]});
    var u8=U('u8','13700000008','柚子',{bal:600,dep:500,online:true,level:1,tags:['跑刀','陪玩'],rank:'烽火地带 黄金Ⅰ',rs:27,rc:6,inv:'u1'});
    u1.rankFiles=[F('u1','rank','巅峰段位',260)]; u2.rankFiles=[F('u2','rank','钻石段位',200),F('u2','rank','赛季战绩',30)]; u2.certFiles=[F('u2','cert','资质材料',140)];
    u6.rankFiles=[F('u6','rank','段位截图',90)]; u6.certFiles=[F('u6','cert','实人材料',150)];
    function R(b,h,type,days,note){ d.relations.push({id:'r'+(d.relations.length+1),bossId:b,hunterId:h,type:type,created:n-days*DAY,note:note||''}); }
    R('u1','u2','exclusive',12,'长期护航'); R('u1','u7','blacklist',5,'私下交易'); R('u5','u1','favorite',8,''); R('u5','u4','exclusive',20,'陪练'); R('u3','u2','favorite',3,''); R('u8','u1','favorite',2,'');
    function L(t,who,txt){ return {t:t,who:who,txt:txt}; }
    function O(p){
      d.seq.order++; var t=n-p.ago*HOUR;
      var o={id:'o'+d.seq.order,no:'DL'+new Date(t).toISOString().slice(0,10).replace(/-/g,'')+d.seq.order,bossId:p.b,hunterId:p.h||null,createdBy:p.b,type:p.type,level:p.lv||1,server:p.sv||SERVERS[0],
        uid:p.uid,target:p.target,price:p.price,note:p.note||'',deadline:t+(p.dl||24)*HOUR,mode:p.mode||'hall',status:p.st,prev:p.prev||null,progress:p.pg||0,files:[],logs:[L(t,d.users.filter(function(u){return u.id===p.b;})[0].name,'发布订单（'+MODE[p.mode||'hall']+'）')],
        rating:p.rate||null,cancelReq:p.cr||null,after:p.af||null,parentId:p.parent||null,extras:p.ex||[],rejected:[],created:t,updated:t,net:p.net||0};
      if(p.h) o.logs.push(L(t+20*MIN,d.users.filter(function(u){return u.id===p.h;})[0].name,'接单'));
      if(p.pf){ o.files.push(F(p.h,'progress','进度 50%',200,o.id,t+HOUR)); }
      if(p.pr){ o.files.push(F(p.h,'proof','结算截图',120,o.id,t+2*HOUR)); o.logs.push(L(t+2*HOUR,d.users.filter(function(u){return u.id===p.h;})[0].name,'提交完成')); }
      d.orders.push(o); return o;
    }
    var hist=[['u1','u2',260],['u1','u2',180],['u5','u1',300],['u5','u4',90],['u3','u2',60],['u8','u1',120],['u5','u1',240],['u1','u4',60]];
    hist.forEach(function(x,i){ var o=O({b:x[0],h:x[1],type:['护航','跑刀','摸金','陪玩'][i%4],uid:'玩家'+(7000+i),target:['零号大坝 撤离 3 次','航天基地 跑刀 10 局','长弓溪谷 摸金 2 小时','陪玩 3 小时'][i%4],price:x[2],mode:'assign',st:'settled',ago:24*(i+2),pg:100,pr:1,rate:{stars:i%5===3?2:5,text:i%5===3?'沟通一般':'很稳',t:n-24*(i+1)*HOUR}});
      var rate=20; o.net=Math.round(o.price*(100-rate))/100; o.logs.push(L(o.created+3*HOUR,'超级管理员','结算 ¥'+o.net)); d.ledger.push({id:'l'+i,userId:x[1],amount:o.net,type:'订单收入',t:o.created+3*HOUR,orderId:o.id}); });
    O({b:'u1',h:'u2',type:'护航',lv:2,uid:'玩家9527',target:'零号大坝 机密撤离 2 次',price:168,mode:'assign',st:'doing',ago:3,pg:50,pf:1});
    O({b:'u1',type:'跑刀',uid:'玩家9527',target:'航天基地 跑刀 8 局',price:56,mode:'hall',st:'hall',ago:1});
    O({b:'u5',h:'u1',type:'摸金',lv:3,uid:'玩家3366',target:'巴克什 摸金 3 小时 带出大红',price:420,mode:'assign',st:'review',ago:6,pg:100,pf:1,pr:1});
    O({b:'u5',type:'护航',lv:2,uid:'玩家3366',target:'长弓溪谷 护航撤离',price:110,mode:'hall',st:'hall',ago:2});
    O({b:'u8',type:'陪玩',uid:'玩家0808',target:'新手教学 2 小时',price:60,mode:'hall',st:'hall',ago:0.5});
    O({b:'u3',h:'u2',type:'跑刀',uid:'玩家1212',target:'跑刀 5 局',price:45,mode:'assign',st:'done',ago:10,pg:100,pr:1});
    O({b:'u5',h:'u4',type:'陪玩',uid:'玩家3366',target:'陪玩 2 小时',price:60,mode:'assign',st:'cancelReq',prev:'doing',ago:4,pg:20,cr:{by:'u4',reason:'临时有事，无法继续',t:n-HOUR}});
    O({b:'u1',h:'u8',type:'跑刀',uid:'玩家9527',target:'跑刀 6 局',price:50,mode:'assign',st:'aftersale',prev:'review',ago:20,pg:100,pr:1,af:{by:'u1',reason:'实际只跑了 4 局',t:n-5*HOUR}});
    O({b:'u5',h:'u1',type:'护航',lv:3,uid:'玩家3366',target:'续单：零号大坝 撤离 3 次',price:300,mode:'assign',st:'assigned',ago:0.3,parent:'o1003'});
    var ox=O({b:'u1',h:'u2',type:'代肝',lv:2,uid:'玩家9527',target:'赛季任务 第 5 章',price:150,mode:'assign',st:'settled',ago:60,pg:100,pr:1,net:144,ex:[{amt:30,note:'加做支线任务（补款）',by:'u1',t:n-50*HOUR}],rate:{stars:5,text:'超出预期',t:n-48*HOUR}});
    O({b:'u8',type:'陪玩',uid:'玩家0808',target:'陪玩 1 小时',price:30,mode:'hall',st:'cancel',ago:30});
    O({b:'u5',h:'u2',type:'护航',lv:2,uid:'玩家3366',target:'护航 2 局（客服手动结单）',price:120,mode:'assign',st:'manual',ago:80,pg:100,net:96});
    O({b:'u3',h:'u8',type:'跑刀',uid:'玩家1212',target:'跑刀 3 局',price:30,mode:'assign',st:'asdone',ago:90,pg:100,af:{by:'u3',reason:'少跑 1 局',t:n-85*HOUR,decision:'refund',note:'已全额退款'}});
    /* 拼单 */
    function T(by,title,desc,agoH,apps,status){ d.seq.team++; var t=n-agoH*HOUR; d.teams.push({id:'t'+d.seq.team,no:'PD'+d.seq.team,by:by,title:title,desc:desc,voice:'voice.example/invite/'+(1000+d.seq.team),created:t,firstApply:apps.length?t+HOUR:null,apps:apps.map(function(u,i){return {uid:u,t:t+HOUR+i*MIN*20};}),status:status||'open',need:3}); }
    T('u5','找稳定队友长期租号打','每晚 9 点后，烽火地带，要求钻石以上，能语音',2.6,[]);
    T('u2','三排缺一，摸金车队','巴克什 摸金，收益平分，保证金双方 ¥500',3,['u4']);
    T('u1','周末通宵护航车队','长期固定，按局结算',30,[],'expired');
    T('u8','新手互助组队','一起练枪，熟悉地图',1,['u1']);
    /* 资金 */
    d.withdrawals.push({id:'w1',userId:'u2',amount:200,status:'pending',t:n-3*HOUR});
    d.withdrawals.push({id:'w2',userId:'u1',amount:300,status:'paid',t:n-4*DAY,handledBy:'超级管理员'});
    d.depositReqs.push({id:'dr1',userId:'u8',amount:500,status:'pending',t:n-2*HOUR});
    d.ledger.push({id:'lx1',userId:'u1',amount:500,type:'充值（模拟）',t:n-10*DAY});
    d.ledger.push({id:'lx2',userId:'u1',amount:-500,type:'缴纳保证金',t:n-10*DAY});
    function N(u,txt,h,orderId){ d.notices.push({id:'n'+(d.notices.length+1),userId:u,txt:txt,t:n-h*HOUR,read:false,orderId:orderId||null}); }
    N('u1','李四 更新了订单「零号大坝 机密撤离 2 次」进度：50%',1,'o1009');
    N('u1','老K 指派了订单给你（续单）：零号大坝 撤离 3 次',0.3,'o1017');
    N('u2','你被设为 张三 的专属打手',12*24);
    N('u3','实人认证已过期，请重新认证后接单',30);
    N(STAFF_BOX,'Mochi 申请取消订单「陪玩 2 小时」',1,'o1015');
    N(STAFF_BOX,'张三 发起售后：实际只跑了 4 局',5,'o1016');
    N(STAFF_BOX,'新人小王 提交了实人认证',20);
    d.announcements.push({id:'a1',title:'平台规则更新：接单需签署合同',body:'即日起接单需完成手机号绑定、实人认证并签署接单合同，保证金不低于 ¥500。',t:n-2*DAY,top:true});
    d.announcements.push({id:'a2',title:'禁止私下交易',body:'私下交易一经发现将扣除保证金并封禁账号。',t:n-6*DAY,top:false});
    d.activities.push({id:'ac1',title:'周年庆 · 接单冲榜',desc:'活动期间完成订单累计金额排名前 10 可获得奖励（示例）',reward:'榜单前 3 名：费率下调一档 7 天（示例）',start:n-3*DAY,end:n+11*DAY,banner:true});
    d.activities.push({id:'ac2',title:'邀请好友',desc:'好友使用你的邀请码注册并完成首单，双方各得奖励（示例）',reward:'站内积分（示例）',start:n-30*DAY,end:n+60*DAY});
    d.oplogs.push({t:n-2*DAY,who:'超级管理员',txt:'设置 张三 → 李四 为专属关系'});
    d.oplogs.push({t:n-5*DAY,who:'超级管理员',txt:'封禁 黑桃：私下交易'});
    return d;
  }
  load();
  return {get db(){return db;}, save:save, reset:reset, usage:usage, persistOk:function(){return persistOk;}, onWarn:function(f){warnFn=f;}, getSession:getSession, setSession:setSession};
})();

var Api = (function(){
  function D(){ return Store.db; }
  function now(){ return Date.now(); }
  function ok(x){ return {ok:true,data:x}; }
  function err(m){ return {ok:false,msg:m}; }
  function uid(p){ return p+now().toString(36)+Math.random().toString(36).slice(2,6); }
  function find(a,id){ for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return null; }
  function user(id){ return find(D().users,id); }
  function order(id){ return find(D().orders,id); }
  function file(id){ return find(D().files,id); }
  function team(id){ return find(D().teams,id); }
  function isStaff(u){ return !!(u&&u.kind==='staff'); }
  function isSuper(u){ return isStaff(u)&&u.staff.role==='super'; }
  function can(u,p){ if(!isStaff(u)||u.status!=='active') return false; if(u.staff.role==='super') return true; if(p==='staff.manage') return false; return u.staff.perms.indexOf(p)>=0; }
  function need(u,p){ return can(u,p)?null:err('无权限：'+(PERM_NAME[p]||p)+'（请联系超级管理员授权）'); }
  function name(id){ var u=user(id); return u?u.name:'—'; }
  function rating(u){ return u&&u.rc ? u.rs/u.rc : 0; }
  function activeCount(hid){ return D().orders.filter(function(o){return o.hunterId===hid&&ACTIVE.indexOf(o.status)>=0;}).length; }
  function relOf(b,h){ var a=D().relations; for(var i=0;i<a.length;i++) if(a[i].bossId===b&&a[i].hunterId===h) return a[i]; return null; }
  function isBlack(b,h){ var r=relOf(b,h); return !!(r&&r.type==='blacklist'); }
  function log(o,who,txt){ o.logs.push({t:now(),who:who,txt:txt}); o.updated=now(); }
  function notify(u,txt,orderId,kind){ D().notices.push({id:uid('n'),userId:u,txt:txt,t:now(),read:false,orderId:orderId||null,kind:kind||'',pop:true}); }
  function op(actor,txt){ D().oplogs.push({t:now(),who:actor?actor.name:'系统',txt:txt}); }
  function ledger(u,amt,type,orderId){ D().ledger.push({id:uid('l'),userId:u,amount:Math.round(amt*100)/100,type:type,t:now(),orderId:orderId||null}); }
  function commit(r){ if(r&&r.ok) Store.save(); return r; }
  function money(x){ return '¥'+(Math.round(x*100)/100); }
  function S(){ return D().settings; }
  function asUser(u){ if(!u||u.kind!=='user') return err('请使用用户账号操作'); if(u.status!=='active') return err('账号已被封禁'); return null; }

  /* ---------- 门槛：接单 / 发单 / 拼单 ---------- */
  function realOk(u){ return u.real.status==='ok'&&u.real.due>now(); }
  function realState(u){ if(u.real.status==='ok'&&u.real.due<=now()) return 'expired'; return u.real.status; }
  function takeGate(u){
    var m=[];
    if(!u.phoneBound) m.push('绑定手机号'); if(!realOk(u)) m.push('完成实人认证'); if(u.contract!=='signed') m.push('签署接单合同');
    if(u.deposit<S().depositMin) m.push('保证金达到 '+money(S().depositMin));
    return m;
  }
  function postedCount(u){ return D().orders.filter(function(o){return o.bossId===u.id&&o.status!=='cancel';}).length; }
  function postGate(u){
    var m=[]; if(postedCount(u)<S().freePost) return m;
    if(u.postContract!=='signed') m.push('签署发单合同'); if(u.deposit<S().depositMin) m.push('保证金达到 '+money(S().depositMin));
    return m;
  }
  /* ---------- 费率阶梯：近 30 天接单完成金额 ---------- */
  function monthTake(u){ var t=now()-30*DAY; return D().orders.filter(function(o){return o.hunterId===u.id&&FINISHED.indexOf(o.status)>=0&&o.updated>=t;}).reduce(function(a,o){return a+o.price;},0); }
  function tierOf(u){ var v=monthTake(u), ts=S().tiers, cur=ts[0], next=null; for(var i=0;i<ts.length;i++){ if(v>=ts[i].min) cur=ts[i]; else { next=ts[i]; break; } } return {cur:cur,next:next,v:v}; }
  function extrasSum(o){ return (o.extras||[]).reduce(function(a,x){return a+x.amt;},0); }
  function netOf(o){ var h=user(o.hunterId); var r=h?tierOf(h).cur.rate:S().tiers[0].rate; return Math.round((o.price+extrasSum(o))*(100-r))/100; }

  /* ---------- 状态流转 ---------- */
  var FLOW={hall:['assigned','doing','cancel'],assigned:['doing','hall','assigned','cancel'],doing:['review','assigned','cancelReq','aftersale','manual','cancel'],
    review:['done','doing','aftersale','cancelReq','manual'],done:['settled','aftersale'],settled:['aftersale'],cancelReq:['cancel','doing','review','assigned','manual'],
    aftersale:['doing','done','asdone','manual','cancel'],manual:[],asdone:[],cancel:[]};
  function move(o,to,who,txt){ if(FLOW[o.status].indexOf(to)<0) return err('当前状态「'+ST[o.status][0]+'」不能执行此操作'); o.status=to; log(o,who,txt); return ok(o); }

  /* ---------- 自动派单 ---------- */
  function eligible(u,o){ return u.kind==='user'&&u.status==='active'&&u.id!==o.bossId&&!takeGate(u).length; }
  function scoreOf(h,o){
    var s=S(), rel=relOf(o.bossId,h.id), load=1-activeCount(h.id)/s.maxc, fit=h.level===o.level?15:(h.level>o.level?7.5:3), idle=Math.min(24,(now()-(h.last||0))/HOUR);
    return Math.round((rating(h)/5*35+load*25+fit+idle/24*10+(rel&&rel.type==='exclusive'?15:rel&&rel.type==='favorite'?8:0))*10)/10;
  }
  function candidates(o){
    return D().users.filter(function(h){ return eligible(h,o)&&h.online&&h.tags.indexOf(o.type)>=0&&h.level>=o.level&&activeCount(h.id)<S().maxc&&o.rejected.indexOf(h.id)<0&&!isBlack(o.bossId,h.id); })
      .map(function(h){return {h:h,score:scoreOf(h,o)};}).sort(function(a,b){return b.score-a.score;});
  }
  function autoDispatch(o){
    var c=candidates(o);
    if(!c.length||!S().auto){ o.status='hall'; o.hunterId=null; log(o,'系统',c.length?'自动派单已关闭，进入大厅':'暂无合适接单人，进入大厅'); return; }
    o.status='assigned'; o.hunterId=c[0].h.id; c[0].h.last=now();
    o.dispatchInfo=c.slice(0,3).map(function(x){return {id:x.h.id,score:x.score};});
    log(o,'系统','自动派单给 '+c[0].h.name+'（得分 '+c[0].score+'）'); notify(c[0].h.id,'系统派单给你：'+o.type+' · '+o.target,o.id,'assign');
  }

  /* ---------- 登录 ---------- */
  var codes={};
  var auth={
    sendCode:function(phone){ if(!/^1\d{10}$/.test(phone)) return err('请输入 11 位手机号'); var c=String(Math.floor(100000+Math.random()*900000)); codes[phone]=c; return ok(c); },
    login:function(entry,phone,secret,mode){
      phone=String(phone||'').trim(); secret=String(secret||'').trim();
      if(!/^1\d{10}$/.test(phone)) return err('请输入 11 位手机号');
      var u=D().users.filter(function(x){return x.phone===phone;})[0];
      if(!u) return err('账号不存在'+(entry==='user'?'，可先注册':''));
      if((entry==='staff')!==isStaff(u)) return err(entry==='staff'?'这是用户账号，请切换到「用户登录」':'这是管理端账号，请切换到「管理端」');
      if(mode==='code'){ if(!codes[phone]||codes[phone]!==secret) return err('验证码错误'); delete codes[phone]; }
      else if(u.pwd!==secret) return err('密码错误');
      if(u.status==='banned') return err('账号已被封禁，请联系客服');
      if(u.status==='disabled') return err('该客服账号已停用');
      Store.setSession({uid:u.id,t:now()}); return ok(u);
    },
    register:function(f){
      if(!/^1\d{10}$/.test(f.phone||'')) return err('请输入 11 位手机号'); if(!f.name) return err('请填写昵称'); if(String(f.pwd||'').length<6) return err('密码至少 6 位');
      if(D().users.some(function(x){return x.phone===f.phone;})) return err('该手机号已注册');
      var inv=f.invite?D().users.filter(function(x){return x.inviteCode===String(f.invite).trim().toUpperCase();})[0]:null;
      if(f.invite&&!inv) return err('邀请码不存在');
      var id=uid('u');
      var u={id:id,kind:'user',phone:f.phone,pwd:f.pwd,name:f.name,avatar:null,status:'active',created:now(),balance:0,deposit:0,phoneBound:true,real:{status:'none',name:'',due:0},contract:'none',postContract:'none',voice:'',
        online:false,level:1,tags:f.tags&&f.tags.length?f.tags:['陪玩'],rank:f.rank||'',bio:'',rs:0,rc:0,vio:[],dnd:false,broadcast:true,inviteCode:'YQ'+id.slice(-5).toUpperCase(),invitedBy:inv?inv.id:null,rankFiles:[],certFiles:[],last:now()};
      D().users.push(u); notify(STAFF_BOX,'新用户注册：'+u.name); if(inv) notify(inv.id,u.name+' 使用了你的邀请码注册');
      Store.setSession({uid:u.id,t:now()}); return commit(ok(u));
    },
    me:function(){ var s=Store.getSession(); if(!s) return null; var u=user(s.uid); if(!u||u.status!=='active'){ Store.setSession(null); return null; } return u; },
    logout:function(){ Store.setSession(null); return ok(); }
  };

  /* ---------- 订单 ---------- */
  function suggestPrice(type,level){ var t=S().types.filter(function(x){return x.name===type;})[0]; return t?Math.round(t.base*(S().levelMul[level]||1)):0; }
  function refund(o,amt,why){ var b=user(o.bossId); amt=amt==null?o.price+extrasSum(o):amt; if(b&&amt>0){ b.balance+=amt; ledger(b.id,amt,why||'订单退款',o.id); notify(b.id,'订单「'+o.target+'」已退款 '+money(amt),o.id); } }
  function payout(o,who){ var h=user(o.hunterId); o.net=netOf(o); if(h){ h.balance+=o.net; ledger(h.id,o.net,'订单收入',o.id); notify(h.id,'订单「'+o.target+'」已结算，到账 '+money(o.net),o.id); } }
  var orders={
    suggestPrice:suggestPrice,
    mine:function(u,side){ return D().orders.filter(function(o){return side==='post'?o.bossId===u.id:o.hunterId===u.id;}).sort(function(a,b){return b.created-a.created;}); },
    inGroup:function(o,g){ var G=GROUPS.filter(function(x){return x[0]===g;})[0]; if(!G||!G[2]) return true; if(G[2]==='renew') return !!o.parentId; if(G[2]==='extra') return !!(o.extras&&o.extras.length); return G[2].indexOf(o.status)>=0; },
    hall:function(u){ return D().orders.filter(function(o){return o.status==='hall'&&o.bossId!==u.id&&!isBlack(o.bossId,u.id);}).sort(function(a,b){return b.created-a.created;}); },
    canSee:function(u,o){ if(isStaff(u)) return can(u,'order.view'); return o.bossId===u.id||o.hunterId===u.id||o.status==='hall'; },
    grabCheck:function(u,o){
      if(u.status!=='active') return '账号已封禁'; if(o.bossId===u.id) return '不能接自己的订单';
      var g=takeGate(u); if(g.length) return '需先'+g[0];
      if(!u.online) return '请先切换为「接单中」'; if(isBlack(o.bossId,u.id)) return '发单人已将你拉黑';
      if(activeCount(u.id)>=S().maxc) return '同时进行订单已达上限 '+S().maxc;
      return '';
    },
    create:function(actor,f){
      var staff=isStaff(actor);
      if(staff){ var e=need(actor,'order.create'); if(e) return e; } else { var e2=asUser(actor); if(e2) return e2; }
      var boss=staff?user(f.bossId):actor; if(!boss||boss.kind!=='user'||boss.status!=='active') return err('请选择有效的发单用户');
      if(!staff){ var g=postGate(boss); if(g.length) return err('已超过免签额度 '+S().freePost+' 单，需先'+g.join('、')); }
      if(!f.uid) return err('请填写玩家 ID'); if(!f.target) return err('请填写需求'); var price=+f.price; if(!(price>0)) return err('请填写价格');
      if(['assign','auto','hall'].indexOf(f.mode)<0) return err('请选择派单方式');
      var h=null;
      if(f.mode==='assign'){ h=user(f.hunterId); if(!h||h.kind!=='user') return err('请选择接单人'); if(h.id===boss.id) return err('不能指定自己接单'); if(h.status!=='active') return err('该用户不可接单'); if(isBlack(boss.id,h.id)) return err('该用户在黑名单中'); }
      if(boss.balance<price) return err('余额不足，还差 '+money(price-boss.balance));
      boss.balance-=price; ledger(boss.id,-price,'订单支付（托管）');
      D().seq.order++;
      var o={id:'o'+D().seq.order,no:'DL'+new Date().toISOString().slice(0,10).replace(/-/g,'')+D().seq.order,bossId:boss.id,hunterId:null,createdBy:actor.id,type:f.type,level:+f.level||1,server:f.server||SERVERS[0],
        uid:f.uid,target:f.target,price:price,note:f.note||'',deadline:f.deadline?new Date(f.deadline).getTime():now()+DAY,mode:f.mode,status:'hall',prev:null,progress:0,files:[],logs:[],rating:null,cancelReq:null,after:null,
        parentId:f.parentId||null,extras:[],rejected:[],created:now(),updated:now(),net:0};
      D().ledger[D().ledger.length-1].orderId=o.id;
      log(o,actor.name,(staff?'客服代录（发单人：'+boss.name+'）':'发布订单')+'，'+MODE[f.mode]+(o.parentId?'（续单）':''));
      D().orders.push(o);
      if(f.mode==='assign'){ o.status='assigned'; o.hunterId=h.id; log(o,'系统','指定给 '+h.name+'，等待确认'); notify(h.id,boss.name+' 指定你接单：'+o.type+' · '+o.target,o.id,'assign'); }
      else if(f.mode==='auto') autoDispatch(o);
      else log(o,'系统','进入大厅，等待抢单');
      if(staff){ op(actor,'代录订单 '+o.no); notify(boss.id,'客服为你录入了订单：'+o.target,o.id); }
      return commit(ok(o));
    },
    accept:function(actor,id){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='assigned') return err('订单不可接受');
      var g=takeGate(actor); if(g.length) return err('接单前需先'+g.join('、'));
      var r=move(o,'doing',actor.name,'确认接单'); if(!r.ok) return r; actor.last=now();
      notify(o.bossId,actor.name+' 已接取你的订单「'+o.target+'」',o.id,'accept'); return commit(r);
    },
    refuse:function(actor,id,reason){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='assigned') return err('订单不可拒绝');
      o.rejected.push(actor.id); log(o,actor.name,'拒绝接单：'+(reason||'未说明')); notify(o.bossId,actor.name+' 拒绝了订单「'+o.target+'」，系统重新派单',o.id); o.hunterId=null;
      autoDispatch(o); return commit(ok(o));
    },
    grab:function(actor,id){
      var o=order(id); if(!o||o.status!=='hall') return err('手慢了，订单已被接走'); var w=this.grabCheck(actor,o); if(w) return err(w);
      o.hunterId=actor.id; var r=move(o,'doing',actor.name,'大厅抢单成功'); actor.last=now();
      notify(o.bossId,actor.name+' 已接取你的订单「'+o.target+'」',o.id,'accept'); return commit(r);
    },
    progress:function(actor,id,pct,note){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='doing') return err('只有进行中的订单可以更新进度');
      o.progress=Math.max(0,Math.min(95,pct|0)); log(o,actor.name,'进度 '+o.progress+'%'+(note?'：'+note:'')); notify(o.bossId,actor.name+' 更新了「'+o.target+'」进度：'+o.progress+'%',o.id); return commit(ok(o));
    },
    attach:function(actor,id,kind,data){
      var o=order(id); if(!o||o.hunterId!==actor.id) return err('无权上传'); if(['doing','review','aftersale'].indexOf(o.status)<0) return err('当前状态不能上传');
      var f={id:uid('f'),ownerId:actor.id,kind:kind,orderId:o.id,data:data,ph:FILEKIND[kind],hue:0,created:now()}; D().files.push(f); o.files.push(f.id);
      log(o,actor.name,'上传了'+FILEKIND[kind]); return commit(ok(f));
    },
    removeFile:function(actor,id,fid){ var o=order(id), f=file(fid); if(!o||!f||f.ownerId!==actor.id) return err('无权删除'); if(FINISHED.indexOf(o.status)>=0||o.status==='done') return err('已验收的订单不能删除凭证'); o.files=o.files.filter(function(x){return x!==fid;}); D().files=D().files.filter(function(x){return x.id!==fid;}); return commit(ok()); },
    submit:function(actor,id,note){
      var o=order(id); if(!o||o.hunterId!==actor.id) return err('无权操作');
      var proofs=o.files.map(file).filter(function(f){return f&&f.kind==='proof';}); if(!proofs.length) return err('请先上传至少 1 张完成凭证');
      o.progress=100; var r=move(o,'review',actor.name,'提交完成'+(note?'：'+note:'')); if(!r.ok) return r;
      notify(o.bossId,actor.name+' 已完成「'+o.target+'」，请验收',o.id); return commit(r);
    },
    confirm:function(actor,id){
      var o=order(id); if(!o||o.bossId!==actor.id) return err('无权操作'); var r=move(o,'done',actor.name,'验收通过，进入结算'); if(!r.ok) return r;
      notify(o.hunterId,'「'+o.target+'」已验收通过，等待平台结算',o.id); notify(STAFF_BOX,'订单 '+o.no+' 待结算',o.id); return commit(r);
    },
    rework:function(actor,id,reason){
      var o=order(id); if(!o||o.bossId!==actor.id) return err('无权操作'); if(!reason) return err('请填写退回原因');
      var r=move(o,'doing',actor.name,'退回：'+reason); if(!r.ok) return r; o.progress=Math.min(o.progress,90); notify(o.hunterId,'「'+o.target+'」被退回：'+reason,o.id); return commit(r);
    },
    rate:function(actor,id,stars,text){
      var o=order(id); if(!o||o.bossId!==actor.id) return err('无权操作'); if(['done','settled','manual','asdone'].indexOf(o.status)<0) return err('完成后才能评价'); if(o.rating) return err('已评价');
      stars=Math.max(1,Math.min(5,stars|0)); o.rating={stars:stars,text:text||'',t:now()}; var h=user(o.hunterId); if(h){ h.rs+=stars; h.rc++; }
      log(o,actor.name,'评价 '+stars+' 星'); notify(o.hunterId,actor.name+' 给了你 '+stars+' 星评价',o.id); return commit(ok(o));
    },
    /* 发单人在无人接单时直接取消；进行中需「申请取消」由对方同意 */
    cancel:function(actor,id,reason){
      var o=order(id); if(!o) return err('订单不存在');
      if(isStaff(actor)){ var e=need(actor,'order.cancel'); if(e) return e; }
      else if(o.bossId!==actor.id||['hall','assigned'].indexOf(o.status)<0) return err('已开始的订单请使用「申请取消」');
      var r=move(o,'cancel',actor.name,'取消订单'+(reason?'：'+reason:'')); if(!r.ok) return r; refund(o);
      if(o.hunterId) notify(o.hunterId,'订单「'+o.target+'」已取消',o.id); if(isStaff(actor)) op(actor,'取消订单 '+o.no); return commit(r);
    },
    requestCancel:function(actor,id,reason){
      var o=order(id); if(!o||(o.bossId!==actor.id&&o.hunterId!==actor.id)) return err('无权操作'); if(!reason) return err('请填写原因');
      var prev=o.status; var r=move(o,'cancelReq',actor.name,'申请取消：'+reason); if(!r.ok) return r;
      o.prev=prev; o.cancelReq={by:actor.id,reason:reason,t:now()}; var other=actor.id===o.bossId?o.hunterId:o.bossId;
      notify(other,actor.name+' 申请取消「'+o.target+'」，请处理',o.id); notify(STAFF_BOX,actor.name+' 申请取消订单 '+o.no,o.id); return commit(r);
    },
    respondCancel:function(actor,id,agree){
      var o=order(id); if(!o||o.status!=='cancelReq') return err('没有待处理的取消申请');
      var staff=isStaff(actor);
      if(staff){ var e=need(actor,'order.cancel'); if(e) return e; }
      else if(!o.cancelReq||o.cancelReq.by===actor.id||(o.bossId!==actor.id&&o.hunterId!==actor.id)) return err('需由对方处理');
      var r=agree?move(o,'cancel',actor.name,(staff?'客服判定':'对方同意')+'取消，全额退款'):move(o,o.prev||'doing',actor.name,'拒绝取消申请，订单继续');
      if(!r.ok) return r; if(agree) refund(o);
      notify(o.cancelReq.by,'你的取消申请'+(agree?'已通过':'被拒绝')+'：'+o.target,o.id); if(staff) op(actor,(agree?'同意':'驳回')+'取消申请 '+o.no);
      return commit(r);
    },
    afterSale:function(actor,id,reason){
      var o=order(id); if(!o||(o.bossId!==actor.id&&o.hunterId!==actor.id)) return err('无权操作'); if(!reason) return err('请填写售后原因');
      var prev=o.status; var r=move(o,'aftersale',actor.name,'发起售后：'+reason); if(!r.ok) return r;
      o.prev=prev; o.after={by:actor.id,reason:reason,t:now()}; notify(STAFF_BOX,actor.name+' 发起售后：'+reason,o.id);
      notify(actor.id===o.bossId?o.hunterId:o.bossId,actor.name+' 对「'+o.target+'」发起了售后',o.id); return commit(r);
    },
    resolveAfter:function(actor,id,decision,note){
      var e=need(actor,'aftersale.handle'); if(e) return e; var o=order(id); if(!o||o.status!=='aftersale') return err('订单不在售后中');
      var wasSettled=o.prev==='settled', r;
      if(decision==='continue'){ if(wasSettled) return err('已结算订单不能「继续服务」，请选择判定完成或退款'); r=move(o,'doing',actor.name,'售后处理：继续服务'+(note?'（'+note+'）':'')); }
      else if(decision==='complete'){ r=move(o,wasSettled?'asdone':'done',actor.name,'售后处理：判定完成'+(note?'（'+note+'）':'')); }
      else if(decision==='refund'){ r=move(o,'asdone',actor.name,'售后处理：退款'+(note?'（'+note+'）':'')); if(r.ok){ refund(o,null,'售后退款'); if(wasSettled){ var h=user(o.hunterId); if(h){ h.balance-=o.net; ledger(h.id,-o.net,'售后扣回',o.id); } } } }
      else return err('请选择处理结果');
      if(!r.ok) return r; o.after.decision=decision; o.after.note=note||'';
      notify(o.bossId,'售后已处理：'+o.target,o.id); notify(o.hunterId,'售后已处理：'+o.target,o.id); op(actor,'处理售后 '+o.no+'：'+decision); return commit(r);
    },
    manualClose:function(actor,id,note){
      var e=need(actor,'order.manual'); if(e) return e; var o=order(id); if(!o) return err('订单不存在'); if(!o.hunterId) return err('无接单人的订单请直接取消');
      var r=move(o,'manual',actor.name,'手动结单'+(note?'：'+note:'')); if(!r.ok) return r; o.progress=100; payout(o); op(actor,'手动结单 '+o.no); return commit(r);
    },
    settle:function(actor,id){
      var e=need(actor,'settle.handle'); if(e) return e; var o=order(id); if(!o) return err('订单不存在');
      var r=move(o,'settled',actor.name,'平台结算'); if(!r.ok) return r; payout(o); log(o,'系统','打手到账 '+money(o.net)+'（费率 '+tierOf(user(o.hunterId)).cur.rate+'%）'); op(actor,'结算订单 '+o.no); return commit(r);
    },
    assign:function(actor,id,hid){
      var e=need(actor,'order.assign'); if(e) return e; var o=order(id), h=user(hid); if(!o||!h||h.kind!=='user') return err('参数错误');
      if(h.id===o.bossId) return err('不能派给发单人自己'); if(isBlack(o.bossId,h.id)) return err('该用户在发单人黑名单中');
      var old=o.hunterId; o.hunterId=h.id; var r=move(o,'assigned',actor.name,(old?'改派：'+name(old)+' → ':'指派给 ')+h.name); if(!r.ok){ o.hunterId=old; return r; }
      if(old&&old!==h.id) notify(old,'订单「'+o.target+'」已被改派',o.id); notify(h.id,'客服指派订单给你：'+o.type+' · '+o.target,o.id,'assign'); op(actor,'派单 '+o.no+' → '+h.name); return commit(r);
    },
    redispatch:function(actor,id){ var e=need(actor,'order.assign'); if(e) return e; var o=order(id); if(!o||o.status!=='hall') return err('只有待接单的大厅订单可以重新派单'); o.rejected=[]; autoDispatch(o); return commit(ok(o)); },
    renew:function(actor,id){
      var o=order(id); if(!o||o.bossId!==actor.id) return err('无权操作'); if(FINISHED.indexOf(o.status)<0&&o.status!=='done') return err('完成后才能续单');
      return this.create(actor,{type:o.type,level:o.level,server:o.server,uid:o.uid,target:'续单：'+o.target.replace(/^续单：/,''),price:o.price,note:o.note,mode:'assign',hunterId:o.hunterId,parentId:o.id});
    },
    /* 补追缴：发单人主动补款，或管理端向发单人追缴 */
    extra:function(actor,id,amt,note){
      var o=order(id); if(!o) return err('订单不存在'); var staff=isStaff(actor);
      if(staff){ var e=need(actor,'order.extra'); if(e) return e; } else if(o.bossId!==actor.id) return err('无权操作');
      amt=+amt; if(!(amt>0)) return err('请输入金额'); if(!note) return err('请填写说明'); if(!o.hunterId) return err('订单还没有接单人');
      if(['cancel','asdone'].indexOf(o.status)>=0) return err('该订单不能补追缴');
      var b=user(o.bossId); if(b.balance<amt) return err('发单人余额不足（'+money(b.balance)+'）');
      b.balance-=amt; ledger(b.id,-amt,staff?'平台追缴':'订单补款',o.id);
      o.extras.push({amt:amt,note:note,by:actor.id,t:now(),kind:staff?'追缴':'补款'});
      if(FINISHED.indexOf(o.status)>=0){ var h=user(o.hunterId), r=tierOf(h).cur.rate, add=Math.round(amt*(100-r))/100; h.balance+=add; o.net+=add; ledger(h.id,add,'补追缴到账',o.id); }
      log(o,actor.name,(staff?'追缴 ':'补款 ')+money(amt)+'：'+note); notify(o.hunterId,'订单「'+o.target+'」'+(staff?'追缴':'补款')+' '+money(amt),o.id);
      if(staff){ notify(b.id,'平台向你追缴 '+money(amt)+'：'+note,o.id); op(actor,'追缴 '+o.no+' '+money(amt)); }
      return commit(ok(o));
    }
  };

  /* ---------- 用户 ---------- */
  var users={
    list:function(){ return D().users.filter(function(u){return u.kind==='user';}); },
    stats:function(u){
      var mine=D().orders, P=mine.filter(function(o){return o.bossId===u.id;}), T=mine.filter(function(o){return o.hunterId===u.id;});
      function sum(a){ return a.filter(function(o){return o.status!=='cancel';}).reduce(function(s,o){return s+o.price;},0); }
      var fin=FINISHED.concat(['done']);
      return {postAmt:sum(P),takeAmt:sum(T),postN:P.length,takeN:T.length,
        postDone:P.filter(function(o){return fin.indexOf(o.status)>=0;}).length, posting:P.filter(function(o){return ['hall','assigned','doing','review','cancelReq'].indexOf(o.status)>=0;}).length,
        takeDone:T.filter(function(o){return fin.indexOf(o.status)>=0;}).length, taking:T.filter(function(o){return ['assigned','doing','review','cancelReq'].indexOf(o.status)>=0;}).length,
        after:mine.filter(function(o){return (o.bossId===u.id||o.hunterId===u.id)&&o.status==='aftersale';}).length,
        good:T.filter(function(o){return o.rating&&o.rating.stars>=4;}).length, bad:T.filter(function(o){return o.rating&&o.rating.stars<=2;}).length};
    },
    todo:function(u){
      var t=[];
      if(!u.phoneBound) t.push(['phone','手机号待绑定','签署合同、提现前需先绑定']);
      var rs=realState(u); if(rs!=='ok') t.push(['real',rs==='pending'?'实人认证审核中':'实人认证待完成',rs==='expired'?'认证已过期，请重新认证':rs==='pending'?'预计 1 个工作日内完成':'接单前需完成实人认证']);
      if(u.contract!=='signed') t.push(['contract','接单合同待签署','签署前需先绑定手机号、完成实人认证']);
      if(u.deposit<S().depositMin) t.push(['deposit','保证金不足','接单与拼单需保证金达到 '+money(S().depositMin)]);
      if(!u.voice) t.push(['voice','语音账号待绑定','拼单时用于加入语音频道（可选）']);
      return t;
    },
    setOnline:function(u,on){ var e=asUser(u); if(e) return e; if(on){ var g=takeGate(u); if(g.length) return err('接单前需先'+g.join('、')); } u.online=!!on; return commit(ok(u)); },
    update:function(u,f){ if(!f.name) return err('昵称不能为空'); u.name=String(f.name).slice(0,12); u.rank=f.rank||''; u.bio=f.bio||''; if(f.tags&&f.tags.length) u.tags=f.tags; return commit(ok(u)); },
    setFlag:function(u,k,v){ if(['dnd','broadcast'].indexOf(k)<0) return err('参数错误'); u[k]=!!v; return commit(ok(u)); },
    bindPhone:function(u,phone,code){ if(!/^1\d{10}$/.test(phone)) return err('请输入 11 位手机号'); if(!codes[phone]||codes[phone]!==code) return err('验证码错误'); delete codes[phone]; u.phoneBound=true; return commit(ok(u)); },
    submitReal:function(u,name,idTail){ if(!u.phoneBound) return err('请先绑定手机号'); if(!name) return err('请填写姓名'); if(!/^\d{3}[\dXx]$/.test(idTail||'')) return err('请填写证件号后 4 位'); if(!u.certFiles.length) return err('请先在「资料」里上传实人材料'); u.real={status:'pending',name:name.slice(0,1)+'*'+(name.length>2?'*':''),due:0}; notify(STAFF_BOX,u.name+' 提交了实人认证'); return commit(ok(u)); },
    signContract:function(u,kind){
      if(kind==='take'){ if(!u.phoneBound||!realOk(u)) return err('签署前需先绑定手机号、完成实人认证'); u.contract='signed'; }
      else { if(!u.phoneBound) return err('请先绑定手机号'); u.postContract='signed'; }
      ledger(u.id,0,(kind==='take'?'签署接单合同':'签署发单合同')); return commit(ok(u));
    },
    bindVoice:function(u,v){ if(!v) return err('请填写语音账号'); u.voice=String(v).slice(0,20); return commit(ok(u)); },
    recharge:function(u,amt){ amt=+amt; if(!(amt>0)) return err('请选择金额'); u.balance+=amt; ledger(u.id,amt,'充值（模拟）'); return commit(ok(u)); },
    payDeposit:function(u,amt){ amt=+amt; if(!(amt>0)) return err('请输入金额'); if(u.balance<amt) return err('余额不足，请先充值'); u.balance-=amt; u.deposit+=amt; ledger(u.id,-amt,'缴纳保证金'); return commit(ok(u)); },
    depositBack:function(u,amt){
      amt=+amt; if(!(amt>0)||amt>u.deposit) return err('金额不正确'); if(activeCount(u.id)>0) return err('有进行中的接单，暂不能转回');
      if(D().depositReqs.some(function(r){return r.userId===u.id&&r.status==='pending';})) return err('已有待审核的申请');
      D().depositReqs.push({id:uid('dr'),userId:u.id,amount:amt,status:'pending',t:now()}); notify(STAFF_BOX,u.name+' 申请保证金转回 '+money(amt)); return commit(ok());
    },
    addFile:function(u,kind,data){
      var f={id:uid('f'),ownerId:u.id,kind:kind,orderId:null,data:data,ph:FILEKIND[kind],hue:0,created:now()}; D().files.push(f);
      if(kind==='avatar'){ if(u.avatar){ var old=u.avatar; D().files=D().files.filter(function(x){return x.id!==old;}); } u.avatar=f.id; }
      else if(kind==='rank') u.rankFiles.push(f.id); else if(kind==='cert') u.certFiles.push(f.id);
      return commit(ok(f));
    },
    removeFile:function(u,fid){ var f=file(fid); if(!f||f.ownerId!==u.id) return err('无权删除'); u.rankFiles=u.rankFiles.filter(function(x){return x!==fid;}); u.certFiles=u.certFiles.filter(function(x){return x!==fid;}); D().files=D().files.filter(function(x){return x.id!==fid;}); return commit(ok()); },
    withdraw:function(u,amt){ amt=+amt; if(!u.phoneBound) return err('请先绑定手机号'); if(!(amt>=10)) return err('最低提现 ¥10'); if(amt>u.balance) return err('余额不足'); u.balance-=amt; ledger(u.id,-amt,'提现申请'); D().withdrawals.push({id:uid('w'),userId:u.id,amount:amt,status:'pending',t:now()}); notify(STAFF_BOX,u.name+' 申请提现 '+money(amt)); return commit(ok()); },
    /* 管理端 */
    audit:function(actor,id,pass,note){ var e=need(actor,'user.audit'); if(e) return e; var u=user(id); if(!u||u.real.status!=='pending') return err('没有待审核的认证'); u.real=pass?{status:'ok',name:u.real.name,due:now()+365*DAY}:{status:'none',name:'',due:0}; notify(u.id,pass?'实人认证已通过':'实人认证未通过：'+(note||'材料不清晰')); op(actor,(pass?'通过':'驳回')+' '+u.name+' 的实人认证'); return commit(ok(u)); },
    edit:function(actor,id,f){ var e=need(actor,'user.edit'); if(e) return e; var u=user(id); if(!u) return err('用户不存在'); if(f.level) u.level=f.level; if(f.tags&&f.tags.length) u.tags=f.tags; op(actor,'编辑用户 '+u.name+'：等级 '+LEVELS[u.level]+'，标签 '+u.tags.join('/')); return commit(ok(u)); },
    violate:function(actor,id,txt,fine){ var e=need(actor,'user.ban'); if(e) return e; var u=user(id); if(!txt) return err('请填写违规内容'); fine=Math.max(0,+fine||0); fine=Math.min(fine,u.deposit); u.vio.push({t:now(),txt:txt,fine:fine}); if(fine){ u.deposit-=fine; ledger(u.id,-fine,'违规扣保证金'); } notify(u.id,'违规记录：'+txt+(fine?'，扣保证金 '+money(fine):'')); op(actor,'记录 '+u.name+' 违规：'+txt); return commit(ok(u)); },
    ban:function(actor,id,on,reason){ var e=need(actor,'user.ban'); if(e) return e; var u=user(id); if(!u||u.kind!=='user') return err('用户不存在'); if(on&&activeCount(u.id)>0) return err('该用户有进行中的接单，请先改派'); u.status=on?'banned':'active'; if(on) u.online=false; op(actor,(on?'封禁 ':'解封 ')+u.name+(reason?'：'+reason:'')); return commit(ok(u)); },
    adjust:function(actor,id,delta,note){ var e=need(actor,'finance.balance'); if(e) return e; var u=user(id); delta=+delta; if(!delta) return err('请输入调整金额'); if(!note) return err('请填写原因'); if(u.balance+delta<0) return err('调整后余额不能为负'); u.balance+=delta; ledger(u.id,delta,'余额调整：'+note); notify(u.id,'平台调整余额 '+(delta>0?'+':'')+money(delta)+'：'+note); op(actor,'调整 '+u.name+' 余额 '+delta+'：'+note); return commit(ok(u)); }
  };

  /* ---------- 关系 ---------- */
  var relations={
    list:function(){ return D().relations.slice().sort(function(a,b){return b.created-a.created;}); },
    of:relOf,
    coop:function(b,h){ return D().orders.filter(function(o){return o.bossId===b&&o.hunterId===h&&FINISHED.indexOf(o.status)>=0;}).length; },
    set:function(actor,bossId,hunterId,type,note){
      if(isStaff(actor)){ var e=need(actor,'relation.edit'); if(e) return e; }
      else { if(actor.id!==bossId) return err('无权操作'); if(type==='exclusive') return err('专属关系需联系客服设置'); }
      if(bossId===hunterId) return err('不能和自己建立关系'); if(!REL[type]) return err('请选择关系类型');
      var r=relOf(bossId,hunterId);
      if(type==='blacklist'&&D().orders.some(function(o){return o.bossId===bossId&&o.hunterId===hunterId&&ACTIVE.indexOf(o.status)>=0;})) return err('你们之间还有进行中的订单');
      if(r){ r.type=type; r.note=note||r.note; } else { r={id:uid('r'),bossId:bossId,hunterId:hunterId,type:type,created:now(),note:note||''}; D().relations.push(r); }
      if(isStaff(actor)){ op(actor,'设置 '+name(bossId)+' → '+name(hunterId)+' 为'+REL[type].t); if(type==='exclusive') notify(hunterId,'你被设为 '+name(bossId)+' 的专属接单人'); }
      return commit(ok(r));
    },
    remove:function(actor,rid){
      var r=find(D().relations,rid); if(!r) return err('关系不存在');
      if(isStaff(actor)){ var e=need(actor,'relation.edit'); if(e) return e; op(actor,'解除 '+name(r.bossId)+' → '+name(r.hunterId)+' 的'+REL[r.type].t); }
      else if(actor.id!==r.bossId||r.type==='exclusive') return err('无权操作');
      D().relations=D().relations.filter(function(x){return x.id!==rid;}); return commit(ok());
    }
  };

  /* ---------- 拼单 ---------- */
  function sweep(){
    var s=S(), t=now(), changed=false;
    D().teams.forEach(function(x){
      if(x.status!=='open') return;
      var dl=x.firstApply?x.firstApply+s.teamAfterApply*HOUR:x.created+s.teamTTL*HOUR;
      if(t>=dl){ x.status='expired'; changed=true; notify(x.by,'拼单「'+x.title+'」'+(x.firstApply?'未在 '+s.teamAfterApply+' 小时内确认，':'满 '+s.teamTTL+' 小时无人申请，')+'已自动作废'); }
    });
    if(changed) Store.save();
  }
  var teams={
    sweep:sweep,
    deadline:function(x){ var s=S(); return x.firstApply?x.firstApply+s.teamAfterApply*HOUR:x.created+s.teamTTL*HOUR; },
    list:function(tab,u){ sweep(); var a=D().teams.slice().sort(function(a,b){return b.created-a.created;});
      if(tab==='open') return a.filter(function(x){return x.status==='open';});
      if(tab==='mine') return a.filter(function(x){return x.by===u.id;});
      if(tab==='applied') return a.filter(function(x){return x.apps.some(function(p){return p.uid===u.id;});});
      return a; },
    publish:function(u,f){
      var e=asUser(u); if(e) return e; if(u.deposit<S().depositMin) return err('发布拼单需保证金达到 '+money(S().depositMin)+'（当前 '+money(u.deposit)+'）');
      if(!f.title) return err('请填写标题'); if(!f.desc) return err('请填写描述');
      D().seq.team++; var x={id:'t'+D().seq.team,no:'PD'+D().seq.team,by:u.id,title:String(f.title).slice(0,24),desc:String(f.desc).slice(0,120),voice:f.voice||('voice.example/invite/'+D().seq.team),created:now(),firstApply:null,apps:[],status:'open',need:+f.need||2};
      D().teams.push(x); return commit(ok(x));
    },
    apply:function(u,id){
      var e=asUser(u); if(e) return e; sweep(); var x=team(id); if(!x||x.status!=='open') return err('该拼单已结束');
      if(x.by===u.id) return err('不能申请自己发布的拼单'); if(x.apps.some(function(p){return p.uid===u.id;})) return err('你已申请过');
      if(u.deposit<S().depositMin) return err('申请拼单需保证金达到 '+money(S().depositMin)+'（当前 '+money(u.deposit)+'）');
      x.apps.push({uid:u.id,t:now()}); if(!x.firstApply){ x.firstApply=now(); }
      notify(x.by,u.name+' 申请了你的拼单「'+x.title+'」，请在 '+S().teamAfterApply+' 小时内确认'); return commit(ok(x));
    },
    success:function(u,id){ var x=team(id); if(!x||x.by!==u.id) return err('无权操作'); if(x.status!=='open') return err('拼单已结束'); if(!x.apps.length) return err('还没有人申请'); x.status='success'; x.apps.forEach(function(p){ notify(p.uid,'拼单「'+x.title+'」已成功，可加入语音频道'); }); return commit(ok(x)); },
    close:function(actor,id){ var x=team(id); if(!x) return err('拼单不存在'); if(isStaff(actor)){ var e=need(actor,'team.manage'); if(e) return e; op(actor,'关闭拼单 '+x.no); } else if(x.by!==actor.id) return err('无权操作'); if(x.status!=='open') return err('拼单已结束'); x.status='closed'; return commit(ok(x)); }
  };

  /* ---------- 资金审核 ---------- */
  var finance={
    withdraw:function(actor,id,pass){ var e=need(actor,'finance.withdraw'); if(e) return e; var w=find(D().withdrawals,id); if(!w||w.status!=='pending') return err('申请已处理'); var u=user(w.userId);
      w.status=pass?'paid':'rejected'; w.handledBy=actor.name; if(!pass){ u.balance+=w.amount; ledger(u.id,w.amount,'提现驳回退回'); } notify(u.id,'提现 '+money(w.amount)+(pass?' 已打款（模拟）':' 被驳回，已退回余额')); op(actor,(pass?'通过':'驳回')+' '+u.name+' 提现 '+money(w.amount)); return commit(ok()); },
    deposit:function(actor,id,pass){ var e=need(actor,'finance.deposit'); if(e) return e; var r=find(D().depositReqs,id); if(!r||r.status!=='pending') return err('申请已处理'); var u=user(r.userId);
      if(pass){ if(u.deposit<r.amount) return err('保证金余额不足'); u.deposit-=r.amount; u.balance+=r.amount; ledger(u.id,r.amount,'保证金转回余额'); if(u.deposit<S().depositMin) u.online=false; }
      r.status=pass?'done':'rejected'; r.handledBy=actor.name; notify(u.id,'保证金转回 '+money(r.amount)+(pass?' 已到账':' 被驳回')); op(actor,(pass?'通过':'驳回')+' '+u.name+' 保证金转回'); return commit(ok()); }
  };

  /* ---------- 客服账号与权限（仅超级管理员） ---------- */
  var staff={
    list:function(){ return D().users.filter(function(u){return u.kind==='staff';}); },
    create:function(actor,f){ var e=need(actor,'staff.manage'); if(e) return e; if(!/^1\d{10}$/.test(f.phone||'')) return err('请输入 11 位手机号'); if(!f.name) return err('请填写名称'); if(D().users.some(function(x){return x.phone===f.phone;})) return err('该手机号已存在');
      var u={id:uid('c'),kind:'staff',phone:f.phone,pwd:f.pwd||'123456',name:f.name,avatar:null,status:'active',created:now(),staff:{role:'cs',perms:(f.perms||[]).filter(function(p){return p!=='staff.manage';})}};
      D().users.push(u); op(actor,'新增客服 '+u.name+'（'+u.staff.perms.length+' 项权限）'); return commit(ok(u)); },
    setPerms:function(actor,id,perms){ var e=need(actor,'staff.manage'); if(e) return e; var u=user(id); if(!u||!isStaff(u)||u.staff.role!=='cs') return err('只能修改客服权限');
      var before=u.staff.perms.slice(); u.staff.perms=perms.filter(function(p){return PERM_NAME[p]&&p!=='staff.manage';});
      var add=u.staff.perms.filter(function(p){return before.indexOf(p)<0;}).map(function(p){return PERM_NAME[p];}), del=before.filter(function(p){return u.staff.perms.indexOf(p)<0;}).map(function(p){return PERM_NAME[p];});
      op(actor,'修改 '+u.name+' 权限'+(add.length?'：+'+add.join('、'):'')+(del.length?'；-'+del.join('、'):'')); return commit(ok(u)); },
    setStatus:function(actor,id,on){ var e=need(actor,'staff.manage'); if(e) return e; var u=user(id); if(!u||!isStaff(u)||u.staff.role!=='cs') return err('只能停用客服账号'); u.status=on?'active':'disabled'; op(actor,(on?'启用':'停用')+'客服 '+u.name); return commit(ok(u)); },
    resetPwd:function(actor,id){ var e=need(actor,'staff.manage'); if(e) return e; var u=user(id); u.pwd='123456'; op(actor,'重置 '+u.name+' 密码'); return commit(ok(u)); }
  };

  var content={
    announce:function(actor,title,body,top){ var e=need(actor,'content.notice'); if(e) return e; if(!title) return err('请填写标题'); D().announcements.unshift({id:uid('a'),title:title,body:body||'',t:now(),top:!!top}); D().users.forEach(function(u){ if(u.kind==='user') notify(u.id,'📢 新公告：'+title,null,'notice'); }); op(actor,'发布公告：'+title); return commit(ok()); },
    removeAnn:function(actor,id){ var e=need(actor,'content.notice'); if(e) return e; D().announcements=D().announcements.filter(function(a){return a.id!==id;}); op(actor,'删除公告'); return commit(ok()); },
    activity:function(actor,f){ var e=need(actor,'content.notice'); if(e) return e; if(!f.title) return err('请填写活动名称'); D().activities.unshift({id:uid('ac'),title:f.title,desc:f.desc||'',reward:f.reward||'',start:now(),end:now()+(+f.days||7)*DAY,banner:!!f.banner}); op(actor,'发布活动：'+f.title); return commit(ok()); },
    board:function(){ return users.list().map(function(u){ var t=now()-14*DAY; return {u:u,v:D().orders.filter(function(o){return o.hunterId===u.id&&FINISHED.concat(['done']).indexOf(o.status)>=0&&o.created>=t;}).reduce(function(a,o){return a+o.price;},0)}; }).filter(function(x){return x.v>0;}).sort(function(a,b){return b.v-a.v;}); }
  };
  var settings={
    update:function(actor,p){
      var e=need(actor,'settings.edit'); if(e) return e; var s=S();
      if(!(p.depositMin>=0)) return err('保证金门槛不正确'); if(!(p.freePost>=0)) return err('免签单数不正确'); if(!(p.maxc>=1&&p.maxc<=10)) return err('接单上限 1-10');
      for(var i=0;i<p.tiers.length;i++){ if(!(p.tiers[i].rate>=0&&p.tiers[i].rate<=60)) return err('费率需在 0-60%'); }
      s.auto=!!p.auto; s.depositMin=p.depositMin; s.freePost=p.freePost|0; s.maxc=p.maxc|0; s.tiers=p.tiers; if(p.types) s.types=p.types; if(p.hotline) s.hotline=p.hotline;
      op(actor,'修改系统设置'); return commit(ok(s));
    }
  };
  var notices={
    list:function(actor){ var k=isStaff(actor)?STAFF_BOX:actor.id; return D().notices.filter(function(n){return n.userId===k;}).sort(function(a,b){return b.t-a.t;}); },
    unread:function(actor){ return this.list(actor).filter(function(n){return !n.read;}).length; },
    readAll:function(actor){ this.list(actor).forEach(function(n){n.read=true;}); return commit(ok()); },
    pop:function(actor){ if(!actor||isStaff(actor)) return null; var a=D().notices.filter(function(n){return n.userId===actor.id&&n.pop;}); if(!a.length) return null; a.forEach(function(n){n.pop=false;}); Store.save();
      if(actor.dnd) return null; var b=a.filter(function(n){return n.kind!=='accept'||actor.broadcast;}); return b.length?b[b.length-1]:null; }
  };
  function stats(){
    var os=D().orders, t0=new Date(); t0.setHours(0,0,0,0);
    var days=[]; for(var i=6;i>=0;i--){ var a=t0.getTime()-i*DAY; days.push({t:a,v:os.filter(function(o){return o.created>=a&&o.created<a+DAY&&o.status!=='cancel';}).reduce(function(s,o){return s+o.price;},0)}); }
    function c(st){ return os.filter(function(o){return o.status===st;}).length; }
    return {todayN:os.filter(function(o){return o.created>=t0.getTime();}).length,active:os.filter(function(o){return ACTIVE.indexOf(o.status)>=0;}).length,
      gmv:os.filter(function(o){return FINISHED.indexOf(o.status)>=0||o.status==='done';}).reduce(function(s,o){return s+o.price+extrasSum(o);},0),
      users:users.list().length,online:users.list().filter(function(u){return u.online&&u.status==='active';}).length,
      hall:c('hall'),cancelReq:c('cancelReq'),after:c('aftersale'),toSettle:c('done'),
      realPending:users.list().filter(function(u){return u.real.status==='pending';}).length,
      withdraws:D().withdrawals.filter(function(w){return w.status==='pending';}).length,deposits:D().depositReqs.filter(function(w){return w.status==='pending';}).length,
      days:days};
  }
  return {auth:auth,orders:orders,users:users,relations:relations,teams:teams,finance:finance,staff:staff,content:content,settings:settings,notices:notices,stats:stats,
    user:user,order:order,file:file,team:team,name:name,rating:rating,activeCount:activeCount,can:can,isStaff:isStaff,isSuper:isSuper,isBlack:isBlack,
    takeGate:takeGate,postGate:postGate,postedCount:postedCount,realState:realState,tierOf:tierOf,netOf:netOf,extrasSum:extrasSum,candidates:candidates,scoreOf:scoreOf};
})();
