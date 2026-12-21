/** La línea de tiempo de la máquina de juguete, comprobada contra cuentas hechas a mano. */
import { describe, expect, it } from 'vitest';
import { JUGUETE, plan } from './_pruebas/juguete.ts';
import { cronologia, final } from './_pruebas/historia.ts';
import { aFrecuencia } from './maquina.ts';
import {
  acabo,
  anteriorDe,
  cuantoTarda,
  empezar,
  empezo,
  llego,
  posicion,
  proximo,
  avanzar,
} from './simulacion.ts';

const DOS = plan({ bytes: 200_192, trozos: 2, streams: [1, 2] });

describe('un trozo', () => {
  it('va, se calcula y vuelve, y cada motor se entera con retraso de que el anterior ha acabado', () => {
    // Copiar 100 000 bytes cuesta 11 000 ns y calcularlos, 2000. Los traspasos, 5000 y 3000.
    expect(cronologia(plan({ bytes: 100_000 }))).toEqual([
      '2000 · El procesador encola la copia de ida del trozo 1',
      '3000 · Empieza la copia de ida del trozo 1',
      '4000 · El procesador encola el cálculo del trozo 1',
      '6000 · El procesador encola la copia de vuelta del trozo 1',
      '14000 · Acaba la copia de ida del trozo 1',
      '19000 · Empieza el cálculo del trozo 1',
      '21000 · Acaba el cálculo del trozo 1',
      '24000 · Empieza la copia de vuelta del trozo 1',
      '35000 · Acaba la copia de vuelta del trozo 1',
      '38000 · El procesador deja de esperar',
    ]);
  });

  it('no paga el traspaso si la orden anterior ya había acabado cuando le toca', () => {
    // La copia de 10 000 bytes acaba a los 5000, justo cuando el cálculo podría empezar.
    expect(cronologia(plan()).slice(3, 7)).toEqual([
      '5000 · Acaba la copia de ida del trozo 1',
      '5000 · Empieza el cálculo del trozo 1',
      '6000 · El procesador encola la copia de vuelta del trozo 1',
      '6100 · Acaba el cálculo del trozo 1',
    ]);
  });

  it('paga solo lo que llevaba esperando si es menos que el traspaso', () => {
    // Con 12 000 bytes la copia acaba a los 5200: el cálculo llevaba 200 esperando y pierde otros 200.
    expect(cronologia(plan({ bytes: 12_000 })).slice(3, 5)).toEqual([
      '5200 · Acaba la copia de ida del trozo 1',
      '5400 · Empieza el cálculo del trozo 1',
    ]);
  });
});

describe('dos trozos en dos streams', () => {
  const pasos = cronologia({ ...DOS, espera: 'por-evento', usar: true });

  it('el segundo sube en cuanto el motor de ida se queda libre, mientras se calcula el primero', () => {
    expect(pasos.slice(9, 14)).toEqual([
      '14009.6 · Acaba la copia de ida del trozo 1',
      '14009.6 · Empieza la copia de ida del trozo 2',
      '19009.6 · Empieza el cálculo del trozo 1',
      '21010.56 · Acaba el cálculo del trozo 1',
      '24010.56 · Empieza la copia de vuelta del trozo 1',
    ]);
  });

  it('la copia de vuelta va a la mitad de su ritmo mientras sube la otra', () => {
    // Coinciden 1008,64 ns: la mitad se pierde, así que 11 009,6 se quedan en 11 513,92.
    expect(pasos.slice(14, 20)).toEqual([
      '25019.2 · Acaba la copia de ida del trozo 2',
      '30019.2 · Empieza el cálculo del trozo 2',
      '32020.16 · Acaba el cálculo del trozo 2',
      '35524.48 · Acaba la copia de vuelta del trozo 1',
      '35524.48 · Empieza la copia de vuelta del trozo 2',
      '39524.48 · El procesador deja de esperar',
    ]);
  });

  it('el procesador usa el primero mientras baja el segundo, y el segundo ya no lo espera', () => {
    expect(pasos.slice(20)).toEqual([
      '46534.08 · Acaba la copia de vuelta del trozo 2',
      '49634.08 · El procesador suma el trozo 1',
      '49834.08 · El procesador comprueba que no tiene nada que esperar',
      '59943.68 · El procesador suma el trozo 2',
    ]);
  });

  it('si comparten stream, el segundo no sube hasta que ha bajado el primero', () => {
    const juntos = final({ ...DOS, streams: [1, 1] });
    const [, , vuelta, ida] = juntos.operaciones;
    expect(vuelta && acabo(vuelta)).toBeCloseTo(35_020.16, 6);
    // Del motor de vuelta al de ida, 7000 ns de traspaso.
    expect(ida && empezo(ida)).toBeCloseTo(42_020.16, 6);
  });

  it('esperar dentro del bucle deja el segundo sin encolar hasta que se ha usado el primero', () => {
    const enBucle = cronologia({ ...DOS, espera: 'cada-trozo', usar: true, calculo: 'pesado' });
    expect(enBucle.slice(8, 13)).toEqual([
      '54038.4 · Acaba la copia de vuelta del trozo 1',
      '56038.4 · El procesador deja de esperar',
      '66148 · El procesador suma el trozo 1',
      '68148 · El procesador encola la copia de ida del trozo 2',
      '69148 · Empieza la copia de ida del trozo 2',
    ]);
  });
});

