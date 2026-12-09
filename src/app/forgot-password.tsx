import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { BottomBar, FormCard } from '@/components/form';
import { ScreenHeader } from '@/components/screen-header';
import { success } from '@/lib/haptics';
import { resetPasswordWithCode, sendPasswordResetCode } from '@/store/auth';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const MIN_PASSWORD = 8;

export default function ForgotPasswordScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const trimmedEmail = email.trim().toLowerCase();

  const sendCode = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    const problem = await sendPasswordResetCode(trimmedEmail);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setStep('code');
  };

  const resetPassword = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Choose a password with at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    const problem = await resetPasswordWithCode(trimmedEmail, code.trim(), password);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    success();
    // Verifying the code already signed them in — skip back past Sign in too.
    router.dismissAll();
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader
        title="Reset password"
        subtitle={step === 'email' ? 'We’ll email you a 6-digit code.' : `If ${trimmedEmail} has an account, a code is on its way.`}
      />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <FormCard>
        {step === 'email' ? (
          <View style={styles.field}>
            <Text style={styles.label}>Email address</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. name@example.com"
              placeholderTextColor={Colors.placeholder}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />
          </View>
        ) : (
          <>
            <View style={styles.field}>
              <Text style={styles.label}>Code</Text>
              <TextInput
                style={styles.input}
                placeholder="6-digit code"
                placeholderTextColor={Colors.placeholder}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>New password</Text>
              <TextInput
                style={styles.input}
                placeholder={`At least ${MIN_PASSWORD} characters`}
                placeholderTextColor={Colors.placeholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
              />
            </View>
          </>
        )}
        </FormCard>

        {error && <Text style={styles.error}>{error}</Text>}

        {step === 'code' && (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              setStep('email');
              setCode('');
              setError(null);
            }}>
            <Text style={styles.link}>Use a different email, or send a new code</Text>
          </Pressable>
        )}
      </ScrollView>
      <BottomBar>
        <Button
          label={busy ? 'One moment…' : step === 'email' ? 'Send code' : 'Set new password'}
          variant="primary"
          onPress={step === 'email' ? sendCode : resetPassword}
        />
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
    error: {
      fontFamily: Fonts.bodyMedium,
      fontSize: Type.small,
      color: Colors.danger,
    },
    link: {
      fontFamily: Fonts.bodyBold,
      fontSize: Type.body,
      color: Colors.accentText,
      textAlign: 'center',
      paddingVertical: Spacing.md,
    },
  });
}
