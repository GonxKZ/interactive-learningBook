# 0007. Contenido en MDX validado y plan curricular como código

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El libro tiene ocho volúmenes y más de ciento cincuenta capítulos escritos en paralelo. Debe cubrir veinte bloques temáticos, 49 secciones de una conversación previa, 21 mitos, doce laboratorios y 187 hitos. Nadie puede comprobar eso a ojo.

## Decisión

- **El plan es código.** `contenido/plan/` declara cada capítulo con su pregunta, sus temas obligatorios, sus prerrequisitos, los hitos que narra, los mitos que refuta y los laboratorios que aloja. Las pruebas exigen que los prerrequisitos no formen ciclos, que ningún capítulo dependa de otro posterior, y que cada bloque, sección, mito, laboratorio, hito y obra de la biblioteca tenga un capítulo responsable.
- **El texto es MDX** en `contenido/v<volumen>/`. Solo contiene narración y componentes; los metadatos salen del plan y no se repiten.
- **Los componentes validan al construir.** Citar una fuente, un término, un hito o un capítulo inexistente detiene la construcción con el archivo y el identificador.
- **Lo prometido se comprueba.** Si el plan dice que un capítulo refuta el mito 12 y aloja el laboratorio 5, la construcción falla mientras no aparezcan en su texto.

## Alternativas descartadas

- **Un gestor de contenidos.** Pierde revisión por PR, historial y validación.
- **Markdown con directivas.** Evita escapar llaves, pero pierde el tipado de las propiedades.

## Consecuencias

En MDX hay que escribir `{'{'}` o código en línea cuando el texto contiene llaves o ángulos. Cambiar el alcance del libro exige cambiar el plan, que es exactamente lo que se pretende.
