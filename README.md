# Rutina Pro A/B

Abre `index.html` directamente o publica el archivo junto con las carpetas `dist/` y `assets/`. La interfaz, React y las ilustraciones se cargan desde archivos locales. La fuente Inter y la sincronización con Firebase utilizan Internet.

## Publicar en Vercel

Al subir los cambios a la rama principal, Vercel ejecuta `npm run build` y publica la carpeta `public/`. El proyecto crea esa carpeta con la página, los estilos, el código y las ilustraciones. No necesitas crearla ni subirla a Git.

## Desarrollo local

El código editable está en `src/`. La interfaz principal está en `App.jsx`, la rutina en `routine.js` y los estilos en `styles.css`. Los archivos `dist/app.js` y `dist/app.css` se generan automáticamente al compilar.

Si quieres probar cambios en tu ordenador, instala Node.js y ejecuta `npm ci` la primera vez. Después de editar el código, ejecuta `npm test` y `npm run build` para actualizar la copia local.

Para mantener el acceso a los datos locales, utiliza el mismo navegador y la misma dirección de la app. En Ajustes puedes exportar e importar el progreso en JSON.

## Plan y registro por fecha

En **Registrar → Series**, elige un **incremento** de 0,5, 1, 2,5, 5 o 10 kg. Los botones − y + y las flechas del teclado aplican ese salto al peso actual de cada serie. Cambiar el incremento conserva los pesos introducidos. La app recuerda la elección al instante por ejercicio y variante A/B, incluso si cierras sin guardar series. La preferencia se incluye en los ajustes sincronizados y en las copias JSON.

En **Rutina**, usa **Cambiar / quitar** en la tarjeta o **Añadir ejercicio** para buscar por zona, nombre o material. Cada cambio se guarda para la fecha seleccionada. Quitar una tarjeta conserva las series, el volumen y las notas. Si ya hay series de una variante A/B en esa fecha, se mantiene esa variante al recuperar el ejercicio.

El planificador de `src/planner.js` toma como objetivo la hipertrofia. Usa la [revisión del ACSM sobre volumen](https://pubmed.ncbi.nlm.nih.gov/41843416/) y la [revisión de Kassiano et al. sobre variación](https://pubmed.ncbi.nlm.nih.gov/35438660/) para orientar la selección. Mantiene los movimientos principales, alterna variantes de forma programada y filtra accesorios al alcanzar unas diez series directas por zona desde el lunes, sumando las ya registradas y las previstas para ese día. Excluye la activación previa y el cardio. El viernes prioriza el [curl sentado](https://pubmed.ncbi.nlm.nih.gov/33009197/) y, si aún faltan gemelos esa semana, la [elevación de pie](https://pubmed.ncbi.nlm.nih.gov/38156065/). La regla de selección, los grupos y el reparto semanal son aproximaciones de la app. Los estudios se realizaron en adultos sanos y no evalúan este plan concreto ni una lesión individual.

Se mantienen la clave local y los identificadores de ejercicios. `dayPlans` guarda la lista ordenada de ejercicios y variantes por fecha al editar o registrar. En los registros nuevos `sets` contiene solo las series marcadas. `pending`, `plannedSets` y los índices permiten reabrir el borrador sin sumar las pendientes. Los registros antiguos se leen tal como se guardaron. La aplicación no puede deducir qué series antiguas quedaron marcadas por error.

Los [créditos y licencias](assets/exercises/ATTRIBUTION.md) cubren las imágenes WebP por fases con licencia CC0 y los SVG originales. El mapa de recursos está en `src/media.js`.
