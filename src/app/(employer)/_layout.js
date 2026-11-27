import React from 'react';
import { Tabs } from 'expo-router';
import { BottomNavigation } from '../../components';
import { EMPLOYER_TABS } from '../../navigation/routes';

export default function EmployerTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomNavigation {...props} />}
    >
      {EMPLOYER_TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarLabel: tab.title,
            tabBarIconName: tab.icon,
            tabBarActiveIconName: tab.activeIcon,
          }}
        />
      ))}
    </Tabs>
  );
}
