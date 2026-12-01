// Tarjeta de anuncio discreta debajo del desglose de una comida (IA, escáner o Mis productos).
// Es un anuncio nativo de AdMob: los textos e imágenes los pone el anunciante y el diseño lo
// ponemos nosotros. Si no hay consentimiento, no hay anuncio o falla, no se pinta nada.
import { useEffect, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { NativeAdView, NativeAsset, NativeAssetType, useNativeAd } from "react-native-google-mobile-ads";
import { anunciosListos, BLOQUE_NATIVO } from "../ads";
import { Colors, useThemedStyles } from "../theme";

export default function AnuncioNativo() {
  const styles = useThemedStyles(makeStyles);
  const [sdkListo, setSdkListo] = useState(false);
  const [opacidad] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let vivo = true;
    anunciosListos().then((ok) => vivo && ok && setSdkListo(true));
    return () => {
      vivo = false;
    };
  }, []);

  const { status, nativeAd } = useNativeAd({ adUnitId: BLOQUE_NATIVO, autoLoad: sdkListo });

  useEffect(() => {
    if (status === "loaded") Animated.timing(opacidad, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [status, opacidad]);

  if (status !== "loaded" || !nativeAd) return null;

  return (
    <Animated.View style={{ opacity: opacidad }}>
      <NativeAdView nativeAd={nativeAd} style={styles.card}>
        <View style={styles.fila}>
          {nativeAd.icon && (
            <NativeAsset assetType={NativeAssetType.ICON}>
              <Image source={{ uri: nativeAd.icon.url }} style={styles.icono} />
            </NativeAsset>
          )}
          <View style={styles.textos}>
            <View style={styles.cabecera}>
              <Text style={styles.etiqueta}>Anuncio</Text>
              {nativeAd.advertiser && (
                <NativeAsset assetType={NativeAssetType.ADVERTISER}>
                  <Text style={styles.anunciante} numberOfLines={1}>
                    {nativeAd.advertiser}
                  </Text>
                </NativeAsset>
              )}
            </View>
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <Text style={styles.titular} numberOfLines={1}>
                {nativeAd.headline}
              </Text>
            </NativeAsset>
            {!!nativeAd.body && (
              <NativeAsset assetType={NativeAssetType.BODY}>
                <Text style={styles.cuerpo} numberOfLines={2}>
                  {nativeAd.body}
                </Text>
              </NativeAsset>
            )}
          </View>
        </View>
        {!!nativeAd.callToAction && (
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Text style={styles.boton} numberOfLines={1}>
              {nativeAd.callToAction}
            </Text>
          </NativeAsset>
        )}
      </NativeAdView>
    </Animated.View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    // El margen de abajo separa el anuncio de los botones Volver/Guardar, para no pulsarlo sin querer.
    card: {
      marginTop: 14,
      marginBottom: 18,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      gap: 10,
    },
    fila: { flexDirection: "row", gap: 10, paddingRight: 16 }, // hueco para el icono AdChoices
    icono: { width: 40, height: 40, borderRadius: 10 },
    textos: { flex: 1, gap: 2 },
    cabecera: { flexDirection: "row", alignItems: "center", gap: 6 },
    etiqueta: {
      fontSize: 10,
      fontWeight: "700",
      color: colors.muted,
      borderWidth: 1,
      borderColor: colors.muted,
      borderRadius: 4,
      paddingHorizontal: 4,
      overflow: "hidden",
    },
    anunciante: { flexShrink: 1, fontSize: 12, color: colors.muted },
    titular: { fontSize: 14, fontWeight: "700", color: colors.text },
    cuerpo: { fontSize: 12, lineHeight: 16, color: colors.muted },
    boton: {
      alignSelf: "stretch",
      textAlign: "center",
      paddingVertical: 8,
      borderRadius: 10,
      overflow: "hidden",
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
      backgroundColor: colors.primarySoft,
    },
  });
