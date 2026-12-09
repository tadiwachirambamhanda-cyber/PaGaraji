import { useMemo } from 'react';
import Constants from 'expo-constants';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { tapLight } from '@/lib/haptics';
import { resetAllData } from '@/store/reset-all';
import { clearMyRequests } from '@/lib/request-actions';
import { useMyRequests } from '@/store/my-requests';
import { resetSaved, useSavedIds } from '@/store/saved-listings';
import { updateSettings, useSettings } from '@/store/settings';
import { showAlert } from '@/lib/alert';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

// On the web the switch knob takes its "on" colour from a web-only prop, so it would stay teal without this.
const WEB_THUMB = Platform.OS === 'web' ? ({ activeThumbColor: '#FFFFFF' } as object) : {};

function confirm(title: string, message: string, actionLabel: string, onConfirm: () => void) {
  showAlert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

function Row({
  label,
  detail,
  danger,
  last,
  onPress,
  right,
}: {
  label: string;
  detail?: string;
  danger?: boolean;
  last?: boolean;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!onPress}
      style={({ pressed }) => [styles.row, last && styles.rowLast, pressed && styles.rowPressed]}
      onPress={onPress}>
      <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>{label}</Text>
      {right ?? (detail ? <Text style={styles.rowDetail}>{detail}</Text> : null)}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const settings = useSettings();
  const savedCount = useSavedIds().size;
  const requestCount = useMyRequests().length;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Settings" />

      <ScrollView contentContainerStyle={styles.content}>
        <Section title="Preferences">
          <Row
            label="Haptic feedback"
            right={
              <Switch
                accessibilityLabel="Haptic feedback"
                value={settings.haptics}
                onValueChange={(value) => {
                  updateSettings({ haptics: value });
                  if (value) tapLight();
                }}
                trackColor={{ true: Colors.accent, false: Colors.border }}
                thumbColor="#FFFFFF"
                {...WEB_THUMB}
              />
            }
          />
          <Row
            label="Dark mode"
            last
            right={
              <Switch
                accessibilityLabel="Dark mode"
                value={settings.themeMode === 'dark'}
                onValueChange={(value) => {
                  updateSettings({ themeMode: value ? 'dark' : 'light' });
                  tapLight();
                }}
                trackColor={{ true: Colors.accent, false: Colors.border }}
                thumbColor="#FFFFFF"
                {...WEB_THUMB}
              />
            }
          />
        </Section>

        <Section title="Your data">
          <Row
            label="Clear saved parts"
            detail={`${savedCount}`}
            onPress={() => confirm('Clear saved parts?', 'Your hearted listings will be removed.', 'Clear', resetSaved)}
          />
          <Row
            label="Clear my requests"
            detail={`${requestCount}`}
            last
            onPress={() =>
              confirm(
                'Clear requests?',
                'All your part requests will be deleted, including those on your account.',
                'Clear',
                () => {
                  clearMyRequests();
                },
              )
            }
          />
        </Section>

        <Section title="About">
          <Row label="Version" detail={Constants.expoConfig?.version ?? '1.0.0'} last />
        </Section>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.reset, pressed && styles.resetPressed]}
          onPress={() =>
            confirm(
              'Reset everything?',
              'Saved parts, vehicle, settings and anything kept only on this phone are cleared. Your account, chats, online listings and requests are not affected.',
              'Reset',
              resetAllData,
            )
          }>
          <Text style={styles.resetText}>Reset all app data</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  section: {
    gap: Spacing.sm,
  },
  // Small grey label above each white rounded group, like the phone's own settings.
  sectionTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.small,
    color: Colors.muted,
    paddingHorizontal: Spacing.xs,
  },
  sectionCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.line,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowPressed: {
    backgroundColor: Colors.background,
  },
  rowLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.body,
    color: Colors.ink,
  },
  rowLabelDanger: {
    color: Colors.danger,
  },
  // Kept apart and quiet so nobody taps it by accident; it still asks first.
  reset: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.sm,
    borderRadius: 22,
  },
  resetPressed: {
    backgroundColor: Colors.cardImage,
  },
  resetText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.body,
    color: Colors.danger,
  },
  rowDetail: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.body,
    color: Colors.muted,
  },
});
}
