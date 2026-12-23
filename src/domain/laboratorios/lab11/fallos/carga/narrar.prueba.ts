/** Cada suceso de la tienda con la frase que lo cuenta y las piezas que señala. */
import { describe, expect, it } from 'vitest';
import { avanzarCarga, iniciarCarga } from './motor.ts';
import { describirCarga, enCifras, narrarCarga } from './narrar.ts';
import type { AccionDeCarga, ConfiguracionDeCarga, SucesoDeCarga } from './tipos.ts';

const compra = { numero: 7, clase: 'compra', destino: 'pagos' } as const;
const consulta = { numero: 8, clase: 'consulta', destino: 'catalogo' } as const;

const CASOS: readonly (readonly [SucesoDeCarga, string, readonly string[] | undefined])[] = [
  [{ tipo: 'llega', numero: 7, clase: 'compra' }, 'Llega la compra 7.', ['cuentas/compra']],
  [{ tipo: 'llega', numero: 8, clase: 'consulta' }, 'Llega la consulta 8.', ['cuentas/consulta']],
  [
    { tipo: 'sin-hilo', numero: 7, clase: 'compra', delante: 0 },
    'No hay ningún hilo libre para atenderla: espera.',
    ['peticion-7'],
  ],
  [
    { tipo: 'sin-hilo', numero: 7, clase: 'compra', delante: 1 },
    'No hay ningún hilo libre para atenderla: espera detrás de otra.',
    ['peticion-7'],
  ],
  [
    { tipo: 'sin-hilo', numero: 7, clase: 'compra', delante: 5 },
    'No hay ningún hilo libre para atenderla: espera detrás de otras 5.',
    ['peticion-7'],
  ],
  [
    { tipo: 'llama', ...consulta, intento: 1, encuentra: 'puesto', delante: 0 },
    'La tienda llama al catálogo.',
    ['peticion-8', 'encargo-8-1'],
  ],
  [
    { tipo: 'llama', ...compra, intento: 3, encuentra: 'puesto', delante: 0 },
    'La tienda llama por 3.ª vez para la compra 7 al servicio de pagos.',
    ['peticion-7', 'encargo-7-3'],
  ],
  [
    { tipo: 'llama', ...compra, intento: 1, encuentra: 'cola', delante: 0 },
    'La tienda llama al servicio de pagos y la petición se pone a la cola, la primera.',
    ['peticion-7', 'encargo-7-1'],
  ],
  [
    { tipo: 'llama', ...compra, intento: 1, encuentra: 'cola', delante: 4 },
    'La tienda llama al servicio de pagos y la petición se pone a la cola, con 4 delante.',
    ['peticion-7', 'encargo-7-1'],
  ],
  [
    { tipo: 'llama', ...compra, intento: 1, encuentra: 'cola-llena', delante: 4 },
    'La tienda llama al servicio de pagos, que tiene la cola llena.',
    ['pagos'],
  ],
  [
    { tipo: 'llama', ...compra, intento: 1, encuentra: 'nadie', delante: 0 },
    'La tienda llama al servicio de pagos. Está apagado, pero la tienda no lo sabe: se queda esperando.',
    ['peticion-7'],
  ],
  [
    { tipo: 'empieza', ...compra, intento: 2, puesto: 1 },
    'El puesto 1 de pagos se pone con la compra 7.',
    ['encargo-7-2', 'pagos/puesto-1'],
  ],
  [
    { tipo: 'empieza', ...consulta, intento: 1, puesto: 4 },
    'El puesto 4 del catálogo se pone con la consulta 8.',
    ['encargo-8-1', 'catalogo/puesto-4'],
  ],
  [
    { tipo: 'servida', ...compra, intento: 1, tardo: 52_000 },
    'La compra 7 tiene respuesta 52 ms después de llegar.',
    ['peticion-7', 'encargo-7-1', 'cuentas/compra'],
  ],
  [
    { tipo: 'para-nadie', ...compra, intento: 1, gastado: 40_000, vaPor: 3 },
    'El servicio de pagos acaba el intento 1 de la compra 7, que ya no espera nadie, porque la tienda va por el 3: 40 ms de trabajo tirados.',
    ['encargo-7-1'],
  ],
  [
    { tipo: 'para-nadie', ...compra, intento: 2, gastado: 40_000, vaPor: null },
    'El servicio de pagos acaba la compra 7 y ya no la espera nadie: 40 ms de trabajo tirados.',
    ['encargo-7-2'],
  ],
  [
    { tipo: 'salta', ...compra, intento: 1, vaPor: 2 },
    'El servicio de pagos se salta el intento 1 de la compra 7: mira el plazo y ve que ya ha vencido. La tienda va por el 2.',
    ['encargo-7-1', 'pagos'],
  ],
  [
    { tipo: 'salta', ...consulta, intento: 1, vaPor: null },
    'El catálogo se salta la consulta 8: mira el plazo y ve que ya no la espera nadie.',
    ['encargo-8-1', 'catalogo'],
  ],
  [
    { tipo: 'falla-el-intento', ...compra, intento: 1, motivo: 'plazo', sigueAlli: true },
    'Se acaba el plazo de la compra 7. La tienda deja de esperar, pero el encargo sigue en el servicio de pagos, que no se entera.',
    ['peticion-7', 'encargo-7-1'],
  ],
  [
    { tipo: 'falla-el-intento', ...consulta, intento: 1, motivo: 'plazo', sigueAlli: true },
    'Se acaba el plazo de la consulta 8. La tienda deja de esperar, pero el encargo sigue en el catálogo, que no se entera.',
    ['peticion-8', 'encargo-8-1'],
  ],
  [
    { tipo: 'falla-el-intento', ...compra, intento: 1, motivo: 'plazo', sigueAlli: false },
    'Se acaba el plazo de la compra 7 y nadie ha contestado.',
    ['peticion-7'],
  ],
  [
    { tipo: 'falla-el-intento', ...compra, intento: 1, motivo: 'cola-llena', sigueAlli: false },
    'En vez de hacerla esperar, le dice que no en el acto.',
    undefined,
  ],
  [
    { tipo: 'falla-el-intento', ...compra, intento: 1, motivo: 'plomos', sigueAlli: false },
    'El cortacircuitos no deja salir la llamada de la compra 7: falla en el acto, sin molestar al servicio de pagos.',
    ['plomos'],
  ],
  [
    { tipo: 'volvera', numero: 7, clase: 'compra', intento: 2, espera: 0 },
    'Lo intentará otra vez ahora mismo: será el intento 2.',
    ['peticion-7'],
  ],
  [
    { tipo: 'volvera', numero: 7, clase: 'compra', intento: 3, espera: 150_500 },
    'Lo intentará otra vez dentro de 150,5 ms: será el intento 3.',
    ['peticion-7'],
  ],
  [
    { tipo: 'se-rinde', numero: 7, clase: 'compra', tardo: 0 },
    'La compra 7 se queda sin respuesta, pero lo sabe al instante.',
    ['cuentas/compra'],
  ],
  [
    { tipo: 'se-rinde', numero: 8, clase: 'consulta', tardo: 200_000 },
    'La consulta 8 se queda sin respuesta, 200 ms después de llegar.',
    ['cuentas/consulta', 'peticion-8'],
  ],
  [
    { tipo: 'saltan-los-plomos', fallos: 3, descanso: 300_000 },
    'Van 3 fallos seguidos y salta el cortacircuitos: no saldrá ninguna llamada a pagos hasta que pasen 300 ms sin otro fallo.',
    ['plomos'],
  ],
  [
    { tipo: 'descansa-de-nuevo', numero: 7, clase: 'compra', descanso: 300_000 },
    'La llamada de la compra 7 había salido antes de que saltara el cortacircuitos, y también falla: el descanso de 300 ms vuelve a empezar.',
    ['plomos'],
  ],
  [
    { tipo: 'prueba-suerte', numero: 7, clase: 'compra' },
    'Ha pasado el descanso. El cortacircuitos deja pasar una sola llamada, la compra 7, para ver si pagos funciona.',
    ['plomos'],
  ],
  [
    { tipo: 'vuelve-la-luz', eraLaPrueba: true },
    'La llamada de prueba ha salido bien: el cortacircuitos vuelve a dejar pasar todas.',
    ['plomos'],
  ],
  [
    { tipo: 'vuelve-la-luz', eraLaPrueba: false },
    'Esa llamada había salido antes de que saltara el cortacircuitos. Lo toma por buena señal, sin esperar a la prueba, y vuelve a dejar pasar todas.',
    ['plomos'],
  ],
  [
    { tipo: 'cambia', destino: 'pagos', salud: 'lento', perdidos: 0 },
    'El servicio de pagos empieza a ir lento.',
    ['pagos'],
  ],
  [
    { tipo: 'cambia', destino: 'catalogo', salud: 'apagado', perdidos: 1 },
    'El catálogo se apaga y pierde el encargo que tenía entre manos.',
    ['catalogo'],
  ],
  [
    { tipo: 'cambia', destino: 'pagos', salud: 'apagado', perdidos: 6 },
    'El servicio de pagos se apaga y pierde los 6 encargos que tenía entre manos.',
    ['pagos'],
  ],
  [
    { tipo: 'cambia', destino: 'pagos', salud: 'bien', perdidos: 0 },
    'El servicio de pagos vuelve a funcionar bien.',
    ['pagos'],
  ],
  [
    { tipo: 'ya-estaba', destino: 'pagos', salud: 'apagado' },
    'El servicio de pagos ya estaba apagado.',
    undefined,
  ],
  [{ tipo: 'ya-estaba', destino: 'catalogo', salud: 'lento' }, 'El catálogo ya iba lento.', undefined],
  [
    { tipo: 'ya-estaba', destino: 'pagos', salud: 'bien' },
    'El servicio de pagos ya funcionaba bien.',
    undefined,
  ],
  [
    { tipo: 'pasa-el-tiempo', desde: 0, hasta: 300_000, servidas: 4, fallidas: 2 },
    'De los 0 ms a los 300 ms: 4 con respuesta y 2 sin ella.',
    undefined,
  ],
  [{ tipo: 'no-procede', porque: 'Ese servicio ya está así.' }, 'Ese servicio ya está así.', undefined],
];

