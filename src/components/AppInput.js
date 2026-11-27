import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

/**
 * Reusable themed form input with label, icon slots, password toggle, and error state.
 */
export function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  leftIcon,
  rightIcon,
  secureTextEntry = false,
  multiline = false,
  containerStyle,
  inputStyle,
  editable = true,
  ...rest
}) {
  const { colors, fonts, radii, typography } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [hidePassword, setHidePassword] = useState(secureTextEntry);

  const borderColor = error ? colors.error : isFocused ? colors.borderFocused : colors.border;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text
          style={[
            typography.caption,
            styles.label,
            { color: error ? colors.error : colors.textPrimary, fontFamily: fonts.semiBold },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: editable ? colors.surface : colors.surfaceMuted,
            borderColor,
            borderRadius: radii.md,
            minHeight: multiline ? 96 : 50,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        {leftIcon ? (
          <View style={[styles.leftSlot, multiline && styles.multilineSlot]}>{leftIcon}</View>
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={hidePassword}
          multiline={multiline}
          editable={editable}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              fontFamily: fonts.regular,
              paddingTop: multiline ? 12 : 0,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            inputStyle,
          ]}
          {...rest}
        />

        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidePassword((prev) => !prev)}
            style={styles.rightSlot}
            accessibilityLabel={hidePassword ? 'Show password' : 'Hide password'}
          >
            <Ionicons
              name={hidePassword ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>
        ) : rightIcon ? (
          <View style={styles.rightSlot}>{rightIcon}</View>
        ) : null}
      </View>

      {error ? (
        <Text style={[typography.caption, styles.feedback, { color: colors.error }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[typography.caption, styles.feedback, { color: colors.textSecondary }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    borderWidth: 1.25,
    paddingHorizontal: 14,
  },
  leftSlot: {
    marginRight: 10,
  },
  multilineSlot: {
    marginTop: 14,
  },
  rightSlot: {
    marginLeft: 10,
    paddingVertical: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  feedback: {
    marginTop: 5,
  },
});
