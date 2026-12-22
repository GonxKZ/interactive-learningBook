# Cómo se dibuja `lab05/deduccion`

## Qué se ve

La mesa de un encuadernador que troquela cartón. El tipo del argumento es una tira de cartulina impresa, con una pestaña por cada capa: `const`, `char`, `*`. El parámetro de la plantilla es otra tira, de cartón gris, con las mismas pestañas troqueladas y un agujero recortado en el sitio de `T`. El molde se baja sobre la tira. Donde las pestañas coinciden, el cartón gris tapa la cartulina. Por el agujero asoma lo que falta por tapar, y eso es `T`.

Todo lo que enseña la mesa se ve en ese agujero. En `const T*` sobre `const char*` asoma `char`, porque el `const` lo tapa el cartón. En `T*` sobre el mismo tipo asoma `const char`. Nadie tiene que recordar la regla: basta con mirar qué queda sin tapar.

La segunda actividad es una tabla de nueve ventanas con tapa. Detrás de cada tapa se juntan dos tiras con sus `&`, y se ve cuáles se quedan.

## Las piezas y de qué están hechas

| Pieza del motor | Qué es en el dibujo |
|---|---|
| `linea` | El renglón de código, impreso en el borde de la mesa |
| `molde-C` | Una bandeja con todo lo de una plantilla. La cabecera lleva la declaración, y los agujeros se ven también ahí |
| `pareja-C-P` | Dos tiras enfrentadas: la gris arriba y la impresa debajo. Van sujetas por la izquierda con una bisagra de tela |
| `capa-C-P-K` | Una pestaña de cada tira. Coinciden si encajan los dientes del borde |
| `hueco-C-H` | Una caja pequeña con la letra grabada en el frente. Dentro van los recortes que asomaron por sus agujeros |
| `condicion-C-K` | Una plantilla de comprobación, como las de medir tornillos: el tipo pasa por la ranura o no pasa. Se abren unas dentro de otras |
| `funcion-C` | La declaración limpia, recién impresa, con los huecos rellenos y sin cartón |
| `llegada-C-I` | Una flecha del argumento a su parámetro ya escrito. Hasta que le toca, lleva el parámetro como está en la plantilla: con el tipo puesto daría la respuesta |
| `eleccion` | El sello que cae en la bandeja que se queda con la llamada. Si luego la función no se puede usar, porque está borrada o recibe por valor algo que no se copia, el sello se queda puesto y la bandeja se cierra con un precinto |
| `construccion` | En una clase, la caja montada. Sale de la bandeja elegida cuando ya se sabe su nombre |
| `tabla`, `casilla-F-C` | Un marco con nueve ventanas de tapa abatible |

## Las dos actividades

1. `encajar`. Antes de bajar el molde, a veces se recorta algo: el `&` del parámetro se dobla hacia atrás y queda a la vista por detrás, y el `const` de fuera de una copia se corta por la línea de puntos y cae en la mesa. Después el molde baja pestaña a pestaña, de fuera hacia dentro. Cuando llega al agujero, lo que asoma se imprime en un recorte que va a su caja. Si a una caja llegan dos recortes iguales, se apilan y se ve uno solo. Si son distintos, no se pueden apilar: quedan cruzados y la bandeja se para ahí.
2. `colapsar`. El lector levanta las tapas en el orden que quiera. En cada ventana hay dos tiras pegadas con sus signos. Un `&` es un gancho, y dos ganchos juntos son una hebilla que se cierra solo si las dos partes son `&&`. En cuanto una es `&`, queda un gancho.

## Qué se toca

