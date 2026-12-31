import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { CatAvatarId, CatMood } from '../types/models';
import { KucingOren } from './KucingOren';

export interface CatAvatarOption {
  id: CatAvatarId;
  labelId: string;
  labelEn: string;
  bg: string;
  border: string;
}

export const CAT_AVATAR_OPTIONS: CatAvatarOption[] = [
  { id: 'oren', labelId: 'Kucing Oren', labelEn: 'Orange Tabby', bg: '#FDE8D4', border: '#E4823A' },
  { id: 'calico', labelId: 'Mochi Calico', labelEn: 'Mochi Calico', bg: '#FFF2E6', border: '#E07A5F' },
  { id: 'tuxedo', labelId: 'Bos Tuxedo', labelEn: 'Tuxedo Boss', bg: '#ECEEF2', border: '#3A3F4B' },
  { id: 'siamese', labelId: 'Luna Siam', labelEn: 'Luna Siamese', bg: '#F7EFE6', border: '#8B6248' },
  { id: 'scottish', labelId: 'Boba Abu', labelEn: 'Scottish Grey', bg: '#EBF1F6', border: '#6C849B' },
  { id: 'sakura', labelId: 'Sakura Pink', labelEn: 'Sakura Pink', bg: '#FDEBF0', border: '#E06C8E' },
  { id: 'matcha', labelId: 'Matcha Mint', labelEn: 'Matcha Mint', bg: '#E4F6EC', border: '#2FA36B' },
  { id: 'astro', labelId: 'Astro Meow', labelEn: 'Astro Meow', bg: '#E6F1FC', border: '#3D8CE0' },
  { id: 'chef', labelId: 'Chef Oren', labelEn: 'Chef Oren', bg: '#FFF4E2', border: '#E89B2D' },
  { id: 'king', labelId: 'Sultan Crown', labelEn: 'Sultan Crown', bg: '#FEF5DA', border: '#D49A24' },
  { id: 'ninja', labelId: 'Shadow Ninja', labelEn: 'Shadow Ninja', bg: '#EDE9F8', border: '#5D4B8A' },
];

interface CatAvatarGraphicProps {
  avatarId: CatAvatarId;
  size?: number;
  mood?: CatMood;
}

/**
 * Renders 11 distinct charming vector cat avatars:
 * default Kucing Oren + 10 expressive cat variations.
 */
