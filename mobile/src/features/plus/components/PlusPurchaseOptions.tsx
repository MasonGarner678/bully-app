/**
 * Purchase buttons for Bully Plus, backed by RevenueCat offerings.
 * Prices, trial and plan names come from the store via RevenueCat; nothing is hardcoded.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

import { AppButton } from '@/components/primitives';
import {
  getPlusPackages,
  isPurchasesAvailable,
  purchasePlusPackage,
  restorePlusPurchases,
} from '@/features/plus/services/revenueCat';
import { logger } from '@/shared/services/logger';
import { useTheme } from '@/theme';

type Props = { onUnlocked: () => Promise<void> | void };

function periodLabel(pkg: PurchasesPackage): string {
  switch (pkg.packageType) {
    case 'ANNUAL':
      return 'year';
    case 'MONTHLY':
      return 'month';
    case 'WEEKLY':
      return 'week';
    default:
      return pkg.product.subscriptionPeriod ?? '';
  }
}

export function PlusPurchaseOptions({ onUnlocked }: Props) {
  const theme = useTheme();
  const [packages, setPackages] = useState<PurchasesPackage[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPlusPackages()
      .then((list) => {
        if (!cancelled) setPackages(list);
      })
      .catch((error) => {
        logger.warn('plusPurchaseOptions.load', error);
        if (!cancelled) setPackages([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const buy = useCallback(
    async (pkg: PurchasesPackage) => {
      setBusyId(pkg.identifier);
      const outcome = await purchasePlusPackage(pkg);
      setBusyId(null);
      if (outcome === 'purchased') {
        await onUnlocked();
      } else if (outcome === 'failed') {
        Alert.alert('Purchase failed', 'Nothing was charged. Try again in a moment.');
      }
    },
    [onUnlocked],
  );

  const restore = useCallback(async () => {
    setBusyId('restore');
    const restored = await restorePlusPurchases();
    setBusyId(null);
    if (restored) {
      await onUnlocked();
    } else {
      Alert.alert('Nothing to restore', 'No active Plus subscription was found for this store account.');
    }
  }, [onUnlocked]);

  const caption = [theme.typography.caption, { color: theme.colors.textMuted, textAlign: 'center' as const }];

  if (packages === null) {
    return <ActivityIndicator color={theme.colors.accent} />;
  }

  if (!isPurchasesAvailable() || packages.length === 0) {
    return <Text style={caption}>Purchases aren&apos;t available in this build yet.</Text>;
  }

  return (
    <View style={styles.wrap}>
      {packages.map((pkg) => {
        const intro = pkg.product.introPrice;
        return (
          <View key={pkg.identifier} style={styles.option}>
            <AppButton
              variant="primary"
              loading={busyId === pkg.identifier}
              disabled={busyId !== null}
              onPress={() => void buy(pkg)}
              accessibilityLabel={`Subscribe for ${pkg.product.priceString} per ${periodLabel(pkg)}`}
            >
              {`${pkg.product.priceString} / ${periodLabel(pkg)}`}
            </AppButton>
            {intro ? (
              <Text style={caption}>
                {intro.price === 0 ? 'Free trial' : `Intro ${intro.priceString}`} for {intro.periodNumberOfUnits}{' '}
                {intro.periodUnit.toLowerCase()}
                {intro.periodNumberOfUnits === 1 ? '' : 's'}
              </Text>
            ) : null}
          </View>
        );
      })}

      <Pressable
        onPress={() => void restore()}
        disabled={busyId !== null}
        accessibilityRole="button"
        accessibilityLabel="Restore purchases"
        hitSlop={8}
      >
        <Text style={[theme.typography.caption, { color: theme.colors.accent, textAlign: 'center' }]}>
          Restore purchases
        </Text>
      </Pressable>

      <Text style={caption}>
        Subscriptions renew automatically until cancelled in your App Store or Google Play settings.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  option: { gap: 4 },
});
