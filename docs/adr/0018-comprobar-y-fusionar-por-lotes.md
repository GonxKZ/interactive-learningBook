# 0018. Comprobar y fusionar por lotes

**Estado:** aceptada · **Fecha:** 2026-12-24 · Amplía el [ADR 0011](0011-ramas-y-fusiones.md)

## Contexto

Comprobar un Pull Request entero ocupa unas veinte máquinas de GitHub durante cerca de media hora, y no hay más de veinte a la vez. Cuando en un día se acaban treinta cambios, comprobarlos de uno en uno son quince horas de espera. Además, cada fusión deja vieja la comprobación de todos los que siguen abiertos.

## Decisión

Cada rama pasa primero una comprobación corta, que GitHub hace en unos cinco minutos (`entrega.yml`): el formato, los tipos, las capas, el contenido, la prosa y las pruebas de los dibujos, las láminas, los simuladores y los programas que cambia. Con eso y la lectura de otra persona, el cambio está listo.

Los que están listos se mezclan en una rama aparte, `test/lote-31` por ejemplo, con un *merge commit* para cada uno. Esa rama tiene su propio PR y pasa una sola vez todas las comprobaciones. Al fusionarla, GitHub ve en `main` los commits de cada PR y los da a todos por fusionados, así que ninguno pierde su historia ni su conversación.

Si algo falla, el nombre de la prueba suele decir de quién es. Un arreglo de dos líneas se hace en la misma rama. Si hace falta pensarlo, se saca ese cambio, entra en el lote siguiente y los demás no esperan.

En un PR suelto, la mutación se pasa antes de fusionar. En un lote va después. Ocupa hasta seis máquinas, y lo que descubre son pruebas que no se enteran de un error, que no estropean el libro que se publica. Lo que baja del 75 % se corrige en un PR propio. Por eso el trabajo «Lista para fusionar» puede estar en rojo cuando se fusiona un lote, y es el único que puede.

## Alternativas descartadas

- La cola de fusión de GitHub. Hace algo parecido sin ayuda de nadie, pero solo existe para repositorios de una organización.
- Fusionar con la comprobación corta. `main` dejaría de ser publicable en cuanto dos cambios correctos por separado se estorbaran juntos. Ocurre a menudo: una prueba nueva y un dibujo de otra rama, los dos en verde, y al juntarlos la prueba encuentra en el dibujo un fallo que nadie había mirado.
- Mirar solo lo que ha cambiado. Se hace para los dibujos y las láminas. Para el libro entero no sirve, porque un cambio en una hoja de estilos puede mover la página de cualquier capítulo.

## Consecuencias

Un lote que falla retiene a todos los que lleva hasta que se arregla o se saca el culpable. Conviene que no sean más de treinta, y que lo que toca el libro entero vaya en uno pequeño.
