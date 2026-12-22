/** Las frases de la mesa, leídas una a una. Cada una señala las piezas que cambian con ella. */
import { describe, expect, it } from 'vitest';
import { cuando, final, motor } from './_pruebas/historia.ts';
import { plan } from './_pruebas/juguete.ts';
import { alHacer, relato } from './_pruebas/leer.ts';

const DOS = plan({ bytes: 200_192, trozos: 2, streams: [1, 2], espera: 'por-evento', usar: true });

describe('lo que se cuenta mientras corre el programa', () => {
  it('dos trozos en dos streams, cada uno con su evento', () => {
    expect(relato(DOS)).toEqual([
      'El procesador encola la copia de ida del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-ida-1, trozo-1/ida, procesador]',
      'El motor de ida empieza a subir el trozo 1. Tardará 11,0 µs en mover 97,8 KiB si nada lo frena. [trozo-1/ida, motor-de-ida]',
      'El procesador encola el cálculo del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-calculo-1, trozo-1/calculo, procesador]',
      'El procesador encola la copia de vuelta del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-vuelta-1, trozo-1/vuelta, procesador]',
      'El procesador deja un evento en el stream 1, detrás del trozo 1: ocurrirá cuando la GPU llegue a él. [orden-evento-1, procesador]',
      'El procesador encola la copia de ida del trozo 2 en el stream 2. La llamada le ha costado 2,0 µs. [orden-ida-2, trozo-2/ida, procesador]',
      'El procesador encola el cálculo del trozo 2 en el stream 2. La llamada le ha costado 2,0 µs. [orden-calculo-2, trozo-2/calculo, procesador]',
      'El procesador encola la copia de vuelta del trozo 2 en el stream 2. La llamada le ha costado 2,0 µs. [orden-vuelta-2, trozo-2/vuelta, procesador]',
      'El procesador deja un evento en el stream 2, detrás del trozo 2: ocurrirá cuando la GPU llegue a él. [orden-evento-2, procesador]',
      'El procesador se para hasta que ocurra el evento que va detrás del trozo 1. [procesador]',
      'El trozo 1 ya está en la memoria de la GPU. Ha tardado 11,0 µs. [trozo-1/ida, motor-de-ida]',
      'El motor de ida empieza a subir el trozo 2. Tardará 11,0 µs en mover 97,8 KiB si nada lo frena. [trozo-2/ida, motor-de-ida]',
      'Los SM empiezan a calcular el trozo 1. Tardarán 2,0 µs. [trozo-1/calculo, sm]',
      'Los SM han calculado el trozo 1. Han tardado 2,0 µs. [trozo-1/calculo, sm]',
      'El motor de vuelta empieza a bajar el trozo 1. Tardará 11,0 µs en mover 97,8 KiB si nada lo frena. A la vez sube otro trozo, y esta copia va más despacio que a solas. [trozo-1/vuelta, motor-de-vuelta]',
      'El trozo 2 ya está en la memoria de la GPU. Ha tardado 11,0 µs. [trozo-2/ida, motor-de-ida]',
      'Los SM empiezan a calcular el trozo 2. Tardarán 2,0 µs. [trozo-2/calculo, sm]',
      'Los SM han calculado el trozo 2. Han tardado 2,0 µs. [trozo-2/calculo, sm]',
      'El trozo 1 ya ha bajado de la GPU. Ha tardado 11,5 µs. [trozo-1/vuelta, motor-de-vuelta]',
      'El motor de vuelta empieza a bajar el trozo 2. Tardará 11,0 µs en mover 97,8 KiB si nada lo frena. [trozo-2/vuelta, motor-de-vuelta]',
      'Ha ocurrido el evento del trozo 1. El procesador, que llevaba parado 25,5 µs, vuelve a trabajar. [procesador]',
      'El trozo 2 ya ha bajado de la GPU. Ha tardado 11,0 µs. [trozo-2/vuelta, motor-de-vuelta]',
      'El procesador suma el resultado del trozo 1 en 10,1 µs. [orden-uso-1, trozo-1, procesador]',
      'Lo que el procesador iba a esperar ya había ocurrido, así que sigue enseguida. [orden-espera-2, procesador]',
      'El procesador suma el resultado del trozo 2 en 10,1 µs. [orden-uso-2, trozo-2, procesador]',
      'El programa termina a los 59,9 µs. [procesador]',
    ]);
  });

  it('esperando dentro del bucle', () => {
    expect(relato(plan({ bytes: 4096, espera: 'cada-trozo', usar: true }))).toEqual([
      'El procesador encola la copia de ida del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-ida-1, trozo-1/ida, procesador]',
      'El motor de ida empieza a subir el trozo 1. Tardará 1,4 µs en mover 4 KiB si nada lo frena. [trozo-1/ida, motor-de-ida]',
      'El procesador encola el cálculo del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-calculo-1, trozo-1/calculo, procesador]',
      'El trozo 1 ya está en la memoria de la GPU. Ha tardado 1,4 µs. [trozo-1/ida, motor-de-ida]',
      'Los SM empiezan a calcular el trozo 1. Tardarán 1,0 µs. [trozo-1/calculo, sm]',
      'El procesador encola la copia de vuelta del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-vuelta-1, trozo-1/vuelta, procesador]',
      'El procesador se para hasta que la GPU acabe todo lo que hay en el stream 1. [procesador]',
      'Los SM han calculado el trozo 1. Han tardado 1,0 µs. [trozo-1/calculo, sm]',
      'El motor de vuelta empieza a bajar el trozo 1. Tardará 1,4 µs en mover 4 KiB si nada lo frena. [trozo-1/vuelta, motor-de-vuelta]',
      'El trozo 1 ya ha bajado de la GPU. Ha tardado 1,4 µs. [trozo-1/vuelta, motor-de-vuelta]',
      'El stream 1 ha acabado. El procesador, que llevaba parado 4,4 µs, vuelve a trabajar. [procesador]',
      'El procesador suma el resultado del trozo 1 en 510 ns. [orden-uso-1, trozo-1, procesador]',
      'El programa termina a los 10,9 µs. [procesador]',
    ]);
  });

  it('usando el resultado sin esperar', () => {
    expect(relato(plan({ bytes: 4096, espera: 'ninguna', usar: true }))).toEqual([
      'El procesador encola la copia de ida del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-ida-1, trozo-1/ida, procesador]',
      'El motor de ida empieza a subir el trozo 1. Tardará 1,4 µs en mover 4 KiB si nada lo frena. [trozo-1/ida, motor-de-ida]',
      'El procesador encola el cálculo del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-calculo-1, trozo-1/calculo, procesador]',
      'El trozo 1 ya está en la memoria de la GPU. Ha tardado 1,4 µs. [trozo-1/ida, motor-de-ida]',
      'Los SM empiezan a calcular el trozo 1. Tardarán 1,0 µs. [trozo-1/calculo, sm]',
      'El procesador encola la copia de vuelta del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-vuelta-1, trozo-1/vuelta, procesador]',
      'Los SM han calculado el trozo 1. Han tardado 1,0 µs. [trozo-1/calculo, sm]',
      'El procesador suma el trozo 1 antes de que el resultado haya llegado. La suma sale con lo que hubiera antes en esa memoria, y nadie avisa del error. [orden-uso-1, trozo-1, procesador]',
      'El procesador se para hasta que la GPU acabe todo lo que tiene en cola. [procesador]',
      'El motor de vuelta empieza a bajar el trozo 1. Tardará 1,4 µs en mover 4 KiB si nada lo frena. [trozo-1/vuelta, motor-de-vuelta]',
      'El trozo 1 ya ha bajado de la GPU. Ha tardado 1,4 µs. [trozo-1/vuelta, motor-de-vuelta]',
      'La GPU ha acabado todo lo que tenía en cola. El procesador, que llevaba parado 4,9 µs, vuelve a trabajar. [procesador]',
      'El programa termina a los 11,4 µs. [procesador]',
    ]);
  });

  it('con memoria paginable, en dos tramos', () => {
    expect(relato(plan({ memoria: 'paginable', bytes: 11_000 }))).toEqual([
      'El procesador pide la copia de ida del trozo 1 en el stream 1. La memoria del programa es paginable, así que la llamada no volverá hasta que los datos hayan pasado por los búferes del controlador. [trozo-1/ida, procesador]',
      'El procesador ha copiado el tramo 1 de 2 del trozo 1, 9,77 KiB, a un búfer fijado del controlador en 500 ns. [trozo-1/ida, trozo-1/ida/tramo-1, procesador]',
      'El procesador ha copiado el tramo 2 de 2 del trozo 1, 1000 B, a un búfer fijado del controlador en 50 ns. Era lo último, y la llamada por fin vuelve. [trozo-1/ida, trozo-1/ida/tramo-2, procesador]',
      'El motor de ida empieza a subir el tramo 1 de 2 del trozo 1. Tardará 2,0 µs en mover 9,77 KiB si nada lo frena. [trozo-1/ida, trozo-1/ida/tramo-1, motor-de-ida]',
      'El procesador encola el cálculo del trozo 1 en el stream 1. La llamada le ha costado 2,0 µs. [orden-calculo-1, trozo-1/calculo, procesador]',
      'El tramo 1 de 2 del trozo 1 ya está en la memoria de la GPU. Ha tardado 2,0 µs. [trozo-1/ida/tramo-1, motor-de-ida]',
      'El motor de ida empieza a subir el tramo 2 de 2 del trozo 1. Tardará 1,1 µs en mover 1000 B si nada lo frena. [trozo-1/ida/tramo-2, motor-de-ida]',
      'El procesador pide la copia de vuelta del trozo 1 en el stream 1. La memoria del programa es paginable, así que la llamada no volverá hasta que los datos hayan pasado por los búferes del controlador. [trozo-1/vuelta, procesador]',
      'El procesador se para hasta que el tramo 1 llegue a su búfer. [procesador]',
      'El tramo 2 de 2 del trozo 1 ya está en la memoria de la GPU. Ha tardado 1,1 µs. [trozo-1/ida, trozo-1/ida/tramo-2, motor-de-ida]',
      'Los SM empiezan a calcular el trozo 1. Tardarán 1,1 µs. [trozo-1/calculo, sm]',
      'Los SM han calculado el trozo 1. Han tardado 1,1 µs. [trozo-1/calculo, sm]',
      'El motor de vuelta empieza a bajar el tramo 1 de 2 del trozo 1. Tardará 2,0 µs en mover 9,77 KiB si nada lo frena. [trozo-1/vuelta, trozo-1/vuelta/tramo-1, motor-de-vuelta]',
      'El tramo 1 de 2 del trozo 1 ya ha bajado de la GPU. Ha tardado 2,0 µs. [trozo-1/vuelta/tramo-1, motor-de-vuelta]',
      'El motor de vuelta empieza a bajar el tramo 2 de 2 del trozo 1. Tardará 1,1 µs en mover 1000 B si nada lo frena. [trozo-1/vuelta/tramo-2, motor-de-vuelta]',
      'El tramo 2 de 2 del trozo 1 ya ha bajado de la GPU. Ha tardado 1,1 µs. [trozo-1/vuelta, trozo-1/vuelta/tramo-2, motor-de-vuelta]',
      'El tramo 1 ya está en su búfer. El procesador, que llevaba parado 7,8 µs, vuelve a trabajar. [procesador]',
      'El procesador ha pasado el tramo 1 de 2 del trozo 1, 9,77 KiB, del búfer a la memoria del programa en 1,0 µs. [trozo-1/vuelta, trozo-1/vuelta/tramo-1, procesador]',
      'El procesador ha pasado el tramo 2 de 2 del trozo 1, 1000 B, del búfer a la memoria del programa en 100 ns. Era lo último, y la llamada por fin vuelve. [trozo-1/vuelta, trozo-1/vuelta/tramo-2, procesador]',
      'Lo que el procesador iba a esperar ya había ocurrido, así que sigue enseguida. [orden-espera-total-0, procesador]',
      'El programa termina a los 15,7 µs. [procesador]',
    ]);
  });
});

