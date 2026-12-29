// 화면 글꼴을 직접 상속할 수 없는 캔버스의 본문, 숫자, 표제.
export const readingFont=(size,weight=700)=>weight+' '+size+'px AtelierReading, AtelierSans, sans-serif';
export const numberFont=size=>'700 '+size+'px AtelierRound, AtelierReading, sans-serif';
export const titleFont=size=>'700 '+size+'px AtelierMyeong, serif';
export const labelFont=(size,text)=>typeof text==='number'||/^[+−×-]?[0-9][0-9,.]*%?$/.test(text)
 ?numberFont(size):readingFont(size);
