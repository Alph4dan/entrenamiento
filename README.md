# Rutina Pro A/B

Abre `index.html` directamente o publica el archivo junto con las carpetas `dist/` y `assets/`. La interfaz, React y las ilustraciones se cargan desde archivos locales. La fuente Inter y la sincronización con Firebase utilizan Internet.

## Publicar en Vercel

Al subir los cambios a la rama principal, Vercel ejecuta `npm run build` y publica la carpeta `public/`. El proyecto crea esa carpeta con la página, los estilos, el código y las ilustraciones. No necesitas crearla ni subirla a Git.

## Desarrollo local

El código editable está en `src/`. La interfaz principal está en `App.jsx`, la rutina en `routine.js` y los estilos en `styles.css`. Los archivos `dist/app.js` y `dist/app.css` se generan automáticamente al compilar.

Si quieres probar cambios en tu ordenador, instala Node.js y ejecuta `npm ci` la primera vez. Después de editar el código, ejecuta `npm test` y `npm run build` para actualizar la copia local.

Para mantener el acceso a los datos locales, utiliza el mismo navegador y la misma dirección de la app. En Ajustes puedes exportar e importar el progreso en JSON.

La app valida la copia completa antes de restaurarla. Una copia parcial sustituye las secciones de entrenamiento que contiene y conserva las demás. Los ajustes se combinan con los actuales. La restauración y el restablecimiento también se sincronizan con los dispositivos que comparten tu código.

## Plan y registro por fecha

En **Rutina → Añadir ejercicio → Core**, elige **Abdominales en banco inclinado**. En cada serie, indica en **Peso extra (kg)** los kilos del disco o la mancuerna que sujetas con las manos. Una serie sin carga se registra con 0 kg. El volumen solo incluye el peso añadido.

Cada ✓ guarda la serie al instante y mantiene el ejercicio abierto. Los cambios en las series marcadas también se guardan. Si desmarcas la última, se elimina el registro de ese ejercicio para esa fecha. **Progreso** cuenta la sesión desde la primera serie. El día se completa automáticamente al terminar todos los ejercicios del plan y se reabre si dejas series pendientes. **Ver resumen del entrenamiento** permite consultar el total en cualquier momento de la sesión.

En **Registrar → Series**, elige un **incremento** de 0,5, 1, 2,5, 5 o 10 kg. Los botones − y + y las flechas del teclado aplican ese salto al peso actual de cada serie. Cambiar el incremento conserva los pesos introducidos. La app recuerda la elección al instante por ejercicio y variante A/B, incluso si cierras sin guardar series. La preferencia se incluye en los ajustes sincronizados y en las copias JSON.

En **Rutina**, usa **Cambiar / quitar** en la tarjeta o **Añadir ejercicio** para buscar por zona, nombre o material. Cada cambio se guarda para la fecha seleccionada. Quitar una tarjeta conserva las series, el volumen y las notas. Si ya hay series de una variante A/B en esa fecha, se mantiene esa variante al recuperar el ejercicio.

En **Progreso** y en **Historial** puedes comparar el peso máximo, el volumen (suma de peso × repeticiones) y las repeticiones totales de las series realizadas. El gráfico separa las variantes A y B y agrupa los registros sin bloque por separado. Muestra el récord histórico de cada métrica y el cambio respecto a la sesión anterior de esa variante. En cardio y en la plancha del bloque A muestra la duración registrada.

Toca o desliza sobre la gráfica para elegir una sesión. Las flechas permiten recorrer todo el historial, con hasta diez sesiones en pantalla. Pulsa la fecha para ver cada serie. El resumen diario sigue usando los registros antiguos sin variante como referencia para ambos bloques.

El planificador de `src/planner.js` toma como objetivo la hipertrofia. Usa la [revisión del ACSM sobre volumen](https://pubmed.ncbi.nlm.nih.gov/41843416/) y la [revisión de Kassiano et al. sobre variación](https://pubmed.ncbi.nlm.nih.gov/35438660/) para orientar la selección. Mantiene los movimientos principales, alterna variantes de forma programada y filtra accesorios al alcanzar unas diez series directas por zona desde el lunes, sumando las ya registradas y las previstas para ese día. Excluye la activación previa y el cardio. El viernes prioriza el [curl sentado](https://pubmed.ncbi.nlm.nih.gov/33009197/) y, si aún faltan gemelos esa semana, la [elevación de pie](https://pubmed.ncbi.nlm.nih.gov/38156065/). La regla de selección, los grupos y el reparto semanal son aproximaciones de la app. Los estudios se realizaron en adultos sanos y no evalúan este plan concreto ni una lesión individual.

Se mantienen la clave local y los identificadores de ejercicios. `dayPlans` guarda la lista ordenada de ejercicios y variantes por fecha al editar o registrar. En los registros nuevos `sets` contiene solo las series marcadas. `pending`, `plannedSets` y los índices permiten reabrir el borrador sin sumar las pendientes. Los registros antiguos se leen tal como se guardaron. La aplicación no puede deducir qué series antiguas quedaron marcadas por error.

Los [créditos y licencias](assets/exercises/ATTRIBUTION.md) cubren las imágenes WebP por fases con licencia CC0 y los SVG originales. El mapa de recursos está en `src/media.js`.
