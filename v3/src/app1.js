/* =====================================================================
 * app*.js —— 界面层（只调用 Api，不直接改数据）
 * ===================================================================== */
(function(){
'use strict';
var APP_NAME='洲行接单台';
var VER='v3.1';
var ui={entry:'user',loginMode:'pwd',tab:{},stack:[],q:{},f:{},draft:{},composing:false,focus:null,bp:''};
var me=null;
var TABS={
  user:[['hall','🎯','大厅'],['orders','📋','我的订单'],['msg','💬','消息'],['team','👥','组队'],['other','🧩','其他'],['me','👤','我的']],
  staff:[['dash','📊','看板','dash.view'],['orders','📦','订单','order.view'],['users','👥','用户','user.view'],['teams','🤝','拼单','team.manage'],['more','☰','更多']]
};
var TAB_TITLE={hall:'接单大厅',orders:'我的订单',msg:'消息',team:'拼单大厅',other:'其他',me:'我的',dash:'数据看板',users:'用户管理',teams:'拼单管理',more:'更多'};
var PAGE_TITLE={order:'订单详情',newOrder:'发布订单',user:'用户资料',wallet:'钱包',deposit:'我的保证金',rate:'我的费率',contract:'合同签署',real:'实人认证',ann:'公告中心',act:'活动中心',invite:'邀请码记录',rels:'我的关系',find:'找接单人',
  profile:'个人资料',settings2:'设置',after:'售后与取消申请',settle:'结算中心',withdraws:'提现审核',deposits:'保证金审核',rel:'用户关系',content:'公告与活动',settings:'系统设置',oplog:'操作日志',staffs:'客服账号与权限',staffEdit:'客服权限',notices:'消息通知',staffOrder:'代客录单'};

/* ---------------- 小工具 ---------------- */
function $(s,r){ return (r||document).querySelector(s); }
function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function p2(x){ return x<10?'0'+x:''+x; }
function fmt(t){ var d=new Date(t); return p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(d.getHours())+':'+p2(d.getMinutes()); }
function ago(t){ var s=(Date.now()-t)/1000; if(s<60) return '刚刚'; if(s<3600) return Math.floor(s/60)+' 分钟前'; if(s<86400) return Math.floor(s/3600)+' 小时前'; if(s<86400*30) return Math.floor(s/86400)+' 天前'; return fmt(t); }
function left(t){ var s=(t-Date.now())/1000; if(s<0) return '<span class="red">已超时</span>'; if(s<3600) return '<span class="amb">剩 '+Math.ceil(s/60)+' 分钟</span>'; if(s<86400) return '剩 '+Math.floor(s/3600)+' 小时'; return '剩 '+Math.floor(s/86400)+' 天'; }
function hms(ms){ ms=Math.max(0,ms); var s=Math.floor(ms/1000); return p2(Math.floor(s/3600))+':'+p2(Math.floor(s%3600/60))+':'+p2(s%60); }
function money(x){ x=Math.round((+x||0)*100)/100; return '¥'+(x%1?x.toFixed(2):String(x)); }
function money2(x){ return '¥'+(Math.round((+x||0)*100)/100).toFixed(2); }
function hash(s){ var h=0; for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return Math.abs(h); }
function localInput(t){ var d=new Date(t); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes()); }
function role(){ return me ? (Api.isStaff(me)?'staff':'user') : null; }
function bp(){ var w=window.innerWidth; return w>=1024?'desk':w>=768?'pad':'phone'; }
function isWide(){ return bp()!=='phone'; }
function can(p){ return Api.can(me,p); }
function D(){ return Store.db; }

function toast(msg,type){
  var box=$('#toast'), el=document.createElement('div');
  el.className='toast'+(type?' '+type:''); el.textContent=msg; box.appendChild(el);
  setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, type==='err'?2800:type==='pop'?3200:2000);
}
function loading(on){ $('#loading').innerHTML=on?'<div class="loading"><div class="spin"></div></div>':''; }
Store.onWarn(function(m){ toast(m,'warn'); });

