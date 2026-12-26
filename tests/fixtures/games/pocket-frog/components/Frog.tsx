import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

export function Frog({ size = 100 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx="50" cy="62" rx="36" ry="28" fill="#6fdc6b" />
      <Circle cx="32" cy="32" r="13" fill="#6fdc6b" />
      <Circle cx="68" cy="32" r="13" fill="#6fdc6b" />
      <Circle cx="32" cy="31" r="6" fill="#0b2b22" />
      <Circle cx="68" cy="31" r="6" fill="#0b2b22" />
      <Path d="M34 64 Q50 78 66 64" stroke="#0b2b22" strokeWidth={4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
