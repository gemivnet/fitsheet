// RootTabs.tsx — bottom tabs (Home · Food · Weight · Activity · More). Food/Weight/More are
// native-stacks so their sub-screens push cleanly.

import React from 'react';
import { useWindowDimensions } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components';
import { Radius, font, useTheme } from '../theme';
import {
  ActivityScreen,
  AddFoodScreen,
  AnalyticsScreen,
  CycleScreen,
  DiningOutScreen,
  DishBuilderScreen,
  FoodDayScreen,
  HomeScreen,
  LabelCaptureScreen,
  LogWeightScreen,
  GoalsScreen,
  MarmaladeChatScreen,
  MealPlanScreen,
  MoreHubScreen,
  NotesScreen,
  RecipesScreen,
  SettingsScreen,
  WeightScreen,
} from '../screens';
import type { FoodStackParams, MoreStackParams, RootTabParams, WeightStackParams } from './types';

const FoodNav = createNativeStackNavigator<FoodStackParams>();
function FoodStack() {
  return (
    <FoodNav.Navigator screenOptions={{ headerShown: false }}>
      <FoodNav.Screen name="FoodDay" component={FoodDayScreen} />
      <FoodNav.Screen name="AddFood" component={AddFoodScreen} />
      <FoodNav.Screen name="LabelCapture" component={LabelCaptureScreen} />
      <FoodNav.Screen name="DishBuilder" component={DishBuilderScreen} />
      <FoodNav.Screen name="DiningOut" component={DiningOutScreen} />
    </FoodNav.Navigator>
  );
}

const WeightNav = createNativeStackNavigator<WeightStackParams>();
function WeightStack() {
  return (
    <WeightNav.Navigator screenOptions={{ headerShown: false }}>
      <WeightNav.Screen name="Weight" component={WeightScreen} />
      <WeightNav.Screen name="LogWeight" component={LogWeightScreen} options={{ presentation: 'modal' }} />
    </WeightNav.Navigator>
  );
}

const MoreNav = createNativeStackNavigator<MoreStackParams>();
function MoreStack() {
  return (
    <MoreNav.Navigator screenOptions={{ headerShown: false }}>
      <MoreNav.Screen name="MoreHub" component={MoreHubScreen} />
      <MoreNav.Screen name="Notes" component={NotesScreen} />
      <MoreNav.Screen name="Recipes" component={RecipesScreen} />
      <MoreNav.Screen name="MealPlan" component={MealPlanScreen} />
      <MoreNav.Screen name="Analytics" component={AnalyticsScreen} />
      <MoreNav.Screen name="Settings" component={SettingsScreen} />
      <MoreNav.Screen name="MarmaladeChat" component={MarmaladeChatScreen} />
      <MoreNav.Screen name="Goals" component={GoalsScreen} />
      <MoreNav.Screen name="Cycle" component={CycleScreen} />
    </MoreNav.Navigator>
  );
}

const TAB_ICON: Record<keyof RootTabParams, IconName> = {
  Home: 'home',
  Food: 'food',
  Weight: 'weight',
  Activity: 'activity',
  More: 'more',
};

const Tab = createBottomTabNavigator<RootTabParams>();

export function RootTabs() {
  const t = useTheme();
  // Lift the bar by the bottom safe-area inset so the buttons clear the iOS home indicator
  // when the PWA runs full-screen from the home screen (otherwise they get clipped).
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: t.accentInk,
        tabBarInactiveTintColor: t.muted,
        tabBarActiveBackgroundColor: t.accentSoft,
        tabBarLabelPosition: 'below-icon',
        // floats over the ground, no wider than the content, and takes 64px above the inset
        tabBarStyle: {
          backgroundColor: t.surface,
          borderTopWidth: 0,
          borderRadius: Radius.card,
          width: Math.min(width, 600) - 16,
          alignSelf: 'center',
          height: 58,
          paddingTop: 5,
          paddingBottom: 5,
          paddingHorizontal: 5,
          overflow: 'visible',
          marginBottom: insets.bottom + 6,
          ...t.shadowFloat,
        },
        tabBarItemStyle: { borderRadius: Radius.field, overflow: 'hidden', marginHorizontal: 2 },
        tabBarIconStyle: { height: 22 },
        tabBarLabelStyle: { ...font(500), fontSize: 13, lineHeight: 16 },
        tabBarIcon: ({ color }) => <Icon name={TAB_ICON[route.name]} size={22} color={color} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Food" component={FoodStack} />
      <Tab.Screen name="Weight" component={WeightStack} />
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen
        name="More"
        component={MoreStack}
        listeners={({ navigation }) => ({
          // always land on the hub — otherwise the tab stays parked on whatever sub-screen
          // (e.g. Marmalade's chat) was last opened inside the More stack.
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('More', { screen: 'MoreHub' });
          },
        })}
      />
    </Tab.Navigator>
  );
}
