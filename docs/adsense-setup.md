# Vinculación de Google AdSense

## Especificación y plan previo

Cuenta creada por su titular. El sitio registrado en AdSense es
robertofalcongonzalez.github.io. La aplicación está en /cineforge-3d-studio/,
pero la raíz del dominio y /ads.txt devuelven 404.

1. Publicar la metaetiqueta oficial en el estudio.
2. Preparar en sites/adsense-root una raíz estática mínima que enlace al estudio,
   con la misma metaetiqueta y el ads.txt proporcionado por AdSense.
3. Publicar esos archivos en el repositorio de sitio de usuario
   robertofalcongonzalez.github.io, comprobado inexistente antes del cambio.
4. Verificar HTTP, contenido y diseño; volver a AdSense y verificar propiedad.
5. Solicitar revisión si la interfaz lo permite. Los datos de pagos y aceptación
   de condiciones pertenecen al titular y requieren intervención del usuario.

Identificador público de editor: ca-pub-7746617332117880. No es una API key.
No añadir scripts publicitarios al editor BYOK durante la verificación.
La activación posterior del anuncio requiere resolver el aislamiento de las
claves y cumplir las condiciones del proveedor. No se promete aprobación.

## Resultado

Propiedad verificada por Google mediante metaetiqueta el 4 de diciembre de 2026.
Revisión solicitada: AdSense muestra «Preparando el sitio» y «Se solicitó la revisión».

- Raíz pública y ads.txt publicados en https://robertofalcongonzalez.github.io/;
  ambos responden HTTP 200 y contienen los identificadores oficiales.
- Página raíz inspeccionada visualmente; enlaza al estudio y al código público.
- Build del estudio y comprobación del artefacto de Pages correctos.
- AdSense confirma «Gracias por conectar el sitio».
- Datos de pagos enviados por el titular; AdSense confirma «Tenemos su información»
  y «Completó todos los pasos». No se almacenan datos personales de pagos aquí.
- Pendiente de Google: revisión y aprobación del sitio.

La integración de anuncios de pago aún no está activa. Solo se han publicado
metadatos de verificación y ads.txt; no se han añadido scripts publicitarios
ni activado anuncios automáticos. Antes de servir anuncios, aislar su ejecución
del almacenamiento de claves BYOK y configurar los requisitos de privacidad
y consentimiento aplicables.

## Unidad creada y siguiente decisión

- Nombre: CineForge - banner discreto.
- Tipo: anuncio gráfico de tamaño fijo, 320 × 50 píxeles.
- ID público del bloque: 9269577126.
- Creación confirmada en el generador de código y en la lista de unidades.
- Anuncios automáticos: desactivados según el panel del sitio.

No insertar todavía el código generado: `src/ai-client.js` guarda la configuración
BYOK en `localStorage` bajo `cineforge.byok.v1`. La portada y el editor actuales
comparten origen; cambiar solo la ruta no separa ese almacenamiento. Un script
externo ejecutado en cualquiera de esas páginas puede acceder a él.

Decisión del titular: opción C, conservar el bloque creado y esperar la aprobación
de Google antes de cambiar el alojamiento o integrar publicidad. Antes de cargar publicidad en el origen actual, deben
retirarse de él las claves guardadas mediante una migración controlada.

Última comprobación: el panel sigue en «Preparando el sitio». El estado de ads.txt
todavía figura como «No encontrado», aunque el archivo público responde HTTP 200;
no se presupone que Google lo haya rastreado ni aceptado todavía.

Después: preparar política de privacidad y consentimiento según la configuración
final, colocar el bloque separado de los controles y comprobar su presentación.
No usar un iframe publicitario como solución de aislamiento: las FAQ de AdSense
lo prohíben. Fuentes oficiales:

- https://support.google.com/adsense/answer/3394713?hl=en
- https://support.google.com/adsense/answer/13554116?hl=en
