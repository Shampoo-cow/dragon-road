window.SPRITES = {};
window.MON = {"B_beetle": {"cw": 295, "ch": 226, "ax": 148, "ay": 224, "bh": 280}, "B_boar": {"cw": 292, "ch": 246, "ax": 146, "ay": 244, "bh": 280}, "B_golem": {"cw": 328, "ch": 303, "ax": 164, "ay": 301, "bh": 280}, "B_knight": {"cw": 287, "ch": 272, "ax": 144, "ay": 270, "bh": 280}, "B_wyrm": {"cw": 287, "ch": 278, "ax": 141, "ay": 133, "bh": 280}, "B_wyvern": {"cw": 289, "ch": 278, "ax": 145, "ay": 135, "bh": 280}, "ant": {"cw": 128, "ch": 91, "ax": 64, "ay": 89, "bh": 124}, "archer": {"cw": 134, "ch": 119, "ax": 67, "ay": 117, "bh": 124}, "ballista": {"cw": 129, "ch": 110, "ax": 65, "ay": 108, "bh": 124}, "bat": {"cw": 160, "ch": 153, "ax": 81, "ay": 68, "bh": 124}, "bear": {"cw": 128, "ch": 99, "ax": 64, "ay": 97, "bh": 124}, "boar": {"cw": 129, "ch": 106, "ax": 65, "ay": 104, "bh": 124}, "caterpillar": {"cw": 131, "ch": 97, "ax": 66, "ay": 95, "bh": 124}, "goblin": {"cw": 133, "ch": 133, "ax": 67, "ay": 131, "bh": 124}, "hydra": {"cw": 132, "ch": 119, "ax": 66, "ay": 117, "bh": 124}, "knight": {"cw": 132, "ch": 135, "ax": 66, "ay": 133, "bh": 124}, "ladybug": {"cw": 129, "ch": 111, "ax": 65, "ay": 109, "bh": 124}, "mage": {"cw": 126, "ch": 136, "ax": 63, "ay": 134, "bh": 124}, "mushroom": {"cw": 129, "ch": 111, "ax": 65, "ay": 109, "bh": 124}, "ogre": {"cw": 117, "ch": 133, "ax": 59, "ay": 131, "bh": 124}, "rabbit": {"cw": 132, "ch": 120, "ax": 66, "ay": 118, "bh": 124}, "skeleton": {"cw": 105, "ch": 131, "ax": 53, "ay": 129, "bh": 124}, "slime": {"cw": 144, "ch": 103, "ax": 72, "ay": 101, "bh": 124}, "snail": {"cw": 130, "ch": 107, "ax": 65, "ay": 105, "bh": 124}, "snake": {"cw": 129, "ch": 133, "ax": 65, "ay": 131, "bh": 124}, "spider": {"cw": 130, "ch": 110, "ax": 65, "ay": 108, "bh": 124}, "titan": {"cw": 134, "ch": 131, "ax": 67, "ay": 129, "bh": 124}, "treant": {"cw": 131, "ch": 139, "ax": 66, "ay": 137, "bh": 124}, "wasp": {"cw": 134, "ch": 138, "ax": 66, "ay": 73, "bh": 124}, "wolf": {"cw": 129, "ch": 108, "ax": 65, "ay": 106, "bh": 124}};
window.DECO = {"deco2": [[374, 289], [374, 249], [374, 254], [374, 290], [368, 374], [292, 374], [261, 374], [374, 365]], "deco3": [[374, 275], [374, 278], [374, 288], [374, 276], [344, 374], [330, 374], [340, 374], [267, 374]], "deco4": [[374, 333], [374, 300], [374, 321], [374, 347], [353, 374], [366, 374], [374, 373], [347, 374]], "deco0": [[374, 238], [374, 271], [374, 202], [374, 229], [365, 374], [374, 316], [365, 374], [374, 325]], "deco1": [[374, 231], [374, 310], [374, 299], [374, 198], [374, 373], [287, 374], [374, 347], [290, 374]]};
// v19 수묵 그림 (임시 아님: 그림 세션 가공본). 이무기 1~4단계는 같은 F3 시트를 쓴다(단계별 시트가 나오면 src만 바꾼다)
(() => {
  Object.assign(window.MON, { changgwi: { cw: 137, ch: 154, ax: 68, ay: 152, bh: 146 }, dokkaebibul: { cw: 122, ch: 158, ax: 66, ay: 86, bh: 124 }, dalgyal: { cw: 131, ch: 163, ax: 66, ay: 155, bh: 124 } });
  Object.assign(window.DECO, { ink0: [[374, 242], [374, 192], [374, 170], [374, 189], [250, 374], [309, 374], [349, 374], [317, 374]], ink1: [[374, 250], [374, 210], [374, 183], [374, 200], [235, 374], [236, 374], [291, 374], [217, 374]] }); })();

