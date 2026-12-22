import { describe, expect, it } from 'vitest';
import { avanzarCarga, iniciarCarga, siguienteDeCarga } from './motor.ts';
import { describirCarga, enMilisegundos, narrarCarga } from './narrar.ts';
import { examinarCarga, piezasDeCarga } from './piezas.ts';
import type { ConfiguracionDeCarga, EstadoDeCarga } from './tipos.ts';

const pagos = { puestos: 1, mediaMs: 100, reparto: 'fijo', cola: null, miraElPlazo: false } as const;
const catalogo = { puestos: 4, mediaMs: 10, reparto: 'fijo', cola: null, miraElPlazo: false } as const;

const base: ConfiguracionDeCarga = {
  modo: 'carga',
  semilla: 1,
  llegadas: { compra: { cadaMs: 60, reparto: 'fijo', cuantas: 3 } },
  destinos: { pagos, catalogo },
  hilos: null,
  compartimentos: null,
  plazoMs: null,
  reintentos: { maximo: 0, esperaMs: 0, crece: false, topeMs: 0, alAzar: false },
  plomos: null,
  averias: [],
  lentitud: 5,
  tramoMs: null,
};
const con = (cambios: Partial<ConfiguracionDeCarga>): EstadoDeCarga => iniciarCarga({ ...base, ...cambios });

/** Avanza cita a cita hasta la primera que caiga después de `ms`. */
function hasta(estado: EstadoDeCarga, ms: number): EstadoDeCarga {
  let actual = estado;
  while ((actual.agenda[0]?.en ?? Number.POSITIVE_INFINITY) <= ms * 1000) {
    actual = avanzarCarga(actual, { tipo: 'sigue' }).estado;
  }
  return actual;
}
const cuenta = (estado: EstadoDeCarga): string =>
  avanzarCarga(estado, { tipo: 'sigue' })
    .sucesos.map((suceso) => narrarCarga(suceso).texto)
    .join(' ');
const valor = (estado: EstadoDeCarga, id: string): string | undefined => examinarCarga(estado, id)?.valor;

describe('lo que cuenta la carga', () => {
  it('dice cuántas hay delante, y cuánto ha tardado la que sale', () => {
    const inicio = con({});
    expect(cuenta(inicio)).toBe(
      'Llega la compra 1. La tienda llama al servicio de pagos. El puesto 1 de pagos se pone con la compra 1.',
    );
    expect(cuenta(hasta(inicio, 60))).toBe(
      'Llega la compra 2. La tienda llama al servicio de pagos y la petición se pone a la cola, la primera.',
    );
    expect(cuenta(hasta(inicio, 180))).toBe(
      'La compra 2 tiene respuesta 140 ms después de llegar. El puesto 1 de pagos se pone con la compra 3.',
    );
  });

  it('cuando vence el plazo, avisa de que el trabajo sigue en la cola sin que nadie lo espere', () => {
    const estado = hasta(con({ plazoMs: 130 }), 200);
    expect(cuenta(estado)).toBe(
      'Se acaba el plazo de la compra 2. La tienda deja de esperar, pero el encargo sigue en el servicio de pagos, que no se entera. La compra 2 se queda sin respuesta, 130 ms después de llegar.',
    );
    expect(cuenta(hasta(estado, 250))).toBe(
      'El servicio de pagos acaba la compra 2 y ya no la espera nadie: 100 ms de trabajo tirados. El puesto 1 de pagos se pone con la compra 3.',
    );
  });

  it('describe la próxima cita antes de que ocurra', () => {
    const inicio = con({ averias: [{ destino: 'pagos', enMs: 70, salud: 'lento' }] });
    const describe_ = (ms: number): string => describirCarga({ tipo: 'sigue' }, hasta(inicio, ms));
    expect(describe_(0)).toBe('Llega la compra 1');
    expect(describe_(60)).toBe('El servicio de pagos empieza a ir lento');
    expect(describe_(120)).toBe('El servicio de pagos acaba la compra 1');
    expect(describirCarga({ tipo: 'sigue' }, hasta(inicio, 9999))).toBe('No queda nada previsto');
    expect(describirCarga({ tipo: 'adelanta', ms: 250 }, inicio)).toBe('Pasan 250 ms');
    expect(describirCarga({ tipo: 'adelanta', ms: Number.NaN }, inicio)).toBe('No pasa el tiempo');
  });

  it('escribe los milisegundos como en español', () => {
    expect([0, 1500, 40_000, 40_049, 12_345_600].map(enMilisegundos)).toEqual([
      '0 ms',
      '1,5 ms',
      '40 ms',
      '40 ms',
      '12\u202f345,6 ms',
    ]);
  });
});

