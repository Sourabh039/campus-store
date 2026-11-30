import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// True when the phone's "Reduce motion" setting is on.
// Loaders then move more slowly instead of stopping.
export default function useReduceMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((value) => mounted && setReduce(!!value))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (value) => setReduce(!!value));
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  return reduce;
}
