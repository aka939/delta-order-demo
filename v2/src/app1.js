/* =====================================================================
 * app.js —— 界面层（只调用 Api，不直接改数据）
 * ===================================================================== */
(function(){
'use strict';
var ui={entry:'staff',loginMode:'pwd',tab:{},stack:[],q:{},f:{},draft:{},composing:false,focus:null};
var me=null;
var TABS={
  staff:[['dash','📊','看板'],['orders','📦','订单'],['users','👥','用户'],['rel','🔗','关系'],['more','☰','更多']],
  hunter:[['hall','🎯','大厅'],['mine','📋','我的单'],['msg','🔔','消息'],['earn','💰','收益'],['me','👤','我的']],
  boss:[['post','➕','发单'],['orders','📦','订单'],['hunters','🎮','打手'],['msg','🔔','消息'],['me','👑','我的']]
};
var TAB_TITLE={dash:'数据看板',orders:'订单',users:'用户管理',rel:'关系管理',more:'更多',hall:'接单大厅',mine:'我的订单',msg:'消息',earn:'收益与提现',me:'我的',post:'发布订单',hunters:'打手'};
var PAGE_TITLE={order:'订单详情',hunter:'打手资料',boss:'老板资料',disputes:'申诉处理',settle:'结算中心',withdraws:'提现审核',settings:'系统设置',oplog:'操作日志',notices:'消息通知',newOrder:'代录订单'};

/* ---------------- 小工具 ---------------- */
function $(s,r){ return (r||document).querySelector(s); }
function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function p2(x){ return x<10?'0'+x:''+x; }
function fmt(t){ var d=new Date(t); return p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(d.getHours())+':'+p2(d.getMinutes()); }
function ago(t){ var s=(Date.now()-t)/1000; if(s<60) return '刚刚'; if(s<3600) return Math.floor(s/60)+' 分钟前'; if(s<86400) return Math.floor(s/3600)+' 小时前'; if(s<86400*30) return Math.floor(s/86400)+' 天前'; return fmt(t); }
function left(t){ var s=(t-Date.now())/1000; if(s<0) return '<span style="color:var(--red)">已超时</span>'; if(s<3600) return '<span style="color:var(--amb)">剩 '+Math.ceil(s/60)+' 分钟</span>'; if(s<86400) return '剩 '+Math.floor(s/3600)+' 小时'; return '剩 '+Math.floor(s/86400)+' 天'; }
function money(x){ x=Math.round((+x||0)*100)/100; return '¥'+(x%1?x.toFixed(2):String(x)); }
function hash(s){ var h=0; for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return Math.abs(h); }
function localInput(t){ var d=new Date(t); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes()); }
function role(){ return me ? (Api.isStaff(me)?'staff':me.role) : null; }
function D(){ return Store.db; }
function maskName(n){ n=String(n||''); return n.length<=1?n+'*':n.slice(0,1)+'**'; }

function toast(msg,type){
  var box=$('#toast'), el=document.createElement('div');
  el.className='toast'+(type?' '+type:''); el.textContent=msg; box.appendChild(el);
  setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, type==='err'?2800:2000);
}
function loading(on){ $('#loading').innerHTML=on?'<div class="loading"><div class="spin"></div></div>':''; }
Store.onWarn(function(m){ toast(m,'warn'); });