describe('lo que se puede examinar en la carga', () => {
  it('cada encargo está en la cola o en su puesto, y dice si alguien lo espera', () => {
    const estado = hasta(con({ plazoMs: 130 }), 200);
    expect(examinarCarga(estado, 'pagos/puesto-1')).toMatchObject({
      valor: 'con la compra 2',
      partes: ['encargo-2-1'],
    });
    expect(examinarCarga(estado, 'encargo-2-1')).toMatchObject({
      padre: 'pagos/puesto-1',
      relaciones: [{ tipo: 'alimenta', hacia: 'peticion-2' }],
    });
    const vencida = hasta(estado, 250);
    expect(valor(vencida, 'encargo-2-1')).toBe('en un puesto, y ya no lo espera nadie');
    expect(examinarCarga(vencida, 'encargo-2-1')?.relaciones).toEqual([]);
    expect(valor(vencida, 'pagos/cola')).toBe('1 esperando');
    expect(examinarCarga(vencida, 'peticion-2')).toBeNull();
  });

  it('un cliente sin hilo está en la espera, y con hilo, en los hilos de su compartimento', () => {
    const mezcla: Partial<ConfiguracionDeCarga> = {
      hilos: 2,
      llegadas: {
        compra: { cadaMs: 60, reparto: 'fijo', cuantas: 3 },
        consulta: { cadaMs: 130, reparto: 'fijo', cuantas: 1 },
      },
    };
    const juntos = hasta(con(mezcla), 130);
    expect(valor(juntos, 'tienda/hilos')).toBe('2 de 2 ocupados');
    expect(examinarCarga(juntos, 'tienda/espera')?.partes).toEqual(['peticion-3']);
    const aparte = hasta(con({ ...mezcla, compartimentos: { compra: 1, consulta: 1 } }), 130);
    expect(examinarCarga(aparte, 'tienda')?.partes).toEqual([
      'tienda/compras',
      'tienda/consultas',
      'tienda/espera',
    ]);
    expect(examinarCarga(aparte, 'tienda/consultas')?.partes).toEqual(['peticion-3']);
    expect(examinarCarga(aparte, 'tienda/hilos')).toBeNull();
  });

  it('el cortacircuitos dice cómo está y cuándo volverá a probar', () => {
    const estado = con({
      averias: [{ destino: 'pagos', enMs: 0, salud: 'apagado' }],
      plazoMs: 10,
      plomos: { umbral: 2, descansoMs: 300 },
      llegadas: { compra: { cadaMs: 60, reparto: 'fijo', cuantas: 9 } },
    });
    expect(valor(estado, 'plomos')).toBe('deja pasar las llamadas');
    const saltado = hasta(estado, 130);
    expect(valor(saltado, 'plomos')).toBe('ha saltado');
    expect(examinarCarga(saltado, 'plomos')?.cifras).toContainEqual({
      nombre: 'Volverá a probar',
      valor: 'a los 430 ms',
      categoria: 'ilustracion',
    });
    expect(valor(hasta(estado, 480), 'plomos')).toBe('deja pasar una llamada de prueba');
    expect(piezasDeCarga(con({}))).not.toContain('plomos');
    expect(examinarCarga(con({}), 'plomos')).toBeNull();
  });

  it('las cuentas separan lo servido de lo que se quedó sin respuesta', () => {
    let estado = con({ plazoMs: 130, tramoMs: 100 });
    for (let accion = siguienteDeCarga(estado); accion !== null; accion = siguienteDeCarga(estado)) {
      ({ estado } = avanzarCarga(estado, accion));
    }
    expect(valor(estado, 'cuentas')).toBe('1 con respuesta, 2 sin ella');
    expect(valor(estado, 'cuentas/compra')).toBe('1 de 3 con respuesta');
    expect(examinarCarga(estado, 'pagos')?.cifras).toContainEqual({
      nombre: 'Trabajo tirado',
      valor: '67 %',
      categoria: 'ilustracion',
    });
    // Dos clientes se fueron sin respuesta, pero pagos cobró las tres compras.
    expect(examinarCarga(estado, 'pagos')?.cifras).toContainEqual({
      nombre: 'Cobros hechos',
      valor: '3',
      categoria: 'ilustracion',
    });
    expect(examinarCarga(estado, 'curva/tramo-2')).toMatchObject({
      nombre: 'De 100 a 200 ms',
      valor: '2 en pagos al acabar',
    });
  });

  it('lo que no existe no se puede examinar', () => {
    const ids = [
      '',
      'x',
      'pagos/puesto-2',
      'pagos/puesto-0',
      'peticion-1',
      'encargo-1-1',
      'catalogo',
      'curva',
      'cuentas/consulta',
      'cuentas/x',
      'tienda/espera',
      'pagos/cola/x',
    ];
    for (const id of ids) expect(examinarCarga(con({}), id), id).toBeNull();
    expect(examinarCarga(con({ tramoMs: 100 }), 'curva/tramo-9')).toBeNull();
  });
});
