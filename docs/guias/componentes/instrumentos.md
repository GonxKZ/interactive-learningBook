# Cómo se hace un instrumento

Un instrumento es una simulación pequeña que vive dentro de un capítulo. El lector la hace avanzar paso a paso y toca cada pieza para preguntarle qué es. Lo que enseña lo calcula un motor que se ha comparado con el sistema real.

Un instrumento y una mesa de laboratorio son lo mismo por dentro: una `Mesa`, con su ficha, su motor y sus escenas. Por eso el contrato se explica una sola vez, en [Laboratorios e instrumentos](laboratorios.md). Aquí está lo demás: qué se pone en cada archivo, cómo se dibuja, cómo se prueba, cómo se cita y en qué nos equivocamos todos. El ejemplo es `ins-texto-y-tiempo`, el primero que se hizo: un programa con sus líneas hacia abajo y el tiempo hacia la derecha.

## Qué va en cada sitio

Son cuatro partes, y cada una se prueba sin las otras.

| Parte | Dónde | Sabe | No sabe |
|---|---|---|---|
| **Motor** | `src/domain/instrumentos/ins-texto-y-tiempo/` | Qué ocurre en cada paso y por qué | Que alguien lo va a dibujar |
| **Geometría** | `src/ui/instrumentos/ins-texto-y-tiempo/geometria.ts` | En qué fila y en qué columna va cada cosa | De qué color es, ni cuántos píxeles mide |
| **Dibujo** | `…/Vista.tsx` | Qué elemento dibuja cada pieza | Calcular nada del modelo |
| **Estilo** | `…/vista.css` | Trazos, colores, tamaños y qué cambia con el ancho | Qué significa lo que pinta |

Para saber si algo va en el motor o en el dibujo, hazte esta pregunta: **¿lo tendría que oír quien no ve la pantalla?** Si la respuesta es sí, es del motor. Que una dirección lleva a un sitio donde ya no hay nada lo dice el motor en `examinar`. Que esa flecha se pinte discontinua lo decide la hoja de estilos.

## Los archivos del motor

Solo importan del dominio. Ni navegador, ni `Date`, ni `Math.random`.

| Archivo | Qué hace en el visor de texto y tiempo |
|---|---|
| `programa.ts` | La estructura de lo que se simula: aquí, un programa pequeño de C o de C++. El texto que se lee y lo que se ejecuta salen de ella, y así no pueden decir cosas distintas |
| `texto.ts` | Escribe el programa como lo ve el lector y apunta en qué línea cae cada cosa |
| `analisis.ts` | Lo que se sabe sin ejecutar: dónde se ve cada nombre, qué no compila y por qué |
| `maquina.ts` | La ejecución, paso a paso, con estados que no se modifican |
| `piezas.ts`, `rotulos.ts` | Qué contesta cada cosa que se puede señalar y cómo se llama |
| `sucesos.ts` | La frase con la que se cuenta cada paso |
| `motor.ts` | El contrato: junta lo anterior en `iniciar`, `reducir`, `siguiente`, `alternativas`, `examinar` y `narrar` |
| `escenas.ts`, `ficha.ts` | Las situaciones que cita el capítulo, y qué representa el modelo y qué deja fuera |
| `instrumento.ts` | `export default registrar(mesa)`. Con ese nombre y en esa carpeta, el libro lo encuentra solo |

Un instrumento más sencillo cabe en tres: `motor.ts`, `escenas.ts` e `instrumento.ts`. Separa una parte cuando quieras probarla sin las demás o cuando haga dos cosas. El largo no decide: `maquina.ts` pasa de mil líneas y hace una sola, ejecutar.

## El orden que funciona

1. **Lee el capítulo entero.** Apunta qué tiene que ver el lector en cada escena que se cita, y qué pregunta contesta.
2. **Ejecuta los casos en el sistema real** antes de programar nada, y guarda la salida con la orden y la versión.
3. **Escribe el motor con las pruebas delante.** Lo que esperan las pruebas sale del paso 2.
4. **Compáralo con el sistema real en cuanto ejecute algo.** Treinta casos al azar enseñan más que una tarde de revisión.
5. **Escribe las escenas** y pasa el arnés: `pnpm pruebas pruebas/laboratorio`.
6. **Cuenta la escena en voz alta** leyendo solo lo que dice `narrar`. Si no se entiende sin el dibujo, la frase está mal.
7. **Haz la geometría**, con sus pruebas, y después el dibujo.
8. **Míralo**: a 320 píxeles, en una página, oscuro, en papel y a medio paso.

## La geometría

Una función pura que recibe un estado y dice dónde va cada cosa, en unidades del modelo:

```ts
export interface Barra {
  readonly objeto: Objeto;
  /** Fila, contando desde 1. */
  readonly carril: number;
  /** En columnas: 4,5 es la mitad del paso 4. */
  readonly sitio: Trozo;
  readonly vida: Trozo | null;
}
```

Sin píxeles, el mismo plano vale en un teléfono, en una página y en papel, y se puede exigir en una prueba lo que en una captura habría que buscar con los ojos: que dos barras no se pisen nunca, que nada cambie de fila al avanzar, que el dibujo mida lo mismo en el primer paso que en el último.

