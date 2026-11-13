import {assetIcon} from './asset-html.js';
import {esc} from './dom.js';
import {sound} from './audio.js';
export function showHelpFeedback(ui,{quality='wrong',tableNo,gain=0,hint}){
 const good=quality==='good',okay=quality==='okay',missed=quality==='missed';
 const name=good||okay?'꽃돼지 연이':'영냥이';
 const title=good?'도움 성공!':okay?'차분하게 이어 갔어요':missed?'앗, 조금 늦었네!':'다음엔 더 잘할 수 있어!';
 const text=good?'덕분에 손님이 편안해졌어. 고마워!':okay?'괜찮아. 손님 이야기를 조금 더 들어 보자.':missed?'SOS가 반짝이면 먼저 살펴봐. 다음엔 같이 맞춰 보자.':hint?`흠, 다음엔 “${hint}” 해 보자.`:'손님의 마음부터 살펴보자. 내가 옆에서 도울게.';
 const art=missed?'reactions/missed':good||okay?'portraits/yeoni_pig':'portraits/neo_cat';
 ui.helpFeedback={tableNo,title,text,name,gain,art,until:performance.now()+2600};
 sound(good?'bond':okay?'tap':'bad');
}

// 홀의 입구·계산대를 가리지 않도록 주문 조작부에 표시한다.
export function helpFeedbackHtml(ui,now=performance.now()){
 const f=ui.helpFeedback;
 if(!f||now>=f.until)return '';
 return `<aside class="cafe-help-result" role="status">${assetIcon(f.art)}<div><b>${esc(f.tableNo)}번 · ${esc(f.title)}</b><p>${esc(f.text)}</p><small>${esc(f.name)} · 대화 ${f.gain>0?'+':''}${esc(f.gain)}</small></div></aside>`;
}
