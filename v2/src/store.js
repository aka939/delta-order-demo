/* =====================================================================
 * store.js —— 数据层（Store + Api）
 * 现在：数据存在浏览器 localStorage，不可用时退回内存。
 * 以后换真后端：保持 Api.xxx(...) 的函数名和返回格式 {ok, data|msg} 不变，
 * 把函数体改成 fetch('/api/...') 调服务器即可（届时改为 async）。
 * ===================================================================== */
var ST = {
  new:{t:'新建',c:'gray'}, hall:{t:'待抢单',c:'amber'}, assigned:{t:'待打手确认',c:'blue'},
  doing:{t:'进行中',c:'green'}, review:{t:'待验收',c:'purple'}, dispute:{t:'申诉中',c:'red'},
  done:{t:'已完成·待结算',c:'teal'}, settled:{t:'已结算',c:'dark'}, cancel:{t:'已取消',c:'gray'}
};
var FLOW = {
  new:['hall','assigned'], hall:['assigned','doing','cancel'], assigned:['doing','hall','assigned','cancel'],
  doing:['review','assigned','dispute','cancel'], review:['done','doing','dispute'],
  dispute:['doing','done','cancel'], done:['settled'], settled:[], cancel:[]
};
var ACTIVE = ['assigned','doing','review','dispute'];
var LEVELS = {1:'普通',2:'进阶',3:'高难'};
var SERVERS = ['手游·QQ区','手游·微信区','端游·QQ区','端游·微信区'];
var REL = {exclusive:{t:'专属',c:'acc'}, favorite:{t:'常用',c:'blue'}, blacklist:{t:'黑名单',c:'red'}};
var MODE = {assign:'老板指定', auto:'系统自动派单', hall:'大厅抢单', staff:'客服录单'};
var FILEKIND = {avatar:'头像', rank:'段位/战绩', cert:'资质材料', progress:'进度截图', proof:'完成凭证'};
var MIN=60000, HOUR=3600000, DAY=86400000;
var STAFF_ID = 'staff';
/* 客服权限（管理员拥有全部） */
var CS_PERMS = ['dashboard','order.view','order.create','order.reassign','user.view','relation.view','dispute.view'];
var PERM_NAME = {'order.settle':'结算','order.cancel':'取消订单','user.audit':'审核打手','user.ban':'封禁/解封','user.edit':'编辑打手资料',
  'relation.edit':'管理专属关系','dispute.resolve':'裁决申诉','withdraw.handle':'审核提现','settings':'系统设置','oplog':'操作日志','balance.adjust':'调整余额'};

