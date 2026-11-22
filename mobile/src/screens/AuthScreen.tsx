import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Image,
} from 'react-native';
import { useTheme, RADIUS, SPACING } from '../theme';
import { Button } from '../components/Button';
import { useRideStore } from '../store/useRideStore';

export const AuthScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const [phone, setPhone] = useState('9820011001');
  const [userName, setUserName] = useState('Rahul Sharma');
  const [otp, setOtp] = useState('4821');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const loginWithPhone = useRideStore((s) => s.loginWithPhone);

  const handleSendOtp = async () => {
    setLoading(true);
    // Generate 4-digit code for testing
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setOtp(code);
    setTimeout(() => {
      setLoading(false);
      setStep('otp');
    }, 400);
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    await loginWithPhone(phone, userName || 'White Ship Commuter');
    setLoading(false);
    navigation.replace('MainTabs');
  };

  const handleSocialLogin = async (provider: string) => {
    setLoading(true);
    await loginWithPhone(phone, `${provider} User`);
    setLoading(false);
    navigation.replace('MainTabs');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.topSection}>
        <View style={styles.logoBadge}>
          <Image source={require('../../assets/icon.png')} style={styles.logoImage} resizeMode="cover" />
        </View>
        <Text style={[styles.brandTitle, { color: colors.primary }]}>White Ship</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {step === 'phone' ? 'Continue with mobile number' : `Enter OTP sent to +91 ${phone}`}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
        {step === 'phone' ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Your Full Name</Text>
            <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight, marginBottom: 14 }]}>
              <Text style={styles.flagEmoji}>👤</Text>
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary, paddingLeft: 8 }]}
                placeholder="Enter your name"
                placeholderTextColor={colors.textMuted}
                value={userName}
                onChangeText={setUserName}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Enter mobile number</Text>
            <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
              <Text style={styles.flagEmoji}>🇮🇳</Text>
              <Text style={[styles.countryCode, { color: colors.textPrimary }]}>+91</Text>
              <View style={[styles.inputDivider, { backgroundColor: colors.cardBorder }]} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                placeholder="Enter 10-digit number"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                maxLength={10}
              />
            </View>

            <Button
              title={loading ? 'Sending OTP...' : 'Send OTP'}
              onPress={handleSendOtp}
              variant="primary"
              size="lg"
              disabled={loading}
              style={{ marginTop: 16 }}
            />

            <View style={styles.orDividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
              <Text style={[styles.orText, { color: colors.textSecondary }]}>Or</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
            </View>

            {/* Social Logins */}
            <TouchableOpacity
              style={[styles.socialButton, { borderColor: colors.cardBorder, backgroundColor: colors.surface }]}
              onPress={() => handleSocialLogin('Google')}
              activeOpacity={0.7}
            >
              <Text style={styles.socialIcon}>🇬</Text>
              <Text style={[styles.socialText, { color: colors.textPrimary }]}>Continue with Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialButton, { borderColor: colors.cardBorder, backgroundColor: colors.surface, marginTop: 10 }]}
              onPress={() => handleSocialLogin('WhatsApp')}
              activeOpacity={0.7}
            >
              <Text style={styles.socialIcon}>💬</Text>
              <Text style={[styles.socialText, { color: colors.textPrimary }]}>Continue with WhatsApp</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Verification Code</Text>
            <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
              <TextInput
                style={[styles.textInput, styles.otpCenter, { color: colors.primary }]}
                placeholder="••••"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                value={otp}
                onChangeText={setOtp}
                maxLength={4}
                autoFocus={true}
              />
            </View>

            <Button
              title={loading ? 'Verifying...' : 'Verify & Continue'}
              onPress={handleVerifyOtp}
              variant="primary"
              size="lg"
              disabled={loading}
              style={{ marginTop: 16 }}
            />

            <TouchableOpacity onPress={() => setStep('phone')} style={styles.backLink}>
              <Text style={[styles.backLinkText, { color: colors.primary }]}>← Change phone number</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <Text style={[styles.legalText, { color: colors.textSecondary }]}>
        By continuing, you agree to our Terms & Privacy Policy
      </Text>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 54,
    paddingBottom: 30,
  },
  topSection: {
    alignItems: 'center',
    marginTop: 10,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 12,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 6,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 52,
  },
  flagEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  countryCode: {
    fontSize: 15,
    fontWeight: '700',
  },
  inputDivider: {
    width: 1,
    height: 24,
    marginHorizontal: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  otpCenter: {
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 8,
    fontWeight: '800',
  },
  orDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  orText: {
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    height: 48,
  },
  socialIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  socialText: {
    fontSize: 14,
    fontWeight: '600',
  },
  backLink: {
    alignItems: 'center',
    marginTop: 16,
  },
  backLinkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  legalText: {
    textAlign: 'center',
    fontSize: 12,
    paddingHorizontal: 20,
    lineHeight: 16,
  },
});