- Una pareja: envía `elegir` con su `pareja-C-P`, y baja su siguiente pestaña. Se puede empezar por la segunda, y eso es parte de lo que se enseña: ninguna mira a las demás.
- Los hilos: `habla` va de una pareja a los huecos que nombra y se ve al tocarla antes de bajar nada; `dice` va de una pestaña al recorte que sale de ella; `necesita`, de una condición a los huecos por los que pregunta; `compite`, de una bandeja a las otras.
- Una caja de `T`: se abre y se ven los recortes, cada uno con el hilo que vuelve a la pestaña de la que salió.
- Una condición: se abre por dentro. La que falla se queda con el tipo atascado en la ranura.
- La cabecera y la línea se escriben, en `libre` y en cualquier escena. Mientras se escribe no se mueve nada; al salir del campo, las bandejas se montan otra vez.
- Una tapa de la tabla: `elegir` con su `casilla-F-C`. El tipo de debajo se cambia arriba a la izquierda.
- Comparación A/B: dos juegos de tiras, uno sobre otro, con los argumentos alineados. En `lo-que-auto-tira` el recorte de `const` cae en el primero y se queda en el agujero en el segundo.

## El despiece

Al tocar la lámina impresa, las dos tiras se separan en vertical y quedan paralelas, con líneas de recorte de cada pestaña a la suya. Los recortes suben a las cajas y la declaración ya rellena aparece encima de todo. Se lee de abajo arriba: el argumento, el molde, los recortes y la función. En una plantilla de clase, cada constructor y cada guía es un juego de tiras, y la que gana sale un palmo hacia delante.

## Medidas

**1.440 px** (columna útil 1.200). Letra de 24 px y 14,5 px por carácter en las tiras. La pareja más larga de las escenas, `R (*x)(const A&)` sobre `double (*)(const int&)`, tiene 23 caracteres: 334 px. Caben dos parejas en fila y una tercera pasa debajo. Las cajas de los huecos, de 160 × 56 px, en una columna de 200 a la derecha. Las bandejas de varias candidatas se apilan plegadas, con 44 px de cabecera, y solo la que está en marcha se abre. En `la-guia-que-falta` hay tres. Las condiciones de `que-comprueba-cada-requisito` son un árbol de cuatro niveles, con 24 px de sangrado por nivel.

**320 px** (columna útil 288). Letra de 16 px y 9,7 por carácter: 29 por renglón, así que ninguna tira de las escenas se parte. Una pareja debajo de otra. Las cajas, en fila encima de las parejas y fijas al desplazarse, porque son la respuesta. La tabla de nueve ventanas, de 88 × 64 px cada una. La comparación son dos pestañas.

**Dedo.** Una pestaña de un carácter mide 14,5 px: su zona que se toca llega a 44 × 44 y tapa la de dentro hasta que la de fuera ya ha encajado, que es cuando hace falta.

## Movimiento

- Bajar una pestaña: el cartón gira en la bisagra y baja 18 px en 160 ms. Al encajar, el borde se hunde 1 px.
- Chocar: baja lo mismo, se para a 6 px y vuelve a la mitad. Los dientes que no coinciden quedan enfrentados y a la vista.
- El recorte va del agujero a su caja en 240 ms, por un arco corto. La letra que lleva es la que se veía por el agujero, con el mismo tamaño.
- Cortar el `const` de fuera: 200 ms, y el trozo se queda en la mesa hasta el final, con un trazo a lápiz que dice de dónde salió.
- Con movimiento reducido, las mismas posiciones sin el recorrido.

## Sin color, sin JavaScript y en papel

El molde se distingue por la trama de cartón y por el agujero. Un choque se dibuja con los dientes enfrentados y una cruz. Los fotogramas de cada escena son la mesa en ese paso, con su frase. Debajo se imprime la lista de parejas con lo que dice cada una, que es lo que lee el lector de pantalla: «`const T*` sobre `const char*`: `T = char`».

## Lo que hace falta del motor de láminas

`hoja` con un recorte que deja ver lo de detrás, una bisagra en un borde, y `caja` sin tapa. Como mucho hay tres bandejas y ocho pestañas en las escenas. Lo que escriba el lector puede pasar de ahí: con más de seis candidatas o doce capas en una pareja se pinta la lista.
