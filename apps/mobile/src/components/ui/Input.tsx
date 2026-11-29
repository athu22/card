import React from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  required?: boolean;
}

export function Input({
  label,
  error,
  helperText,
  required,
  multiline,
  className = '',
  ...props
}: InputProps) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
        {label}
        {required ? <Text className="text-red-500"> *</Text> : null}
      </Text>
      <TextInput
        placeholderTextColor="#94a3b8"
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        className={`rounded-xl border bg-white px-3.5 py-3 text-sm text-slate-900 ${
          error ? 'border-red-400' : 'border-slate-200'
        } ${multiline ? 'min-h-[92px]' : ''} ${className}`}
        {...props}
      />
      {error ? (
        <Text className="mt-1 text-xs text-red-600">{error}</Text>
      ) : helperText ? (
        <Text className="mt-1 text-xs text-slate-500">{helperText}</Text>
      ) : null}
    </View>
  );
}
