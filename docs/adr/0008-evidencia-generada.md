# 0008. La evidencia sale de ejecutar los programas

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Un libro de sistemas está lleno de afirmaciones del tipo «esto imprime 8», «GCC genera esta instrucción» o «esta versión es cuatro veces más rápida». Escritas a mano envejecen, se copian mal o, sencillamente, son falsas.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/la-evidencia-oscuro.svg">
  <img src="../diagramas/la-evidencia.svg" alt="De dónde sale un resultado. Un programa y lo que se espera de él se ejecutan aparte, sin red y con límites. Lo que ocurre se guarda junto a la huella del programa. El capítulo enseña ese archivo. Si alguien cambia el programa y no lo vuelve a ejecutar, la huella no coincide y la comprobación lo dice." width="838">
</picture>

Cuatro clases de evidencia, todas producidas por herramientas reales y guardadas junto a su origen:

| Clase | Origen | Resultado versionado |
|---|---|---|
| **Ejemplo** | `ejemplos/<capítulo>/` + `manifiesto.json` | `resultados.json`: órdenes, versiones, salida y SHA-256 del código |
| **Ejecución** | El mismo ejemplo, observado con un depurador | `ejecucion.json`: hilos, pilas, regiones de memoria, memoria dinámica, punteros y salida en cada línea |
| **Rayos X** | `rayosx/<construcción>/` + `manifiesto.json` | `capas.json`: árbol, representación intermedia, ensamblador, PTX y bytes reales, con el tramo de código del que sale cada línea |
| **Medición** | Un ejemplo cuyo programa mide | `medidas.json`, en la misma carpeta: todas las repeticiones, sin filtrar, y el entorno |

- El libro **lee** esos archivos. Un capítulo no puede mostrar una salida que no haya salido de una ejecución.
- Cada resultado guarda el SHA-256 de su fuente. Si alguien cambia el código sin volver a ejecutarlo, la integración continua lo detecta aunque no tenga el compilador.
- Los rayos X conservan la correspondencia entre capas que emite el compilador: al señalar un símbolo de la fuente se iluminan su nodo, sus instrucciones y sus bytes.
- Cada paso declara qué se espera de él: que termine bien y escriba cierto texto, que el compilador avise, que no compile, que muera por una señal o que lo detecte un *sanitizer*. Si un programa hecho para fallar deja de hacerlo, también es un error.
- **La respuesta correcta de cada mito sale de la ejecución.** Cada opción dice qué tendría que haber ocurrido para que fuese la buena, y acierta la que coincide con el resultado guardado. Si un compilador nuevo cambia el resultado, la construcción lo dice en lugar de seguir enseñando una respuesta vieja.
- Cada capa de unos rayos X declara de dónde sale. Las **generadas** guardan la orden que las produjo. La gramática, el significado según la norma y lo que hace el procesador no los escribe ninguna herramienta: son capas **explicadas**, con su categoría y su cita.
- Toda medición lleva la etiqueta **Observación medida** y describe su entorno. Nunca se presenta como una ley.

## Alternativas descartadas

- **Ejecutar todo en CI.** No dispone de GPU, ni de las mismas versiones, ni de un entorno estable para medir.
- **Incrustar Compiler Explorer.** Depende de la red y de un servicio ajeno; los enlaces son un buen complemento.

## Consecuencias

Regenerar la evidencia requiere la cadena completa (GCC 15, Clang 21, JDK 21, Rust 1.98, CPython 3.14, CUDA 13.4). Leer y construir el libro, no.
