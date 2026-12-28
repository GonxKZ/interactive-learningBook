# Código y salidas comprobados

`<Codigo>` enseña un trozo de un ejemplo que se ha compilado y ejecutado de verdad, y `<Salida>` lo que escribió al hacerlo. Ninguno de los dos admite texto escrito a mano: leen la evidencia del ejemplo (ADR 0008), y si falta, si está vieja o si se pide algo que no existe, la construcción se detiene con un mensaje que dice qué falta.

## `<Codigo>`

```mdx
<Codigo ejemplo="ambito-y-vida/generador" archivo="olvida.c" region="azar" resalta="2" />
```

| Propiedad | Qué es |
|---|---|
| `ejemplo` | `capitulo/nombre`, el de su carpeta en `ejemplos/` (guía de evidencia). |
| `archivo` | Uno de los archivos del manifiesto. |
| `region` | Opcional. Un trozo marcado en el archivo con `// region: nombre` y `// endregion`; las marcas no se ven. Sin región, el archivo entero. |
| `resalta` | Opcional. Líneas que se resaltan, contadas desde la primera del trozo: `"2"`, `"1-3, 5"`. |
| `llamadas` | Opcional. Una llamada numerada por línea: su número en el trozo o un texto que solo aparece en ella, `{[3, 'malloc(sizeof']}`. Su explicación va dentro, en una lista numerada con tantos puntos como llamadas. |
| `compara` | Opcional. Otro archivo del mismo ejemplo: se enseña este con lo que cambia respecto a aquel, línea a línea y palabra a palabra. La región, si se pide, se toma en los dos. No se combina con `resalta` ni con `llamadas`. |
| `sinDesenlace` | Opcional. El pie no dice qué pasa al ejecutar el programa. Hace falta cuando la pregunta está escrita en el texto o en una escena; si es un `<Predice>` o un `<Mito>` que viene después, no hay que ponerla. |

```mdx
<Codigo ejemplo="ambito-y-vida/generador" archivo="recuerda.c" compara="olvida.c" region="siguiente" />

<Codigo ejemplo="estructuras/lista" archivo="lista.c" region="anadir" llamadas={['malloc(sizeof', 'return nuevo']}>
  1. Pide memoria para un nodo. Puede no haberla, y por eso se comprueba en la línea siguiente.
  2. El nodo nuevo pasa a ser la cabeza: la lista crece por delante.
</Codigo>
```

Qué ve el lector:

- El nombre del archivo y qué líneas son, o respecto a qué archivo se compara.
- El código coloreado al construir, con sus números de línea reales. Las líneas largas no se parten: se desplazan dentro de su marco, que oscurece el borde mientras queda algo por ver, y el número de línea se queda quieto.
- Debajo, cada paso del manifiesto que nombra el archivo, con su orden exacta, las versiones de las herramientas, lo que se esperaba si no era que funcionase, y la fecha de la comprobación.
- Un botón para copiar el código tal como se enseña, sin números ni marcas.

Si más abajo en el capítulo hay un `<Predice>` o un `<Mito>` sobre ese ejemplo, el pie se queda con el archivo y la orden que lo compila, y no dice nada de lo que pasa. Cuenta la predicción que nombra el ejemplo y también la que solo lo enseña en su respuesta. Si la pregunta es qué dirá el compilador, tampoco se resaltan las líneas de las que se queja. El componente no puede callar lo que escribe el autor, así que mira que no conteste un comentario del código, el nombre de un ejecutable o la lista de `llamadas`.

Lo que detiene la construcción, entre otras cosas: un ejemplo o un archivo que no existe, una región que no existe o que está mal cerrada, una línea de `resalta` fuera del trozo, una llamada cuyo texto aparece en dos líneas o en ninguna, dos llamadas en la misma línea, una lista con distinto número de puntos que de llamadas, un resultado cuya huella no coincide con las fuentes.

El primer `<Codigo>` o `<Salida>` de cada ejemplo en una página lleva el ancla del ejemplo (`#ejemplo-nombre`); los demás, no.

## `<Salida>`

```mdx
<Salida ejemplo="ambito-y-vida/generador" paso="olvida" />
```

| Propiedad | Qué es |
|---|---|
| `ejemplo` | Como en `<Codigo>`. |
| `paso` | Opcional. El `id` de un paso del manifiesto; por omisión, el último. |

