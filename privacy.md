# Política de privacidad de Mako

**Última actualización:** 1 de diciembre de 2026

Esta política explica qué datos trata la aplicación **Mako** (paquete `es.josemasia.mako`), para qué se usan, con quién se comparten y qué puedes hacer con ellos.

## Responsable

Mako es una aplicación desarrollada por **FCO JOSE MASIA TORMO**.
Para cualquier duda o solicitud sobre privacidad puedes escribir a **josemasia2004@gmail.com**.

## Resumen

- Tu diario de comidas, tus objetivos, tus datos físicos (sexo, edad, altura y peso), tu registro de agua y tus productos guardados se almacenan **solo en tu dispositivo**.
- Si lo activas, Mako **lee** tus pasos de **Health Connect**. Esos datos no salen de tu dispositivo ni se comparten con nadie.
- Ahora mismo Mako no te pide crear una cuenta ni te pide tu nombre, tu email o tu ubicación.
- Cuando usas las funciones de inteligencia artificial, el texto que escribes o la foto de la etiqueta se envían a nuestro servidor y de ahí a **Google Gemini** para analizarlos. No guardamos ese contenido.
- Mako muestra anuncios de **Google AdMob**: una tarjeta de anuncio debajo del desglose de cada comida y, si llegas al límite diario de análisis, un anuncio **voluntario** para conseguir más. Lo que comes no se envía a AdMob.
- No vendemos tus datos ni los usamos nosotros para publicidad.

## Datos que se guardan en tu dispositivo

La aplicación guarda localmente, en una base de datos del propio móvil:

- Las comidas que registras (descripción, cantidades, calorías y macronutrientes).
- Tus objetivos diarios y el registro de agua.
- Los datos que pones para calcular tus objetivos (sexo, edad, altura, nivel de actividad y meta) y tu historial de peso.
- Tu objetivo de pasos y tus preferencias sobre los pasos. Los pasos en sí no se guardan en Mako: se leen de Health Connect cada vez que hace falta.
- Los productos que guardas en _Mis productos_.
- Tus preferencias, como los recordatorios.
- Un **identificador aleatorio de instalación** (un UUID generado por la app). No está ligado a tu identidad, a tu cuenta de Google ni a ningún identificador publicitario o del dispositivo.

Estos datos no salen de tu dispositivo salvo en los casos que se describen abajo. Si desinstalas la app o borras sus datos desde los ajustes de Android, se eliminan.

## Datos que salen de tu dispositivo

### 1. Análisis con inteligencia artificial

Cuando pides a Mako que analice una comida escrita o que lea una foto de una tabla nutricional, la app envía a nuestro servidor (alojado en **Cloudflare Workers**):

- El **texto** de la comida que has escrito, o
- La **foto de la etiqueta** que has hecho (reducida de tamaño).
- El **identificador aleatorio de instalación**, para aplicar el límite de uso diario.

El servidor reenvía el texto o la foto a la **API de Google Gemini**, que devuelve los valores nutricionales estimados. Nuestro servidor **no almacena** ni el texto ni la foto: solo los usa para responder a esa petición.

