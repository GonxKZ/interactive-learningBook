# 0002. Arquitectura hexagonal con un dominio puro

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El valor del proyecto está en doce simuladores que deben ser correctos, un grafo de conocimiento que debe ser coherente y un plan curricular que debe cubrirlo todo. Nada de eso depende de un navegador. Si se mezcla con él, solo puede probarse con un navegador: despacio, mal y poco.

## Decisión

Cuatro capas, con las dependencias siempre hacia dentro:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/capas-oscuro.svg">
  <img src="../diagramas/capas.svg" alt="Las capas del programa, de fuera adentro. Las páginas juntan todas las piezas. Debajo están lo que se ve y lo que lee y guarda datos. Más adentro, lo que se puede pedir. En el centro, lo que calcula, que no conoce a ninguna de las demás. Las flechas van siempre hacia dentro." width="838">
</picture>

| Carpeta | Qué hay | Qué puede usar |
|---|---|---|
| `src/domain/` | Entidades, reglas y motores de simulación | Nada de fuera |
| `src/application/` | Casos de uso, máquinas de estados y puertos | El dominio |
| `src/infrastructure/` | Lo que lee el disco y guarda en el navegador | El dominio y los puertos |
| `src/ui/` | Componentes de Astro, islas de React y movimiento | El dominio y la aplicación |
| `src/ui/composicion/` | El único sitio donde se conectan las piezas | Todo |
| `src/pages/` | Las direcciones del sitio: solo componen | Todo |

Dos herramientas independientes comprueban la regla:

- **El compilador.** `tsconfig.dominio.json` compila `src/domain` y `src/application` sin biblioteca DOM ni tipos de Node. Escribir `window` o `process` en esas capas es un error de tipos.
- **El linter.** `eslint-plugin-boundaries` rechaza cualquier importación que apunte hacia fuera, y cualquier paquete de npm desde el dominio o la aplicación.

El dominio tampoco lee el reloj ni genera azar: los recibe. Por eso una simulación puede retroceder, repetirse y compararse.

Los nombres de las capas van en inglés, que es como se conocen; el vocabulario del problema va en español (`Hito`, `Laboratorio`, `Capitulo`), porque es el que usan el libro y quien lo lee.

### Tres almacenes

Las páginas se construyen con tres puertos, definidos en `src/application/libro/libro.ts`. La **biblioteca** da las obras y la historia. El **contenido** da lo que hemos escrito: plan, términos, mitos, láminas, fórmulas y el índice de conexiones. La **evidencia** da los resultados guardados de cada programa. Cada uno lo implementa un adaptador en `src/infrastructure/`, se abre una vez por construcción y se comprueba al abrirlo, así que una página nunca recibe una referencia rota.

| Puerto | Adaptador | Se abre con |
|---|---|---|
| `Biblioteca` | `src/infrastructure/biblioteca/biblioteca.ts` | `abrirBiblioteca()` |
| `Contenido` | `src/infrastructure/contenido/contenido.ts` | `abrirContenido()` |
| `Evidencia` | `src/infrastructure/evidencia/evidencia.ts` | `abrirEvidencia()` |

Para nombrar y enlazar un elemento cualquiera hay dos funciones: `crearRotulador`, que da su título y dónde está, y `direccionDe`, que da su dirección.

### Estados en reductores tipados, sin XState

Las máquinas de estados son reductores sobre uniones discriminadas, con comprobación de exhaustividad en compilación. XState aporta actores, estados paralelos e inspector visual; nuestras máquinas son pequeñas y lo que más necesitamos es poder probarlas con propiedades, algo inmediato en una función pura.

## Alternativas descartadas

- **Carpetas por funcionalidad con todo dentro.** Cómodo al principio, pero nada impide que un motor acabe leyendo `document`.
- **Paquetes separados en un monorepo.** Daría la misma garantía con más ceremonia: versiones, compilaciones y configuración por paquete.

## Consecuencias

Hay más archivos y algún tipo se traduce en la frontera. A cambio, los motores se prueban en milisegundos y admiten *mutation testing*.
