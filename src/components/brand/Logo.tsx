import { useState } from 'react';

type LogoVariant = 'on-dark' | 'on-light' | 'full-color';

const FILE_NAMES: Record<LogoVariant, string> = {
  'on-dark': 'saucony-logo-on-dark',
  'on-light': 'saucony-logo-on-light',
  'full-color': 'saucony-logo-full-color',
};

interface LogoProps {
  variant: LogoVariant;
  height?: number;
  className?: string;
}

/**
 * Logo de marca desde /public/brand (ver public/brand/README.md).
 * Prueba primero el .svg; si no existe, el .png; si tampoco, muestra el wordmark de texto.
 */
export default function Logo({ variant, height = 28, className = '' }: LogoProps) {
  const fileName = FILE_NAMES[variant];
  const [format, setFormat] = useState<'svg' | 'png' | 'fallback'>('svg');

  if (format === 'fallback') {
    const onDark = variant === 'on-dark';
    return (
      <span
        className={`font-ultrawide tracking-[0.2em] uppercase ${onDark ? 'text-paper' : 'text-ink'} ${className}`}
        style={{ fontSize: height * 0.6 }}
      >
        Saucony
      </span>
    );
  }

  return (
    <img
      src={`/brand/${fileName}.${format}`}
      alt="Saucony"
      height={height}
      style={{ height, width: 'auto' }}
      className={className}
      onError={() => setFormat(format === 'svg' ? 'png' : 'fallback')}
    />
  );
}
