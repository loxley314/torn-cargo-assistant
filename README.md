# ✈️ Torn Cargo Assistant

**▶ Web (ES / EN):** <https://loxley314.github.io/torn-cargo-assistant/>

Dos herramientas de **Torn City** en la misma página, cada una en su pestaña:

- **Viajes y restock** — te dice **a qué hora despegar** para aterrizar en el destino justo
  cuando el shop abroad hace **restock**.
- **Islas privadas** — calculadora de costes de una **private island**: le dices el alquiler y
  el staff y te separa **alquiler** y **mantenimiento** diario, con el total del periodo.

> **EN ·** Two **Torn City** tools in one page, one tab each: a **travel planner** that tells
> you **what time to take off** so you land right on the abroad shop **restock**, and a
> **private island** cost calculator that splits **lease** and **daily upkeep** including staff.
> Everything is a parameter, and the interface is bilingual (Spanish/English).

Caso típico de la pestaña de viajes: *Shark Fin en Hawaii*. Vuelo de 1h29m, el shop restockea
1h después de quedarse vacío y el stock aguanta 10–20 min. Como el vuelo es más largo que el
ciclo del shop, el resultado sorprende: **no puedes salir cuando queda 1h, tienes que
calcularlo**.

## Uso

Sin instalación ni build: abre `index.html` en el navegador, o publica la carpeta con
GitHub Pages.

```
index.html   interfaz (dos pestañas)
styles.css   estilos
i18n.js      textos ES/EN (añadir idioma = añadir una clave y un botón con bandera)
app.js       lógica de viajes y restock (sin dependencias)
pi.js        lógica de islas privadas + navegación por pestañas
flags/       banderas del selector (SVG, ~0.3-0.5 KB)
```

La pestaña activa se recuerda en `localStorage` y se puede enlazar directamente con `#pi`.

### ✈️ Viajes y restock

Todo es parametrizable: destino, artículo, nivel de vuelo, tiempo de restock, duración del
stock, capacidad, coste y precio de venta. Funciona para cualquier país y artículo.

1. **Elige destino y artículo** en los desplegables. La lista de artículos es la del país
   (YATA), con el coste o el beneficio por hueco al lado y un ★ en el mejor. Con **«Solo los
   rentables»** se ocultan los que no dan beneficio con el precio de venta que tengas puesto, y
   con *✎ Escribir otro artículo…* puedes teclear uno a mano (y volver a la lista cuando
   quieras). **Al cambiar de país**, si el artículo elegido no se vende allí se cambia solo por
   el que más rinde por hueco y te avisa con un 🔄; si lo escribiste a mano, se respeta.
2. **Ancla el shop**: cuando lo veas a **0**, pon qué día y a qué hora lo viste y deja
   *«Se ha quedado VACÍA»*. Es el dato más preciso que existe (el primer restock queda
   clavado, sin la incertidumbre de cuánto duró el stock).
3. Si viste el **restock**, usa *«Ha RESTOCKEADO»*: el cálculo sale con una horquilla
   (`16:38 – 16:48`) porque no sabemos cuánto tardará en vaciarse.
4. Ajusta el **margen** con el deslizador: a la izquierda aterrizas *antes* del restock, a la
   derecha *después* (por si prefieres llegar 2 minutos tarde y asegurar). El centro es 0.
5. El hero te da la hora exacta de salida. La tabla muestra las siguientes ventanas y la
   línea de tiempo pinta vuelo + ventana de stock.

### Nivel de vuelo

Los vuelos tienen cuatro velocidades según tus mejoras, más el *travel book*: **Standard,
Airstrip, WLT benefit y Business Class**. Se eligen en un control de cuatro botones que muestra
el tiempo de cada nivel para el destino actual (Hawaii: `2h 7m · 1h 29m · 1h 3m · 38m`). Si tu
personaje va distinto, puedes sobrescribir la duración a mano.

### Cadencia de restock por artículo

Cada artículo restockea a su ritmo: Shark Fin a los 60 min, pero Xanax a los 120, otros a 15
o a 180. La app guarda la cadencia y la duración del stock **por artículo y país**, y las
resuelve con esta prioridad:

1. **Tus medidas** (si tienes 2 o más del mismo artículo).
2. **Referencia de la comunidad** (datos de TornW3B para el artículo más movido de cada país),
   solo para la cadencia.
