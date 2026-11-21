import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { COLORS, FONTS } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { CreateJourneyScreen } from '../screens/CreateJourneyScreen';
import { SavingsDashboardScreen } from '../screens/SavingsDashboardScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ label, icon, focused }: { label: string; icon: string; focused: boolean }) => (
  <View style={styles.iconContainer}>
    <Text style={[styles.iconText, { opacity: focused ? 1 : 0.6 }]}>{icon}</Text>
    <Text
      style={[
        styles.tabLabel,
        { color: focused ? COLORS.primaryLight : COLORS.textMuted },
      ]}
    >
      {label}
    </Text>
  </View>
);

export const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Explore"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="EXPLORE" icon="🧭" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Create"
        component={CreateJourneyScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="CREATE" icon="➕" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="MyRides"
        component={SavingsDashboardScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="MY RIDES" icon="🚗" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={UserProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="PROFILE" icon="👤" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.surface,
    borderTopColor: COLORS.cardBorder,
    borderTopWidth: 1,
    height: 64,
    paddingBottom: 6,
    paddingTop: 6,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 20,
    marginBottom: 2,
  },
  tabLabel: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
