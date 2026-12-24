# Rutina Pro A/B

Abre `index.html` directamente o publica el archivo junto con las carpetas `dist/` y `assets/`. La interfaz, React y las ilustraciones se cargan desde archivos locales. La fuente Inter y la sincronización con Firebase utilizan Internet.

## Desarrollo

El código editable está en `src/`. La interfaz principal está en `App.jsx`, la rutina en `routine.js` y los estilos en `styles.css`. Los archivos `dist/app.js` y `dist/app.css` se generan automáticamente al compilar.

Con Node.js y npm instalados, ejecuta `npm ci` la primera vez. Después de editar el código, ejecuta `npm test` y `npm run build`. Incluye los archivos generados al publicar los cambios.

Para mantener el acceso a los datos locales, utiliza el mismo navegador y la misma dirección de la app. En Ajustes puedes exportar e importar el progreso en JSON.
