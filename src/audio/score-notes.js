// 달빛 동기 D–A–B–F♯. 한 마디 여덟 칸의 작은 악보를 장소에 따라 다시 편곡한다.
// 박, 조성, 멜로디 악기, 반주, 리듬, 환경음
const themes={
 pursuit:[124,'night','piano','guitar','run'],
 pursuitBoss:[146,'night','string','bass','run'],
 siege:[112,'night','brass','bass','run'],
 title:[74,'day','box','piano','bow','lake'],
 prologue:[66,'day','piano','felt',null,'lake'],
 anomaly:[54,'ink','felt','bow',null,'wind'],
 cafe:[96,'day','piano','guitar','brush'],
 shift:[120,'day','guitar','piano','swing'],
 farm:[82,'day','flute','guitar','brush','field'],
 journey:[106,'day','flute','piano','walk','wind'],
 camp:[69,'day','guitar','guitar',null,'fire'],
 battle:[126,'night','string','string','march'],
 boss:[138,'night','brass','string','drum'],
 eclipse:[86,'ink','box','string','drum','wind'],
 victory:[128,'day','brass','piano','walk'],
 defeat:[62,'night','felt','felt'],
 return:[76,'day','piano','guitar','bow','lake']
};
const chords={
 day:[[50,54,57,61],[47,50,54,57],[43,47,50,54],[45,49,52,55],[42,45,49,52],[43,47,50,54],[45,50,52,57],[50,54,57,64]],
 night:[[47,50,54,57],[43,47,50,54],[40,43,47,50],[42,46,49,52],[47,50,54,57],[45,49,52,55],[43,47,50,54],[42,46,49,52]],
 ink:[[47,50,53,57],[46,50,53,56],[43,47,50,54],[42,46,49,52]]
};
const lines={
 day:[[74,0,69,71,0,66],[0,0,66,69,71],[67,0,71,74,0,78],[76,0,0,73,69],[69,0,74,76,78,0,81],[79,0,78,74,71],[69,0,71,74,76,0,73],[74]],
 night:[[71,0,66,69,71],[74,0,71,69,67],[64,0,67,71,74,71],[70,0,66,0,61],[59,66,71,73,74],[73,69,64,69,76],[74,0,71,69,67],[70,0,66,0,0,61,66,70]],
 ink:[[71,0,65,0,0,69],[70,0,0,0,68],[67,0,71,0,0,74],[66,0,0,0,70]]
};
const stages={world:'journey',prep:'journey',preparation:'journey',garden:'battle',river:'battle',hill:'battle',marsh:'battle',hunt:'boss',mine:'boss',keep:'boss'};
export function themeFor(scene,result){
 if(result)return result==='win'?'victory':'defeat';
 if(/^road[0-9]{2}$/.test(scene))return 'battle';
 return Object.hasOwn(themes,scene)?scene:Object.hasOwn(stages,scene)?stages[scene]:'journey';
}
export const interval=id=>30/themes[id][0];
export const frequency=n=>440*2**((n-69)/12);
// 여덟 마디씩 주고받는다. 비어 있는 박은 리듬 게임 판정음과 구분되는 쉼표다.
const chase=[
 [71,0,74,0,73,71,66],[67,71,0,0,74,0,71],[64,0,67,71,0,76,74],[73,0,0,70,66],
 [71,74,0,78,0,74,73],[69,0,73,0,76,0,73],[67,0,0,71,74,0,71],[70,0,73,78,0,73,70]
];
const market=[
 [66,0,69,0,73,0,71],[69,0,66,62,0,0,66],[67,0,71,74,0,0,71],[73,0,69,0,0,64,67],
 [66,0,0,69,73,0,69],[67,71,0,74,0,71],[69,0,74,73,0,69,67],[66,0,62]
];
function arrangement(id,step,beat,bar,chord,span,note,tap){
 const answer=!!(step&64),lift=!!(step&128),root=chord[0];
 const hit=(kind,n,vol,length,late=0)=>n&&note(kind,n,vol,length,late);
 if(id==='farm'){
  if(!beat){note('bow',root-12,.029,7.8);note('guitar',root,.048,4)}
  const i=[,2,1,,3,,2,1][beat];
  if(i!=null)note('guitar',chord[i]+12,.032,3.4);
  const n=market[bar][beat];
  if(n&&(!answer||beat<5))note(answer?'felt':'flute',n,.033,beat?2.6:4.1,.022);
  if(beat===5&&answer)note('piano',chord[1]+12,.032,3);
  return;
 }
 if(id==='shift'){
  const delay=beat%2?span*.24:0;
  if(beat%2===0)note('bass',[root-12,chord[2]-12,chord[1]-12,chord[3]-12][beat/2],.068,2);
  if([1,4,7].includes(beat))for(const i of [1,3])note('guitar',chord[i],.031,1.65,delay+.006*i);
  hit(answer?'guitar':'piano',market[bar][beat],.059,3.4,delay);
  if(beat===2||beat===6)tap('noise',2800,.045,.18);
  if(beat===0||beat===4)tap('kick',112,.05,.16);
  return;
 }
 const siege=id==='siege',boss=id==='pursuitBoss'||id==='boss',eclipse=id==='eclipse';
 if(!beat){
  note('bow',root-12,.043,8.2);note('bow',chord[2],.026,7.4,.031);
  if(boss||siege)note('brass',root,.041,2.8);
 }
 if(eclipse){
  if(beat===0||beat===5)tap('kick',94,.10,.45);
  if(beat===3||beat===7)note('box',chord[beat===3?2:3]+12,.045,4);
  if(beat===2)note('string',chord[1],.038,5);
  return;
 }
 const sync=[0,3,5].includes(beat);
 if(sync||boss&&beat===6)tap('kick',beat===0?142:105,.092,.215);
 if(beat===2||beat===6)tap('noise',siege?980:2100,.062,.13);
 if(beat%2===1)tap('noise',5300,.03,.061);
 if(sync)note('bass',root-12,.082,2.4);
 const i=(siege?[0,,1,2,0,,3,2]:[0,2,3,1,0,2,1,2])[beat];
 if(i!=null)note(boss?'string':'guitar',chord[i],beat%2?.029:.045,1.7);
 const n=chase[bar][beat];
 if(n&&(!answer||!beat||beat>=3)){
  const lead=siege?'brass':boss?'string':answer?'flute':'piano';
  note(lead,n-(siege||boss&&answer?12:0),.046,beat?1.8:3);
  if(lift&&beat===0)note('felt',n+12,.032,3.7);
 }
}
const refrain=[74,78,81,86];
export function compose(id,step,at,play){
 const [,key,lead,accompaniment,rhythm,air]=themes[id];
 const beat=step%8,bar=Math.floor(step/8)%chords[key].length;
 const chord=chords[key][bar],span=interval(id);
 const note=(instrument,n,volume,length,delay=0)=>{
  const f=frequency(n),t=at+delay;
  play(instrument,f,volume,span*length,t);
  // 건반을 누른 순간의 해머, 금속 이의 짧은 비정수 배음, 두 현의 미세한 차이를 나눠 쓴다.
  if(instrument==='piano')play('wood',f*2.008,volume*.32,.146,t+.003);
  if(instrument==='box')play('sine',f*2.758,volume*.195,.289,t+.002);
  if(instrument==='bow')play('flute',f*.9965,volume*.46,span*length,t+.036);
  if(instrument==='guitar')play('noise',f*4,volume*.68,.049,t);
 };
 const tap=(instrument,freq,vol,len,delay=0)=>play(instrument,freq,vol,len,at+delay);
 const wind=(instrument,freq,vol,len,delay=0)=>play(instrument,freq,vol,len,at+delay,true);

 // 뒷마디에서는 첫 악절에 낮은 현으로 응답한다.
 const echo=(Math.floor(step/64)%2)===1;
 const melody=lines[key][bar][beat];
 if(id==='victory'){
  if(step<8){
   const n=[74,78,81,0,86][step];
   if(n){note('brass',n,.066,step===4?4:1.2);note('piano',n-12,.083,3)}
   if(step===4)refrain.forEach(n=>note('box',n,.026,5));
   if(step===0||step===4)tap('kick',145,.11,.29);
  }else if(step%16===0)note('felt',chord[2]+12,.048,7);
  return;
 }
 if(id==='defeat'){
  const n=[71,0,66,0,62,0,0,59][step%32];
  if(n)note('felt',n,.09,6);
  return;
 }
 if(['shift','farm','pursuit','pursuitBoss','boss','eclipse','siege'].includes(id)){
  arrangement(id,step,beat,bar,chord,span,note,tap);
  if(id==='farm'&&!beat&&bar%4===1)wind('chirp',1630,.007,.24,span*3);
  if(id==='eclipse'&&!beat)wind('noise',280,.023,span*7);
  return;
 }
 if(melody&&!(id==='anomaly'&&step>5)){
  const soft=beat%2===1;
  note(lead,melody+(echo&&lead==='box'?-12:0),soft?.044:.06,soft?1.6:3.35,rhythm==='swing'&&soft?span*.22:0);
  if((rhythm==='bow'||id==='eclipse')&&beat===0)note('bow',chord[2],.033,8);
  if(echo&&beat===0)note('felt',melody-12,.034,3,.08);
 }
 if(!beat){
  note('bass',chord[0]-12,.092,5.8);
  if(rhythm==='drum'||id==='anomaly')note('bow',chord[1]-12,.048,7.9);
 }
 if(id==='anomaly'){
  // 시계가 멎으면 잔향만 남기고 조용히 저음을 유지한다.
  if(step<4)tap('wood',step%2?1350:950,.033,.043);
 }else if(rhythm==='drum'||rhythm==='march'){
  note(accompaniment,chord[[0,2,0,1,0,2,3,1][beat]],.052,1.05);
  if([0,3,4].includes(beat))tap('kick',beat?133:168,.10,.23);
  if(beat===2||beat===6)tap('noise',1750,.054,.145);
  if(rhythm==='drum'&&beat===7)tap('noise',5100,.033,.12);
 }else if(rhythm==='swing'||rhythm==='walk'){
  if(beat===4)note('bass',chord[2]-12,.069,3.3);
  if(beat===2||beat===6){
   note(accompaniment,chord[1]+12,.041,1.45);
   note(accompaniment,chord[2]+12,.034,1.28,.013);
  }
  if(beat%2===0)tap('noise',beat%4?4400:1400,.027,.13);
  if(beat===7)tap('wood',430,.031,.081,span*.17);
 }else if([0,2,3,5,6].includes(beat)){
  const n=chord[[0,0,2,1,0,3,2][beat]]+12;
  note(accompaniment,n,(beat?.034:.046),id==='camp'?3.25:2.7);
  if(rhythm==='brush'&&beat===2)tap('noise',3400,.025,.17);
 }
 if(air&&beat===0){
  wind('noise',air==='lake'?580:360,.057,span*9);
  if(air==='lake')wind('noise',1020,.024,span*5,span*.7);
  if(air==='field'&&bar%2===1)wind('chirp',1700,.013,.21);
 }
 if(air==='fire'&&[0,2,5].includes(beat)){
  wind('wood',250+beat*70,.038,.042,bar*.014);
  wind('noise',1360,.067,.069,.026);
 }
}
