# Componentes de un capítulo

Todo lo que puede usarse dentro de un `.mdx` sin importarlo. Cada componente valida lo que recibe al construir: un identificador que no existe detiene la construcción y dice dónde está.

Los componentes que enseñan algo leen sus datos de un archivo tipado. En el texto solo se escribe el identificador. Así el contenido se comprueba, se reutiliza y se conecta con el resto del libro.

## En línea

### `<Define id>`

Construye un concepto: es el punto exacto en el que se entiende por primera vez. Uno por término, en el capítulo responsable.

```mdx
A esa copia pequeña y cercana la llamamos <Define id="cache">memoria caché</Define>.
```

### `<T id>`

Usa un concepto ya construido. Abre su ficha de la ontología sin salir de la página. Se enlaza la primera vez que aparece en cada apartado, no todas.

```mdx
El procesador busca primero en la <T id="tlb">TLB</T>.
```

Si el concepto se construye más adelante, es obligatorio adelantar lo imprescindible:

```mdx
Lo impide la <T id="tlb" adelanto="una memoria diminuta que recuerda las últimas traducciones">TLB</T>.
```

### `<F id en>`

Cita una obra del catálogo por el lugar exacto. Se muestra como una llamada numerada que abre el cajón de fuentes.

```mdx
Leer esa variable es comportamiento indefinido <F id="wg21-n4950" en="§6.7.3" />.
```

### `<Epi c>`

Dice qué clase de verdad es una afirmación: `norma`, `implementacion`, `abi`, `observacion` o `ilustracion`. Rodea la frase a la que se aplica.

```mdx
<Epi c="abi">En System V, el primer argumento entero viaja en `rdi`.</Epi>
```

### `<C id a?>` y `<Hito id>`

Enlazan con otro capítulo, opcionalmente en un apartado, y con un momento de la historia.

```mdx
Lo desmontamos en <C id="v2-c06" a="#copia-en-escritura">copia en escritura</C>.
En <Hito id="ms-1962-atlas-virtual-memory">Mánchester, en 1962</Hito>, alguien decidió…
```

## De estructura

### `<Desarrolla tema>`

Va justo después de un titular y reclama un tema del plan. No se ve. Cada tema comprometido debe reclamarse al menos una vez.

### `<Nota titulo?>`

Ampliación en el margen. Se puede saltar sin perder el hilo.

## Para ver cómo funciona

### `<Lamina id pieza? recorrido?>`

Ilustración hecha de piezas que se exploran una a una. `pieza` abre la lámina con esa pieza elegida; `recorrido` la abre contando ese proceso. Cómo se dibuja: [`laminas.md`](laminas.md).

### `<Diseccion id>`

Una declaración, una instrucción o una fórmula desmontada símbolo a símbolo, con sus relaciones. Datos en `contenido/disecciones/<id>.ts`.

### `<Ejecucion id desde? hasta?>`

Un programa real que avanza y retrocede línea a línea, con su pila, su memoria dinámica y sus punteros tal como los vio el depurador.

### `<RayosX id capas?>`

Una construcción vista a ocho profundidades, de la fuente a los bytes. Al señalar un símbolo se ilumina todo lo que sale de él. `capas` limita las que se muestran.

### `<Laboratorio id escena?>` e `<Instrumento id escena?>`

Simulaciones que el lector controla. Un laboratorio es un sistema completo y se usa en varios capítulos; un instrumento pone en marcha un solo mecanismo. Cómo se construyen: [`laboratorios.md`](laboratorios.md).

### `<Secuencia id>`

Quién le dice qué a quién y cuándo: hilos, núcleos o máquinas. Datos en `contenido/secuencias/<id>.ts`.

### `<Bytes valor tipo orden? editable?>`

Un valor y su representación, bit a bit. `tipo`: `uint8`, `int8`, `uint16`, `int16`, `uint32`, `int32`, `uint64`, `int64`, `float16`, `bfloat16`, `float32`, `float64`, `utf8`, `utf16`. Con `editable`, el lector cambia el valor o cualquier bit y ve el otro lado.

### `<Ecuacion id>`

Una fórmula cuyos símbolos se explican, se leen en voz alta y se mueven. Datos en `contenido/ecuaciones/<id>.ts`.

### `<Cronologia hitos>`

Una línea temporal pequeña con los hitos indicados y lo que pasó entre ellos.

## Código y evidencia

### `<Codigo ejemplo archivo region? resalta?>` y `<Salida ejemplo paso?>`

Código de `ejemplos/` y lo que produjo al ejecutarlo. Las regiones se marcan en el código con comentarios `// region: nombre` y `// endregion`.

```mdx
<Codigo ejemplo="v2-c06/copia-en-escritura" archivo="main.c" region="hijo" />
<Salida ejemplo="v2-c06/copia-en-escritura" paso="ejecutar" />
```

Los bloques con tres acentos graves son solo para fragmentos que no se ejecutan por sí mismos: una regla gramatical, una orden de consola, una línea suelta.

### `<Medicion id>`

Gráfica de una medición propia con todas sus repeticiones, su entorno y sus amenazas.

### `<Comparativa titulo>`

Rodea una tabla de Markdown y la hace explorable: fijar columnas, resaltar diferencias, ordenar.

## Para aprender haciendo

### `<Predice pregunta>`, `<Opcion correcta?>` y `<Respuesta>`

El lector se compromete antes de ver la respuesta.

```mdx
<Predice pregunta="¿Cuántas páginas físicas copia `fork()` en un proceso de 1 GiB?">
  <Opcion>262.144</Opcion>
  <Opcion correcta>Ninguna de datos</Opcion>
  <Opcion>La mitad</Opcion>
  <Respuesta>Copia las tablas, no las páginas. Cada página se duplica cuando alguien escribe en ella.</Respuesta>
</Predice>
```

### `<Mito n>`

El reto completo de uno de los 21 mitos. Datos en `contenido/mitos/`.

### `<Ejercicio titulo tipo>`, `<Pista>` y `<Solucion>`

`tipo`: `lapiz`, `instrumento`, `codigo` o `diseno`.

## Texto dentro de los datos

Las fichas, relaciones, términos y mitos admiten un marcado mínimo: `` `código` ``, `*énfasis*`, `**fuerza**` y `[[linea-de-cache|las líneas]]` para enlazar con la ontología.
