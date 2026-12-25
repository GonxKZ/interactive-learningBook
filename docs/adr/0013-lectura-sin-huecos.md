# 0013. La lectura se comprueba como un programa

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El libro promete enseñarlo todo a fondo y sin huecos a quien empiece por la primera página. Lo escriben muchas manos a la vez. En esas condiciones aparecen siempre los mismos fallos: un capítulo usa «TLB» sin que nadie la haya explicado, dos capítulos creen que el otro trata un tema, una promesa del índice se queda en un párrafo.

Ninguna revisión a ojo detecta eso en más de doscientos capítulos.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/sin-huecos-oscuro.svg">
  <img src="../diagramas/sin-huecos.svg" alt="Seis capítulos en fila, en el orden en que se leen. En el cuarto se explica qué es la TLB. Usarla en el segundo es un hueco y detiene la construcción. En el tercero se adelanta lo imprescindible en una frase, y vale para ese capítulo. En el quinto y en el sexto se usa sin más, porque ya está explicada." width="838">
</picture>

Un compilador rechaza un nombre usado antes de declararse. Aplicamos la misma regla a las ideas (`src/domain/curriculo/`). `comprobarLectura` recorre los textos en el orden del plan y lleva la cuenta de lo que ya se ha definido **de verdad**, en un texto escrito. Que el plan lo prometa no basta.

| Hueco | Ejemplo | Cómo se detecta |
|---|---|---|
| **De concepto** | Se da por sabida la TLB antes de construirla | Cada término tiene un único capítulo responsable. El texto lo define con `<Define>` y lo usa con `<T>`; usarlo antes es un error |
| **De palabra** | Aparece una sigla o un tecnicismo sin enlazar | Se buscan en el texto corriente las formas de cada término que aún no se ha construido y las siglas que nadie explica |
| **De promesa** | El plan anuncia un tema y el texto lo despacha en una frase | Cada tema se reclama con `<Desarrolla>` y ocupa al menos 80 palabras. Cada lámina, laboratorio, mito, hito y fuente del plan aparece en el texto |
| **De cobertura** | Un bloque, un mito, un hito o una obra sin capítulo | Se cruza el plan con el encargo y con la biblioteca: 20 bloques, 49 secciones, 21 mitos, 12 laboratorios, 187 hitos, 15 temas transversales y todas las obras |
| **De conexión** | Un enlace, una cita o una pieza que no existen | Todas las conexiones se comprueban por los dos extremos |

**Adelantar está permitido si se hace bien.** `<T id="tlb" adelanto="…">` obliga a dar en ese momento lo imprescindible para seguir leyendo. El adelanto vale hasta el final de ese capítulo. En el siguiente hay que volver a darlo, porque el lector puede haberlo olvidado.

**Las fichas pueden mirar hacia delante.** Cuando la ficha de una pieza enlaza un término que se explica más tarde, el lector que quiera abrirla encontrará allí la definición. Solo se exige que el término exista.

**Los capítulos sin escribir se ven.** La comprobación devuelve dos listas: los huecos y los capítulos pendientes. Mientras se escribe, los pendientes no culpan a los demás. Para publicar, las dos tienen que estar vacías.

**Las dependencias se calculan.** Nadie tiene que declarar que el capítulo de la TLB necesita el de las páginas: se deduce de los términos que da por sabidos, y con el porqué («usa *página* y *marco*»). De ahí sale el mapa de qué hace falta saber antes y qué puertas abre cada capítulo. Los `prerrequisitos` del plan son otra cosa: los dos o tres capítulos que le recomendarías a quien llega directo a este.

Hay un hueco que ningún programa detecta: **el de razonamiento**, un paso que falta en una explicación. De ese se encarga una revisión específica, la del lector ingenuo: alguien lee en orden, sin dar nada por sabido, y anota cada punto en el que tendría que creerse algo.

## Alternativas descartadas

- **Un glosario.** Ayuda a quien ya sabe que no sabe. No evita que el texto dé por sabido lo que no ha explicado.
- **Avisos en lugar de errores.** Con cientos de avisos, nadie los lee.
- **Fiarse del plan.** La primera versión daba por construido un término si el capítulo que lo prometía iba antes. Un capítulo sin escribir, o uno que olvidase definirlo, pasaba sin que nadie lo notara.

## Consecuencias

Escribir exige declarar qué se define y qué se usa. A cambio, la pregunta «¿queda algún hueco?» la contesta una orden.
