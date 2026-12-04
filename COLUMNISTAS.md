# Activar columnistas

1. En el Apps Script actual de Otro Chaco, reemplazar únicamente Code.gs por APPS_SCRIPT/Code.gs de este repositorio. Conservar RadioOtroChaco.gs y todas las propiedades existentes.
2. Ejecutar migrarOtroChaco una vez. Agrega la hoja Columnists y la columna columnistId al final de Articles, sin borrar registros. No ejecutar el instalador.
3. En Implementar > Administrar implementaciones, editar la implementación web existente y seleccionar Nueva versión. Mantener la misma URL /exec y permisos actuales.
4. Entrar en Redacción, registrar un perfil y publicar una columna en Opinión. Verificar vínculo del perfil, recorte y portada opcional.

La actualización del repositorio no modifica Apps Script. Si responde Acción desconocida, falta actualizar la implementación. La foto se guarda mediante la subida editorial existente. Se bloquea el borrado de perfiles con columnas asociadas. Las columnas sin destacar aparecen en Opinión y su perfil, no en portada.
