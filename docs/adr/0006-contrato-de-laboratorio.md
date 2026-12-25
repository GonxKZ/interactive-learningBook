# 0006. Un laboratorio es un reductor puro con historial

**Estado:** aceptada, y revisada el mismo día para dividir cada laboratorio en mesas · **Fecha:** 2026-12-16

## Contexto

Los doce laboratorios deben poder reproducirse, pausarse, avanzar y retroceder paso a paso, reiniciarse, compararse lado a lado, pedir una predicción antes de revelar el resultado e imprimirse. Si cada uno lo resuelve a su manera habrá doce interfaces distintas y doce colecciones de errores.

Unos se desarrollan solos (un recolector de basura) y otros avanzan por decisiones del lector (cortar la red en mitad de una elección de Raft).

Casi ningún laboratorio es una sola simulación. El de la CPU reúne la ejecución fuera de orden, el predictor de saltos, la caché, la coherencia y la prueba SB; el de la memoria de un proceso, la disposición de una struct, el mapa del proceso, los asignadores y los errores de memoria. Cada una tiene su estado, sus acciones y su capítulo.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/un-simulador-oscuro.svg">
  <img src="../diagramas/un-simulador.svg" alt="Un simulador por dentro. Alguien elige una acción, o la elige el piloto automático. El motor la aplica al estado y da un estado nuevo y lo que ha pasado. El dibujo enseña ese estado. Todos los estados quedan en una historia por la que se avanza y se retrocede; actuar desde un paso anterior abre otra historia." width="838">
</picture>

Un laboratorio reúne una o varias **mesas**. Cada mesa es una simulación completa: su ficha (qué reproduce del sistema real, qué omite y en qué fuentes se apoya), sus escenas y un **motor** puro:

```ts
interface Motor<Configuracion, Estado, Accion, Suceso> {
  id: IdMotor;                                    // «lab02/cache» o «ins-semaforo», como su carpeta
  iniciar(configuracion): Estado;
  reducir(estado, accion): { estado; sucesos };   // total, puro, determinista
  siguiente(estado): Accion | null;               // piloto automático; null = ha terminado
  alternativas?(estado): readonly Accion[];       // todo lo que podría pasar ahora
  describir(accion, estado): string;              // «El hilo 1 ejecuta x = 1»
  reloj?: {
    momento(estado): number;                      // ciclo, milisegundo, instrucción
    describir(momento): string;                   // «ciclo 40»
  };
  narrar(suceso): Narracion;                      // qué ha pasado, en español, y a qué piezas
  piezas(estado): readonly IdPieza[];             // qué hay en pantalla
  examinar(estado, id): PiezaViva | null;         // qué es cada pieza y con qué se relaciona
  invariantes: readonly Invariante<Estado>[];     // lo que siempre debe ser cierto
}
```

Un **instrumento**, la simulación pequeña que vive dentro de un capítulo, es una sola mesa con el mismo contrato.

Todo lo demás se deduce de ahí y se escribe **una vez**:

- **Reproducir** es aplicar `siguiente` a intervalos. **Decidir** es aplicar una acción del lector. Ambas cosas alimentan el mismo historial, y `describir` dice qué hace cada acción antes de aplicarla, para elegir entre alternativas y para leer la historia.
- **Retroceder** es mover el cursor por el historial. Actuar desde un punto anterior abandona el futuro que había, como en un editor.
- **Comparar** es tener dos historiales, con configuraciones distintas o bifurcados desde el mismo punto, y moverlos juntos o por separado. Dos historias se alinean por el momento de su `reloj`: el ciclo 40 de una con el ciclo 40 de la otra, aunque una haya dado más pasos.
- **Predecir** congela la reproducción hasta que el lector se compromete con una respuesta. La respuesta correcta **la calcula el motor**, nunca se escribe a mano. Cada pregunta dice de qué finales sale (`segun`): `'esta-historia'` entrega `[final]`, `'las-dos-historias'` entrega `[primera, segunda]` y `'todas-las-historias'` entrega todos los finales que `historias.ts` recorre con `alternativas`. Cada final trae el camino que lleva hasta él, así que el libro puede enseñar paso a paso la historia que contesta la pregunta. Cuando un laboratorio necesita la historia más corta hasta una condición intermedia (por ejemplo, dos hilos dentro de una sección crítica o un invariante roto), usa `buscarCamino` o `caminoMasCorto` en `historias.ts`, sin esperar a un final ni repetir estados ya vistos.
- **Configurar** es elegir algo antes de arrancar la máquina: el tamaño de la caché, cuántos hilos hay, el orden de memoria de una operación, el programa que se ejecuta. Cambiarlo llama a `iniciar` con la configuración nueva y empieza otra historia desde el paso 0, con sus búsquedas recalculadas. Lo que pasa con la máquina en marcha es una acción de `reducir`: que avance un hilo, que se pierda un paquete, que un bit cambie. En caso de duda, piensa en la máquina de verdad: si para cambiarlo habría que pararla, es configuración.
- **Preguntar por qué** es buscar hacia atrás el último paso en el que cambió una pieza: su valor, su sitio, sus partes o aquello con lo que se relaciona (`haCambiado`). Funciona para cualquier elemento de cualquier laboratorio sin escribir nada específico (véase el [ADR 0012](0012-laminas-hechas-de-piezas.md)). Para eso, una pieza conserva su identificador toda la vida: cuando un objeto pasa de la generación joven a la vieja cambia su `padre`, no su nombre. Si un paso cambia varias piezas a la vez, cada suceso puede decir a cuáles afecta, y a cada una se le cuenta lo suyo.
- **Imprimir** es renderizar unos pocos fotogramas elegidos. Como el motor es puro, ocurre al construir la página.
- **Probar** es lanzar acciones al azar y exigir después de cada una los invariantes, una anatomía completa, narraciones bien escritas y estados que son datos planos. Un mismo arnés lo comprueba en todas las mesas. También recorre todos los estados a los que se puede llegar, hasta un límite, y dice si eran todos: un invariante que se cumple en todos se cumple siempre.

