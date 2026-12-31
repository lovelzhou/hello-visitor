import type { EcoBadge, Trip } from '../types/trip';

export const ECO_BADGES: Record<EcoBadge['id'], EcoBadge> = {
  coast: {
    id: 'coast',
    label: '滨海',
    seasonLabel: '盛夏',
    accentLight: '#2B6E8C',
    accentDark: '#6CC4E0',
  },
  highland: {
    id: 'highland',
    label: '山林',
    seasonLabel: '深秋',
    accentLight: '#C27A2C',
    accentDark: '#E8B25E',
  },
  heritage: {
    id: 'heritage',
    label: '古韵',
    seasonLabel: '新春',
    accentLight: '#B24C3D',
    accentDark: '#E48472',
  },
  snow: {
    id: 'snow',
    label: '雪境',
    seasonLabel: '初冬',
    accentLight: '#4C759A',
    accentDark: '#90C2EB',
  },
};

export interface DemoTripSeed extends Omit<Trip, 'coverImage'> {
  coverKey: 'changbai' | 'quanzhou' | 'sichuan' | 'qingdao';
}

export const DEMO_TRIP_SEEDS: DemoTripSeed[] = [
  {
    id: 'demo-changbai-snow',
    coverKey: 'changbai',
    title: '长白山初雪',
    subtitle: '白桦雾凇与天池蓝冰的冬日序章',
    location: '吉林 · 长白山',
    province: '吉林',
    date: '2026-11-24',
    year: 2026,
    ecoBadge: ECO_BADGES.snow,
    coverAlt: '长白山初雪后被白雪与雾凇环绕的湛蓝火山天池与白桦林',
    assetAttribution: '示范素材 · 项目自制离线插图（非真实用户照片）',
    treeQuote: '当林海落满第一层新雪，静默本身便成了最清澈的回响。',
    prose: [
      '清晨沿北坡栈道向上，风里带着松针与冰晶交织的清冽气息。林间白桦枝头挂满细密雾凇，脚下新雪发出轻微的咯吱声，像是为远行者按下的慢门。',
      '云雾在山口短暂停留后悄然散开，天池如一面未经打磨的深蓝琉璃横卧群峰之间。此时无需言语，只需把这一口冷冽而明亮的空气记进年轮。',
    ],
    palette: [
      { name: '天池靛蓝', hex: '#23698C', note: '火山湖面深水色' },
      { name: '雾凇霜白', hex: '#EEF2F5', note: '白桦枝头新雪' },
      { name: '冷杉苍绿', hex: '#394D46', note: '针叶林暗影' },
      { name: '玄武岩灰', hex: '#6F7D87', note: '雪线山脊岩色' },
      { name: '寒雾晴空', hex: '#C6D9E5', note: '冬日山口微光' },
    ],
    photoCount: 1,
    isDemo: true,
  },
  {
    id: 'demo-quanzhou-lanterns',
    coverKey: 'quanzhou',
    title: '泉州烟火',
    subtitle: '红砖燕尾脊与蓝调古巷的灯火温度',
    location: '福建 · 泉州',
    province: '福建',
    date: '2026-02-06',
    year: 2026,
    ecoBadge: ECO_BADGES.heritage,
    coverAlt: '泉州古巷暮色蓝调时分的红砖燕尾脊建筑与暖色红灯笼',
    assetAttribution: '示范素材 · 项目自制离线插图（非真实用户照片）',
    treeQuote: '半城烟火半城仙，一盏纸灯就能照暖百年的石板路。',
    prose: [
      '细雨刚歇的傍晚，西街深处的石板路还泛着潮润微光。檐下成排的橘红纸灯笼次第亮起，映在闽南出砖入石的红墙上，像把时间轻轻揉软。',
      '转角处飘来面线糊与乌龙茶的温热香气，老屋木门吱呀半掩。走过燕尾脊剪影下的长巷，才懂得最动人的远方往往藏在寻常人家的灯火里。',
    ],
    palette: [
      { name: '刺桐灯红', hex: '#D65A38', note: '古巷暖色纸灯' },
      { name: '闽南砖赭', hex: '#964734', note: '老厝红砖墙面' },
      { name: '暮雨青蓝', hex: '#38516B', note: '蓝调天幕微光' },
      { name: '石板润墨', hex: '#3A3A3D', note: '雨后湿润石阶' },
      { name: '檐下暖杏', hex: '#F0C48D', note: '灯笼透出烛晕' },
    ],
    photoCount: 1,
    isDemo: true,
  },
  {
    id: 'demo-sichuan-autumn',
    coverKey: 'sichuan',
    title: '川西秋色',
    subtitle: '新都桥金色杨林与高原雪峰的秋日长卷',
    location: '四川 · 新都桥',
    province: '四川',
    date: '2025-10-12',
    year: 2025,
    ecoBadge: ECO_BADGES.highland,
    coverAlt: '川西新都桥秋日金色胡杨林、蜿蜒溪流与远方雪山',
    assetAttribution: '示范素材 · 项目自制离线插图（非真实用户照片）',
    treeQuote: '风过三千五百米河谷，把一整季阳光都折叠进金黄叶片。',
    prose: [
      '十月中旬的高原下午，光线斜斜掠过折多山脉，将河岸成片白杨与青稞田镀成透亮的琥珀色。浅溪绕着卵石缓缓向远山流去，水声清浅而有节律。',
      '抬头是锋利安静的雪峰，低头是随风起落的彩叶与藏寨炊烟。旅途走到这里，快门反而慢了下来，只想多看几眼秋色尚未谢幕的瞬间。',
    ],
    palette: [
      { name: '胡杨鎏金', hex: '#D99426', note: '午后阳光树冠' },
      { name: '高原晴空', hex: '#6DA1C9', note: '秋日通透天色' },
      { name: '雪峰黛青', hex: '#52657A', note: '远山背阴岩壁' },
      { name: '河谷草褐', hex: '#7D6344', note: '秋草与牧道泥色' },
      { name: '晚照暖金', hex: '#F1D499', note: '斜阳轻拂山坡' },
    ],
    photoCount: 1,
    isDemo: true,
  },
  {
    id: 'demo-qingdao-sea',
    coverKey: 'qingdao',
    title: '青岛看海',
    subtitle: '红瓦绿树间的晨雾海风与慢节奏海岸线',
    location: '山东 · 青岛',
    province: '山东',
    date: '2025-07-18',
    year: 2025,
    ecoBadge: ECO_BADGES.coast,
    coverAlt: '晨光雾霭下的青岛海岸、红瓦老建筑与苍翠海滨松林',
    assetAttribution: '示范素材 · 项目自制离线插图（非真实用户照片）',
    treeQuote: '海雾散开之前，红瓦与松涛早已替盛夏写好了开篇。',
    prose: [
      '从信号山南麓望出去，薄雾还浮在远海小岛边缘。起伏的红瓦屋顶藏在浓绿松柏之间，顺着缓坡一路铺向湛蓝微凉的海岸线。',
      '沿着礁石木栈道听潮汐起落，咸湿海风吹散了盛夏燥意。记下这一页海天相接的柔光，仿佛随时还能听见浪花轻拍堤岸的节拍。',
    ],
    palette: [
      { name: '海雾碧青', hex: '#4B8E8D', note: '晨光近海浪色' },
      { name: '老城红瓦', hex: '#B85A3F', note: '海滨斜坡屋顶' },
      { name: '黑松深翠', hex: '#32523B', note: '山坡常绿松林' },
      { name: '晨曦米雾', hex: '#E8E3D5', note: '海天交界薄雾' },
      { name: '礁石浅砂', hex: '#B3A28E', note: '海岸岩石微光' },
    ],
    photoCount: 1,
    isDemo: true,
  },
];

