# 0011. Ramas cortas, PR siempre y *merge commits*

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Decenas de paquetes de trabajo avanzan a la vez. El historial debe explicar por qué cada línea es como es.

## Decisión

- `main` siempre es publicable y solo recibe cambios por Pull Request.
- Cada paquete de trabajo tiene una rama, un árbol de trabajo (`git worktree`) y **directorios en propiedad exclusiva**. Dos paquetes simultáneos no tocan el mismo archivo; lo común se congela antes de repartir.
- Los registros compartidos (laboratorios, capítulos, términos) se descubren por convención de rutas. Añadir una pieza no obliga a editar una lista central, que sería un conflicto garantizado.
- Se fusiona con *merge commit*, sin aplastar. Cada commit es atómico y debe sobrevivir.
- Quien revisa no es quien escribe, e intenta refutar el trabajo: la carga de la prueba es del autor.

## Alternativas descartadas

- ***Squash and merge*.** Historial más corto, pero convierte un mes de decisiones en una línea.
- **Una rama de integración de larga vida.** Retrasa los conflictos hasta que son caros.

## Consecuencias

El historial se lee con `git log --first-parent` para la visión general y sin esa opción para el detalle.