/* ---------------- 图片 ---------------- */
function phSvg(label,hue){
  hue=hue||120; var g='';
  for(var i=1;i<8;i++) g+='<line x1="'+(i*40)+'" y1="0" x2="'+(i*40)+'" y2="240"/>';
  for(var j=1;j<6;j++) g+='<line x1="0" y1="'+(j*40)+'" x2="320" y2="'+(j*40)+'"/>';
  var s='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl('+hue+',45%,24%)"/><stop offset="1" stop-color="hsl('+((hue+50)%360)+',40%,10%)"/></linearGradient></defs>'+
    '<rect width="320" height="240" fill="url(#g)"/><g stroke="rgba(255,255,255,.07)">'+g+'</g>'+
    '<path d="M36 168 L104 112 L152 146 L214 78 L286 136" fill="none" stroke="hsl('+hue+',80%,62%)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>'+
    '<circle cx="214" cy="78" r="9" fill="hsl('+hue+',80%,62%)"/>'+
    '<text x="160" y="214" text-anchor="middle" font-size="24" font-weight="700" fill="#eef5ef" font-family="PingFang SC,Microsoft YaHei,sans-serif">'+esc(label)+'</text>'+
    '<text x="18" y="32" font-size="15" fill="rgba(255,255,255,.55)" font-family="PingFang SC,Microsoft YaHei,sans-serif">示例图</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
}
function fileSrc(f){ if(!f) return phSvg('已删除',0); if(f.data) return f.data; return phSvg(f.evicted?'已清理':f.ph,f.evicted?0:f.hue); }
function av(u,size,dot){
  size=size||40; var f=u&&u.avatar?Api.file(u.avatar):null, hue=hash(u?u.id:'x')%360;
  var inner=f?'<img src="'+fileSrc(f)+'" alt="">':esc((u&&u.name||'?').slice(0,1));
  return '<span class="av" style="width:'+size+'px;height:'+size+'px;font-size:'+Math.round(size*.42)+'px;background:hsl('+hue+',55%,62%)">'+inner+
    (dot&&u&&u.h&&u.h.online&&u.status==='active'?'<i class="on-dot"></i>':'')+'</span>';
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
/* 读取图片 → canvas 压缩 → dataURL（控制体积，避免撑爆 localStorage） */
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
          var ctx=c.getContext('2d'); ctx.fillStyle='#111'; ctx.fillRect(0,0,w,h); ctx.drawImage(img,0,0,w,h);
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
var STORAGE_SOFT_LIMIT=2400000; /* 约 2.4M 字符，给不同浏览器留余量 */

/* ---------------- 弹层 ---------------- */
var sheetCb=null;
function sheet(o){
  var btns=o.ok===false?'<div class="btns"><button class="btn blk" data-act="sheet-cancel">关闭</button></div>':
    '<div class="btns"><button class="btn ghost" data-act="sheet-cancel">'+(o.cancel||'取消')+'</button><button class="btn '+(o.cls||'p')+'" data-act="sheet-ok">'+esc(o.ok||'确定')+'</button></div>';
  $('#modal').innerHTML='<div class="mask" data-act="sheet-mask"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h4>'+o.title+'</h4><div class="sheet-body">'+o.html+'</div>'+btns+'</div></div>';
  sheetCb=o.onOk||null;
  var first=$('#modal .sheet-body input:not([type=hidden]):not([type=radio]):not([type=checkbox]), #modal .sheet-body textarea');
  if(first&&o.focus!==false&&window.innerWidth>600) setTimeout(function(){first.focus();},50);
}
function closeSheet(){ $('#modal').innerHTML=''; sheetCb=null; }
function confirmBox(title,msg,onOk,cls,okText){ sheet({title:title,html:'<p class="mut" style="margin:0 0 4px;line-height:1.7">'+msg+'</p>',ok:okText||'确定',cls:cls||'p',onOk:function(){ return onOk(); }}); }
function sv(name){ var el=$('#modal [name="'+name+'"]'); return el?String(el.value).trim():''; }
function checks(name,root){ return $$('[name="'+name+'"]:checked',root||$('#modal')).map(function(x){return x.value;}); }
function starsHtml(v){ var h='<div class="stars" data-val="'+v+'">'; for(var i=1;i<=5;i++) h+='<b data-act="star" data-v="'+i+'" class="'+(i<=v?'on':'')+'">★</b>'; return h+'</div>'; }
function starText(v){ v=Math.round(v); return '<span style="color:var(--amb)">'+'★★★★★'.slice(0,v)+'</span><span style="color:#3a443f">'+'★★★★★'.slice(0,5-v)+'</span>'; }

/* 执行一次 Api 调用：失败提示，成功提示并刷新 */
function run(r,msg){
  if(!r||!r.ok){ toast((r&&r.msg)||'操作失败','err'); return false; }
  if(msg) toast(msg); render(); return true;
}

/* ---------------- 导航 ---------------- */
function curTab(){ var r=role(); if(!ui.tab[r]) ui.tab[r]=TABS[r][0][0]; return ui.tab[r]; }
function go(page,id){ ui.stack.push({page:page,id:id}); render(); window.scrollTo(0,0); }
function back(){ ui.stack.pop(); render(); }
function setTab(t){ ui.tab[role()]=t; ui.stack=[]; render(); window.scrollTo(0,0); }