Lo último es obligatorio. La lámina ocupa un trozo de una página, y si creciera empujaría el texto. Si el alto depende de lo que ocurra, míralo antes de empezar: el visor ejecuta el programa entero una vez para saber cuántas filas necesitará y las reserva todas desde el paso 0.

## El dibujo

`Vista.tsx` exporta por defecto `registrarVista(mesa, dibujo)`. La vista es una función de sus propiedades: con el mismo estado dibuja lo mismo. Se ejecuta también al construir el libro, sin navegador, y de ahí salen los fotogramas del papel.

Lo que es una pieza se dice con `pieza(id)`:

```tsx
<span className="tyt__barra" style={…} {...pieza(`objeto-${objeto.id}`)}>
```

Con eso ya se puede tocar, señalar y recorrer con el teclado, se lee en voz alta y abre su nota. No escribas ningún `onClick` para enseñar información.

### Lo que se mueve

Hay tres clases de movimiento, y ninguna la programa la vista. Todas van hacia delante, hacia atrás y al ritmo del dedo que tira del tiempo.

- **Una pieza cambia de sitio.** Dibújala en el nuevo con el mismo identificador. El banco ve dónde estaba y la lleva.
- **Un dato va de una pieza a otra.** Dilo en `viajes`, y marca con `data-valor` el texto que cambia al llegar:

  ```ts
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'guarda' ? [{ desde: 'linea-5', hacia: 'objeto-1', que: suceso.valor }] : [],
    ),
  ```

- **Algo crece.** La hoja de estilos tiene en `--paso` el punto exacto de la historia, con decimales. Así se alargan las barras del visor:

  ```css
  inline-size: calc(100% * clamp(0, var(--paso) + 1 - var(--en), var(--dura)) / var(--w));
  ```

  Lo que aparece poco a poco recuerda el paso en que nació, no el de ahora. Si lleva el de ahora, se borra y vuelve a salir en cada paso.

`--paso` cuenta los pasos de la tira. Si una acción hace avanzar el motor varias veces, o la escena trae `preparacion`, tus columnas ya no son esos pasos: el dibujo va atrasado y ninguna prueba de geometría lo nota. Exige en una prueba que los dos números sean el mismo en cada paso.

## El estilo

En `vista.css`, al lado de la vista y dentro de `@layer componentes`. No lo importes: el libro lo pone solo en las páginas que enseñan ese instrumento.

- Papel y tinta. El acento, `--acento`, es de los datos: lo que está vivo, el valor que acaba de llegar.
- El ancho se consulta con `@container vista (…)`. El instrumento sale en una página de 516 píxeles, en media cuando hay dos historias y en un teléfono de 320.
- Lo que solo se distingue por el color no se distingue. En el visor, el sitio es un contorno, la vida es un relleno, lo que nadie puede liberar va rayado y la flecha que no lleva a nada es discontinua.
- Nada que parezca un panel de mandos. Los ajustes, la tira del tiempo y las notas los pone el banco, y son de papel.

## Cómo se prueba

| Qué | Con qué | Dónde |
|---|---|---|
| Que cumple el contrato: es determinista, no modifica lo que recibe, todas las piezas contestan | El arnés, sin escribir nada | `pnpm pruebas pruebas/laboratorio` |
| Que aguanta cualquier cosa que haga el lector | `probarAccionesDelLector(mesa, acciones)` | `motor.propiedades.ts` |
| Que cada paso cuenta y contesta lo que debe | Pruebas con la historia entera escrita | `motor.prueba.ts` |
| Que coincide con el sistema real | Un oráculo y una campaña al azar | `pruebas/texto-y-tiempo/` |
| Que nada se pisa ni cambia de alto | Pruebas de la geometría en todos los pasos | `geometria.prueba.ts` |
| Que se ve y se toca | Playwright, con una página de muestra | `pruebas/navegador/` |

La mejor prueba del motor es la más tonta: la historia entera, frase por frase. Se lee como un cuento, y si alguien cambia una regla se ve en qué paso.

```ts
expect(historia('dos-llamadas')).toEqual([
  'Empieza `main`.',
  '`main` llama a `contar`.',
  'Empieza la 1.ª llamada a `contar`. Ya existe `x`, sin valor todavía.',
  '`x` vale ahora 0.',
  // …
]);
```

### Compararlo con el sistema real

El visor ha ejecutado 3000 programas al azar y no contradice a GCC ni a Clang en ninguno. De ellos, 1504 acaban, y los tres imprimen lo mismo. En los otros 1496 el visor se para donde la norma deja de decir qué ocurre, y lo impreso hasta ahí es lo mismo que imprimen los compiladores sin optimizar. Se hace con cuatro archivos:

- `generador.ts` escribe programas a partir de una semilla. La misma semilla da siempre el mismo.
- `oraculo.ts` los compila y los ejecuta con los dos compiladores, con y sin detectores de errores.
- `acuerdo.ts` tiene las reglas que dicen cuándo coinciden, cada una con su porqué.
- `comparacion.prueba.ts` repite la comparación en la CI con lo que se guardó en `evidencias/`. Allí no hacen falta los compiladores.

