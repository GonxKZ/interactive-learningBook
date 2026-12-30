# Componentes de un capítulo

Todo lo que se puede usar dentro de un `.mdx` sin importarlo. Los ejemplos de esta página se compilan en las pruebas (`pnpm pruebas:construccion`), así que se pueden copiar tal cual.

> **Qué se comprueba hoy.** La construcción se detiene con una fórmula mal escrita o con un enlace dentro, con unos dólares que no forman una fórmula clara, con una barra que parte la celda de una tabla, con una fórmula en un titular, con una marca sin cerrar en la pregunta de una predicción, con un capítulo fuera de su carpeta o guardado como `.md`, y con dos que se llaman igual. También con un identificador que no existe o una propiedad que falta: eso lo mira [`pnpm contenido:comprobar`](../comprobar-el-contenido.md), que puedes pasar mientras escribes.

Los componentes que enseñan algo leen sus datos de un archivo con tipos, y en el texto solo se escribe el identificador. Así el contenido se comprueba, se reutiliza y se conecta con el resto del libro.

## En línea

### `<Define id>`

Construye un concepto. Va en el punto exacto en el que se entiende por primera vez, una sola vez por término y en el capítulo responsable.

```mdx
A esa copia pequeña y cercana la llamamos <Define id="cache">memoria caché</Define>.
```

### `<T id>`

Usa un concepto ya construido y abre su ficha sin salir de la página. Se enlaza la primera vez que aparece en cada apartado.

```mdx
El procesador busca primero en la <T id="tlb">TLB</T>.
```

Si el concepto se construye más adelante, hay que adelantar lo imprescindible. El adelanto vale hasta el final del capítulo:

```mdx
Lo impide la <T id="tlb" adelanto="una memoria diminuta que recuerda las últimas traducciones">TLB</T>.
```

### `<F id en>`

Cita una obra del catálogo por el lugar exacto. Se ve como una llamada numerada que abre el cajón de fuentes.

```mdx
Leer esa variable es comportamiento indefinido <F id="07-spec-2023-wg21-cpp23-n4950" en="§6.7.3" />.
```

### `<Epi c>`

Dice qué clase de verdad es una afirmación: `norma`, `implementacion`, `abi`, `observacion` o `ilustracion`. Rodea la frase a la que se aplica, dentro de su párrafo.

```mdx
Los argumentos no siempre pasan por la pila. <Epi c="abi">En System V, el primero, si es entero, viaja en `rdi`.</Epi>
```

### `<C id a?>` y `<Hito id>`

Enlazan con otro capítulo, si se quiere en un apartado concreto, y con un momento de la historia. El identificador de un capítulo es su nombre; el número se calcula y lo añade el componente.

El de un apartado es su titular en minúsculas, con guiones en lugar de espacios, sin signos y con sus tildes: «Quién avisa, y cuándo» es `quién-avisa-y-cuándo`.

```mdx
Lo desmontamos en <C id="procesos" a="copia-en-escritura">copia en escritura</C>.
Los <Hito id="ms-1968-denning-working-set">conjuntos de trabajo de Denning</Hito> explicaron por qué.
```

## De estructura

### `<Desarrolla tema>`

Va justo después de un titular y reclama un tema del plan. No se ve. Desde ahí hasta el siguiente titular hacen falta al menos 80 palabras, y cada tema del plan tiene que reclamarse una vez como mínimo.

```mdx
## Quién copia la página, y cuándo

<Desarrolla tema="copia-en-escritura" />
```

### `<Nota titulo?>`

Una ampliación en el margen que se puede saltar sin perder el hilo.

```mdx
<Nota titulo="¿Y si no hay memoria?">

`fork` falla y devuelve −1. Nada de lo que había se pierde.

</Nota>
```

## Para ver cómo funciona

### `<Lamina id pieza? recorrido?>`

Una ilustración hecha de piezas que se exploran una a una. Con `pieza` se abre con esa pieza elegida; con `recorrido`, contando ese proceso. Qué tiene que llevar dentro lo explica el [ADR 0012](../../adr/0012-laminas-hechas-de-piezas.md).