3. **Valores por defecto** editables.

El botón «↺ datos del artículo» borra lo manual y vuelve a lo aprendido.

### Aprendizaje con tus observaciones

Pulsa **📌 Guardar esta observación** cada vez que mires el shop. Con dos anclas alternas
(vacía → restock) ya calcula la cadencia, y de (restock → vacía) saca cuánto aguanta el stock,
con su dispersión (p25–p75) para darte la horquilla.

El aprendizaje **separa por franja horaria**: los restocks de madrugada (hora europea) tardan
más en vaciarse, así que si eliges una hora de madrugada usa tus medidas de madrugada y, si
no las tienes, te avisa. Puedes anotar observaciones de días pasados con el selector de fecha.

### Importar datos de la comunidad

La API de TornW3B está detrás de Cloudflare y sin CORS, así que **no se puede leer desde la
web**. Como puente, abre <https://weav3r.dev/travel-stock>, en DevTools → Network busca la
petición `history/batch`, copia su respuesta y pégala en el desplegable de importación: la app
se queda con la cadencia y la duración de todos los artículos de una tacada.

### Comparador de artículos

Coste real de cada artículo del país (YATA) contra tu precio de venta, ordenado por
**beneficio por hueco de carga** — que es lo que manda cuando la capacidad es limitada: no
importa el artículo más caro, sino el que más rinde por hueco. Los precios de venta se guardan
en el navegador, así que solo se teclean una vez, y con la API key se pueden rellenar todos de
golpe desde `value.market_price` y `value.sell_price`. El botón **usar** carga ese artículo en
el cálculo de arriba.

Con **💵 Precios reales (listados)** la app consulta `market/{id}/itemmarket` (nivel *Public*)
artículo por artículo y usa **el precio más barato que hay a la venta**, que es lo que de verdad
te van a pagar, en lugar de la estimación de Torn. La columna **En venta** muestra las unidades
disponibles a ese precio: si son menos que tu capacidad, la app lo marca en rojo, porque no
podrás colocar toda la carga a ese precio.

Con **🏪 Shops de la ciudad (API)** descarga `torn/cityshops` (nivel *Public*) y añade la columna
**Shop ciudad** con el precio más barato al que ese artículo está en una tienda de Torn. Si sale
más barato que tu coste abroad, se marca en verde: no tiene sentido volar a por él.

### Vender en el mercado o en un shop

El conmutador **«Dónde vender»** decide qué precio manda en todo el cálculo:

- **Mercado**: el precio del item market (a mano, con `market_value`/`market_price` o con los
  listados reales). Puede tardar en venderse.
- **Shop**: lo que te **paga directamente una tienda** (`value.sell_price`), cobro inmediato y
  sin listar nada. La columna **Venta a shop** muestra ese precio con el nombre de la tienda, y
  se pone en verde cuando paga más que el mercado — que pasa a menudo.

### Calculadora de capacidad

La capacidad no es fija: depende del nivel de vuelo, la facción, la maleta, el *travel book*,
la compañía y si es **Tourism Day**. La calculadora reproduce las siete combinaciones de la
tabla del wiki con exactitud (43 → 86, 38 → 76, 33 → 66/61, 30 → 60, 28 → 56), incluido el
detalle de que el bonus de *Flower Shop / Toy Shop* no se dobla en Tourism Day. El *travel
book* es el mismo en el cálculo de capacidad y en el tiempo de vuelo, así que marcar la casilla
aplica las dos cosas.

### Aviso antes de salir

Activa **🔔 Avisarme antes de la salida** y elige con cuántos minutos de antelación. Cuando
llegue el momento: suena un pitido (Web Audio, sin ficheros externos), parpadea el título de la
pestaña, sale un aviso en pantalla y, si le das permiso, una **notificación del sistema** — útil
para dejarlo abierto mientras juegas. Funciona incluso con la pestaña en segundo plano (no con
ella cerrada) y no repite el aviso para la misma salida.

### Restock proyectado

Si importas los datos de la comunidad, la app guarda su `projectedRestockAt` y aparece el botón
**⚡ Usar restock proyectado**: ancla el cálculo en el próximo restock que estima TornW3B, sin
que tengas que mirar el shop.

### El modelo

