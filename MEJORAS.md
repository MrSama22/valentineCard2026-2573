# Mejoras aplicadas tras la revisión

Rama local: `mejoras-revision`. Los cambios no están publicados: revisa, haz commit y sube cuando quieras.

## Decisiones de producto (ahora todo el sitio dice lo mismo)

- **Plan gratis:** 1 carta por cuenta, con la marca "Hecho con Carta Digital". El link funciona **30 días y nunca vence antes del 15 de febrero** siguiente a la creación.
- **Desbloqueo por carta:** pago único de **COP 12.900** (precio de lanzamiento; después COP 19.900; se puede cambiar con la variable `PRICE_COP`) en Mercado Pago. Quita la marca de agua y el vencimiento de esa carta para siempre.
- **Desbloqueo gratis con invitados:** **3 personas distintas** que entren con tu link, creen su carta y la guarden desbloquean una carta tuya sin marca y sin vencimiento. Se quitó el "35 % de descuento" y el premio de "30 días sin marca", que no coincidían con tu promesa.
- **Más cartas:** cuando desbloqueas una carta (pagando o con invitados) puedes crear más cartas desde la cuenta. Cada carta nueva empieza en plan gratis y se desbloquea aparte.
- El precio y todas las condiciones salen de la API (`/api/rpc/payments/price`), así que la landing, las preguntas, el editor y el checkout dicen lo mismo.

## Arreglos críticos de la landing

1. **Ya no hay que entrar con Google para empezar.** "Crear mi carta" abre el editor sin cuenta: se puede escribir, subir fotos, cambiar estilo y ver "Así lo lo recibe". Google se pide solo al pulsar "Guardar con Google"; la carta se conserva en el navegador y se recupera al volver.
2. **Oferta alineada:** precio 12.900, 3 invitados = desbloqueo gratis, qué compra el pago y cuántas cartas incluye cada plan, explicado en precios y preguntas.
3. **Pie legal:** se quitó `[Razón social por confirmar]`. Ahora dice el responsable real (Jhulian Guerrero) y el correo de contacto, y se agregaron **Términos y condiciones** (enlace en el pie) además del aviso de privacidad.
4. **Nombre de la URL / dominio:** se quitaron las URLs fijas a `onrender.com` del HTML. Las etiquetas `og:url`, `og:image` y `twitter:image` se arman al compilar con `WEBSITE_URL` (ver "Pendiente de tu lado"), y `robots.txt` y `sitemap.xml` ahora existen de verdad y usan ese dominio.
5. **Aviso de privacidad:** ya no es una barra fija al cargar. Es una franja delgada dentro del editor que aparece cuando la persona empieza a escribir, y no tapa el titular, el CTA ni la barra de acciones.
6. **Ejemplo rehecho:** ahora tiene 3 fotos, canción con disco, cuenta regresiva, tiempo juntos, cupones, sobre sellado y un botón fijo **"Crear mi carta así"**.
7. **Vencimiento vs. San Valentín:** una carta gratis nunca vence antes del 15 de febrero (y dura mínimo 30 días). El vencimiento se muestra antes de crear la carta.

## Mejoras rápidas de la landing

- **CTA en el primer pantallazo móvil:** titular de 38 px, precio y botón justo debajo; el sobre quedó más pequeño y debajo del texto en celular.
- **Precio visible en el hero:** "Gratis con marca · Link activo 30 días · Desbloqueo único COP 12.900".
- **Un solo CTA principal** en el hero; "Ver ejemplo en vivo" pasó a ser un enlace de texto.
- **Landing recortada:** se eliminó "Para cada ocasión" y la sección grande de "Cómo funciona" (ahora es una línea de 3 pasos dentro de "Lo que incluye").
- **Copia neutra en género:** "Tu persona lo abre en un sobre"; el ejemplo usa "Alex" en vez de "Jhulian".
- **Tipografías:** se quitó Great Vibes y se recortaron pesos; quedan Cormorant Garamond, Inter, Lora, DM Sans y Dancing Script (las tres últimas solo porque las usa el selector de letra de la carta).
- **Botón de Google claro:** el aviso del editor dice "Para guardar y compartir tu carta, entras con Google. No publicamos nada y entrar no cuesta nada".
- El contador de San Valentín ya no está fijo a 2027: calcula siempre el próximo 14 de febrero.
- `robots.txt` y `sitemap.xml` reales; ruta desconocida muestra "Esta página no existe" en vez de una página en blanco.

## Arreglos del editor y de la carta (revisión por dentro)

