# El lenguaje L

L es el lenguaje pequeño que construye el volumen 3. Todo su análisis está en `#dominio/lenguaje-l/index.ts` y no depende de nada de fuera, así que lo puede usar cualquier capítulo, en la construcción o en el navegador.

Hay tres cosas que se pueden hacer con él: analizar un programa y enseñar lo que sale, enseñar un error, y montar un instrumento que recorra una etapa paso a paso.

## Analizar un programa

`analizar` acepta cualquier texto. Devuelve lo que ha conseguido leer y todos los errores, en el orden del programa.

```ts
import { analizar, aplicarArreglo, escribirError } from '#dominio/lenguaje-l/index.ts';

const { texto, errores, comprobado } = analizar(`fn principal() {
  sea total = 1 + 2.0;
}`);

for (const error of errores) {
  console.log(escribirError(texto, error));
  if (error.arreglo !== null) console.log(aplicarArreglo(texto, error.arreglo));
}
```

Escribe el error como lo haría un compilador en la consola, y después el programa arreglado:

```
Error de tipos en la línea 2, columna 15. `+` no puede con un `Ent` y un `Num`.
2 |   sea total = 1 + 2.0;
                  ^^^^^^^
L no pasa un `Ent` a `Num` por su cuenta, porque un entero de más de 53 bits puede perder cifras al convertirse.
Escribe `1.0`, que ya es un `Num`.
fn principal() {
  sea total = 1.0 + 2.0;
}
```

| Campo | Qué es |
| --- | --- |
| `texto` | El programa normalizado a NFC. Todas las posiciones se cuentan sobre él. |
| `fichas` | Las fichas del léxico, con su sitio. La última es siempre `fin`. |
| `programa` | El árbol. Con errores de sintaxis lleva solo lo que se ha podido leer entero. |
| `nombres` | A qué se refiere cada nombre, qué ranura tiene cada variable y qué captura cada función. `null` si la sintaxis está mal. |
| `tipos` | El tipo de cada expresión, por el número de su nodo. `null` si la sintaxis está mal. |
| `errores` | Todos, en el orden del texto. |
| `comprobado` | Lo que aceptan las etapas que ejecutan o traducen. `null` si hay algún error. |

Cada posición tiene la línea y la columna para quien lee, los bytes de UTF-8 para quien mira el archivo y el índice de JavaScript para cortar la cadena con `trozoDe(texto, tramo)`.

## Los errores

Un error dice qué ha pasado (`mensaje`), por qué (`motivo`) y qué se puede escribir en su lugar (`sugerencia`). Si hay otro sitio del programa que ayude a entenderlo, está en `relacionado`: la llave que falta cerrar, la primera declaración de un nombre repetido. Si el cambio es claro, `arreglo` lo trae hecho y con el texto de su botón.

Los textos usan el [marcado mínimo](../datos.md) de los datos, con `` `código` ``, y ya siguen las normas de estilo del libro. No hace falta reescribirlos en el capítulo. El catálogo completo, con el programa más corto que provoca cada uno, está en `src/domain/lenguaje-l/_pruebas/errores.txt`.

## Recorrer una etapa paso a paso

Cada motor sigue el contrato de los [laboratorios](../../adr/0006-contrato-de-laboratorio.md): hace el trabajo de verdad al empezar y después lo repite suceso a suceso.

| Instrumento | Motor | Qué se ve |
| --- | --- | --- |
| `ins-lexer-de-l` | `motorLexico` | El cursor, las fichas y las reglas que encajaban en cada sitio, con la que ha ganado |
| `ins-descenso-recursivo-de-l` | `motorDescensoRecursivo` | La pila de reglas abiertas, la ficha que mira y el árbol, que crece desde las hojas |
| `ins-pratt-de-l` | `motorPratt` | Lo mismo con una expresión sola, y cada comparación entre la fuerza de un operador y la que hace falta |
| `ins-resolutor-de-nombres-de-l` | `motorDeNombres` | Los ámbitos abiertos, por cuáles pasa cada búsqueda, las ranuras y las capturas |
| `ins-comprobador-de-tipos-de-l` | `motorDeTipos` | Los nombres que ya tienen tipo, los trozos que esperan y cada regla aplicada con sus premisas |

```ts
import { FUERZAS_DE_L, motorPratt } from '#dominio/lenguaje-l/index.ts';

// ¿Qué árbol sale si la suma atrae con más fuerza que el producto?
const suma = { fuerza: 75, asociatividad: 'izquierda' } as const;
const fuerzas = { ...FUERZAS_DE_L, infijos: { ...FUERZAS_DE_L.infijos, '+': suma } };

let estado = motorPratt.iniciar({ fuente: '1 + 2 * 3', fuerzas });
for (let accion = motorPratt.siguiente(estado); accion !== null; accion = motorPratt.siguiente(estado)) {
  const paso = motorPratt.reducir(estado, accion);
  for (const suceso of paso.sucesos) console.log(motorPratt.narrar(suceso).texto);
  estado = paso.estado;
}
console.log(estado.vista.nodos.at(-1)?.rotulo); // `*`: ahora la raíz es el producto
```

El lector tiene dos acciones. `'paso'` aplica el suceso siguiente, y `'salir'` avanza hasta que termina lo último que se ha abierto: una regla, un ámbito, un trozo. `motorLexico` solo tiene `'paso'`, porque cada ficha es una sola cosa.

Los motores de sintaxis, de nombres y de tipos enseñan los mismos errores de léxico y de sintaxis que `analizar`, y en el mismo orden. Los de nombres y de tipos necesitan un árbol completo. Si el programa está mal escrito enseñan esos errores y no dan ningún paso.

## Enseñar la gramática

`GRAMATICA_DE_L` es la gramática como datos, y las pruebas comprueban que el analizador acepta sus frases y rechaza todas las demás. Con ella se puede:

- escribir una regla en la notación de ISO/IEC 14977, con `escribirEbnf`, o la gramática entera, con `escribirGramatica`;
- calcular con qué fichas puede empezar cada regla y cuáles pueden venir detrás, con `conjuntosDe`;
- encontrar los sitios donde no basta con mirar una sola ficha, con `conflictosLL1`. L tiene cinco.

Las tres funciones aceptan también otras gramáticas, así que un instrumento puede dejar que el lector escriba la suya.

`REGLAS_DE_TIPO` tiene cada regla de tipos con su enunciado y con su juicio formal: las premisas, que van encima de la raya, y la conclusión.

## Escribir un programa desde el árbol

`escribirPrograma`, `escribirSentencia`, `escribirExpresion` y `escribirTipo` devuelven texto de L con la sangría puesta y solo los paréntesis que hacen falta. Al leerlo otra vez sale el mismo árbol.

`PROGRAMAS` reúne los programas que el libro usa de ejemplo, como `PROGRAMAS.HOLA` o `PROGRAMAS.REGLAS`.
