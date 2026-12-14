# Registro de coloquios

App web sencilla para llevar el registro de los chicos que asisten a los coloquios: nombre, referente, teléfono de la familia, requisitos entregados (DNI, antecedentes, estudios médicos, dentista), cuántos coloquios lleva y si hizo la experiencia.

**En este repositorio no hay ningún dato de los chicos.** Los datos se guardan en una planilla privada de Google, a la que la app solo puede acceder con un PIN. Cada celular guarda además una copia para poder usar la app sin internet.

## Puesta en marcha (una sola vez)

1. Creá una planilla nueva en Google Sheets (por ejemplo "Registro de coloquios"). No hace falta compartirla con nadie.
2. En la planilla: **Extensiones > Apps Script**. Borrá lo que aparece y pegá todo el contenido de [`apps-script/Codigo.gs`](apps-script/Codigo.gs).
3. Arriba de todo, cambiá `CAMBIAR-ESTE-PIN` por un PIN tuyo (mejor de 8 o más caracteres) y guardá.
4. **Implementar > Nueva implementación**, tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Google te va a pedir permiso para que el script use tu planilla: aceptalo.
5. Copiá la **URL de la aplicación web** (termina en `/exec`).
6. Abrí la app, tocá **Conexión y copias**, pegá la URL y el PIN, y tocá **Conectar**. La pestaña "Chicos" se crea sola en la planilla.
7. Para sumar a otra persona: en **Conexión y copias**, tocá **Copiar enlace para otra persona** y mandáselo. Al abrirlo, su celular queda conectado.

Si después cambiás el código del script, usá **Implementar > Gestionar implementaciones > Editar > Nueva versión** para que la URL siga siendo la misma.

## Cómo funciona

- Los cambios se mandan a la planilla al momento. Sin señal, quedan guardados y se mandan cuando vuelve.
- Al editar un chico solo se mandan los datos que cambiaron, así no se pisa lo que haya cargado la otra persona.
- El contador de coloquios suma y resta sobre lo que hay en la planilla, aunque dos personas lo toquen a la vez.
- Se puede descargar una planilla CSV (abre en Excel) y una copia en archivo para respaldo.
- La planilla se puede mirar directamente en Google Sheets. Si se edita a mano, no hay que cambiar el orden de las columnas.

## Archivos

- `index.html`: toda la app.
- `sw.js` y `manifest.webmanifest`: para instalarla en el celular y usarla sin internet.
- `apps-script/Codigo.gs`: el código que va en la planilla de Google.
