import React, { useState } from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { ScalePressable } from './ScalePressable';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  className?: string;
  containerClassName?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  className = '',
  containerClassName = '',
  secureTextEntry,
  onFocus,
  onBlur,
  ...props
}) => {
  const { colorScheme, primaryColor } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const placeholderColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.35)' : 'rgba(15, 23, 42, 0.35)';
  const iconColor =
    colorScheme === 'dark' ? 'rgba(248, 250, 252, 0.5)' : 'rgba(15, 23, 42, 0.5)';

  const borderClass = error
    ? 'border-red-500'
    : isFocused
    ? 'border-primary'
    : 'border-border/80';

  return (
    <View className={`mb-4 ${containerClassName}`}>
      {label && (
        <Text className="text-foreground/70 text-xs font-semibold mb-1.5">
          {label}
        </Text>
      )}
      <View
        className={`bg-surface border ${borderClass} rounded-2xl px-4 h-14 flex-row items-center`}
      >
        <TextInput
          className={`flex-1 text-foreground text-base ${className}`}
          placeholderTextColor={placeholderColor}
          selectionColor={primaryColor}
          secureTextEntry={secureTextEntry ? !isPasswordVisible : false}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {secureTextEntry && (
          <ScalePressable
            onPress={() => setIsPasswordVisible((prev) => !prev)}
            accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
            className="pl-3 py-2"
          >
            <MaterialCommunityIcons
              name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={iconColor}
            />
          </ScalePressable>
        )}
      </View>
      {error && (
        <Text className="text-red-500 text-xs font-medium mt-1.5 ml-1">
          {error}
        </Text>
      )}
    </View>
  );
};
