# Vinculación de Google AdSense

Estado vigente tras la separación: ver [adsense-isolation.md](./adsense-isolation.md).
El editor ya está en un origen independiente. El bloque vigente es 1992355356;
el código de la portada está habilitado tras la confirmación del titular de que
el mensaje de consentimiento está publicado. La comprobación visual sigue pendiente.
Las secciones siguientes documentan la vinculación
previa y la decisión anterior, sustituida por la petición de preparar la integración.

## Especificación y plan previo

Cuenta existente seleccionada por su titular. El sitio registrado en AdSense es
robertofalcongonzalez.github.io. La aplicación está en /cineforge-3d-studio/,
La raíz del dominio y /ads.txt ya están publicados. El titular ha cambiado a
su cuenta existente: actualizar metadatos y ads.txt, publicar y verificar de nuevo.

1. Publicar la metaetiqueta oficial en el estudio.
2. Preparar en sites/adsense-root una raíz estática mínima que enlace al estudio,
   con la misma metaetiqueta y el ads.txt proporcionado por AdSense.
3. Publicar esos archivos en el repositorio de sitio de usuario
   robertofalcongonzalez.github.io, comprobado inexistente antes del cambio.
4. Verificar HTTP, contenido y diseño; volver a AdSense y verificar propiedad.
5. Solicitar revisión si la interfaz lo permite. Los datos de pagos y aceptación
   de condiciones pertenecen al titular y requieren intervención del usuario.

Identificador público de editor vigente: ca-pub-4434840104092492. No es una API key.
No añadir scripts publicitarios al editor BYOK durante la verificación.
La activación posterior del anuncio requiere resolver el aislamiento de las
claves y cumplir las condiciones del proveedor. No se promete aprobación.

## Resultado

La verificación y revisión iniciales pertenecían a la cuenta sustituida.
Repetidas correctamente el 4 de diciembre de 2026 desde la cuenta existente:
Google confirma «Tu sitio está verificado», «Se solicitó la revisión» y
«Completó todos los pasos». La aprobación continúa pendiente.

- Raíz pública y ads.txt publicados en https://robertofalcongonzalez.github.io/;
  ambos responden HTTP 200 y contienen los identificadores oficiales.
- Página raíz inspeccionada visualmente; enlaza al estudio y al código público.
- Build del estudio y comprobación del artefacto de Pages correctos.
- Sitio añadido y propiedad verificada en la cuenta existente.
- Datos de pagos enviados por el titular; AdSense confirma «Tenemos su información»
  en la cuenta existente. No se almacenan datos personales de pagos aquí.
- Pendiente de Google: revisión y aprobación del sitio.

La integración de anuncios de pago aún no está activa. Solo se han publicado
metadatos de verificación y ads.txt; no se han añadido scripts publicitarios
ni activado anuncios automáticos. Antes de servir anuncios, aislar su ejecución
del almacenamiento de claves BYOK y configurar los requisitos de privacidad
y consentimiento aplicables.

## Unidad anterior y siguiente decisión

- Nombre: CineForge - banner discreto.
- Tipo: anuncio gráfico de tamaño fijo, 320 × 50 píxeles.
- ID público del bloque anterior: 9269577126, pertenece a la cuenta sustituida
  y no debe utilizarse con la cuenta vigente.
- Creación confirmada en el generador de código y en la lista de unidades.
- No se publica código de anuncios ni se activan anuncios automáticos.

No insertar todavía el código generado: `src/ai-client.js` guarda la configuración
BYOK en `localStorage` bajo `cineforge.byok.v1`. La portada y el editor actuales
comparten origen; cambiar solo la ruta no separa ese almacenamiento. Un script
externo ejecutado en cualquiera de esas páginas puede acceder a él.

Decisión del titular: opción C, conservar el bloque creado y esperar la aprobación
de Google antes de cambiar el alojamiento o integrar publicidad. Antes de cargar publicidad en el origen actual, deben
retirarse de él las claves guardadas mediante una migración controlada.

La nueva cuenta confirma la solicitud de revisión. Metaetiqueta y ads.txt
publicados con el editor vigente: ambos recursos responden HTTP 200 y la raíz
ya no contiene el identificador sustituido. No se presupone que Google haya
rastreado ads.txt todavía. El bloque anterior queda descartado; se creará uno
de la cuenta vigente cuando se retome la integración tras la aprobación.

Después: preparar política de privacidad y consentimiento según la configuración
final, colocar el bloque separado de los controles y comprobar su presentación.
No usar un iframe publicitario como solución de aislamiento: las FAQ de AdSense
lo prohíben. Fuentes oficiales:

- https://support.google.com/adsense/answer/3394713?hl=en
- https://support.google.com/adsense/answer/13554116?hl=en
