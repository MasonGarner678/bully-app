/** TODO: Hero reality card for finance onboarding. */
import React from 'react';
import { FinanceRealityCheckCard } from './FinanceRealityCheckCard';

type Props = React.ComponentProps<typeof FinanceRealityCheckCard>;

export function FinanceRealityHeroCard(props: Props) {
  return <FinanceRealityCheckCard {...props} kicker="REALITY" />;
}