- **QR y WhatsApp ocultos si el link venció.** Si la carta venció, solo se muestra el aviso y el botón para desbloquear.
- **Página de link vencido:** ahora tiene "Avisarle a quien me la envié" (abre WhatsApp con el mensaje listo) y un enlace para que el dueño entre a su cuenta.
- **Candado visible en lo Prepago:** en la vista previa, el adorno y el sonido de sala muestran una etiqueta "Prepago" con candado cuando la carta aún no está desbloqueada, y una nota arriba de la vista previa.
- **"1 años" corregido:** ahora dice "1 año", "1 mes", "1 día" cuando corresponde.
- **Errores 404 de `managed-auth` eliminados:** el cliente solo llama a esas rutas cuando la app corre dentro de Runable; en Render ya no se piden.
- **"Estilo" ahora es un panel real** (hoja con su propio scroll y botón "Listo"), no otra sección dentro de la página.
- **Barra flotante:** "Estilo", "Ver" y "Guardar cambios"/"Crear mi carta" quedan en una línea en celular, con espacio inferior (`pb-36`) para que no tapen los cupones.
- **Chips de piezas:** la etiqueta y las flechas (↑ ↓ 🗑) van en una fila propia arriba de cada pieza; ya no se montan sobre el borde.
- **Error de límite claro:** si el plan gratis ya tiene su carta, el mensaje aparece junto al botón, en un aviso con contraste y en un toast; el texto explica que se desbloquea con pago único o con 3 invitados.
- **Borrar cartas:** "Eliminar carta" con confirmación en el panel de la carta (nueva ruta `projects.remove`).
- **Referidos claros:** "Llevas X de 3" con barra de progreso, explicación de quién cuenta, toast "Link copiado" y botón de WhatsApp también para el link de invitación.
- **Saludo:** solo usa el primer nombre si de verdad parece un nombre; si no, dice "Hola".
- Facturación clara: "Pago único por esta carta… también puedes desbloquearla gratis invitando a 3 personas".
- `PRICE_COP` ya no se usa para simular descuentos por referidos.

## Servidor

- `freeVisibleUntil()` en `src/shared/expiry.ts`: misma regla de vencimiento en servidor y navegador.
- `src/api/lib/pricing.ts`: `REFERRALS_NEEDED = 3`, `rewardReferralCard()` desbloquea para siempre la carta más reciente sin desbloquear (una vez por cuenta), `isUnlockedAccount()` decide si la cuenta ya puede crear más cartas.
- `projects.save`, `projects.remove`, `projects.referralStatus`, `projects.getPublic` actualizados a las reglas nuevas.
- `payments.price` ya no devuelve descuentos; `payments.checkout` mantiene el cobro por carta.
- `src/__server.ts`: `robots.txt` y `sitemap.xml` reales.
- Workflow `.github/workflows/keepalive.yml` para hacer ping a `/api/health` cada 10 minutos y evitar que Render duerma el servidor (necesario para que el callback de Google no dé Bad Gateway).

## Pendiente de tu lado (no se puede resolver solo con código)

1. **Dominio propio (nombre de la URL).** Compra el dominio (por ejemplo `cartadigital.co`), agrégalo en Render → Settings → Custom Domain, y luego:
   - En Render, cambia `WEBSITE_URL` al dominio nuevo sin slash final (ej. `https://cartadigital.co`).
   - En Google Cloud, agrega el dominio nuevo en Orígenes autorizados y `https://tudominio/api/auth/callback/google` en URIs de redirección.
   - En GitHub, crea la variable `WEBSITE_URL` con el dominio nuevo para el keepalive.
   - Vuelve a desplegar. Las etiquetas OG y el sitemap tomarán el dominio nuevo automáticamente.
2. **Número de WhatsApp de soporte.** No lo tengo; hoy el contacto es el correo. Pásamelo y lo agrego al pie y al aviso.
3. **Prueba social real.** No inventé testimonios ni capturas de clientes. Cuando tengas 2–3 personas que hayan recibido una carta, se agregan con su permiso.
4. **Datos legales.** Si vendes como empresa, falta razón social y NIT (hoy figura "Jhulian Guerrero, persona natural"). Revisa también los términos con alguien de confianza.
5. **Subir los cambios.** No hice `git push`. Cuando estés de acuerdo: `git add`, `git commit` y subir la rama; Render solo despliega desde `main`.
6. **Probar el pago real.** No pagué en Mercado Pago: el flujo posterior al pago (webhook → desbloqueo) no se probó de punta a punta en este entorno.
7. **Imágenes del ejemplo:** son fotos ilustrativas generadas para la demo (`public/images/demo-1..3.jpg`); cámbialas por fotos reales cuando quieras.

## Verificación hecha

- `tsc --noEmit -p tsconfig.app.json` → sin errores.
- `bun run build:web` → compila.
- Revisión visual en navegador (390×844) de landing, editor sin cuenta, panel de estilo, vista previa con candado y ejemplo.