```
salida    = restock + margen − tiempo de vuelo
restock₁  = ancla + cadencia del artículo      (modo «vacía»)
ciclo     = cadencia del artículo + duración del stock
```

El **margen** es positivo para aterrizar *después* del restock y negativo para aterrizar
*antes* (0 = justo en el restock). El vuelo **siempre dura lo mismo**: lo único que mueve el
margen es la **hora de despegue**, así que lo que aparece entre el vuelo y el stock es una
**espera** en el destino (margen negativo) o un **solape** con el stock ya rellenado (positivo).
La línea de tiempo lo pinta en dos carriles —vuelo arriba, espera + stock abajo— para que se
vea el hueco o el solape en lugar de quedar las dos barras pegadas.

La hora de **aterrizaje** del hero es la real (`salida + vuelo`), no la del restock: con un
margen de +15 min verás que aterrizas 15 min después de que el shop se rellene.

La cadencia y la duración son **por artículo** (no globales): Shark Fin restockea a los 60 min
y aguanta ~10 min, pero Xanax tarda 120 min y otros artículos 15 o 180. Si tienes medidas
propias, la duración además cambia según la franja horaria del restock.

Si el vuelo dura más que un ciclo, el próximo restock es inalcanzable: la app salta
automáticamente a la siguiente ventana factible (por eso verás `V2`, `V3`…) y te avisa de que
salir ahora también podía servir (*«Si salís ahora aterrizás 16:13, 6m después del restock»*).

## 🏝 Islas privadas (PI)

Pestaña aparte porque es otro cálculo. Le das el **alquiler** que pagas por la isla y el
**staff** que tienes contratado, y te devuelve el **coste diario** desglosado: `alquiler/día`,
`mantenimiento/día` y el total, más una tabla con **al día / a la semana / periodo** y el
desglose del mantenimiento servicio a servicio con su happy. Si compartes la isla con tu
pareja, además calcula el **reparto de gastos** y cuánto hay que compensar. También suma la
**felicidad total** de la isla (happy base de sus upgrades + happy del staff) y muestra el
**coste por punto de happy** de cada servicio para saber qué compensa más. El botón **«Copiar
enlace»** genera una URL con el cálculo dentro para pasárselo a otra persona.

### Entrada del alquiler

El alquiler se puede meter de dos formas, con el conmutador **«Formato del alquiler»**:

- **Total del contrato** — lo que pagas al dueño por todo el periodo. La app lo reparte entre
  los días.
- **Por día** — lo que te cobra al día. La app lo multiplica por los días.

La **duración** va de 1 a **100 días** (el máximo que permite Torn) y se paga **por
adelantado**. El resultado diario es el mismo se meta como se meta, pero el total del periodo
no: sirve para comparar ofertas de alquiler de distinta duración.

### Staff y mantenimiento

| Servicio | Cantidades | Coste al día | Happy |
|---|---|---|---|
| Limpieza (maid) | 1 · 2 · 3 · 5 | $5,000 · $10,000 · $15,000 · $25,000 | +50 · +75 · +85 · +100 |
| Mayordomo (butler) | 1 · 2 · 3 | $7,000 · $15,000 · $22,500 | +75 · +100 · +125 |
| Guardias (guard) | 1 · 2 · 3 · 5 · 10 | $15,000 · $30,000 · $45,000 · $75,000 · $150,000 | +100 · +150 · +200 · +300 · +500 |
| Médico | — | $25,000 | +25 |
| Piloto | — | $30,000 | +50 |

Los tramos son **cerrados**: no existen 4 guardias, se salta de 3 a 5. El mantenimiento base de
la isla es de **$100,000 al día**, así que el desglose siempre empieza por ahí; con todo el
staff al máximo sale lo que dice el wiki: `100.000 + 252.500 = 352.500` al día.

### Coste por happy

Cada servicio muestra su **coste por punto de happy** para comparar qué compensa más:

- en la lista del selector, cada tramo lleva su coste y su happy;
- debajo del selector aparece el ratio del tramo elegido (`$176 por happy`);
- médico y piloto lo llevan bajo su casilla (`$25,000/día · +25 happy · $1,000/happy`);
- el desglose tiene una columna **Por happy** con el ratio de cada fila.

```
coste por happy = coste del tramo ÷ happy del tramo
```

