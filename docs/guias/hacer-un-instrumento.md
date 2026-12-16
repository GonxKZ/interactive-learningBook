# Cómo se hace un instrumento

Un instrumento es una simulación pequeña que el capítulo usa varias veces: el lector la mueve paso a paso y toca cada pieza. Lo que enseña lo calcula un motor de verdad, y ese motor se compara con el sistema real antes de dibujar nada. Esta guía cuenta cómo se hizo el primero, `ins-texto-y-tiempo`, y los errores que costaron tiempo.

## Dos entregas

1. **El motor y su oráculo.** Ejecuta, explica y se compara con el sistema real. No dibuja nada.
2. **La vista.** Dibuja lo que el motor ya sabe. Va en otro PR, cuando el núcleo de los laboratorios está fusionado.

Separarlos obliga a que todo lo que se ve salga del motor, y permite revisar las reglas sin mirar píxeles.

## Los archivos

Todo lo del motor vive en `src/domain/instrumentos/ins-<nombre>/`. Solo puede importar del dominio: nada de navegador, ni de `Math.random`, ni de `Date`.

| Archivo | Qué hace |
|---|---|
| `programa.ts` | La estructura de datos de lo que se simula, con funciones pequeñas para construirla. El texto que lee el lector y lo que se ejecuta salen de aquí. |
| `texto.ts` | Escribe esa estructura como la ve el lector (aquí, código C o C++ con números de línea) y anota dónde cae cada cosa. |
| `analisis.ts` | Lo que se sabe sin ejecutar: qué es correcto, qué no compilaría y por qué. |
| `maquina.ts` | La ejecución, paso a paso, con estados inmutables. Cada paso deja sucesos que luego se narran. |
| `motor.ts`, `escenas.ts`, `ficha.ts` | El contrato de `src/domain/laboratorios/nucleo/motor.ts`: acciones, piezas, narración, predicciones y fuentes. |
| `_pruebas/generador.ts` | Programas al azar a partir de una semilla. La misma semilla da siempre el mismo programa. Lo usan las pruebas de propiedades del motor y la comparación con el sistema real. |

Las pruebas que necesitan el sistema real van en `pruebas/<nombre>/`:

| Archivo | Qué hace |
|---|---|
| `oraculo.ts` | Compila y ejecuta con GCC y Clang, con y sin detectores, y resume lo que pasó. |
| `acuerdo.ts` | Las reglas que dicen cuándo el motor y el sistema real dicen lo mismo. Cada regla, con su porqué escrito. |
| `comparar.ts` | La campaña: miles de semillas en paralelo. Guarda lo observado en `evidencias/`. |
| `comparacion.prueba.ts` | Vuelve a ejecutar el motor con esas semillas y exige el mismo veredicto, sin compiladores. Así la CI vigila el motor sin instalar nada. |

## El orden

1. Lee el capítulo entero y las normas en los apartados que el instrumento va a enseñar. Extrae los PDF una vez a tu temporal con `pdftotext -layout` y busca con `rg`.
2. Antes de escribir el motor, ejecuta en el sistema real los programas del capítulo y los casos raros. Apunta lo que sale, con las órdenes y las versiones.
3. Escribe la estructura de datos y el texto. Prueba el texto línea a línea contra lo que esperas ver.
4. Escribe el motor con pruebas primero. Las cifras esperadas salen del sistema real, no de la cabeza.
5. Escribe el generador y el oráculo **en cuanto el motor ejecute algo**, y lanza 30 programas. Los primeros fallos aparecen ahí.
6. Lanza la campaña entera, investiga cada desacuerdo hasta saber quién tiene razón y guarda las evidencias.
7. Abre el PR. Las escenas y la vista van detrás.

## Errores que cometí

- **Calcular de memoria lo que esperaba una prueba.** Me equivoqué en el paso en que acaba una llamada, en el paso de una fuga y en la vida de un objeto. Cada vez la prueba fallaba y el motor tenía razón. Las salidas y las fugas se sacan del compilador; los pasos, de la convención escrita en el código.
- **Mezclar C y C++ en una regla.** En C, la `x` de `int x = x;` vive desde la llave del bloque, sin valor. En C++ todavía no ha empezado su vida. Y en C basta con copiar un puntero colgante para tener comportamiento indefinido, mientras que en C++ copiarlo depende de la implementación y lo indefinido es usarlo para llegar al objeto o para liberarlo. Cada regla del motor lleva su lenguaje y su cita.
- **Aceptar algo que ningún compilador acepta.** Mi análisis dejaba escribir `delete nullptr;`. Lo encontró el oráculo en el primer programa. Por eso el oráculo va pronto.
- **Exigir a un compilador lo que no promete.** GCC simplifica las expresiones antes de instrumentarlas, incluso sin optimizar: `e - *p + *p` se queda en `e` y nunca lee `*p`. Si una multiplicación de constantes desborda, la pliega al compilar y solo avisa. Las reglas de `acuerdo.ts` exigen la detección a Clang sin optimizar, aceptan el aviso del compilador en la misma línea y cuentan aparte lo que detecta cada uno.
- **Un generador que se atasca.** Una elección con pesos en la que todas las opciones pesaban cero, y expresiones sin signo que mezclaban `int`. Una prueba que genere y analice unos cientos de programas lo detecta en un segundo.
- **Detectar rasgos del programa buscando texto en su JSON.** Basta un nombre que contenga la palabra buscada para equivocarse. Recorre la estructura.
- **Errores en cascada.** Un nombre sin declarar producía además errores de tipos. El análisis tiene un tipo `error` compatible con todo para que cada fallo se diga una vez.

## Comprobar mientras trabajas

Solo lo que tocas, en segundos (aviso 5):

```bash
CAMBIOS=$(git diff --name-only --diff-filter=d HEAD; git ls-files -o --exclude-standard)
pnpm exec prettier --write --ignore-unknown $CAMBIOS
pnpm exec eslint --cache --cache-location .cache/eslint $(printf '%s\n' $CAMBIOS | rg '\.(ts|tsx|astro)$')
pnpm exec vitest related --run --maxWorkers=3 $(printf '%s\n' $CAMBIOS | rg '\.(ts|tsx)$')
```

La campaña contra los compiladores se lanza a mano cuando cambian el motor o el generador:

```bash
node pruebas/texto-y-tiempo/comparar.ts --desde 1 --hasta 3000 --hilos 3
```

`pnpm verificar`, una vez, antes del último `push`. La mutación la pasa la CI.
