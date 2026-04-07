import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { subscribePlusPrompt, type PlusPromptReason } from '@/features/plus/plusEvents';
import {
  recordPlusAppForeground,
  shouldOfferFrequentOpenPrompt,
  markPlusPromptShown,
} from '@/features/plus/services/plusPrompts';

/**
 * Navigates to the Plus paywall when triggers fire; throttles frequent-open checks.
 */
export function PlusPromptHost() {
  const router = useRouter();
  const pathname = usePathname();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const goPlus = (reason: PlusPromptReason) => {
    if (pathname?.includes('plus')) return;
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      router.push(`/plus?trigger=${reason}`);
    }, 400);
  };

  useEffect(() => {
    const unsub = subscribePlusPrompt((reason) => {
      void markPlusPromptShown();
      goPlus(reason);
    });
    return () => {
      unsub();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [pathname, router]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      void (async () => {
        await recordPlusAppForeground();
        if (await shouldOfferFrequentOpenPrompt()) {
          void markPlusPromptShown();
          goPlus('frequent');
        }
      })();
    });
    void recordPlusAppForeground();
    return () => sub.remove();
  }, [pathname, router]);

  return null;
}
