/* Calendario de Buscaflor: UNA sola fuente para la app de Equipo y para el PDF.
   Para cambiar una fecha se toca solo CAL_DATOS; la pestaña y el PDF salen de aquí.
   Este repositorio es público: aquí solo fechas, nunca importes de venta. */
(function(root){
'use strict';
var CAL_DATOS = {
  anio: 2027,
  // Festivos nacionales, a título informativo: que sea festivo no quiere decir que Buscaflor cierre
  nacional: {'01-01':'Año Nuevo','01-06':'Reyes','03-26':'Viernes Santo','05-01':'Día del Trabajo','08-15':'Asunción','10-12':'Fiesta Nacional','11-01':'Todos los Santos','12-06':'Constitución','12-08':'Inmaculada','12-25':'Navidad'},
  // Festivos de Andalucía (BOJA 84, 5-5-2026) y locales (BOJA 210, 29-10-2026): Sevilla, Alcalá de Guadaíra (la nave) y Chipiona (reparto de los lunes)
  local: {'02-15':'local de Chipiona','03-01':'Día de Andalucía','03-25':'Jueves Santo','04-14':'Miércoles de Feria (Sevilla)','05-27':'Corpus (Sevilla)','06-04':'local de Alcalá','08-16':'Asunción (traslado)','09-08':'local de Chipiona','09-21':'local de Alcalá'},
  // Campañas: solo las fechas; qué días se trabaja se decide más adelante
  campanas: [
    {nombre:'San Valentín', dias:['02-13','02-14'], texto:'domingo 14-2, con reparto el sábado 13-2 solo en Sevilla'},
    {nombre:'Semana Santa', dias:['03-21','03-22','03-23','03-24','03-25','03-26','03-27','03-28'], texto:'21 al 28-3'},
    {nombre:'Día de la Madre', dias:['05-02'], texto:'domingo 2-5'},
    {nombre:'Todos los Santos', dias:['11-01'], texto:'lunes 1-11'}
  ],
  // Días fuertes de venta ('MM-DD'), en rojo
  fuertes: ['02-03','02-05','02-08','02-09','02-10','02-11','03-12','03-15','03-19','04-30','09-07','09-14','10-05','10-14','10-15','10-18','10-19','10-20','10-21','10-22','10-25','10-26','10-27','10-28','10-29'],
  // Los jueves y viernes (llega la flor) no pueden estar de vacaciones los dos a la vez
  repartidores: ['juan','alvaro']
};
var MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
var LETRAS=['L','M','X','J','V','S','D'];
var INFO='solo para saber cuáles son, no quiere decir que se cierre';
function p2(n){ return (n<10?'0':'')+n; }
function dow(a,m,d){ return (new Date(Date.UTC(a,m-1,d)).getUTCDay()+6)%7; }          // lunes = 0
function diasMes(a,m){ return new Date(Date.UTC(a,m,0)).getUTCDate(); }
function corta(iso){ return (+iso.slice(8,10))+'-'+(+iso.slice(5,7)); }
function rango(v){ return v.startDate===v.endDate ? corta(v.startDate) : corta(v.startDate)+' al '+corta(v.endDate); }
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return '&#'+c.charCodeAt(0)+';'; }); }