const SYNTHETIC_DESTINATIONS: Array<{
  title: string;
  location: string;
  province: string;
  eco: EcoBadge['id'];
}> = [
  { title: '霞浦滩涂', location: '福建 · 霞浦', province: '福建', eco: 'coast' },
  { title: '喀纳斯秋林', location: '新疆 · 喀纳斯', province: '新疆', eco: 'highland' },
  { title: '平遥古城夜', location: '山西 · 平遥', province: '山西', eco: 'heritage' },
  { title: '禾木雪村', location: '新疆 · 禾木', province: '新疆', eco: 'snow' },
  { title: '大理洱海', location: '云南 · 大理', province: '云南', eco: 'coast' },
  { title: '林芝桃花谷', location: '西藏 · 林芝', province: '西藏', eco: 'highland' },
  { title: '苏州园林雨', location: '江苏 · 苏州', province: '江苏', eco: 'heritage' },
  { title: '雾凇岛晨光', location: '吉林 · 吉林市', province: '吉林', eco: 'snow' },
  { title: '平潭蓝眼泪', location: '福建 · 平潭', province: '福建', eco: 'coast' },
  { title: '武功山云海', location: '江西 · 萍乡', province: '江西', eco: 'highland' },
  { title: '景德镇窑火', location: '江西 · 景德镇', province: '江西', eco: 'heritage' },
  { title: '哈尔滨松花江', location: '黑龙江 · 哈尔滨', province: '黑龙江', eco: 'snow' },
];

export function buildTripSetFromBase(baseTrips: Trip[], count: number): Trip[] {
  const safeCount = Math.max(0, Math.min(80, Math.floor(count)));
  if (safeCount === 0) {
    return [];
  }
  if (safeCount <= baseTrips.length) {
    return baseTrips.slice(0, safeCount);
  }

  const result: Trip[] = [...baseTrips];
  for (let i = baseTrips.length; i < safeCount; i += 1) {
    const template = baseTrips[i % baseTrips.length];
    const dest =
      SYNTHETIC_DESTINATIONS[(i - baseTrips.length) % SYNTHETIC_DESTINATIONS.length];
    const cycle = Math.floor((i - baseTrips.length) / SYNTHETIC_DESTINATIONS.length);
    const year = Math.max(2021, 2026 - Math.floor(i / 10));
    const month = String(((i * 3) % 12) + 1).padStart(2, '0');
    const day = String(((i * 7) % 26) + 2).padStart(2, '0');

    result.push({
      ...template,
      id: `synthetic-trip-${String(i + 1).padStart(2, '0')}`,
      title: cycle === 0 ? dest.title : `${dest.title}·记${cycle + 1}`,
      subtitle: `${dest.location}的合成扩展验证旅程`,
      location: dest.location,
      province: dest.province,
      date: `${year}-${month}-${day}`,
      year,
      ecoBadge: ECO_BADGES[dest.eco],
      assetAttribution: '合成扩展验证素材（复用于本地离线示范图）',
      isDemo: true,
    });
  }
  return result;
}

export function buildTestDemoTrips(count: number): Trip[] {
  const base: Trip[] = DEMO_TRIP_SEEDS.map(({ coverKey, ...rest }) => ({
    ...rest,
    coverImage: `${coverKey}.jpg`,
  }));
  return buildTripSetFromBase(base, count);
}
