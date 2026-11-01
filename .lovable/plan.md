# Causa: creación de webs con vista previa y publicación

## Respuestas más naturales
- Usar resumen solamente cuando ayude a responder la pregunta.
- Incorporar de vez en cuando «oe», «pe», «causa», «mano», «a la firme», «chévere» y «crack», sin forzarlos ni perder claridad.
- Mantener código profesional, respuestas completas cuando se necesiten y explicaciones claras de los errores.

## Crear una web desde el chat
1. Causa identifica qué datos faltan y presenta hasta **10 preguntas con opciones** sobre la web. Si ya están definidos, no vuelve a preguntarlos.
2. Presenta lo acordado y un botón **Aceptar y crear**. No empieza a crear el proyecto hasta recibir aprobación.
3. Crea un proyecto con los archivos necesarios: HTML, CSS, JavaScript e imágenes cuando correspondan. No obliga a juntar todo en un único HTML ni a mostrar el código en el chat.
4. Muestra avances reales, por ejemplo **Creando estrellas.js**, **Guardando archivos** y **Revisando la web**. Los mensajes dependen del trabajo que efectivamente esté haciendo; no habrá avances ficticios.
5. Comprueba los archivos y sus referencias, abre la web en el espacio aislado y registra errores de ejecución detectables. Si encuentra errores, los comunica e intenta corregirlos con reintentos limitados.
6. Busca información o imágenes cuando sean necesarias. No anuncia una búsqueda o una prueba si no se realizó.
7. Entrega la web y explica brevemente cualquier limitación pendiente. Muestra un estado de trabajo y una explicación breve, no razonamientos internos privados.

**Tiempo y tamaño:** procurar terminar en unos 200 segundos, sin retrasos artificiales. No se puede garantizar ese tiempo ni código infinito: habrá límites de tamaño y de generación; si hacen falta más pasos, Causa lo indicará y permitirá continuar.

## Vista previa grande y privada
- Botón **Vista previa** que abre la web a pantalla completa: contenido de la web, no archivos de código, con una **X** arriba para cerrar.
- HTML, CSS, JavaScript e imágenes del proyecto funcionan juntos.
- El código generado no puede acceder a los chats, cookies ni claves de Causa.
- Los borradores siguen siendo privados para el navegador que los creó, sin pedir inicio de sesión.

## Publicar y compartir
- Añadir un icono de ajustes en la entrega con **Publicar**, **Cambiar enlace** y **Retirar publicación**.
- Publicar solamente al pulsar **Publicar**, nunca automáticamente al crear la web.
- Crear una sección **Proyectos publicados**, accesible a cualquier visitante, con vistas previas, visitas y me gusta.
- Cada proyecto publicado tiene un enlace público dentro de Causa. **Cambiar enlace** modifica su nombre disponible, no compra ni configura un dominio propio.
- Los enlaces pueden compartirse y abrirse desde cualquier navegador. Añadir indicaciones para no indexarlos; eso no garantiza que Google nunca los descubra.
- Contar visitas públicas, no visitas de la vista previa privada. Evitar duplicados de me gusta por visitante y limitar abusos básicos.
- Solo el dueño puede cambiar o retirar su publicación. Mantener separado el borrador de la versión pública.

## Claves de API
Nunca guardar claves privadas en HTML, JavaScript, archivos descargables ni proyectos publicados. Si una web necesita una API privada, Causa pedirá una conexión segura y explicará qué falta; no inventará claves ni hará pasar una web estática por un servicio conectado.

## Detalles técnicos
- Conservar TanStack Start, Groq para el chat y las sesiones privadas de visitante existentes.
- Corregir primero la espera innecesaria de inicio de sesión que afecta a las llamadas del chat sin cuenta, sin editar los archivos de integración generados.
- Añadir estado persistente de proyecto, preguntas, aprobación y versiones. Validar en el servidor el máximo de 10 preguntas y exigir aprobación para generar.
- Integrar herramientas de planificación y escritura de archivos en el chat, con progreso ligado a operaciones reales y conservación del historial.
- Guardar proyectos privados y publicaciones por separado en Lovable Cloud, con permisos explícitos y comprobación del propietario en cada escritura.
- Validar rutas de archivos, extensiones, tamaño total y referencias. No ejecutar procesos ni comandos de código generado en el servidor de Causa.
- Usar una vista aislada con restricciones de red y sin permiso de compartir origen. Resolver los recursos del proyecto sin exponer credenciales de almacenamiento.
- Capturar los errores observables de la vista previa mediante mensajes validados; no confiar en estos mensajes para permisos, publicación o acceso a datos.
- Añadir páginas reales para la galería y los proyectos públicos, cada una con título y descripción propios.

## Comprobaciones antes de entregar
- Abrir, cambiar y recargar chats sin inicio de sesión.
- Verificar que hasta 10 preguntas se aceptan y que una undécima se rechaza; no generar sin aprobación.
- Crear una web real con HTML, CSS y JavaScript, verla a pantalla completa y cerrar con la X.
- Detectar un error real, mostrarlo y comprobar una corrección sin anunciar pruebas inexistentes.
- Publicar un proyecto, abrirlo como otro visitante, registrar visita y me gusta, cambiar el enlace y retirar la publicación.
- Verificar que otro visitante no puede leer borradores, modificar proyectos ajenos ni obtener secretos.
- Ejecutar las pruebas pertinentes y comprobar que la app sigue cargando sin errores.