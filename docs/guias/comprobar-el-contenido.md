# Comprobar el contenido

`pnpm contenido:comprobar` lee tu capítulo como lo leería alguien que ha empezado el libro por la primera página, y te dice dónde se quedaría sin seguirte: un término que usas antes de construirlo, un tema del plan que falta, una lámina que no existe ([ADR 0013](../adr/0013-lectura-sin-huecos.md)). Tarda unos segundos y basta con tener un capítulo escrito.

```sh
pnpm contenido:comprobar cache                    # un capítulo
pnpm contenido:comprobar contenido/v1/cache.mdx   # lo mismo, por su archivo
pnpm contenido:comprobar v2                       # un volumen
pnpm contenido:comprobar                          # el libro entero
```

Guarda en `.cache/contenido` lo que ha leído de cada capítulo, y la próxima vez solo vuelve a leer los que han cambiado. Borrar esa carpeta no pierde nada. Si tienes varias copias del proyecto a la vez, pueden compartirla: dile cuál es en `ESTRATOS_CACHE`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/sin-huecos-oscuro.svg">
  <img src="../diagramas/sin-huecos.svg" alt="Seis capítulos en fila, en el orden en que se leen. En el cuarto se explica qué es la TLB. Usarla en el segundo es un hueco y detiene la construcción. En el tercero se adelanta lo imprescindible en una frase, y vale para ese capítulo. En el quinto y en el sexto se usa sin más, porque ya está explicada." width="838">
</picture>

## Qué te dice

Divide lo que encuentra en cuatro partes, según quién tiene que hacer algo.

1. **Hilos sueltos.** Los atas tú. Cada uno lleva el archivo, la línea, lo que pasa y cómo se arregla. Con uno solo, la orden falla y la construcción del sitio se detiene.
2. **Por hacer en este capítulo.** Láminas, instrumentos y rayos X tuyos que ya están en el texto y cuyo archivo falta. Puedes entregar el texto sin ellos.
3. **Para que lo mires tú.** Términos que has escrito sin enlazar y que el libro explica más adelante. Son consejos, y nunca impiden entregar.
4. **Lo harán otros.** Términos, apartados, laboratorios y mesas de un laboratorio que nombras y que otra persona no ha escrito todavía. No tienes que tocar nada: el aviso desaparece cuando lleguen.

```text
contenido/v1/cache.mdx:3
  No existe el término «cahce»
  → Quizá querías escribir «cache»

Por hacer en este capítulo. No impide entregar el texto:
  contenido/v1/cache.mdx:40  Falta la lámina «lam-l1d», que es de este capítulo. Va en contenido/laminas/lam-l1d/lamina.ts

✗ 1 hilo suelto · 1 por hacer
```

Si un capítulo anterior al tuyo está sin escribir, sus términos cuentan como leídos. Escríbelos como si ya existiera.

## Términos

### Da por sabido «x» antes de construirlo

El capítulo que explica el término va después del tuyo. Si puedes contarlo sin él, mejor. Si no, adelanta lo imprescindible. El adelanto vale hasta el final del capítulo.

```mdx
Antes:   La <T id="tlb">TLB</T> lo impide.
Después: Lo impide la <T id="tlb" adelanto="una memoria diminuta que recuerda las últimas traducciones">TLB</T>.
```

Sale también si el término es tuyo y lo usas antes de definirlo. Entonces, sube el `<Define>`.

### Da por sabido «x», que ningún capítulo construye

Suele ser una errata, y la herramienta te propone el nombre bueno. Si es un término nuevo, añádelo a `terminos` en el plan del capítulo que lo vaya a construir.

```mdx
Antes:   <T id="direccion">dirección</T>
Después: <T id="direccion-de-memoria">dirección</T>
```

### «x» va sin enlazar y lo explica más adelante otro capítulo

Has escrito el término como una palabra corriente. Si el lector lo necesita ahí, adelántalo: el aviso trae la marca lista para copiar.

```mdx
Antes:   Cada proceso tiene su espacio de direcciones.
Después: Cada proceso tiene su <T id="espacio-de-direcciones" adelanto="las direcciones que puede usar, que son solo suyas">espacio de direcciones</T>.
```

A veces la frase coincide y no es el término: «esa línea no crea un tipo nuevo». Díselo en cualquier sitio del capítulo, con comas si son varios. El comentario no se publica.

