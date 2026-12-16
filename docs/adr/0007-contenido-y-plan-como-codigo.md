# 0007. Contenido en MDX validado y plan curricular como código

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El libro tiene ocho volúmenes y más de doscientos capítulos escritos en paralelo. Debe cubrir veinte bloques temáticos, 49 secciones de una conversación previa, 21 mitos, doce laboratorios y 187 hitos. Nadie puede comprobar eso a ojo.

## Decisión

- **El plan es código.** `contenido/plan/` declara cada capítulo con su pregunta, los temas que se compromete a explicar, los hitos cuya historia cuenta, los mitos que refuta y los laboratorios que aloja. `huecosDelPlan` exige que cada bloque, sección, mito, laboratorio, hito y obra tenga capítulo, que cada hito lo cuente uno solo, que los quince temas que atraviesan el libro sigan en todos los volúmenes que tocan, y que nadie prometa algo que no existe. `incoherenciasDelPlan` revisa el orden y los nombres.
- **Un capítulo se llama siempre igual.** Su identificador es un nombre estable, `memoria-virtual`, único en todo el libro. El número que ve el lector, «2·6», se calcula a partir del lugar que ocupa en el plan. Insertar, mover o partir un capítulo no toca ninguna referencia: las viejas siguen llevando al mismo sitio.
- **Las direcciones salen de un solo archivo**, `src/application/direcciones.ts`, y tampoco llevan números: `/libro/memoria-virtual/`. Un enlace guardado hoy seguirá funcionando si el capítulo cambia de volumen.
- **El texto es MDX** en `contenido/v<volumen>/<identificador>.mdx`. Solo contiene narración y componentes; los metadatos salen del plan y no se repiten.
- **Los componentes validan al construir.** Citar una fuente, un término, un hito o un capítulo inexistente detiene la construcción con el archivo y el identificador.
- **Lo prometido se comprueba.** Si el plan dice que un capítulo refuta el mito 12 y aloja el laboratorio 5, la construcción falla mientras no aparezcan en su texto ([ADR 0013](0013-lectura-sin-huecos.md)).

## Alternativas descartadas

- **Un gestor de contenidos.** Pierde revisión por PR, historial y validación.
- **Markdown con directivas.** Evita escapar llaves, pero pierde el tipado de las propiedades.
- **Identificadores con número** (`v2-c06`). Fue la primera versión. Al insertar un capítulo había que renumerar los siguientes, y una referencia olvidada no se rompía: pasaba a señalar otro capítulo sin que nada lo notara.

## Consecuencias

En MDX hay que escribir `{'{'}` o código en línea cuando el texto contiene llaves o ángulos. Para cambiar el alcance del libro hay que cambiar el plan, y eso deja rastro en el historial.