| Servicio | $/happy por tramo |
|---|---|
| Limpieza (maid) | 1 → $100 · 2 → $133 · 3 → $176 · 5 → $250 |
| Mayordomo (butler) | 1 → $93 · 2 → $150 · 3 → $180 |
| Guardias (guard) | 1 → $150 · 2 → $200 · 3 → $225 · 5 → $250 · 10 → $300 |
| Médico | $1,000 |
| Piloto | $600 |

Es el ratio **medio** del tramo (no el marginal de subir de uno a otro), con precios de tarifa:
no cambia aunque tengas la Lingerie 7★. El mejor valor absoluto es **1 mayordomo ($93)** y en
general los tramos bajos rinden mejor que los máximos (el último guardia sale a $300/happy).

### Happy de la isla

Como el número de **upgrades** de la isla no se sabe desde fuera, hay una casilla **«Happy base
de la isla»** (por defecto **2,000**) donde poner el valor que da la tuya: **2,000** sin
upgrades y **4,225** con todas. Se acepta de 0 a 4,225 y se ajusta al salir del campo.

Ese valor solo cambia la **felicidad total**, nunca el coste: el resumen muestra el dato
**Happy total** (`happy base + happy del staff`) y el desglose añade una fila para el happy base
y suma todo en el pie de la tabla.

### Fórmula

```
alquiler/día       = total del contrato ÷ días        (o el precio por día directamente)
mantenimiento/día  = upkeep base + Σ staff
coste diario total = alquiler/día + mantenimiento/día
periodo            = coste diario total × días
happy total        = happy base de la isla + Σ happy del staff
coste por happy    = coste del tramo ÷ happy del tramo
```

El alquiler se paga **por adelantado** (sale de golpe) y el mantenimiento se cobra **día a
día**, pero la app los suma en la misma tabla para que veas el coste real de tener la isla.

### Mantenimiento exento

Con la compañía **Lingerie 7★** no pagas mantenimiento ni sueldos del staff (la deuda anterior
sí se cobra). Si marcas la casilla, el mantenimiento pasa a **$0** pero el desglose sigue
mostrando cuánto costaría, tachado, para que sepas lo que te está ahorrando.

### Reparto de gastos con la pareja

Si compartes la isla con tu esposo/a, marca **«Calcular el reparto con mi pareja»** y la app
añade una tarjeta de **compensación del periodo**. Hay tres ajustes:

- **Quién paga el alquiler** — tú o tu pareja.
- **Quién paga el mantenimiento** — tú o tu pareja.
- **Tu parte de los gastos (%)** — por defecto **50 %**; se puede poner cualquier valor de 0 a
  100 (al salir del campo se ajusta al rango).

Con eso salen dos bloques: la tabla `Concepto / Tú / Mi pareja`, con lo que ha pagado cada uno y
la parte que le tocaría, y el **ajuste**, que es la compensación necesaria para quedar en paz.

```
gastos totales = alquiler del periodo + mantenimiento del periodo
pagado por ti   = (alquiler si lo pagas tú) + (mantenimiento si lo pagas tú)
tu parte justa  = gastos totales × tu %
ajuste          = pagado por ti − tu parte justa
```

- `ajuste > 0` → **tu pareja te debe** esa cantidad.
- `ajuste < 0` → **tú le debes** esa cantidad.
- `ajuste = 0` → estáis en paz.

Debajo aparece el equivalente **al día** del ajuste (útil si vais pagando sobre la marcha en vez
de a final de periodo) y la nota de que el alquiler es por adelantado mientras el mantenimiento
se cobra día a día, así que el ajuste deja las cuentas igualadas al cerrar el periodo.

Casos típicos: si uno paga el alquiler y el otro el mantenimiento, el ajuste es la diferencia
entre ambas facturas; si uno lo paga **todo**, el ajuste es exactamente la mitad (o el % de la
pareja) del gasto total. Con el reparto desactivado no se muestra nada y la pestaña funciona
como una calculadora normal.

### Compartir el cálculo

El botón **«Copiar enlace»**, debajo de los parámetros, copia al portapapeles una URL que lleva
todo el cálculo dentro del propio enlace:

```
https://loxley314.github.io/torn-cargo-assistant/?pi=eyJ2IjoxLCJtIjoidG90YWwiLCJyIjoi…#pi
```

