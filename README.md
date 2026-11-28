# Biglietti dei Nonni

Menú de comida corrida de Chipilo, Puebla. La página de clientes y el panel del restaurante ya funcionan en línea.

- **Clientes** · https://biglietti-dei-nonni-menu.artfuldot8.chatgpt.site/
- **Administración** · https://biglietti-dei-nonni-menu.artfuldot8.chatgpt.site/admin

## Publicar el menú del día

1. Abre el enlace de administración e inicia sesión con la cuenta de ChatGPT autorizada para este sitio. La cuenta inicial es la de su propietario.
2. Escribe el precio, selecciona delfines o medusas e introduce hasta tres opciones por sección, una por renglón. La fecha es opcional.
3. Pulsa **Publicar cambios** y espera la confirmación. La página de clientes consulta la publicación al abrirse, al volver a la pestaña y cada 15 segundos mientras está visible.
4. Para compartir el anuncio en redes, abre la página de clientes y pulsa **Descargar cartel PNG**. El diseño de delfines muestra el cartel que entregó el restaurante mientras sus datos coincidan. Cuando cambian los datos, la página compone un cartel con el menú vigente.

El servidor verifica la cuenta en cada publicación. Las sesiones de clientes tienen acceso de lectura. Si dos pestañas intentan editar versiones distintas, el panel pide cargar la nueva versión antes de guardar.

## Subir a tu repositorio de GitHub

1. Descomprime el ZIP. Entra a tu repositorio y usa **Add file → Upload files**. Arrastra la carpeta **docs** con su contenido y confirma con **Commit changes**. También puedes subir la guía y el código del servidor si quieres conservar todo el proyecto en tu repositorio.
2. En **Settings → Pages**, selecciona **Deploy from a branch**, la rama donde subiste la carpeta (por ejemplo, **main**) y la carpeta **/docs**. Guarda con **Save**.
3. Una vez publicado, **Visit site** abre la página para compartir con clientes. Si ya publicabas desde la raíz y prefieres conservar esa configuración, sube el contenido de **docs** a la raíz.
4. El enlace de GitHub Pages lee el mismo menú que el sitio en línea. Accede al panel de arriba para hacer los cambios diarios. El menú publicado se guarda en el servicio del restaurante y se muestra también en GitHub Pages.

## Código

- **docs/** contiene la página pública, el acceso al panel y las imágenes.
- **worker/** contiene el servicio de publicación, el menú inicial y el panel protegido. El panel funciona en el dominio del restaurante con la identidad que verifica el proveedor de alojamiento.
- **scripts/build.mjs** genera el Worker con Node.js. Para un despliegue separado en Sites se requiere un proyecto con el almacenamiento R2 `BUCKET`, el inicio de sesión de Sites y la variable privada `MENU_OWNER_EMAIL` con la cuenta autorizada. Si cambias de servicio, actualiza el dominio en `docs/app.js` y `docs/admin/index.html`.

El menú recibido incluye sopa de alubias o crema de apio, pasta o ensalada, encacahuatado con pollo o pierna a la Coca, gelatina cremosa y agua del día. Precio de $95 MXN. Servicio a partir de la 1:30 p. m. en Avenida Reforma 304 B-1.
