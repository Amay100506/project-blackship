import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme';

import { SplashScreen } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { AuthScreen } from '../screens/AuthScreen';
import { BottomTabNavigator } from './BottomTabNavigator';
import { RideRadarScreen } from '../screens/RideRadarScreen';
import { SearchResultsScreen } from '../screens/SearchResultsScreen';
import { MatchingDetailsScreen } from '../screens/MatchingDetailsScreen';
import { JoinRequestScreen } from '../screens/JoinRequestScreen';
import { GroupManagementScreen } from '../screens/GroupManagementScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { ActiveJourneyScreen } from '../screens/ActiveJourneyScreen';
import { FareSummaryScreen } from '../screens/FareSummaryScreen';
import { SavingsDashboardScreen } from '../screens/SavingsDashboardScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';
import { VerificationScreen } from '../screens/VerificationScreen';
import { SafetyCentreScreen } from '../screens/SafetyCentreScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { CommunitiesScreen } from '../screens/CommunitiesScreen';
import { CreateJourneyScreen } from '../screens/CreateJourneyScreen';
import { FareIntelligenceScreen } from '../screens/FareIntelligenceScreen';

const Stack = createNativeStackNavigator();

export const AppNavigator = () => {
  const { colors, isDark } = useTheme();

  const navigationTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.cardBorder,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
        <Stack.Screen name="RideRadar" component={RideRadarScreen} />
        <Stack.Screen name="SearchResults" component={SearchResultsScreen} />
        <Stack.Screen name="MatchingDetails" component={MatchingDetailsScreen} />
        <Stack.Screen name="JoinRequest" component={JoinRequestScreen} />
        <Stack.Screen name="GroupManagement" component={GroupManagementScreen} />
        <Stack.Screen name="Chat" component={ChatScreen} />
        <Stack.Screen name="ActiveJourney" component={ActiveJourneyScreen} />
        <Stack.Screen name="FareSummary" component={FareSummaryScreen} />
        <Stack.Screen name="SavingsDashboard" component={SavingsDashboardScreen} />
        <Stack.Screen name="UserProfile" component={UserProfileScreen} />
        <Stack.Screen name="Verification" component={VerificationScreen} />
        <Stack.Screen name="SafetyCentre" component={SafetyCentreScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Communities" component={CommunitiesScreen} />
        <Stack.Screen name="CreateJourney" component={CreateJourneyScreen} />
        <Stack.Screen name="FareIntelligence" component={FareIntelligenceScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
