# 0005. Física de resortes propia sobre el compositor

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Toda transición debe poder interrumpirse a mitad de camino y continuar con la velocidad que llevaba. Una curva de Bézier con duración fija no puede: al interrumpirla, el elemento salta o frena en seco. Un resorte sí, porque su estado es posición **y** velocidad.

Además, las animaciones no deben depender del hilo principal: si un laboratorio está calculando, un panel tiene que seguir moviéndose con suavidad.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/resorte-oscuro.svg">
  <img src="../diagramas/resorte.svg" alt="Dos gráficas de un mismo gesto: algo se mueve y, a mitad de camino, se le pide que vuelva. Con una curva fija frena en seco en ese instante, y se nota un tirón. Con un resorte sigue un momento con la velocidad que llevaba, da la vuelta y llega sin ningún salto." width="838">
</picture>

1. **La física es dominio.** `src/domain/fisica/resorte.ts` resuelve de forma exacta la ecuación del oscilador amortiguado, `m·x″ + c·x′ + k·x = 0`, en sus tres regímenes (subamortiguado, crítico y sobreamortiguado). Dados masa, rigidez, amortiguamiento, posición y velocidad, devuelve posición y velocidad en cualquier instante. No integra paso a paso: no acumula error ni depende de los fotogramas por segundo.
2. **El movimiento corre en el compositor.** El adaptador (`src/ui/movimiento/movil.ts`) muestrea esa solución y la entrega entera a la Web Animations API como fotogramas de `translate`, `scale` y `opacity`. Se usan fotogramas porque, al soltar un gesto, el desplazamiento horizontal y el vertical pueden llevar velocidades distintas, y una sola curva `linear()` no puede expresar las dos. Nunca se animan propiedades que obliguen a recalcular la disposición.
3. **Interrumpir es volver a resolver.** Al cambiar de objetivo se lanza un resorte nuevo desde donde se ve el elemento y con la velocidad que lleva. La velocidad sale de la solución exacta. La posición, no: entre dos fotogramas el navegador dibuja una recta, y partir de la curva daría un salto de varios píxeles en una pantalla rápida.
4. **Los gestos entregan su velocidad** al resorte al soltar.
5. **`prefers-reduced-motion`** sustituye los desplazamientos por un cambio inmediato o un fundido breve. La lógica no cambia: es el mismo objetivo sin trayecto, y el fundido se interrumpe igual que cualquier otro movimiento. Si el lector lo activa con algo en marcha, llega a su sitio en el acto.
6. **En lienzo** (grafo, partículas) se usa la misma solución evaluada por fotograma.
7. **Cuándo se para.** Un resorte, en teoría, no termina nunca. Aquí se da por parado cuando la energía que le queda no basta para alejarlo del objetivo más que un umbral: un cuarto de píxel en los desplazamientos, una milésima en las escalas y cuatro milésimas en las opacidades. Como la energía solo baja, pasado ese momento no puede volver a moverse de forma visible. Cortar antes daría un salto al final.

## Alternativas descartadas

- **Motion.** Parte de la misma idea y funciona muy bien. Pero el armazón de lectura no lleva React, el presupuesto inicial es de 60 KB y necesitamos la misma física en DOM y en lienzo, probada con propiedades. Nuestra versión son unos cientos de líneas.
- **Transiciones CSS con Bézier.** Valen para un cambio de color, pero no para nada que se mueva.
- **Integración numérica por fotograma en el DOM.** Ocupa el hilo principal justo cuando más ocupado está.

## Consecuencias

Mantenemos el código nosotros. A cambio tiene leyes comprobables: un resorte siempre llega a su objetivo, la energía nunca crece, interrumpir y no cambiar de objetivo no altera la trayectoria. Lo que depende del navegador se prueba en Chrome (`pruebas/navegador/movil.navegador.ts`): se para el movimiento en más de cien instantes, se cambia de destino y se mira que nada salte.