- **Sin backend ni cuentas**: el estado viaja en el parámetro `?pi=` (JSON en base64url), así que
  el enlace funciona para cualquiera y no caduca nunca.
- **No toca tu configuración guardada**: quien abre el enlace ve el cálculo compartido en la
  pestaña PI con el aviso de que es un cálculo ajeno, pero su propio `localStorage` queda intacto.
  En cuanto cambia algo, el cálculo pasa a ser suyo y se guarda.
- **La URL no cambia** hasta que pulsas el botón; si el portapapeles está bloqueado por el
  navegador, el enlace aparece en un campo de texto seleccionado para copiarlo a mano.
- Se puede cambiar de pestaña sin perder el enlace (el `?pi=` se conserva), pero el enlace solo
  abre la calculadora de islas.
- El payload está versionado (`v: 1`): si un enlace viene corrupto o de una versión futura se
  ignora sin más y se carga la configuración propia.

### Datos

Del [wiki de Torn · Property](https://wiki.torn.com/wiki/Property): upkeep base de la isla
privada **$100,000/día**, alquiler máximo **100 días**, precios y happy del staff, happy base
**2,000** (normal) y **4,225** (con todas las upgrades), y el exento de Lingerie 7★. Todo está
en `pi.js` como constantes — si Torn cambia los precios, se tocan ahí en un momento.

## Datos

- **Stock y precios abroad: [YATA](https://yata.yt/api/)** (`/api/v1/travel/export/`). Sin API
  key. Rellena el artículo y el coste real de cada país (Hawaii → Shark Fin, item 1485,
  `$20,603`). Es **crowdsourced y cacheado**: se actualiza cuando algún cliente verificado
  publica una lectura, así que puede llevar unos minutos de retraso.
- **Vuelo y precios de venta: [Torn API](https://www.torn.com/preferences.php#tab=api)**,
  opcional. Lee tu `time_left` actual para decirte si vas a llegar a tiempo, el
  `value.market_price` de todos los artículos para ordenar el comparador, y el precio real más
  barato de cada mercado.
- **Cadencia de restock: [TornW3B](https://weav3r.dev/travel-stock)**, importable a mano (ver
  arriba). Su API no se puede consultar desde el navegador.

### Qué nivel de API key necesitas

Según la tabla oficial de *Access Levels*:

| Selección | Para qué | Nivel |
|---|---|---|
| `torn/items` → `value.market_price`, `value.sell_price` | precios de mercado y a tienda de todos los artículos | **Public** |
| `market/{id}/itemmarket` → `listings[].price`, `listings[].amount` | precio real más barato + unidades en venta | **Public** |
| `torn/cityshops` → `shops.<id>.items[].price`, `.stock.current` | a cuánto venden los shops de la ciudad | **Public** |
| `user/travel` → `time_left` | saber si llegas a tiempo al restock | **Minimal Access** |
| `user/inventory` | (no se usa) | Limited Access |

Notas de implementación, porque los nombres de los campos no coinciden con la documentación de
la comunidad: en **v2** el valor de mercado es **`value.market_price`** (no `market_value`), el
precio que te **paga** una tienda es **`value.sell_price`** (con el desglose en `value.shops`),
los listados del item market usan **`price`/`amount`** (no `cost`/`quantity`) y las city shops
exponen un array **`items[]`** (no `inventory`). El lector es tolerante: si no encuentra el
campo, prueba alternativas y, si tampoco, el aviso incluye las **claves que sí llegaron** para
poder ajustarlo sin tener que compartir la key.

Con una key **Public** (la que se genera por defecto) ya funcionan los precios; para el vuelo
hace falta **Minimal**. No hay nada hardcodeado: la key la pegas tú y se guarda en el
`localStorage` de tu navegador.

La API de Torn **no expone el stock de los shops abroad**, así que el restock siempre hay que
anclarlo a mano: no hay forma de automatizarlo.

Si pegas tu API key, usa la de **mínimo acceso** que necesites (no la de acceso completo) y no
la guardes en un ordenador compartido.

## Publicar en GitHub Pages

```bash
git init
git add index.html styles.css i18n.js app.js pi.js README.md
git commit -m "Torn Travel Planner"
git remote add origin https://github.com/<usuario>/<repo>.git
git push -u origin main
```

Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
