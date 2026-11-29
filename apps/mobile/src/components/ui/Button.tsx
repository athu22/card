import React from 'react';
import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';

interface ButtonProps extends PressableProps {
  title: string;
  variant?: 'primary' | 'purple' | 'secondary' | 'outline' | 'danger' | 'whatsapp';
  loading?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-blue-600 active:bg-blue-700',
  purple: 'bg-violet-600 active:bg-violet-700',
  secondary: 'bg-slate-900 active:bg-slate-800',
  outline: 'bg-white border border-slate-200 active:bg-slate-50',
  danger: 'bg-red-600 active:bg-red-700',
  whatsapp: 'bg-emerald-600 active:bg-emerald-700',
};

const TEXT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'text-white',
  purple: 'text-white',
  secondary: 'text-white',
  outline: 'text-slate-900',
  danger: 'text-white',
  whatsapp: 'text-white',
};

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  icon,
  className = '',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      disabled={isDisabled}
      className={`flex-row items-center justify-center rounded-2xl px-4 py-3.5 ${
        VARIANT_CLASSES[variant]
      } ${isDisabled ? 'opacity-60' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' ? '#2563eb' : '#ffffff'}
        />
      ) : (
        <>
          {icon ? <>{icon}</> : null}
          <Text
            className={`text-sm font-semibold ${TEXT_CLASSES[variant]} ${
              icon ? 'ml-2' : ''
            }`}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