var Store = (function(){
  var KEY='delta_v2_db', SKEY='delta_v2_session';
  var mem={}, persistOk=true, warnFn=function(){};
  var lsAvail=(function(){try{var k='__dlt2';window.localStorage.setItem(k,'1');window.localStorage.removeItem(k);return true;}catch(e){return false;}})();
  if(!lsAvail) persistOk=false;
  function rget(k){ if(Object.prototype.hasOwnProperty.call(mem,k)) return mem[k]; if(!lsAvail) return null; try{return window.localStorage.getItem(k);}catch(e){return null;} }
  function rset(k,v){ mem[k]=v; if(!lsAvail){persistOk=false;return false;} try{window.localStorage.setItem(k,v);return true;}catch(e){return false;} }
  var db=null;
  function load(){
    try{ var s=rget(KEY); if(s){ var d=JSON.parse(s); if(d&&d.version===2&&d.users){db=d;return;} } }catch(e){}
    db=seed(); save();
  }
  function save(){
    var s=JSON.stringify(db);
    if(rset(KEY,s)){ if(lsAvail) persistOk=true; return; }
    if(!lsAvail) return;
    /* 容量不足：先清理最早的订单截图，再清理资料图 */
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

  /* ---------------- 示例数据 ---------------- */
  function seed(){
    var n=Date.now(), d={version:2,seq:200,users:[],orders:[],files:[],relations:[],disputes:[],withdrawals:[],ledger:[],notices:[],oplogs:[],
      settings:{commission:20,maxc:3,auto:true,
        types:[{name:'护航',base:120,desc:'烽火地带护送撤离'},{name:'跑刀',base:60,desc:'低配快速局，按局计'},{name:'摸金',base:150,desc:'目标带出价值'},{name:'排位上分',base:100,desc:'全面战场段位'},{name:'陪玩教学',base:50,desc:'按小时陪练指导'}],
        levelMul:{1:1,2:1.5,3:2.2}}};
    function U(id,role,phone,name,extra){ var u={id:id,role:role,phone:phone,pwd:'123456',name:name,avatar:null,status:'active',created:n-30*DAY}; for(var k in extra)u[k]=extra[k]; d.users.push(u); return u; }
    function H(o){ return {level:o.level,tags:o.tags,online:!!o.online,deposit:o.dep||0,rs:o.rs||0,rc:o.rc||0,rank:o.rank||'',bio:o.bio||'',cert:o.cert||'approved',balance:o.bal||0,last:n-(o.idle||5)*HOUR,violations:o.vio||[]}; }
    U('a1','admin','13800000001','超级管理员');
    U('c1','cs','13800000002','客服·小美');
    U('c2','cs','13800000003','客服·阿杰');
    U('h1','hunter','13900000001','夜鹰',{h:H({level:3,tags:['护航','摸金','排位上分'],online:1,dep:500,rs:235,rc:48,rank:'烽火地带 巅峰 · 全面战场 统帅',bio:'主玩突击位，零号大坝/航天基地熟图，带撤离稳。',bal:860,idle:3})});
    U('h2','hunter','13900000002','老K',{h:H({level:2,tags:['跑刀','摸金','护航'],online:1,dep:300,rs:188,rc:40,rank:'烽火地带 钻石Ⅰ',bio:'跑刀速度快，日均 20 局。',bal:420,idle:5})});
    U('h3','hunter','13900000003','小北',{h:H({level:1,tags:['跑刀','陪玩教学'],online:1,dep:100,rs:92,rc:20,rank:'全面战场 少校',bio:'耐心教学，新手友好。',bal:150,idle:8})});
    U('h4','hunter','13900000004','阿七',{h:H({level:3,tags:['排位上分','护航'],online:0,dep:500,rs:144,rc:30,rank:'全面战场 统帅 · 前 500',bio:'晚上 8 点后在线。',bal:600,idle:30})});
    U('h5','hunter','13900000005','Mochi',{h:H({level:2,tags:['陪玩教学','排位上分','摸金'],online:1,dep:200,rs:63,rc:14,rank:'全面战场 上校',bio:'女生陪玩，语音甜。',bal:210,idle:12})});
    U('h6','hunter','13900000006','新人小王',{status:'pending',h:H({level:1,tags:['跑刀'],online:0,dep:0,rank:'烽火地带 铂金Ⅱ',bio:'刚注册，求带。',cert:'pending'})});
    U('h7','hunter','13900000007','黑桃',{status:'banned',h:H({level:2,tags:['护航','跑刀'],online:0,dep:100,rs:70,rc:20,rank:'烽火地带 钻石Ⅲ',bal:0,vio:[{t:n-4*DAY,txt:'私下加老板微信交易',fine:200},{t:n-2*DAY,txt:'代打中途挂机，被老板投诉',fine:0}]})});
    U('h8','hunter','13900000008','柚子',{h:H({level:2,tags:['摸金','陪玩教学'],online:1,dep:200,rs:44,rc:10,rank:'烽火地带 钻石Ⅱ',bio:'摸金路线规划强。',bal:96,idle:2})});
    U('b1','boss','13700000001','张老板',{b:{balance:1200,spent:2680}});
    U('b2','boss','13700000002','林先生',{b:{balance:300,spent:860}});
    U('b3','boss','13700000003','Cathy',{b:{balance:80,spent:320}});
    U('b4','boss','13700000004','王总',{b:{balance:5000,spent:8800}});
    U('b5','boss','13700000005','小周',{b:{balance:0,spent:0}});
    var fid=0;
    function F(owner,kind,label,hue,orderId,t){ var f={id:'f'+(++fid),ownerId:owner,kind:kind,orderId:orderId||null,data:null,ph:label,hue:hue,created:t||n-DAY,note:''}; d.files.push(f); return f.id; }
    ['h1','h2','h4','h5','h8'].forEach(function(h,i){ F(h,'rank','段位截图',[90,200,30,300,160][i]); F(h,'rank','战绩截图',[120,220,10,330,180][i]); F(h,'cert','实名认证',40); });
    F('h6','rank','段位截图',60); F('h6','cert','身份证明',40); F('h6','cert','手持证件',20);
    function R(b,h,type,daysAgo,note){ d.relations.push({id:'r'+(d.relations.length+1),bossId:b,hunterId:h,type:type,created:n-daysAgo*DAY,note:note||''}); }
    R('b1','h1','exclusive',20,'张老板长期护航'); R('b1','h2','favorite',12); R('b1','h7','blacklist',4,'私下交易');
    R('b2','h1','favorite',9); R('b2','h4','favorite',6); R('b3','h3','favorite',8); R('b3','h5','favorite',3);
    R('b4','h4','exclusive',25,'王总上分专属'); R('b4','h8','favorite',5); R('b4','h3','blacklist',2,'教学态度差');
    var seq=100, nm={}; d.users.forEach(function(u){nm[u.id]=u.name;});
    function L(t,who,txt){ return {t:t,who:who,txt:txt}; }
    function O(p){
      seq++;
      var o={id:'o'+seq,no:'DL'+ymd(n)+seq,bossId:'b1',type:'护航',server:SERVERS[0],uid:'示例玩家'+seq,login:'扫码登录',target:'',price:120,level:1,
        deadline:n+DAY,note:'',status:'hall',hunterId:null,progress:0,logs:[],files:[],created:n-HOUR,updated:n-HOUR,mode:'auto',payMethod:'balance',
        rejected:[],dispatchInfo:null,rating:0,comment:'',settledAt:0,net:0,source:'老板发单',disputeId:null};
      for(var k in p)o[k]=p[k];
      d.orders.push(o); return o;
    }
    var hist=[['h1','b1','护航',180,3,5,'稳，撤离很顺'],['h2','b2','跑刀',80,6,4,'速度可以'],['h3','b3','陪玩教学',60,5,5,'讲得很细'],['h1','b4','排位上分',260,4,5,'带飞'],
      ['h4','b4','排位上分',300,2,5,'专属就是靠谱'],['h5','b3','陪玩教学',50,1,4,'声音好听'],['h2','b1','摸金',150,1,5,'带出 260 万'],['h8','b4','摸金',150,2,4,'路线好']];
    hist.forEach(function(x){
      var t=n-x[4]*DAY-3*HOUR, net=Math.round(x[3]*0.8*100)/100;
      var o=O({type:x[2],hunterId:x[0],bossId:x[1],price:x[3],level:x[3]>=250?3:(x[3]>=120?2:1),status:'settled',progress:100,created:t,updated:t+6*HOUR,settledAt:t+6*HOUR,net:net,rating:x[5],comment:x[6],
        target:x[2]==='跑刀'?'跑刀 6 局':(x[2]==='陪玩教学'?'教学 2 小时':(x[2]==='摸金'?'带出 200 万':(x[2]==='护航'?'零号大坝撤离 3 次':'上一个大段'))),mode:'auto',
        logs:[L(t,nm[x[1]],'发布订单，余额支付 ¥'+x[3]),L(t+MIN,'系统','自动派单给 '+nm[x[0]]),L(t+20*MIN,nm[x[0]],'接受订单'),L(t+5*HOUR,nm[x[0]],'提交完成'),L(t+5.5*HOUR,nm[x[1]],'验收通过并评价 '+x[5]+' 星'),L(t+6*HOUR,'超级管理员','结算：打手实得 ¥'+net)]});
      o.files.push(F(x[0],'proof','结算截图',[90,200,160][seq%3],o.id,t+5*HOUR));
    });
    var o;
    o=O({type:'排位上分',hunterId:'h1',bossId:'b2',price:260,level:3,status:'done',progress:100,created:n-20*HOUR,target:'全面战场 统帅冲前 500',rating:5,comment:'非常满意',mode:'assign',
      logs:[L(n-20*HOUR,'林先生','发布订单，指定打手 夜鹰'),L(n-19.8*HOUR,'夜鹰','接受订单'),L(n-3*HOUR,'夜鹰','提交完成'),L(n-HOUR,'林先生','确认完成并评价 5 星')]});
    o.files.push(F('h1','progress','进度 50%',100,o.id,n-10*HOUR),F('h1','proof','段位截图',140,o.id,n-3*HOUR));
    o=O({type:'摸金',hunterId:'h2',bossId:'b1',price:150,level:2,status:'review',progress:100,created:n-10*HOUR,target:'烽火地带摸金，目标带出 200 万',mode:'auto',
      dispatchInfo:{hunter:'老K',total:78.5,cands:3,parts:[['评分 4.7',32.9],['负载 0/3',25],['等级匹配',15],['空闲 5h',2.5],['常用打手',8]]},
      logs:[L(n-10*HOUR,'张老板','发布订单，系统自动派单'),L(n-10*HOUR+MIN,'系统','自动派单给 老K（78.5 分）'),L(n-9*HOUR,'老K','接受订单'),L(n-5*HOUR,'老K','进度 60%：已带出 120 万'),L(n-30*MIN,'老K','提交完成：总计带出 215 万')]});
    o.files.push(F('h2','progress','带出 120 万',200,o.id,n-5*HOUR),F('h2','proof','仓库截图',210,o.id,n-30*MIN));
    o=O({type:'护航',hunterId:'h1',bossId:'b1',price:180,level:3,status:'doing',progress:60,created:n-5*HOUR,target:'烽火地带 · 航天基地 撤离 2 次',mode:'assign',
      logs:[L(n-5*HOUR,'张老板','发布订单，指定专属打手 夜鹰'),L(n-4.9*HOUR,'夜鹰','接受订单'),L(n-HOUR,'夜鹰','进度 60%：已成功撤离 1 次')]});
    o.files.push(F('h1','progress','撤离 1 次',95,o.id,n-HOUR));
    o=O({type:'跑刀',hunterId:'h3',bossId:'b3',price:60,level:1,status:'doing',progress:30,created:n-3*HOUR,target:'跑刀 4 局',mode:'hall',
      logs:[L(n-3*HOUR,'Cathy','发布订单，放入大厅'),L(n-2*HOUR,'小北','抢单成功'),L(n-40*MIN,'小北','进度 30%：完成 1 局')]});
    o=O({type:'陪玩教学',hunterId:'h5',bossId:'b3',price:50,level:1,status:'assigned',created:n-20*MIN,target:'新手教学 1 小时',mode:'auto',
      dispatchInfo:{hunter:'Mochi',total:74.1,cands:3,parts:[['评分 4.5',31.5],['负载 0/3',25],['等级匹配',7.5],['空闲 12h',2.1],['常用打手',8]]},
      logs:[L(n-20*MIN,'Cathy','发布订单，系统自动派单'),L(n-19*MIN,'系统','自动派单给 Mochi（74.1 分），等待确认')]});
    o=O({type:'护航',hunterId:'h4',bossId:'b2',price:180,level:2,status:'dispute',progress:40,created:n-26*HOUR,target:'零号大坝 撤离 3 次',mode:'assign',disputeId:'d1',
      logs:[L(n-26*HOUR,'林先生','发布订单，指定打手 阿七'),L(n-25*HOUR,'阿七','接受订单'),L(n-20*HOUR,'阿七','进度 40%'),L(n-2*HOUR,'林先生','发起申诉：进度停了 18 小时，联系不上打手')]});
    d.disputes.push({id:'d1',orderId:o.id,by:'b2',reason:'进度停了 18 小时，联系不上打手',status:'open',created:n-2*HOUR,resolution:'',resolvedAt:0});
    O({type:'摸金',bossId:'b4',price:330,level:3,status:'hall',created:n-40*MIN,target:'摸金 · 高难：目标带出 500 万',mode:'auto',
      logs:[L(n-40*MIN,'王总','发布订单，系统自动派单'),L(n-39*MIN,'系统','没有符合条件的在线打手，已放入大厅')]});
    O({type:'排位上分',bossId:'b1',price:150,level:2,status:'hall',created:n-15*MIN,target:'全面战场 上分 2 小时',mode:'hall',logs:[L(n-15*MIN,'张老板','发布订单，放入大厅')]});
    O({type:'跑刀',bossId:'b2',price:60,level:1,status:'hall',created:n-8*MIN,target:'跑刀 5 局，每局带出≥30 万',mode:'staff',source:'客服录单',payMethod:'offline',logs:[L(n-8*MIN,'客服·小美','代录订单（线下已收款），放入大厅')]});
    O({type:'陪玩教学',bossId:'b5',price:50,level:1,status:'cancel',created:n-2*DAY,target:'教学 1 小时',mode:'hall',logs:[L(n-2*DAY,'小周','发布订单'),L(n-2*DAY+HOUR,'小周','取消订单，退款 ¥50')]});
    d.seq=seq+1;
    d.withdrawals.push({id:'w1',hunterId:'h1',amount:300,status:'pending',created:n-3*HOUR,handledAt:0});
    d.withdrawals.push({id:'w2',hunterId:'h2',amount:200,status:'paid',created:n-3*DAY,handledAt:n-3*DAY+2*HOUR});
    d.ledger.push({id:'l1',userId:'h1',amount:-300,type:'提现申请',t:n-3*HOUR,orderId:null});
    d.ledger.push({id:'l2',userId:'b1',amount:1000,type:'充值',t:n-5*DAY,orderId:null});
    d.ledger.push({id:'l3',userId:'b1',amount:-150,type:'下单支付',t:n-10*HOUR,orderId:null});
    function N(u,txt,t,orderId){ d.notices.push({id:'n'+(d.notices.length+1),userId:u,txt:txt,t:t,read:false,orderId:orderId||null}); }
    N('h5','系统派单：陪玩教学 · 新手教学 1 小时，请尽快确认',n-19*MIN,'o'+(seq-5));
    N('b1','老K 已提交完成「烽火地带摸金」，请验收',n-30*MIN,'o'+(seq-8));
    N('h1','管理员已为你绑定专属老板：张老板',n-20*DAY);
    N(STAFF_ID,'新打手「新人小王」提交了注册资料，待审核',n-6*HOUR);
    N(STAFF_ID,'林先生对订单发起申诉',n-2*HOUR,'o'+(seq-4));
    N(STAFF_ID,'夜鹰申请提现 ¥300',n-3*HOUR);
    d.oplogs.push({t:n-20*DAY,who:'超级管理员',txt:'绑定专属关系：张老板 ↔ 夜鹰'});
    d.oplogs.push({t:n-4*DAY,who:'超级管理员',txt:'封禁打手 黑桃：私下加老板微信交易，罚款 ¥200'});
    d.oplogs.push({t:n-3*DAY,who:'超级管理员',txt:'通过提现：老K ¥200'});
    return d;
  }
  function ymd(t){ var x=new Date(t); return x.getFullYear()+('0'+(x.getMonth()+1)).slice(-2)+('0'+x.getDate()).slice(-2); }

  load();
  return {
    get db(){return db;}, save:save, reset:reset, usage:usage, ymd:ymd,
    get persistOk(){return persistOk;}, onWarn:function(f){warnFn=f;},
    getSession:getSession, setSession:setSession
  };
})();

/* =====================================================================
 * Api：所有读写都走这里。每个函数返回 {ok:true,data} 或 {ok:false,msg}
 * ===================================================================== */
var Api = (function(){
  function D(){ return Store.db; }
  function now(){ return Date.now(); }
  function ok(x){ return {ok:true,data:x}; }
  function err(m){ return {ok:false,msg:m}; }
  function uid(p){ return p+now().toString(36)+Math.random().toString(36).slice(2,6); }
  function user(id){ var a=D().users; for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return null; }
  function order(id){ var a=D().orders; for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return null; }
  function file(id){ var a=D().files; for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return null; }
  function isStaff(u){ return u&&(u.role==='admin'||u.role==='cs'); }
  function can(u,p){ if(!u) return false; if(u.role==='admin') return true; if(u.role==='cs') return CS_PERMS.indexOf(p)>=0; return false; }
  function need(u,p){ return can(u,p)?null:err('需要管理员权限：'+(PERM_NAME[p]||p)); }
  function name(id){ var u=user(id); return u?u.name:'—'; }
  function rating(h){ return h&&h.h&&h.h.rc ? h.h.rs/h.h.rc : 0; }
  function activeCount(hid){ return D().orders.filter(function(o){return o.hunterId===hid&&ACTIVE.indexOf(o.status)>=0;}).length; }
  function relOf(b,h){ var a=D().relations; for(var i=0;i<a.length;i++) if(a[i].bossId===b&&a[i].hunterId===h) return a[i]; return null; }
  function isBlack(b,h){ var r=relOf(b,h); return !!(r&&r.type==='blacklist'); }
  function coop(b,h){ return D().orders.filter(function(o){return o.bossId===b&&o.hunterId===h&&(o.status==='settled'||o.status==='done');}).length; }
  function log(o,who,txt){ o.logs.push({t:now(),who:who,txt:txt}); o.updated=now(); }
  function notify(u,txt,orderId){ D().notices.push({id:uid('n'),userId:u,txt:txt,t:now(),read:false,orderId:orderId||null}); }
  function op(actor,txt){ D().oplogs.push({t:now(),who:actor?actor.name:'系统',txt:txt}); }
  function ledger(u,amt,type,orderId){ D().ledger.push({id:uid('l'),userId:u,amount:amt,type:type,t:now(),orderId:orderId||null}); }
  function move(o,to,who,txt){
    if(!FLOW[o.status]||FLOW[o.status].indexOf(to)<0) return err('状态不允许：'+ST[o.status].t+' → '+ST[to].t);
    o.status=to; log(o,who,txt); return ok(o);
  }
  function commit(r){ if(r&&r.ok) Store.save(); return r; }
  function money(x){ return '¥'+(Math.round(x*100)/100); }
  function hunterOk(h){ return h&&h.role==='hunter'&&h.status==='active'; }

  /* ---------- 派单引擎 ---------- */
  function scoreOf(h,o){
    var s=D().settings, r=rating(h)||4, ac=activeCount(h.id), diff=h.h.level-o.level;
    var idleH=Math.min(24,(now()-h.h.last)/HOUR);
    var rel=relOf(o.bossId,h.id), relS=rel?(rel.type==='exclusive'?15:(rel.type==='favorite'?8:0)):0;
    var parts=[['评分 '+r.toFixed(1), r/5*35],['负载 '+ac+'/'+s.maxc,(s.maxc-ac)/s.maxc*25],['等级'+(diff===0?'匹配':'高 '+diff+' 级'),diff===0?15:(diff===1?7.5:3)],['空闲 '+Math.round(idleH)+'h',idleH/24*10]];
    if(relS) parts.push([REL[rel.type].t+'打手',relS]);
    var total=0; parts.forEach(function(p){p[1]=Math.round(p[1]*10)/10; total+=p[1];});
    return {total:Math.round(total*10)/10,parts:parts};
  }
  function candidates(o){
    var s=D().settings;
    return D().users.filter(function(h){
      return hunterOk(h)&&h.h.online&&h.h.tags.indexOf(o.type)>=0&&h.h.level>=o.level&&activeCount(h.id)<s.maxc&&
        o.rejected.indexOf(h.id)<0&&!isBlack(o.bossId,h.id);
    });
  }
  function autoDispatch(o){
    if(!D().settings.auto){ if(o.status!=='hall') move(o,'hall','系统','自动派单已关闭，订单进入大厅'); return; }
    var cs=candidates(o);
    if(!cs.length){
      var why='没有符合条件的在线打手（需在线、有「'+o.type+'」标签、等级≥'+LEVELS[o.level]+'、未满单、未被拉黑），已放入大厅';
      o.hunterId=null; o.dispatchInfo=null;
      if(o.status==='hall') log(o,'系统','重新派单：'+why); else move(o,'hall','系统',why);
      return;
    }
    var best=null;
    cs.forEach(function(h){ var s=scoreOf(h,o); if(!best||s.total>best.s.total) best={h:h,s:s}; });
    o.hunterId=best.h.id; best.h.h.last=now();
    o.dispatchInfo={hunter:best.h.name,total:best.s.total,parts:best.s.parts,cands:cs.length};
    move(o,'assigned','系统','自动派单给 '+best.h.name+'（'+best.s.total+' 分，候选 '+cs.length+' 人），等待确认');
    notify(best.h.id,'系统派单：'+o.type+' · '+o.target+'，请尽快确认',o.id);
  }

  /* ---------- 账号 ---------- */
  var codes={};
  var auth={
    sendCode:function(phone){ if(!/^1\d{10}$/.test(phone)) return err('请输入 11 位手机号'); var c=String(Math.floor(100000+Math.random()*900000)); codes[phone]=c; return ok(c); },
    login:function(entry,phone,secret,mode){
      phone=(phone||'').trim(); secret=(secret||'').trim();
      if(!/^1\d{10}$/.test(phone)) return err('请输入 11 位手机号');
      var u=D().users.filter(function(x){return x.phone===phone;})[0];
      if(!u) return err('账号不存在，请先注册');
      var roleOk = entry==='staff' ? isStaff(u) : u.role===entry;
      if(!roleOk) return err('该账号不是'+({staff:'管理端',hunter:'打手',boss:'老板'}[entry])+'账号，请切换入口');
      if(mode==='code'){ if(!secret||codes[phone]!==secret) return err('验证码错误'); delete codes[phone]; }
      else if(u.pwd!==secret) return err('密码错误');
      if(u.status==='banned') return err('账号已被封禁，请联系客服');
      Store.setSession({userId:u.id,t:now()});
      return ok(u);
    },
    register:function(role,f){
      if(role!=='hunter'&&role!=='boss') return err('只有打手和老板可以自助注册');
      if(!/^1\d{10}$/.test(f.phone||'')) return err('请输入 11 位手机号');
      if(D().users.some(function(x){return x.phone===f.phone;})) return err('手机号已注册');
      if(!f.name||f.name.length>12) return err('昵称 1-12 个字');
      if(D().users.some(function(x){return x.name===f.name;})) return err('昵称已被使用');
      if(!f.pwd||f.pwd.length<6) return err('密码至少 6 位');
      var u={id:uid(role==='hunter'?'h':'b'),role:role,phone:f.phone,pwd:f.pwd,name:f.name,avatar:null,status:'active',created:now()};
      if(role==='hunter'){
        if(!f.tags||!f.tags.length) return err('至少选择一个擅长类型');
        u.status='pending';
        u.h={level:1,tags:f.tags,online:false,deposit:0,rs:0,rc:0,rank:f.rank||'',bio:'',cert:'none',balance:0,last:0,violations:[]};
        notify(STAFF_ID,'新打手「'+u.name+'」注册，待审核');
      } else u.b={balance:0,spent:0};
      D().users.push(u); Store.setSession({userId:u.id,t:now()});
      return commit(ok(u));
    },
    me:function(){ var s=Store.getSession(); if(!s) return null; var u=user(s.userId); if(!u||u.status==='banned'){ Store.setSession(null); return null; } return u; },
    logout:function(){ Store.setSession(null); return ok(); }
  };

  /* ---------- 订单 ---------- */
  var orders={
    visible:function(actor){
      return D().orders.filter(function(o){
        if(isStaff(actor)) return o.status!=='new';
        if(actor.role==='boss') return o.bossId===actor.id;
        if(actor.role==='hunter') return o.hunterId===actor.id || (o.status==='hall'&&!isBlack(o.bossId,actor.id));
        return false;
      }).sort(function(a,b){return b.created-a.created;});
    },
    canSee:function(actor,o){
      if(!o) return false; if(isStaff(actor)) return true;
      if(actor.role==='boss') return o.bossId===actor.id;
      return o.hunterId===actor.id || (o.status==='hall'&&!isBlack(o.bossId,actor.id));
    },
    suggestPrice:function(type,level){ var s=D().settings, t=s.types.filter(function(x){return x.name===type;})[0]; return t?Math.round(t.base*(s.levelMul[level]||1)):0; },
    create:function(actor,f){
      var s=D().settings, bossId;
      if(!s.types.some(function(t){return t.name===f.type;})) return err('请选择需求类型');
      if(!f.uid) return err('请填写游戏昵称/UID');
      if(!f.target) return err('请填写目标/需求');
      if(!(f.price>0)) return err('请填写价格');
      if(!(f.deadline>now())) return err('截止时间需晚于现在');
      if(actor.role==='boss'){ bossId=actor.id; if(actor.b.balance<f.price) return err('余额不足（当前 '+money(actor.b.balance)+'），请先充值'); }
      else if(isStaff(actor)){ var e=need(actor,'order.create'); if(e) return e; bossId=f.bossId; if(!user(bossId)) return err('请选择老板'); }
      else return err('打手不能发单');
      var mode=isStaff(actor)&&f.mode!=='assign'&&f.mode!=='auto'&&f.mode!=='hall'?'hall':f.mode;
      var hunter=null;
      if(mode==='assign'){
        hunter=user(f.hunterId);
        if(!hunterOk(hunter)) return err('请选择可接单的打手');
        if(isBlack(bossId,hunter.id)) return err('该打手在老板的黑名单中');
        if(activeCount(hunter.id)>=s.maxc) return err(hunter.name+' 已满单（'+s.maxc+'），请换人或交给系统派单');
      }
      var d=D(), o={id:'o'+d.seq,no:'DL'+Store.ymd(now())+d.seq,bossId:bossId,type:f.type,server:f.server,uid:f.uid,login:f.login,target:f.target,price:Math.round(f.price*100)/100,
        level:f.level,deadline:f.deadline,note:f.note||'',status:'new',hunterId:null,progress:0,logs:[],files:[],created:now(),updated:now(),mode:isStaff(actor)?'staff':mode,
        payMethod:actor.role==='boss'?'balance':'offline',rejected:[],dispatchInfo:null,rating:0,comment:'',settledAt:0,net:0,source:isStaff(actor)?'客服录单':'老板发单',disputeId:null};
      d.seq++;
      if(actor.role==='boss'){ actor.b.balance-=o.price; actor.b.spent+=o.price; ledger(actor.id,-o.price,'下单支付',o.id); }
      log(o,actor.name,(isStaff(actor)?'代录订单（线下已收款）':'发布订单，余额支付 '+money(o.price))+'，派单方式：'+MODE[mode]);
      d.orders.unshift(o);
      if(mode==='assign'){ o.hunterId=hunter.id; hunter.h.last=now(); move(o,'assigned','系统','指定派单给 '+hunter.name+'，等待确认'); notify(hunter.id,name(bossId)+' 指定你接单：'+o.type+' · '+o.target,o.id); }
      else if(mode==='auto') autoDispatch(o);
      else move(o,'hall','系统','放入接单大厅');
      if(isStaff(actor)) op(actor,'代录订单 '+o.no+'（'+name(bossId)+'）');
      return commit(ok(o));
    },
    accept:function(actor,id){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='assigned') return err('无法接单');
      var r=move(o,'doing',actor.name,'接受订单，开始服务'); if(!r.ok) return r;
      notify(o.bossId,actor.name+' 已接单：'+o.type+' · '+o.target,o.id); return commit(r);
    },
    refuse:function(actor,id,reason){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='assigned') return err('无法拒单');
      o.rejected.push(actor.id); o.hunterId=null; o.dispatchInfo=null;
      log(o,actor.name,'拒绝订单'+(reason?'：'+reason:''));
      notify(o.bossId,actor.name+' 拒绝了订单「'+o.target+'」，系统将重新派单',o.id);
      autoDispatch(o); return commit(ok(o));
    },
    grabCheck:function(actor,o){
      var s=D().settings;
      if(actor.status!=='active') return '账号未通过审核';
      if(!actor.h.online) return '请先上线';
      if(actor.h.tags.indexOf(o.type)<0) return '缺少「'+o.type+'」标签';
      if(actor.h.level<o.level) return '等级不足（需'+LEVELS[o.level]+'）';
      if(activeCount(actor.id)>=s.maxc) return '已满单 '+s.maxc+'/'+s.maxc;
      if(isBlack(o.bossId,actor.id)) return '无法接该老板的单';
      return '';
    },
    grab:function(actor,id){
      var o=order(id); if(!o||o.status!=='hall') return err('订单已被抢走');
      var why=this.grabCheck(actor,o); if(why) return err(why);
      o.hunterId=actor.id; actor.h.last=now();
      var r=move(o,'doing',actor.name,'抢单成功，开始服务'); if(!r.ok) return r;
      notify(o.bossId,actor.name+' 抢到了你的订单：'+o.target,o.id); return commit(r);
    },
    progress:function(actor,id,pct,note){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='doing') return err('当前不能更新进度');
      pct=Math.max(o.progress,Math.min(95,pct|0));
      if(pct===o.progress&&!note) return err('请调整进度或填写说明');
      o.progress=pct; log(o,actor.name,'进度 '+pct+'%'+(note?'：'+note:''));
      notify(o.bossId,actor.name+' 更新进度 '+pct+'%：'+o.target,o.id); return commit(ok(o));
    },
    attach:function(actor,id,kind,data){
      var o=order(id); if(!o||o.hunterId!==actor.id||['doing','review','dispute'].indexOf(o.status)<0) return err('当前不能上传');
      if(kind!=='progress'&&kind!=='proof') return err('类型错误');
      var f={id:uid('f'),ownerId:actor.id,kind:kind,orderId:o.id,data:data,ph:FILEKIND[kind],hue:120,created:now(),note:''};
      D().files.push(f); o.files.push(f.id);
      log(o,actor.name,'上传了'+FILEKIND[kind]);
      notify(o.bossId,actor.name+' 上传了'+FILEKIND[kind]+'：'+o.target,o.id); return commit(ok(f));
    },
    removeFile:function(actor,id,fid){
      var o=order(id), f=file(fid); if(!o||!f||f.ownerId!==actor.id||o.status==='settled'||o.status==='done') return err('不能删除');
      o.files=o.files.filter(function(x){return x!==fid;}); D().files=D().files.filter(function(x){return x.id!==fid;});
      log(o,actor.name,'删除了一张'+FILEKIND[f.kind]); return commit(ok());
    },
    submit:function(actor,id,note){
      var o=order(id); if(!o||o.hunterId!==actor.id||o.status!=='doing') return err('当前不能提交');
      var proofs=o.files.map(file).filter(function(f){return f&&f.kind==='proof';});
      if(!proofs.length) return err('请先上传至少 1 张完成凭证截图');
      if(!note) return err('请填写完成说明');
      o.progress=100; var r=move(o,'review',actor.name,'提交完成：'+note); if(!r.ok) return r;
      notify(o.bossId,actor.name+' 已提交完成「'+o.target+'」，请验收',o.id); return commit(r);
    },
    confirm:function(actor,id){
      var o=order(id); if(!o||o.bossId!==actor.id) return err('无权操作');
      var r=move(o,'done',actor.name,'验收通过，确认完成'); if(!r.ok) return r;
      notify(o.hunterId,actor.name+' 已确认完成「'+o.target+'」，等待结算',o.id);
      notify(STAFF_ID,'订单 '+o.no+' 已完成，待结算',o.id); return commit(r);
    },
    rework:function(actor,id,reason){
      var o=order(id); if(!o||o.bossId!==actor.id||o.status!=='review') return err('无权操作');
      if(!reason) return err('请填写退回原因');
      var r=move(o,'doing',actor.name,'验收不通过，退回：'+reason); if(!r.ok) return r;
      o.progress=Math.min(o.progress,90); notify(o.hunterId,actor.name+' 退回了订单：'+reason,o.id); return commit(r);
    },
    rate:function(actor,id,stars,text){
      var o=order(id); if(!o||o.bossId!==actor.id||['done','settled'].indexOf(o.status)<0||o.rating) return err('不能评价');
      stars=Math.max(1,Math.min(5,stars|0)); o.rating=stars; o.comment=text||'';
      var h=user(o.hunterId); if(h){ h.h.rs+=stars; h.h.rc+=1; notify(h.id,actor.name+' 给了你 '+stars+' 星评价'+(text?'：'+text:''),o.id); }
      log(o,actor.name,'评价 '+stars+' 星'+(text?'：'+text:'')); return commit(ok(o));
    },
    cancel:function(actor,id,reason){
      var o=order(id); if(!o) return err('订单不存在');
      if(actor.role==='boss'){ if(o.bossId!==actor.id) return err('无权操作'); if(['hall','assigned'].indexOf(o.status)<0) return err('打手已开始服务，请走申诉'); }
      else { var e=need(actor,'order.cancel'); if(e) return e; }
      var r=move(o,'cancel',actor.name,'取消订单'+(reason?'：'+reason:'')); if(!r.ok) return r;
      refund(o); if(o.hunterId) notify(o.hunterId,'订单「'+o.target+'」已取消',o.id);
      if(isStaff(actor)) op(actor,'取消订单 '+o.no); return commit(r);
    },
    reassign:function(actor,id,hid){
      var e=need(actor,'order.reassign'); if(e) return e;
      var o=order(id), h=user(hid); if(!o) return err('订单不存在');
      if(!hunterOk(h)) return err('打手不可用');
      if(isBlack(o.bossId,hid)) return err(h.name+' 在该老板黑名单中');
      if(o.hunterId===hid&&o.status!=='hall') return err('已经是该打手');
      var old=o.hunterId; o.hunterId=hid; o.dispatchInfo=null; h.h.last=now();
      var r=move(o,'assigned',actor.name,(old?'改派：'+name(old)+' → ':'手动指派给 ')+h.name); if(!r.ok){ o.hunterId=old; return r; }
      if(old) notify(old,'订单「'+o.target+'」已被客服改派',o.id);
      notify(hid,'客服指派订单给你：'+o.type+' · '+o.target,o.id); op(actor,'改派订单 '+o.no+' 给 '+h.name); return commit(r);
    },
    redispatch:function(actor,id){
      var e=need(actor,'order.reassign'); if(e) return e;
      var o=order(id); if(!o||o.status!=='hall') return err('只有待抢单订单可以重新派单');
      o.rejected=[]; autoDispatch(o); return commit(ok(o));
    },
    settle:function(actor,id){
      var e=need(actor,'order.settle'); if(e) return e;
      var o=order(id); if(!o) return err('订单不存在');
      var net=Math.round(o.price*(100-D().settings.commission))/100;
      var r=move(o,'settled',actor.name,'结算：打手实得 '+money(net)+'（抽成 '+D().settings.commission+'%）'); if(!r.ok) return r;
      o.net=net; o.settledAt=now(); var h=user(o.hunterId); if(h){ h.h.balance+=net; ledger(h.id,net,'订单结算',o.id); notify(h.id,'订单「'+o.target+'」已结算 '+money(net),o.id); }
      op(actor,'结算订单 '+o.no+'，打手 '+name(o.hunterId)+' 实得 '+money(net)); return commit(r);
    },
    openDispute:function(actor,id,reason){
      var o=order(id); if(!o) return err('订单不存在');
      if(!(o.bossId===actor.id||o.hunterId===actor.id)) return err('无权操作');
      if(!reason) return err('请填写申诉原因');
      var r=move(o,'dispute',actor.name,'发起申诉：'+reason); if(!r.ok) return r;
      var d={id:uid('d'),orderId:o.id,by:actor.id,reason:reason,status:'open',created:now(),resolution:'',resolvedAt:0};
      D().disputes.push(d); o.disputeId=d.id;
      notify(STAFF_ID,actor.name+' 对订单 '+o.no+' 发起申诉',o.id);
      notify(actor.id===o.bossId?o.hunterId:o.bossId,actor.name+' 发起了申诉：'+reason,o.id); return commit(r);
    },
    resolve:function(actor,did,decision,note){
      var e=need(actor,'dispute.resolve'); if(e) return e;
      var d=D().disputes.filter(function(x){return x.id===did;})[0]; if(!d||d.status!=='open') return err('申诉不存在或已处理');
      var o=order(d.orderId), map={continue:['doing','裁决：继续服务'],complete:['done','裁决：判定完成'],refund:['cancel','裁决：取消订单并退款']};
      if(!map[decision]) return err('请选择裁决结果');
      var r=move(o,map[decision][0],actor.name,map[decision][1]+(note?'（'+note+'）':'')); if(!r.ok) return r;
      if(decision==='refund') refund(o);
      d.status='resolved'; d.resolution=map[decision][1]+(note?'：'+note:''); d.resolvedAt=now();
      notify(o.bossId,'申诉已处理：'+d.resolution,o.id); if(o.hunterId) notify(o.hunterId,'申诉已处理：'+d.resolution,o.id);
      op(actor,'处理申诉 '+o.no+'：'+d.resolution); return commit(r);
    }
  };
  function refund(o){ if(o.payMethod==='balance'){ var b=user(o.bossId); if(b){ b.b.balance+=o.price; b.b.spent-=o.price; ledger(b.id,o.price,'订单退款',o.id); notify(b.id,'订单「'+o.target+'」已退款 '+money(o.price),o.id);} } }

  /* ---------- 打手 ---------- */
  var hunters={
    list:function(){ return D().users.filter(function(u){return u.role==='hunter';}); },
    setOnline:function(actor,on){ if(actor.role!=='hunter') return err('仅打手'); if(on&&actor.status!=='active') return err('审核通过后才能上线'); actor.h.online=!!on; return commit(ok(actor)); },
    updateProfile:function(actor,f){
      if(actor.role!=='hunter') return err('仅打手');
      if(!f.name||f.name.length>12) return err('昵称 1-12 个字');
      if(D().users.some(function(x){return x.name===f.name&&x.id!==actor.id;})) return err('昵称已被使用');
      if(!f.tags||!f.tags.length) return err('至少选择一个擅长类型');
      actor.name=f.name; actor.h.rank=f.rank||''; actor.h.bio=f.bio||''; actor.h.tags=f.tags; return commit(ok(actor));
    },
    addFile:function(actor,kind,data){
      if(['avatar','rank','cert'].indexOf(kind)<0) return err('类型错误');
      if(kind!=='avatar'&&actor.role!=='hunter') return err('仅打手');
      var mine=D().files.filter(function(f){return f.ownerId===actor.id&&f.kind===kind;});
      if(kind!=='avatar'&&mine.length>=6) return err('最多上传 6 张，请先删除旧图');
      var f={id:uid('f'),ownerId:actor.id,kind:kind,orderId:null,data:data,ph:FILEKIND[kind],hue:120,created:now(),note:''};
      if(kind==='avatar'){ D().files=D().files.filter(function(x){return x.id!==actor.avatar;}); actor.avatar=f.id; }
      if(kind==='cert'&&actor.h.cert==='approved') actor.h.cert='none';
      D().files.push(f); return commit(ok(f));
    },
    removeFile:function(actor,fid){
      var f=file(fid); if(!f||f.ownerId!==actor.id||f.orderId) return err('不能删除');
      D().files=D().files.filter(function(x){return x.id!==fid;}); if(actor.avatar===fid) actor.avatar=null; return commit(ok());
    },
    submitCert:function(actor){
      if(actor.role!=='hunter') return err('仅打手');
      var n=D().files.filter(function(f){return f.ownerId===actor.id&&f.kind==='cert';}).length;
      if(!n) return err('请先上传资质材料');
      actor.h.cert='pending'; notify(STAFF_ID,actor.name+' 提交了资质材料，待审核'); return commit(ok(actor));
    },
    audit:function(actor,hid,pass,note){
      var e=need(actor,'user.audit'); if(e) return e;
      var h=user(hid); if(!h||h.role!=='hunter') return err('打手不存在');
      if(pass){ if(h.status==='pending') h.status='active'; h.h.cert='approved'; }
      else { h.h.cert='rejected'; }
      notify(h.id,pass?'恭喜，你的打手资料已审核通过，可以上线接单':'资料审核未通过：'+(note||'请补充材料'));
      op(actor,(pass?'审核通过':'驳回')+'打手 '+h.name+(note?'：'+note:'')); return commit(ok(h));
    },
    edit:function(actor,hid,f){
      var e=need(actor,'user.edit'); if(e) return e;
      var h=user(hid); if(!h) return err('打手不存在');
      var ch=[];
      if(f.level&&f.level!==h.h.level){ ch.push('等级 '+LEVELS[h.h.level]+'→'+LEVELS[f.level]); h.h.level=f.level; }
      if(f.tags){ if(!f.tags.length) return err('至少保留一个标签'); if(f.tags.join()!==h.h.tags.join()){ ch.push('标签 '+f.tags.join('/')); h.h.tags=f.tags; } }
      if(f.deposit!=null&&f.deposit!==h.h.deposit){ if(f.deposit<0) return err('押金不能为负'); ch.push('押金 '+money(h.h.deposit)+'→'+money(f.deposit)); h.h.deposit=f.deposit; }
      if(!ch.length) return err('没有修改');
      op(actor,'修改打手 '+h.name+'：'+ch.join('，')); return commit(ok(h));
    },
    violate:function(actor,hid,txt,fine){
      var e=need(actor,'user.edit'); if(e) return e;
      var h=user(hid); if(!h) return err('打手不存在'); if(!txt) return err('请填写违规内容');
      fine=Math.max(0,fine||0); var real=Math.min(fine,h.h.deposit); h.h.deposit-=real;
      h.h.violations.push({t:now(),txt:txt,fine:real});
      notify(h.id,'违规记录：'+txt+(real?'，从押金扣除 '+money(real):''));
      op(actor,'记录违规 '+h.name+'：'+txt+(real?'，罚款 '+money(real):'')); return commit(ok(h));
    },
    ban:function(actor,uid2,on,reason){
      var e=need(actor,'user.ban'); if(e) return e;
      var u=user(uid2); if(!u||isStaff(u)) return err('用户不存在');
      if(on){
        if(u.role==='hunter'&&activeCount(u.id)) return err('该打手还有 '+activeCount(u.id)+' 个进行中订单，请先改派');
        u.status='banned'; if(u.h) u.h.online=false; op(actor,'封禁 '+u.name+(reason?'：'+reason:''));
      } else { u.status='active'; op(actor,'解封 '+u.name); notify(u.id,'你的账号已解封'); }
      return commit(ok(u));
    }
  };

  /* ---------- 老板 ---------- */
  var bosses={
    list:function(){ return D().users.filter(function(u){return u.role==='boss';}); },
    vip:function(b){ var s=b.b.spent; return s>=5000?['钻石','teal']:s>=2000?['黄金','amb']:s>=500?['白银','blue']:['普通','gray']; },
    recharge:function(actor,amt){ if(actor.role!=='boss') return err('仅老板'); amt=+amt; if(!(amt>0&&amt<=50000)) return err('金额不正确'); actor.b.balance+=amt; ledger(actor.id,amt,'充值（模拟）'); return commit(ok(actor)); },
    adjust:function(actor,bid,delta,note){
      var e=need(actor,'balance.adjust'); if(e) return e;
      var b=user(bid); if(!b||b.role!=='boss') return err('老板不存在'); delta=+delta; if(!delta) return err('请输入金额');
      if(b.b.balance+delta<0) return err('余额不能为负');
      b.b.balance+=delta; ledger(b.id,delta,'管理员调整'+(note?'：'+note:'')); notify(b.id,'管理员调整余额 '+(delta>0?'+':'')+money(delta));
      op(actor,'调整 '+b.name+' 余额 '+(delta>0?'+':'')+delta+(note?'（'+note+'）':'')); return commit(ok(b));
    }
  };

  /* ---------- 关系 ---------- */
  var relations={
    list:function(){ return D().relations.slice().sort(function(a,b){return b.created-a.created;}); },
    of:relOf, coop:coop,
    set:function(actor,bossId,hunterId,type,note){
      if(!REL[type]) return err('关系类型错误');
      if(actor.role==='boss'){ if(bossId!==actor.id) return err('无权操作'); if(type==='exclusive') return err('专属打手需联系客服绑定'); }
      else if(isStaff(actor)){ var e=need(actor,'relation.edit'); if(e) return e; }
      else return err('无权操作');
      var b=user(bossId), h=user(hunterId); if(!b||b.role!=='boss'||!h||h.role!=='hunter') return err('请选择老板和打手');
      var r=relOf(bossId,hunterId);
      if(r&&r.type==='exclusive'&&actor.role==='boss') return err('专属关系需联系客服修改');
      if(r){ if(r.type===type) return err('已经是'+REL[type].t); r.type=type; r.created=now(); r.note=note||r.note; }
      else { r={id:uid('r'),bossId:bossId,hunterId:hunterId,type:type,created:now(),note:note||''}; D().relations.push(r); }
      if(type==='exclusive'){ notify(hunterId,'管理员为你绑定了专属老板：'+b.name); notify(bossId,'已为你绑定专属打手：'+h.name); }
      if(isStaff(actor)) op(actor,'设置关系：'+b.name+' ↔ '+h.name+' = '+REL[type].t+(note?'（'+note+'）':''));
      return commit(ok(r));
    },
    remove:function(actor,rid){
      var r=D().relations.filter(function(x){return x.id===rid;})[0]; if(!r) return err('关系不存在');
      if(actor.role==='boss'){ if(r.bossId!==actor.id) return err('无权操作'); if(r.type==='exclusive') return err('专属关系需联系客服解绑'); }
      else { var e=need(actor,'relation.edit'); if(e) return e; }
      D().relations=D().relations.filter(function(x){return x.id!==rid;});
      if(isStaff(actor)) op(actor,'解除关系：'+name(r.bossId)+' ↔ '+name(r.hunterId)+'（'+REL[r.type].t+'）');
      return commit(ok());
    }
  };

  /* ---------- 提现 ---------- */
  var withdraw={
    request:function(actor,amt){
      if(actor.role!=='hunter') return err('仅打手'); amt=Math.round(+amt*100)/100;
      if(!(amt>=10)) return err('最低提现 ¥10'); if(amt>actor.h.balance) return err('超过可提现余额');
      actor.h.balance-=amt; D().withdrawals.push({id:uid('w'),hunterId:actor.id,amount:amt,status:'pending',created:now(),handledAt:0});
      ledger(actor.id,-amt,'提现申请'); notify(STAFF_ID,actor.name+' 申请提现 '+money(amt)); return commit(ok());
    },
    handle:function(actor,wid,pass){
      var e=need(actor,'withdraw.handle'); if(e) return e;
      var w=D().withdrawals.filter(function(x){return x.id===wid;})[0]; if(!w||w.status!=='pending') return err('已处理');
      var h=user(w.hunterId); w.status=pass?'paid':'rejected'; w.handledAt=now();
      if(!pass&&h){ h.h.balance+=w.amount; ledger(h.id,w.amount,'提现驳回退回'); }
      if(h) notify(h.id,pass?'提现 '+money(w.amount)+' 已打款（模拟）':'提现 '+money(w.amount)+' 被驳回，已退回余额');
      op(actor,(pass?'通过':'驳回')+'提现：'+name(w.hunterId)+' '+money(w.amount)); return commit(ok(w));
    }
  };

  /* ---------- 设置/消息/统计 ---------- */
  var settings={
    update:function(actor,p){
      var e=need(actor,'settings'); if(e) return e; var s=D().settings;
      if(p.commission!=null){ if(!(p.commission>=0&&p.commission<=60)) return err('抽成 0-60%'); s.commission=p.commission; }
      if(p.maxc!=null){ if(!(p.maxc>=1&&p.maxc<=10)) return err('接单上限 1-10'); s.maxc=p.maxc|0; }
      if(p.auto!=null) s.auto=!!p.auto;
      if(p.types){ for(var i=0;i<p.types.length;i++){ if(!p.types[i].name||!(p.types[i].base>0)) return err('类型名称和基础价不能为空'); } s.types=p.types; }
      op(actor,'修改系统设置'); return commit(ok(s));
    }
  };
  var notices={
    list:function(actor){ var k=isStaff(actor)?STAFF_ID:actor.id; return D().notices.filter(function(n){return n.userId===k;}).sort(function(a,b){return b.t-a.t;}); },
    unread:function(actor){ return this.list(actor).filter(function(n){return !n.read;}).length; },
    readAll:function(actor){ this.list(actor).forEach(function(n){n.read=true;}); return commit(ok()); }
  };
  function stats(){
    var os=D().orders.filter(function(o){return o.status!=='new';}), today=Store.ymd(now());
    var paid=os.filter(function(o){return o.status!=='cancel';});
    var days=[]; for(var i=6;i>=0;i--){ var t=now()-i*DAY; days.push({k:Store.ymd(t),l:(new Date(t).getMonth()+1)+'/'+new Date(t).getDate(),v:0}); }
    paid.forEach(function(o){ days.forEach(function(d){ if(Store.ymd(o.created)===d.k) d.v+=o.price; }); });
    return {
      todayN:os.filter(function(o){return Store.ymd(o.created)===today;}).length,
      gmv:paid.reduce(function(s,o){return s+o.price;},0),
      fee:os.filter(function(o){return o.status==='settled';}).reduce(function(s,o){return s+(o.price-o.net);},0),
      byStatus:Object.keys(ST).filter(function(k){return k!=='new';}).map(function(k){return [k,os.filter(function(o){return o.status===k;}).length];}),
      days:days,
      pendingHunters:D().users.filter(function(u){return u.role==='hunter'&&(u.status==='pending'||u.h.cert==='pending');}).length,
      disputes:D().disputes.filter(function(d){return d.status==='open';}).length,
      withdraws:D().withdrawals.filter(function(w){return w.status==='pending';}).length,
      toSettle:os.filter(function(o){return o.status==='done';}).length,
      hall:os.filter(function(o){return o.status==='hall';}).length,
      active:os.filter(function(o){return ACTIVE.indexOf(o.status)>=0;}).length,
      online:D().users.filter(function(u){return u.role==='hunter'&&u.status==='active'&&u.h.online;}).length,
      hunters:D().users.filter(function(u){return u.role==='hunter'&&u.status==='active';}).length
    };
  }
  return {auth:auth,orders:orders,hunters:hunters,bosses:bosses,relations:relations,withdraw:withdraw,settings:settings,notices:notices,stats:stats,
    user:user,order:order,file:file,name:name,rating:rating,activeCount:activeCount,can:can,isStaff:isStaff,isBlack:isBlack,scoreOf:scoreOf};
})();
