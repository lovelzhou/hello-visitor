import type { GrowthStats, Trip, YearGroup } from '../types/trip';

export function getTimeGreeting(hour: number): string {
  const normalizedHour = ((Math.floor(hour) % 24) + 24) % 24;
  if (normalizedHour >= 5 && normalizedHour < 9) {
    return '晨露微凉，听一听枝梢留下的海风与山雪。';
  }
  if (normalizedHour >= 9 && normalizedHour < 12) {
    return '上午林光通透，正适合展开旧日时光丝线。';
  }
  if (normalizedHour >= 12 && normalizedHour < 17) {
    return '午后微风轻拂，每一枚灯球都在安静发光。';
  }
  if (normalizedHour >= 17 && normalizedHour < 21) {
    return '暮色渐起，挑一段记忆在灯下慢慢重读。';
  }
  return '夜深星萤环绕，旅树替你守着所有远方。';
}

export function formatChineseDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const [year, month, day] = parts;
  return `${year}年${Number(month)}月${Number(day)}日`;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export function groupTripsByYear(trips: Trip[]): YearGroup[] {
  const sorted = [...trips].sort((a, b) => b.date.localeCompare(a.date));
  const map = new Map<number, Trip[]>();

  for (const trip of sorted) {
    const existing = map.get(trip.year);
    if (existing) {
      existing.push(trip);
    } else {
      map.set(trip.year, [trip]);
    }
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, groupTrips]) => ({ year, trips: groupTrips }));
}

/**
 * Growth stage mapping per DESIGN.md v1.0:
 * 0 -> Lv.0 种子初埋
 * 1-2 -> Lv.1 破土萌芽
 * 3-5 -> Lv.2 枝叶初展
 * 6-10 -> Lv.3 繁荫成林
 * 11+ -> Lv.4 岁月古树
 * Progress is strictly monotonic from 0 to 100 across 0..12 trips so crossing a level never drops progress backward.
 */
export function computeGrowthStats(trips: Trip[]): GrowthStats {
  const tripCount = trips.length;
  const demoCount = trips.filter((t) => t.isDemo).length;
  const userCount = tripCount - demoCount;
  const provinces = new Set(trips.map((t) => t.province));
  const badges = new Set(trips.map((t) => t.ecoBadge.id));
  const photoCount = trips.reduce((sum, t) => sum + t.photoCount, 0);

  const years = trips.map((t) => t.year).sort((a, b) => a - b);
  const yearSpanLabel =
    years.length === 0
      ? '暂无年份'
      : years[0] === years[years.length - 1]
        ? `${years[0]}年`
        : `${years[0]}—${years[years.length - 1]}`;

  let level = 0;
  let stageName = '种子初埋';
  let stageSummary = '尚无本地记录，等待种下第一段旅程';

  if (tripCount >= 1 && tripCount <= 2) {
    level = 1;
    stageName = '破土萌芽';
    stageSummary = '新芽已破土而出，期待更多风物浇灌';
  } else if (tripCount >= 3 && tripCount <= 5) {
    level = 2;
    stageName = '枝叶初展';
    stageSummary = '四季足迹已成枝叶，林风开始有回响';
  } else if (tripCount >= 6 && tripCount <= 10) {
    level = 3;
    stageName = '繁荫成林';
    stageSummary = '枝干丰茂，足以承托整段山海岁月';
  } else if (tripCount >= 11) {
    level = 4;
    stageName = '岁月古树';
    stageSummary = '年轮绵延，每一条枝脉都是世界的一角';
  }

  const progressPercent = Math.min(100, Math.round((tripCount / 11) * 100));
  const progressRuleLabel =
    tripCount >= 11
      ? `已达最高成长阶段（当前 ${tripCount} 段）`
      : `按本地旅程数累计成长（${tripCount} / 11 段达岁月古树）`;

  return {
    level,
    stageName,
    stageSummary,
    progressPercent,
    progressRuleLabel,
    tripCount,
    demoCount,
    userCount,
    provinceCount: provinces.size,
    ecoBadgeCount: badges.size,
    photoCount,
    yearSpanLabel,
  };
}
