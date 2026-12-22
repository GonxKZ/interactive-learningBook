# La página de lectura

Qué envuelve a cada capítulo, de dónde sale cada cosa y cómo ver el tuyo mientras lo escribes.

## Lo que pone la página por ti

Un capítulo es solo su texto. El archivo `contenido/v2/procesos.mdx` empieza directamente por el primer párrafo, sin título ni datos arriba. Lo demás sale del plan (`contenido/plan/volumen-2.ts`):

| En la página | Sale de |
|---|---|
| Título, número y pregunta | La ficha del capítulo en el plan |
| «Conviene leer antes…» | `prerrequisitos` |
| «Se lee bien junto a…» | `dialogaCon` |
| Capítulo anterior y siguiente | El orden del plan |
| Índice del capítulo | Tus titulares `##` y `###` |
| Números de las citas | El orden en que las escribes |

Un capítulo del plan que aún no está escrito se nombra sin enlace.

## Las notas

`<Nota>` va al margen, a la altura del párrafo que tiene debajo, si es corta: hasta 80 palabras de las que se ven, sin código, listas ni tablas. Una más larga se queda entre los párrafos. En una pantalla sin sitio para el margen, todas van entre los párrafos.

## Las tablas

Las de Markdown se reparten solas. Las palabras se parten por sílabas, nunca por cualquier letra, y si una tabla no cabe se desplaza dentro de su marco.

## Referencias rotas

La página comprueba cada `<T>`, `<Define>`, `<F>`, `<C>`… y dice el archivo y la línea de lo que no encaja:

```
contenido/v2/ambito-y-vida.mdx:71: <Define id="identificador">: no hay ningún término «identificador».
```

- Al publicar (`pnpm build`), una referencia rota detiene la construcción.
- Mientras escribes (`pnpm dev`, o `ESTRATOS_BORRADOR=1 pnpm build`), el capítulo se ve igual y la lista de lo que falta aparece encima del texto.
- Un `<T>` de un término que el plan encarga a otro capítulo no es un error aunque nadie lo haya escrito todavía. Su ficha dice qué capítulo lo explicará.

## Ver un capítulo de prueba

Sin tocar `contenido/`, con los de `pruebas/pagina/`:

```bash
ESTRATOS_CAPITULOS=./pruebas/pagina pnpm build
```

En un libro de prueba, los ejemplos de código que no existen dejan su hueco en vez de detener la construcción.

## Para quien toca la página

| Archivo | Qué lleva |
|---|---|
| `src/ui/armazon/Documento.astro` | Lo común a todas: cabeza, tema, letra, barra |
| `src/ui/armazon/Capitulo.astro` | Índice, apertura, texto y vecinos |
| `src/ui/armazon/pagina.ts` | Todo el JavaScript: tema, índice al día, tablas anchas |
| `src/ui/estilo/prosa.css` | El texto corrido |
| `src/ui/composicion/libro.ts` | Abre la biblioteca, el contenido y la evidencia para las páginas |

Los estilos de la página van dentro del HTML. Sin JavaScript se lee, se navega y se imprime todo; los mandos que lo necesitan llevan `data-solo-js` y no aparecen.

`pagina.ts` avisa por el [canal de lectura](../adr/0015-dos-sentidos-de-lectura.md) cada vez que se llega a un apartado (`{ tipo: 'llegar', seccion: 'procesos#fork' }`). Con `t` se cambia de tema.

Las pruebas están en `pruebas/navegador/lectura.navegador.ts`. Construyen un capítulo y lo abren en Chrome de 320 a 1920 px, con la letra al 200 %, sin JavaScript y con teclado.
