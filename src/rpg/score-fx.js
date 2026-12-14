// f(Hz), 진폭, 길이(초), 시작 지연(초). 같은 효과를 반복할 수 없도록 키는 고정한다.
const glass=(pitch,wait=0)=>[['box',pitch,.10,.37,wait],['box',pitch*1.49,.047,.23,wait+.013]];
const notes=(pitches,gap=.064,delay=0)=>pitches.map((p,i)=>['box',p,.082,.44,delay+i*gap]);
const tear=[['noise',2400,.13,.11],['noise',4300,.12,.17,.078]];
const splash=[['noise',1600,.12,.44],['chirp',632,.053,.13,.09],['chirp',525,.04,.14,.23]];
const strike=[['noise',1920,.21,.132],['kick',267,.19,.18]];
const metal=[['wood',410,.11,.082],['box',1440,.072,.39],['box',2190,.047,.17,.03]];
export const effects={
 tap:[['wood',640,.073,.066],['noise',5400,.064,.038]],
 confirm:[['piano',659,.083,.19],['piano',988,.069,.26,.057]],
 cancel:[['guitar',494,.085,.112],['wood',320,.063,.072,.044]],
 paper:tear,letter:[...tear,...notes([587,880],.086,.15)],
 open:[['noise',580,.11,.21],...notes([440,659])],
 close:[['noise',760,.096,.16],['felt',330,.085,.2]],
 bad:[['wood',174,.095,.16],['wood',165,.088,.17,.112]],
 unlock:notes([659,880,988,1319],.10),reward:notes([880,1175,1480]),
 forge:[...metal,['noise',1900,.16,.16],...notes([988,1319],.089,.164)],
 door:[...glass(1397),...glass(1046,.108),['box',784,.056,.78,.121]],
 tick:[['wood',1300,.074,.07],['wood',960,.07,.08,.49],['wood',1300,.07,.07,.98]],
 knock:[['wood',360,.12,.16],['wood',310,.1,.15,.22]],
 clock:[['wood',1490,.078,.064],['wood',910,.077,.072,.32],['bass',65,.118,1.12,.34]],
 cup:[['wood',220,.102,.087],...glass(1800)],
 pour:splash,plant:[['noise',590,.153,.19],['wood',260,.093,.092,.042]],
 water:[...splash,['noise',2380,.092,.23,.29]],harvest:[...tear,...notes([587,740,880],.064,.09)],
 sweep:[['noise',1200,.083,.24],['noise',600,.062,.16,.16]],
 rhythm:[['wood',780,.083,.045]],ally:[['guitar',587,.104,.226],...notes([880,1175],.062,.04)],
 move:[['wood',430,.078,.083],['guitar',740,.082,.167,.031]],
 paw:[['noise',1080,.065,.064],['kick',218,.049,.051]],
 hoof:[['wood',326,.052,.055],['noise',850,.058,.064,.007]],
 inkStep:[['drop',300,.07,.106],['noise',660,.08,.12]],
 brushStep:[['noise',1350,.073,.112]],
 step:[['noise',630,.132,.103],['kick',163,.072,.075]],
 target:[['string',196,.084,.145],['wood',675,.062,.083,.04]],
 windup:[['noise',850,.14,.21],['string',165,.077,.227]],
 hit:strike,slash:[...strike,['noise',3900,.18,.21,.014]],hammer:[...strike,...metal],
 bloom:[...strike,...notes([740,880],.046)],moon:[...strike,...glass(1319)],
 shadow:[['noise',570,.22,.28],['kick',147,.22,.254]],
 evade:[['noise',4100,.112,.24],['swoop',830,.045,.137,.04]],
 guard:metal,heal:[['bow',493,.063,.59],...notes([587,740,880],.083)],
 charge:[['swoop',150,.088,.48],['noise',2800,.104,.51]],
 ultimate:[['kick',155,.155,.42],...notes([587,880,988,1175,1480],.059),['bow',293,.088,.83]],
 vanish:[['noise',3300,.121,.42],['drop',832,.063,.36]],
 enemy:[['kick',117,.156,.284],['brass',110,.091,.314,.061]],
 rewind:[['swoop',232,.091,.63],['noise',2400,.087,.62],...notes([1175,988,880,587],.085)],
 bind:[['noise',2770,.17,.23],...notes([880,659,494])],
 bridge:[['wood',208,.12,.103],['wood',246,.10,.104,.084],['wood',293,.10,.14,.165]],
 pull:[['swoop',370,.073,.32],['flute',660,.067,.16,.12]]
};
export function battleSound(e){
 if(!e)return;
 if(e.kind==='action'){
  if(e.rank)return 'ultimate';
  return ({wait:'guard',pass:'move',bind:'bind',pull:'pull',bridge:'bridge',heal:'charge'})[e.action]||'windup';
 }
 if(e.kind==='hit')return e.amount===0?'guard':({neo:'slash',yeoni:'bloom',yun:'hammer',luna:'moon',bell:'shadow',eclipse:'shadow'})[e.id]||'hit';
 return ({move:'step',miss:'evade',heal:'heal',shield:'guard',gate:'unlock',take:'reward',enemy:'enemy',rewind:'rewind',level:'unlock',link:'ally',meal:'cup'})[e.kind];
}
export function cafeEffect(event){
 if(event.type==='farmAction')return event.kind==='weed'?'plant':event.kind;
 return ({enter:'door',order:'paper',cookStart:'pour',served:'cup',cleaned:'sweep',
  placeUnlocked:'unlock',rhythmHit:'rhythm',story:'letter',trayFull:'bad'})[event.type];
}
export const buttons={
 settings:'open',log:'paper',menu:'open',camp:'open',forge:'open',support:'open',talk:'paper',
 close:'close',cancel:'cancel',title:'cancel',retry:'confirm',site:'move',region:'paper',act:'target',
 forecast:'paper',confirm:'confirm',deploy:'confirm',bless:'unlock',forgeItem:'forge',guide:'paper',
 prep:'open',home:'door',unit:null,stay:null
};
