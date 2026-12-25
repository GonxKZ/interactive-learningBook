# 0004. Sitio estático con Astro 7 e islas React 19

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Un capítulo es, sobre todo, texto. Debe aparecer al instante, funcionar sin JavaScript e imprimirse. Dentro del texto hay laboratorios con mucha interacción. El presupuesto de la ruta de lectura es de 60 KB de JavaScript inicial comprimido; React con su DOM ya ocupa casi todo eso.

## Decisión

- Astro 7 genera todas las páginas como HTML estático. KaTeX y Shiki se ejecutan al construir: el navegador no recibe ningún analizador.
- Los simuladores se dibujan con React 19, dentro de un elemento propio, `<estratos-banco>`. React se descarga cuando el primero se acerca a la pantalla (`src/ui/laboratorio/cliente.ts`), no antes. Su estado inicial ya viene renderizado en el HTML.
- El armazón de lectura no usa framework. Navegación, popovers, cajón de fuentes, paleta y cambio de modo son elementos personalizados pequeños sobre capacidades nativas: `popover`, `<dialog>`, posicionamiento por anclas, View Transitions entre documentos.
- Navegación multipágina real, con `@view-transition { navigation: auto }`. Sin enrutador de cliente.

El encargo original mencionaba Astro 5 y TypeScript 5. Al empezar (diciembre de 2026) las versiones estables son Astro 7 y TypeScript 7. Adoptamos **Astro 7.5.1**, y **TypeScript 6.0.3** porque TypeScript 7 todavía no ofrece la API que necesitan `typescript-eslint` y `@astrojs/check`. Todas las opciones de rigor pedidas existen en ambas.

Astro 7 usa por defecto el procesador Sätteri; nosotros activamos `unified()` de `@astrojs/markdown-remark`, que es donde funcionan `remark-math` y nuestro complemento de fórmulas, `integraciones/formulas.ts`. No usamos `rehype-katex`: trae su propia versión de KaTeX, distinta de la que dibuja las ecuaciones interactivas, y publica en rojo las fórmulas mal escritas en lugar de detener la construcción.

## Alternativas descartadas

- Aplicación de una sola página (Vite con un enrutador y prerenderizado). Obliga a hidratar el texto, que no lo necesita.
- Preact o Solid para las islas. Ahorrarían unas decenas de KB que no están en la carga inicial, a cambio de un ecosistema de pruebas y tipos menor.
- Todo en elementos personalizados. Razonable para el armazón; penoso para un simulador de Raft.

## Consecuencias

Conviven dos formas de hacer interfaz y hay que saber cuál toca: si la página sigue siendo útil sin ello, es armazón; si es un instrumento, es isla.