```mdx
{/* sin enlazar: tipo nuevo, sin esperas */}
```

Solo busca términos de dos palabras o más, y no mira titulares, citas ni código. Los de una sola palabra («valor», «vista») se confunden con palabras corrientes, así que esos los miras tú.

### «x» no es el título de «y», que se llama «z»

Citas un capítulo por un título que no tiene. Suele pasar cuando le han cambiado el título después de que lo citaras: el enlace funciona, pero lleva a una página que se llama de otra manera.

```mdx
Antes:   Como viste en <C id="fallos-de-pagina">La página que no estaba</C>, …
Después: Como viste en <C id="fallos-de-pagina">Fallos que no son errores</C>, …
```

También puedes contar con tus palabras de qué va, en minúscula: «como viste al <C id="fallos-de-pagina">tocar una página por primera vez</C>».

Solo mira los enlaces que empiezan por mayúscula en mitad de una frase. Vale el título hasta sus dos puntos y vale el de un apartado de ese capítulo. Las siglas y los nombres propios, como «DMA» o «Meltdown», no cuentan.

### Adelanta «x», que el lector ya conoce

```mdx
Antes:   la <T id="pila" adelanto="el sitio de cada llamada">pila</T>
Después: la <T id="pila">pila</T>
```

### No construye «x», como prometía

El plan te encarga el término y en tu texto no hay ningún `<Define>` para él.

```mdx
Antes:   A esa copia la llamamos memoria caché.
Después: A esa copia la llamamos <Define id="cache">memoria caché</Define>.
```

### Define «x», que corresponde a otro capítulo

Cada término se construye una sola vez, en el capítulo que dice el plan. En los demás se enlaza.

```mdx
Antes:   La <Define id="pila">pila</Define> crece hacia abajo.
Después: La <T id="pila">pila</T> crece hacia abajo.
```

### Define «x», que ya estaba definido

Hay dos `<Define>` del mismo término en tu capítulo. Deja el primero y convierte el otro en `<T>`.

### Falta el término «x», que es de este capítulo

Lo defines en el texto y no has escrito su ficha. Va en `contenido/ontologia/<término>.ts`, y es lo que ve el lector cuando toca la palabra.

### El término «x» no dice su frontera

Falta un campo de la ficha: `necesidad`, `definicion` o `frontera`. La frontera cuenta dónde deja de valer el término.

```ts
// Antes
frontera: '',
// Después
frontera: 'En un microcontrolador sin memoria virtual, dos programas comparten las mismas direcciones.',
```

## Temas

### No desarrolla el tema «x»

El tema está en tu plan y ningún apartado lo reclama. Si lo cuentas, dilo justo debajo del titular.

```mdx
## Por qué la memoria se quedó atrás

<Desarrolla tema="muro-de-memoria" />
```

### Dice desarrollar «x», que no está en su plan

Casi siempre es una errata en el nombre del tema. Cópialo de `contenido/plan/`.

### Despacha el tema «x» en N palabras

Entre `<Desarrolla>` y el siguiente titular hay menos de 80 palabras. Las que están dentro de un titular o de un programa no cuentan. Si el tema se cuenta más abajo, mueve la marca hasta allí.

## Lo que promete el plan

### Promete … y no aparece en su texto

El plan dice que este capítulo enseña una lámina, un laboratorio, un mito, un hito o una obra, y en el texto no están. Ponlos donde toquen, aunque su archivo no exista: así pasan a «por hacer».

```mdx
<Lamina id="lam-jerarquia" />
<Mito n={6} />
El acierto cuesta cuatro ciclos <F id="13-paper-2007-drepper-cpumemory" en="§3.3" />.
```

Una obra que has leído y no necesitas citar va en `lecturas` y no en `fuentes`.

## Nombres que no existen

### No existe la lámina «x», el capítulo «x», la obra «x»…

Si se parece a otro nombre, te lo propone. Si es algo tuyo que tenía que venir con el texto (una disección, una ecuación, una secuencia o un ejemplo), te dice en qué archivo va.

### Todavía no existe «x»

Lo tiene que escribir otra persona. Sale en la última parte del informe y no tienes que hacer nada.

### «x» no tiene ningún apartado «y»

La dirección de un apartado sale de su titular, en minúsculas, con sus tildes y con guiones.

```mdx
Antes:   <C id="memoria" a="bytes-con-direccion" />
Después: <C id="memoria" a="bytes-con-dirección" />
```

