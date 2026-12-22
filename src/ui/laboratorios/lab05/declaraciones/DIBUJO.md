# Cómo se dibuja `lab05/declaraciones`

## Qué se ve

Una tira de papel con la declaración impresa, y la tira está plegada. Plegada se lee en C: `int *(*f(int))[3];`. Desplegada se lee en español: «`f` es una función que recibe un `int` y devuelve un puntero…». Es el mismo papel. Cada capa de la declaración es una solapa, con sus signos por el haz y sus palabras por el envés, y el nombre es lo único que no se dobla.

De ahí sale toda la mesa. Leer es desplegar desde el nombre. Escribir es plegar hacia el nombre. Un paréntesis es una faja que abraza la tira: mientras está puesta, las solapas de fuera no se pueden levantar, y por eso cambia el orden. Las recetas populares son dos manos que intentan abrir la carta en otro orden, y se ve en qué solapa se atascan.

Todo es de papel porque nada de esto tiene cuerpo (`.equipo/DIRECCION.md`). Lo que avanza por la tira, el símbolo que se está leyendo, es la única cosa con luz.

## Las piezas y de qué están hechas

| Pieza del motor | Qué es en el dibujo |
|---|---|
| `simbolo-N` | Los caracteres impresos en el haz. Tienen el ancho exacto de su texto, contando los espacios, que se imprimen como papel en blanco |
| `nodo-N` de un sufijo (`[3]`, `(int)`) | Solapa con la bisagra a la derecha del nombre. Se abre hacia abajo |
| `nodo-N` de un prefijo (`*`, `&`, `S::*`) | Solapa con la bisagra a la izquierda. Se abre hacia abajo |
| `nodo-N` de un paréntesis que agrupa | Faja de papel de 6 px que rodea la tira por delante y por detrás. Se corta cuando lo de dentro está desplegado |
| `nodo-N` de un parámetro | Una tira más pequeña metida en el bolsillo de la solapa de su función. Se saca y se despliega igual: es otra declaración |
| `nodo-N` del tipo base | El canto izquierdo de la carta, de cartón, donde está pegado todo lo demás |
| `frase-N/trozo-M` | El envés de la solapa de su nodo |
| `tipo-N` | La carta sin el nombre: queda el hueco recortado, y con él el tipo escrito |
| `error-N` | El papel no pliega: la solapa se queda a 20 grados y el canto muestra por qué |

Las relaciones `forma-parte` y `dice` no llevan hilos ni flechas. El símbolo está impreso en su nodo, y las palabras están por detrás. Al señalar unas palabras, su solapa se dobla unos grados para enseñar los signos del otro lado, y al revés.

## Las cinco actividades

1. **`analizar`.** La tira entra por la izquierda, sin plegar, y una regla de lectura de un carácter de ancho avanza por ella. Cada símbolo que lee marca un pliegue. Los prefijos quedan marcados y levantados a medias, porque están pendientes. Los sufijos se pliegan en el acto. Al llegar a `aplica-prefijo` se pliega el que esperaba. Ver un `*` a medio levantar mientras se leen tres símbolos más es la explicación de `lo deja pendiente`.
2. **`leer`.** La carta está cerrada y el lector tira de las solapas. La que toca cede. La que no, se tensa y vuelve, y la faja que la sujeta se marca: es la frase del rechazo hecha con las manos. Con las recetas, tres cartas iguales, una debajo de otra, y cada una se abre en su orden. En la que se equivoca, la solapa se arranca y queda la rotura a la vista hasta el final.
3. **`escribir`.** Al revés: hay una tira de palabras en español y se pliega solapa a solapa. Al añadir un array detrás de un puntero, la faja aparece y abraza lo que ya había antes de que llegue la solapa nueva. Una capa imposible no tiene bisagra: se acerca, no encuentra dónde pegarse y vuelve a la mano.
4. **`quitar`.** La declaración está hecha de recortes sueltos, y el tipo es una sombra proyectada detrás. Se levanta un recorte y se mira la sombra. Si no cambia, lo quitado no era del tipo.
5. **`asignar`.** Una fila de cajones de cartón, uno por objeto, con el hilo que sale de cada puntero y entra en el siguiente. El `const` es un precinto pegado en un solo cajón. Se tira de cada uno: el precintado se mueve un milímetro y para.

## Qué se toca