/* ---------------- 图片 ---------------- */
function phSvg(label,hue){
  hue=hue||220;
  var s='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="hsl('+hue+',35%,93%)"/>'+
    '<path d="M36 170 L104 116 L152 148 L214 84 L286 138" fill="none" stroke="hsl('+hue+',55%,55%)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>'+
    '<circle cx="214" cy="84" r="9" fill="hsl('+hue+',55%,55%)"/>'+
    '<text x="160" y="214" text-anchor="middle" font-size="22" font-weight="600" fill="hsl('+hue+',30%,30%)" font-family="PingFang SC,Microsoft YaHei,sans-serif">'+esc(label)+'</text>'+
    '<text x="16" y="30" font-size="14" fill="hsl('+hue+',20%,50%)" font-family="PingFang SC,Microsoft YaHei,sans-serif">示例图</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
}
function fileSrc(f){ if(!f) return phSvg('已删除',0); if(f.data) return f.data; return phSvg(f.evicted?'已清理':f.ph,f.evicted?0:f.hue); }
function av(u,size,dot){
  size=size||40; var f=u&&u.avatar?Api.file(u.avatar):null, hue=hash(u?u.id:'x')%360;
  var inner=f?'<img src="'+fileSrc(f)+'" alt="">':esc((u&&u.name||'?').slice(0,1));
  return '<span class="av" style="width:'+size+'px;height:'+size+'px;font-size:'+Math.round(size*.42)+'px;background:hsl('+hue+',45%,60%)">'+inner+'</span>';
}
function gallery(fids,opt){
  opt=opt||{}; var fs=fids.map(function(id){return typeof id==='string'?Api.file(id):id;}).filter(Boolean);
  var h=fs.map(function(f){
    return '<div class="th" data-act="view" data-fid="'+f.id+'"><img src="'+fileSrc(f)+'" alt="" loading="lazy"><em>'+esc(f.ph||FILEKIND[f.kind])+' · '+ago(f.created)+'</em>'+
      (opt.del?'<button class="x" data-act="rmfile" data-fid="'+f.id+'" data-order="'+(opt.order||'')+'" aria-label="删除">✕</button>':'')+'</div>';
  }).join('');
  if(opt.up) h+='<label class="upl"><b>＋</b>'+esc(opt.upText||'上传图片')+'<input type="file" accept="image/*" data-up="'+opt.up+'" data-order="'+(opt.order||'')+'"></label>';
  if(!h) return '<div class="note">'+esc(opt.empty||'暂无图片')+'</div>';
  return '<div class="gal">'+h+'</div>';
}
function compressImage(file,maxSide,maxChars){
  return new Promise(function(resolve,reject){
    if(!file||!/^image\//.test(file.type||'image/')) return reject(new Error('请选择图片文件'));
    var fr=new FileReader();
    fr.onerror=function(){ reject(new Error('图片读取失败')); };
    fr.onload=function(){
      var img=new Image();
      img.onerror=function(){ reject(new Error('无法识别该图片格式（可截图后再上传）')); };
      img.onload=function(){
        var side=maxSide, q=0.72, out='';
        for(var round=0;round<6;round++){
          var s=Math.min(1,side/Math.max(img.width,img.height)), w=Math.max(1,Math.round(img.width*s)), h=Math.max(1,Math.round(img.height*s));
          var c=document.createElement('canvas'); c.width=w; c.height=h;
          var ctx=c.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h); ctx.drawImage(img,0,0,w,h);
          out=c.toDataURL('image/jpeg',q);
          if(out.length<=maxChars) return resolve(out);
          if(q>0.5) q-=0.12; else side=Math.round(side*0.75);
        }
        resolve(out);
      };
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
var STORAGE_SOFT_LIMIT=2400000;

/* ---------------- 弹层 ---------------- */
var sheetCb=null;
function sheet(o){
  var btns=o.ok===false?'<div class="btns"><button class="btn blk" data-act="sheet-cancel">关闭</button></div>':
    '<div class="btns"><button class="btn ghost" data-act="sheet-cancel">'+(o.cancel||'取消')+'</button><button class="btn '+(o.cls||'p')+'" data-act="sheet-ok">'+esc(o.ok||'确定')+'</button></div>';
  $('#modal').innerHTML='<div class="mask" data-act="sheet-mask"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h4>'+o.title+'</h4><div class="sheet-body">'+o.html+'</div>'+btns+'</div></div>';
  sheetCb=o.onOk||null;
}
function closeSheet(){ $('#modal').innerHTML=''; sheetCb=null; }
function confirmBox(title,msg,onOk,cls,okText){ sheet({title:title,html:'<p class="mut" style="margin:0 0 4px;line-height:1.7">'+msg+'</p>',ok:okText||'确定',cls:cls||'p',onOk:function(){ var r=onOk(); return r==='keep'?false:true; }}); }
function sv(name){ var el=$('#modal [name="'+name+'"]'); return el?String(el.value).trim():''; }
function checks(name,root){ return $$('[name="'+name+'"]:checked',root||$('#modal')).map(function(x){return x.value;}); }
function starsHtml(v){ var h='<div class="stars" data-val="'+v+'">'; for(var i=1;i<=5;i++) h+='<b data-act="star" data-v="'+i+'" class="'+(i<=v?'on':'')+'">★</b>'; return h+'</div>'; }
function starText(v){ v=Math.round(v); return '<span style="color:#f5a524">'+'★★★★★'.slice(0,v)+'</span><span style="color:#d9dce2">'+'★★★★★'.slice(0,5-v)+'</span>'; }
function run(r,msg){
  if(!r||!r.ok){ toast((r&&r.msg)||'操作失败','err'); return false; }
  if(msg) toast(msg); render(); return true;
}
/* ---------------- 导航 ---------------- */
function tabsFor(){ var r=role(); return TABS[r].filter(function(t){ if(t[3]&&!can(t[3])) return false; if(isWide()&&r==="staff"&&t[0]==="more") return false; return true; }); }
function curTab(){ var r=role(), ts=tabsFor(); if(!ui.tab[r]||!ts.some(function(t){return t[0]===ui.tab[r];})) ui.tab[r]=ts[0][0]; return ui.tab[r]; }
function go(page,id){ ui.stack.push({page:page,id:id}); render(); window.scrollTo(0,0); }
function back(){ ui.stack.pop(); render(); }
function setTab(t){ ui.tab[role()]=t; ui.stack=[]; render(); window.scrollTo(0,0); }
