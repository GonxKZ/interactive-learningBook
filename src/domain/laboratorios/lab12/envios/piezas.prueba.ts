/** Lo que se ve al señalar cada pieza, en unos cuantos momentos elegidos. */
import { describe, expect, it } from 'vitest';
import { correr, cuando, final, hacer, motor } from './_pruebas/historia.ts';
import { plan } from './_pruebas/juguete.ts';
import { explicaciones, ficha, piezas } from './_pruebas/leer.ts';
import type { Plan } from './programa.ts';
import type { EstadoDeEnvios } from './simulacion.ts';

const DOS = plan({ bytes: 200_192, trozos: 2, streams: [1, 2], espera: 'por-evento', usar: true });
const PAGINABLE = plan({ memoria: 'paginable', bytes: 25_000 });

describe('las piezas', () => {
  it('al empezar, todo está en el programa', () => {
    expect(piezas(motor.iniciar(DOS)).map(ficha)).toEqual([
      'reloj | suelta | El reloj | 0 µs | Uno detrás de otro: 0 µs; El motor más ocupado: 0 µs; Con dos motores o más a la vez: 0 µs; Con los tres a la vez: 0 µs | ',
      'procesador | suelta | El procesador | Encolando la copia de ida del trozo 1 | Encolando y anotando: 0 µs; Usando resultados: 0 µs; Parado: 0 µs | ',
      'orden-ida-1 | procesador | Encolar la copia de ida del trozo 1 | `cudaMemcpyAsync(gpu.trozo[1], datos.trozo[1], bytes, cudaMemcpyHostToDevice, s1)` | Estado: En marcha | controla trozo-1/ida',
      'orden-calculo-1 | procesador | Encolar el cálculo del trozo 1 | `trabajar<<<bloques, 256, 0, s1>>>(gpu.trozo[1])` | Estado: Pendiente | controla trozo-1/calculo',
      'orden-vuelta-1 | procesador | Encolar la copia de vuelta del trozo 1 | `cudaMemcpyAsync(datos.trozo[1], gpu.trozo[1], bytes, cudaMemcpyDeviceToHost, s1)` | Estado: Pendiente | controla trozo-1/vuelta',
      'orden-evento-1 | procesador | Dejar un evento detrás del trozo 1 | `cudaEventRecord(listo[1], s1)` | Estado: Pendiente | ',
      'orden-ida-2 | procesador | Encolar la copia de ida del trozo 2 | `cudaMemcpyAsync(gpu.trozo[2], datos.trozo[2], bytes, cudaMemcpyHostToDevice, s2)` | Estado: Pendiente | controla trozo-2/ida',
      'orden-calculo-2 | procesador | Encolar el cálculo del trozo 2 | `trabajar<<<bloques, 256, 0, s2>>>(gpu.trozo[2])` | Estado: Pendiente | controla trozo-2/calculo',
      'orden-vuelta-2 | procesador | Encolar la copia de vuelta del trozo 2 | `cudaMemcpyAsync(datos.trozo[2], gpu.trozo[2], bytes, cudaMemcpyDeviceToHost, s2)` | Estado: Pendiente | controla trozo-2/vuelta',
      'orden-evento-2 | procesador | Dejar un evento detrás del trozo 2 | `cudaEventRecord(listo[2], s2)` | Estado: Pendiente | ',
      'orden-espera-1 | procesador | Esperar el evento del trozo 1 | `cudaEventSynchronize(listo[1])` | Estado: Pendiente | ',
      'orden-uso-1 | procesador | Sumar el resultado del trozo 1 | `total += sumar(datos.trozo[1])` | Estado: Pendiente | ',
      'orden-espera-2 | procesador | Esperar el evento del trozo 2 | `cudaEventSynchronize(listo[2])` | Estado: Pendiente | ',
      'orden-uso-2 | procesador | Sumar el resultado del trozo 2 | `total += sumar(datos.trozo[2])` | Estado: Pendiente | ',
      'stream-1 | suelta | Stream 1 | Vacío |  | ',
      'stream-2 | suelta | Stream 2 | Vacío |  | ',
      'motor-de-ida | suelta | El motor de copia de ida | Parado | Ha trabajado: 0 µs; Del tiempo total: 0 % | alimenta sm',
      'sm | suelta | Los SM | Parado | Ha trabajado: 0 µs; Del tiempo total: 0 % | alimenta motor-de-vuelta',
      'motor-de-vuelta | suelta | El motor de copia de vuelta | Parado | Ha trabajado: 0 µs; Del tiempo total: 0 % | ',
      'trozo-1 | suelta | Trozo 1 | En el ordenador | Tamaño: 97,8 KiB; Stream: 1 | ',
      'trozo-1/ida | trozo-1 | La copia de ida del trozo 1 | Sin encolar | Tamaño: 97,8 KiB | ',
      'trozo-1/calculo | trozo-1 | El cálculo del trozo 1 | Sin encolar | Tamaño: 97,8 KiB | ',
      'trozo-1/vuelta | trozo-1 | La copia de vuelta del trozo 1 | Sin encolar | Tamaño: 97,8 KiB | ',
      'trozo-2 | suelta | Trozo 2 | En el ordenador | Tamaño: 97,8 KiB; Stream: 2 | ',
      'trozo-2/ida | trozo-2 | La copia de ida del trozo 2 | Sin encolar | Tamaño: 97,8 KiB | ',
      'trozo-2/calculo | trozo-2 | El cálculo del trozo 2 | Sin encolar | Tamaño: 97,8 KiB | ',
      'trozo-2/vuelta | trozo-2 | La copia de vuelta del trozo 2 | Sin encolar | Tamaño: 97,8 KiB | ',
    ]);
  });

  it('a los 25 µs baja el primer trozo y el segundo ya ha subido', () => {
    expect(piezas(cuando(DOS, ({ ahora }) => ahora >= 25_000)).map(ficha)).toEqual([
      'reloj | suelta | El reloj | 25,0 µs | Uno detrás de otro: 25,0 µs; El motor más ocupado: 22,0 µs; Con dos motores o más a la vez: 3,0 µs; Con los tres a la vez: 0 µs | ',
      'procesador | suelta | El procesador | Parado, esperando a la GPU | Encolando y anotando: 14,0 µs; Usando resultados: 0 µs; Parado: 11,0 µs | espera trozo-1/vuelta',
      'orden-ida-1 | procesador | Encolar la copia de ida del trozo 1 | `cudaMemcpyAsync(gpu.trozo[1], datos.trozo[1], bytes, cudaMemcpyHostToDevice, s1)` | Estado: Hecha en 2,0 µs | controla trozo-1/ida',
      'orden-calculo-1 | procesador | Encolar el cálculo del trozo 1 | `trabajar<<<bloques, 256, 0, s1>>>(gpu.trozo[1])` | Estado: Hecha en 2,0 µs | controla trozo-1/calculo',
      'orden-vuelta-1 | procesador | Encolar la copia de vuelta del trozo 1 | `cudaMemcpyAsync(datos.trozo[1], gpu.trozo[1], bytes, cudaMemcpyDeviceToHost, s1)` | Estado: Hecha en 2,0 µs | controla trozo-1/vuelta',
      'orden-evento-1 | procesador | Dejar un evento detrás del trozo 1 | `cudaEventRecord(listo[1], s1)` | Estado: Hecha en 1,0 µs | ',
      'orden-ida-2 | procesador | Encolar la copia de ida del trozo 2 | `cudaMemcpyAsync(gpu.trozo[2], datos.trozo[2], bytes, cudaMemcpyHostToDevice, s2)` | Estado: Hecha en 2,0 µs | controla trozo-2/ida',
      'orden-calculo-2 | procesador | Encolar el cálculo del trozo 2 | `trabajar<<<bloques, 256, 0, s2>>>(gpu.trozo[2])` | Estado: Hecha en 2,0 µs | controla trozo-2/calculo',
      'orden-vuelta-2 | procesador | Encolar la copia de vuelta del trozo 2 | `cudaMemcpyAsync(datos.trozo[2], gpu.trozo[2], bytes, cudaMemcpyDeviceToHost, s2)` | Estado: Hecha en 2,0 µs | controla trozo-2/vuelta',
      'orden-evento-2 | procesador | Dejar un evento detrás del trozo 2 | `cudaEventRecord(listo[2], s2)` | Estado: Hecha en 1,0 µs | ',
      'orden-espera-1 | procesador | Esperar el evento del trozo 1 | `cudaEventSynchronize(listo[1])` | Estado: En marcha | ',
      'orden-uso-1 | procesador | Sumar el resultado del trozo 1 | `total += sumar(datos.trozo[1])` | Estado: Pendiente | ',
      'orden-espera-2 | procesador | Esperar el evento del trozo 2 | `cudaEventSynchronize(listo[2])` | Estado: Pendiente | ',
      'orden-uso-2 | procesador | Sumar el resultado del trozo 2 | `total += sumar(datos.trozo[2])` | Estado: Pendiente | ',
      'stream-1 | suelta | Stream 1 | Vacío |  | ',
      'stream-2 | suelta | Stream 2 | 2 órdenes en cola |  | alimenta sm; alimenta motor-de-vuelta',
      'trozo-2/calculo | stream-2 | El cálculo del trozo 2 | En cola | Tamaño: 97,8 KiB; Entró en la cola: a los 11,0 µs | ',
      'trozo-2/vuelta | stream-2 | La copia de vuelta del trozo 2 | En cola | Tamaño: 97,8 KiB; Entró en la cola: a los 13,0 µs | espera trozo-2/calculo',
      'motor-de-ida | suelta | El motor de copia de ida | Parado | Ha trabajado: 22,0 µs; Del tiempo total: 88 % | alimenta sm',
      'trozo-1/ida | motor-de-ida | La copia de ida del trozo 1 | Ha acabado | Tamaño: 97,8 KiB; Entró en la cola: a los 2,0 µs; Empezó: a los 3,0 µs; Lleva: 11,0 µs; Caudal: 9,1 GB/s | ',
      'trozo-2/ida | motor-de-ida | La copia de ida del trozo 2 | Ha acabado | Tamaño: 97,8 KiB; Entró en la cola: a los 9,0 µs; Empezó: a los 14,0 µs; Lleva: 11,0 µs; Caudal: 9,1 GB/s | ',
      'sm | suelta | Los SM | Parado | Ha trabajado: 2,0 µs; Del tiempo total: 8 % | alimenta motor-de-vuelta',
      'trozo-1/calculo | sm | El cálculo del trozo 1 | Ha acabado | Tamaño: 97,8 KiB; Entró en la cola: a los 4,0 µs; Empezó: a los 19,0 µs; Lleva: 2,0 µs | ',
      'motor-de-vuelta | suelta | El motor de copia de vuelta | Con el trozo 1 | Ha trabajado: 1,0 µs; Del tiempo total: 4 % | ',
      'trozo-1/vuelta | motor-de-vuelta | La copia de vuelta del trozo 1 | En marcha | Tamaño: 97,8 KiB; Entró en la cola: a los 6,0 µs; Empezó: a los 24,0 µs; Lleva: 1,0 µs | ',
      'trozo-1 | suelta | Trozo 1 | Bajando | Tamaño: 97,8 KiB; Stream: 1 | necesita trozo-1/ida; necesita trozo-1/calculo; necesita trozo-1/vuelta',
      'trozo-2 | suelta | Trozo 2 | En la GPU, sin calcular | Tamaño: 97,8 KiB; Stream: 2 | necesita trozo-2/ida; necesita trozo-2/calculo; necesita trozo-2/vuelta',
    ]);
  });

  it('una ida paginable, con el procesador esperando un búfer', () => {
    expect(piezas(cuando(PAGINABLE, ({ ahora }) => ahora >= 5000)).map(ficha)).toEqual([
      'reloj | suelta | El reloj | 5,5 µs | Uno detrás de otro: 2,0 µs; El motor más ocupado: 2,0 µs; Con dos motores o más a la vez: 0 µs; Con los tres a la vez: 0 µs | ',
      'procesador | suelta | El procesador | Parado, esperando a la GPU | Encolando y anotando: 2,0 µs; Copiando de un búfer a otro: 1,0 µs; Parado: 2,5 µs | espera buferes',
      'orden-ida-1 | procesador | Encolar la copia de ida del trozo 1 | `cudaMemcpyAsync(gpu.trozo[1], datos.trozo[1], bytes, cudaMemcpyHostToDevice, s1)` | Estado: En marcha | controla trozo-1/ida',
      'orden-calculo-1 | procesador | Encolar el cálculo del trozo 1 | `trabajar<<<bloques, 256, 0, s1>>>(gpu.trozo[1])` | Estado: Pendiente | controla trozo-1/calculo',
      'orden-vuelta-1 | procesador | Encolar la copia de vuelta del trozo 1 | `cudaMemcpyAsync(datos.trozo[1], gpu.trozo[1], bytes, cudaMemcpyDeviceToHost, s1)` | Estado: Pendiente | controla trozo-1/vuelta',
      'orden-espera-total-0 | procesador | Esperar a toda la GPU | `cudaDeviceSynchronize()` | Estado: Pendiente | ',
      'buferes | suelta | Los búferes del controlador | 1 de 2 ocupados | Tamaño de cada uno: 9,77 KiB | alimenta motor-de-ida',
      'bufer-1 | buferes | Búfer 1 | Libre |  | ',
      'bufer-2 | buferes | Búfer 2 | Trozo 1, tramo 2 |  | ',
      'stream-1 | suelta | Stream 1 | Vacío |  | ',
      'motor-de-ida | suelta | El motor de copia de ida | Parado | Ha trabajado: 2,0 µs; Del tiempo total: 36 % | alimenta sm',
      'trozo-1/ida | motor-de-ida | La copia de ida del trozo 1 | En marcha | Tamaño: 24,4 KiB; Pasado por los búferes: 19,5 KiB; Entró en la cola: a los 2,0 µs; Empezó: a los 3,5 µs; Lleva: 2,0 µs | ',
      'trozo-1/ida/tramo-1 | trozo-1/ida | Tramo 1 de la copia de ida del trozo 1 | En la GPU | Tamaño: 9,77 KiB | ',
      'trozo-1/ida/tramo-2 | trozo-1/ida | Tramo 2 de la copia de ida del trozo 1 | En un búfer | Tamaño: 9,77 KiB | ',
      'trozo-1/ida/tramo-3 | trozo-1/ida | Tramo 3 de la copia de ida del trozo 1 | En el ordenador | Tamaño: 4,88 KiB | ',
      'sm | suelta | Los SM | Parado | Ha trabajado: 0 µs; Del tiempo total: 0 % | alimenta motor-de-vuelta',
      'motor-de-vuelta | suelta | El motor de copia de vuelta | Parado | Ha trabajado: 0 µs; Del tiempo total: 0 % | ',
      'trozo-1 | suelta | Trozo 1 | Subiendo | Tamaño: 24,4 KiB; Stream: 1 | necesita trozo-1/ida',
      'trozo-1/calculo | trozo-1 | El cálculo del trozo 1 | Sin encolar | Tamaño: 24,4 KiB | ',
      'trozo-1/vuelta | trozo-1 | La copia de vuelta del trozo 1 | Sin encolar | Tamaño: 24,4 KiB; Pasado por los búferes: 0 B | ',
      'trozo-1/vuelta/tramo-1 | trozo-1/vuelta | Tramo 1 de la copia de vuelta del trozo 1 | En la GPU | Tamaño: 9,77 KiB | ',
      'trozo-1/vuelta/tramo-2 | trozo-1/vuelta | Tramo 2 de la copia de vuelta del trozo 1 | En la GPU | Tamaño: 9,77 KiB | ',
      'trozo-1/vuelta/tramo-3 | trozo-1/vuelta | Tramo 3 de la copia de vuelta del trozo 1 | En la GPU | Tamaño: 4,88 KiB | ',
    ]);
  });

  it('una vuelta paginable, con los dos búferes llenos', () => {
    expect(piezas(cuando(PAGINABLE, ({ ahora }) => ahora >= 15_100)).map(ficha)).toEqual([
      'reloj | suelta | El reloj | 15,2 µs | Uno detrás de otro: 10,8 µs; El motor más ocupado: 5,5 µs; Con dos motores o más a la vez: 0 µs; Con los tres a la vez: 0 µs | ',
      'procesador | suelta | El procesador | Vaciando un búfer | Encolando y anotando: 6,0 µs; Copiando de un búfer a otro: 1,4 µs; Parado: 7,8 µs | ',
      'orden-ida-1 | procesador | Encolar la copia de ida del trozo 1 | `cudaMemcpyAsync(gpu.trozo[1], datos.trozo[1], bytes, cudaMemcpyHostToDevice, s1)` | Estado: Hecha en 5,8 µs | controla trozo-1/ida',
      'orden-calculo-1 | procesador | Encolar el cálculo del trozo 1 | `trabajar<<<bloques, 256, 0, s1>>>(gpu.trozo[1])` | Estado: Hecha en 2,0 µs | controla trozo-1/calculo',
      'orden-vuelta-1 | procesador | Encolar la copia de vuelta del trozo 1 | `cudaMemcpyAsync(datos.trozo[1], gpu.trozo[1], bytes, cudaMemcpyDeviceToHost, s1)` | Estado: En marcha | controla trozo-1/vuelta',
      'orden-espera-total-0 | procesador | Esperar a toda la GPU | `cudaDeviceSynchronize()` | Estado: Pendiente | ',
      'buferes | suelta | Los búferes del controlador | 2 de 2 ocupados | Tamaño de cada uno: 9,77 KiB | alimenta motor-de-ida',
      'bufer-1 | buferes | Búfer 1 | Trozo 1, tramo 1 |  | ',
      'bufer-2 | buferes | Búfer 2 | Trozo 1, tramo 2 |  | ',
      'stream-1 | suelta | Stream 1 | Vacío |  | ',
      'motor-de-ida | suelta | El motor de copia de ida | Parado | Ha trabajado: 5,5 µs; Del tiempo total: 36 % | alimenta sm',
      'trozo-1/ida | motor-de-ida | La copia de ida del trozo 1 | Ha acabado | Tamaño: 24,4 KiB; Pasado por los búferes: 24,4 KiB; Entró en la cola: a los 2,0 µs; Empezó: a los 3,5 µs; Lleva: 5,7 µs; Caudal: 4,4 GB/s | ',
      'trozo-1/ida/tramo-1 | trozo-1/ida | Tramo 1 de la copia de ida del trozo 1 | En la GPU | Tamaño: 9,77 KiB | ',
      'trozo-1/ida/tramo-2 | trozo-1/ida | Tramo 2 de la copia de ida del trozo 1 | En la GPU | Tamaño: 9,77 KiB | ',
      'trozo-1/ida/tramo-3 | trozo-1/ida | Tramo 3 de la copia de ida del trozo 1 | En la GPU | Tamaño: 4,88 KiB | ',
      'sm | suelta | Los SM | Parado | Ha trabajado: 1,3 µs; Del tiempo total: 8 % | alimenta motor-de-vuelta',
      'trozo-1/calculo | sm | El cálculo del trozo 1 | Ha acabado | Tamaño: 24,4 KiB; Entró en la cola: a los 7,8 µs; Empezó: a los 9,7 µs; Lleva: 1,3 µs | ',
      'motor-de-vuelta | suelta | El motor de copia de vuelta | Parado | Ha trabajado: 4,0 µs; Del tiempo total: 26 % | ',
      'trozo-1/vuelta | motor-de-vuelta | La copia de vuelta del trozo 1 | En marcha | Tamaño: 24,4 KiB; Pasado por los búferes: 0 B; Entró en la cola: a los 9,8 µs; Empezó: a los 11,1 µs; Lleva: 4,1 µs | ',
      'trozo-1/vuelta/tramo-1 | trozo-1/vuelta | Tramo 1 de la copia de vuelta del trozo 1 | Saliendo del búfer | Tamaño: 9,77 KiB | ',
      'trozo-1/vuelta/tramo-2 | trozo-1/vuelta | Tramo 2 de la copia de vuelta del trozo 1 | En un búfer | Tamaño: 9,77 KiB | ',
      'trozo-1/vuelta/tramo-3 | trozo-1/vuelta | Tramo 3 de la copia de vuelta del trozo 1 | En la GPU | Tamaño: 4,88 KiB | ',
      'trozo-1 | suelta | Trozo 1 | Bajando | Tamaño: 24,4 KiB; Stream: 1 | necesita trozo-1/ida; necesita trozo-1/calculo; necesita trozo-1/vuelta',
    ]);
  });
});

