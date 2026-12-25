# 0021. En papel, un simulador enseña varios momentos

**Estado:** aceptada · **Fecha:** 2026-12-24

## Contexto

Un simulador impreso, o leído sin JavaScript, no se mueve. El [ADR 0006](0006-contrato-de-laboratorio.md) decidió enseñar en su lugar unos pocos momentos elegidos, que se dibujan al construir la página. Con todos ellos en el HTML, los capítulos con varios simuladores crecieron mucho. Esos dibujos eran de la cuarta parte a la mitad de los elementos de la página, y el navegador los preparaba todos aunque nadie fuera a imprimir.

## Decisión

Los momentos para el papel van dentro de un `<noscript>`. Si no hay JavaScript, el navegador los enseña como cualquier otra cosa. Si lo hay, para él son solo texto y no gastan nada. Cuando alguien va a imprimir, un guion de unas líneas (`src/ui/laboratorio/cliente.ts`) los saca de ahí justo antes.

## Alternativas descartadas

- **Dibujarlos en el momento de imprimir.** Hay que descargar entonces el motor y la vista de cada simulador del capítulo, y el navegador no espera: imprime lo que tenga.
- **Quitarlos.** Quien lee en papel se quedaría con el primer paso, que casi nunca enseña nada.
- **Esconderlos con CSS.** No se ven, pero siguen siendo elementos que hay que crear y a los que hay que aplicar los estilos.

## Consecuencias

Lo que hay dentro de un `<noscript>` no lo encuentra el buscador ni lo mide la auditoría de la página. Se mide aparte: la prueba de los simuladores los abre también como salen en papel.
