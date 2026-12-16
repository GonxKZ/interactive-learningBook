# Estado del proyecto

Última actualización: 16 de diciembre de 2026.

Aquí solo figura como terminado lo que está fusionado, revisado por alguien distinto de su autor y comprobado. Cada cifra procede de una ejecución real.

## En una mirada

| Fase | Qué incluye | Estado |
|---|---|---|
| 0 | Decisiones de arquitectura, tipos compartidos, calidad automática, esqueleto de la aplicación | En revisión |
| 1 | Biblioteca, página de lectura, láminas, núcleo de los laboratorios, evidencia, componentes del texto, historia, explorador, buscador, auditorías | En desarrollo |
| 2 | Los ocho volúmenes y los doce laboratorios | Planes en redacción; un capítulo modelo escrito |
| 3 | Auditorías técnica, visual y de rendimiento del libro entero | Sin empezar |

## Qué hay fusionado

| PR | Contenido | Comprobación |
|---|---|---|
| [#1](https://github.com/GonxKZ/interactive-learningBook/pull/1) | Herramientas, integración continua y reglas del repositorio | CI en verde. No tuvo una revisión independiente: queda pendiente para la fase 3 |

## Qué está en revisión

| PR | Contenido | Comprobación |
|---|---|---|
| [#2](https://github.com/GonxKZ/interactive-learningBook/pull/2) | Quince decisiones de arquitectura y los tipos compartidos | Rechazado en la primera ronda y corregido; segunda ronda en marcha. CI en verde, 208 pruebas, mutación 98,67 % |
| [#3](https://github.com/GonxKZ/interactive-learningBook/pull/3) | Aplicación de Astro, física de resortes, componentes provisionales | Primera ronda en marcha. CI en verde, 252 pruebas |
| [#4](https://github.com/GonxKZ/interactive-learningBook/pull/4) | Tildes de los textos históricos y la herramienta que comprueba que no cambia nada más | Primera ronda en marcha. CI en verde |

## Qué está en desarrollo

Cada línea es un equipo con sus carpetas, su rama y sus revisores.

| Trabajo | Rama |
|---|---|
| Datos de la biblioteca, instantánea y servidor local | `feat/biblioteca` |
| Página de lectura y sistema visual | `feat/pagina-de-lectura` |
| Láminas hechas de piezas | `feat/laminas` |
| Núcleo de los laboratorios | `feat/nucleo-laboratorios` |
| Ejemplos, ejecuciones, rayos X y mediciones | `feat/evidencia` |
| Conexiones entre contenidos y búsqueda de huecos | `feat/comprobacion-de-contenido` |
| Componentes del texto, glosario y mitos | `feat/editorial` |
| Visores de código | `feat/visores-de-evidencia` |
| Auditoría visual, de accesibilidad y de rendimiento | `feat/auditorias` |
| Portada, línea temporal y grafo | `feat/historia` |
| Explorador de las 1.840 obras | `feat/explorador-de-obras` |
| Buscador | `feat/buscador` |
| Revisión automática del estilo | `feat/revision-de-estilo` |
| Primer instrumento: texto y tiempo | `feat/instrumento-texto-y-tiempo` |
| Planes de los ocho volúmenes | `docs/plan-volumen-1` … `docs/plan-volumen-8` |
| Fichas de las obras, reescritas | `docs/fichas-*` |
| Capítulo modelo: «Cuatro preguntas sobre un nombre» | `feat/capitulo-ambito-y-vida` |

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

- El catálogo suma 97.054 páginas de PDF. El encargo habla de 97.686: la diferencia está en los datos de partida y no se ha retocado.
- Los textos del grafo tenían seis errores de contenido, además de las tildes. Se corrigen en una capa aparte, con su fuente; los archivos originales no se tocan.
- 85 obras figuran dos veces en el catálogo, archivadas en dos carpetas.

## Decisiones

Las de arquitectura, con sus alternativas y su coste, están en [`docs/adr`](docs/adr/README.md).
