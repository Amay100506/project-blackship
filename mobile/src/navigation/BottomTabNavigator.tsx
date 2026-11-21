import React from 'react';
import { Text, View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme, RADIUS, FONTS, SHADOWS } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { CreateJourneyScreen } from '../screens/CreateJourneyScreen';
import { SavingsDashboardScreen } from '../screens/SavingsDashboardScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ label, icon, focused, colors }: { label: string; icon: string; focused: boolean; colors: any }) => (
  <View style={[styles.iconContainer, focused && [styles.activePill, { backgroundColor: colors.surfaceLight }]]}>
    <Text style={[styles.iconText, { opacity: focused ? 1 : 0.65 }]}>{icon}</Text>
    <Text
      style={[
        styles.tabLabel,
        {
          color: focused ? colors.primaryLight : colors.textMuted,
          fontWeight: focused ? '800' : '600',
        },
      ]}
    >
      {label}
    </Text>
  </View>
);

export const BottomTabNavigator = () => {
  const { colors, isDark } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.cardBorder,
          },
          SHADOWS.md,
        ],
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Explore"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="EXPLORE" icon="🧭" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Create"
        component={CreateJourneyScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="CREATE" icon="➕" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="MyRides"
        component={SavingsDashboardScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="SAVINGS" icon="💸" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={UserProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="PROFILE" icon="👤" focused={focused} colors={colors} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 1,
    height: Platform.OS === 'ios' ? 76 : 64,
    paddingBottom: Platform.OS === 'ios' ? 16 : 8,
    paddingTop: 8,
    elevation: 8,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
  },
  activePill: {
    paddingHorizontal: 14,
  },
  iconText: {
    fontSize: 20,
    marginBottom: 2,
  },
  tabLabel: {
    ...FONTS.caption,
    fontSize: 9,
    letterSpacing: 0.8,
  },
});
