# 0002. Arquitectura hexagonal con un dominio puro

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El valor del proyecto está en doce simuladores que deben ser correctos, un grafo de conocimiento que debe ser coherente y un plan curricular que debe cubrirlo todo. Nada de eso depende de un navegador. Si se mezcla con él, solo puede probarse con un navegador: despacio, mal y poco.

## Decisión

Cuatro capas, con las dependencias siempre hacia dentro:

```
src/
  domain/          entidades, reglas y motores de simulación     → no importa nada externo
  application/     casos de uso, máquinas de estado, puertos     → dominio
  infrastructure/  adaptadores: disco, IndexedDB, workers        → dominio, puertos
  ui/              componentes Astro, islas React, movimiento    → dominio, aplicación
  ui/composicion/  único lugar donde se conectan las piezas      → todo
  pages/           rutas; solo componen                          → todo
```

Dos herramientas independientes comprueban la regla:

- **El compilador.** `tsconfig.dominio.json` compila `src/domain` y `src/application` sin biblioteca DOM ni tipos de Node. Escribir `window` o `process` en esas capas es un error de tipos.
- **El linter.** `eslint-plugin-boundaries` rechaza cualquier importación que apunte hacia fuera, y cualquier paquete de npm desde el dominio o la aplicación.

El dominio tampoco lee el reloj ni genera azar: los recibe. Por eso una simulación puede retroceder, repetirse y compararse.

Los nombres de las capas van en inglés, que es como se conocen; el vocabulario del problema va en español (`Hito`, `Laboratorio`, `Capitulo`), porque es el que usan el libro y quien lo lee.

### Estados en reductores tipados, sin XState

Las máquinas de estados son reductores sobre uniones discriminadas, con comprobación de exhaustividad en compilación. XState aporta actores, estados paralelos e inspector visual; nuestras máquinas son pequeñas y lo que más necesitamos es poder probarlas con propiedades, algo inmediato en una función pura.

## Alternativas descartadas

- **Carpetas por funcionalidad con todo dentro.** Cómodo al principio, pero nada impide que un motor acabe leyendo `document`.
- **Paquetes separados en un monorepo.** Daría la misma garantía con más ceremonia: versiones, compilaciones y configuración por paquete.

## Consecuencias

Hay más archivos y algún tipo se traduce en la frontera. A cambio, los motores se prueban en milisegundos y admiten *mutation testing*.
