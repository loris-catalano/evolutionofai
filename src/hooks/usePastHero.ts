import { useEffect, useState } from 'react';
import { useStage } from '../components/StageContext';

/** True once the viewport has scrolled past the hero panel. */
export function usePastHero(heroWidth: number, fraction = 0.5): boolean {
  const stage = useStage();
  const [past, setPast] = useState(false);
  useEffect(() => stage.subscribe(({ left }) => setPast(left > heroWidth * fraction)), [stage, heroWidth, fraction]);
  return past;
}
