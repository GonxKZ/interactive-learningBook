# Cómo se dibuja `lab06/una-copia-por-tipo`

## Qué se ve

Una imprenta pequeña con tres operarios y el mismo encargo. Arriba, una tira de papel con las llamadas, una por renglón, como la hoja de pedidos. Debajo, lo que hace cada compilador con ella.

C++ y Rust tienen un **molde de linotipia** con un hueco en forma de `T`. Al llegar un tipo se mete su pieza en el hueco, se entinta y sale una página de código: la función con ese tipo, a escala, **un cuadrito por byte**. La de `int` es una tarjeta de doce cuadritos. La de los textos es una sábana de 302 que no cabe junto a las demás.

Java tiene una sola página, con el hueco ya tapado por `Comparable`, y no vuelve a imprimir. Lo que se mueve son los argumentos: cada número entra en una cajita antes de llegar a la página y al salir hay que abrirla.

Lo que tiene que quedarse en la cabeza: **unos repiten la página; el otro envuelve lo que entra**.

## De qué está hecha cada pieza

| Pieza del motor | Papel |
|---|---|
| `C/definicion` | El molde. En C++ y Rust tiene un hueco troquelado; en Java el hueco va tapado con un parche que dice `Comparable` |
| `C/archivo-N` | Una carpetilla de cartulina con su nombre en la pestaña. Dentro, los renglones con las llamadas |
| `C/uso-N` | Un renglón de la carpetilla. De él sale un hilo hasta la copia que usa |
| `cpp/archivo-N/TIPO` | Una página impresa, metida en su carpetilla. En el pie, el símbolo, como el número de registro |
| `rust/copias/TIPO` | La misma página, en un cajón común a todas las carpetillas |
| `java/maximo` | Una página única, sujeta con una chincheta |
| `C/programa` | El cuaderno cosido con las páginas que quedan |
| `C/cuentas` | La nota al margen: cuántas páginas y cuántos cuadritos |

## Qué se toca

- **Un renglón**: se tira de su hilo y se levanta la página a la que lleva.
- **Una página**: se abre y se leen las instrucciones, una por línea, con sus bytes al lado. Las dos de `int`, la de C++ y la de Rust, se pueden poner una encima de la otra al trasluz.
- **El símbolo**: se despliega en sus trozos, `_Z`, `6maximo`, `I`, `i`, `E`, y cada uno dice qué es.
- **La hoja de pedidos**, en la escena libre: se escribe otra llamada en la carpetilla que se quiera (`usar`).
- **La aguja de coser**: junta las carpetillas en un cuaderno (`enlazar`).

## Movimiento

- **Tipo nuevo**: la pieza entra en el molde, baja la prensa y la página cae en su sitio. Dura más cuanto más grande es la página.
- **Tipo repetido**: el hilo del renglón busca la página que ya estaba y se cose a ella. La prensa no se mueve.
- **Enlazar**: las carpetillas se abren, las páginas con el mismo símbolo se apilan y la pila se queda en una. Las que sobran se arrugan y caen al pie, donde se pueden contar.
- **Java**: el 7 entra en su cajita, la cajita va a la página, vuelve otra y se abre. Se ve en cada llamada, porque ese es el precio.
- Con movimiento reducido, cada paso cambia de golpe y las páginas nuevas llevan una esquina doblada.

## Medidas

**1.440 px, doble página.** Página útil de 620 × 760 px. La hoja de pedidos ocupa la franja de arriba, de 96 px. Debajo, tres columnas de 396 px, con 26 px de separación, que cruzan el lomo por el hueco entre la segunda y la tercera.

- Un cuadrito mide 6 px. Una página va a 32 bytes de ancho, 192 px. La de `int`, una fila; la de los textos en C++, diez filas, 60 px; la de Rust, seis filas, 36 px.
- Los siete tipos de C++ caben en 192 × 150 px con sus rótulos. Las siete páginas miden 380 bytes.
- El código de una copia abierta, a 15 px, ocupa como mucho 52 caracteres.

**320 px, una página.** Ancho útil, 288 px. Un compilador por hoja, y se pasa la hoja para ver el siguiente. Un índice de 44 px al pie lleva las tres en miniatura.

- Un cuadrito mide 8 px y la página va a 32 bytes, 256 px. La de los textos, diez filas, 80 px.
- Un renglón mide 44 px de alto. El símbolo largo de los textos no cabe: se corta con puntos y se lee entero al tocarlo.

**Comparación.** `cada-tipo-cuesta` pone las dos historias una al lado de la otra y con la misma escala: una fila de cuadritos frente a la sábana.

## Sin color y sin pantalla

- Las páginas que se tiran al enlazar llevan un aspa a lápiz.
- En papel se imprimen los pasos de `fotogramas`. En el último se ven a la vez las carpetillas y el cuaderno.
- El orden de lectura es definición, archivos, copias, programa y cuentas, el de `partes`.

## Qué necesita del motor de montajes

- Un hueco troquelado en el que encajen piezas distintas.
- Apilar varias hojas iguales y quedarse con una.
- El hilo cosido, el mismo de las otras mesas.