function infoDia(m,d){
  var k=p2(m)+'-'+p2(d), w=dow(CAL_DATOS.anio,m,d);
  var c=CAL_DATOS.campanas.filter(function(x){ return x.dias.indexOf(k)>=0; })[0];
  return { iso:CAL_DATOS.anio+'-'+k, flor:w===3||w===4, finde:w>4, nac:CAL_DATOS.nacional[k]||'', loc:CAL_DATOS.local[k]||'', camp:c?c.nombre:'', fuerte:CAL_DATOS.fuertes.indexOf(k)>=0 };
}
// Vacaciones pedidas o aprobadas que tocan el año. Nunca lleva las notas ni los motivos.
function vacaciones(vac, equipo){
  var a=String(CAL_DATOS.anio), ini=a+'-01-01', fin=a+'-12-31';
  return (vac||[]).filter(function(v){ return (v.status==='pending'||v.status==='approved') && v.startDate && v.endDate && v.startDate<=fin && v.endDate>=ini; })
    .map(function(v){ var u=(equipo||[]).filter(function(x){ return x.id===v.userId; })[0]||{name:'?',initials:'?'};
      return { userId:v.userId, nombre:u.name, ini:u.initials, startDate:v.startDate, endDate:v.endDate, pendiente:v.status==='pending' }; })
    .sort(function(x,y){ return x.startDate<y.startDate?-1:x.startDate>y.startDate?1:0; });
}
// Quién está de vacaciones un día: una vez por persona, y manda lo aprobado
function deEseDia(lista, iso){
  var r=[]; lista.forEach(function(v){ if(v.startDate<=iso && v.endDate>=iso){
    var y=r.filter(function(o){ return o.userId===v.userId; })[0]; if(!y) r.push(v); else if(y.pendiente && !v.pendiente) r[r.indexOf(y)]=v; } });
  return r;
}
// Jueves y viernes en los que el otro repartidor ya tiene vacaciones pedidas o aprobadas
function choques(vac, userId, desde, hasta, idPropio){
  var rep=CAL_DATOS.repartidores; if(rep.indexOf(userId)<0) return [];
  var r=[], d=new Date(desde+'T00:00:00Z'), f=new Date(hasta+'T00:00:00Z');
  for(; d<=f; d.setUTCDate(d.getUTCDate()+1)){
    var w=d.getUTCDay(); if(w!==4 && w!==5) continue;
    var iso=d.toISOString().slice(0,10);
    var o=(vac||[]).filter(function(v){ return v.id!==idPropio && v.userId!==userId && rep.indexOf(v.userId)>=0 && (v.status==='pending'||v.status==='approved') && v.startDate<=iso && v.endDate>=iso; })[0];
    if(o) r.push({ iso:iso, userId:o.userId });
  }
  return r;
}
function textoChoques(ch, equipo){
  var u=(equipo||[]).filter(function(x){ return x.id===ch[0].userId; })[0]||{name:'El otro repartidor'};
  var f=ch.slice(0,6).map(function(c){ return corta(c.iso); }).join(', ')+(ch.length>6?' y '+(ch.length-6)+' más':'');
  return u.name+' ya tiene vacaciones pedidas o aprobadas estos jueves o viernes: '+f+'. Esos días llega la flor y no podéis faltar los dos.';
}

