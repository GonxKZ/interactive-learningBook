# 0014. Los defectos visuales se miden

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

No puede haber defectos visuales. Son cientos de páginas, con cientos de dibujos hechos a mano, en varios anchos, dos temas, texto ampliado e impresión: decenas de miles de combinaciones. Nadie puede mirarlas todas, y menos después de cada cambio.

Pero casi todos los defectos visuales son geométricos, y la geometría se puede calcular.

## Decisión

Un **auditor** abre cada página en Chrome y la mide. La construcción no se acepta con un solo defecto.

### Qué comprueba

| Defecto | Cómo se detecta |
|---|---|
| Desborde horizontal | El documento es más ancho que la ventana |
| Texto cortado | El contenido de un elemento no cabe en su caja y el resto queda oculto |
| Solapamiento | Se cruzan los rectángulos de dos textos, o de un texto y un control, que no se contienen uno a otro |
| Texto fuera de su dibujo | Un `<text>` de SVG sale del lienzo o de la pieza que lo contiene |
| Rótulos que chocan | Dos rótulos de una misma lámina se pisan |
| Contraste insuficiente | Se calcula para cada texto, también dentro de SVG, sobre el fondo que tiene realmente detrás |
| Blanco táctil pequeño | Menos de 24 × 24 px |
| Saltos | CLS distinto de cero durante la carga y al usar cada elemento |
| Paneles fuera de la ventana | Fichas, cajones y menús abiertos que no caben |
| Letra ilegible | Cualquier texto por debajo de 11 px reales en pantalla, incluido el de los dibujos reducidos |
| Recursos rotos | Imágenes, fuentes o estilos que no cargan; errores en la consola |

### En qué condiciones

Anchos de 320, 390, 768, 1.024, 1.440 y 1.920 px; tema claro y oscuro; texto al 100 % y al 200 %; movimiento reducido; colores forzados; impresión en A4.

### En qué estados

No basta con la página recién cargada. El auditor **usa** la página: abre cada pieza de cada lámina, cada paso de cada recorrido, cada panel y cada laboratorio en todos sus escenarios, y vuelve a medir.

### Excepciones

Un solapamiento intencionado se declara en el propio elemento con `data-auditoria="permite-solape: motivo"`. Las excepciones se cuentan, se listan en el informe y se revisan como código.

Además, los componentes comunes se exhiben en una página de pruebas en todos sus estados, con capturas de referencia: un cambio de un píxel en el kit no pasa inadvertido.

## Alternativas descartadas

- **Solo comparar capturas.** Detecta que algo ha cambiado, no que esté mal; y en páginas nuevas no hay con qué comparar.
- **Solo revisar a ojo.** Hace falta para lo que no se puede medir, como que algo sea feo, confuso o torpe. Pero a ojo no se revisan decenas de miles de combinaciones.

## Consecuencias

El auditor es lento: en cada PR se aplica a las páginas afectadas y, antes de publicar, a todas. Y obliga a dibujar con cuidado: un rótulo que no cabe no se arregla encogiéndolo.