// v19 본 생성 첫 묶음 (art_source/v19_ink/게임용, 2026-12-06): 옛 파일은 그대로 두고 assets/ink/ 의 새 파일을 src 로 가리킨다
(() => {
  window.SPRITES['baby'] = Object.assign({"cw": 153, "ch": 165, "ax": 75, "ay": 83, "bh": 150, "vk": 1.3}, { src: 'ink/d_baby.webp' });
  window.SPRITES['imugi_1'] = Object.assign({"cw": 165, "ch": 176, "ax": 89, "ay": 84, "bh": 165, "vk": 1.3}, { src: 'ink/d_imugi_1.webp' });
  window.SPRITES['imugi_2'] = Object.assign({"cw": 221, "ch": 201, "ax": 112, "ay": 99, "bh": 190, "vk": 1.3}, { src: 'ink/d_imugi_2.webp' });
  window.SPRITES['imugi_3'] = Object.assign({"cw": 247, "ch": 239, "ax": 125, "ay": 118, "bh": 225, "vk": 1.3}, { src: 'ink/d_imugi_3.webp' });
  window.SPRITES['imugi_4'] = Object.assign({"cw": 271, "ch": 281, "ax": 142, "ay": 136, "bh": 265, "vk": 1.3}, { src: 'ink/d_imugi_4.webp' });
  window.MON['rabbit'] = Object.assign({"cw": 136, "ch": 150, "ax": 68, "ay": 142, "bh": 124}, { src: 'ink/m_rabbit.webp' });
  window.MON['bat'] = Object.assign({"cw": 162, "ch": 140, "ax": 81, "ay": 68, "bh": 124}, { src: 'ink/m_bat.webp' });
  window.MON['mushroom'] = Object.assign({"cw": 146, "ch": 137, "ax": 73, "ay": 129, "bh": 124}, { src: 'ink/m_mushroom.webp' });
  window.MON['wolf'] = Object.assign({"cw": 111, "ch": 140, "ax": 56, "ay": 132, "bh": 124}, { src: 'ink/m_wolf.webp' });
  window.MON['boar'] = Object.assign({"cw": 141, "ch": 132, "ax": 71, "ay": 124, "bh": 124}, { src: 'ink/m_boar.webp' });
  window.MON['B_boar'] = Object.assign({"cw": 304, "ch": 282, "ax": 152, "ay": 272, "bh": 280}, { src: 'ink/m_B_boar.webp' });
  window.MON['ant'] = Object.assign({"cw": 150, "ch": 168, "ax": 75, "ay": 160, "bh": 124}, { src: 'ink/m_ant.webp' });
  window.MON['caterpillar'] = Object.assign({"cw": 141, "ch": 152, "ax": 71, "ay": 144, "bh": 124}, { src: 'ink/m_caterpillar.webp' });
  window.MON['snail'] = Object.assign({"cw": 125, "ch": 143, "ax": 63, "ay": 135, "bh": 124}, { src: 'ink/m_snail.webp' });
  window.MON['slime'] = Object.assign({"cw": 143, "ch": 140, "ax": 72, "ay": 132, "bh": 124}, { src: 'ink/m_slime.webp' });
  window.MON['B_beetle'] = Object.assign({"cw": 300, "ch": 223, "ax": 150, "ay": 213, "bh": 280}, { src: 'ink/m_B_beetle.webp' });
  window.MON['goblin'] = Object.assign({"cw": 128, "ch": 140, "ax": 64, "ay": 132, "bh": 124}, { src: 'ink/m_goblin.webp' });
  window.MON['skeleton'] = Object.assign({"cw": 109, "ch": 154, "ax": 55, "ay": 146, "bh": 124}, { src: 'ink/m_skeleton.webp' });
  window.MON['spider'] = Object.assign({"cw": 146, "ch": 112, "ax": 73, "ay": 104, "bh": 124}, { src: 'ink/m_spider.webp' });
  window.MON['bear'] = Object.assign({"cw": 142, "ch": 132, "ax": 71, "ay": 124, "bh": 124}, { src: 'ink/m_bear.webp' });
  window.MON['ogre'] = Object.assign({"cw": 133, "ch": 145, "ax": 67, "ay": 137, "bh": 124}, { src: 'ink/m_ogre.webp' });
  window.MON['treant'] = Object.assign({"cw": 142, "ch": 149, "ax": 71, "ay": 141, "bh": 124}, { src: 'ink/m_treant.webp' });
  window.MON['B_golem'] = Object.assign({"cw": 313, "ch": 309, "ax": 157, "ay": 299, "bh": 280}, { src: 'ink/m_B_golem.webp' });
  window.MON['knight'] = Object.assign({"cw": 135, "ch": 153, "ax": 68, "ay": 145, "bh": 124}, { src: 'ink/m_knight.webp' });
  window.MON['archer'] = Object.assign({"cw": 131, "ch": 145, "ax": 66, "ay": 137, "bh": 124}, { src: 'ink/m_archer.webp' });
  window.MON['mage'] = Object.assign({"cw": 140, "ch": 136, "ax": 70, "ay": 128, "bh": 124}, { src: 'ink/m_mage.webp' });
  window.MON['ballista'] = Object.assign({"cw": 144, "ch": 124, "ax": 72, "ay": 116, "bh": 124}, { src: 'ink/m_ballista.webp' });
  window.MON['B_knight'] = Object.assign({"cw": 309, "ch": 279, "ax": 155, "ay": 269, "bh": 280}, { src: 'ink/m_B_knight.webp' });
  window.MON['titan'] = Object.assign({"cw": 147, "ch": 151, "ax": 74, "ay": 143, "bh": 124}, { src: 'ink/m_titan.webp' });
  window.MON['hydra'] = Object.assign({"cw": 140, "ch": 125, "ax": 70, "ay": 117, "bh": 124}, { src: 'ink/m_hydra.webp' });
  window.MON['B_wyvern'] = Object.assign({"cw": 342, "ch": 357, "ax": 167, "ay": 194, "bh": 280}, { src: 'ink/m_B_wyvern.webp' });
  window.MON['B_wyrm'] = Object.assign({"cw": 285, "ch": 309, "ax": 142, "ay": 156, "bh": 280}, { src: 'ink/m_B_wyrm.webp' });
  Object.assign(window.DECO, {"ink3x": [[374, 260], [374, 267], [0, 0], [0, 0], [374, 372], [0, 0], [0, 0], [0, 0]], "ink2": [[374, 265], [374, 247], [374, 255], [374, 266], [333, 374], [257, 374], [237, 374], [306, 374]], "ink3": [[374, 206], [374, 241], [374, 209], [374, 365], [352, 374], [338, 374], [374, 356], [327, 374]], "ink4": [[374, 195], [374, 206], [374, 192], [374, 222], [240, 374], [364, 374], [374, 350], [222, 374]], "ink3n": [[374, 241], [374, 365], [374, 289], [374, 247], [374, 349], [266, 374], [327, 374], [249, 374]], "ink3_\ubb36\uc74c4": [[374, 271], [374, 177], [374, 209], [374, 212], [239, 374], [230, 374], [205, 374], [221, 374]]});
})();

