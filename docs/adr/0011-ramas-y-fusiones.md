# 0011. Ramas cortas, PR siempre y *merge commits*

**Estado:** aceptada · **Fecha:** 2026-12-16 · Cómo se comprueban varios a la vez está en el [ADR 0018](0018-comprobar-y-fusionar-por-lotes.md)

## Contexto

Decenas de paquetes de trabajo avanzan a la vez. El historial debe explicar por qué cada línea es como es.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/un-cambio-oscuro.svg">
  <img src="../diagramas/un-cambio.svg" alt="El camino de un cambio en siete pasos. Una rama con su propia carpeta, el trabajo y sus pruebas, el Pull Request, la lectura de otra persona, las comprobaciones de GitHub, la fusión en main y, al final, la prueba de las pruebas. Si alguien encuentra un fallo, se vuelve al segundo paso." width="838">
</picture>

- `main` siempre es publicable y solo recibe cambios por Pull Request.
- Cada paquete de trabajo tiene una rama, un árbol de trabajo (`git worktree`) y **directorios en propiedad exclusiva**. Dos paquetes simultáneos no tocan el mismo archivo; lo común se congela antes de repartir.
- Los registros compartidos (laboratorios, capítulos, términos) se descubren por convención de rutas. Añadir una pieza no obliga a editar una lista central, que sería un conflicto garantizado.
- Se fusiona con *merge commit*, sin aplastar. Cada commit es atómico y debe sobrevivir.
- Quien revisa no es quien escribe, e intenta refutar el trabajo: la carga de la prueba es del autor.

## Alternativas descartadas

- ***Squash and merge*.** Historial más corto, pero convierte un mes de decisiones en una línea.
- **Una rama de integración de larga vida.** Retrasa los conflictos hasta que son caros. La rama de un lote dura unas horas y desaparece al fusionarse.

## Consecuencias

El historial se lee con `git log --first-parent` para la visión general y sin esa opción para el detalle.