Cada escenario tiene un **horizonte**: los pasos que dura como mucho. Un consenso o un bucle de juego no terminan nunca, y sin ese límite no habría un momento en el que dar la respuesta.

Una historia que llega al horizonte sin terminar está **cortada**, y no vale para decir que algo no puede ocurrir. Con un horizonte de tres pasos parecería que dos hilos con búfer de escritura nunca leen cero a la vez, porque esa historia necesita cuatro. Por eso la construcción se detiene si alguna historia queda cortada, salvo que la pregunta se limite al horizonte (`hastaElHorizonte`) y el libro lo diga al lado.

**Dónde vive cada cosa.** La portada de un laboratorio, con su título, su resumen y el orden de sus mesas, está en `src/domain/laboratorios/lab02/laboratorio.ts`. Cada mesa ocupa una carpeta a su lado, se llama como ella (`lab02/cache`) y se exporta desde `lab02/cache/mesa.ts`; su vista está en `src/ui/laboratorios/lab02/cache/Vista.tsx`. Un instrumento vive en `src/domain/instrumentos/ins-…/instrumento.ts`, con su vista en `src/ui/instrumentos/ins-…/Vista.tsx`. El registro los encuentra por esa convención: nadie mantiene una lista.

**Los capítulos citan la escena.** Dentro de una mesa, cada escena tiene un nombre propio, y un capítulo la cita junto con su mesa: `<Laboratorio id="lab02" escena="cache/cuatro-recorridos">`. Basta el nombre de la escena si ninguna otra mesa del laboratorio tiene una que se llame igual; si varias lo comparten, como las escenas `libre`, la construcción falla y da las opciones. Una escena de una mesa que falta por hacer se puede citar si la portada nombra esa mesa en `previstas`. El navegador descarga solo el motor y la vista de esa mesa. La página del laboratorio enseña todas sus mesas, y el lector pasa de una a otra sin perder lo que había hecho en la anterior.

Las mesas tienen estados distintos y no caben en una misma lista sin perder los tipos. Por eso cada una se **registra** con `registrar(mesa)`, que la envuelve: quien recorre la lista entrega una función que sirva para cualquiera y dentro de ella los tipos vuelven a encajar.

## Alternativas descartadas

- **Traza precalculada completa.** Sencilla, pero no admite decisiones del lector a mitad de la simulación.
- **Motor con estado interno y método `undo`.** Retroceder exige escribir la inversa de cada operación, y equivocarse en alguna.
- **Un motor por laboratorio.** Su estado sería la unión de cinco simulaciones que no se tocan: las pruebas tendrían que recorrerlas a la vez y el navegador las descargaría juntas aunque el capítulo use una.
- **La unidad del momento como dato** (`unidad: 'ciclo'`). No distingue «ciclo 40» de «40 ms» ni sabe escribir tiempos con decimales; una función que lo lee, sí.

## Consecuencias

La configuración, el estado y las acciones son datos planos, sin clases ni funciones, para poder compararlos, guardarlos y enviarlos a otro hilo. El estado debe compartir estructura entre pasos. La historia guarda un estado cada pocos pasos y rehace los demás cuando se le piden.
