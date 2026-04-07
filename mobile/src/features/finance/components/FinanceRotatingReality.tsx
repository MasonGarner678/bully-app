import { useEffect, useState } from 'react';
import { RealityCheckMessage } from '@/features/dashboard/components/RealityCheckMessage';

const ROTATE_MS = 8000;

type Props = {
  messages: string[];
  accentColor: string;
};

/** Finance hero: rotate Reality Check lines every few seconds (same state still updates instantly elsewhere). */
export function FinanceRotatingReality({ messages, accentColor }: Props) {
  const safe = messages.length > 0 ? messages : ['Open the ledger. Face the numbers.'];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (safe.length <= 1) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % safe.length);
    }, ROTATE_MS);
    return () => clearInterval(t);
  }, [safe.length]);

  const message = safe[index % safe.length] ?? safe[0]!;

  return <RealityCheckMessage message={message} accentColor={accentColor} />;
}
