# Componentes de un capítulo

Todo lo que se puede usar dentro de un `.mdx` sin importarlo. Cada componente comprueba lo que recibe al construir: si un identificador no existe, la construcción se detiene y dice en qué archivo y en qué línea está.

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

Dice qué clase de verdad es una afirmación: `norma`, `implementacion`, `abi`, `observacion` o `ilustracion`. Rodea la frase a la que se aplica.

```mdx
<Epi c="abi">En System V, el primer argumento entero viaja en `rdi`.</Epi>
```

### `<C id a?>` y `<Hito id>`

Enlazan con otro capítulo, si se quiere en un apartado concreto, y con un momento de la historia. El identificador de un capítulo es su nombre; el número se calcula y lo añade el componente.

```mdx
Lo desmontamos en <C id="procesos" a="copia-en-escritura">copia en escritura</C>.
En <Hito id="ms-1962-atlas-virtual-memory">Mánchester, en 1962</Hito>, alguien decidió…
```

## De estructura

### `<Desarrolla tema>`

Va justo después de un titular y reclama un tema del plan. No se ve. Desde ahí hasta el siguiente titular hacen falta al menos 80 palabras, y cada tema del plan tiene que reclamarse una vez como mínimo.

### `<Nota titulo?>`

Una ampliación en el margen que se puede saltar sin perder el hilo.

## Para ver cómo funciona

### `<Lamina id pieza? recorrido?>`

Una ilustración hecha de piezas que se exploran una a una. Con `pieza` se abre con esa pieza elegida; con `recorrido`, contando ese proceso. Cómo se dibuja: [`laminas.md`](laminas.md).

### `<Diseccion id>`

Una declaración, una instrucción o una fórmula desmontada símbolo a símbolo, con sus relaciones. Los datos están en `contenido/disecciones/<id>.ts`.

### `<Ejecucion id desde? hasta?>`

Un programa real que avanza y retrocede línea a línea, con su pila, su memoria dinámica y sus punteros tal como los vio el depurador.

### `<RayosX id capas?>`

Una construcción vista a ocho profundidades, de la fuente a la máquina. Al señalar un símbolo se ilumina todo lo que sale de él. `capas` limita las que se muestran.

### `<Laboratorio id escena?>` e `<Instrumento id escena?>`

Simulaciones que controla el lector. Un laboratorio es un sistema completo y se usa en varios capítulos. Un instrumento pone en marcha un solo mecanismo. Cómo se construyen: [`laboratorios.md`](laboratorios.md).

### `<Secuencia id>`

Quién le dice qué a quién y cuándo: hilos, núcleos o máquinas. Los datos están en `contenido/secuencias/<id>.ts`.

### `<Bytes valor tipo orden? editable?>`

Un valor y su representación, bit a bit. `tipo`: `uint8`, `int8`, `uint16`, `int16`, `uint32`, `int32`, `uint64`, `int64`, `float16`, `bfloat16`, `float32`, `float64`, `utf8`, `utf16`. Con `editable`, el lector cambia el valor o cualquier bit y ve el otro lado.

### `<Ecuacion id>`

Una fórmula con símbolos que se explican, se leen en voz alta y se mueven. Los datos están en `contenido/ecuaciones/<id>.ts`.

### `<Cronologia hitos>`

Una línea temporal pequeña con los hitos indicados y lo que pasó entre ellos.

## Código y evidencia

### `<Codigo ejemplo archivo region? resalta?>` y `<Salida ejemplo paso?>`

Código de `ejemplos/` y lo que produjo al ejecutarlo. Las regiones se marcan en el código con comentarios `// region: nombre` y `// endregion`.

```mdx
<Codigo ejemplo="procesos/copia-en-escritura" archivo="main.c" region="hijo" />
<Salida ejemplo="procesos/copia-en-escritura" paso="ejecutar" />
```

Los bloques con tres acentos graves son solo para fragmentos que no se ejecutan por sí mismos: una regla gramatical, una orden de consola, una línea suelta.

### `<Medicion id>`

Gráfica de una medición propia, con todas sus repeticiones, la máquina en la que se hizo y lo que podría estar falseándola. `id` es el del ejemplo cuyo programa mide: `memoria-cache/salto-de-linea`.

### `<Comparativa titulo>`

Rodea una tabla de Markdown y la hace explorable: fijar columnas, resaltar diferencias, ordenar.

## Para aprender haciendo

### `<Predice id pregunta ejemplo? paso?>`, `<Opcion correcta? salida?>` y `<Respuesta>`

El lector apuesta antes de ver la respuesta. `id` es único en el capítulo: con él se recuerda lo que contestó.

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

El reto completo de uno de los 21 mitos. Los datos están en `contenido/mitos/`.

### `<Ejercicio id titulo tipo>`, `<Pista>` y `<Solucion>`

`tipo`: `lapiz`, `instrumento`, `codigo` o `diseno`. `id` es único en el capítulo.

## Texto dentro de los datos

Las fichas, relaciones, términos y mitos admiten un marcado mínimo: `` `código` ``, `*énfasis*`, `**fuerza**` y `[[linea-de-cache|las líneas]]` para enlazar con la ontología. Para escribir una de esas marcas tal cual se le pone delante una barra invertida.
