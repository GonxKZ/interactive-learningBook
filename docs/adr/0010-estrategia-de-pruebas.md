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
| Cobertura | V8 | ¿Queda código sin ejecutar? | Dominio 95 %, aplicación 90 % (ramas: 90 % y 85 %) |
| Construcción | Vitest + Astro | ¿Sale bien un libro de verdad, y se detiene uno con errores? | 100 % en verde |
| Contenido | Vitest + Zod | ¿Está todo lo prometido y bien enlazado? | 0 defectos |
| Estilo | `pnpm prosa` | ¿Suena a una persona? | 0 errores; los avisos se miran |
| Navegador | Playwright | ¿Funciona para una persona? | 100 % en verde |
| Auditoría visual | Geometría en Chrome | ¿Algo se solapa, se corta, desborda o no se lee? | 0 defectos ([ADR 0014](0014-auditoria-visual.md)) |
| Accesibilidad | axe-core | ¿Funciona para cualquier persona? | 0 violaciones serias o críticas |
| Rendimiento | Lighthouse y gestos en Chrome | ¿Sigue siendo rápido? | LCP < 1 s, INP < 50 ms, CLS 0, JS inicial < 60 KB |

**Contraste.** Un motor puede ser coherente consigo mismo y estar equivocado. Siempre que se puede se compara con algo de fuera: la disposición de un `struct` con la que da Clang, la representación de un `double` con la del propio procesador, la traducción de una dirección con un modelo escrito de otra forma.

**Semillas.** En uso normal cada ejecución explora casos nuevos. Bajo mutación la semilla se fija, porque `@fast-check/vitest` la escribe en el nombre de la prueba y Stryker selecciona pruebas por nombre; sin eso, las propiedades no se ejecutarían nunca contra los mutantes y la puntuación sería falsa.

**Sin modo incremental.** Stryker puede reutilizar resultados entre ejecuciones, pero no detecta que una prueba nueva cubre un mutante estático, y la cifra deja de ser cierta en los dos sentidos. Preferimos esperar más y creérnosla.

**El umbral es por archivo.** Con uno global, un módulo bien probado tapa a otro que no lo está. `herramientas/calidad/mutacion.ts` lee el informe de Stryker y falla si algún archivo baja del 75 %. Los mutantes que un comentario manda ignorar cuentan como vivos: de otro modo, `// Stryker disable all` aprobaría un archivo sin una sola prueba.

**Repartida.** En un PR, la mutación se reparte en hasta seis trabajos a la vez, uno por cada 250 líneas de código que cambian. Cada archivo va entero a un trabajo y se le exige allí su 75 %. Lo que cambia se mide contra la rama a la que va el PR: una rama que sale de otra sin fusionar abre su PR contra esa otra, y así solo muta lo suyo.

**Solo las mesas que lo usan.** `pruebas/laboratorio/mesas.propiedades.ts` pasa el arnés por todas las mesas e instrumentos, y Stryker la ejecuta contra cada mutante de cualquier motor. Casi todas las mesas no tienen nada que ver con el archivo mutado y no pueden notar el cambio. `herramientas/calidad/mesas-afectadas.ts` sigue las importaciones y deja solo las que llegan a él, desde su motor o desde su vista. Si lo usa la propia prueba, se prueban todas. Fuera de la mutación también. En el motor de `ins-reloj-y-camino-critico`, de 357 mutantes, mutar pasó de 28 minutos a algo más de 4, con los mismos 5 vivos. Con todas las mesas, en otra máquina de GitHub, la misma mutación no había cabido en 45 minutos y se cortaron 111. Poner tope a un bucle de su prueba, que esperaba a que la simulación acabara, convirtió en detectados 6 de los 8 que aún se cortaban y ahorró menos de un minuto. Cualquier otra prueba que recorra las mesas pregunta lo mismo a `pruebas/laboratorio/afectadas.ts`.

**La espera.** Un mutante que no acaba se corta al pasar una vez y media lo que tardan sus pruebas, más diez segundos y lo que cueste arrancar. Cortarlo cuenta como detectado, así que una espera corta aprueba mutantes que nadie ha detectado: al comparar los mismos archivos en dos ejecuciones, de 35 mutantes cortados en alguna, 29 acabaron de otra manera en la otra, y 8 de ellos sobrevivieron. Por eso, si la mutación tarda, se acortan las pruebas y no la espera.

**Después de la revisión.** La mutación ocupa hasta seis máquinas, y casi todos los PR se vuelven a subir después de que alguien los revise. Por eso no corre hasta que el PR lleva la etiqueta `revisado`. Si al ponerla ese mismo commit ya tenía en verde las cuatro primeras comprobaciones, no se repiten. Lo que se suba después con la etiqueta puesta se muta otra vez. El trabajo «Lista para fusionar» falla si el PR toca lógica y le falta la etiqueta, o si alguna parte de la mutación no ha acabado bien, porque GitHub da por bueno un trabajo que se ha saltado. El umbral es el mismo para todos: 75 % en cada archivo.

**Un mutante se compila con el dominio y la aplicación, sin las pruebas ni la interfaz.** Los que no compilan no cuentan, y comprobarlo con el proyecto entero costaba más que ejecutar las pruebas. Un mutante que solo daba un error de tipos en una prueba ahora se ejecuta y tiene que detectarlo una prueba.

**Construir de verdad.** Que el programa compile no dice cómo sale la página. `pnpm pruebas:construccion` construye libros de uno o dos capítulos y mira el HTML: que cada fórmula se vea una vez, que un `--` siga siendo un `--`, que los ejemplos de la guía de componentes se puedan copiar, y que un capítulo repetido o fuera de su carpeta detenga la construcción.

**El rendimiento, en una máquina que no cambia.** `pnpm rendimiento` abre una página de cada clase con Lighthouse, la usa y compara lo que sale con sus límites. El mismo libro da números muy distintos en un ordenador rápido y en uno cargado, así que los que cuentan son los de GitHub (`rendimiento.yml`). Se toma la mediana de tres veces. Se lanza a mano mientras haya páginas que se pasan. Cuando ninguna lo haga, será una comprobación más de cada cambio.

## Consecuencias

La mutación es lenta. En cada PR se aplica a los archivos de dominio y aplicación que han cambiado, y una vez por semana al conjunto. Cuando los PR se fusionan juntos, se pasa después de fusionar ([ADR 0018](0018-comprobar-y-fusionar-por-lotes.md)).