describe('las explicaciones', () => {
  it('a los 25 µs baja el primer trozo y el segundo ya ha subido', () => {
    const vistas = Object.fromEntries(
      piezas(cuando(DOS, ({ ahora }) => ahora >= 25_000)).map((una) => [una.id, explicaciones(una)]),
    );
    expect(vistas).toMatchObject({
      reloj: [
        'El tiempo que ha pasado desde la primera orden. Si los tres motores trabajaran por turnos, el total sería la suma de lo que tarda cada uno. Si pudieran ir siempre a la vez, sería lo que tarda el más ocupado.',
      ],
      procesador: [
        'Un hilo del programa, que reparte el trabajo. Encolar una orden le cuesta un par de microsegundos, y la GPU la hará cuando le toque. Si espera un resultado, no encola nada mientras tanto.',
        'espera trozo-1/vuelta: No seguirá con su programa hasta que esta orden acabe.',
      ],
      'orden-ida-1': [
        'Pone una orden al final de un stream y vuelve. La orden se hará cuando le toque.',
        'controla trozo-1/ida: Esta llamada es la que la pone en su stream.',
      ],
      'orden-evento-1': [
        'Pone un evento al final de un stream. Ocurre cuando la GPU ha acabado todo lo que había delante.',
      ],
      'orden-espera-1': ['Para al procesador hasta que ocurra ese evento.'],
      'orden-uso-1': ['El procesador lee el resultado y suma todos sus números.'],
      'stream-1': [
        'Una cola de órdenes. Dentro de un stream, cada orden empieza cuando ha acabado la anterior. Entre dos streams no hay ningún orden, y por eso sus órdenes pueden ir a la vez.',
      ],
      'stream-2': [
        'Una cola de órdenes. Dentro de un stream, cada orden empieza cuando ha acabado la anterior. Entre dos streams no hay ningún orden, y por eso sus órdenes pueden ir a la vez.',
        'alimenta sm: Le dará una orden cuando la que tiene delante haya acabado.',
        'alimenta motor-de-vuelta: Le dará una orden cuando la que tiene delante haya acabado.',
      ],
      'trozo-2/calculo': ['Hace las cuentas del trozo con los datos que ya están en la tarjeta.'],
      'trozo-2/vuelta': [
        'Baja el resultado del trozo a la memoria del programa.',
        'espera trozo-2/calculo: Va delante en el mismo stream, y dentro de un stream todo va en orden.',
      ],
      'motor-de-ida': [
        'Lleva datos de la memoria del ordenador a la de la tarjeta por el bus PCIe, sin ocupar al procesador ni a los SM. Hace una copia cada vez.',
        'alimenta sm: Lo que sube es lo que los SM van a calcular.',
      ],
      'trozo-1/ida': ['Sube los datos del trozo a la memoria de la tarjeta.'],
      sm: [
        'Los 36 procesadores de la GPU, que ejecutan los kernels. Los dos kernels de esta mesa llenan la tarjeta entera, así que se hacen de uno en uno.',
        'alimenta motor-de-vuelta: Lo que calculan es lo que después hay que bajar.',
      ],
      'motor-de-vuelta': [
        'Trae datos de la memoria de la tarjeta a la del ordenador por el otro sentido del bus PCIe. Hace una copia cada vez, y puede trabajar a la vez que el de ida.',
      ],
      'trozo-1': [
        'Una parte de los datos, que se sube, se calcula y se baja por separado. Mientras sus órdenes no estén en un stream, el programa todavía puede cambiarlo de sitio.',
        'necesita trozo-1/ida: Sin esta orden, sus datos no llegan al paso siguiente.',
        'necesita trozo-1/calculo: Sin esta orden, sus datos no llegan al paso siguiente.',
        'necesita trozo-1/vuelta: Sin esta orden, sus datos no llegan al paso siguiente.',
      ],
    });
  });

  it('una ida paginable, con el procesador esperando un búfer', () => {
    const vistas = Object.fromEntries(
      piezas(cuando(PAGINABLE, ({ ahora }) => ahora >= 5000)).map((una) => [una.id, explicaciones(una)]),
    );
    expect(vistas).toMatchObject({
      reloj: [
        'El tiempo que ha pasado desde la primera orden. Si los tres motores trabajaran por turnos, el total sería la suma de lo que tarda cada uno. Si pudieran ir siempre a la vez, sería lo que tarda el más ocupado.',
      ],
      procesador: [
        'Un hilo del programa, que reparte el trabajo. Encolar una orden le cuesta un par de microsegundos, y la GPU la hará cuando le toque. Si espera un resultado, no encola nada mientras tanto.',
        'espera buferes: Sin un búfer en el que trabajar no puede seguir con la copia.',
      ],
      'orden-ida-1': [
        'Pide una copia. Como la memoria del programa es paginable, la llamada no vuelve hasta que el procesador ha pasado los datos por los búferes del controlador.',
        'controla trozo-1/ida: Esta llamada es la que la pone en su stream.',
      ],
      'orden-calculo-1': [
        'Pone una orden al final de un stream y vuelve. La orden se hará cuando le toque.',
        'controla trozo-1/calculo: Esta llamada es la que la pone en su stream.',
      ],
      'orden-espera-total-0': ['Para al procesador hasta que todos los streams se queden sin órdenes.'],
      buferes: [
        'Memoria fijada que el controlador tiene reservada. El motor de copia no puede leer la memoria paginable del programa, así que el procesador pasa los datos por aquí de 9,77 KiB en 9,77 KiB.',
        'alimenta motor-de-ida: De aquí sí puede leer el motor de copia sin que el sistema operativo le mueva las páginas.',
      ],
      'bufer-1': ['Está libre: el procesador o el motor de vuelta pueden dejar aquí un tramo.'],
      'bufer-2': [
        'Tiene un tramo que todavía no ha llegado a su sitio. Mientras lo tenga, no se puede usar para otro.',
      ],
      'stream-1': [
        'Una cola de órdenes. Dentro de un stream, cada orden empieza cuando ha acabado la anterior. Entre dos streams no hay ningún orden, y por eso sus órdenes pueden ir a la vez.',
      ],
      'motor-de-ida': [
        'Lleva datos de la memoria del ordenador a la de la tarjeta por el bus PCIe, sin ocupar al procesador ni a los SM. Hace una copia cada vez.',
        'alimenta sm: Lo que sube es lo que los SM van a calcular.',
      ],
      'trozo-1/ida': ['Sube los datos del trozo a la memoria de la tarjeta.'],
      'trozo-1/ida/tramo-1': ['Un pedazo de la copia que cabe en un búfer del controlador.'],
      sm: [
        'Los 36 procesadores de la GPU, que ejecutan los kernels. Los dos kernels de esta mesa llenan la tarjeta entera, así que se hacen de uno en uno.',
        'alimenta motor-de-vuelta: Lo que calculan es lo que después hay que bajar.',
      ],
      'motor-de-vuelta': [
        'Trae datos de la memoria de la tarjeta a la del ordenador por el otro sentido del bus PCIe. Hace una copia cada vez, y puede trabajar a la vez que el de ida.',
      ],
      'trozo-1': [
        'Una parte de los datos, que se sube, se calcula y se baja por separado. Mientras sus órdenes no estén en un stream, el programa todavía puede cambiarlo de sitio.',
        'necesita trozo-1/ida: Sin esta orden, sus datos no llegan al paso siguiente.',
      ],
      'trozo-1/calculo': ['Hace las cuentas del trozo con los datos que ya están en la tarjeta.'],
      'trozo-1/vuelta': ['Baja el resultado del trozo a la memoria del programa.'],
    });
  });
});