Mako usa la **API de pago de Gemini**. Según los [términos de la API de Gemini](https://ai.google.dev/gemini-api/terms), en los servicios de pago Google **no usa tus peticiones ni sus respuestas para mejorar sus productos ni para entrenar sus modelos**. Google puede conservarlas durante un tiempo limitado únicamente para detectar abusos y cumplir obligaciones legales. Puedes consultar la [política de privacidad de Google](https://policies.google.com/privacy).

Te recomendamos no incluir datos personales en el texto ni en las fotos que envías para analizar.

### 2. Límite de uso diario

Para evitar abusos, el servidor guarda un contador con:

- El identificador aleatorio de instalación.
- La fecha.
- El número de análisis realizados ese día.

Este contador no contiene el contenido de tus comidas ni ningún dato que te identifique.

### 3. Registros técnicos del servidor

Como cualquier servicio en Internet, el proveedor de alojamiento (**Cloudflare**) puede registrar datos técnicos de cada petición, como la **dirección IP**, la fecha y hora, y los posibles errores. Usamos estos registros solo para detectar fallos y abusos. Se conservan durante un tiempo limitado según la política de retención de Cloudflare. Más información en la [política de privacidad de Cloudflare](https://www.cloudflare.com/privacypolicy/).

### 4. Búsqueda de productos en Open Food Facts

Cuando escaneas un código de barras o mencionas un producto envasado, la app consulta directamente la base de datos pública de **[Open Food Facts](https://world.openfoodfacts.org)**. Se envían el **código de barras** o el **nombre del producto** que buscas y, como en cualquier conexión a Internet, Open Food Facts recibe tu dirección IP. Consulta su [política de privacidad](https://world.openfoodfacts.org/privacy).

### 5. Dictado por voz

En el modo Automático puedes pulsar el micrófono para decir lo que has comido en vez de escribirlo. La voz se convierte en texto con el **servicio de reconocimiento de voz de tu móvil** (en Android, normalmente el de **Google**), que puede procesarla en el propio dispositivo o en sus servidores según tu móvil y tu configuración. Consulta la [política de privacidad de Google](https://policies.google.com/privacy).

El audio **no se envía a nuestro servidor ni se guarda**: Mako solo recibe el texto reconocido, que aparece en el cuadro para que lo revises. Ese texto solo sale de tu dispositivo si después pulsas _Analizar_, igual que si lo hubieras escrito (apartado 1).

### 6. Anuncios (Google AdMob)

Mako muestra anuncios de **Google AdMob** en dos sitios:

- **Tarjeta de anuncio**: cuando ves el desglose de una comida (analizada con IA, escaneada o de _Mis productos_), debajo de los ingredientes puede salir una tarjeta marcada como _Anuncio_. No interrumpe nada y puedes ignorarla.
- **Anuncios bonificados**: si te quedas sin análisis con IA del día y pulsas _Ver un anuncio_, se carga un anuncio que, si lo ves entero, te da más análisis.

Para elegir los anuncios **no se envía a AdMob lo que escribes, lo que comes, tus objetivos, tus datos físicos ni tus pasos**.

- La primera vez que pulsas _Analizar_, escaneas un código o pulsas _Ver un anuncio_, si estás en el Espacio Económico Europeo o el Reino Unido, Google te muestra un aviso para que elijas si aceptas anuncios personalizados. Puedes cambiar tu elección después con el enlace _Privacidad de los anuncios_, debajo del botón de _Ver un anuncio_.
- Para mostrar y medir el anuncio, AdMob recoge datos del dispositivo como el **identificador de publicidad de Android**, la dirección IP, el modelo del dispositivo e información sobre la interacción con el anuncio. Si no aceptas los anuncios personalizados, se muestran anuncios no personalizados. Consulta [cómo usa Google la información de las apps que usan sus servicios](https://policies.google.com/technologies/partner-sites).
- Para darte los análisis extra, Google avisa a nuestro servidor de que has visto el anuncio. En ese aviso viaja el **identificador aleatorio de instalación** de Mako (el mismo que se usa para el límite diario), y guardamos el identificador de la transacción del anuncio para no contarlo dos veces.

Puedes restablecer o eliminar tu identificador de publicidad en los ajustes de Android (_Google > Anuncios_).

### 7. Pasos (Health Connect)

Si conectas Health Connect en la pestaña Pasos, Mako pide permiso para **leer tus pasos** (permiso `READ_STEPS`). No pide ningún otro dato de salud y **no escribe** nada en Health Connect.

- Los pasos se usan solo dentro de la app, para mostrarte los de hoy y los de la semana, y para estimar los km, los minutos andando y las kcal gastadas (con tu altura y tu peso, que también están solo en tu móvil).
- Los pasos **no se envían a nuestro servidor ni a ningún tercero**, no se usan para publicidad y no se venden.
- Mako no guarda una copia de tus pasos: los lee de Health Connect cuando abres la app.
- Puedes quitar el permiso cuando quieras desde los ajustes de Health Connect (también hay un enlace en la pestaña Pasos). Si lo quitas, Mako deja de poder leerlos.

El uso de la información recibida de Health Connect cumple la [política de permisos de Health Connect](https://support.google.com/googleplay/android-developer/answer/12991134), incluidos los requisitos de uso limitado.

## Permisos de la aplicación

- **Cámara**: para escanear códigos de barras y hacer fotos a las tablas nutricionales. El código de barras se lee en el propio dispositivo. Las fotos de etiquetas solo se envían cuando pides analizarlas y no se guardan en la galería.
- **Micrófono**: solo para el dictado por voz, mientras el micrófono del modo Automático está activo. Se pide la primera vez que lo pulsas y puedes negarlo: la app sigue funcionando escribiendo.
- **Pasos (Health Connect)**: solo lectura de los pasos, para la pestaña Pasos (apartado 7). Se pide cuando pulsas _Conectar Health Connect_ y puedes negarlo: el resto de la app funciona igual.
- **Notificaciones**: para los recordatorios de comidas y agua que tú configures. Se programan en el propio dispositivo y no pasan por ningún servidor.

Mako no accede a tu ubicación, contactos ni archivos, ni a otros datos de salud aparte de los pasos.

## Finalidad y base legal

Tratamos los datos descritos únicamente para:

- Ofrecerte las funciones de análisis con inteligencia artificial que solicitas (ejecución del servicio que pides).
- Limitar el uso diario y proteger el servicio frente a abusos (interés legítimo).
- Detectar y corregir errores técnicos (interés legítimo).
- Mostrar anuncios con los que se financia la app (interés legítimo) y darte análisis extra cuando ves un anuncio bonificado (ejecución del servicio que pides). Los anuncios personalizados solo se muestran con tu consentimiento.
- Mostrarte tus pasos y lo que gastas andando, solo dentro de tu móvil (tu consentimiento, al darle permiso en Health Connect).

## Con quién se comparten los datos

Solo con los proveedores necesarios para que la app funcione, y únicamente con la finalidad descrita:

| Proveedor           | Para qué                     | Datos                                               |
| ------------------- | ---------------------------- | --------------------------------------------------- |
| Cloudflare          | Alojar el servidor           | Peticiones de análisis, IP, identificador aleatorio |
| Google (Gemini API) | Analizar comidas y etiquetas | Texto de la comida o foto de la etiqueta            |
| Open Food Facts     | Buscar productos envasados   | Código de barras o nombre del producto, IP          |
| Google (reconocimiento de voz del móvil) | Pasar el dictado a texto | Audio de lo que dices mientras dictas |
| Google (AdMob)      | Mostrar la tarjeta de anuncio y los anuncios bonificados que tú pides | Identificador de publicidad, IP, datos del dispositivo e interacción con el anuncio; identificador aleatorio de instalación al dar la recompensa |

Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo, con las garantías previstas en sus propias políticas (como las cláusulas contractuales tipo de la Comisión Europea).

No vendemos tus datos. Fuera de los anuncios de AdMob (apartado 6), no compartimos datos con terceros con fines publicitarios.

## Seguridad

Todas las comunicaciones entre la app y los servicios externos se realizan cifradas mediante **HTTPS**.

## Tus derechos

Según el Reglamento General de Protección de Datos (RGPD), puedes solicitar el acceso, la rectificación, la supresión, la limitación u oposición al tratamiento y la portabilidad de tus datos escribiendo a **josemasia2004@gmail.com**.

Como casi todos los datos se guardan solo en tu dispositivo, puedes borrarlos tú mismo en cualquier momento desinstalando la app o borrando sus datos desde los ajustes de Android. Los datos del servidor no están asociados a tu identidad, así que, en la práctica, no podemos vincularlos a ti.

También puedes presentar una reclamación ante la **Agencia Española de Protección de Datos** ([www.aepd.es](https://www.aepd.es)).

## Menores

Mako no está dirigida a menores de 14 años y no recopila conscientemente datos de menores.

## Cambios en esta política

Podemos actualizar esta política, por ejemplo si añadimos nuevas funciones o servicios. Publicaremos la nueva versión en esta misma dirección con su fecha de actualización y, si los cambios son importantes, te avisaremos dentro de la app.

## Aviso

Los valores nutricionales que ofrece Mako son **estimaciones** y no sustituyen el consejo de un profesional sanitario o de la nutrición.