- **Una solapa**: tirar de ella envía `elegir` con su `nodo-N`. Con teclado, Tab recorre las solapas del nombre hacia fuera e Intro tira. El rechazo se lee en la región viva.
- **Un símbolo**: antes de que pase la regla dice lo que puede llegar a hacer («puede hacer un puntero, multiplicar o ir a donde apunta otro»), y después, lo que ha hecho ahí. Con el dedo se toca su carácter; con teclado, las flechas recorren los símbolos dentro de la tira.
- **La regla de lectura**: se arrastra por la tira y recorre los pasos hacia delante y hacia atrás.
- **El texto**: en `libre` la tira se escribe. Al dejar de teclear se analiza, y si hay un error la parte buena se pliega igual y el resto se queda liso, con el mensaje debajo del carácter que falla.
- **El menú de capas** en `escribir`: seis solapas en blanco (`*`, `&`, `&&`, `[n]`, `(…)`, `S::*`), con lo que dicen por detrás. Las imposibles en ese momento se pueden coger: al fallar explican la regla.
- **Comparación A/B**: las dos cartas, una encima de otra, alineadas por el nombre. En `el-parentesis-que-lo-cambia-todo` se despliegan a la vez y a la segunda solapa ya miden distinto.

## El despiece

Al tocar la lámina impresa, la carta se levanta y se despliega sola una vez, del nombre hacia fuera, a una solapa por idea. En cada una se detiene y dice sus palabras. Al terminar, el papel entero está abierto y se lee la frase de un tirón. Los turnos del despiece son el campo `orden` de cada fragmento de la frase: 0 el nombre, 1 la capa pegada a él, y la base al final. No hay que escribirlos a mano.

## Medidas

El carácter es la unidad. Todas las declaraciones de las escenas caben en 58 caracteres por línea, y la más larga de una sola pieza es la de `signal`, con 48.

**1.440 px** (columna útil 1.200). Carácter de 24 × 56 px, letra de 40 px. `signal` ocupa 1.152 px. La solapa desplegada cuelga 72 px y lleva su texto en dos líneas de 17/24 px; si las palabras no caben en el ancho de sus signos, la solapa es más ancha que el hueco del que sale, como en una carta de verdad, y las vecinas bajan un escalón de 72 px. Con cuatro escalones, la figura mide 56 + 4 × 72 = 344 px. Las tres recetas, tres tiras de 24 × 40 px por carácter y 24 px de separación.

**320 px** (columna útil 288). Carácter de 16 × 40 px, letra de 26 px. Caben 18. Lo que no cabe está plegado en acordeón a los lados: 3 px por cada cuatro caracteres escondidos, con un canto visible. El nombre queda en el centro, y al abrir una solapa la tira se desliza para que la siguiente entre en la ventana. Como se lee del nombre hacia fuera, lo que hace falta ver está siempre junto. Encima, la declaración entera en letra de código normal de 15 px, partida en líneas, con el tramo visible subrayado. Las solapas desplegadas se apilan a todo el ancho, de 48 px de alto cada una. Las recetas se ven de una en una, con tres pestañas.

**Dedo.** Una solapa de un solo carácter mide 16 px a 320: su zona que se toca se amplía a 44 × 44 hacia el lado de fuera, que es de donde se tira.

## Movimiento

- Abrir una solapa: giro de 180 grados sobre su bisagra con resorte, 320 ms, y el papel se comba 4 grados a mitad de camino. La sombra pasa por encima de las vecinas.
- Cortar la faja: dos cortes de tijera en los dos paréntesis, los trozos caen 12 px y se quedan ahí.
- Un rechazo: 6 grados y vuelta, 180 ms. No tiembla y no se pone en rojo.
- Con movimiento reducido, las mismas posiciones sin el giro.

## Sin color, sin JavaScript y en papel

Los fotogramas de cada escena son dibujos completos: la carta en ese paso, con las solapas abiertas y sus palabras. El árbol se imprime además como lista anidada, que es también lo que lee el lector de pantalla. La solapa que toca lleva un canto doble, y la equivocada, la rotura. Ninguna de las dos cosas depende del color.

## Lo que hace falta del motor de láminas

`hoja` con pliegues, según `src/ui/motor/hojas.ts`: una solapa son dos caras con texto distinto. La faja es una `hoja` con cuatro pliegues. Los cajones de `asignar`, cinco `caja` de cartón. Como mucho hay 40 solapas en pantalla, en la declaración más larga que admite `libre` antes de pasar a la vista de lista (200 símbolos).