/** El valor de una pieza, que es lo que se lee sin abrirla. */
const valorDe = (estado: EstadoDeEnvios, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('dónde está cada cosa en cada momento', () => {
  it('un trozo pasa por todos sus paraderos, en orden', () => {
    const vistos = correr(motor.iniciar(plan({ bytes: 200_192, espera: 'al-final', usar: true }))).map(
      ({ estado }) => valorDe(estado, 'trozo-1'),
    );
    expect([...new Set(vistos)]).toEqual([
      'En el ordenador',
      'Subiendo',
      'En la GPU, sin calcular',
      'Calculándose',
      'Calculado, en la GPU',
      'Bajando',
      'De vuelta en el ordenador',
      'De vuelta y usado',
    ]);
  });

  it('un trozo usado sin esperar queda señalado', () => {
    const mal = final(plan({ bytes: 4096, espera: 'ninguna', usar: true }));
    expect(valorDe(mal, 'trozo-1')).toBe('Usado antes de llegar');
  });

  it('lo que hace el procesador en cada momento', () => {
    const vistos = [DOS, PAGINABLE].map((cual) =>
      correr(motor.iniciar(cual)).map(({ estado }) => valorDe(estado, 'procesador')),
    );
    expect(vistos.map((unos) => [...new Set(unos)])).toEqual([
      [
        'Encolando el cálculo del trozo 1',
        'Encolando la copia de vuelta del trozo 1',
        'Llamando a CUDA',
        'Encolando la copia de ida del trozo 2',
        'Encolando el cálculo del trozo 2',
        'Encolando la copia de vuelta del trozo 2',
        'Parado, esperando a la GPU',
        'Sumando el trozo 1',
        'Sumando el trozo 2',
        'Ha terminado',
      ],
      [
        'Llenando un búfer',
        'Parado, esperando a la GPU',
        'Encolando el cálculo del trozo 1',
        'Encolando la copia de vuelta del trozo 1',
        'Vaciando un búfer',
        'Llamando a CUDA',
        'Ha terminado',
      ],
    ]);
  });

  it('un tramo entra en un búfer, cruza el bus y llega', () => {
    const pasos = correr(motor.iniciar(PAGINABLE));
    const de = (fase: string): readonly (string | undefined)[] => [
      ...new Set(pasos.map(({ estado }) => valorDe(estado, `trozo-1/${fase}/tramo-1`))),
    ];
    expect(de('ida')).toEqual(['Entrando en un búfer', 'En un búfer', 'Cruzando el bus', 'En la GPU']);
    expect(de('vuelta')).toEqual([
      'En la GPU',
      'Cruzando el bus',
      'En un búfer',
      'Saliendo del búfer',
      'En el ordenador',
    ]);
  });

  it('un stream con una sola orden lo dice en singular', () => {
    expect(
      valorDe(
        cuando(DOS, ({ ahora }) => ahora === 4000),
        'stream-1',
      ),
    ).toBe('1 orden en cola');
    expect(
      valorDe(
        cuando(DOS, ({ ahora }) => ahora === 6000),
        'stream-1',
      ),
    ).toBe('2 órdenes en cola');
  });

  it('una orden que podría empezar espera a que su motor se quede libre', () => {
    const estado = cuando(DOS, ({ ahora }) => ahora >= 9000);
    expect(motor.examinar(estado, 'trozo-2/ida')?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'trozo-1/ida',
        explicacion: 'Tiene ocupado el motor que las dos necesitan, y cada motor hace una cosa a la vez.',
      },
    ]);
    // La del primer trozo ya ha empezado, y la que aún no está encolada no espera a nadie.
    expect(motor.examinar(estado, 'trozo-1/ida')?.relaciones).toEqual([]);
    expect(motor.examinar(estado, 'trozo-2/calculo')?.relaciones).toEqual([]);
  });

  it.each([
    ['al-final', 'trozo-2/vuelta'],
    ['cada-trozo', 'trozo-1/vuelta'],
    ['por-evento', 'trozo-1/vuelta'],
  ] as const)('esperando %s, el procesador mira a %s', (espera, hacia) => {
    const parado = cuando({ ...DOS, espera }, ({ procesador }) => procesador.tipo === 'espera');
    expect(motor.examinar(parado, 'procesador')?.relaciones).toEqual([
      { tipo: 'espera', hacia, explicacion: 'No seguirá con su programa hasta que esta orden acabe.' },
    ]);
  });

  it('las esperas explican a qué esperan', () => {
    const explicacion = (espera: Plan['espera'], orden: string) =>
      motor.examinar(motor.iniciar({ ...DOS, espera }), orden)?.explicacion;
    expect(explicacion('cada-trozo', 'orden-espera-1')).toBe(
      'Para al procesador hasta que ese stream se quede sin órdenes.',
    );
    expect(explicacion('al-final', 'orden-espera-total-0')).toBe(
      'Para al procesador hasta que todos los streams se queden sin órdenes.',
    );
  });

  it('el tamaño de los búferes avisa de que no está documentado', () => {
    expect(motor.examinar(motor.iniciar(PAGINABLE), 'buferes')?.cifras).toEqual([
      {
        nombre: 'Tamaño de cada uno',
        valor: '9,77 KiB',
        categoria: 'observacion',
        matiz: 'deducido de los tiempos: no está documentado',
      },
    ]);
  });

  it('mover un trozo cambia los streams que hay', () => {
    const movido = hacer(motor.iniciar(DOS), { tipo: 'mover', trozo: 2, stream: 7 }).estado;
    expect(motor.piezas(movido)).toEqual([
      'reloj',
      'procesador',
      'stream-1',
      'stream-7',
      'motor-de-ida',
      'sm',
      'motor-de-vuelta',
      'trozo-1',
      'trozo-2',
    ]);
  });

  it('una pieza que no existe no se puede examinar', () => {
    const inicio = motor.iniciar(DOS);
    for (const id of [
      'nada',
      'orden-ida-3',
      'orden-espera-total-0',
      'stream-3',
      'trozo-3',
      'trozo-0',
      'trozo-3/ida',
      'trozo-1/nada',
      'trozo-1/ida/tramo-1',
      'trozo-1/ida/tramo-1/nada',
      'x/trozo-1/ida',
      'buferes',
      'bufer-1',
    ]) {
      expect(motor.examinar(inicio, id)).toBeNull();
    }
    const paginable = motor.iniciar(PAGINABLE);
    for (const id of ['bufer-0', 'bufer-3', 'trozo-1/ida/tramo-4', 'trozo-1/calculo/tramo-1']) {
      expect(motor.examinar(paginable, id)).toBeNull();
    }
  });
});