Qué ve el lector:

- El título del paso, la orden, cómo terminó (código de salida o señal), lo que se esperaba cuando no lo dice ya el final («No compila, a propósito», «AddressSanitizer encuentra el fallo»), las versiones y, si hay más de un error o aviso, cuántos.
- La salida estándar y la de errores, cada una con su nombre si escribieron las dos, o «No escribió nada».
- Lo que no va en columnas se parte al ancho de la hoja, y lo que pasa a la línea de abajo queda dos columnas más adentro que su texto. En el código que cita un compilador, más adentro que el código.
- Una tabla no se parte nunca. Si no cabe, primero se encogen los blancos comunes a todas sus filas. Si no basta, baja la letra, hasta 11 px. Y si tampoco, la hoja se dobla detrás de la última columna que cabe entera. Al tocar el doblez se abre en una hoja suelta, y en un teléfono de pie sale tumbada. Solo una tabla que ni así cabe se mueve de lado, dentro de su hoja.
- Todo eso es a la vista. En la página está lo que escribió el programa, con todos sus blancos y sus tabuladores, y es lo que se copia.
- Si la salida pasa de 24 líneas, cada error se pliega por separado con su gravedad, su lugar y su mensaje, y el primero queda abierto. Una salida larga sin errores enseña las 24 primeras líneas y pliega el resto.
- Cada lugar de nuestro código (`historial.c:12`) es un botón que abre encima las dos líneas de antes y de después. Si otro `<Codigo>` de la página enseña esa línea, la ventana lleva a ella.

Los diagnósticos se reconocen por su forma en GCC, Clang, rustc, javac, nvcc, Python, la JVM, el enlazador, AddressSanitizer, UndefinedBehaviorSanitizer, ThreadSanitizer, LeakSanitizer y Valgrind. Lo que no se reconoce se enseña igual, como texto.

Se toma por tabla lo que tiene al menos dos líneas con dos blancos seguidos, o un tabulador, entre palabra y palabra. Con ellas van las que encajan en sus huecos aunque separen con un solo espacio, como una cabecera. Quien decide es `src/ui/evidencia/salida/columnas.ts`; el resto lo hace la hoja de estilos con lo que mide la caja, sin JavaScript.

## `<Ejecucion>`

Un programa grabado con el depurador, para verlo funcionar por dentro. Tiene dos partes:

- **El listado entero**, desde la cabecera de la primera función por la que se pasa. Puede seguir en la página siguiente.
- **La lámina**: unos renglones con el código en curso, la memoria con cada dato en su sitio y al tamaño que ocupa, la frase de lo que acaba de pasar y el hilo de los pasos. Cabe en una página y no se parte.

```mdx
<Ejecucion id="ambito-y-vida/recursion" />

<Ejecucion id="estructuras/lista" desde={3} hasta={9} />
```

| Propiedad | Qué es |
|---|---|
| `id` | `capitulo/nombre`, el del ejemplo. Tiene que tener su `ejecucion.json` (`pnpm ejecuciones`). |
| `desde`, `hasta` | Opcionales. Primer y último instante que se enseñan, contados desde 1. Por omisión, todos. |

Qué puede hacer el lector:

- Tocar una línea la ejecuta: el programa avanza hasta la próxima vez que pasa por ella. Si ya no vuelve a pasar, va a la primera. Vale igual en el listado que en los renglones de la lámina. Si la lámina está en otra página, el libro va a ella.
- Tirar del hilo del pie lleva el programa adelante y atrás, también a medio paso.
- Tocar una casilla dice qué vale o a qué apunta, de qué tipo es, cuánto ocupa y qué línea lo escribió. Esa línea lleva a su paso.
- Tocar un trozo de la salida lleva a la línea que lo escribió.
- Tocar fuera, o la tecla Escape, posa otra vez el papel en la página.

Cómo se lee la memoria:

- Una hoja es una llamada, un bloque del montón o una zona de memoria fija. Cada fila son ocho bytes y cada casilla mide lo que ocupa su dato. Los bytes que no son de nadie llevan trama.
- La pila crece hacia arriba, hacia las direcciones más bajas. Las llamadas que no caben se cierran y enseñan solo el canto.
- Un puntero no enseña su dirección, que cambia en cada ejecución. Enseña un hilo hasta lo que señala. Si lo que señalaba ya no existe, el hilo es de puntos y acaba en un aro vacío.
- «?» es un dato en el que nadie ha escrito todavía.
- Si no cabe todo, en cada paso se abre lo que importa en él: donde se escribe y lo que señala la función en curso. Lo demás se cierra y se lee su nombre, y lo que nadie señala se queda de canto. En una página muy baja, la función en curso también se dobla por los datos que no toca.

El alto de la página depende de la ventana, y al construir no se conoce. Por eso la lámina se imprime para tres altos con la pila y el montón uno al lado del otro, y para otros tres con uno encima del otro (`mesas.ts`). Las que salen iguales se imprimen una vez, y la hoja de estilos enseña la que toca. Lo que sobra de la página se lo quedan los renglones de código, de uno a cinco.

La frase de cada paso la escribe `contar.ts` a partir de la grabación. No hay que redactarla, y no afirma de dónde sale un valor si la grabación no lo demuestra.

Sin JavaScript se ven el listado y la memoria en el primer instante, y la lista con todos los pasos contados. En papel, la lista sale siempre. Con movimiento reducido el papel no se levanta y cada paso aparece ya hecho.

## `<RayosX>`

El mismo código en todas las capas por las que pasa: el árbol del compilador, el código intermedio, el ensamblador, los bytes y lo que hace la máquina con ellos.

```mdx
<RayosX id="rx-mayor-sin-saltos" />

<RayosX id="rx-el-optimizador-esconde-la-carrera" capas={['x86-o0', 'x86-o2', 'norma']} />
```

| Propiedad | Qué es |
|---|---|
| `id` | El de su carpeta en `rayosx/`. Tiene que tener su `capas.json` (`pnpm rayosx`). |
| `capas` | Opcional. Las que se enseñan, por su `id` en el manifiesto o por su profundidad (`ensamblador`, `bytes`). Por omisión, todas. Salen siempre de la más cercana al código a la más honda, en cualquier orden que se escriban. |

Lo impreso es un corte: el código y, debajo, una hoja por capa con las líneas que salen de un solo trozo, unidas por un hilo. El trozo lo elige `elegirInicial` (`src/ui/evidencia/rayosx/tira.ts`): aquel del que más ha escrito el autor, en notas o en capas explicadas, y si empatan, el que llega a más capas. Escribe las notas sobre lo que quieres contar y la figura se abrirá por ahí.

Qué puede hacer el lector:

- Tocar un trozo subrayado del código, o una línea de cualquier capa, enciende en todas lo que sale de él. Las hojas se separan y la luz baja por el hilo.
- Tirar del nudo del pie pasa las hojas y deja leer cada capa entera, con lo que sale del trozo marcado. Una capa larga ocupa varias hojas. Tocar el nombre de una capa lleva a ella.
- Escape, o el principio del hilo, vuelve al corte.

Cómo se lee:

- El hilo entra en cada línea que sale del trozo. Si pasa de largo por una hoja, ninguna línea de esa capa dice que salga de ahí.
- Lo que ha escrito una herramienta va en letra de código, con la orden que lo generó. Lo que explica el autor va en prosa y en otro papel, con su categoría y su cita.
- De cada capa salen seis líneas como mucho en el corte. «Y 5 líneas más» lleva a la hoja que las tiene.

De dónde sale cada línea lo dice el compilador en su información de depuración, y no siempre lo dice todo. Una línea sin origen solo se ve en la capa entera.

Sin JavaScript están el corte y, debajo, cada capa entera plegada. En papel salen todas abiertas. Con movimiento reducido las hojas no se separan y el cambio es inmediato.
## `<Medicion>`

Lo que ha medido un programa, con todas sus medidas a la vista.

```mdx
<Medicion id="cache/de-16-en-16" />
```

`id` es el del ejemplo. Su manifiesto lleva la clave `medicion`, que dice qué paso mide, y en su carpeta está `medidas.json`, con cada repetición. Las palabras (la pregunta, la unidad, lo que puede engañar) se leen del manifiesto, y se pueden corregir sin volver a medir.

Qué se ve:

