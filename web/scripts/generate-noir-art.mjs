/** ORION's editable vector sets. Hard light, consistent planes, no raster noise. */
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const out = 'public/assets/art/noir';
mkdirSync(out, { recursive: true });
const ink = '#101b22', edge = '#516468', paper = '#d9ccad', amber = '#dfb779';
const rect = (x,y,w,h,fill,stroke='none',sw=2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const path = (d,fill='none',stroke=ink,sw=2) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const line = (x,y,a,b,color=edge,sw=2) => path(`M${x} ${y}L${a} ${b}`,'none',color,sw);
const text = (x,y,s,size=18,color=paper) => `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" fill="${color}">${s}</text>`;
const group = (x,y,scale,body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const ellipse = (x,y,rx,ry,fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const svg = (body,title,viewBox='0 0 1600 900') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img"><title>${title}</title>${body}</svg>\n`;
const save = (name,body,title) => writeFileSync(`${out}/${name}.svg`,svg(body,title));

function room() {
  return rect(0,0,1600,900,'#192a32')
    + path('M0 0H1600L1430 90H190Z','#1b2a31','none')
    + path('M190 90H1430V615H190Z','#34464b','none')
    + path('M0 0L190 90V615L0 900Z','#24373f','none')
    + path('M1430 90L1600 0V900L1430 615Z','#25363c','none')
    + path('M190 615H1430L1600 900H0Z','#243139','none')
    + path('M190 597H1430V615H190Z','#17272e','none')
    + line(190,90,1430,90,'#536063',3)
    + [80,390,750,1110,1500].map(x=>line(800+(x-800)*.34,615,x,900,'#3b4647',2)).join('')
    + line(120,710,1480,710,'#3b4647') + line(55,820,1545,820,'#3b4647')
    + line(190,90,190,597,'#6b7672',2)
    + path('M1000 90H1430V615H1260Z','#304146','none');
}
function windowArt(x,y,w,h) {
  const skyline = Array.from({length:9},(_,i)=>{
    const bx=15+i*57, bh=80+(i*43)%137, by=h-bh;
    return rect(bx,by,47,bh,i%2?'#203943':'#152f3b')
      + Array.from({length:Math.floor(bh/30)},(_,j)=>[0,1,2].map(k=>((i+j+k)%4===0?'':rect(bx+7+k*12,by+13+j*29,4,8,(i+j)%3===0?'#b39365':'#49616a'))).join('')).join('');
  }).join('');
  return group(x,y,1,rect(-13,-13,w+26,h+26,'#172a32')+rect(-5,-5,w+10,h+10,'#6c7977')
    + rect(0,0,w,h,'#2b4854')+`<svg width="${w}" height="${h}" viewBox="0 0 530 ${h}" preserveAspectRatio="none">${skyline}</svg>`
    + path(`M0 0H${w*.6}L${w*.25} ${h}H0Z`,'#c4d0c4','none').replace('fill="#c4d0c4"','fill="#c4d0c4" opacity=".06"')
    + rect(w*.48,0,9,h,'#142c36')+rect(0,h*.51,w,8,'#142c36')
    + Array.from({length:7},(_,i)=>rect(0,12+i*22,w,9,'#192d34')+line(0,12+i*22,w,12+i*22,'#72807a',1)).join('')
    + line(w-26,0,w-26,h*.58,'#b5b49e',1)+ellipse(w-26,h*.58,3,7,'#c5b992')
    + path(`M-17 ${h+5}H${w+15}L${w+27} ${h+20}H-28Z`,'#77827b',ink));
}
function door(x,y,w,h,label='LỐI RA',open=false) {
  return group(x,y,1,rect(-12,-12,w+24,h+22,'#13252d')+rect(-5,-5,w+10,h+10,'#6a7773')
    + rect(0,0,w,h,open?'#a1b7ae':'#263a40')
    + path(`M12 10H${w-12}V${h-12}H12Z`,'none','#405358',2)
    + (open?path(`M0 0L${w*.68} 32V${h-22}L0 ${h}Z`,'#40585a',ink):'')
    + rect(w*.15,32,w*.7,36,'#bda477')+text(w*.15+12,57,label,17,ink)
    + rect(w-41,h*.56,11,45,'#15272d')+path(`M${w-35} ${h*.56+14}h-37v8h37Z`,'#afa88c',ink)
    + rect(20,h-74,w-40,52,'#31464b')
    + Array.from({length:5},(_,i)=>line(30,h-66+i*8,w-30,h-66+i*8,'#162930',2)).join('')
    + line(0,h,w,h,amber,3));
}
function phone(x,y,s=1) {
  const cord = Array.from({length:28},(_,i)=>{
    const t=i/27, u=1-t;
    const cx=u*u*u*29+3*u*u*t*(-60)+3*u*t*t*25+t*t*t*(-35);
    const cy=u*u*u*136+3*u*u*t*167+3*u*t*t*208+t*t*t*246;
    return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="5" ry="7" fill="none" stroke="#12252c" stroke-width="3"/>`
      +path(`M${(cx-4).toFixed(1)} ${cy.toFixed(1)}q0-6 5-6`,'none','#869183',1.2);
  }).join('');
  return group(x,y,s,
    ellipse(140,151,157,27,'#172124')
    + path('M28 18L251 6L279 127L6 150Z','#586760',ink,3)
    + path('M6 150L279 127V146L7 170Z','#293a3b',ink,3)
    + line(16,150,270,128,'#a8ac8c',2)
    + path('M106 30L226 24L231 58L108 66Z','#132d32','#78887e',3)
    + path('M116 36L216 31L220 50L117 58Z','#9ba98b','none')
    + text(130,51,'ORION',11,'#324d46')
    + Array.from({length:12},(_,i)=>{const xx=115+i%3*37, yy=78+Math.floor(i/3)*17;return path(`M${xx} ${yy}l27-2 2 11-28 3Z`,'#b2b3a0',ink,1);}).join('')
    + path('M41 25C29 52 24 95 31 128L58 128L68 105L52 98L62 55L77 55L78 30Z','#182a2e','#a2aa92',2)
    + path('M39 30C30 68 28 91 35 121','none','#61736c',5)
    + [0,1,2].map(i=>line(40+i*6,39,37+i*6,49,'#718279',1.5)).join('')
    + [0,1,2].map(i=>line(35+i*6,112,34+i*6,120,'#718279',1.5)).join('')
    + cord);
}
function paperSheet(x,y,w=140,h=68) {
  return group(x,y,1,path(`M4 8L${w} 0L${w+6} ${h}L0 ${h+7}Z`,'#162128','none')
    +path(`M0 0L${w-8} -8L${w} ${h-6}L-6 ${h}Z`,paper,ink,1)
    +[0,1,2].map(i=>line(13,15+i*12,w-25-i%2*18,6+i*12,'#8c8b77',2)).join(''));
}
function desk(x=130,y=568,w=1340) {
  return group(x,y,1,path(`M70 0L${w-150} -38L${w} 178L0 225Z`,'#8b7356',ink,3)
    +path(`M0 225L${w} 178V199L0 249Z`,'#554738',ink,3)
    +path(`M18 248L50 247V332H18Z`,'#283337',ink)
    +path(`M${w-39} 200L${w-14} 199V311L${w-39} 317Z`,'#283337',ink)
    +line(5,226,w-5,180,'#c1a375',2)
    +path(`M58 13L${w-148} -23`,'none','#b29770',2)
    +line(220,199,w-90,167,'#a18762',1));
}
function lamp(x,y,s=1) {
  return group(x,y,s,ellipse(0,0,54,13,'#273735')+ellipse(0,-5,49,10,'#6a7568')
    +path('M0-8L-21-90L37-164','none','#182b30',13)+path('M0-8L-21-90L37-164','none','#8c9580',4)
    +ellipse(-21,-90,9,9,'#bdba93')
    +path('M9-172L83-174L117-131L-12-122Z','#233f40','#17292d',3)
    +path('M-12-122L117-131L114-120L-9-111Z','#dbbb7d','#192d30',2));
}
function plant(x,y,s=1) {
  return group(x,y,s,ellipse(0,175,63,13,'#17272b')
    +path('M-48 92H48L33 176H-30Z','#9a7756',ink,3)
    +path('M-48 92H-9L-6 176H-30Z','#6f5b48','none')+ellipse(0,93,48,12,'#494a3c')
    +path('M0 100L-7-47M-1 71L45 5M-3 58L-57 17M-2 43L25-73','none','#89967a',3)
    +path('M-5-32C-58-66-53-100-13-76L-5-32M-1 64C-64 55-91 16-57 17Q-19 20-1 64M5 57C64 50 79 4 45 5Q18 14 5 57M11-14C56-37 53-83 25-73Q10-56 11-14','#4e7061','#223c37',2)
    +line(-3,42,-39,25,'#a0a880',1));
}
function keyboard(x,y,s=1) {
  return group(x,y,s,path('M18 0L325-10L350 61L0 74Z','#1b2b31',ink,3)
    +path('M18 0L325-10L350 54L0 67Z','#63746c','#223438',2)
    +Array.from({length:39},(_,i)=>{const r=Math.floor(i/13),cx=22+i%13*23-r*5,cy=11+r*15;return path(`M${cx} ${cy}l17-1 3 9-18 1Z`,'#acb3a0','#384d49',1)}).join('')
    +path('M95 53l144-5 3 8-147 6Z','#a4ac99',ink,1));
}
function mug(x,y) {
  return group(x,y,1,ellipse(0,58,58,14,'#414736')+path('M34 0C94-19 90 54 33 41','none','#1b3033',13)
    +path('M40 3C77-8 78 42 40 38','none','#ac9672',6)
    +path('M-37-4L-32 51Q1 73 35 48L39-7Z','#b59c72','#243537',3)
    +path('M-37-4L-32 51Q-16 61-7 58L-11-5Z','#8c7a5c','none')
    +ellipse(1,-6,38,12,'#d1bd91')+ellipse(1,-6,30,8,'#393f35')
    +path('M-25 8L-21 42','none','#d3bb8d',3)
    +path('M-30-9Q-3-20 28-11','none','#e2cf9e',2)
    +paperSheet(-14,-65,27,55));
}
function photograph(x,y) {
  return group(x,y,1,path('M127 13L174 145L138 150Z','#162b31',ink,2)
    +path('M7 5L142 0L158 149L0 158Z','#182a2f',ink,3)
    +path('M7 5L142 0M7 5L0 158','none','#71817a',3)
    +path('M16 15L131 11L144 136L11 145Z','#b0aa8c',ink,2)
    +path('M25 24L120 21L132 122L21 131Z','#507075','none')
    +path('M22 101L59 71L83 90L101 63L132 122L21 131Z','#a3b2a4','none')
    +path('M27 30L87 25L65 120L23 128Z','#c5c9b5','none').replace('fill="#c5c9b5"','fill="#c5c9b5" opacity=".13"')
    +paperSheet(135,65,30,61));
}
const roomShell = room();
const officeWindow = [305,100,510,332];
// Only the exposed glass is opaque in these alpha masks; slats and mullions stay dry.
function rainMask(x,y,w,h) {
  const gaps = [[0,12], ...Array.from({length:6},(_,i)=>[21+i*22,34+i*22]), [153,h*.51], [h*.51+8,h]];
  return gaps.map(([top,bottom]) => rect(x,y+top,w*.48,bottom-top,'white')
    + rect(x+w*.48+9,y+top,w*.52-9,bottom-top,'white')).join('');
}
const glass = rainMask(...officeWindow);
save('office_rain_mask',glass,'Vùng kính nhìn ra mưa');
writeFileSync(`${out}/title_rain_mask_m.svg`,svg(glass,'Vùng kính nhìn ra mưa','450 0 1000 900'));
const office = roomShell
  + door(34,188,125,468,'BẢO VỆ')
  + windowArt(...officeWindow)
  + path('M304 451L815 451L1242 685L316 721Z','#b7c1a0','none').replace('fill="#b7c1a0"','fill="#b7c1a0" opacity=".08"')
  + door(1100,150,260,441,'LỐI RA')
  + rect(1171,112,112,17,'#d5b876')
  + path('M1171 130H1283L1370 272H1090Z','#d5b876','none').replace('fill="#d5b876"','fill="#d5b876" opacity=".045"')
  + rect(885,153,118,138,'#26373b','#526566',2)+paperSheet(901,171,82,105)
  + line(879,325,1054,325,'#54676a',2)+line(1054,325,1054,580,'#54676a',2)
  + plant(247,419,.78)
  + path('M765 550C729 449 893 431 912 548L932 673H760Z','#192c32','#3d5255',3)
  + desk()
  + path('M940 465L1072 453L1375 697L605 727Z','#cfb382','none').replace('fill="#cfb382"','fill="#cfb382" opacity=".22"')
  + [0,1,2,3].map(i=>path(`M${330+i*75} 571L${360+i*75} 571L${568+i*75} 733L${524+i*75} 733Z`,'#263739','none').replace('fill="#263739"','fill="#263739" opacity=".22"')).join('')
  + lamp(990,591,.93)
  + phone(270,550,.87)
  + paperSheet(610,719,126,33)+keyboard(595,646,.87)
  + photograph(1290,510)
  + mug(1165,672)
  + group(820,761,.9,path('M0 0L225-9L240 47L-15 58Z','#4a6259',ink,2)+paperSheet(23,9,175,25))
  + path('M80 900L130 812L261 808L307 900Z','#12232a','none');
save('office_hub',office,'Văn phòng tầng bảy trong đêm: đèn bàn, điện thoại, vật chứng và cửa thoát hiểm');
save('title',office,'Văn phòng sau giờ làm, một hồ sơ còn mở dưới ánh đèn');
writeFileSync(`${out}/title_m.svg`,svg(office,'Văn phòng tầng bảy','450 0 1000 900'));

// Matching lighting and material language for the remaining playable rooms.
function monitor(x,y,w,h,index=1) {
  return group(x,y,1,rect(-8,-8,w+16,h+24,'#11242c','#6d7f7a',2)+rect(0,0,w,h,'#4b6a69')
    +path(`M0 ${h}L${w*.3} ${h*.5}H${w*.7}L${w} ${h}`,'#304b4e','none')
    +path(`M0 0L${w*.3} ${h*.22}V${h*.5}M${w} 0L${w*.7} ${h*.22}V${h*.5}`,'none','#9aaea0',2)
    +line(w*.3,h*.22,w*.7,h*.22,'#9aaea0',2)
    +text(10,22,`CAM ${String(index).padStart(2,'0')}`,11,'#c4d3b8')
    +rect(w-24,h+6,8,3,'#8bb7a0'));
}
const guard = roomShell+door(400,145,132,398,'KHO')
  +rect(625,81,662,394,'#1a2c32','#4f6262',3)
  +Array.from({length:6},(_,i)=>monitor(650+i%3*209,108+Math.floor(i/3)*177,188,145,i+1)).join('')
  +path('M650 480H1255L1340 707L494 744Z','#789d92','none').replace('fill="#789d92"','fill="#789d92" opacity=".08"')
  +desk(101,570,1190)+phone(155,552,.91)+keyboard(680,614,.88)
  +paperSheet(955,605,117,62)+rect(1104,550,160,105,'#52615b',ink,3)+rect(1160,583,55,9,'#a6a78f')
  +rect(1370,124,181,592,'#3d5053',ink,4)
  +[0,1,2].map(i=>rect(1383,139+i*185,153,168,'#415657',ink,2)+rect(1438,185+i*185,54,27,'#b8b496')+rect(1441,227+i*185,49,8,'#192c30')).join('')
  +path('M645 840H603l14-13m-14 13 14 13','none','#b6c3bb',3);
save('guard_room',guard,'Phòng bảo vệ, sáu góc camera và tủ hồ sơ');
const binders = (x,y,n) => Array.from({length:n},(_,i)=>rect(x+i*36,y,27,104,i%3?'#7e8d80':'#b6a17c',ink,2)+rect(x+i*36+6,y+20,15,39,'#d3cbb2')+ellipse(x+i*36+14,y+85,4,4,ink)).join('');
const archive = roomShell+rect(80,105,390,471,'#243940',ink,4)
  +[0,1,2].map(i=>rect(92,120+i*146,366,127,'#152b33')+binders(107,139+i*146,9)+rect(85,249+i*146,380,12,'#77847a')).join('')
  +group(150,170,1,rect(0,0,160,127,'#c5b89a',ink,2)+rect(-6,-5,172,22,'#dfcfac',ink,2)+rect(28,47,92,35,'#985747')+text(45,71,'0711',23,paper))
  +door(1255,232,168,376,'TECH')+desk(500,575,645)
  +rect(718,349,285,201,'#596d69',ink,4)+rect(737,367,246,159,'#142f32')
  +text(754,395,'ORION / ARCHIVE',15,'#a3b9a5')+[0,1,2,3].map(i=>line(755,422+i*23,936-i%2*41,422+i*23,'#789c86',3)).join('')
  +rect(830,551,52,39,'#415953')+path('M783 589H932L952 606H763Z','#70877a',ink)
  +keyboard(711,628,.7)+desk(109,691,345)+phone(175,580,.87)
  +path('M645 840H603l14-13m-14 13 14 13','none','#b6c3bb',3);
save('archive_room',archive,'Kho lưu trữ với hồ sơ 0711 và máy tính đang mở');
const rack = rect(730,63,188,345,'#182c33','#6c8179',3)
  +Array.from({length:8},(_,i)=>rect(746,80+i*39,155,30,'#3f5556',ink,2)+[0,1,2].map(j=>rect(758+j*13,91+i*39,5,4,j===0?'#b6ae78':'#86ac96')).join('')+line(812,92+i*39,881,92+i*39,'#192e34',2)).join('')
  +path('M864 96C936 153 772 146 864 213S785 290 868 364','none','#c19d68',4)
  +path('M838 96C790 176 914 195 829 273S859 335 836 368','none','#789b94',4);
const tech = roomShell+rack+paperSheet(936,124,73,193)+desk(105,666,539)+phone(180,634,.87)
  +rect(1127,184,239,276,'#1b3037','#647972',3)+[0,1,2,3].map(i=>rect(1144,205+i*59,203,43,'#354b50',ink,2)+line(1162,225+i*59,1301,225+i*59,'#1b3037',3)).join('')
  +path('M1055 612H1250L1370 900H936Z','#12252c','none')
  +text(652,774,'Đến cửa thoát hiểm',23,'#c5bd9e')+path('M935 765H991l-14-13m14 13-14 13','none',amber,3)
  +text(65,848,'Về kho lưu trữ',22,'#b6c3bb');
save('minh_room',tech,'Phòng kỹ thuật, tủ đấu dây và ghi chú của Minh');
const keypad = group(934,224,1,rect(-10,-10,248,385,'#1a2c32','#78867a',3)+rect(0,0,228,361,'#536861',ink,2)
  +rect(20,22,188,68,'#132f32')+text(40,63,'NHẬP MÃ',20,'#b3c8a9')
  +Array.from({length:12},(_,i)=>rect(24+i%3*62,112+Math.floor(i/3)*52,52,41,'#a1ae98',ink,2)+text(42+i%3*62,140+Math.floor(i/3)*52,String([1,2,3,4,5,6,7,8,9,'*',0,'#'][i]),22,ink)).join(''));
const exitRoom = roomShell+door(438,124,422,585,'CỬA THOÁT HIỂM')+keypad
  +path('M924 410H902V93H820','none','#b6a074',5)+rect(550,76,194,22,amber)
  +path('M554 100H745L970 693H314Z','#c3b17e','none').replace('fill="#c3b17e"','fill="#c3b17e" opacity=".06"')
  +path('M645 840H603l14-13m-14 13 14 13','none','#b6c3bb',3);
save('door_room',exitRoom,'Cửa thoát hiểm, đầu đọc và bàn phím đang chờ mã');
save('intro_1',office,'Văn phòng vắng người sau giờ làm');
save('intro_2',roomShell+door(520,110,510,650,'TẦNG 7')+rect(650,65,220,18,'#bb7157'),'Cửa tầng bảy vừa bị khóa');
save('intro_3',roomShell+desk(120,530,1360)+phone(600,325,2.2),'Điện thoại nội bộ vẫn hoạt động');
save('intro_4',exitRoom,'Khóa cửa yêu cầu ba chữ số');
save('end_win',roomShell+door(520,110,510,650,'LỐI RA',true)+path('M520 760H1030L1320 900H240Z','#b6bf9f','none')+paperSheet(190,630,270,157),'Cửa mở, hồ sơ được giữ lại');
save('end_alarm',roomShell+door(520,110,510,650,'TẦNG 7')+rect(650,65,220,18,'#bb7157'),'Tầng bảy được bàn giao cho an ninh');
save('end_police',roomShell+door(520,110,510,650,'LỐI RA',true)+paperSheet(210,620,260,160)+rect(1160,636,212,137,'#536d78')+text(1184,707,'HỖ TRỢ',29,paper),'Đã liên lạc với tổ hỗ trợ, hồ sơ được giữ lại');

const file = 'src/data/scenes.json';
let source = readFileSync(file,'utf8').replaceAll('/assets/art/flat/','/assets/art/noir/');
for (const name of ['title','intro_1','office_hub']) {
  const desktop = `"desktop": "/assets/art/noir/${name}.svg"`;
  const start = source.indexOf(desktop);
  const end = source.indexOf('}',start);
  if (!source.slice(start,end).includes('"rainMask"')) {
    source = source.replace(desktop, `${desktop},\n            "rainMask": "/assets/art/noir/office_rain_mask.svg"${name === 'title' ? ',\n            "mobileRainMask": "/assets/art/noir/title_rain_mask_m.svg"' : ''}`);
  }
}
const coords = {
  hs_phone:[15,59,18,23],hs_phone_locked:[15,59,18,23],hs_window:[18,9,34,44],
  hs_door_main:[68,15,18,52],hs_door_main_locked:[68,15,18,52],
  hs_door_side:[1,18,10,57],hs_door_side_locked:[1,18,10,57],
  hs_scrap_keyboard:[36,70,22,14],hs_scrap_mug:[69,65,9,19],hs_scrap_frame:[80,55,12,22],
  hs_secret_plant:[11,36,8,29],hs_assemble:[49,83,19,9],
};
for(const [id, [x,y,w,h]] of Object.entries(coords)) {
  const idIndex=source.indexOf(`"id": "${id}"`);
  if(idIndex<0) throw new Error(`Missing hotspot ${id}`);
  const start=source.indexOf('{',source.indexOf('"shape":',idIndex));
  let end=start,depth=0;
  do { if(source[end]==='{') depth++; if(source[end]==='}') depth--; end++; } while(depth>0 && end<source.length);
  source=source.slice(0,start)+`{ "kind": "rect", "rect": { "x": ${x}, "y": ${y}, "w": ${w}, "h": ${h} } }`+source.slice(end);
}
writeFileSync(file,source);
console.log('Wrote 14 noir SVG scenes, 2 rain masks, and aligned the office hotspots.');
