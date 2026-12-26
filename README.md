# AgendaDog

El historial médico y la agenda de tus perros, pensado para el celular.

Se puede usar de dos maneras:

| | Firebase | Servidor propio |
|---|---|---|
| Dónde vive | En internet, gratis hasta cierto uso | En tu computador o servidor |
| Cuentas y datos | Firebase Authentication y Firestore | Node y SQLite |
| Olvidé mi contraseña | Por correo | Con un comando |
| Funciona sin señal | Sí, y sincroniza después | No |
| Calendario que se actualiza solo | No, cada fecha se agrega con un toque | Sí |
| Tamaño máximo de un PDF | 5 MB | 10 MB |

## Publicar en Firebase

En Windows: doble clic en `publicar-en-firebase.bat`. En Linux o Mac:

```bash
npm install
npm run firebase:publicar
```

Se abre el navegador para que entres con tu cuenta de Google. Después el programa crea el proyecto, la base de datos (en Santiago), el login, publica la página y comprueba con dos cuentas temporales que nadie pueda ver datos ajenos. Para subir cambios, ejecútalo de nuevo.

La primera vez puede que Google te pida aceptar los términos en https://console.firebase.google.com.

- `firebase/firestore.rules`: quién puede ver y guardar cada cosa
- `firebase/publish.js`: el publicador
- `firebase/verify.js`: la comprobación final
- `client/src/gateways/firebaseGateway.js`: conexión de la página con Firebase

El archivo `firebase-config.json` que se publica no es secreto: solo identifica el proyecto. Lo que protege los datos son las reglas.

## Servidor propio

Necesitas Node 22.13 o más nuevo.

```bash
npm install
npm run build
npm start
```

Abre http://localhost:3000. Desde el celular, conectado al mismo wifi, usa la IP del computador: `http://192.168.x.x:3000`.

Con Docker: `docker compose up -d --build`

| Comando | Para qué sirve |
|---|---|
| `npm run dev` | Desarrollar: recarga sola en http://localhost:5173 |
| `npm test` | Pruebas del servidor y de las reglas |
| `npm run lint` | Revisa el código (incluye prohibir nombres de una letra) |
| `npm run reset-password -- correo@ejemplo.cl` | Da una clave temporal a quien la olvidó |

Recorrido en navegador real, después de `npm run build`:

```bash
cd qa && npm install && npx playwright install chromium
npm run qa            # servidor propio
npm run qa:firebase   # versión de Firebase, con emuladores
```

## Carpetas

```
shared/     Reglas que usan la página y el servidor
  definitions.js    Qué datos tiene un perro y qué tipos de registro hay
  validation.js     Validaciones
  agenda.js         Junta citas, exámenes y próximas dosis
  calendarFile.js   Calendario .ics y enlaces de Google Calendar
  dates.js          Fechas, edades y zona horaria
client/     Página en SolidJS
  src/pages/        Una por pantalla
  src/sheets/       Ventanas que suben desde abajo
  src/components/   Piezas reutilizables
  src/state/        Sesión, datos, navegación y avisos
  src/gateways/     De dónde salen los datos (servidor, Firebase o Claude)
  src/lib/          Funciones de apoyo
  src/styles/       Colores, controles y diseño
firebase/   Reglas y publicador de Firebase
server/     API en Express con SQLite
  src/routes/       Direcciones
  src/controllers/  Reciben la solicitud y responden
  src/services/     Reglas del negocio
  src/repositories/ Consultas a la base de datos
  src/database/     Conexión y tablas
  src/middleware/   Sesión, seguridad y errores
  src/container.js  Conecta todas las piezas
tests/      Pruebas automáticas
qa/         Recorrido en navegador
```

## Cómo se aplica SOLID

- **Una responsabilidad por clase:** el controlador habla HTTP, el servicio aplica reglas, el repositorio guarda.
- **Abierto a crecer:** para sumar un tipo de registro se agrega una definición en `shared/definitions.js`. La tabla, la validación, el formulario y la API salen de ahí. Aparte van su frase en `client/src/lib/sectionSummaries.js` y su nombre en `firebase/firestore.rules` (una prueba avisa si se olvida).
- **Sustitución e interfaces:** `httpGateway`, `firebaseGateway` y `claudeGateway` ofrecen lo mismo y la página no nota la diferencia.
- **Inversión de dependencias:** cada clase recibe lo que necesita desde `container.js`.

## Publicar el servidor propio en internet

Hace falta para que el calendario del teléfono se actualice solo desde cualquier parte. Usa HTTPS: por HTTP las claves viajan sin protección.

1. En `.env` pon `PUBLIC_URL=https://tu-dominio` y `TRUSTED_PROXIES=1`.
2. Apunta nginx al servidor:

```nginx
server {
  server_name agendadog.midominio.cl;
  client_max_body_size 11m;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

3. Activa el certificado: `sudo certbot --nginx -d agendadog.midominio.cl`

## Respaldo

Todo vive en la carpeta `data/` (base de datos y archivos). Detén el servidor y cópiala completa.

## Seguridad

- Claves guardadas con scrypt y sal propia. Sesión en una cookie que JavaScript no puede leer.
- Cada consulta incluye al dueño: nadie llega a los datos de otra persona.
- Bloqueo tras 10 intentos fallidos en 15 minutos.
- Los archivos se revisan por su contenido real: solo JPG, PNG, WebP y PDF, hasta 10 MB.
- El enlace del calendario es secreto y se puede cambiar cuando quieras.

## Qué falta

- Servidor propio: recuperar la clave por correo necesita un servicio de envío (SMTP). Mientras tanto está `npm run reset-password`.
- Firebase: el calendario que se actualiza solo necesita Cloud Functions, que exige el plan con tarjeta.