describe('la copia escondida', () => {
  it('pasa tres tramos por dos búferes: el tercero espera a que salga el primero', () => {
    expect(cronologia(plan({ memoria: 'paginable', bytes: 25_000 }))).toEqual([
      '2000 · El procesador encola la copia de ida del trozo 1',
      '2500 · El procesador llena un búfer con el tramo 1 de 3 del trozo 1',
      '3000 · El procesador llena un búfer con el tramo 2 de 3 del trozo 1',
      '3500 · Empieza la copia de ida del tramo 1 de 3 del trozo 1',
      '5500 · Acaba la copia de ida del tramo 1 de 3 del trozo 1',
      '5500 · El procesador deja de esperar',
      '5600 · Empieza la copia de ida del tramo 2 de 3 del trozo 1',
      '5750 · El procesador llena un búfer con el tramo 3 de 3 del trozo 1',
      '7600 · Acaba la copia de ida del tramo 2 de 3 del trozo 1',
      '7700 · Empieza la copia de ida del tramo 3 de 3 del trozo 1',
      '7750 · El procesador encola el cálculo del trozo 1',
      '9200 · Acaba la copia de ida del tramo 3 de 3 del trozo 1',
      '9650 · Empieza el cálculo del trozo 1',
      '9750 · El procesador encola la copia de vuelta del trozo 1',
      '10900 · Acaba el cálculo del trozo 1',
      '11050 · Empieza la copia de vuelta del tramo 1 de 3 del trozo 1',
      '13050 · Acaba la copia de vuelta del tramo 1 de 3 del trozo 1',
      '13150 · Empieza la copia de vuelta del tramo 2 de 3 del trozo 1',
      '15050 · El procesador deja de esperar',
      '15150 · Acaba la copia de vuelta del tramo 2 de 3 del trozo 1',
      '16050 · El procesador vacía el búfer que tiene el tramo 1 de 3 del trozo 1',
      '16050 · Empieza la copia de vuelta del tramo 3 de 3 del trozo 1',
      '17050 · El procesador vacía el búfer que tiene el tramo 2 de 3 del trozo 1',
      '17550 · Acaba la copia de vuelta del tramo 3 de 3 del trozo 1',
      '19550 · El procesador deja de esperar',
      '20050 · El procesador vacía el búfer que tiene el tramo 3 de 3 del trozo 1',
      '20250 · El procesador comprueba que no tiene nada que esperar',
    ]);
  });

  it('una ida espera antes a que su stream acabe lo que tenía', () => {
    const paginable = { ...DOS, memoria: 'paginable' as const, bytes: 10_240, streams: [1, 1] };
    const pasos = cronologia({ ...paginable, espera: 'al-final' });
    const vaciado = pasos.findIndex((paso) => paso.endsWith('vacía el búfer que tiene el trozo 1'));
    expect(pasos[vaciado + 1]).toContain('encola la copia de ida del trozo 2');
    // La vuelta del primero ya ha acabado, así que la segunda ida no tiene nada que esperar.
    expect(pasos[vaciado + 2]).toContain('llena un búfer con el trozo 2');
  });

  it('un trozo que cabe en un tramo no se parte, y uno exacto tampoco', () => {
    const tramos = (bytes: number) =>
      empezar(plan({ memoria: 'paginable', bytes }), JUGUETE).operaciones.map((una) =>
        una.tramos.map((tramo) => tramo.bytes),
      );
    expect(tramos(9000)).toEqual([[9000], [9000], [9000]]);
    expect(tramos(10_000)).toEqual([[10_000], [10_000], [10_000]]);
    expect(tramos(20_000)).toEqual([[10_000, 10_000], [20_000], [10_000, 10_000]]);
    expect(tramos(20_004)).toEqual([[10_000, 10_000, 4], [20_004], [10_000, 10_000, 4]]);
  });

  it('con memoria fijada una copia grande va entera', () => {
    const { operaciones } = empezar(plan({ bytes: 25_000 }), JUGUETE);
    expect(operaciones.map(({ tramos }) => tramos.length)).toEqual([1, 1, 1]);
  });
});