La campaña se lanza a mano cuando cambian el motor o el generador:

```bash
node pruebas/texto-y-tiempo/comparar.ts --desde 1 --hasta 3000 --hilos 3
```

Si tu instrumento no simula un programa, busca otro oráculo: las tablas del artículo original, los contadores del procesador, `readelf`, un cálculo hecho por fuerza bruta. Si no hay ninguno, dilo en `omite`.

### Verlo

Pon al lado de la vista un `Vista.muestra.astro` con todas las escenas, una detrás de otra. `servirMuestra`, de `pruebas/laboratorio/sitio.ts`, lo abre en Chrome sin construir el libro.

## Citarlo en un capítulo

```mdx
<Instrumento id="ins-texto-y-tiempo" escena="dos-llamadas" />
```

- La escena tiene que existir. Si no, la construcción se detiene y dice cuáles hay.
- El texto de antes plantea la duda, y la pregunta de la escena obliga a responderla. El de después explica lo que se acaba de ver. No cuentes la solución antes.
- Una escena, una idea. Si para explicarla necesitas decir «y fíjate también en», son dos.
- El mismo instrumento se cita varias veces, con escenas distintas. El lector ya sabe leerlo y solo mira lo nuevo.

## Los errores que comete todo el mundo

**Escribir de memoria lo que espera una prueba.** Me equivoqué en el paso en que vuelve una llamada, en el de una fuga y en la vida de un objeto. Las tres veces fallaba la prueba y tenía razón el motor.

**Juntar dos normas en una regla.** En C, la `x` de `int x = x;` existe desde la llave del bloque, sin valor. En C++ su vida aún no ha empezado. En C basta con copiar un puntero colgante para estar fuera de la norma, y en C++ hay que seguirlo. Cada regla lleva su lenguaje y su cita.

**Dejar la comparación para el final.** El análisis aceptaba `delete nullptr;`, que no compila en ningún sitio. Lo encontró el primer programa al azar.

**Pedirle al sistema real algo que no promete.** GCC simplifica `e - *p + *p` aunque no optimice y nunca llega a leer `*p`. El desacuerdo no era del motor. Investiga cada uno hasta saber quién tiene razón, y escribe el porqué junto a la regla.

**Calcular en la vista.** Empieza con un `if` para decidir si algo está vivo y acaba con dos motores que no dicen lo mismo.

**Dar dos pasos con una sola acción.** En la escena de los tres bloques, abrir uno ejecutaba dos líneas y la preparación había dado ya otra. La frase decía que `free` había liberado el bloque y la memoria lo seguía pintando. Todas las pruebas pasaban, porque ninguna comparaba el paso de la tira con el de la máquina.

**Contar un paso con palabras de programador.** «Entra en contar#2» no lo dice nadie. La frase es «Empieza la 2.ª llamada a `contar`».

**Decir siempre el nombre completo.** Dentro de la llamada, `x` es `x`. «`x` de la 2.ª llamada a `contar`» solo hace falta cuando se mira desde fuera.

**Cambiar el identificador de una pieza que se mueve.** Desaparece de un sitio y aparece en otro, y el lector no ve que es la misma.

**Que el dibujo crezca.** Funciona en la primera escena y rompe la página en la quinta. La prueba del alto, en todos los pasos de todas las escenas, cuesta diez líneas.

**Medir con JavaScript.** Lo que se ve al cargar salta, y en papel no hay quien mida. Con filas, porcentajes y `--paso` sale todo.

**Dar por bueno lo que solo se ha visto en una pantalla grande.** Las líneas largas, las dos historias a la vez y el teléfono son tres dibujos distintos. El visor pone el tiempo a la derecha del texto si los renglones son cortos y al pie de cada uno si no caben.

**Dejar fuera del nombre lo que se lee en la pieza.** Quien usa un lector de pantalla oye el nombre y el valor de una pieza sin partes, y no lo que hay escrito dentro. Las líneas del visor se llamaban «La línea 9: nadie la ejecuta ahora» y nunca decían su código. Lo que se lee en la pieza tiene que estar en su nombre o en su valor.

**Explicar en la leyenda lo que no se entiende en el dibujo.** Si hace falta una leyenda, falta algo en el dibujo.

## Antes de darlo por terminado

- [ ] La ficha dice qué representa, qué deja fuera y de dónde sale, y has abierto cada fuente por el apartado que citas.
- [ ] El arnés y las pruebas de la mesa pasan, y la mutación del motor llega al 90 %.
- [ ] Coincide con el sistema real en casos que no has elegido tú.
- [ ] Se entiende leyendo solo las frases, y también mirando solo el dibujo.
- [ ] Cada cosa dibujada se puede tocar y contesta algo que no se veía.
- [ ] A 320 píxeles se lee todo sin que nada se salga.
- [ ] El alto es el mismo en todos los pasos y cabe en la página.
- [ ] Se entiende en papel, en blanco y negro, con los fotogramas que has elegido.
- [ ] A medio paso, hacia delante y hacia atrás, no hay saltos.