```mdx
<Lamina id="lam-linea-de-cache" pieza="indice" />
```

### `<Diseccion id>`

Un programa corto, una declaración o una instrucción que se toca pieza a pieza: qué es cada trozo, por qué está, qué pasa si falta y con cuáles está unido. Los datos están en `contenido/disecciones/<id>.ts` y se escriben como dice [disecciones.md](disecciones.md).

```mdx
<Diseccion id="dis-static" />
```

### `<Ejecucion id desde? hasta?>`

Un programa real que avanza y retrocede línea a línea, con su pila, su memoria dinámica y sus punteros tal como los vio el depurador. `desde` y `hasta` son números de paso.

```mdx
<Ejecucion id="ambito-y-vida/recursion" desde={1} hasta={24} />
```

### `<RayosX id capas?>`

Una construcción vista a ocho profundidades, de la fuente a la máquina. Al señalar un símbolo se ilumina todo lo que sale de él. `capas` limita las que se muestran.

```mdx
<RayosX id="rx-nombre-desaparece" capas={['fuente', 'ensamblador', 'bytes']} />
```

### `<Laboratorio id escena?>` e `<Instrumento id escena?>`

Simulaciones que controla el lector. Un laboratorio es un sistema completo y se usa en varios capítulos. Un instrumento pone en marcha un solo mecanismo. Qué cumple cualquiera de los dos lo explica el [ADR 0006](../../adr/0006-contrato-de-laboratorio.md). Para hacer uno, empieza por [Cómo se hace un instrumento](instrumentos.md).

```mdx
<Laboratorio id="lab02" escena="canal/cargar-y-usar" />

<Instrumento id="ins-texto-y-tiempo" escena="dos-llamadas" />
```

### `<CajaDeParticulas titulo version? cuantas? pasos? seguida?>`

