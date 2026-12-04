export const SKETCH_PROMPTS = [
  '熬夜加班的猫',
  '第一次约会穿搭',
  '奇怪的外星人',
  '周末躺平的我',
  '早八赶地铁的打工人',
  '偷偷吃宵夜被抓包',
  '穿着西装去买菜',
  '正在相亲的奥特曼',
  '健身房举铁的企鹅',
  '带墨镜的广场舞大妈',
  '失恋后去理发的狮子',
  '骑电动车送外卖的骑士',
  '在咖啡店写代码的青蛙',
  '半夜抢零食的仓鼠',
  '穿公主裙的大力水手',
  '在浴缸里冲浪的鸭子',
  '开挖掘机的芭蕾舞者',
  '被大风吹乱发型的模特',
  '一边敷面膜一边吃火锅',
  '考前临时抱佛脚的学渣',
  '穿着棉袄在海边晒太阳',
  '假装是雕塑的保安大叔',
  '戴着皇冠洗碗的国王',
  '试图藏进纸箱的大胖橘',
  '在KTV唱破音的麦霸',
  '边遛狗边被狗遛的人',
  '偷穿主人高跟鞋的柴犬',
  '带着三个保温杯的老干部',
  '踩着滑板去领退休金',
  '在图书馆呼呼大睡的学者',
  '刚学会自拍的恐龙',
  '拿着魔法棒的麻辣烫老板',
  '一边减肥一边啃炸鸡',
  '躲在被窝里玩手机的鬼',
  '戴老花镜看手机的机器人',
  '在雨里忘记撑伞的蘑菇',
];

/** Pick a random prompt different from excludePrompt when possible. */
export function getRandomPrompt(excludePrompt = '') {
  const candidates = SKETCH_PROMPTS.filter((item) => item !== excludePrompt);
  const pool = candidates.length > 0 ? candidates : SKETCH_PROMPTS;
  return pool[Math.floor(Math.random() * pool.length)];
}
