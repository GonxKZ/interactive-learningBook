# 0010. Estrategia de pruebas

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Un simulador incorrecto es peor que ninguno: enseña un error con aspecto de demostración. Y una suite en verde no prueba nada si las pruebas no son capaces de fallar.

## Decisión

| Nivel | Herramienta | Pregunta que responde | Umbral que bloquea |
|---|---|---|---|
| Ejemplos | Vitest | ¿Hace lo que esperaba en este caso? | 100 % en verde |
| Propiedades | fast-check | ¿Qué es cierto siempre? | 100 % en verde |
| Contraste | Vitest + `ejemplos/` | ¿Coincide el simulador con la máquina real? | 100 % en verde |
| Mutación | Stryker | Si rompo el código, ¿alguna prueba lo nota? | 75 % por módulo; objetivo 90 % |
| Cobertura | V8 | ¿Queda código sin ejecutar? | Dominio 95 %, aplicación 90 % |
| Contenido | Vitest + Zod | ¿Está todo lo prometido y bien enlazado? | 0 defectos |
| Navegador | Playwright | ¿Funciona para una persona? | 100 % en verde |
| Auditoría visual | Geometría en Chrome | ¿Algo se solapa, se corta, desborda o no se lee? | 0 defectos ([ADR 0014](0014-auditoria-visual.md)) |
| Accesibilidad | axe-core | ¿Funciona para cualquier persona? | 0 violaciones serias o críticas |
| Rendimiento | Lighthouse y presupuestos | ¿Sigue siendo rápido? | LCP < 1 s, INP < 50 ms, CLS 0, JS inicial < 60 KB |

**Contraste** merece explicación. Siempre que se pueda, un motor se compara con la realidad: la disposición de un `struct` con la que da Clang, la representación de un `double` con la del propio procesador, la traducción de una dirección con un modelo escrito de otra forma. Así no comprobamos que el simulador es coherente consigo mismo, sino que es correcto.

**Semillas.** En uso normal cada ejecución explora casos nuevos. Bajo mutación la semilla se fija, porque `@fast-check/vitest` la escribe en el nombre de la prueba y Stryker selecciona pruebas por nombre; sin eso, las propiedades no se ejecutarían nunca contra los mutantes y la puntuación sería falsa.

**Sin modo incremental.** Stryker puede reutilizar resultados entre ejecuciones, pero no detecta que una prueba nueva cubre un mutante estático: daba 93 % donde había 99,75 %. Preferimos esperar más y creernos la cifra.

## Consecuencias

La mutación es lenta: en cada PR se aplica a los módulos modificados y, una vez por semana, al conjunto.
