import qingdaoSeaImg from '../assets/images/demo_qingdao_sea_1798704445105.jpg';
import sichuanAutumnImg from '../assets/images/demo_sichuan_autumn_1798704447589.jpg';
import quanzhouLanternsImg from '../assets/images/demo_quanzhou_lanterns_1798704447491.jpg';
import changbaiSnowImg from '../assets/images/demo_changbai_snow_1798704448094.jpg';
import type { Trip } from '../types/trip';
import {
  buildTripSetFromBase,
  DEMO_TRIP_SEEDS,
  ECO_BADGES,
} from './demoTripMetadata';

export { ECO_BADGES };

export const DEMO_COVER_MAP = {
  changbai: changbaiSnowImg,
  quanzhou: quanzhouLanternsImg,
  sichuan: sichuanAutumnImg,
  qingdao: qingdaoSeaImg,
} as const;

export const DEMO_TRIPS: Trip[] = DEMO_TRIP_SEEDS.map(({ coverKey, ...rest }) => ({
  ...rest,
  coverImage: DEMO_COVER_MAP[coverKey],
}));

export function buildDemoTripSet(count: number): Trip[] {
  return buildTripSetFromBase(DEMO_TRIPS, count);
}
