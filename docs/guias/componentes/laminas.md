# Cómo se hace una lámina

Una lámina es un plano del libro hecho de piezas con nombre propio. Quien la mira puede señalar cada pieza para ver con qué se relaciona, abrir su ficha con las cifras y las fuentes, acercarse a sus partes, seguir un recorrido paso a paso o quitarla para ver qué deja de funcionar. Sin JavaScript y en papel se lee entera: el dibujo lleva números en sus piezas y debajo aparece la leyenda completa.

Las decisiones de diseño están en el [ADR 0012](../../adr/0012-laminas-hechas-de-piezas.md). Esta guía explica cómo concebir, escribir, dibujar y comprobar una lámina nueva.

## Dónde va cada archivo

Cada lámina vive en su propia carpeta, con el mismo nombre que su identificador (`lam-…`):

```text
contenido/laminas/lam-linea-de-cache/
  lamina.ts     datos: piezas, relaciones, recorridos, fuentes y qué deja fuera
  dibujo.tsx    el dibujo compuesto con el juego de primitivas
```

El registro (`src/ui/anatomia/registro.ts`) recoge todas las carpetas por convención: no hace falta dar de alta la lámina en ningún índice. Dentro de un capítulo se incrusta así:

```mdx
<Lamina id="lam-linea-de-cache" pieza="indice" />
```

Los atributos `pieza` y `recorrido` son opcionales. Si el identificador de la lámina, de la pieza o del recorrido no existe, la construcción se detiene con el motivo. En su propia página (`/laminas/<id>/`), cada pieza tiene ancla directa (`/laminas/lam-linea-de-cache/#indice`).

## Cómo se concibe

Antes de colocar una sola caja, fija cuatro cosas en `lamina.ts`:

1. **La pregunta que responde.** Una pregunta concreta que el lector pueda contestar tras explorar el dibujo («¿Cómo encuentra un núcleo Zen 4 los bytes que pide una carga dentro de su caché L1 de datos?»).
2. **La jerarquía de piezas.** Cada pieza lleva un `id` plano y un `padre` (`null` si está arriba del todo). Si una pieza se mueve a otro contenedor, su `id` no cambia y los enlaces desde los capítulos no se rompen. Cuando una estructura se repite (64 conjuntos, 8 vías), se dibuja una muestra y se declara `familia` con cuántas hay y en qué se distinguen.
3. **Las relaciones con los dieciséis verbos.** Cada vínculo explica en una frase qué viaja o qué depende de qué. Si una disciplina tiene un nombre más preciso, se declara en `matices`. Las relaciones `necesita` gobiernan «¿Y si no estuviera?»; cuando un elemento soporta bajas hasta un mínimo, se declara `quorum: { grupo, minimo }`.
4. **Los recorridos y lo que queda fuera.** Cada lámina lleva al menos un recorrido paso a paso (mínimo dos pasos) y una lista honesta (`omite`) de lo que el dibujo deja fuera para no mentir por omisión. Toda cifra lleva su clase de verdad (`categoria`) y su cita verificada en el catálogo.

## Cómo se dibuja

El dibujo se escribe en `dibujo.tsx` con las primitivas de `#ui/dibujo/primitivas.tsx`:

- `<Lienzo ancho alto titulo descripcion>`: fija el sistema de coordenadas y los textos accesibles del SVG.
- `<Bloque pieza? x y ancho alto rotulo? detalle? trama? linea?>`: una caja; los bloques hijos se colocan en coordenadas relativas a su padre. Todo lo que lleva `pieza` se empareja con su ficha de `lamina.ts`.
- `<Celdas>`, `<Bus>`, `<Flecha>`, `<Cota>`, `<Rotulo>`, `<Capa>`: rejillas de bytes o campos, buses con anchura, trazos con puntas según verbo, cotas y anotaciones.

No escribas colores ni tamaños en píxeles fuera de las primitivas: el color, el tema claro/oscuro, las tramas y los cinco tipos de línea salen de los tokens (`#ui/estilo/tokens.css`). Al construir, `componer` mide cada rótulo con las métricas reales de las letras del libro (`Estratos Interfaz`, `Estratos Código`, `Estratos Texto`) y coloca llamadas cuando un texto no cabe dentro de su bloque.

Los vínculos entre piezas no se dibujan a mano: `trazarVinculos` los calcula al construir para cada vista (el dibujo entero y cada pieza que tiene partes), esquivando piezas y rótulos y colocando el verbo donde cabe.

## Qué se comprueba al construir y en el navegador

`componerLamina` rechaza cualquier lámina con alguno de estos defectos:

- Una pieza declarada en `lamina.ts` que no aparece con `pieza="…"` en `dibujo.tsx`, o al revés.
- Una pieza dibujada dentro de un contenedor que no coincide con su `padre` en `lamina.ts`.
- Una pieza sin explicación (`queEs` o `porQue`), una pieza aislada sin relaciones o una lámina sin recorridos.
- Un rótulo que se sale del lienzo, pisa otro rótulo o no cabe ni con llamada.
- Un vínculo entre dos piezas que no encuentra pasillo para rodear los obstáculos.
- Un encadenamiento a otra lámina (`abre`) que no existe, es más grande que la actual (`metros`) o forma un ciclo.

Además, `pruebas/navegador/anatomia.navegador.ts` abre la lámina en Chrome en los seis anchos (320, 390, 768, 1.024, 1.440 y 1.920 px) y los dos temas, recorre piezas con ratón y teclado, prueba «¿Y si no estuviera?» y los recorridos, y comprueba que el mismo controlador `<anatomia-viva>` funciona igual sobre un SVG, sobre código coloreado y sobre una tabla HTML con atributos `data-pieza`.

## Errores típicos

- **Pegar dos bloques sin pasillo.** Si dos piezas conectadas no dejan espacio entre cajas vecinas, `trazarVinculos` no podrá sacar la línea y avisará en la construcción. Deja al menos 20 unidades entre grupos que intercambian vínculos.
- **Poner texto demasiado largo en un bloque estrecho.** Si un rótulo no cabe ni partiendo líneas ni sacando llamada, dale más anchura al bloque o acorta el rótulo del dibujo y deja el detalle en la ficha.
- **Olvidar el tamaño real (`metros`) al enlazar láminas.** Si una pieza abre otra lámina con `abre`, ambas deben declarar `metros` y la hija tiene que ser menor o igual que la madre.
- **Usar `necesita` cuando la pieza solo acelera.** «¿Y si no estuviera?» apaga en cadena lo que declara `necesita`. Si sin una pieza la máquina sigue funcionando más lenta (por ejemplo, una microetiqueta o una caché), explícalo en `sinElla` y no pongas `necesita`.
- **Escribir el género equivocado o muletillas.** Consulta `.equipo/REPARTO.md` (la TLB, la MMU, la ABI) y `.equipo/NATURALIDAD.md` antes de dar los textos por buenos.
