# 0008. La evidencia se genera ejecutando, no se escribe

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Un libro de sistemas está lleno de afirmaciones del tipo «esto imprime 8», «GCC genera esta instrucción» o «esta versión es cuatro veces más rápida». Escritas a mano envejecen, se copian mal o, sencillamente, son falsas.

## Decisión

Cuatro clases de evidencia, todas producidas por herramientas reales y guardadas junto a su origen:

| Clase | Origen | Resultado versionado |
|---|---|---|
| **Ejemplo** | `ejemplos/<capítulo>/` + `manifiesto.json` | `resultados.json`: órdenes, versiones, salida y SHA-256 del código |
| **Ejecución** | El mismo ejemplo, observado con un depurador | `ejecucion.json`: pila, memoria dinámica, punteros y salida en cada línea |
| **Rayos X** | `rayosx/<construcción>/` + `manifiesto.json` | `capas.json`: AST, IR, ensamblador, PTX y bytes reales, con el tramo de código del que sale cada línea |
| **Medición** | `ejemplos/<capítulo>/medidas/` | `medidas.json`: todas las repeticiones, entorno y estadísticos |

- El libro **lee** esos archivos. Un capítulo no puede mostrar una salida que no haya salido de una ejecución.
- Cada resultado guarda el SHA-256 de su fuente. Si alguien cambia el código sin volver a ejecutarlo, la integración continua lo detecta aunque no tenga el compilador.
- Los rayos X conservan la correspondencia entre capas que emite el compilador: al señalar un símbolo de la fuente se iluminan su nodo, sus instrucciones y sus bytes.
- Los programas deliberadamente incorrectos declaran qué se espera de ellos: un diagnóstico, un error de enlace o el aviso de un *sanitizer*. Si dejan de fallar, también es un error.
- Toda medición lleva la etiqueta **Observación medida** y describe su entorno. Nunca se presenta como una ley.

## Alternativas descartadas

- **Ejecutar todo en CI.** No dispone de GPU, ni de las mismas versiones, ni de un entorno estable para medir.
- **Incrustar Compiler Explorer.** Depende de la red y de un servicio ajeno; los enlaces son un buen complemento.

## Consecuencias

Regenerar la evidencia requiere la cadena completa (GCC 15, Clang 21, JDK 21, Rust 1.98, CPython 3.14, CUDA 13.4). Leer y construir el libro, no.
