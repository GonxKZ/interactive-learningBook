# 0020. Los dibujos se miden en las máquinas de GitHub

**Estado:** aceptada · **Fecha:** 2026-12-24

## Contexto

Para saber si un simulador está bien hay que abrirlo en Chrome en cinco condiciones, llevarlo por todos sus momentos y medirlo en cada uno. Son un par de minutos si no hay nada más en marcha. En un portátil donde trabajan varios a la vez, la cola ha llegado a pasar de una hora, y mientras tanto se deja de mirar.

## Decisión

`medir.yml` mide en GitHub lo que se le pida, en cualquier rama y sin abrir un PR. Recibe qué dibujos y en qué archivo están sus pruebas, y pasa las mismas que después se exigirán para fusionar. Si se le piden fotos, devuelve cinco de cada dibujo: varios momentos en una hoja, el teléfono, la letra al doble, el tema oscuro y su página en el libro. Tarda unos tres minutos, con uno o con cuatro a la vez.

Las fotos son para mirarlas. La geometría dice si algo se pisa o no cabe, pero no si se entiende ni si es bonito.

## Alternativas descartadas

- **Medir menos en local y dejar el resto para el PR.** El fallo aparece igual, veinte minutos después y con el trabajo de otros esperando.
- **Un servicio que compare capturas.** Dice qué ha cambiado desde la última vez, y el [ADR 0014](0014-auditoria-visual.md) cuenta por qué eso no basta.

## Consecuencias

Hay que confirmar los cambios para medirlos. Y las máquinas son las mismas que usan los PR, así que conviene pedir de una vez todos los dibujos que se tengan.
