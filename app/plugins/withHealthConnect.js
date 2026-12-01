const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// Sustituye al plugin de react-native-health-connect (que solo toca el manifiesto; el módulo
// nativo se enlaza solo). La diferencia: cuando el usuario pulsa «política de privacidad» en el
// diálogo de permisos de Health Connect, en vez de abrir Mako sin más, se abre una actividad
// mínima que lleva a la política en el navegador. Google lo exige para dar acceso a Health Connect.
//
//  - Hasta Android 13: intent ACTION_SHOW_PERMISSIONS_RATIONALE.
//  - Android 14+: activity-alias con VIEW_PERMISSION_USAGE + HEALTH_PERMISSIONS.

const PAQUETE = 'es.josemasia.mako.privacidad';
const ACTIVIDAD = `${PAQUETE}.PrivacidadActivity`;

const kotlin = (url) => `package ${PAQUETE}

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** Generado por plugins/withHealthConnect.js: abre la política de privacidad y se cierra. */
class PrivacidadActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    try {
      startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("${url}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (e: Exception) {
      // Sin navegador no hay nada que hacer.
    }
    finish()
  }
}
`;

module.exports = function withHealthConnect(config, { privacyUrl }) {
  if (!privacyUrl) throw new Error('withHealthConnect: falta privacyUrl');

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/java', ...PAQUETE.split('.'));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'PrivacidadActivity.kt'), kotlin(privacyUrl));
      return cfg;
    },
  ]);

  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);

    app.activity = (app.activity ?? []).filter((a) => a.$['android:name'] !== ACTIVIDAD);
    app.activity.push({
      $: {
        'android:name': ACTIVIDAD,
        'android:exported': 'true',
        'android:excludeFromRecents': 'true',
        'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
      },
      'intent-filter': [{ action: [{ $: { 'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE' } }] }],
    });

    app['activity-alias'] = (app['activity-alias'] ?? []).filter(
      (a) => a.$['android:name'] !== 'ViewPermissionUsageActivity',
    );
    app['activity-alias'].push({
      $: {
        'android:name': 'ViewPermissionUsageActivity',
        'android:exported': 'true',
        'android:targetActivity': ACTIVIDAD,
        'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' } }],
          category: [{ $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' } }],
        },
      ],
    });
    return cfg;
  });
};
