# 0013. La lectura se comprueba como un programa

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El libro promete enseñarlo todo a fondo y sin huecos a quien empiece por la primera página. Lo escriben muchas manos a la vez. En esas condiciones aparecen siempre los mismos fallos: un capítulo usa «TLB» sin que nadie la haya explicado, dos capítulos creen que el otro trata un tema, una promesa del índice se queda en un párrafo.

Ninguna revisión a ojo detecta eso en ciento setenta capítulos.

## Decisión

Un compilador rechaza un nombre usado antes de declararse. Aplicamos la misma regla a las ideas (`src/domain/curriculo/`). **La construcción falla** si existe alguno de estos huecos:

| Hueco | Ejemplo | Cómo se detecta |
|---|---|---|
| **De concepto** | Se da por sabida la TLB antes de construirla | Cada término tiene un único capítulo responsable. El texto lo define con `<Define>` y lo usa con `<T>`; usarlo antes es un error |
| **De cobertura** | Un bloque, un mito, un hito o una obra sin capítulo | Se cruza el plan con el encargo y con la biblioteca entera: 20 bloques, 49 secciones, 21 mitos, 12 laboratorios, 187 hitos y 1.840 obras |
| **De promesa** | El plan anuncia un tema y el texto no lo trata | Cada tema comprometido debe reclamarse con `<Desarrolla>` en el apartado que lo explica |
| **De conexión** | Un enlace, una cita o una pieza que no existen | Todas las conexiones se comprueban por los dos extremos |
| **De palabra** | Aparece una sigla o un tecnicismo sin enlazar | Se busca en el texto corriente cada término aún no construido y cada sigla desconocida |

A veces adelantar una idea es inevitable. Entonces se escribe `<T id="tlb" adelanto="…">`, que obliga a dar en ese momento lo imprescindible para seguir leyendo y a decir dónde se construye de verdad.

Queda un hueco que ningún programa detecta: **el de razonamiento**, un paso que falta en una explicación. De ese se encarga una revisión específica, la del lector ingenuo: alguien lee en orden, sin dar nada por sabido, y anota cada punto en el que tendría que creerse algo.

## Alternativas descartadas

- **Un glosario.** Ayuda a quien ya sabe que no sabe. No evita que el texto dé por sabido lo que no ha explicado.
- **Avisos en lugar de errores.** Con cientos de avisos, nadie los lee.

## Consecuencias

Escribir exige declarar. A cambio, «no hay huecos» deja de ser una opinión: es el resultado de una orden.