describe('la narración de cada suceso', () => {
  it.each(CASOS)('%j', (suceso, texto, piezas) => {
    expect(narrarCarga(suceso)).toEqual(piezas === undefined ? { texto } : { texto, piezas });
  });
});

describe('la descripción de la próxima cita', () => {
  const tienda: ConfiguracionDeCarga = {
    modo: 'carga',
    semilla: 1,
    llegadas: {
      compra: { cadaMs: 30, reparto: 'fijo', cuantas: 1 },
      consulta: { cadaMs: 50, reparto: 'fijo', cuantas: 1 },
    },
    destinos: {
      pagos: { puestos: 1, mediaMs: 500, reparto: 'fijo', cola: null, miraElPlazo: false },
      catalogo: { puestos: 1, mediaMs: 500, reparto: 'fijo', cola: null, miraElPlazo: false },
    },
    hilos: null,
    compartimentos: null,
    plazoMs: 100,
    reintentos: { maximo: 1, esperaMs: 10, crece: false, topeMs: 10, alAzar: false },
    plomos: null,
    averias: [{ destino: 'catalogo', enMs: 5, salud: 'lento' }],
    lentitud: 1,
    tramoMs: null,
  };

  it('dice de quién es cada una, con su intento', () => {
    let estado = iniciarCarga(tienda);
    const dichas: string[] = [];
    while (estado.agenda.length > 0) {
      dichas.push(describirCarga({ tipo: 'sigue' }, estado));
      ({ estado } = avanzarCarga(estado, { tipo: 'sigue' }));
    }
    expect(dichas).toEqual([
      'El catálogo empieza a ir lento',
      'Llega la compra 1',
      'Llega la consulta 2',
      'Se acaba el plazo de la compra 1',
      'La compra 1 vuelve a llamar',
      'Se acaba el plazo de la consulta 2',
      'La consulta 2 vuelve a llamar',
      'Se acaba el plazo de la compra 1',
      'Se acaba el plazo de la consulta 2',
      'El servicio de pagos acaba la compra 1',
      'El catálogo acaba la consulta 2',
      'El servicio de pagos acaba la compra 1, intento 2',
      'El catálogo acaba la consulta 2, intento 2',
    ]);
  });

  it('dice qué hace el lector', () => {
    const estado = iniciarCarga(tienda);
    const acciones: readonly (readonly [AccionDeCarga, string])[] = [
      [{ tipo: 'cambia', destino: 'pagos', salud: 'apagado' }, 'El servicio de pagos se apaga'],
      [{ tipo: 'cambia', destino: 'catalogo', salud: 'bien' }, 'El catálogo vuelve a funcionar bien'],
      [{ tipo: 'adelanta', ms: 0.5 }, 'Pasan 0,5 ms'],
      [{ tipo: 'adelanta', ms: 0 }, 'No pasa el tiempo'],
      [{ tipo: 'adelanta', ms: Number.POSITIVE_INFINITY }, 'No pasa el tiempo'],
    ];
    for (const [accion, texto] of acciones) expect(describirCarga(accion, estado)).toBe(texto);
  });
});

describe('los números', () => {
  it('llevan coma decimal y se agrupan desde las cinco cifras', () => {
    expect([0, 7, 1234, 12_345, 1_234_567, 0.25, 3.96].map(enCifras)).toEqual([
      '0',
      '7',
      '1234',
      '12\u202f345',
      '1\u202f234\u202f567',
      '0,3',
      '4',
    ]);
  });
});
