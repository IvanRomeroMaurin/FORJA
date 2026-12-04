import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  /** Sin margen horizontal, para cuando la tarjeta ya vive dentro de un contenedor con padding. */
  flush?: boolean;
  accessibilityLabel?: string;
}

/** Superficie elevada con esquinas amplias: la unidad básica de las pantallas. */
export function Card({ children, onPress, flush = false, accessibilityLabel }: CardProps) {
  const className = `rounded-2xl bg-surface p-4 ${flush ? '' : 'mx-4'}`;
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        className={`${className} active:bg-surface-pressed`}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </Pressable>
    );
  }
  return <View className={className}>{children}</View>;
}
