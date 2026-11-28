import React from 'react';
import { Tabs } from 'expo-router';
import { BottomNavigation } from '../../components';
import { CANDIDATE_TABS } from '../../navigation/routes';

export default function CandidateTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomNavigation {...props} />}
    >
      {CANDIDATE_TABS.map((tab) => (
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
      <Tabs.Screen name="job/[id]" options={{ href: null }} />
    </Tabs>
  );
}
