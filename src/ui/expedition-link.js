// 원정에서 기존 개발 카페로 들어올 때만 쓰며 진행 권한은 카페에 둔다.
export const VISITS = Object.freeze({
  home:'카페', farm:'농장', hunt:'달빛 사냥터', performance:'리듬 공연',
  defense:'방어 의뢰', fortune:'달빛 운세 수첩', host:'호스트 카페'
});
export function expeditionVisit(search) {
  const query=new URLSearchParams(search);
  const id=query.get('visit');
  return query.get('dev')==='1'&&Object.hasOwn(VISITS,id)?id:null;
}
export function expeditionLink(stage='world',newTab=false) {
  const start=stage==='title';
  const label=start?'원정 시작 · 전술 RPG':'원정 지도로';
  return `<a class="expedition-link${start?' px-wide':''}" href="lab.html?dev=1&stage=${stage}"${newTab?' target="_blank" rel="noopener"':''} style="box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;min-height:46px;margin:6px auto;background:#162e44;color:#fff3d8;border:0;border-bottom:2px solid #ce9d62;padding:4px 16px;font:650 16px/1.25 AtelierReading,AtelierSans,Yeoni,sans-serif;text-decoration:none"><img alt="" width="36" height="36" src="assets/ui/town-node-atelier.webp">${label}<span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" stroke="#ffd291" fill="none" stroke-width="2"><path d="M8 4l8 8-8 8"/></svg></span></a>`;
}
