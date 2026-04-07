import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';

const { colors, spacing, borderRadius, typography } = theme;

export function createStudentDashboardStyles(palette: AppearancePalette, isDark: boolean) {
  const lift = getCardShadow(isDark);
  return StyleSheet.create({
    container: {
      marginTop: 0,
    },
    sectionTitle: {
      ...typography.label,
      marginBottom: spacing.xs,
    },
    sectionSub: {
      ...typography.caption,
      marginBottom: spacing.md,
    },
    quickRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    quickPrimary: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.xxl,
    },
    quickPrimaryLabel: {
      ...typography.bodyStrong,
      color: '#fafafa',
    },
    quickSecondary: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      borderRadius: borderRadius.xxl,
      borderWidth: 1,
    },
    quickSecondaryLabel: {
      ...typography.captionStrong,
    },
    quickPressed: { transform: [{ scale: 0.985 }], opacity: 0.92 },
    categoryRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    categoryChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: borderRadius.full,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.card,
    },
    categoryChipLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
    },
    methodRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    methodCard: {
      width: 200,
      backgroundColor: palette.card,
      borderRadius: borderRadius.lg,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: palette.border,
      ...lift,
    },
    methodName: {
      ...typography.bodyStrong,
      color: palette.text,
      marginBottom: spacing.xs,
    },
    methodDesc: {
      ...typography.caption,
      color: palette.textSecondary,
    },
    plannerCard: {
      backgroundColor: palette.card,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: palette.border,
      ...lift,
    },
    plannerCardActive: {
      borderColor: palette.border,
    },
    plannerHeader: {
      marginBottom: spacing.md,
    },
    plannerTitle: {
      ...typography.bodyStrong,
      color: palette.text,
    },
    plannerStatus: {
      ...typography.captionStrong,
      color: palette.textSecondary,
      marginTop: spacing.xs,
    },
    plannerSubtitle: {
      ...typography.caption,
      color: palette.textSecondary,
      marginTop: spacing.xs,
    },
    plannerHint: {
      ...typography.caption,
      color: palette.textMuted,
    },
    sessionInProgressHint: {
      ...typography.caption,
      marginTop: spacing.md,
    },
    customRowDimmed: {
      opacity: 0.85,
    },
    pomodoroContent: {
      flexDirection: 'row',
      gap: spacing.lg,
      alignItems: 'center',
    },
    sessionCompleteBanner: {
      marginBottom: spacing.md,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.md,
      borderWidth: 1,
      alignItems: 'center',
      backgroundColor: palette.surface,
    },
    sessionCompleteTitle: {
      ...typography.bodyStrong,
      color: palette.text,
    },
    sessionCompleteSub: {
      ...typography.captionStrong,
      marginTop: 2,
    },
    pomodoroInfo: {
      flex: 1,
    },
    timerSectionLabel: {
      ...typography.caption,
      color: palette.textMuted,
      marginBottom: 2,
    },
    timerLabel: {
      ...typography.h2,
      color: palette.text,
    },
    timerPhase: {
      ...typography.caption,
      color: palette.textSecondary,
      marginTop: spacing.xs,
    },
    timerSessionsToday: {
      ...typography.captionStrong,
      marginTop: 2,
    },
    timerActions: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.sm,
    },
    timerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    timerBtnLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
    },
    customRow: {
      marginTop: spacing.lg,
    },
    customLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
      marginBottom: spacing.xs,
    },
    customInputs: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    customField: {
      flex: 1,
    },
    customFieldLabel: {
      ...typography.caption,
      color: palette.textMuted,
      marginBottom: 2,
    },
    customInput: {
      borderWidth: 1,
      borderRadius: borderRadius.md,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      ...typography.caption,
      color: palette.text,
      backgroundColor: palette.surface,
    },
    applyBtn: {
      borderWidth: 1,
      borderRadius: borderRadius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    applyBtnLabel: {
      ...typography.captionStrong,
    },
    contentCard: {
      marginTop: spacing.lg,
      backgroundColor: palette.card,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: palette.border,
      ...lift,
    },
    contentHeaderTitle: {
      ...typography.bodyStrong,
      color: palette.text,
      marginBottom: spacing.xs,
    },
    contentHeaderSub: {
      ...typography.caption,
      color: palette.textSecondary,
      marginBottom: spacing.sm,
    },
    modeRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    modeChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: borderRadius.full,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
    },
    modeChipLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
    },
    contentSearchInput: {
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
      borderRadius: borderRadius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      color: palette.text,
      ...typography.caption,
      marginBottom: spacing.sm,
    },
    subjectRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    contentSetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
      borderRadius: borderRadius.md,
      padding: spacing.sm,
      marginBottom: spacing.sm,
    },
    contentSetMain: {
      flex: 1,
      marginRight: spacing.sm,
    },
    contentSetTitle: {
      ...typography.captionStrong,
      color: palette.text,
    },
    contentSetMeta: {
      ...typography.caption,
      color: palette.textMuted,
      marginTop: 2,
    },
    contentSetSummary: {
      ...typography.caption,
      color: palette.textSecondary,
      marginTop: 2,
    },
    tinyActionBtn: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: borderRadius.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: 6,
      marginLeft: spacing.xs,
    },
    tinyActionLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
      fontSize: 11,
    },
    startRow: {
      marginTop: spacing.sm,
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
      padding: spacing.sm,
    },
    startTitle: {
      ...typography.captionStrong,
      color: palette.text,
    },
    startSub: {
      ...typography.caption,
      color: palette.textSecondary,
      marginTop: 2,
    },
    startBtn: {
      marginTop: spacing.xs,
      alignSelf: 'flex-start',
      borderRadius: borderRadius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderWidth: 1,
    },
    startBtnLabel: {
      ...typography.captionStrong,
      color: '#fafafa',
    },
    contentViewer: {
      marginTop: spacing.sm,
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
      padding: spacing.md,
    },
    viewerTitle: {
      ...typography.captionStrong,
      color: palette.text,
      marginBottom: spacing.xs,
    },
    viewerBody: {
      ...typography.caption,
      color: palette.textSecondary,
    },
    viewerActions: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    viewerActionBtn: {
      borderWidth: 1,
      borderColor: palette.borderLight,
      borderRadius: borderRadius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
    },
    viewerActionLabel: {
      ...typography.captionStrong,
      color: palette.text,
    },
    quizChoiceBtn: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: borderRadius.md,
      padding: spacing.sm,
      marginTop: spacing.xs,
    },
    quizChoiceLabel: {
      ...typography.caption,
      color: palette.text,
    },
    quizScoreLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
      marginTop: spacing.sm,
    },
    emptyContentLabel: {
      ...typography.caption,
      color: palette.textMuted,
      paddingVertical: spacing.sm,
    },
    deadlinesCard: {
      marginTop: spacing.lg,
      backgroundColor: palette.card,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: palette.border,
      ...lift,
    },
    deadlinesHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    deadlinesTitle: {
      ...typography.bodyStrong,
      color: palette.text,
    },
    addDeadlineBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderWidth: 1,
      borderRadius: borderRadius.full,
    },
    addDeadlineLabel: {
      ...typography.captionStrong,
    },
    deadlinesEmpty: {
      ...typography.caption,
      color: palette.textMuted,
      paddingVertical: spacing.md,
    },
    deadlineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: palette.border,
    },
    deadlineContent: {
      flex: 1,
    },
    deadlineTitle: {
      ...typography.body,
      color: palette.text,
    },
    deadlineDate: {
      ...typography.caption,
      color: palette.textSecondary,
      marginTop: 2,
    },
    deadlineNote: {
      ...typography.caption,
      color: palette.textMuted,
      marginTop: 2,
    },
    deadlineModalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    deadlineModalContent: {
      backgroundColor: palette.card,
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: palette.border,
    },
    deadlineModalTitle: {
      ...typography.h3,
      color: palette.text,
      marginBottom: spacing.md,
    },
    deadlineInput: {
      borderWidth: 1,
      borderRadius: borderRadius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      ...typography.body,
      color: palette.text,
      marginBottom: spacing.sm,
      backgroundColor: palette.surface,
    },
    deadlineNoteInput: {
      minHeight: 56,
    },
    deadlineModalActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: spacing.md,
    },
    deadlineModalRight: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    deadlineModalBtn: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: borderRadius.md,
    },
    deadlineDeleteBtn: {
      borderWidth: 1,
      borderColor: colors.error,
    },
    deadlineDeleteLabel: {
      ...typography.captionStrong,
      color: colors.error,
    },
    deadlineCancelLabel: {
      ...typography.captionStrong,
      color: palette.textSecondary,
    },
    deadlineSaveLabel: {
      ...typography.captionStrong,
      color: '#fafafa',
    },
  });
}
