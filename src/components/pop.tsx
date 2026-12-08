import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated } from 'react-native';

import { useReducedMotion } from '@/lib/reduced-motion';

/** Gives its child a small bounce each time `active` switches on (e.g. a heart being saved). */
export function Pop({ active, children }: { active: boolean; children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  const wasActive = useRef(active);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const switchedOn = active && !wasActive.current;
    wasActive.current = active;
    if (switchedOn && !reduceMotion) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.35, duration: 90, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 20, bounciness: 12, useNativeDriver: true }),
      ]).start();
    }
  }, [active, scale, reduceMotion]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
