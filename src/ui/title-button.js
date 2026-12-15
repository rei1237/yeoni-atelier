import {btn} from './dom.js';
import {inkIcon} from './moonlight-ui.js';

export function pxBtn(action,cls,icon,label,tail){
 return btn({action,cls:'px-btn '+cls,label:inkIcon(icon)+'<span class="px-label">'+label+'</span>'+(tail?inkIcon('arrow'):'')});
}
