import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Pressable, StatusBar, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, hitSlop, minTouch, spacing, typography, withAlpha } from '../../theme';
import { ShareSlideButton } from './ShareSlideButton';
import { StoryProgressBar } from './StoryProgressBar';

export type StorySlide = { key: string; durationMs?: number; render: () => ReactNode };

export type StoryPlayerProps = {
  slides: StorySlide[];
  onClose: () => void;
  initialIndex?: number;
};

const DEFAULT_DURATION = 5000;

export function StoryPlayer({ slides, onClose, initialIndex = 0 }: StoryPlayerProps) {
  const insets = useSafeAreaInsets();
  const count = slides.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialIndex, 0), Math.max(count - 1, 0)));
  const [paused, setPaused] = useState(false);
  const [restart, setRestart] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const progressValue = useRef(0);
  const width = useRef(1);
  const slideRef = useRef<ComponentRef<typeof View>>(null);
  const holdPause = useRef(false);
  const sharePause = useRef(false);

  const slide = slides[index];
  const duration = slide?.durationMs ?? DEFAULT_DURATION;

  const next = useCallback(() => {
    if (index >= count - 1) onClose();
    else setIndex((i) => i + 1);
  }, [index, count, onClose]);

  const prev = useCallback(() => {
    if (index > 0) setIndex((i) => i - 1);
    else {
      progressValue.current = 0;
      progress.setValue(0);
      setRestart((r) => r + 1);
    }
  }, [index, progress]);

  // New slide: reset progress.
  useEffect(() => {
    progressValue.current = 0;
    progress.setValue(0);
  }, [index, progress]);

  // Run / pause the timer.
  useEffect(() => {
    if (paused || !slide) return;
    const from = progressValue.current;
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(0, (1 - from) * duration),
      useNativeDriver: false, // JS driver so stopAnimation() reports progress synchronously
      isInteraction: false,
    });
    anim.start(({ finished }) => {
      if (finished) next();
    });
    return () => {
      anim.stop();
      progress.stopAnimation((v) => {
        progressValue.current = v;
      });
    };
  }, [paused, index, restart, duration, slide, progress, next]);

  const onLayout = (e: LayoutChangeEvent) => {
    width.current = e.nativeEvent.layout.width || 1;
  };

  const updatePaused = () => setPaused(holdPause.current || sharePause.current);

  if (!slide) return null;

  return (
    <View style={styles.root} onLayout={onLayout}>
      <StatusBar hidden />
      <View ref={slideRef} collapsable={false} style={styles.slide}>
        {slide.render()}
      </View>

      <Pressable
        style={StyleSheet.absoluteFill}
        delayLongPress={200}
        onPressIn={() => {
          holdPause.current = true;
          updatePaused();
        }}
        onPressOut={() => {
          holdPause.current = false;
          updatePaused();
        }}
        onLongPress={() => {}}
        onPress={(e) => (e.nativeEvent.locationX < width.current / 3 ? prev() : next())}
        accessibilityLabel="Story. Tap right for next, left for previous, hold to pause."
      />

      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <StoryProgressBar count={count} index={index} progress={progress} />
        <View style={styles.controls} pointerEvents="box-none">
          <ShareSlideButton
            targetRef={slideRef}
            onShareStart={() => {
              sharePause.current = true;
              updatePaused();
            }}
            onShareEnd={() => {
              sharePause.current = false;
              updatePaused();
            }}
          />
          <Pressable
            onPress={onClose}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.close}
          >
            <Text style={[typography.heading, { color: colors.text }]}>✕</Text>
          </Pressable>
        </View>
      </View>

      {paused && !sharePause.current ? (
        <View style={styles.pausedTag} pointerEvents="none">
          <Text style={[typography.overline, { color: colors.text }]}>Paused</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.bg },
  slide: { flex: 1, backgroundColor: colors.bg },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: spacing.md, gap: spacing.sm },
  controls: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.sm },
  close: {
    width: minTouch,
    height: minTouch,
    borderRadius: minTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(colors.bg, 0.55),
  },
  pausedTag: {
    position: 'absolute',
    bottom: spacing.xxxl,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: withAlpha(colors.bg, 0.6),
  },
});
