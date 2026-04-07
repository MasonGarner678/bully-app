import { theme } from '@/shared/theme/theme';

const { spacing, borderRadius } = theme;

/** Horizontal padding for home scroll content (16–20pt rhythm). */
export const homeScreenPadding = spacing.screenX;

/** Vertical rhythm between major home sections. */
export const homeSectionGap = 20;

/** Standard inner padding for grouped cards. */
export const homeCardInnerPadding = spacing.cardPad;

/** Default corner radius for layered home cards. */
export const homeCardRadius = borderRadius.xxl;

/** Slight overlap under hero — keep clear of streak capsule. */
export const homeCardsOverlapHero = -spacing.sm;

/** Scroll bottom inset when tab bar is docked (not floating). */
export const homeScrollBottomInset = spacing.xxl + spacing.md;
