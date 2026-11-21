import React from 'react';
import { Text, View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme, RADIUS, FONTS, SHADOWS } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { ActiveJourneyScreen } from '../screens/ActiveJourneyScreen';
import { SafetyCentreScreen } from '../screens/SafetyCentreScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({
  label,
  icon,
  focused,
  colors,
}: {
  label: string;
  icon: string;
  focused: boolean;
  colors: any;
}) => (
  <View style={[styles.iconContainer, focused && [styles.activePill, { backgroundColor: colors.surfaceLight }]]}>
    <Text style={[styles.iconText, { opacity: focused ? 1 : 0.65 }]}>{icon}</Text>
    <Text
      style={[
        styles.tabLabel,
        {
          color: focused ? colors.primaryLight : colors.textMuted,
          fontWeight: focused ? '700' : '500',
        },
      ]}
    >
      {label}
    </Text>
  </View>
);

export const BottomTabNavigator = () => {
  const { colors } = useTheme();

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
        name="Ride"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="Ride" icon="🚗" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Activity"
        component={ActiveJourneyScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="Activity" icon="📍" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Safety"
        component={SafetyCentreScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="Safety" icon="🛡️" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Account"
        component={UserProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon label="Account" icon="👤" focused={focused} colors={colors} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    height: Platform.OS === 'ios' ? 84 : 68,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    borderTopWidth: 1,
    elevation: 12,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  activePill: {
    paddingHorizontal: 16,
  },
  iconText: {
    fontSize: 20,
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: 0.3,
  },
});
