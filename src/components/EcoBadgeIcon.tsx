import { Landmark, Mountain, Snowflake, Waves } from 'lucide-react';
import type { EcoCategory } from '../types/trip';

interface EcoBadgeIconProps {
  category: EcoCategory;
  className?: string;
}

export function EcoBadgeIcon({
  category,
  className = 'h-3.5 w-3.5',
}: EcoBadgeIconProps) {
  switch (category) {
    case 'coast':
      return <Waves className={className} aria-hidden="true" />;
    case 'highland':
      return <Mountain className={className} aria-hidden="true" />;
    case 'heritage':
      return <Landmark className={className} aria-hidden="true" />;
    case 'snow':
      return <Snowflake className={className} aria-hidden="true" />;
  }
}
