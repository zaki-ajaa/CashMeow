import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { CatMood } from '../types/models';

interface KucingOrenProps {
  mood?: CatMood;
  size?: number;
  peeking?: boolean;
}

/**
 * Custom playful vector Orange Tabby Cat ('Kucing Oren') mascot for CashMeow.
 * Supports 5 expressive moods: chill, wink, sultan, curious, panic, plus peeking paws.
 */
export const KucingOren = React.memo(function KucingOren({
  mood = 'chill',
  size = 56,
  peeking = false,
}: KucingOrenProps) {
  const fur = '#E59A5C';
  const furDark = '#C47337';
  const earInner = '#F5C4A8';
  const cream = '#FFF6EC';
  const ink = '#3A322C';
  const cheek = '#F0A79B';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Left & Right Ears */}
      <Path
        d="M18 46 L16 14 L42 30 Z"
        fill={fur}
        stroke={ink}
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
      <Path d="M22 39 L21 21 L35 31 Z" fill={earInner} />

      <Path
        d="M82 46 L84 14 L58 30 Z"
        fill={fur}
        stroke={ink}
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
      <Path d="M78 39 L79 21 L65 31 Z" fill={earInner} />

      {/* Head */}
      <Ellipse
        cx="50"
        cy="56"
        rx="36"
        ry="31"
        fill={fur}
        stroke={ink}
        strokeWidth={2.8}
      />

      {/* Tabby Forehead Stripes */}
      <Path d="M50 26 L50 38" stroke={furDark} strokeWidth={4} strokeLinecap="round" />
      <Path d="M40 28 L43 37" stroke={furDark} strokeWidth={3.5} strokeLinecap="round" />
      <Path d="M60 28 L57 37" stroke={furDark} strokeWidth={3.5} strokeLinecap="round" />

      {/* Side Tabby Stripes */}
      <Path d="M16 54 L24 55" stroke={furDark} strokeWidth={3} strokeLinecap="round" />
      <Path d="M18 62 L25 61" stroke={furDark} strokeWidth={3} strokeLinecap="round" />
      <Path d="M84 54 L76 55" stroke={furDark} strokeWidth={3} strokeLinecap="round" />
      <Path d="M82 62 L75 61" stroke={furDark} strokeWidth={3} strokeLinecap="round" />

      {/* Cream Muzzle */}
      <Ellipse cx="50" cy="67" rx="18" ry="13" fill={cream} />

      {/* Blush Cheeks */}
      <Ellipse cx="27" cy="64" rx="5.5" ry="3.2" fill={cheek} opacity={0.65} />
      <Ellipse cx="73" cy="64" rx="5.5" ry="3.2" fill={cheek} opacity={0.65} />

      {/* Whiskers */}
      <G stroke={ink} strokeWidth={1.8} strokeLinecap="round" opacity={0.75}>
        <Line x1="12" y1="60" x2="23" y2="62" />
        <Line x1="12" y1="67" x2="23" y2="66" />
        <Line x1="88" y1="60" x2="77" y2="62" />
        <Line x1="88" y1="67" x2="77" y2="66" />
      </G>

      {/* Eyes by Mood */}
      {mood === 'chill' && (
        <G>
          <Circle cx="36" cy="54" r="4.2" fill={ink} />
          <Circle cx="34.7" cy="52.6" r="1.4" fill="#FFFFFF" />
          <Circle cx="64" cy="54" r="4.2" fill={ink} />
          <Circle cx="62.7" cy="52.6" r="1.4" fill="#FFFFFF" />
        </G>
      )}

      {mood === 'wink' && (
        <G>
          <Circle cx="36" cy="54" r="4.2" fill={ink} />
          <Circle cx="34.7" cy="52.6" r="1.4" fill="#FFFFFF" />
          <Path
            d="M58 55 Q64 49 70 55"
            fill="none"
            stroke={ink}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </G>
      )}

      {mood === 'sultan' && (
        <G>
          {/* Cool Sunglasses */}
          <Rect x="22" y="46" width="24" height="15" rx="5" fill="#2A2420" stroke={ink} strokeWidth={2} />
          <Rect x="54" y="46" width="24" height="15" rx="5" fill="#2A2420" stroke={ink} strokeWidth={2} />
          <Line x1="46" y1="52" x2="54" y2="52" stroke={ink} strokeWidth={3} />
          <Line x1="27" y1="50" x2="33" y2="50" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.65} />
          <Line x1="59" y1="50" x2="65" y2="50" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.65} />
        </G>
      )}

      {mood === 'curious' && (
        <G>
          {/* Side-eye squinting */}
          <Path d="M29 48 L43 51" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M71 48 L57 50" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
          <Ellipse cx="36" cy="55" rx="5" ry="3.4" fill="#FFFFFF" stroke={ink} strokeWidth={2} />
          <Circle cx="38.5" cy="55" r="2.2" fill={ink} />
          <Ellipse cx="64" cy="55" rx="5" ry="3.4" fill="#FFFFFF" stroke={ink} strokeWidth={2} />
          <Circle cx="66.5" cy="55" r="2.2" fill={ink} />
        </G>
      )}

      {mood === 'panic' && (
        <G>
          {/* Wide shocked eyes + sweat drop */}
          <Circle cx="36" cy="54" r="7.5" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
          <Circle cx="36" cy="54" r="2.5" fill={ink} />
          <Circle cx="64" cy="54" r="7.5" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
          <Circle cx="64" cy="54" r="2.5" fill={ink} />
          <Path d="M78 36 Q82 42 78 46 Q74 42 78 36 Z" fill="#89C4E1" stroke={ink} strokeWidth={1.2} />
        </G>
      )}

      {/* Nose */}
      <Path d="M46.5 61.5 L53.5 61.5 L50 65.5 Z" fill="#D97A73" />

      {/* Mouth by Mood */}
      {mood === 'panic' ? (
        <Ellipse cx="50" cy="72" rx="6.5" ry="5.5" fill="#C9645B" stroke={ink} strokeWidth={2} />
      ) : mood === 'curious' ? (
        <Path d="M44 71 Q50 69 56 71" fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" />
      ) : mood === 'sultan' || mood === 'wink' ? (
        <G>
          <Path d="M42 68 Q46 73 50 69 Q54 73 58 68" fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" />
          <Path d="M46 71 Q50 77 54 71" fill="#E38A82" stroke={ink} strokeWidth={1.8} />
        </G>
      ) : (
        <Path d="M43 68 Q46.5 72.5 50 69 Q53.5 72.5 57 68" fill="none" stroke={ink} strokeWidth={2.3} strokeLinecap="round" />
      )}

      {/* Peeking Paws */}
      {peeking && (
        <G>
          <Ellipse cx="24" cy="86" rx="10" ry="7.5" fill={cream} stroke={ink} strokeWidth={2.5} />
          <Line x1="21" y1="84" x2="21" y2="91" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1="27" y1="84" x2="27" y2="91" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />

          <Ellipse cx="76" cy="86" rx="10" ry="7.5" fill={cream} stroke={ink} strokeWidth={2.5} />
          <Line x1="73" y1="84" x2="73" y2="91" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1="79" y1="84" x2="79" y2="91" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )}
    </Svg>
  );
});

export const PawWatermark = React.memo(function PawWatermark({
  size = 28,
  color = 'rgba(255,255,255,0.22)',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx="11" cy="14" r="4" fill={color} />
      <Circle cx="20" cy="10" r="4.2" fill={color} />
      <Circle cx="29" cy="14" r="4" fill={color} />
      <Circle cx="33" cy="22" r="3.5" fill={color} />
      <Path
        d="M12 27 C12 20, 28 20, 28 27 C28 32, 24 34, 20 33 C16 34, 12 32, 12 27 Z"
        fill={color}
      />
    </Svg>
  );
});
