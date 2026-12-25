# 0014. Los defectos visuales se miden

**Estado:** aceptada, y revisada el 2026-12-24 para contar cómo quedó · **Fecha:** 2026-12-16

## Contexto

No puede haber defectos visuales. Son cientos de páginas, con cientos de dibujos hechos a mano, en varios anchos, dos temas, texto ampliado e impresión: decenas de miles de combinaciones. Nadie puede mirarlas todas, y menos después de cada cambio.

Pero casi todos los defectos visuales son geométricos, y la geometría se puede calcular.

## Decisión

Un **auditor** abre cada página en Chrome y la mide. La construcción no se acepta con un solo defecto.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/auditoria-oscuro.svg">
  <img src="../diagramas/auditoria.svg" alt="Cómo se buscan los defectos visuales. Una página de ejemplo con cinco: dos textos que se pisan, uno cortado, uno que casi no se ve, un botón demasiado pequeño para el dedo y una tabla que se sale por la derecha. La auditoría abre cada página en 27 condiciones, la recorre entera, la mide y deja un informe con la imagen de cada defecto." width="838">
</picture>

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

Ocho anchos, de 320 a 1920 px, en claro y en oscuro; el texto al doble; movimiento reducido; colores forzados; sin JavaScript, y en papel. Son 27 condiciones por página, y la [guía](../guias/auditoria-visual.md) las enumera.

### En qué estados

El auditor mide cada página tal como se abre. Eso deja fuera casi todo lo interesante de una lámina o de un simulador, que cambia cuando alguien lo toca. De esos estados se ocupan dos pruebas aparte, que usan la misma geometría:

- `pruebas/navegador/laminas.navegador.ts` elige cada pieza, entra en cada una y da cada paso de cada recorrido.
- `pruebas/navegador/vistas.navegador.ts` lleva cada simulador por todos los momentos de todas sus escenas.

### Excepciones

Un solapamiento intencionado se declara en el propio elemento con `data-auditoria="permite-solape: motivo"`. Las excepciones se cuentan, se listan en el informe y se revisan como código.

## Alternativas descartadas

- **Comparar capturas.** Detecta que algo ha cambiado, no que esté mal, y en páginas nuevas no hay con qué comparar. Al principio se pensó hacerlo con los componentes comunes, y no hizo falta: las medidas encuentran lo mismo y dicen qué falla.
- **Solo revisar a ojo.** Hace falta para lo que no se puede medir, como que algo sea feo, confuso o torpe. Pero a ojo no se revisan decenas de miles de combinaciones.

## Consecuencias

El auditor es lento: en cada PR se aplica a las páginas afectadas y, antes de publicar, a todas. Y obliga a dibujar con cuidado: un rótulo que no cabe no se arregla encogiéndolo.
