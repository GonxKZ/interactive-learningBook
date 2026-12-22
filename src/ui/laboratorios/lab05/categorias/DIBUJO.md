# Cómo se dibuja `lab05/categorias`

## Qué se ve

Una mesa de aduana. La expresión llega como un paquete con otros paquetes dentro, y se abre desde el más pequeño. A cada uno se le hacen dos preguntas con dos sellos de caucho: uno lleva una huella dactilar (¿tiene identidad?) y el otro, una mano abierta (¿permite que lo vacíen?). Los sellos que lleva una etiqueta dicen lo que es, sin leer su nombre: solo huella, lvalue; huella y mano, xvalue; solo mano, prvalue.

La segunda actividad ocurre en el almacén que hay detrás. Los objetos de tipo `T` son cajas de cartón con una ficha de madera dentro, y la ficha lleva su número grabado. Copiar es sacar otra caja y otra ficha igual. Mover es pasar la ficha de una caja a otra. `std::move` es pegar en la caja una etiqueta con la mano abierta, y nada más: la ficha sigue donde estaba. Quien ha tenido la mesa delante no vuelve a decir que `std::move` mueve.

## Las piezas y de qué están hechas

| Pieza del motor | Qué es en el dibujo |
|---|---|
| `expresion` | El paquete entero, con la expresión impresa en la tapa |
| `nodo-N` | Un paquete dentro de otro, tan ancho como su texto. Al clasificarlo, los sellos caen sobre su etiqueta |
| `casilla-…` | Tres bandejas de madera con los dos sellos grabados en el canto. Al clasificar, una copia de la etiqueta cae en la suya |
| `decltype` | El albarán: el tipo impreso, con `&`, `&&` o nada al final, alineado con los sellos |
| `referencia-N` | Cuatro ganchos con su forma. El de `T&` no entra en una etiqueta con la mano; el de `T&&` no entra sin ella; los `const` llevan un cristal delante, por el que se mira y no se coge |
| `llamada` | De los ganchos que han entrado, el que se levanta |
| `objeto-N` | Una caja con su ficha. La variable lleva el nombre pintado; el temporal, un número a lápiz |
| `referencia-<nombre>` | Un cordel con una chapa en la punta, donde está escrito el nombre. Va atado a la caja |
| `linea-N` | Un renglón del programa, en la hoja que hay a la izquierda |
| `cuentas` | Dos contadores de rueda: copias y movimientos |

## Las dos actividades

1. **`clasificar`.** El paquete de fuera no se abre mientras quede uno dentro sin sellar: al tocarlo, se tensa la cuerda y se señala el que falta. Cada paso son dos sellos seguidos, con 120 ms entre uno y otro, y la etiqueta cae en su bandeja. Al sellar el último, sale el albarán y bajan los cuatro ganchos.
2. **`ejecutar`.** Las cajas nacen en una estantería, en el orden en que nacen los objetos. Los temporales nacen en una repisa inclinada, porque ahí no se queda nadie: al llegar al `;`, la repisa se vuelca. Cuando una referencia se liga a un temporal, el cordel lo sujeta y la caja se queda en la repisa volcada, colgando. En `cuanto-vive-el-temporal`, el cordel de la segunda historia no llega a la caja, sino a la mano que la señalaba, y la caja cae. Queda el cordel atado a un hueco.

## Qué se toca

- **Un paquete**: envía `elegir` con su `nodo-N`. Con teclado, Tab va de dentro hacia fuera.
- **Un gancho**: envía `elegir` con su `referencia-N`. El que no entra llega hasta la etiqueta, choca y vuelve.
- **La expresión y el programa** se escriben, en `libre` y en cualquier escena.
- **El modo de compilar**, un interruptor de tres posiciones con las opciones escritas: `-std=c++23`, la misma con `-fno-elide-constructors` y C++14 con ella. Al cambiarlo, la estantería se vacía y el programa vuelve a empezar.
- **Una caja**: se levanta la tapa y se ve la ficha, o el hueco si otro se la llevó. La caja vaciada sigue entera, y eso es lo que hay que ver.
- **Comparación A/B**: dos estanterías, una sobre otra, con los renglones alineados.

## El despiece

Al tocar la lámina impresa, los paquetes de la expresión se separan en vertical, el de fuera arriba y el más pequeño abajo, cada uno con sus dos sellos ya puestos, y las líneas de recorte quedan alineadas con el código. En `ejecutar`, las cajas se abren y las fichas salen un palmo: se ve de un vistazo cuántas cajas hubo y dónde acabó cada ficha.

## Medidas

**1.440 px** (columna útil 1.200). La expresión, en letra de 28 px y 17 px por carácter: caben 70. La más larga de las escenas, `veinte(…)`, tiene 150 y se parte en tres renglones por las comas. Cada nivel de paquete añade 10 px por arriba y por abajo. Bandejas de 380 × 120 px, tres en fila. Ganchos de 280 × 72 px, cuatro en fila. En `ejecutar`, la hoja del programa ocupa 360 px y la estantería, 800, con cajas de 128 × 112 px y seis por balda. La escena con más objetos, `el-objeto-que-nunca-se-copio` en C++14, usa una balda.

**320 px** (columna útil 288). La expresión, en 18 px y 11 px por carácter: 26 por renglón. Los paquetes se dibujan como corchetes a la izquierda, uno por nivel y 6 px cada uno, y el que toca se ve entero. Las bandejas, apiladas, de 288 × 56 px. Los ganchos, en dos filas de dos. En `ejecutar`, el renglón en curso va arriba y las cajas debajo, de 88 × 88 px y tres por balda. La comparación son dos pestañas.

**Dedo.** Un paquete de una letra mide 17 px: su zona que se toca se amplía a 44 × 44, hacia abajo si tiene vecinos.

## Movimiento

- Sellar: el sello baja 24 px en 90 ms y el papel cede 1 px. La huella y la mano nunca caen a la vez.
- Mover una ficha: arco de 260 ms de una caja a otra. La caja de la que sale se queda abierta.
- Copiar: la ficha nueva sale de debajo de la vieja, y las dos caben en la imagen al mismo tiempo.
- `std::move`: la etiqueta de la mano se pega en la caja. Nada más se mueve, y el paso dura lo mismo que los demás para que se note.
- Morir: la tapa se cierra y la caja se aplasta en 200 ms. Queda su huella en la balda.
- Con movimiento reducido, las mismas posiciones sin el recorrido.

## Sin color, sin JavaScript y en papel

Los sellos son dibujos distintos y no dependen del color. Los fotogramas de cada escena son la mesa en ese paso, con su frase. La expresión se imprime además como lista anidada, con el tipo y la categoría de cada trozo, que es lo que lee el lector de pantalla. Las cajas aplastadas se imprimen con contorno discontinuo.

## Lo que hace falta del motor de láminas

`caja` de cartón con tapa, `hoja` con sellos que se estampan y un cordel con dos extremos fijos. Como mucho hay 12 cajas a la vez en las escenas. El programa que escriba el lector puede crear más: a partir de 24 se pasa a la lista.