describe('lo que se cuenta cuando toca algo el lector', () => {
  const inicio = motor.iniciar(DOS);
  const acabado = final(DOS);

  it('mandar un trozo a otro stream', () => {
    expect(alHacer(inicio, { tipo: 'mover', trozo: 2, stream: 5 })).toEqual([
      'El trozo 2 irá al stream 5 en vez de al 2. [trozo-2]',
    ]);
    expect(alHacer(inicio, { tipo: 'mover', trozo: 2, stream: 2 })).toEqual([
      'El trozo 2 ya va al stream 2.',
    ]);
    expect(alHacer(inicio, { tipo: 'mover', trozo: 3, stream: 1 })).toEqual(['No hay ningún trozo 3.']);
    for (const stream of [0, 9, 1.5]) {
      expect(alHacer(inicio, { tipo: 'mover', trozo: 2, stream })).toEqual([
        `No hay ningún stream ${String(stream)}: la mesa tiene ocho, del 1 al 8.`,
      ]);
    }
  });

  it('un trozo que se está encolando o que ya está en la cola no se mueve', () => {
    const negativa =
      'ya está encolado. Una orden que ha entrado en un stream no se puede sacar ni pasar a otro.';
    expect(alHacer(inicio, { tipo: 'mover', trozo: 1, stream: 3 })).toEqual([`El trozo 1 ${negativa}`]);
    expect(alHacer(acabado, { tipo: 'mover', trozo: 2, stream: 3 })).toEqual([`El trozo 2 ${negativa}`]);
  });

  it('meter una espera', () => {
    expect(
      alHacer(
        cuando(DOS, ({ turno }) => turno === 3),
        { tipo: 'esperar' },
      ),
    ).toEqual([
      'Has metido un `cudaDeviceSynchronize()` en el programa: cuando llegue a él, el procesador no encolará nada más hasta que la GPU acabe todo. [orden-espera-total-1]',
    ]);
  });

  it('dejarlo correr hasta el final', () => {
    expect(alHacer(inicio, { tipo: 'terminar' })).toEqual([
      'Ocurre de un tirón todo lo que faltaba, 24 pasos, y el programa termina a los 59,9 µs.',
    ]);
  });

  it('cuando ha terminado ya no se puede hacer nada', () => {
    for (const tipo of ['avanzar', 'terminar', 'esperar'] as const) {
      expect(alHacer(acabado, { tipo })).toEqual([
        'El programa ha terminado y en la GPU no queda nada en marcha.',
      ]);
    }
  });
});

describe('lo que se anuncia antes de hacerlo', () => {
  const inicio = motor.iniciar(DOS);

  it('cada cosa que puede hacer el lector', () => {
    expect(motor.describir({ tipo: 'terminar' }, inicio)).toBe('Deja correr el programa hasta el final');
    expect(motor.describir({ tipo: 'mover', trozo: 2, stream: 5 }, inicio)).toBe(
      'Manda el trozo 2 al stream 5',
    );
    expect(motor.describir({ tipo: 'esperar' }, inicio)).toBe('Mete una espera a toda la GPU en el programa');
  });

  it('al acabar, que ya no queda nada', () => {
    expect(motor.describir({ tipo: 'avanzar' }, final(DOS))).toBe('El programa ya ha terminado');
  });
});
