// 같은 굵기의 펜 선으로 그린 원정 명령 아이콘.
const paths={
 recon:'M12 2l9 4v6c0 5-6 9-9 10-3-1-9-5-9-10V6zM7 10l5 4 5-4M12 6v8',
 aimEnemy:'M5 18L18 3l3-1-1 5L7 20M3 14l7 7M2 22l4-4',
 stay:'M12 2v4m0 12v4M2 12h4m12 0h4M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
 stats:'M4 4h16v16H4zM8 15v-3m4 3V8m4 7v-5',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 menu:'M3 6h18M3 12h13M3 18h18',
 rewind:'M6 8H1V3M2 8a10 10 0 1 1 0 9M12 6v6l4 2',
 attack:'M5 18L18 3l3-1-1 5L7 20M3 14l7 7M2 22l4-4',
 skills:'M3 3l18 18M16 1v8m-4-4h8M5 13v8m-4-4h8M4 3l3-1 3 4-4 4-4-4z',
 meal:'M3 11h18l-2 10H5zM7 11c0-10 10-10 10 0M9 14v4m6-4v4',
 wait:'M4 3h16M4 21h16M6 3q0 7 6 9-6 3-6 9m12 0q0-6-6-9 6-2 6-9M9 7h6',
 guide:'M12 21C7 17 5 18 2 18V4q6-1 10 3 4-4 10-3v14c-3 0-5-1-10 3V7',
 end:'M3 4l10 8-10 8zM15 4l7 8-7 8',
 forecast:'M1 12Q12-5 23 12 12 29 1 12M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 cancel:'M8 5l-6 6 6 6M3 11h11q7 0 7 8',
 confirm:'M3 12l6 6L21 5',center:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 1v6m0 10v6M1 12h6m10 0h6',
 swap:'M3 7h18l-4-4m4 14H3l4 4',
 secret:'M12 2Q4 12 12 20Q20 12 12 2ZM12 20Q2 19 2 8Q11 10 12 20ZM12 20Q22 19 22 8Q13 10 12 20ZM3 21H21',
 in:'M4 12h16M12 4v16',out:'M4 12h16',flag:'M5 22V2c7-3 7 5 16 1v11c-9 4-9-4-16-1',
 moon:'M18 17A10 10 0 0 1 7 3a10 10 0 1 0 14 14zM17 2v9m-4-4h8',
 heart:'M12 21L3 12C-2 4 7 0 12 7c5-7 14-3 9 5z',
 forge:'M3 19 13 9l3 3L6 22zm6-14 4-3 9 9-3 4z'
};
export const glyph=id=>paths[id]?'<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>':'';
