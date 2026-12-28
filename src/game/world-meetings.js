import {DEST1NOVA_MEMBERS} from '../data/dest1nova-profiles.js';
import {recruitView} from './economy.js';
// 네오는 시작 동료이므로 첫 초대장 해금으로 세지 않는다. 기존 만남 조건만 읽는다.
export function worldMeetingAccess(s){
 if(!s.hostbar?.open)return {unlocked:false,available:[],joined:false,hint:'5월 호스트 개업 이야기를 먼저 만나 주세요'};
 const ids=DEST1NOVA_MEMBERS.filter(x=>x.id!=='neo').map(x=>x.id),rows=recruitView(s).filter(x=>ids.includes(x.id));
 const available=rows.filter(x=>x.status==='available'),joined=ids.some(id=>!!s.roster[id]);
 const next=rows.find(x=>x.status==='locked');
 const hint=available.length?'초대장 '+available.length+'통이 도착했어요.':next?next.name+' 초대장 · '+next.lock:'모든 멤버가 합류했어요.';
 return {unlocked:joined||available.length>0,available,joined,hint};
}
