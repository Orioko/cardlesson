import { useEffect, useMemo, useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../../shared/theme/theme';
import type { CardFaces } from './dictionaryWords';

interface WordFlipCardProps {
  faces: CardFaces;
  isFlipped: boolean;
  noTranslationLabel: string;
  onFlip: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const FLIP_DURATION_MS = 260;

export const WordFlipCard = ({
  faces,
  isFlipped,
  noTranslationLabel,
  onFlip,
  onEdit,
  onDelete,
}: WordFlipCardProps) => {
  const [rotation] = useState(() => new Animated.Value(isFlipped ? 180 : 0));

  useEffect(() => {
    Animated.timing(rotation, {
      toValue: isFlipped ? 180 : 0,
      duration: FLIP_DURATION_MS,
      useNativeDriver: true,
    }).start();
  }, [isFlipped, rotation]);

  const frontTransform = useMemo(
    () => [
      { rotateY: rotation.interpolate({ inputRange: [0, 180], outputRange: ['0deg', '180deg'] }) },
    ],
    [rotation]
  );
  const backTransform = useMemo(
    () => [
      {
        rotateY: rotation.interpolate({ inputRange: [0, 180], outputRange: ['180deg', '360deg'] }),
      },
    ],
    [rotation]
  );

  return (
    <Pressable onPress={onFlip}>
      <LinearGradient
        colors={[theme.colors.gradientStart, theme.colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.faces}>
          <Animated.View style={[styles.face, styles.front, { transform: frontTransform }]}>
            <Text style={styles.frontText}>{faces.front}</Text>
          </Animated.View>
          <Animated.View style={[styles.face, styles.back, { transform: backTransform }]}>
            {faces.translations.length > 0 ? (
              faces.translations.map(({ lang, value }) => (
                <Text key={lang} style={styles.backText}>
                  {lang.toUpperCase()}: {value}
                </Text>
              ))
            ) : (
              <Text style={styles.backText}>{noTranslationLabel}</Text>
            )}
          </Animated.View>
        </View>
        <View style={styles.actions}>
          <CardAction icon="edit" onPress={onEdit} />
          <CardAction icon="close" onPress={onDelete} />
        </View>
      </LinearGradient>
    </Pressable>
  );
};

interface CardActionProps {
  icon: 'edit' | 'close';
  onPress: () => void;
}

const CardAction = ({ icon, onPress }: CardActionProps) => (
  <Pressable
    onPress={(event) => {
      event.stopPropagation();
      onPress();
    }}
    style={styles.actionButton}
  >
    <MaterialIcons name={icon} size={theme.wordCard.iconSize} color={theme.colors.textPrimary} />
  </Pressable>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.wordCard.borderRadius,
    padding: theme.wordCard.padding,
    gap: theme.spacing.sm,
    minHeight: theme.wordCard.minHeight,
  },
  faces: {
    flex: 1,
    minHeight: theme.wordCard.contentMinHeight,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingTop: theme.wordCard.actionButtonSize + theme.spacing.sm * 2,
  },
  face: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
  },
  front: {
    zIndex: 2,
  },
  back: {
    zIndex: 1,
    gap: theme.wordCard.faceGap,
    paddingHorizontal: theme.spacing.md,
  },
  actions: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    flexDirection: 'row',
    gap: theme.spacing.sm,
    // On Android the rotated (rotateY) card faces render on a separate layer and caught touches:
    // delete and edit flipped the card. The buttons sit explicitly above the faces.
    zIndex: 10,
    elevation: 10,
  },
  frontText: {
    color: theme.colors.textOnPrimary,
    fontSize: theme.wordCard.frontFontSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  backText: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: theme.wordCard.backFontSize,
    fontWeight: '600',
    textAlign: 'center',
    width: '100%',
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: theme.radius.pill,
    width: theme.wordCard.actionButtonSize,
    height: theme.wordCard.actionButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