/* ── Pestaña de la app (móvil) ── */
var CSS='.c27-t{scroll-margin-top:64px}.c27-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.c27-w{text-align:center;font-size:11px;font-weight:700;color:#5F6B7A;padding:2px 0}'+
'.c27-d{position:relative;min-height:44px;border-radius:6px;border:1.5px solid transparent;display:flex;flex-direction:column;align-items:center;padding:5px 1px 6px;font-size:14px;line-height:1.2;color:#16202B;overflow:hidden}'+
'.c27-finde{background:#EFEFEF;color:#666}.c27-flor{background:#DCEAF8;color:#1F5FA8;font-weight:700}.c27-campt{color:#1E7A3C;font-weight:700}'+
'.c27-fuerte{background:#F7B9C0;color:#A80015;font-weight:700}.c27-flor.c27-fuerte,.c27-nac.c27-fuerte{background-origin:border-box!important}.c27-flor.c27-fuerte{background:linear-gradient(90deg,#DCEAF8 50%,#F7B9C0 50%)}'+
'.c27-loc{border:1.5px dashed #C75400;color:#A84700;font-weight:700}.c27-nac{background:#FFD9B3;border:1.5px solid #C75400;color:#A84700;font-weight:700}.c27-nac.c27-fuerte{background:linear-gradient(90deg,#FFD9B3 50%,#F7B9C0 50%)}'+
'.c27-raya::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:#1E7A3C}.c27-hoy{outline:2px solid #16202B;outline-offset:-1px}'+
'.c27-v{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:2px}.c27-v b{font-size:10px;line-height:13px;padding:0 3px;border-radius:3px;background:#6A3FA0;color:#fff;border:1px solid #6A3FA0}.c27-v b.p{background:#fff;color:#6A3FA0;border-style:dashed}'+
'.c27-n{margin:10px 0 0;padding:0;list-style:none;font-size:13px;line-height:1.5;color:#16202B}'+
'.c27-l{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;margin-bottom:9px}.c27-l>span{flex:0 0 34px;min-height:22px;height:22px;padding:0}.c27-l .c27-v{margin:0;align-items:center}';
function clases(i){
  var c=['c27-d'];
  if(i.nac) c.push('c27-nac'); else { if(i.flor) c.push('c27-flor'); else if(i.camp) c.push('c27-campt'); else if(i.finde) c.push('c27-finde'); if(i.loc) c.push('c27-loc'); }
  if(i.fuerte) c.push('c27-fuerte'); if(i.camp) c.push('c27-raya');
  return c;
}
function html(vac, equipo, hoy){
  var a=CAL_DATOS.anio, L=vacaciones(vac,equipo), h='<style>'+CSS+'</style>';
  for(var m=1;m<=12;m++){
    h+='<div class="card c27-t" id="c27-m'+m+'"><div class="card-h">'+MESES[m-1]+' '+a+'</div><div class="c27-g">';
    LETRAS.forEach(function(l){ h+='<div class="c27-w">'+l+'</div>'; });
    for(var e=0;e<dow(a,m,1);e++) h+='<div></div>';
    var notas=[], n=diasMes(a,m);
    for(var d=1;d<=n;d++){
      var i=infoDia(m,d), c=clases(i), f=deEseDia(L,i.iso);
      if(i.iso===hoy) c.push('c27-hoy');
      if(i.nac) notas.push('<b>'+d+':</b> '+i.nac+' (festivo nacional)');
      if(i.loc) notas.push('<b>'+d+':</b> '+(/^local/.test(i.loc)?'Festivo '+i.loc:i.loc+' (festivo)'));
      h+='<div class="'+c.join(' ')+'">'+d+(f.length?'<div class="c27-v">'+f.map(function(v){ return '<b'+(v.pendiente?' class="p"':'')+'>'+esc(v.ini)+'</b>'; }).join('')+'</div>':'')+'</div>';
    }
    CAL_DATOS.campanas.forEach(function(x){ if(x.dias.some(function(k){ return +k.slice(0,2)===m; })) notas.push('<b>Campaña de '+x.nombre+':</b> '+x.texto); });
    var pm=a+'-'+p2(m);
    L.forEach(function(v){ if(v.startDate.slice(0,7)<=pm && v.endDate.slice(0,7)>=pm) notas.push('<b>Vacaciones de '+esc(v.nombre)+':</b> '+rango(v)+(v.pendiente?' (sin aprobar)':'')); });
    h+='</div>'+(notas.length?'<ul class="c27-n"><li>'+notas.join('</li><li>')+'</li></ul>':'')+'</div>';
  }
  function l(cls,t,dentro){ return '<div class="c27-l"><span class="'+cls+'">'+(dentro||'')+'</span><div>'+t+'</div></div>'; }
  h+='<div class="card c27-t" id="c27-leyenda"><div class="card-h">Qué significa cada color</div>'+
    l('c27-d c27-flor','<b>Jueves y viernes:</b> por norma general, llega la flor. Solo uno de los dos repartidores puede estar de vacaciones, y se ponen de acuerdo. Nunca los dos a la vez.')+
    l('c27-d c27-nac','<b>Festivo nacional:</b> '+INFO+'.')+l('c27-d c27-loc','<b>Festivo de Andalucía, Sevilla, Alcalá (la nave) o Chipiona:</b> igual, solo para saber cuáles son.')+
    l('c27-d c27-raya','<b>Campaña</b>')+l('c27-d c27-finde','<b>Sábados y domingos:</b> libre, salvo en campaña.')+
    (CAL_DATOS.fuertes.length?l('c27-d c27-fuerte','<b>Día fuerte de venta</b>')+l('c27-d c27-flor c27-fuerte','<b>Día fuerte de venta</b> y además llega la flor'):'')+
    l('c27-v','<b>Vacaciones</b>, con las iniciales de cada uno. Relleno si están aprobadas y con borde discontinuo si aún no.','<b>JU</b>')+'</div>';
  return h;
}

