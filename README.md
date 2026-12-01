# Aula Matinal y Postmatinal

App del Colegio San Vicente de Paúl (Cartagena) para que las familias apunten a sus hijos al aula matinal y postmatinal y suban la foto del ticket.

- **App instalable:** https://svpaulcarapps.github.io/aula-matinal/
- **Datos:** hoja «APP MATINAL TICKETS - Datos» en la carpeta de Drive APP MATINAL TICKETS (cuenta del colegio). Los tickets se guardan en la subcarpeta Tickets.

## Funciones
- Familias: sin usuario ni PIN. Formulario directo: alumno, tutor/a con autocompletado (rellena etapa/curso/letra), matinal y/o postmatinal, un día o varios días seguidos (sin fines de semana), foto del ticket, teléfono y observaciones.
- «Enviados desde este móvil»: lo que se ha apuntado desde ese dispositivo, con opción de subir el ticket después.
- Pestaña 🔒 Encargado (contraseña guardada en las propiedades del proyecto, COORD_PASS): lista del día por clases, ✓/✗ de asistencia, ficha, ver ticket, quitar apuntes, vista mensual e impresión.

El autocompletado usa solo nombres del profesorado (hoja Tutores), nunca datos de alumnos.

## Código
`apps-script/Code.gs` y `apps-script/Index.html` son copia del proyecto de Apps Script.
