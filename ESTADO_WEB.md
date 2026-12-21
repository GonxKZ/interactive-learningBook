# Estado del proyecto

Última actualización: 21 de diciembre de 2026.

Aquí solo figura como terminado lo que está fusionado, revisado y comprobado. Cada cifra procede de una ejecución real.

## En una mirada

| Fase | Qué incluye | Estado |
|---|---|---|
| 0 | Decisiones de arquitectura, tipos compartidos, calidad automática, esqueleto de la aplicación | Terminada |
| 1 | Biblioteca, página de lectura, láminas, núcleo de los laboratorios, evidencia, componentes del texto, historia, explorador, buscador, auditorías | Una parte está en `main`; el resto, en desarrollo |
| 2 | Los ocho volúmenes y los doce laboratorios | Los ocho planes están en `main`: 292 capítulos. Ninguno se ha fusionado todavía; se escriben los volúmenes 1 y 2 |
| 3 | Auditorías técnica, visual y de rendimiento del libro entero | Sin empezar |

## Qué hay en `main`

| Contenido | PR |
|---|---|
| Herramientas, integración continua y reglas del repositorio | [#1](https://github.com/GonxKZ/interactive-learningBook/pull/1), [#33](https://github.com/GonxKZ/interactive-learningBook/pull/33), [#50](https://github.com/GonxKZ/interactive-learningBook/pull/50) |
| Decisiones de arquitectura, tipos compartidos y aplicación de Astro | [#2](https://github.com/GonxKZ/interactive-learningBook/pull/2), [#3](https://github.com/GonxKZ/interactive-learningBook/pull/3) |
| La biblioteca abierta desde una instantánea, las tildes de los textos históricos y 75 correcciones del catálogo | [#17](https://github.com/GonxKZ/interactive-learningBook/pull/17), [#4](https://github.com/GonxKZ/interactive-learningBook/pull/4), [#39](https://github.com/GonxKZ/interactive-learningBook/pull/39) |
| Fichas de 1838 de las 1840 obras | #12, #13, #15, #16, #18, #19, #21, #23, #31 |
| Planes de los ocho volúmenes | #6, #7, #8, #20, #22, #24, #26, #28 |
| Consultas de la historia y del explorador de obras | [#11](https://github.com/GonxKZ/interactive-learningBook/pull/11), [#10](https://github.com/GonxKZ/interactive-learningBook/pull/10) |
| Ejemplos ejecutados y sus resultados; código y salidas en la página | [#32](https://github.com/GonxKZ/interactive-learningBook/pull/32), [#36](https://github.com/GonxKZ/interactive-learningBook/pull/36) |
| Letra, colores y contraste; primeros componentes del texto y cajón de fuentes | [#27](https://github.com/GonxKZ/interactive-learningBook/pull/27), [#35](https://github.com/GonxKZ/interactive-learningBook/pull/35) |
| Revisión automática del estilo y auditoría visual | [#25](https://github.com/GonxKZ/interactive-learningBook/pull/25), [#38](https://github.com/GonxKZ/interactive-learningBook/pull/38) |

Con todo ello, el 21 de diciembre pasaban 3101 pruebas de 3101, sin errores de tipos ni de estilo de código, y la construcción terminaba bien.

Queda por hacer una comprobación sobre lo ya fusionado: 23 de estos PR los revisó la misma herramienta que los corrigió. Se auditará una muestra de los planes y de las fichas con otros ojos. Los PR 1, 33 y 50 se fusionaron sin una revisión independiente.

## Qué está en marcha

| Trabajo | PR o rama |
|---|---|
| Dirección visual: tres prototipos de la portada, una lámina y una página | `propuesta-a`, `propuesta-b`, `propuesta-c` |
| Página de lectura y progreso del lector | [#30](https://github.com/GonxKZ/interactive-learningBook/pull/30), `feat/pagina-de-lectura` |
| Láminas hechas de piezas | [#46](https://github.com/GonxKZ/interactive-learningBook/pull/46) |
| Contrato de los laboratorios, y el banco donde se usan | [#9](https://github.com/GonxKZ/interactive-learningBook/pull/9), `feat/banco-de-laboratorios` |
| Los doce laboratorios | [#37](https://github.com/GonxKZ/interactive-learningBook/pull/37), `feat/lab01-…` a `feat/lab12-…` |
| Comprobación de que no quedan huecos entre capítulos | [#14](https://github.com/GonxKZ/interactive-learningBook/pull/14), [#40](https://github.com/GonxKZ/interactive-learningBook/pull/40), [#41](https://github.com/GonxKZ/interactive-learningBook/pull/41) |
| Ejercicios, mitos, cronología y glosario | `feat/ejercicios-mitos-y-glosario` |
| Ecuaciones, secuencias y bytes | `feat/ecuaciones-secuencias-y-bytes` |
| Programas grabados paso a paso y rayos X | [#45](https://github.com/GonxKZ/interactive-learningBook/pull/45), [#51](https://github.com/GonxKZ/interactive-learningBook/pull/51) |
| Buscador | [#29](https://github.com/GonxKZ/interactive-learningBook/pull/29), [#49](https://github.com/GonxKZ/interactive-learningBook/pull/49) |
| Páginas de la biblioteca | [#48](https://github.com/GonxKZ/interactive-learningBook/pull/48) |
| La simulación de partículas y el lenguaje L, los dos hilos que cruzan el libro | [#47](https://github.com/GonxKZ/interactive-learningBook/pull/47), `feat/lenguaje-l-analisis` |
| Primer instrumento: texto y tiempo | [#34](https://github.com/GonxKZ/interactive-learningBook/pull/34) |
| Capítulo modelo, «Cuatro preguntas sobre un nombre» | [#5](https://github.com/GonxKZ/interactive-learningBook/pull/5) |
| Los demás capítulos de los volúmenes 1 y 2 | `feat/capitulo-…` |
| Más reglas de estilo y comprobaciones más rápidas | [#43](https://github.com/GonxKZ/interactive-learningBook/pull/43), [#44](https://github.com/GonxKZ/interactive-learningBook/pull/44) |
| Portada, a la espera de la dirección visual | [#42](https://github.com/GonxKZ/interactive-learningBook/pull/42) |

## Presupuestos

Ninguno se ha medido todavía sobre páginas terminadas.

| Medida | Límite | Resultado |
|---|---|---|
| LCP | 1,0 s | Sin medir |
| INP | 50 ms | Sin medir |
| CLS | 0,00 | Sin medir |
| TBT | 50 ms | Sin medir |
| JavaScript inicial de la página de lectura, comprimido | 60 KB | Sin medir |
| Lighthouse, las cuatro categorías, en producción local | 100 | Sin medir |

## Lo que ya se sabe de los datos

- El catálogo suma 97 054 páginas de PDF. El encargo habla de 97 686: la diferencia está en los datos de partida y no se ha retocado.
- Los textos del grafo tenían seis errores de contenido, además de las tildes. Se corrigen en una capa aparte, con su fuente; los archivos originales no se tocan.
- 85 obras figuran dos veces en el catálogo, archivadas en dos carpetas.
- El catálogo da por abiertas algunas licencias que no lo son y anuncia algún documento que no es el que hay en el archivo. Se han corregido 75 datos y quedan más por comprobar uno a uno.

## Decisiones

Las de arquitectura, con sus alternativas y su coste, están en [`docs/adr`](docs/adr/README.md).
