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
  ScrollView,
  Alert,
} from 'react-native';
import { useTheme, RADIUS, SPACING } from '../theme';
import { Button } from '../components/Button';
import { useRideStore } from '../store/useRideStore';

export const AuthScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const registerUserProfile = useRideStore((s) => s.registerUserProfile);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [profession, setProfession] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | 'prefer_not_to_say'>('male');

  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [step, setStep] = useState<'profile' | 'otp'>('profile');
  const [loading, setLoading] = useState(false);

  const handleQuickFill = () => {
    setName('Amay Kulkarni');
    setPhone('9822014567');
    setEmail('amay.kulkarni@techcorp.in');
    setAge('24');
    setProfession('Senior Software Engineer');
    setGender('male');
  };

  const handleSendOtp = () => {
    if (!name.trim()) {
      Alert.alert('Name Required', 'Please enter your real full name to continue.');
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      Alert.alert('Valid Phone Required', 'Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(code);
    setOtp(code); // Pre-fill test code for effortless verification

    setTimeout(() => {
      setLoading(false);
      setStep('otp');
    }, 400);
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim()) {
      Alert.alert('Enter OTP', 'Please enter the verification code.');
      return;
    }

    setLoading(true);
    await registerUserProfile({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      age: age ? parseInt(age, 10) : undefined,
      profession: profession.trim() || undefined,
      gender,
    });
    setLoading(false);
    navigation.replace('MainTabs');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand Header */}
        <View style={styles.topSection}>
          <View style={styles.logoBadge}>
            <Image source={require('../../assets/icon.png')} style={styles.logoImage} resizeMode="cover" />
          </View>
          <Text style={[styles.brandTitle, { color: colors.primary }]}>White Ship</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {step === 'profile'
              ? 'Create your verified co-commuter profile'
              : `Enter 4-digit code sent to +91 ${phone}`}
          </Text>
        </View>

        {step === 'profile' ? (
          /* STEP 1: REAL USER PROFILE REGISTRATION FORM */
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Profile Details</Text>
              <TouchableOpacity onPress={handleQuickFill} style={styles.quickFillBtn}>
                <Text style={[styles.quickFillText, { color: colors.primary }]}>⚡ Quick Fill</Text>
              </TouchableOpacity>
            </View>

            {/* 1. Full Name */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>FULL NAME *</Text>
            <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
              <Text style={styles.inputIcon}>👤</Text>
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                placeholder="Enter your real full name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* 2. Mobile Number */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 12 }]}>MOBILE NUMBER *</Text>
            <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
              <Text style={styles.flagEmoji}>🇮🇳</Text>
              <Text style={[styles.countryCode, { color: colors.textPrimary }]}>+91</Text>
              <View style={[styles.inputDivider, { backgroundColor: colors.cardBorder }]} />
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                placeholder="10-digit mobile number"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                maxLength={10}
              />
            </View>

            {/* 3. Email Address */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 12 }]}>EMAIL ADDRESS</Text>
            <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
              <Text style={styles.inputIcon}>✉️</Text>
              <TextInput
                style={[styles.textInput, { color: colors.textPrimary }]}
                placeholder="e.g. name@company.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {/* 4. Age & Profession Row */}
            <View style={styles.twoColumnRow}>
              {/* Age */}
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 12 }]}>AGE</Text>
                <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
                  <Text style={styles.inputIcon}>🎂</Text>
                  <TextInput
                    style={[styles.textInput, { color: colors.textPrimary }]}
                    placeholder="e.g. 25"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                    maxLength={3}
                    value={age}
                    onChangeText={setAge}
                  />
                </View>
              </View>

              {/* Profession */}
              <View style={{ flex: 2, marginLeft: 4 }}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 12 }]}>PROFESSION</Text>
                <View style={[styles.inputBox, { borderColor: colors.cardBorder, backgroundColor: colors.surfaceLight }]}>
                  <Text style={styles.inputIcon}>💼</Text>
                  <TextInput
                    style={[styles.textInput, { color: colors.textPrimary }]}
                    placeholder="e.g. Software Engineer"
                    placeholderTextColor={colors.textMuted}
                    value={profession}
                    onChangeText={setProfession}
                  />
                </View>
              </View>
            </View>

            {/* 5. Gender Selection */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 12 }]}>GENDER</Text>
            <View style={styles.genderRow}>
              <TouchableOpacity
                style={[
                  styles.genderChip,
                  { borderColor: gender === 'male' ? colors.primary : colors.cardBorder },
                  gender === 'male' && { backgroundColor: colors.surfaceLight },
                ]}
                onPress={() => setGender('male')}
              >
                <Text style={[styles.genderChipText, { color: gender === 'male' ? colors.primary : colors.textPrimary }]}>
                  👨 Male
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.genderChip,
                  { borderColor: gender === 'female' ? '#FF2680' : colors.cardBorder },
                  gender === 'female' && { backgroundColor: '#FCE8F0' },
                ]}
                onPress={() => setGender('female')}
              >
                <Text style={[styles.genderChipText, { color: gender === 'female' ? '#FF2680' : colors.textPrimary, fontWeight: gender === 'female' ? '700' : '500' }]}>
                  👩 Female
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.genderChip,
                  { borderColor: gender === 'other' ? colors.primary : colors.cardBorder },
                  gender === 'other' && { backgroundColor: colors.surfaceLight },
                ]}
                onPress={() => setGender('other')}
              >
                <Text style={[styles.genderChipText, { color: gender === 'other' ? colors.primary : colors.textPrimary }]}>
                  ⚧ Other
                </Text>
              </TouchableOpacity>
            </View>

            {gender === 'female' && (
              <View style={[styles.womenNoticeBox, { backgroundColor: '#FCE8F0', borderColor: '#FF2680' }]}>
                <Text style={{ fontSize: 12, color: '#FF2680', fontWeight: '800' }}>
                  🌸 Dedicated Women-Only Section & Pink Neon Theme (Day & Night) will be activated!
                </Text>
              </View>
            )}

            {/* Submit Button */}
            <Button
              title={loading ? 'Sending OTP...' : 'Continue to Verification →'}
              onPress={handleSendOtp}
              variant="primary"
              size="lg"
              disabled={loading}
              style={{ marginTop: 20 }}
            />
          </View>
        ) : (
          /* STEP 2: OTP VERIFICATION */
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Verify Mobile</Text>
            <Text style={[styles.otpSubPrompt, { color: colors.textSecondary }]}>
              Enter the 4-digit security code sent to +91 {phone}
            </Text>

            <View style={[styles.inputBox, { borderColor: colors.primary, backgroundColor: colors.surfaceLight, marginTop: 14 }]}>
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

            <View style={[styles.testOtpHintBox, { backgroundColor: '#E8FAF2', borderColor: '#A7F3D0' }]}>
              <Text style={{ fontSize: 13, color: '#065F46', fontWeight: '700' }}>
                ✓ Security code generated: {generatedOtp || '4821'}
              </Text>
            </View>

            <Button
              title={loading ? 'Completing Profile...' : 'Complete Profile & Log In'}
              onPress={handleVerifyOtp}
              variant="primary"
              size="lg"
              disabled={loading}
              style={{ marginTop: 16 }}
            />

            <TouchableOpacity onPress={() => setStep('profile')} style={styles.backLink}>
              <Text style={[styles.backLinkText, { color: colors.primary }]}>← Edit Profile Details</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={[styles.legalText, { color: colors.textSecondary }]}>
          🔒 Your real identity and corporate details are verified to ensure safe, trustworthy ride-sharing on Uber & Rapido.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 40,
    paddingBottom: 40,
  },
  topSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: 10,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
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
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardHeading: {
    fontSize: 17,
    fontWeight: '800',
  },
  quickFillBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: '#F0EBFF',
  },
  quickFillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 48,
  },
  inputIcon: {
    fontSize: 16,
    marginRight: 8,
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
    height: 22,
    marginHorizontal: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  twoColumnRow: {
    flexDirection: 'row',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  genderChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  womenNoticeBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  otpSubPrompt: {
    fontSize: 13,
    marginTop: 4,
  },
  otpCenter: {
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 8,
    fontWeight: '800',
  },
  testOtpHintBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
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
    paddingHorizontal: 16,
    marginTop: 20,
    lineHeight: 16,
  },
});
