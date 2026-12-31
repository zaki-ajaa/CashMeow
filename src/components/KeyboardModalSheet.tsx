import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Colors } from '../theme/tokens';
import { LiquidGlass } from './LiquidGlass';

interface KeyboardModalSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Keyboard-safe bottom-sheet modal for Android, iOS, and Web.
 * Automatically lifts above the soft keyboard and allows smooth scrolling
 * when forms or lists are taller than the remaining viewport.
 */
export function KeyboardModalSheet({
  visible,
  title,
  onClose,
  children,
}: KeyboardModalSheetProps) {
  const { height: windowHeight } = useWindowDimensions();

  if (!visible) return null;

  const maxScrollHeight = Math.max(260, Math.round(windowHeight * 0.72));

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'android' ? 16 : 0}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <LiquidGlass
          tier="floating"
          radius={28}
          variant="strong"
          style={styles.sheetWrap}
          contentStyle={styles.sheetInner}
        >
          <View style={styles.head}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <X size={20} color={Colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView
            style={{ maxHeight: maxScrollHeight }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {children}
          </ScrollView>
        </LiquidGlass>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.glassBackdrop,
    justifyContent: 'flex-end',
    padding: 10,
  },
  dismissArea: {
    flex: 1,
  },
  sheetWrap: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  sheetInner: {
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 17.5,
    fontWeight: '800',
    color: Colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  scrollContent: {
    paddingBottom: 14,
  },
});