// v30 새 그림 애니 시트 칸 정보 (tools/t133_anim_sheet.py → t134_anim_meta.py): cw·ch 칸, ax·ay 기준점(옛 똬리 그림과 같은 자리), nm 이동 칸 수, ni 멈춤 칸 수, cols 열
window.ANIM = {"an_baby":{"cw":305,"ch":138,"ax":182.8,"ay":68.8,"nm":12,"ni":4,"cols":4,"mv":[107.6,41.6,140.0,45.3,-210.0,40.8],"id":[25.8,-49.9,51.0,-45.0,-57.0,48.5],"wl":176.0,"crawl":1,"sf":0.85,"rim":1},"an_imugi_1":{"cw":293,"ch":150,"ax":175.1,"ay":74.8,"nm":12,"ni":4,"cols":4,"mv":[102.8,54.0,133.0,60.4,-203.0,50.4],"id":[31.0,-54.5,59.0,-53.4,-62.0,54.0],"wl":169.0,"crawl":1,"sf":0.85,"rim":1},"an_imugi_2":{"cw":312,"ch":150,"ax":186.8,"ay":75.0,"nm":12,"ni":4,"cols":4,"mv":[124.9,57.1,163.0,66.2,-244.0,52.2],"id":[42.0,-62.6,75.0,-57.0,-76.0,62.1],"wl":204.5,"crawl":1,"sf":0.75,"rim":1},"an_imugi_3":{"cw":294,"ch":155,"ax":176.2,"ay":76.7,"nm":12,"ni":4,"cols":4,"mv":[134.0,67.9,176.0,93.0,-266.0,60.3],"id":[38.7,-71.5,78.0,-64.0,-96.0,80.1],"wl":222.5,"crawl":1,"sf":0.65,"rim":1},"an_imugi_4":{"cw":289,"ch":166,"ax":172.8,"ay":82.8,"nm":12,"ni":4,"cols":4,"mv":[145.4,75.3,189.0,81.8,-284.0,71.4],"id":[49.9,-79.9,95.0,-74.9,-109.0,94.6],"wl":237.0,"crawl":1,"sf":0.6,"rim":1}};
// D: 새 멈춤 그림(an_*_v24)의 기준점. 이동(mv)·칸 크기·ax·ay 는 그대로 (도구: build_d2.py)
window.ANIM24 = {"an_baby":{"id":[21.1,-59.9,47.3,-62.6,-77.4,33.5]},"an_imugi_1":{"id":[4.5,-58.8,32.8,-58.6,-106.0,36.1]},"an_imugi_2":{"id":[-2.2,-69.8,30.9,-71.3,-121.1,31.9]},"an_imugi_3":{"id":[-6.0,-69.5,33.5,-65.1,-138.8,41.9]},"an_imugi_4":{"id":[-10.3,-79.4,33.7,-81.5,-161.3,49.9]}};
