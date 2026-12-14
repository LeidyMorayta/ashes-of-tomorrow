# Ashes of Tomorrow: mesa de rol

Página web para llevar tu campaña de D&D estilo Juegos del Hambre: hojas de personaje en línea, panel del DM, estado en vivo (vida, sed, hambre, estrés, heridas), mochila con aprobación, cañonazo, animación de los caídos al finalizar el día, notas secretas, reglas del mundo y cuaderno del DM.

Son archivos HTML, CSS y JavaScript sin instalar nada. Se publican gratis en **GitHub Pages**, y los datos viven en **Firebase** (plan gratuito).

## 1. Probarla ya (modo demo)

Mientras `js/config.js` tenga `FIREBASE_CONFIG = null`, todo se guarda solo en tu navegador. Sirve para ver y probar la interfaz, **no** para jugar con otras personas.

```powershell
python -m http.server 8000
```

Abre `http://localhost:8000`. Cada pestaña del navegador es una sesión distinta: abre dos pestañas para probar un DM y un jugador a la vez.

> Haz doble clic en `index.html` **no** funciona: el navegador bloquea los módulos de JavaScript desde archivos locales. Usa el comando de arriba.

## 2. Conectar Firebase (para jugar de verdad)

Tiempo: unos 10-15 minutos. No hace falta tarjeta de crédito.

1. Entra a <https://console.firebase.google.com> con tu cuenta de Google → **Crear un proyecto** (ponle cualquier nombre; puedes desactivar Google Analytics).
2. En el proyecto: **Compilación → Authentication → Comenzar → Método de acceso → Correo electrónico/contraseña → Habilitar**.
3. **Compilación → Firestore Database → Crear base de datos** → elige una región cercana → **Iniciar en modo de producción**.
4. En Firestore, pestaña **Reglas**: borra todo, pega el contenido de `firestore.rules` y pulsa **Publicar**.
5. **Configuración del proyecto** (el engranaje) → **Tus apps** → icono web `</>` → registra la app (sin Firebase Hosting) → copia el objeto `firebaseConfig`.
6. Pega esos valores en `js/config.js`, sustituyendo `null`:

```js
export const FIREBASE_CONFIG = {
  apiKey: "...", authDomain: "...", projectId: "...",
  storageBucket: "...", messagingSenderId: "...", appId: "..."
};
```

Esa configuración **no es secreta** (cualquier página con Firebase la muestra). Lo que protege tus datos son las reglas del paso 4.

## 3. Publicar en GitHub Pages

1. Crea un repositorio **público** en GitHub (GitHub Pages gratis lo exige).
2. Sube **todo menos la carpeta `_privado`** (el `.gitignore` ya la excluye si usas git).
3. En el repositorio: **Settings → Pages → Source: Deploy from a branch → main / (root)**. En un minuto tendrás una dirección tipo `https://tuusuario.github.io/tu-repo/`.
4. En Firebase: **Authentication → Configuración → Dominios autorizados → Agregar dominio** → `tuusuario.github.io`.

## 4. Primer arranque

1. Abre tu página y **crea la primera cuenta**: serás el **DM principal**. Te pedirá un **código de mesa**: inventa uno. Tus jugadores lo necesitarán para registrarse.
2. Ve a **Manual → Importar contenido privado** y elige `_privado/contenido-dm.json`. Carga tu manual, las reglas base y las tablas de cicatrices y estilos de victoria.
3. Pasa el enlace y el código a tus jugadores. Ellos crean su cuenta, eligen **Participante** y rellenan su hoja.
4. Si alguien se registra como **DM**, tendrás que aprobarlo en **Usuarios**.

## Cómo se usa en la mesa

- **Personajes**: tus jugadores y NPC. Ahí dictas la *Familia* de cada jugador y asignas su *Estilo de victoria*.
- **Agregar NPC**: bando libre (Capitolio, Rebelde, Agente de la Paz…). Márcalo como *tributo* si debe tener vida, heridas, mochila y cañón.
- **Sesión**: botones +/− para PG, Hambre, Sed, Fatiga, Estrés y Atención. El jugador ve el cambio al instante y no puede deshacerlo. Aquí apruebas los objetos que recojan.
- **Caído (cañón)**: al marcarlo suena un cañón en todas las pantallas abiertas.
- **Finalizar día**: avanza el día y muestra en todas las pantallas la animación de los caídos.
- **Notas secretas**: el jugador recibe un aviso discreto, sin sonido.
- **Reglas**: las que publiques las verán tus jugadores.
- **Notas**: tu cuaderno (como un documento). Se guarda solo al pulsar *Guardar* o `Ctrl+S`.

## Seguridad: lo que debes saber

- El repositorio de GitHub Pages es **público**: todo lo que subas lo puede leer cualquiera. Por eso el manual, las tablas de cicatrices y tus reglas privadas están en `_privado/` (no se sube) y se cargan a la base de datos, donde solo los DM pueden leerlos.
- Tus jugadores **no pueden** leer: cicatrices, deudas, anclas, atención, notas de otros jugadores, NPC no presentados, ni el estado de otros personajes. Lo garantizan las reglas de `firestore.rules`, no la pantalla.
- La primera persona que cree cuenta en una mesa nueva se convierte en DM principal. Haz tu registro justo después de configurar Firebase.
- El código de mesa evita que desconocidos creen cuentas. Cámbialo en **Usuarios** si se filtra.
- Las reglas se escribieron y revisaron a mano, pero **no se probaron contra un proyecto Firebase real** (en el modo demo no existen). Antes de jugar, haz una prueba con una cuenta de jugador falsa: comprueba que no ve las notas del DM ni las cicatrices.

## Cosas que no hace (todavía)

- Al eliminar un perfil en **Usuarios** se quita su acceso, pero la cuenta de correo sigue existiendo en Firebase (no se puede borrar desde la web).
- Los efectos numéricos de los estilos de victoria (por ejemplo −2 PG máximos) los aplicas tú a mano; usa “PG máximos (anular)” en la hoja.
- La descripción de cada Truco de Arena es un borrador: edítala en `js/data/game.js` (`TRUCOS`).
- Sin tablero ni mapas: la partida sigue siendo en persona.

## Estructura

```
index.html            página única
css/styles.css        estilos (jugadores: color por distrito; DM: negro, blanco y dorado)
js/config.js          aquí pegas Firebase
js/data/game.js       distritos, familias, trucos, heridas, preguntas
js/store/             base de datos: firebase.js (real) y local.js (demo)
js/views/             pantallas del jugador y del DM
js/ui/                sonidos, animación de caídos, componentes
firestore.rules       reglas de seguridad de Firebase
_privado/             contenido secreto del DM (no se sube)
```
