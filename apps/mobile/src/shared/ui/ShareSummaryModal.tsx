import { useCallback, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { Camera, Image as ImageIcon, Sparkles, X } from 'lucide-react-native';
import { pickSharePhoto, shareCapturedImage } from '../lib/share-card';
import { PrimaryButton } from './PrimaryButton';
import {
  type ShareCardAspect,
  type ShareRouteVisual,
  ShareSummaryCard,
  type ShareSummaryStat,
} from './ShareSummaryCard';
import { UI_COLORS } from './tokens';

export interface ShareSummaryModalProps {
  visible: boolean;
  onClose: () => void;
  kind: 'cardio' | 'gym';
  badgeLabel: string;
  title: string;
  dateLabel: string;
  stats: readonly ShareSummaryStat[];
  highlights?: readonly string[];
  prBanner?: string | null;
  routeVisual?: ShareRouteVisual | null;
}

export function ShareSummaryModal({
  visible,
  onClose,
  kind,
  badgeLabel,
  title,
  dateLabel,
  stats,
  highlights,
  prBanner,
  routeVisual,
}: ShareSummaryModalProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const viewShotRef = useRef<ViewShotRef>(null);

  const [aspect, setAspect] = useState<ShareCardAspect>('story');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calcula un ancho que quepa completo en pantalla sin recortar la vista previa en 9:16 ni 1:1.
  const maxWidthByScreen = Math.min(screenWidth - 48, 340);
  const maxHeightForCard = Math.max(260, screenHeight - insets.top - insets.bottom - 310);
  const cardWidth =
    aspect === 'story'
      ? Math.round(Math.min(maxWidthByScreen, maxHeightForCard * (9 / 16)))
      : Math.round(Math.min(maxWidthByScreen, maxHeightForCard));

  const handlePickPhoto = useCallback(async (source: 'camera' | 'library') => {
    setError(null);
    const result = await pickSharePhoto(source);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.uri) {
      setPhotoUri(result.uri);
    }
  }, []);

  const handleShare = useCallback(async () => {
    if (!viewShotRef.current || sharing) {
      return;
    }
    setSharing(true);
    setError(null);
    try {
      const uri = await viewShotRef.current.capture();
      const shareError = await shareCapturedImage(uri);
      if (shareError) {
        setError(shareError);
      }
    } catch {
      setError('No pudimos generar la imagen. Probá de nuevo.');
    } finally {
      setSharing(false);
    }
  }, [sharing]);

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View
        className="flex-1 bg-canvas"
        style={{
          paddingTop: Math.max(insets.top, 12) + 6,
          paddingBottom: Math.max(insets.bottom, 16),
        }}
      >
        <View className="flex-row items-center justify-between px-5 pb-3">
          <Text className="text-[20px] font-bold text-ink">Compartir resumen</Text>
          <Pressable
            accessibilityLabel="Cerrar"
            onPress={onClose}
            className="h-10 w-10 items-center justify-center rounded-xl bg-surface active:opacity-80"
          >
            <X size={20} color={UI_COLORS.ink} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          <ViewShot
            ref={viewShotRef}
            options={{
              format: 'png',
              quality: 1,
              result: 'tmpfile',
              fileName: 'forja-resumen',
            }}
          >
            <ShareSummaryCard
              kind={kind}
              badgeLabel={badgeLabel}
              title={title}
              dateLabel={dateLabel}
              stats={stats}
              highlights={highlights}
              prBanner={prBanner}
              routeVisual={routeVisual}
              photoUri={photoUri}
              aspect={aspect}
              cardWidth={cardWidth}
            />
          </ViewShot>
        </ScrollView>

        <View className="gap-3 px-5 pt-4">
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => void handlePickPhoto('camera')}
              className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-surface px-3 active:opacity-80"
            >
              <Camera size={16} color={UI_COLORS.ink} />
              <Text className="text-[13px] font-semibold text-ink">Cámara</Text>
            </Pressable>
            <Pressable
              onPress={() => void handlePickPhoto('library')}
              className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-surface px-3 active:opacity-80"
            >
              <ImageIcon size={16} color={UI_COLORS.ink} />
              <Text className="text-[13px] font-semibold text-ink">Galería</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setError(null);
                setPhotoUri(null);
              }}
              className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-3 active:opacity-80 ${
                photoUri === null ? 'border border-accent bg-accent/15' : 'bg-surface'
              }`}
            >
              <Sparkles size={16} color={photoUri === null ? UI_COLORS.accent : UI_COLORS.ink} />
              <Text
                className={`text-[13px] font-semibold ${
                  photoUri === null ? 'text-accent' : 'text-ink'
                }`}
              >
                Fondo
              </Text>
            </Pressable>
          </View>

          <View className="flex-row gap-2">
            <Pressable
              onPress={() => setAspect('story')}
              className={`min-h-[40px] flex-1 items-center justify-center rounded-xl ${
                aspect === 'story' ? 'bg-surface border border-accent' : 'bg-surface'
              }`}
            >
              <Text
                className={`text-[13px] font-semibold ${
                  aspect === 'story' ? 'text-accent' : 'text-ink-muted'
                }`}
              >
                Story 9:16
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setAspect('square')}
              className={`min-h-[40px] flex-1 items-center justify-center rounded-xl ${
                aspect === 'square' ? 'bg-surface border border-accent' : 'bg-surface'
              }`}
            >
              <Text
                className={`text-[13px] font-semibold ${
                  aspect === 'square' ? 'text-accent' : 'text-ink-muted'
                }`}
              >
                Cuadrada 1:1
              </Text>
            </Pressable>
          </View>

          {error ? <Text className="text-center text-[13px] text-danger">{error}</Text> : null}

          <PrimaryButton
            label={sharing ? 'Generando imagen...' : 'Compartir imagen'}
            onPress={() => void handleShare()}
            loading={sharing}
          />
        </View>
      </View>
    </Modal>
  );
}
