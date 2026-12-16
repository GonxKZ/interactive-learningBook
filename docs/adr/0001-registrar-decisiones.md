# 0001. Registrar las decisiones de arquitectura

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

En este proyecto trabajan a la vez muchas personas y agentes sobre módulos distintos. Sin un registro, cada cual vuelve a discutir lo mismo o, peor, decide lo contrario sin saberlo.

## Decisión

Usamos ADR breves en `docs/adr/`, numerados y en español. Cada uno contiene contexto, decisión, alternativas descartadas y consecuencias, incluidas las malas. Se escribe **antes** del código al que afecta.

Hace falta un ADR para: añadir una dependencia de ejecución, cambiar un contrato entre capas, introducir un formato de datos o relajar una comprobación de calidad.

## Consecuencias

Cambiar de idea cuesta un documento. Es deliberado: si una decisión no merece media página, probablemente no merecía cambiarse.
