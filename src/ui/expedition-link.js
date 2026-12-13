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
  return `<a class="expedition-link${start?' px-wide':''}" href="lab.html?dev=1&stage=${stage}"${newTab?' target="_blank" rel="noopener"':''} style="box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:3px 12px;margin:4px 0;border-radius:12px;border:1px solid #b68444;background:linear-gradient(115deg,#fff8de,#ffe1da);color:#643442;box-shadow:inset 0 0 0 2px #fff9e7;font-size:15px;font-weight:700;text-decoration:none;line-height:1.25"><img alt="" width="36" height="36" src="assets/ui/town-node-atelier.webp">${label}<span aria-hidden="true">${newTab?'↗':'›'}</span></a>`;
}