describe('lo que se sabe de cada operación', () => {
  const acabada = final({ ...DOS, memoria: 'paginable' });

  it('están ordenadas por trozo y por fase', () => {
    expect(posicion(1, 'ida')).toBe(0);
    expect(posicion(1, 'vuelta')).toBe(2);
    expect(posicion(3, 'calculo')).toBe(7);
    expect(acabada.operaciones.map(({ trozo, fase }) => `${String(trozo)} ${fase}`)).toEqual([
      '1 ida',
      '1 calculo',
      '1 vuelta',
      '2 ida',
      '2 calculo',
      '2 vuelta',
    ]);
  });

  it('la anterior es la última de su mismo stream, y la primera no tiene', () => {
    const mezclado = empezar(plan({ bytes: 4096, trozos: 3, streams: [1, 2, 1] }), JUGUETE);
    expect(anteriorDe(mezclado, 0)).toBeNull();
    expect(anteriorDe(mezclado, 3)).toBeNull();
    expect(anteriorDe(mezclado, 1)).toBe(mezclado.operaciones[0]);
    expect(anteriorDe(mezclado, 6)).toBe(mezclado.operaciones[2]);
    expect(() => anteriorDe(mezclado, 99)).toThrow('No hay ninguna operación 99');
  });

  it('con memoria paginable, los datos llegan cuando salen del último búfer, no cuando cruzan', () => {
    const vuelta = acabada.operaciones[2];
    const ultimo = vuelta?.tramos.at(-1);
    expect(vuelta && llego(vuelta)).toBe(ultimo?.bufer?.hasta);
    expect(vuelta && acabo(vuelta)).toBe(ultimo?.motor?.hasta);
    expect(ultimo?.bufer?.hasta).toBeGreaterThan(ultimo?.motor?.hasta ?? Infinity);
  });

  it('una operación sin tramos no ha empezado, ni acabado, ni llegado', () => {
    const vacia = { trozo: 1, fase: 'ida', stream: 1, bytes: 0, encolada: null, tramos: [] } as const;
    expect([empezo(vacia), acabo(vacia), llego(vacia)]).toEqual([null, null, null]);
  });

  it('cuando el programa termina no queda nada por ocurrir', () => {
    expect(proximo(acabada, JUGUETE)).toBeNull();
    expect(acabada.procesador).toEqual({ tipo: 'termina', desde: acabada.ahora });
    expect(avanzar(acabada, { tipo: 'procesador', en: acabada.ahora }, JUGUETE)).toEqual({
      estado: acabada,
      sucesos: [],
    });
    expect(avanzar(acabada, { tipo: 'acaba', fase: 'ida', en: acabada.ahora }, JUGUETE)).toEqual({
      estado: acabada,
      sucesos: [],
    });
  });

  it('el tiempo total es el del procesador al acabar su programa', () => {
    expect(cuantoTarda(plan({ bytes: 100_000 }), JUGUETE)).toBe(38_000);
  });
});

describe('usar un resultado', () => {
  it('sin esperar, se usa antes de que llegue y se apunta', () => {
    const sin = final({ ...DOS, espera: 'ninguna', usar: true });
    expect(sin.usos).toEqual([
      { trozo: 1, aTiempo: false },
      { trozo: 2, aTiempo: false },
    ]);
  });

  it('con memoria paginable la copia de vuelta no vuelve hasta que ha llegado, así que da igual', () => {
    const sin = final({ ...DOS, memoria: 'paginable', espera: 'ninguna', usar: true });
    expect(sin.usos.map(({ aTiempo }) => aTiempo)).toEqual([true, true]);
  });

  it.each(['al-final', 'cada-trozo', 'por-evento'] as const)('esperando %s, siempre ha llegado', (espera) => {
    const con = final({ ...DOS, espera, usar: true });
    expect(con.usos).toEqual([
      { trozo: 1, aTiempo: true },
      { trozo: 2, aTiempo: true },
    ]);
  });
});

describe('la GPU a otra frecuencia', () => {
  it('alarga los kernels en proporción y no toca las copias', () => {
    const lenta = aFrecuencia(JUGUETE, 500);
    expect(lenta.mhz).toBe(500);
    expect(lenta.ida).toEqual(JUGUETE.ida);
    expect(lenta.calculo.ligero).toEqual({ bytes: [0, 1_000_000], ns: [2000, 22_000] });
    expect(lenta.calculo.pesado.ns).toEqual([2000, 402_000]);
    expect(aFrecuencia(JUGUETE, JUGUETE.mhz)).toEqual(JUGUETE);
  });
});