La caja de partículas del libro y, enfrente, dónde está cada byte de la que se sigue. El lector la mueve con una manivela, coge una partícula, le cambia un bit o cambia de versión. Todas sus propiedades están en [su guía](particulas.md#la-caja-que-se-ve).

```mdx
<CajaDeParticulas titulo="Sesenta y cuatro partículas, y los bytes de una" pasos={1} seguida={37} />
```

### `<TallerDeL programa abierta? hojas? conProgramas?>`

Un programa en L que el lector cambia, la caja con las partículas que mueve y, en la página de enfrente, lo que da cada trozo suyo en todas las etapas, de las fichas al código máquina. Ocupa un pliego y no cambia de tamaño. Todas sus propiedades están en [su guía](lenguaje-l.md#poner-el-taller-en-un-capítulo).

```mdx
<TallerDeL
  programa="cuadrado"
  abierta="llvm"
  hojas={['fichas', 'arbol', 'pila', 'llvm', 'procesador', 'navegador']}
/>
```

### `<Secuencia id>`

Quién le dice qué a quién y cuándo: hilos, núcleos o máquinas. Los datos están en `contenido/secuencias/<id>.ts`.

```mdx
<Secuencia id="sec-fallo-de-pagina" />
```

### `<Bytes valor|bytes tipo orden? editable?>`

Un valor y su representación, bit a bit. `tipo`: `uint8`, `int8`, `uint16`, `int16`, `uint32`, `int32`, `uint64`, `int64`, `float16`, `bfloat16`, `float32`, `float64`, `utf8`, `utf16`. Con `editable`, el lector cambia el valor o cualquier bit y ve el otro lado. Va en su propio párrafo.

Se dibuja como una tira de papel cuadriculado con una casilla por bit. Debajo van la dirección de cada byte en la memoria, la cuenta que devuelve el valor y, en coma flotante, los números de al lado. Los demás tipos que miden lo mismo asoman por el borde, y un entero se dobla por la mitad para ver qué queda al guardarlo en uno más pequeño.

- `valor` se escribe como en el libro (`"0,1"`, `"65 536"`) o como en C (`"1e-45"` y, en los enteros, `"0xdeadbeef"`). Los enteros de más de 2⁵³ van entre comillas: sin ellas ya llegan redondeados, y la construcción se detiene.
- `bytes`, en lugar de `valor`, pone los bytes de un texto en hexadecimal: `bytes="c0 ae"`. Sirve para empezar por unos que no forman ningún carácter, y la pieza dice por qué no lo forman.
- `orden` es `little` si no se dice nada, o `big`. En `utf8` no cambia nada.
- Un texto ocupa como mucho 16 bytes. Lo que no cabe en su tipo detiene la construcción.

```mdx
<Bytes valor={-2} tipo="int8" editable />
```

### `<Ecuacion id>`

Una fórmula con símbolos que se explican, se leen en voz alta y se mueven. Los datos están en `contenido/ecuaciones/<id>.ts`. Para una fórmula que solo se lee basta con escribirla entre dólares.

De cada símbolo sale una línea hasta su nombre. Al tocarlo se enciende en todas partes y se lee su `queEs`; al tirar de él, en la fórmula o en su tira, cambia su valor y se mueve el resultado. Cada tira lleva dibujada la curva del resultado en todo el recorrido de ese símbolo, y todas comparten la escala, así que se ve de cuál depende más.

- El `tex` de cada símbolo y el del resultado tienen que salir en la fórmula. Da igual escribir `t_i` o `t_{i}`, y el exponente no cuenta: en `V^2`, el símbolo es `V`. Si no sale, la construcción se detiene.
- `nombre` va escrito junto a la fórmula: dos o tres palabras. Lo demás, en `queEs`, que cabe en tres renglones.
- La flecha mueve un `paso` del símbolo, y al tirar se cae en el número más redondo que haya debajo del dedo. Lo que pida el capítulo («mueve el exponente de uno en uno») se tiene que poder poner con ese paso.
- `escala: 'logaritmica'` reparte la tira por órdenes de magnitud. Necesita un `minimo` mayor que cero. Las potencias de dos y las de diez atraen el dedo.
- La altura de las curvas es lineal. Si el resultado recorre muchos órdenes de magnitud, pon también `escala: 'logaritmica'` en `resultado`: se dibuja una raya por cada orden y debajo se dice.
- Una `unidad` que cambia con el número lleva las dos formas: `['página', 'páginas']`.
- Si las unidades esconden un factor (milisegundos por megabytes por segundo), los números solos no dan el resultado. Con `unidadesDentro: true`, cada valor lleva la suya en la línea con números. Lo comprueba `pruebas/editorial/linea-con-numeros.prueba.ts`, que hace esa cuenta en todas las fórmulas.
- Donde `calcular` devuelve `NaN` o infinito, la curva se corta. No hace falta evitarlo.

```mdx
<Ecuacion id="ec-amdahl" />

Un bloque de 64 bytes cabe en $2^6$, así que hacen falta seis bits para elegir un byte dentro de él.
```

Entre dólares solo va una fórmula, con cada dólar pegado a ella por dentro y sin una letra ni una cifra pegada por fuera: `$2^6$`. Dentro no hay palabras sueltas ni comillas; una palabra se escribe `\text{si}`. Los dólares de una orden o de un precio se escriben `\$HOME` o dentro del código, `` `$HOME` ``; si no, la construcción se detiene y dice en qué línea están. Las palabras con tilde o con eñe van dentro de `\text{}` (`\text{tamaño}`), y ni `¿`, ni `¡`, ni las comillas `« »` entran en una fórmula. En una tabla, la barra de una fórmula se escribe `\vert` (o `\mid`, si se lee «tal que») y la de un código, `\|`, porque una barra suelta parte la celda. Un titular no lleva fórmulas: su dirección y el índice la repetirían tres veces.

### `<Cronologia hitos>`

Una tira de tiempo plegada en la página, con los hitos indicados puestos a escala. Cada uno abre su ficha. Los hilos van de una causa a su efecto y salen solos del grafo de la historia, y las marcas distinguen cuándo se inventó algo, cuándo funcionó, cuándo se hizo norma y cuándo llegó a todo el mundo, si el hito tiene esas fechas. Al final va lo demás que pasó en esos años, por su nombre si es poco. Da igual el orden en que los escribas. Entre dos y ocho hitos cuentan una historia; con más, reparte.

```mdx
<Cronologia hitos={['ms-1968-denning-working-set', 'ms-1974-ritchie-thompson-unix']} />
```

## Código y evidencia

### `<Codigo ejemplo archivo region? resalta? sinDesenlace?>` y `<Salida ejemplo paso?>`

Código de `ejemplos/` y lo que produjo al ejecutarlo. Las regiones se marcan en el código con comentarios `// region: nombre` y `// endregion`.

```mdx
<Codigo ejemplo="procesos/copia-en-escritura" archivo="main.c" region="hijo" />
<Salida ejemplo="procesos/copia-en-escritura" paso="ejecutar" />
```

Los bloques con tres acentos graves son solo para fragmentos que no se ejecutan por sí mismos: una regla gramatical, una orden de consola, una línea suelta.

### `<Medicion id>`

Gráfica de una medición propia, con todas sus repeticiones, la máquina en la que se hizo y lo que podría estar falseándola. `id` es el del ejemplo cuyo programa mide.

```mdx
<Medicion id="memoria-cache/salto-de-linea" />
```

### `<Comparativa id? titulo>`

Rodea una tabla de Markdown y la hace explorable: fijar columnas, resaltar diferencias, ordenar.

```mdx
<Comparativa titulo="Quién decide cuándo acaba un objeto">

| Lenguaje | Quién lo decide                |
| -------- | ------------------------------ |
| C        | Quien llama a `free`           |
| C++      | El final del bloque, o `delete` |
| Java     | El recolector, cuando puede    |

</Comparativa>
```

Con `id`, la tabla se toca. Cada celda abre su papel, con la causa y, si hay algo que contar, cuándo pasa, qué viene después, qué pasaría sin ello, los casos raros y las celdas de las que depende o a las que afecta. El de la primera celda es el de la fila. Se escribe en `contenido/tablas/<id>.ts`, con el tipo `TablaExplicada`, y no hay que registrarlo. La construcción se detiene si una fila o una celda se queda sin explicar, si una fila no cuenta ningún caso o no lleva a ninguna otra, y si la explicación nombra algo que ya no está en la tabla.

```mdx
<Comparativa id="tab-tres-maneras-de-entrar" titulo="Las tres maneras de entrar en el núcleo">

| | Quién la provoca | Cuándo llega | Después |
|---|---|---|---|
| **Llamada al sistema** | El programa, a propósito | Al ejecutar `syscall` o `ecall` | Sigue en la instrucción siguiente, con una respuesta |
| **Excepción** | Una instrucción del programa que el procesador no puede acabar | Al ejecutar esa instrucción | Si el núcleo lo arregla, se repite la instrucción. Si no, el programa suele morir |
| **Interrupción** | Un dispositivo o el reloj | Entre dos instrucciones cualesquiera | Sigue donde estaba, sin enterarse |

</Comparativa>
```

## Para aprender haciendo

### `<Predice id pregunta ejemplo? paso?>`, `<Opcion correcta? salida?>` y `<Respuesta>`

El lector apuesta antes de ver la respuesta. `id` es único en el capítulo: con él se recuerda lo que contestó. Al imprimir sale siempre la respuesta, a diferencia de la solución de un ejercicio, porque el texto que sigue cuenta con ella. La pregunta admite las mismas marcas que los datos, que se explican al final.

Cuando la pregunta trata de lo que hace un programa, la respuesta la da el programa. Acierta la opción cuya `salida` aparece en el resultado guardado de ese paso:

```mdx
<Predice
  id="dos-intentos"
  pregunta="¿Qué imprime el cajero?"
  ejemplo="ambito-y-vida/dos-archivos"
  paso="ejecutar"
>
  <Opcion salida="intentos 98">saldo 70, intentos 98</Opcion>
  <Opcion salida="intentos 99">saldo 70, intentos 99</Opcion>
  <Respuesta>El intento se descuenta, pero del otro `intentos`.</Respuesta>
</Predice>
```

Si no hay un programa detrás, la buena se marca con `correcta`:

```mdx
<Predice id="paginas-copiadas" pregunta="¿Cuántas páginas físicas copia `fork()` en un proceso de 1 GiB?">
  <Opcion>262.144</Opcion>
  <Opcion correcta>Ninguna de datos</Opcion>
  <Opcion>La mitad</Opcion>
  <Respuesta>Copia las tablas. Cada página se duplica cuando alguien escribe en ella.</Respuesta>
</Predice>
```

### `<Mito n>`

El reto completo de uno de los 21 mitos. Los datos están en `contenido/mitos/`. La creencia va en una tira de papel, y se rasga cuando el lector apuesta. Antes de apostar se ve entero el programa que la desmiente: si su ejemplo tiene varios archivos, el mito dice cuál en `contraejemplo.archivo`, y sin él la construcción se detiene. Acierta la opción que describe lo que hizo de verdad ese programa: si no la describe ninguna, o la describen dos, también se detiene. Escribe la creencia como se oye y en una sola frase, porque se rasga entre dos de sus palabras. Cada mito tiene además su página, en `/mitos/6/`, y sale con los demás en `/mitos/`.

```mdx
<Mito n={6} />
```

### `<Ejercicio id titulo tipo>`, `<Pista>` y `<Solucion>`

`tipo`: `lapiz`, `instrumento`, `codigo` o `diseno`. `id` es único en el capítulo. Deja una línea en blanco alrededor de cada bloque: sin ella, MDX mete unos dentro de otros y el resultado no es HTML válido.

Primero va el enunciado, después las pistas que hagan falta y al final una sola solución. Ordena las pistas de la más vaga a la más concreta: cada una va impresa bajo su solapa de papel, con su número, y la solución bajo otra. Lo de debajo ocupa su sitio desde el principio, así que levantar una solapa no mueve la página; una solución larga se parte sola entre dos páginas por donde acaba un párrafo. Debajo del enunciado hay unos renglones para que el lector escriba su respuesta, y con la solución a la vista marca si le había salido. Las dos cosas se guardan en su navegador con el `id`: si lo cambias, se pierden. Al imprimir salen solo las que el lector tenga abiertas, para que la solución no se lea debajo de la pregunta.

```mdx
<Ejercicio id="cuantas-copias" titulo="¿Cuántas copias hacen falta?" tipo="lapiz">

Un proceso con 1000 páginas llama a `fork`, y el hijo escribe en diez. ¿Cuántas páginas físicas hay al final?

<Pista>

Las que nadie ha tocado se siguen compartiendo.

</Pista>

<Solucion>

1.010. Las mil del principio y las diez que se duplicaron al escribir el hijo en ellas.

</Solucion>

</Ejercicio>
```

## Texto dentro de los datos

Las fichas, relaciones, términos y mitos admiten un marcado mínimo: `` `código` ``, `*énfasis*`, `**fuerza**` y `[[linea-de-cache|las líneas]]` para enlazar con la ontología. Los vínculos `presupone` y `es-un` de un término dicen también en qué estrato del glosario va: cada palabra descansa sobre las que declara así. Para escribir una de esas marcas tal cual se le pone delante una barra invertida.

Los textos que van en un atributo (`titulo`, `pregunta`, `adelanto`) no pasan por Markdown, pero entienden esas mismas marcas: `` titulo="Al `recibir` le falta algo" `` sale con su código. El lugar de una cita, `en`, también; como se copia de la obra, un corchete o un asterisco sueltos se quedan como están.