- Cada punto pequeño es una medida. La línea une las medianas. La barra ancha dice entre qué valores está la mediana de verdad, con al menos un 95 % de confianza; sale de contar repeticiones y no supone qué forma tienen los datos. Con menos de seis no hay barra, y se dice.
- El eje vertical empieza siempre en cero. En el horizontal, si cada valor es el doble que el anterior, las columnas van a la misma distancia y debajo se avisa.
- Al pie está la máquina, la frecuencia a la que iba, el compilador, la fecha y cuánto trabajo tenía encima. La frecuencia es `entorno.megahercios` en `medidas.json`; si falta, la figura dice que no se anotó.
- Tocar una columna separa sus medidas, de la menor a la mayor, y dice los números. Con el teclado, las flechas pasan de una a otra y Escape la cierra.
- Debajo se abren lo que puede estar engañando y la tabla con todas las medidas, en el orden en que se guardaron. En papel salen abiertas.

Una gráfica admite tres series. Con más no se distinguen: haz dos mediciones.

Antes de enseñarla se comprueba que `medidas.json` es de las fuentes de hoy y que cada repetición la escribió el paso que mide. Si algo no cuadra, la página no se construye. Si `medidas.json` todavía no existe, la página deja su sitio y `pnpm contenido:comprobar` lo da por hacer; con `--publicar` es un error.

## Colores

Los colores del código son los de los bloques de código del texto: la hoja de la página los define con los nombres de Shiki (`--astro-code-foreground`, `--astro-code-background`, `--astro-code-token-keyword`…) y estos componentes solo los leen, con una clase por variable. Lo que añaden ellos sale de los tokens:

- Una línea resaltada, o añadida al comparar, lleva una barra del acento en el margen y una capa que mezcla el acento tenue con el papel elevado. Esa mezcla aclara el fondo en el tema claro y no lo aclara más que el acento tenue en el oscuro, así que ninguna tinta del libro baja de 4,5:1 sobre ella: con el fondo del código en `--papel-hundido`, el peor caso en los ocho volúmenes y los dos temas es 5,14:1 para `--tinta-tenue`. La capa es traslúcida para que la sombra del borde siga viéndose encima.
- Lo que cambia dentro de una línea se subraya en el acento; lo quitado, se tacha. Sin fondo, para que valga con cualquier tinta.
- La línea a la que se llega desde una salida se recuadra.

## Lenguajes

El lenguaje sale de la extensión del archivo. Se colorean C, C++, CUDA, Rust, Java, Python, TypeScript, JavaScript, ensamblador (`.s`), LLVM IR (`.ll`), Bash, JSON y Make. CUDA no viene en Shiki: aquí es la gramática de C++ con una inyección que añade los calificadores (`__global__`…), las variables de cada hilo (`threadIdx`…), las funciones del dispositivo y la sintaxis `<<<…>>>`.

Lo que Shiki no conoce (PTX, SASS, volcados hexadecimales) se enseña sin colores antes que con colores inventados. Si un capítulo los necesita, se añade una gramática en `src/ui/evidencia/codigo/gramaticas.ts`, con pruebas sobre salidas reales.

## Sin JavaScript, con teclado y en papel

- Todo se ve y funciona sin JavaScript, salvo el botón de copiar, que entonces no aparece. Las ventanas de cada lugar y las hojas sueltas son `popover` del navegador y los pliegues, `details`. Sin JavaScript, la hoja suelta se abre con el botón del doblez, que está en sus dos primeras filas, y no sale tumbada.
- El marco del código y el de cada salida se alcanzan con el tabulador y se desplazan con las flechas. Los números de línea no se leen. Una llamada se lee como «Llamada 2»; una línea de una comparación, como «Línea añadida» o «Línea quitada»; las líneas resaltadas se nombran en el pie de la figura.
- Al imprimir, las líneas largas se parten, lo plegado se abre y las tablas salen sin doblar, con la letra que haga falta para que quepan.

## En la galería

`Codigo.muestra.astro` y `Salida.muestra.astro` usan la propiedad `evidencia` con los ejemplos reales de `pruebas/visores/`, generados con las herramientas de esta máquina por `node pruebas/visores/generar/ejemplos.ts`. En un capítulo no se usa: la evidencia la entrega la raíz de composición con `entregarEvidencia()`.
