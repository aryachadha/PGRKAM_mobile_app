import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { triggerSelectionHaptic } from '../utils/haptics';

/**
 * Role-aware custom bottom navigation bar for Expo Router <Tabs />.
 * Supports highlighted signature AR tab and subtle gradient active indicator.
 */
export function BottomNavigation({ state, descriptors, navigation, emitter, navigateToTab }) {
  const insets = useSafeAreaInsets();
  const { colors, fonts, shadows } = useTheme();

  if (!state) return null;

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 10),
        },
        shadows.lg,
      ]}
    >
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const descriptor = descriptors?.[route.key];
          if (!descriptor) return null;
          const { options = {} } = descriptor;
          if (options.href === null) return null;

          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
                ? options.title
                : route.name;

          const isFocused = state.index === index;
          const isFeaturedAR = route.name === 'ar-camera';
          const iconName = options.tabBarIconName || 'ellipse-outline';
          const activeIconName = options.tabBarActiveIconName || iconName;

          const onPress = () => {
            triggerSelectionHaptic();
            const eventSource = emitter || navigation;
            const event = eventSource?.emit
              ? eventSource.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                })
              : { defaultPrevented: false };

            if (!isFocused && !event?.defaultPrevented) {
              if (typeof navigateToTab === 'function') {
                navigateToTab(route.key);
              } else if (navigation?.navigate) {
                navigation.navigate(route.name, route.params);
              } else if (descriptor.navigation?.navigate) {
                descriptor.navigation.navigate(route.name, route.params);
              }
            }
          };

          if (isFeaturedAR) {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={label}
                style={styles.arTabWrap}
              >
                <LinearGradient
                  colors={isFocused ? colors.gradients.accent : colors.gradients.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.arButton, shadows.md]}
                >
                  <Ionicons name="scan" size={22} color={colors.textInverse} />
                </LinearGradient>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: isFocused ? colors.accent : colors.primary,
                      fontFamily: fonts.semiBold,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={label}
              style={styles.tabItem}
            >
              <View style={[styles.iconPill, isFocused && { backgroundColor: colors.primarySoft }]}>
                <Ionicons
                  name={isFocused ? activeIconName : iconName}
                  size={20}
                  color={isFocused ? colors.primary : colors.textSecondary}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: isFocused ? colors.primary : colors.textSecondary,
                    fontFamily: isFocused ? fonts.semiBold : fonts.medium,
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 99,
  },
  arTabWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    gap: 4,
  },
  arButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
});
