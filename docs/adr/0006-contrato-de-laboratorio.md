# 0006. Un laboratorio es un reductor puro con historial

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Los doce laboratorios deben poder reproducirse, pausarse, avanzar y retroceder paso a paso, reiniciarse, compararse lado a lado, pedir una predicción antes de revelar el resultado e imprimirse. Si cada uno lo resuelve a su manera habrá doce interfaces distintas y doce colecciones de errores.

Unos se desarrollan solos (un recolector de basura) y otros avanzan por decisiones del lector (cortar la red en mitad de una elección de Raft).

## Decisión

Un laboratorio es un **motor** puro:

```ts
interface Motor<Configuracion, Estado, Accion, Suceso> {
  iniciar(configuracion): Estado;
  reducir(estado, accion): { estado; sucesos };   // total, puro, determinista
  siguiente(estado): Accion | null;               // piloto automático; null = ha terminado
  alternativas?(estado): readonly Accion[];       // todo lo que podría pasar ahora
  momento?(estado): number;                       // ciclo, milisegundo, instrucción
  narrar(suceso): Narracion;                      // qué ha pasado, en español
  piezas(estado): readonly IdPieza[];             // qué hay en pantalla
  examinar(estado, id): PiezaViva | null;         // qué es cada pieza y con qué se relaciona
  invariantes: readonly Invariante<Estado>[];     // lo que siempre debe ser cierto
}
```

Todo lo demás se deduce de ahí y se escribe **una vez**:

- **Reproducir** es aplicar `siguiente` a intervalos. **Decidir** es aplicar una acción del lector. Ambas cosas alimentan el mismo historial.
- **Retroceder** es mover el cursor por el historial. Actuar desde un punto anterior abandona el futuro que había, como en un editor.
- **Comparar** es tener dos historiales, con configuraciones distintas o bifurcados desde el mismo punto, y moverlos juntos o por separado. Dos historias se alinean por su `momento`: el ciclo 40 de una con el ciclo 40 de la otra, aunque una haya dado más pasos.
- **Predecir** congela la reproducción hasta que el lector se compromete con una respuesta. La respuesta correcta **la calcula el motor**, nunca se escribe a mano. Cada pregunta dice de qué finales sale: «¿cuántos fallos habrá?» se contesta con el final de esta historia; «¿pueden los dos hilos leer cero?», con los de todas las historias posibles, que `historias.ts` recorre con `alternativas`. Cada final trae el camino que lleva hasta él, así que el libro puede enseñar paso a paso la historia que contesta la pregunta.
- **Preguntar por qué** es buscar hacia atrás el último paso en el que cambió una pieza: su valor, su sitio, sus partes o aquello con lo que se relaciona (`haCambiado`). Funciona para cualquier elemento de cualquier laboratorio sin escribir nada específico (véase el [ADR 0012](0012-laminas-hechas-de-piezas.md)). Para eso, una pieza conserva su identificador toda la vida: cuando un objeto pasa de la generación joven a la vieja cambia su `padre`, no su nombre.
- **Imprimir** es renderizar unos pocos fotogramas elegidos. Como el motor es puro, ocurre al construir la página.
- **Probar** es lanzar acciones al azar y exigir los invariantes después de cada una.

Cada escenario tiene un **horizonte**: los pasos que dura como mucho. Un consenso o un bucle de juego no terminan nunca, y sin ese límite no habría un momento en el que dar la respuesta.

Una historia que llega al horizonte sin terminar está **cortada**, y no vale para decir que algo no puede ocurrir. Con un horizonte de tres pasos parecería que dos hilos con búfer de escritura nunca leen cero a la vez, porque esa historia necesita cuatro. Por eso la construcción se detiene si alguna historia queda cortada, salvo que la pregunta se limite al horizonte (`hastaElHorizonte`) y el libro lo diga al lado.

Los doce motores tienen estados distintos y no caben en una misma lista sin perder los tipos. Por eso se **registran** con `registrar(laboratorio)`, que los envuelve: quien recorre la lista entrega una función que sirva para cualquiera y dentro de ella los tipos vuelven a encajar.

## Alternativas descartadas

- **Traza precalculada completa.** Sencilla, pero no admite decisiones del lector a mitad de la simulación.
- **Motor con estado interno y método `undo`.** Retroceder exige escribir la inversa de cada operación, y equivocarse en alguna.

## Consecuencias

El estado es un dato plano, sin clases ni funciones, para poder compararlo, guardarlo y enviarlo a otro hilo. Debe compartir estructura entre pasos, o un historial largo ocupará demasiado. Los motores que lo necesiten guardarán puntos de control.
