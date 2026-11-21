import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Button } from '../components/Button';
import { useRideStore } from '../store/useRideStore';

export const AuthScreen = ({ navigation }: any) => {
  const [phone, setPhone] = useState('9820011001');
  const [otp, setOtp] = useState('123456');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const loginDemoUser = useRideStore((s) => s.loginDemoUser);

  const handleSendOtp = async () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep('otp');
    }, 600);
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    await loginDemoUser('Rahul Sharma');
    setLoading(false);
    navigation.replace('MainTabs');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Welcome to Black Ship</Text>
        <Text style={styles.subtitle}>
          {step === 'phone'
            ? 'Enter your mobile number to get started'
            : `Enter the 6-digit OTP sent to +91 ${phone}`}
        </Text>
      </View>

      <View style={styles.form}>
        {step === 'phone' ? (
          <View style={styles.inputContainer}>
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={10}
            />
          </View>
        ) : (
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, styles.otpInput]}
              placeholder="••••••"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              value={otp}
              onChangeText={setOtp}
              maxLength={6}
            />
          </View>
        )}

        <Button
          title={step === 'phone' ? 'Send OTP' : 'Verify & Continue'}
          onPress={step === 'phone' ? handleSendOtp : handleVerifyOtp}
          loading={loading}
          size="lg"
          style={styles.actionButton}
        />

        {step === 'phone' && (
          <Button
            title="Instant Demo Access (Pune Pilot)"
            variant="outline"
            onPress={() => {
              loginDemoUser();
              navigation.replace('MainTabs');
            }}
            style={styles.demoButton}
          />
        )}
      </View>

      <Text style={styles.disclaimer}>
        By continuing, you agree to our Terms of Service & Privacy Policy in compliance with the Digital Personal Data Protection Act (DPDP), 2023.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.xl,
    justifyContent: 'space-between',
  },
  header: {
    marginTop: SPACING.xxl,
  },
  title: {
    ...FONTS.heading,
  },
  subtitle: {
    ...FONTS.subheading,
    marginTop: SPACING.xs,
  },
  form: {
    marginVertical: SPACING.xl,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: SPACING.md,
    height: 56,
    marginBottom: SPACING.lg,
  },
  countryCode: {
    ...FONTS.semiBold,
    color: COLORS.primaryLight,
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: 22,
  },
  actionButton: {
    marginBottom: SPACING.md,
  },
  demoButton: {
    borderColor: COLORS.primary,
  },
  disclaimer: {
    ...FONTS.caption,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: SPACING.md,
  },
});