export const CatAvatarGraphic = React.memo(function CatAvatarGraphic({
  avatarId,
  size = 44,
  mood = 'chill',
}: CatAvatarGraphicProps) {
  if (avatarId === 'oren') {
    return <KucingOren mood={mood} size={size} />;
  }

  const ink = '#2F2722';

  // Per-variant palette
  const palette: Record<
    Exclude<CatAvatarId, 'oren'>,
    { fur: string; furAccent: string; earInner: string; muzzle: string; cheek: string; eyeColor?: string }
  > = {
    calico: {
      fur: '#FFF8F0',
      furAccent: '#E4823A',
      earInner: '#F6B8B8',
      muzzle: '#FFFFFF',
      cheek: '#F59CA9',
    },
    tuxedo: {
      fur: '#343840',
      furAccent: '#1E2026',
      earInner: '#E8A5B0',
      muzzle: '#FFFFFF',
      cheek: '#F09CA9',
    },
    siamese: {
      fur: '#F6E8D5',
      furAccent: '#6B4834',
      earInner: '#D4A893',
      muzzle: '#6B4834',
      cheek: '#E2A699',
      eyeColor: '#2E86DE',
    },
    scottish: {
      fur: '#9AAAB8',
      furAccent: '#738596',
      earInner: '#D9AEB5',
      muzzle: '#E7EEF4',
      cheek: '#F0A9B5',
      eyeColor: '#D98B2B',
    },
    sakura: {
      fur: '#F9C6D5',
      furAccent: '#E892AE',
      earInner: '#FFE3EC',
      muzzle: '#FFF5F8',
      cheek: '#F2789F',
    },
    matcha: {
      fur: '#9CD9B4',
      furAccent: '#5FB482',
      earInner: '#E3F8EA',
      muzzle: '#F4FCF7',
      cheek: '#F0A2A2',
    },
    astro: {
      fur: '#F0A85E',
      furAccent: '#D17D34',
      earInner: '#FAD0B8',
      muzzle: '#FFF7EC',
      cheek: '#F4A298',
    },
    chef: {
      fur: '#E99B58',
      furAccent: '#C5702D',
      earInner: '#F7C9AE',
      muzzle: '#FFF8F0',
      cheek: '#F3A096',
    },
    king: {
      fur: '#F5CB78',
      furAccent: '#D99E34',
      earInner: '#FCE1B6',
      muzzle: '#FFF9EC',
      cheek: '#F2A39A',
    },
    ninja: {
      fur: '#464259',
      furAccent: '#2D2A3B',
      earInner: '#C99AA8',
      muzzle: '#DCD8EC',
      cheek: '#E88F9A',
    },
  };

  const p = palette[avatarId];
  const isFoldedEars = avatarId === 'scottish';
  const headCy = avatarId === 'chef' || avatarId === 'king' ? 61 : 57;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Astro helmet backdrop glow */}
      {avatarId === 'astro' && (
        <Circle cx="50" cy="54" r="44" fill="#D8EEFF" stroke="#3D8CE0" strokeWidth={3} />
      )}

      {/* Ears */}
      {isFoldedEars ? (
        <G>
          <Path
            d="M18 48 Q16 30 35 34 Q28 45 18 48 Z"
            fill={p.furAccent}
            stroke={ink}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <Path
            d="M82 48 Q84 30 65 34 Q72 45 82 48 Z"
            fill={p.furAccent}
            stroke={ink}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
        </G>
      ) : (
        <G>
          <Path
            d={`M19 ${headCy - 8} L18 ${headCy - 37} L42 ${headCy - 23} Z`}
            fill={avatarId === 'siamese' ? p.furAccent : avatarId === 'calico' ? '#E4823A' : p.fur}
            stroke={ink}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <Path
            d={`M23 ${headCy - 14} L22 ${headCy - 30} L36 ${headCy - 21} Z`}
            fill={p.earInner}
          />
          <Path
            d={`M81 ${headCy - 8} L82 ${headCy - 37} L58 ${headCy - 23} Z`}
            fill={avatarId === 'siamese' ? p.furAccent : avatarId === 'calico' ? '#3B3633' : p.fur}
            stroke={ink}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <Path
            d={`M77 ${headCy - 14} L78 ${headCy - 30} L64 ${headCy - 21} Z`}
            fill={p.earInner}
          />
        </G>
      )}

      {/* Head */}
      <Ellipse
        cx="50"
        cy={headCy}
        rx="34"
        ry="29"
        fill={p.fur}
        stroke={ink}
        strokeWidth={2.6}
      />

      {/* Calico Patches */}
      {avatarId === 'calico' && (
        <G>
          <Path d="M22 44 Q33 32 45 38 Q39 50 24 52 Z" fill="#E4823A" opacity={0.9} />
          <Path d="M78 44 Q67 34 59 42 Q66 53 79 52 Z" fill="#3B3633" opacity={0.85} />
        </G>
      )}

      {/* Tuxedo white bib & forehead diamond */}
      {avatarId === 'tuxedo' && (
        <G>
          <Path d="M32 62 Q50 53 68 62 Q64 84 50 86 Q36 84 32 62 Z" fill="#FFFFFF" />
          <Path d="M50 40 L45 55 L55 55 Z" fill="#FFFFFF" />
        </G>
      )}

      {/* Siamese dark face mask */}
      {avatarId === 'siamese' && (
        <Ellipse cx="50" cy={headCy + 4} rx="22" ry="15" fill={p.furAccent} opacity={0.88} />
      )}

      {/* Matcha forehead stripes & sprout */}
      {avatarId === 'matcha' && (
        <G>
          <Path d="M50 28 Q50 18 43 16" fill="none" stroke="#2D8659" strokeWidth={2.8} strokeLinecap="round" />
          <Ellipse cx="41" cy="15" rx="6" ry="3.5" fill="#46B87F" stroke={ink} strokeWidth={1.6} />
          <Ellipse cx="55" cy="17" rx="5.5" ry="3" fill="#5CC992" stroke={ink} strokeWidth={1.6} />
        </G>
      )}

      {/* Sakura cute flower on right ear */}
      {avatarId === 'sakura' && (
        <G>
          <Circle cx="73" cy="33" r="4.5" fill="#FF6B9D" />
          <Circle cx="79" cy="37" r="4.5" fill="#FF6B9D" />
          <Circle cx="76" cy="43" r="4.5" fill="#FF6B9D" />
          <Circle cx="69" cy="42" r="4.5" fill="#FF6B9D" />
          <Circle cx="67" cy="36" r="4.5" fill="#FF6B9D" />
          <Circle cx="73" cy="38" r="3.2" fill="#FFE066" />
        </G>
      )}

      {/* Chef Hat */}
      {avatarId === 'chef' && (
        <G>
          <Circle cx="36" cy="24" r="10" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
          <Circle cx="50" cy="19" r="12" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
          <Circle cx="64" cy="24" r="10" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
          <Rect x="32" y="25" width="36" height="12" rx="4" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
        </G>
      )}

      {/* Sultan Crown */}
      {avatarId === 'king' && (
        <G>
          <Polygon
            points="31,34 35,16 44,26 50,13 56,26 65,16 69,34"
            fill="#F6C343"
            stroke={ink}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <Circle cx="50" cy="27" r="2.6" fill="#E05252" />
          <Circle cx="39" cy="28" r="2" fill="#3D8CE0" />
          <Circle cx="61" cy="28" r="2" fill="#2FA36B" />
        </G>
      )}

      {/* Ninja Headband */}
      {avatarId === 'ninja' && (
        <G>
          <Path
            d="M19 45 Q50 38 81 45 L82 52 Q50 45 18 52 Z"
            fill="#D63B47"
            stroke={ink}
            strokeWidth={2}
          />
          <Rect x="42" y="40" width="16" height="9" rx="3" fill="#CBD5E1" stroke={ink} strokeWidth={1.8} />
          <Line x1="46" y1="44.5" x2="54" y2="44.5" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )}

      {/* Muzzle (skip solid fill for Siamese dark mask so it stays authentic) */}
      {avatarId !== 'siamese' && avatarId !== 'tuxedo' && (
        <Ellipse cx="50" cy={headCy + 10} rx="16" ry="11" fill={p.muzzle} />
      )}

      {/* Blush Cheeks */}
      <Ellipse cx="28" cy={headCy + 7} rx="5" ry="3" fill={p.cheek} opacity={0.65} />
      <Ellipse cx="72" cy={headCy + 7} rx="5" ry="3" fill={p.cheek} opacity={0.65} />

      {/* Whiskers */}
      <G stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.7}>
        <Line x1="13" y1={headCy + 4} x2="23" y2={headCy + 6} />
        <Line x1="13" y1={headCy + 10} x2="23" y2={headCy + 10} />
        <Line x1="87" y1={headCy + 4} x2="77" y2={headCy + 6} />
        <Line x1="87" y1={headCy + 10} x2="77" y2={headCy + 10} />
      </G>

      {/* Eyes */}
      {avatarId === 'king' ? (
        <G>
          <Rect x="24" y={headCy - 9} width="22" height="13" rx="4" fill="#231F1D" stroke={ink} strokeWidth={2} />
          <Rect x="54" y={headCy - 9} width="22" height="13" rx="4" fill="#231F1D" stroke={ink} strokeWidth={2} />
          <Line x1="46" y1={headCy - 3} x2="54" y2={headCy - 3} stroke={ink} strokeWidth={2.5} />
          <Line x1="28" y1={headCy - 5} x2="34" y2={headCy - 5} stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.65} />
          <Line x1="58" y1={headCy - 5} x2="64" y2={headCy - 5} stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.65} />
        </G>
      ) : avatarId === 'ninja' ? (
        <G>
          <Path d="M29 56 L42 58 L39 62 L29 60 Z" fill="#FDE047" stroke={ink} strokeWidth={1.5} />
          <Path d="M71 56 L58 58 L61 62 L71 60 Z" fill="#FDE047" stroke={ink} strokeWidth={1.5} />
        </G>
      ) : (
        <G>
          <Circle cx="36" cy={headCy - 2} r="4.6" fill={p.eyeColor || ink} />
          <Circle cx="34.6" cy={headCy - 3.4} r="1.5" fill="#FFFFFF" />
          <Circle cx="64" cy={headCy - 2} r="4.6" fill={p.eyeColor || ink} />
          <Circle cx="62.6" cy={headCy - 3.4} r="1.5" fill="#FFFFFF" />
        </G>
      )}

      {/* Nose */}
      <Path
        d={`M47 ${headCy + 5} L53 ${headCy + 5} L50 ${headCy + 8.8} Z`}
        fill={avatarId === 'tuxedo' || avatarId === 'siamese' ? '#E68A95' : '#D97A73'}
      />

      {/* Mouth */}
      <Path
        d={`M43 ${headCy + 11} Q46.5 ${headCy + 15} 50 ${headCy + 12} Q53.5 ${headCy + 15} 57 ${headCy + 11}`}
        fill="none"
        stroke={avatarId === 'siamese' ? '#FFF2E6' : ink}
        strokeWidth={2.2}
        strokeLinecap="round"
      />

      {/* Tuxedo Red Bowtie */}
      {avatarId === 'tuxedo' && (
        <G>
          <Polygon points="41,82 50,86 41,90" fill="#D94555" stroke={ink} strokeWidth={1.5} />
          <Polygon points="59,82 50,86 59,90" fill="#D94555" stroke={ink} strokeWidth={1.5} />
          <Circle cx="50" cy="86" r="2.6" fill="#F06472" stroke={ink} strokeWidth={1.4} />
        </G>
      )}

      {/* Astro Glass Reflection Highlight */}
      {avatarId === 'astro' && (
        <Path
          d="M20 34 Q28 20 44 16"
          fill="none"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
});

interface UserAvatarProps {
  avatarId?: CatAvatarId;
  customPhotoUri?: string;
  mood?: CatMood;
  size?: number;
}

/**
 * Displays the user's selected profile picture:
 * - Custom uploaded photo when set (or Google photo if explicitly chosen)
 * - Otherwise one of the 11 charming SVG cat avatars.
 */
export const UserAvatar = React.memo(function UserAvatar({
  avatarId = 'oren',
  customPhotoUri,
  mood = 'chill',
  size = 38,
}: UserAvatarProps) {
  if (customPhotoUri) {
    return (
      <View
        style={[
          styles.photoWrap,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Image
          source={{ uri: customPhotoUri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
        />
      </View>
    );
  }

  return <CatAvatarGraphic avatarId={avatarId} mood={mood} size={size} />;
});

const styles = StyleSheet.create({
  photoWrap: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
