import { useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/button';
import { BottomBar, FormCard } from '@/components/form';
import { ChipSelect } from '@/components/chip-select';
import { ScreenHeader } from '@/components/screen-header';
import { SegmentedControl } from '@/components/segmented-control';
import { ZIMBABWE_CITIES } from '@/components/location-sheet';
import { success } from '@/lib/haptics';
import { pushProfile } from '@/lib/profile-sync';
import { updateSeller } from '@/store/my-listings';
import { initialsOf, saveProfile, useProfile, type AccountRole } from '@/store/profile';
import { showAlert } from '@/lib/alert';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const CITY_OPTIONS = ZIMBABWE_CITIES.map((c) => ({ id: c, label: c }));

const ROLE_CHOICES = ["I'm buying", "I'm selling"] as const;
type RoleChoice = (typeof ROLE_CHOICES)[number];
const roleToChoice = (role: AccountRole): RoleChoice => (role === 'seller' ? "I'm selling" : "I'm buying");

export default function EditProfileScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const profile = useProfile();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [roleChoice, setRoleChoice] = useState<RoleChoice>(roleToChoice(profile.role));

  const handleSave = async () => {
    const digits = phone.replace(/[\s+()-]/g, '');
    if (name.trim().length < 2) {
      showAlert('Add your name', 'Buyers see this on your listings.');
      return;
    }
    if (!/^\d{9,15}$/.test(digits)) {
      showAlert('Check your number', 'Use digits only, with the country code — e.g. 263771234567.');
      return;
    }
    const role: AccountRole = roleChoice === "I'm selling" ? 'seller' : 'buyer';
    const next = { name: name.trim(), phone: digits, city, role };
    saveProfile(next);
    updateSeller({ name: next.name, initials: initialsOf(next.name), phone: next.phone });
    // Signed in: also save it on your account, so it follows you and updates your online listings.
    const problem = await pushProfile(next);
    if (problem) showAlert('Saved on this phone only', `Your account couldn’t be updated: ${problem}`);
    success();
    router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader title="Edit details" />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <FormCard>
        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={Colors.placeholder} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>WhatsApp number</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="e.g. 263771234567"
            placeholderTextColor={Colors.placeholder}
          />
          <Text style={styles.hint}>Buyers reach you on this number. Include the country code.</Text>
        </View>
        </FormCard>

        <FormCard>
        <View style={styles.field}>
          <Text style={styles.label}>City</Text>
          <ChipSelect options={CITY_OPTIONS} value={city} onChange={setCity} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Mostly here to...</Text>
          <SegmentedControl options={ROLE_CHOICES} value={roleChoice} onChange={setRoleChoice} />
          <Text style={styles.hint}>Just sets what you see first — you can still do both either way.</Text>
        </View>
        </FormCard>
      </ScrollView>
      <BottomBar>
        <Button label="Save changes" variant="primary" onPress={handleSave} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  form: {
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  field: {
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.body,
    color: Colors.ink,
  },
  hint: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
  },
  input: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontFamily: Fonts.bodyRegular,
    fontSize: 17,
    color: Colors.ink,
  },
});
}
