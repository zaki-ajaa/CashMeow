import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * Static, zero-CPU calm warm ambient pastel backdrop.
 * Eliminates continuous GPU repaint loops so battery and frame-rate stay optimal
 * on mid-range and entry-level mobile devices while still giving floating Liquid Glass
 * surfaces rich warm tones to refract through.
 */
export const AmbientBackdrop = React.memo(function AmbientBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" renderToHardwareTextureAndroid>
      <LinearGradient
        colors={['#FBF5EC', '#F6ECE0', '#FAF4EA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.blob, styles.blobApricot]} />
      <View style={[styles.blob, styles.blobSage]} />
      <View style={[styles.blob, styles.blobPeach]} />
    </View>
  );
});

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    borderRadius: 999,
  },
  blobApricot: {
    width: 260,
    height: 260,
    top: -65,
    right: -75,
    backgroundColor: 'rgba(226, 157, 104, 0.22)',
  },
  blobSage: {
    width: 230,
    height: 230,
    top: '36%',
    left: -95,
    backgroundColor: 'rgba(123, 182, 155, 0.17)',
  },
  blobPeach: {
    width: 270,
    height: 270,
    bottom: -45,
    right: -65,
    backgroundColor: 'rgba(224, 147, 136, 0.20)',
  },
});
