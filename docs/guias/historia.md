# La historia: el corte de la portada

La portada dibuja los 187 hitos del grafo en un corte: el año en horizontal y, en vertical, el volumen del capítulo que cuenta cada hito, del I (Silicio) abajo al VIII (GPU) arriba. Se dibuja entero al construir, con HTML y CSS, y se lee sin JavaScript. Con JavaScript se recorre con las flechas y se siguen las cadenas desde una ficha.

## Dónde está cada cosa

| Ruta | Qué hace |
|---|---|
| `src/domain/hipergrafo/consultas.ts` | Preguntas al grafo: de dónde viene un hito, adónde lleva, el camino más corto entre dos, los ciclos, las islas |
| `src/domain/hipergrafo/corte.ts` | Reparte los hitos de cada estrato en filas para que dos marcas de una fila estén a `separacion` años o más, con el mínimo de filas |
| `src/domain/hipergrafo/rotulos.ts` | Da a cada rótulo el acercamiento desde el que se ve sin pisar nada |
| `src/application/historia/volumenes.ts` | Los ocho volúmenes con su nombre corto y sus carpetas, como los fija el encargo |
| `src/application/historia/corte.ts` | El corte para una separación: estratos, hitos, hilos, eras y rótulos |
| `src/application/historia/portada.ts` | El modelo de la portada: desde qué ancho del marco se usa cada disposición y se ve cada rótulo y cada año |
| `src/application/historia/cadenas.ts` | De qué hitos viene cada uno y a cuáles llevó, para la ficha |
| `src/ui/historia/rotulos.ts` | El rótulo corto de cada hito |
| `src/ui/historia/anchos.ts` | Lo que ocupa cada rótulo, medido en Chrome. No se escribe a mano |
| `src/ui/historia/medidas.ts` | Las medidas del dibujo, que comparten el modelo y el CSS, y las reglas que salen del modelo |
| `src/ui/historia/Corte.astro`, `corte.css`, `corte-vivo.ts` | El dibujo y lo que hace con el teclado, el ratón y el dedo |

## Cómo se evita que dos rótulos se pisen

Nada se coloca a ojo. Cada borde del dibujo se mueve en línea recta con el acercamiento (rem por año), así que dos rótulos chocan en un solo tramo de acercamientos y ese tramo se calcula exacto. Cada rótulo recibe el acercamiento desde el que se ve: al ensanchar el marco aparecen rótulos y ninguno desaparece, dentro de una misma disposición.

Hay tres disposiciones. Con el marco ancho, dos hitos de una fila pueden estar a un año y el corte ocupa menos filas; en uno mediano, a dos años; en un móvil, a tres, con más filas y solo el número de cada estrato. Cada una empieza en el ancho que deja sus marcas a un hueco de 0,1 rem como poco. El modelo convierte cada umbral en un ancho del marco y el componente lo escribe como consulta de contenedor. Todo va en rem: si quien lee agranda la letra, el dibujo crece entero y los umbrales con él.

Por debajo de la disposición más estrecha, el plano deja de encoger y el marco se desplaza de lado.

Las pruebas lo comprueban de dos maneras:

- `portada.propiedades.ts` repite las cuentas del CSS a cualquier ancho del marco, con historias y medidas al azar: ningún rótulo pisa a otro ni se sale del plano, y las marcas no se tocan.
- `pruebas/navegador/historia/portada.navegador.ts` construye el sitio y lo mira en Chrome a 320, 390, 768, 1024, 1440 y 1920 px, en los dos temas, con la letra al doble y sin JavaScript.

## Cambiar un rótulo o la letra

1. Cambia el texto en `src/ui/historia/rotulos.ts`. Pocas palabras, en castellano salvo los nombres propios, y con las palabras de `.equipo/REPARTO.md`.
2. Vuelve a medir: `ACTUALIZAR_ANCHOS=1 pnpm navegador pruebas/navegador/historia/portada.navegador.ts`. Mide cada rótulo con la letra de la interfaz y con su respaldo, porque con `font-display: optional` puede salir cualquiera de las dos, y reserva la más ancha y un 2 % más.
3. Si falta medir un texto, la construcción se para y dice cuál.

La medida necesita la letra de la interfaz en la página. Mientras no esté, esa prueba se salta y los rótulos salen en Arial con puntos suspensivos si no caben; nunca pisan a otro, porque su caja es la misma.

## Lo que dicen los datos

- 224 vínculos unen hitos: 201 de problema a solución, 11 de influencia, 6 de contraste y 6 de memoria y hardware. Los hilos del corte y la ficha siguen solo los de problema a solución.
- Hay un solo ciclo, en 2023: CPython sin GIL y ZGC se señalan el uno al otro.
- El último hito, «El origen de este libro», no tiene vínculos y sus fuentes son los documentos privados de `00_fuentes_origen`. Su página no puede enlazarlos.
- El estrato de un hito es el volumen del capítulo que lo cuenta. Mientras el plan no lo diga, el de su primera carpeta con volumen.