### «x» no tiene ninguna pieza «y», ninguna escena que se llame «y» o ningún recorrido «y»

La lámina, el laboratorio o el instrumento existen, y esa parte no. Los nombres están en sus archivos.

### «x» no tiene ninguna mesa que se llame «y»

El laboratorio existe, y en su portada no hay ninguna mesa con ese nombre, ni hecha ni prevista. Casi siempre es una errata. Si la mesa está por hacer, quien lleva el laboratorio la añade a `previstas` en `src/domain/laboratorios/<laboratorio>/laboratorio.ts`, y desde ese momento tus escenas se esperan sin que fallen.

De una mesa prevista hay que escribir la escena con su mesa delante, `orden/libre`, porque todavía no se sabe qué escenas tiene.

### El ejemplo «x» no tiene medidas

Usas `<Medicion>` con un ejemplo que no mide nada. Escribe la clave `medicion` en su manifiesto y sube su `medidas.json`; en [la guía de los componentes](componentes/evidencia.md#medicion) está lo que lleva.

### La medición de «x» está pendiente

El ejemplo dice qué mide, pero en su carpeta falta `medidas.json`. La página deja su sitio y se puede construir. Al publicar es un error. Lo mismo ocurre con unos rayos X sin su `capas.json`.

### «x» es una copia de «y»

La biblioteca guarda algunas obras dos veces. Cita la original, que es la que tiene página.

```mdx
Antes:   <F id="09-2026-python-datamodel" en="§3.1" />
Después: <F id="08-guide-2026-python-datamodel" en="§3.1" />
```

## Componentes mal escritos

### `<X>` no dice «y», no admite «y» o espera otra cosa en «y»

Falta una propiedad, sobra o lleva un valor que no toca. La lista está en [la guía de componentes](componentes/README.md).

```mdx
Antes:   La norma lo prohíbe <F id="04-especificacion-2024-wg14-c23-n3220" />.
Después: La norma lo prohíbe <F id="04-especificacion-2024-wg14-c23-n3220" en="§6.5.1" />.
```

### `<X>` calcula «y» al ejecutarse y no se puede comprobar

```mdx
Antes:   <Mito n={2 * 3} />
Después: <Mito n={6} />
```

### `<X>` no es un componente del libro

El nombre lleva una errata o el componente no existe.

### El id «x» no sirve como dirección. Ya hay un ejercicio «x»

El identificador de un ejercicio o de una predicción acaba en la dirección de la página. Va en minúsculas, sin tildes, con cifras y guiones, y no se repite en el capítulo.

## Lo que detendría la página

La orden recorre el capítulo como lo dibuja la página y llama a las mismas funciones. Lo que rompería la construcción sale aquí, con las palabras que usaría ella y el componente delante.

### `<Predice>`: ninguna opción acierta, o aciertan dos

Una opción con `salida` acierta si ese texto aparece entero en lo que escribió el programa, por la salida normal o por la de errores. El mensaje enseña las dos cosas: qué esperaban las opciones y qué escribió el paso. Suele pasar cuando se vuelve a ejecutar el ejemplo y su salida cambia.

```text
contenido/v1/enteros.mdx:120
  <Predice id="vuelta">: ninguna opción acierta. Esperan «255», «256», y el paso «ejecutar» de «enteros/vuelta» escribió «0 ⏎ fin»
  → Se esperaba en una opción una salida copiada de lo que escribe el programa.
```

```mdx
Antes:   <Opcion salida="256">Da 256</Opcion>
Después: <Opcion salida="0">Da la vuelta y sale 0</Opcion>
```

Aciertan dos cuando la salida de una opción falsa está dentro de la buena, como «antiguo» en «antiguo,clave». Quítale `salida` a la falsa: sin ella, cuenta como falsa.

```mdx
Antes:   <Opcion salida="antiguo">La nota de antes</Opcion>
         <Opcion salida="antiguo,clave">La nota y la carta</Opcion>
Después: <Opcion>La nota de antes</Opcion>
         <Opcion salida="antiguo,clave">La nota y la carta</Opcion>
```

Una predicción lleva al menos dos opciones y una sola `<Respuesta>`. Dentro de una opción no caben enlaces, tampoco `<T>` ni `<F>`: toda ella es un botón.

### `<Codigo>` y `<Salida>`: no tiene «archivo», no tiene el paso «x», la región «x»…

El ejemplo existe y no tiene lo que le pides. El mensaje dice qué hay. Con `llamadas`, la lista de dentro explica cada una, en el mismo orden. Si el ejemplo ha cambiado y no se ha vuelto a ejecutar, pasa `pnpm ejemplos` y sube el resultado.

### `<Ejercicio>`: no tiene enunciado, no tiene `<Solucion>`, una `<Pista>` se ha quedado dentro del párrafo

Deja una línea en blanco antes y después de cada `<Pista>` y de la `<Solucion>`, o Markdown las mete en el párrafo de encima.

```mdx
Antes:   Cuenta los objetos.
         <Pista>Empieza por los que tienen nombre.</Pista>

Después: Cuenta los objetos.

         <Pista>Empieza por los que tienen nombre.</Pista>
```

### `<Comparativa>`: no tiene ninguna tabla, hay texto fuera de la tabla

Dentro va una tabla de Markdown y nada más.

### «x» no es una fórmula clara. La fórmula «x» no se puede dibujar

Unos dólares se han tomado por una fórmula, o KaTeX no la entiende. Escribe `\$` si es un precio o una variable de la terminal.

```mdx
Antes:   Las variables $HOME y $PATH.
Después: Las variables `$HOME` y `$PATH`.
```

### `<Desarrolla>`: no va justo debajo de un titular

Entre el titular del apartado y `<Desarrolla>` no puede haber texto.

## Titulares

### El capítulo tiene un titular de nivel 1

El título lo pone la página. Empieza con `##`.

### El titular «x» está dentro de…, lleva una fórmula, lleva una nota al pie o no tiene letras ni cifras

De cada titular sale la dirección de su apartado, y con eso saldría ilegible o no saldría. El mensaje dice qué mover.

### La dirección del titular «x» sería «ejemplo-…»

Las direcciones que empiezan por `ejemplo-`, `medicion-`, `prediccion-` y `ejercicio-` son de lo que va incrustado. Empieza el titular con otra palabra.

## Las láminas y las disecciones

### «pieza» no se relaciona con nada. No cuenta ningún recorrido

Una lámina explica qué es cada pieza, por qué existe, con qué se une y en qué orden mirarla. Añade a `relaciones` la que falte y a `recorridos` al menos uno, con dos pasos o más.

### Acercándose desde una lámina se vuelve a la misma

Una pieza abre una lámina que, de pieza en pieza, acaba abriendo la primera. Quita uno de los `abre`.

## El capítulo dentro del libro

### Desde este capítulo no se puede subir hacia la historia. Desde este capítulo no se puede bajar hacia la máquina

El lector puede seguir hacia arriba, por los problemas que obligaron a inventar cada cosa, o hacia abajo, hasta los bytes ([ADR 0015](../adr/0015-dos-sentidos-de-lectura.md)). Para subir hace falta un hito, un mito o una obra. Para bajar, un programa, una lámina o unos rayos X.

### Tiene texto pero no figura en el plan

El archivo no se llama como su capítulo en `contenido/plan/`.

### Este .mdx no es un capítulo

Los capítulos van en `contenido/v<volumen>/<nombre>.mdx`, sin más carpetas en medio.

### El MDX no se puede leer

Hay una marca sin cerrar o una llave suelta en esa línea. De ese capítulo no se dice nada más hasta que se pueda leer.

## Datos

Los archivos de `contenido/` se comprueban al cargarlos: `Falta «campo»`, `«campo» debería ser una lista`, `«campo» no admite «valor»`, `El id «x» no es el que dice el nombre de su archivo`. Si un archivo no se carga, ese es el único mensaje que verás de él.

## Para cerrar el libro

- `--publicar` convierte en error lo que está por hacer, lo que se espera de otros y los capítulos sin escribir. Hoy sale una lista muy larga.
- `--dependencias` escribe en JSON qué hay que haber leído antes de cada capítulo, término a término, y qué abre.
- `--raiz <carpeta>` comprueba el libro de otra carpeta.

En desarrollo, el servidor pasa la misma comprobación cada vez que guardas y la escribe en su consola, sin detener nada.

## Lo que no mira

No ve los términos de una sola palabra ni las siglas que escribes sin enlazar. Tampoco sabe si una cifra lleva su cita ni si lo que dices es verdad. Eso lo lees tú.

Si un aviso no tiene razón, cuéntalo con su línea. Se corrige la herramienta, y el texto se queda como está.
