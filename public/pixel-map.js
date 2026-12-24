'use strict';
(() => {
  const tile = 16, cols = 40, rows = 28;
  const locations = [
    ['square','广场',6,6,4,3,'#a6956a'],['cafe','咖啡馆',14,4,4,4,'#a65d4d'],['library','图书馆',22,5,4,4,'#657e5b'],
    ['park','公园',7,14,5,4,'#668b4f'],['market','市场',16,12,5,4,'#bd914c'],['bakery','面包房',25,11,4,4,'#a76645'],
    ['clinic','诊所',5,22,4,4,'#b7655b'],['school','学校',14,21,5,4,'#c4a45b'],['workshop','工坊',24,20,5,4,'#8b6848'],
    ['river','河岸',33,20,4,3,'#568d88'],['homes','住宅区',34,5,4,5,'#79865b'],['townhall','镇公所',31,12,5,4,'#89916c']
  ];
  const buildings = locations.filter(([id])=>!['park','river'].includes(id)).map(([id,name,x,y,w,h,roof])=>({id,name,x,y,w,h,roof,wall:'#d4bd83',door:'#644b35'}));
  const anchors = Object.fromEntries(locations.map(([id,,x,y,w,h])=>[id,{x:x+w/2,y:y+h+1}]));
  // G grass, D dirt path, W water, B bridge, F field, T tree canopy, f fence, S stone.
  const tiles = Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>{
    if(x>=35 || (x>=32&&y>18&&!(x<=35&&y>=20&&y<=22))) return 'W';
    if((x>=32&&x<=35&&y>=20&&y<=22)) return 'B';
    if(y>=25&&y<=26&&x>=17&&x<=27) return 'F';
    if(y===24&&x>=16&&x<=28) return 'f';
    if((x*13+y*7)%31===0) return 'S';
    return 'G';
  }));
  const roads = [['square','cafe'],['cafe','library'],['library','homes'],['square','market'],['market','bakery'],['bakery','townhall'],['market','school'],['school','clinic'],['school','workshop'],['workshop','river'],['park','market'],['market','townhall']];
  window.PixelMap = {tile,cols,rows,tiles,buildings,anchors,paths:roads};
})();