/* ── PDF: un A4 apaisado con la leyenda abajo del todo ── */
function pdf(jsPDF, vac, equipo){
  var A=CAL_DATOS, L=vacaciones(vac,equipo), doc=new jsPDF({orientation:'landscape',unit:'pt',format:'a4'}), W=841.89, H=595.28, mx=30;
  doc.setProperties({title:'Calendario '+A.anio+' Buscaflor'});
  function T(x,y,s,neg,z,col,al){ doc.setFont('helvetica',neg?'bold':'normal'); doc.setFontSize(z); doc.setTextColor(col||'#222222'); doc.text(s,x,y,{align:al||'left'}); }
  function R(x,y,w,h,col){ doc.setFillColor(col); doc.rect(x,y,w,h,'F'); }
  function borde(x,y,w,h,disc){ doc.setDrawColor('#C75400'); doc.setLineWidth(1); doc.setLineDashPattern(disc?[2,1.5]:[],0); doc.rect(x,y,w,h,'S'); doc.setLineDashPattern([],0); }
  function celda(x,y,w,h,i){
    if(i.nac) R(x,y,w,h,'#FFD9B3'); else if(i.flor) R(x,y,w,h,'#DCEAF8'); else if(i.finde && !i.camp) R(x,y,w,h,'#EFEFEF');
    if(i.fuerte){ var p=(i.nac||i.flor)?w/2:0; R(x+p,y,w-p,h,'#F7B9C0'); }
    if(i.nac) borde(x,y,w,h,false); else if(i.loc) borde(x,y,w,h,true);
    if(i.camp) R(x,y+h-1.6,w,2.4,'#1E7A3C');
  }
  function lista(o){ return Object.keys(o).sort().map(function(k){ return (+k.slice(3))+'-'+(+k.slice(0,2))+'\u00a0'+o[k].replace(/ /g,'\u00a0'); }).join(' · '); }
  // Leyenda: [muestra, texto en negrita, texto]
  var ley=[[{flor:1},'Jueves y viernes: por norma general, llega la flor.','Solo uno de los dos repartidores puede estar de vacaciones, y se ponen de acuerdo. Nunca los dos a la vez.'],
    [{nac:1},'Festivo nacional ('+INFO+'):',lista(A.nacional)],[{loc:1},'Festivo de Andalucía, Sevilla, Alcalá (la nave) o Chipiona:',lista(A.local)],
    [{camp:1},'Campañas:',A.campanas.map(function(c){ return c.nombre+': '+c.texto; }).join(' · ')],
    [{finde:1},'Sábados y domingos:','libre, salvo en campaña. Se trabaja de lunes a viernes.']];
  if(A.fuertes.length){ ley.push([{fuerte:1},'Día fuerte de venta.','']); ley.push([{fuerte:1,flor:1},'Día fuerte de venta y además llega la flor.','']); }
  if(L.length){
    var por={}, orden=[]; L.forEach(function(v){ if(!por[v.userId]){ por[v.userId]={n:v.nombre,i:v.ini,r:[]}; orden.push(v.userId); } por[v.userId].r.push(rango(v)+(v.pendiente?' (?)':'')); });
    ley.push([{vac:1},'Vacaciones:',orden.map(function(k){ return por[k].i+' '+por[k].n+': '+por[k].r.join(', '); }).join(' · ')+(L.some(function(v){ return v.pendiente; })?'. Con (?) y en claro, sin aprobar.':'')]);
  }
  var y0=60, mh, ch, z=9.5, tot, filas;
  function mide(){ tot=0; filas=ley.map(function(f){
      doc.setFont('helvetica','bold'); doc.setFontSize(z); var b=f[2]?doc.getTextWidth(f[1]+'  '):0, an=W-2*mx-28;
      doc.setFont('helvetica','normal'); var lin=[], act='', lim=an-b;
      (f[2]?f[2].split(' '):[]).forEach(function(p){ var t=act?act+' '+p:p; if(doc.getTextWidth(t)>lim && act){ lin.push(act); act=p; lim=an; } else act=t; }); if(act) lin.push(act);
      var alto=Math.max(1,lin.length)*(z+2)+5; tot+=alto; return {f:f,b:b,lin:lin,alto:alto}; }); }
  for(;;){ mide(); mh=Math.min(131,(H-22-tot-y0-12)/3); if(mh>=113 || z<=5.5) break; z-=0.5; }
  ch=Math.min(15.6,(mh-30)/6);
  T(mx,38,'Calendario '+A.anio,true,20); T(W-mx,38,'Rosas de Buscaflor · Vacaciones de repartidores',false,11,null,'right');
  var mw=(W-2*mx-60)/4, cw=mw/7;
  for(var m=1;m<=12;m++){
    var x0=mx+((m-1)%4)*(mw+20), yy=y0+Math.floor((m-1)/4)*mh;
    T(x0,yy,MESES[m-1],true,11.5);
    LETRAS.forEach(function(l,k){ T(x0+cw*(k+.5),yy+13,l,true,8,(k===3||k===4)?'#1F5FA8':'#777777','center'); });
    doc.setDrawColor('#CCCCCC'); doc.setLineWidth(.5); doc.line(x0,yy+16.5,x0+mw,yy+16.5);
    var pr=dow(A.anio,m,1), n=diasMes(A.anio,m);
    for(var d=1;d<=n;d++){
      var i=infoDia(m,d), q=pr+d-1, x=x0+cw*(q%7)+1.2, y=yy+18+ch*Math.floor(q/7)+1, w=cw-2.4, h=ch-2, f=deEseDia(L,i.iso);
      celda(x,y,w,h,i);
      T(x+(f.length?w*.3:w/2),y+h/2+3.4,String(d),!!(i.nac||i.loc||i.flor||i.camp||i.fuerte),Math.min(f.length?8.5:10,ch*.64),(i.nac||i.loc)?'#C75400':i.fuerte?'#C00018':i.flor?'#1F5FA8':i.camp?'#1E7A3C':i.finde?'#777777':'#222222','center');
      f.slice(0,2).forEach(function(v,k){ T(x+w-.8,y+(f.length>1?5.2+k*5.4:h/2+2.2),v.ini+(k===1&&f.length>2?'+':''),!v.pendiente,f.length>1?5.2:6.2,v.pendiente?'#9A7FC4':'#6A3FA0','right'); });
    }
  }
  var ly=H-22-tot; doc.setDrawColor('#CCCCCC'); doc.line(mx,ly,W-mx,ly); ly+=z+5;
  filas.forEach(function(o){
    if(o.f[0].vac) T(mx+10,ly,'JU',true,8,'#6A3FA0','center'); else celda(mx,ly-z+.5,20,z+1,o.f[0]);
    T(mx+28,ly,o.f[1],true,z);
    o.lin.forEach(function(t,k){ T(mx+28+(k?0:o.b),ly+k*(z+2),t,false,z); });
    ly+=o.alto;
  });
  return doc;
}
var api={ DATOS:CAL_DATOS, html:html, pdf:pdf, choques:choques, textoChoques:textoChoques };
if(typeof module!=='undefined' && module.exports) module.exports=api; else root.Calendario=api;
})(this);
