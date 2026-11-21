import React from 'react';
import { Text, View, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, RADIUS, FONTS, SHADOWS } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { SearchResultsScreen } from '../screens/SearchResultsScreen';
import { ActiveJourneyScreen } from '../screens/ActiveJourneyScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';

const Tab = createBottomTabNavigator();

const TabItem = ({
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
  <View style={[styles.tabItemContainer, focused && styles.tabItemActive]}>
    <View
      style={[
        styles.iconWrapper,
        {
          backgroundColor: focused ? colors.primary : 'transparent',
        },
      ]}
    >
      <Text style={[styles.iconText, { color: focused ? '#FFFFFF' : colors.textSecondary }]}>
        {icon}
      </Text>
    </View>
    <Text
      style={[
        styles.tabLabel,
        {
          color: focused ? colors.primary : colors.textSecondary,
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
  const insets = useSafeAreaInsets();
  const bottomBarHeight = Platform.OS === 'ios' ? 70 + insets.bottom : Math.max(64 + insets.bottom, 68);
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.cardBorder,
            height: bottomBarHeight,
            paddingBottom: bottomPadding,
          },
          SHADOWS.md,
        ],
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem label="Home" icon="🏠" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Explore"
        component={SearchResultsScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem label="Explore" icon="🔍" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="MyRides"
        component={ActiveJourneyScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem label="My Rides" icon="📋" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem label="Chat" icon="💬" focused={focused} colors={colors} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={UserProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem label="Profile" icon="👤" focused={focused} colors={colors} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    height: Platform.OS === 'ios' ? 88 : 72,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    borderTopWidth: 1.5,
    elevation: 12,
  },
  tabItemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 58,
  },
  tabItemActive: {},
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  iconText: {
    fontSize: 18,
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 1,
  },
});
