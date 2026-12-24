'use strict';
(() => {
  const residentPalette={mei:['#e9a878','#49342e'],jun:['#6d9db1','#41352c'],an:['#a38ab4','#473c43'],bo:['#6da894','#423931'],qing:['#e2bf69','#51433d'],lin:['#91a77d','#3d4234'],wei:['#d87e70','#55413a'],tao:['#64a8b3','#34454b'],yue:['#aa86c0','#493742'],ke:['#83ae8f','#544038'],ning:['#a5c277','#4a4232'],mo:['#c89867','#42332a']};
  function drawResident(ctx,r,px,py,dir='down',frame=0,scale=1){
    const [shirt,hair]=residentPalette[r.id]||['#829879','#443a32'],s=scale,step=frame%2?1:0;
    ctx.save();ctx.translate(Math.round(px),Math.round(py));ctx.scale(s,s);
    ctx.fillStyle='#324638';ctx.fillRect(-5,6,10,3);
    if(dir==='up'){
      ctx.fillStyle=shirt;ctx.fillRect(-4,-2,8,8);ctx.fillRect(-6,-1,2,5);ctx.fillRect(4,-1,2,5);
      ctx.fillStyle='#4b392e';ctx.fillRect(-3,6+step,3,3);ctx.fillRect(1,6-step,3,3);
      ctx.fillStyle='#f0c298';ctx.fillRect(-3,-7,6,5);ctx.fillStyle=hair;ctx.fillRect(-4,-8,8,5);
    } else {
      ctx.fillStyle='#4b392e';ctx.fillRect(-3,6+step,3,3);ctx.fillRect(1,6-step,3,3);
      ctx.fillStyle=shirt;ctx.fillRect(-4,-2,8,8);ctx.fillRect(-6,-1,2,5);ctx.fillRect(4,-1,2,5);
      ctx.fillStyle='#f0c298';ctx.fillRect(-3,-7,6,5);ctx.fillStyle=hair;ctx.fillRect(-4,-8,8,3);ctx.fillRect(-4,-6,2,2);
      ctx.fillStyle='#302b27';if(dir==='down')ctx.fillRect(-2,-4,1,1);else ctx.fillRect(dir==='left'?-3:2,-4,1,1);
    }
    if(r.action==='work'&&dir!=='up'){ctx.fillStyle='#f3dc91';ctx.fillRect(5,-2,2,2)}ctx.restore();
  }
  function drawBubble(ctx,text,px,py){
    const label=String(text||'').slice(0,32),width=Math.max(34,Math.min(116,label.length*7+12)),x=Math.round(px-width/2),y=Math.round(py-30);
    ctx.font='10px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff5cd';ctx.strokeStyle='#4b4030';ctx.lineWidth=2;ctx.fillRect(x,y,width,19);ctx.strokeRect(x,y,width,19);ctx.fillStyle='#fff5cd';ctx.fillRect(px-3,y+17,6,4);ctx.fillStyle='#423a2d';ctx.fillText(label,px,y+9, width-8);
  }
  window.PixelSprites={drawResident,drawBubble,residentPalette};
})();
