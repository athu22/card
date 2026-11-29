import React, { useEffect, useRef } from 'react';
import { Animated, Easing, type ViewProps } from 'react-native';

interface AnimatedEntryProps extends ViewProps {
  delay?: number;
  children: React.ReactNode;
  className?: string;
}

export function AnimatedEntry({
  delay = 0,
  children,
  style,
  className,
  ...rest
}: AnimatedEntryProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 320,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 320,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View
      className={className}
      style={[{ opacity, transform: [{ translateY }] }, style]}
      {...rest}
    >
      {children}
    </Animated.View>
  );
}
