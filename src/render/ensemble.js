// 1254 단위 원화 좌표. 행 경계, 발 기준선과 타격 중심을 따로 두어 이펙트가 커져도 몸이 밀리지 않는다.
export const allySheets={
 luna_sis:'sis',solv:'solv',lune:'lune',bambi:'bambi',raven:'raven',
 neo_cat:'neoAlly',luna:'lunaAlly',yeoni_pig:'yeoniAlly',seohanbi_tiger:'hanbiAlly',
 seohanbi:'hanbiAlly','yun@yun_garden':'yun',yun:'yun',museong:'museong',moka:'moka'
};
const layout={
 sis:{
  rows:[0,209,416,625,832,1036,1254],feet:[201,410,618,826,1024,1246],
  3:[0,209,416,626,845,1062,1254],4:[0,206,405,605,817,1036,1254],
  anchors:{0:[127,334,542,750,958,1164],3:[109,306,514,704,919,1143]}
 },
 solv:{
  rows:[0,209,415,627,837,1031,1254],feet:[200,409,618,826,1018,1243],
  2:[0,203,404,618,843,1054,1254],3:[0,209,411,609,820,1042,1254],4:[0,202,400,596,805,1022,1254],
  anchors:{0:[126,329,531,734,934,1139],2:[115,316,505,704,934,1142],3:[105,309,495,689,898,1117]}
 },
 lune:{
  rows:[0,208,415,618,831,1030,1254],feet:[198,404,608,822,1014,1238],
  2:[0,198,398,606,832,1050,1254],3:[0,198,415,627,838,1066,1254],4:[0,205,404,603,815,1041,1254],
  anchors:{2:[107,305,510,713,922,1135],3:[95,305,508,714,919,1147]}
 },
 bambi:{
  rows:[0,215,413,618,820,1012,1254],feet:[211,408,611,815,1001,1234],
  0:[0,249,450,630,818,1016,1254],3:[0,209,418,627,831,1053,1254],4:[0,208,418,627,810,1027,1254],
  anchors:[[144,360,538,726,909,1111],[134,336,532,725,919,1126],[124,312,506,700,904,1134],[111,305,491,692,901,1129]]
 },
 raven:{
  rows:[0,210,418,625,837,1038,1254],feet:[202,408,614,826,1028,1243],
  2:[0,193,397,617,828,1040,1254],3:[0,200,406,614,840,1051,1254],4:[0,197,402,601,814,1032,1254],
  anchors:{2:[97,308,510,714,924,1135],3:[98,292,503,705,914,1129]}
 },
 hostess:{
  rows:[0,250,499,744,991,1254],feet:[242,489,735,981,1229],
  columns:[52,280,501,723,944,1170],origin:[170,392,613,834,1058]
 },
 yun:{
  rows:[0,213,414,618,824,1017,1254],
  0:[0,249,442,638,832,1032,1254],1:[0,241,442,638,832,1040,1254],
  2:[0,216,414,614,853,1073,1254],3:[0,207,422,630,852,1070,1254],
  4:[0,193,405,591,795,1024,1254],5:[0,220,415,611,826,1020,1254],
  anchors:[[149,352,545,737,932,1127],[145,348,542,741,945,1151],[121,319,520,723,937,1147],[111,305,496,699,920,1132]]
 },
 museong:{
  rows:[0,215,425,618,815,1018,1254],
  2:[0,203,396,587,810,1040,1254],3:[0,207,408,611,835,1056,1254],4:[0,198,398,587,795,1024,1254]
 },
 moka:{
  rows:[0,208,411,624,832,1039,1254],
  2:[0,200,411,624,854,1065,1254],3:[0,205,418,627,839,1068,1254],4:[0,201,414,610,833,1037,1254]
 },
 hanbiAlly:{
  rows:[0,224,427,622,820,1016,1254],
  2:[0,220,425,633,833,1035,1254],3:[0,209,418,623,822,1045,1254],4:[0,216,415,603,808,1020,1254],5:[0,220,423,621,820,1020,1254]
 },
 neoAlly:{rows:[0,214,407,614,816,1021,1254],feet:[197,388,592,797,1001,1227],3:[0,209,413,620,826,1059,1254],4:[0,199,398,591,811,1037,1254]},
 lunaAlly:{rows:[0,205,410,616,820,1019,1254],feet:[192,392,599,803,1002,1223],2:[0,201,414,619,844,1050,1254]},
 yeoniAlly:{rows:[0,207,406,616,821,1022,1254],feet:[197,392,600,808,1004,1228],3:[0,209,418,627,836,1060,1254],4:[0,209,418,627,814,1028,1254]}
};
const uniform=[0,209,418,627,836,1045,1254];
const clips={
 walk:[6,7,8,9,10,11],attack:[12,13,13,14,15,16,16,17,12],
 special:[18,19,20,20,21,21,22,22,23,18],hit:[24,25,25,24,5],
 guard:[30,31,31,32,32],happy:[32,33,34,35,35,34,33,4],fall:[24,25,26,27,28,29,29,29]
};
const gestures={welcome:[5,6,7,8,9,8,9,7,6,5],cashier:[10,11,12,12,13,13,14],bow:[15,16,17,17,18,19,19]};
const pick=(list,t)=>list[Math.min(list.length-1,Math.floor(Math.max(0,t)*list.length))];
export function pose(c,img,id,k,flip,x,y,size){
 const d=layout[id],cols=id==='hostess'?5:6,i=k%cols,j=Math.floor(k/cols);
 const xs=d[j]||d.columns||uniform,l=xs[i]+2,r=xs[i+1]-2,top=d.rows[j]+2,bottom=d.rows[j+1]-2;
 const anchor=d.anchors?.[j]?.[i]??d.origin?.[i]??(l+r)/2;
 const foot=d.feet?.[j]??bottom-(j===5?23:12),ratio=size/(1254/cols);
 const sx=img.width/1254,sy=img.height/1254;
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);
 c.drawImage(img,l*sx,top*sy,(r-l)*sx,(bottom-top)*sy,(l-anchor)*ratio,(top-foot)*ratio,(r-l)*ratio,(bottom-top)*ratio);
 c.restore();return true;
}
export function act(c,img,id,dir,clip,t,x,y,size){
 const k=clip==='idle'?(t>.73&&t<.79?2:0):pick(clips[clip]||[0],t);
 return pose(c,img,id,k,dir===1,x,y,size*.88);
}
export function counter(c,img,o,t,age,x,y,size,still){
 if(!img||o.outfitId||o.accents?.length||o.carry||o.servicePose||o.cooking||o.closing||o.cleaning||!['idle','react'].includes(o.state))return false;
 const g=o.gesture,phase=t%16000,beat=phase%4200;
 if(!g&&o.facing!=='down')return false;
 const k=still?0:age<1000?pick(gestures.welcome,age/1000):
  gestures[g?.kind]?pick(gestures[g.kind],g.age/1040):
  phase>13900?pick([20,21,22,22,22,23,24],(phase-13900)/2100):beat<145?2:beat<850?4:beat>3500?3:0;
 // 손님에게 응대하는 동작은 원래 속도로, 기다리는 동안에는 발을 붙인 채 호흡한다.
 if(still||age<1000||g)return pose(c,img,'hostess',k,false,x,y,size*.95);
 c.save();c.translate(x,y);c.rotate(Math.sin(t/1200)*.012);c.scale(1,1+Math.sin(t/560)*.02);
 pose(c,img,'hostess',k,false,0,0,size*.95);
 c.restore();return true;
}
