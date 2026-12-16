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
  narrar(suceso): Narracion;                      // qué ha pasado, en español
  piezas(estado): readonly IdPieza[];             // qué hay en pantalla
  examinar(estado, id): Examen | null;            // qué es cada pieza y con qué se relaciona
  invariantes: readonly Invariante<Estado>[];     // lo que siempre debe ser cierto
}
```

Todo lo demás se deduce de ahí y se escribe **una vez**:

- **Reproducir** es aplicar `siguiente` a intervalos. **Decidir** es aplicar una acción del lector. Ambas cosas alimentan el mismo historial.
- **Retroceder** es mover el cursor por el historial. Actuar desde un punto anterior abandona el futuro que había, como en un editor.
- **Comparar** es tener dos historiales, con configuraciones distintas o bifurcados desde el mismo punto, y moverlos juntos o por separado.
- **Predecir** congela la reproducción hasta que el lector se compromete con una respuesta. La respuesta correcta **la calcula el motor**, nunca se escribe a mano.
- **Preguntar por qué** es buscar hacia atrás el último paso en el que cambió el valor de una pieza. Funciona para cualquier elemento de cualquier laboratorio sin escribir nada específico (véase el [ADR 0012](0012-laminas-hechas-de-piezas.md)).
- **Imprimir** es renderizar unos pocos fotogramas elegidos. Como el motor es puro, ocurre al construir la página.
- **Probar** es lanzar acciones al azar y exigir los invariantes después de cada una.

## Alternativas descartadas

- **Traza precalculada completa.** Sencilla, pero no admite decisiones del lector a mitad de la simulación.
- **Motor con estado interno y método `undo`.** Retroceder exige escribir la inversa de cada operación, y equivocarse en alguna.

## Consecuencias

El estado debe ser inmutable y compartir estructura, o un historial largo ocupará demasiado. Los motores que lo necesiten guardarán puntos de control.
