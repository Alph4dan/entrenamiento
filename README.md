# Rutina Pro A/B

Abre `index.html` directamente o publica el archivo junto con las carpetas `dist/` y `assets/`. La interfaz, React y las ilustraciones se cargan desde archivos locales. La fuente Inter y la sincronización con Firebase utilizan Internet.

## Publicar en Vercel

Al subir los cambios a la rama principal, Vercel ejecuta `npm run build` y publica la carpeta `public/`. El proyecto crea esa carpeta con la página, los estilos, el código y las ilustraciones. No necesitas crearla ni subirla a Git.

## Desarrollo local

El código editable está en `src/`. La interfaz principal está en `App.jsx`, la rutina en `routine.js` y los estilos en `styles.css`. Los archivos `dist/app.js` y `dist/app.css` se generan automáticamente al compilar.

Si quieres probar cambios en tu ordenador, instala Node.js y ejecuta `npm ci` la primera vez. Después de editar el código, ejecuta `npm test` y `npm run build` para actualizar la copia local.

Para mantener el acceso a los datos locales, utiliza el mismo navegador y la misma dirección de la app. En Ajustes puedes exportar e importar el progreso en JSON.
