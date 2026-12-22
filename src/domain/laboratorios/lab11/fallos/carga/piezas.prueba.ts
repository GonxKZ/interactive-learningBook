/** Qué contesta cada pieza de la tienda cuando el lector la señala, palabra por palabra. */
import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../../nucleo/motor.ts';
import { avanzarCarga, iniciarCarga } from './motor.ts';
import { examinarCarga, piezasDeCarga } from './piezas.ts';
import type { ConfiguracionDeCarga, EstadoDeCarga } from './tipos.ts';

const pagos = { puestos: 1, mediaMs: 100, reparto: 'fijo', cola: null, miraElPlazo: false } as const;
const catalogo = { puestos: 2, mediaMs: 10, reparto: 'fijo', cola: null, miraElPlazo: false } as const;
const reintentos = { maximo: 0, esperaMs: 0, crece: false, topeMs: 0, alAzar: false } as const;

const base: ConfiguracionDeCarga = {
  modo: 'carga',
  semilla: 1,
  llegadas: { compra: { cadaMs: 60, reparto: 'fijo', cuantas: 3 } },
  destinos: { pagos, catalogo },
  hilos: null,
  compartimentos: null,
  plazoMs: null,
  reintentos,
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
function pieza(estado: EstadoDeCarga, id: string): PiezaViva {
  const suya = examinarCarga(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
const cifras = (estado: EstadoDeCarga, id: string): readonly (readonly [string, string])[] =>
  (pieza(estado, id).cifras ?? []).map(({ nombre, valor }) => [nombre, valor]);

const DE_LAS_DOS: Partial<ConfiguracionDeCarga> = {
  llegadas: {
    compra: { cadaMs: 60, reparto: 'fijo', cuantas: 3 },
    consulta: { cadaMs: 125, reparto: 'fijo', cuantas: 2 },
  },
};

it('las piezas dependen de lo que tenga la tienda', () => {
  expect(piezasDeCarga(con({}))).toEqual(['tienda', 'pagos', 'cuentas']);
  expect(piezasDeCarga(con({ ...DE_LAS_DOS, plomos: { umbral: 2, descansoMs: 100 }, tramoMs: 100 }))).toEqual(
    ['tienda', 'plomos', 'pagos', 'catalogo', 'cuentas', 'curva'],
  );
});

describe('la tienda y sus hilos', () => {
  it('sin límite de hilos no hay nadie esperando uno', () => {
    const estado = hasta(con({}), 120);
    expect(pieza(estado, 'tienda')).toMatchObject({
      padre: null,
      nombre: 'Tienda',
      valor: '2 dentro',
      partes: ['tienda/hilos'],
    });
    expect(pieza(estado, 'tienda/hilos')).toMatchObject({
      padre: 'tienda',
      nombre: 'Hilos de la tienda',
      valor: '2 en uso',
      explicacion:
        'Los comparten todas las peticiones. Un hilo que espera a un servicio no puede hacer otra cosa.',
      partes: ['peticion-1', 'peticion-2'],
      relaciones: [
        {
          tipo: 'necesita',
          hacia: 'pagos',
          explicacion: 'El hilo no se suelta hasta que contesta o se acaba el plazo.',
        },
      ],
    });
    expect(pieza(estado, 'tienda/hilos')).not.toHaveProperty('cita');
    expect(examinarCarga(estado, 'tienda/espera')).toBeNull();
    expect(examinarCarga(estado, 'tienda/compras')).toBeNull();
    expect(examinarCarga(estado, 'tienda/x')).toBeNull();
  });

  it('con un límite, los que no caben esperan aparte', () => {
    const inicio = con({ hilos: 1 });
    expect(pieza(inicio, 'tienda')).toMatchObject({
      valor: '0 dentro',
      partes: ['tienda/hilos', 'tienda/espera'],
    });
    expect(pieza(inicio, 'tienda/espera')).toMatchObject({ valor: 'nadie', partes: [] });
    const lleno = hasta(inicio, 120);
    expect(pieza(lleno, 'tienda/hilos').valor).toBe('1 de 1 en uso');
    expect(pieza(lleno, 'tienda/espera')).toMatchObject({
      padre: 'tienda',
      nombre: 'Clientes sin hilo',
      valor: '1 esperando',
      explicacion:
        'Han llegado cuando no quedaba ningún hilo que pudiera atenderlos. Entran por orden de llegada.',
      partes: ['peticion-2'],
    });
    expect(pieza(lleno, 'peticion-2')).toMatchObject({
      padre: 'tienda/espera',
      nombre: 'Compra 2',
      valor: 'espera un hilo',
      relaciones: [],
    });
  });

  it('en compartimentos, cada clase tiene los suyos y solo necesita su servicio', () => {
    const estado = hasta(con({ ...DE_LAS_DOS, compartimentos: { compra: 2, consulta: 1 } }), 125);
    expect(pieza(estado, 'tienda').partes).toEqual(['tienda/compras', 'tienda/consultas', 'tienda/espera']);
    expect(pieza(estado, 'tienda/compras')).toMatchObject({
      nombre: 'Hilos para compras',
      valor: '2 de 2 en uso',
      explicacion: 'Solo sirven para compras. Si se acaban, las demás peticiones siguen teniendo los suyos.',
      relaciones: [{ tipo: 'necesita', hacia: 'pagos' }],
      cita: { recurso: '16_gui_2026_microsoft_cloud_pattern_bulkhead', lugar: '§ Solution' },
    });
    expect(pieza(estado, 'tienda/consultas')).toMatchObject({
      valor: '1 de 1 en uso',
      partes: ['peticion-3'],
      relaciones: [{ tipo: 'necesita', hacia: 'catalogo' }],
    });
    expect(examinarCarga(estado, 'tienda/hilos')).toBeNull();
  });
});

describe('un cliente', () => {
  it('espera su encargo, y dice cuánto lleva', () => {
    const estado = hasta(con(DE_LAS_DOS), 125);
    expect(pieza(estado, 'peticion-1')).toMatchObject({
      padre: 'tienda/hilos',
      nombre: 'Compra 1',
      valor: 'espera a pagos',
      explicacion: 'Un cliente que espera respuesta. Llegó a los 60 ms y lleva 65 ms esperando.',
      relaciones: [{ tipo: 'espera', hacia: 'encargo-1-1', explicacion: 'Es el trabajo que ha encargado.' }],
    });
    expect(pieza(estado, 'peticion-3')).toMatchObject({ nombre: 'Consulta 3', valor: 'espera al catálogo' });
  });

  it('si el servicio está apagado, espera a quien no va a contestar', () => {
    const apagado = con({
      averias: [{ destino: 'pagos', enMs: 0, salud: 'apagado' }],
      plazoMs: 50,
      reintentos: { ...reintentos, maximo: 1, esperaMs: 100, topeMs: 100 },
      llegadas: { compra: { cadaMs: 60, reparto: 'fijo', cuantas: 1 } },
    });
    expect(pieza(hasta(apagado, 60), 'peticion-1').relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'pagos',
        explicacion: 'El servicio no tiene su encargo, así que no va a contestar. La tienda no lo sabe.',
      },
    ]);
    const entreMedias = hasta(apagado, 110);
    expect(pieza(entreMedias, 'peticion-1')).toMatchObject({
      padre: 'tienda/hilos',
      valor: 'volverá a llamar, intento 2',
      relaciones: [],
    });
    expect(pieza(hasta(apagado, 210), 'peticion-1').valor).toBe('espera a pagos, intento 2');
  });
});

describe('un encargo', () => {
  const insistente = con({
    plazoMs: 60,
    reintentos: { ...reintentos, maximo: 1 },
    llegadas: { compra: { cadaMs: 10, reparto: 'fijo', cuantas: 1 } },
  });

  it('dice si está en un puesto o en la cola, y para quién es', () => {
    expect(pieza(hasta(insistente, 10), 'encargo-1-1')).toMatchObject({
      padre: 'pagos/puesto-1',
      nombre: 'Encargo de la compra 1',
      valor: 'en un puesto',
      explicacion: 'El trabajo que la tienda ha pedido para un cliente.',
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'peticion-1',
          explicacion: 'Cuando se acabe, su resultado es la respuesta.',
        },
      ],
    });
  });

  it('el que ya no espera nadie se sigue haciendo, y el intento nuevo hace cola detrás', () => {
    const dos = hasta(insistente, 70);
    expect(pieza(dos, 'encargo-1-1')).toMatchObject({
      valor: 'en un puesto, y ya no lo espera nadie',
      explicacion:
        'La tienda dejó de esperarlo al acabarse el plazo, pero el servicio no lo sabe y lo hará igual.',
      relaciones: [],
    });
    expect(pieza(dos, 'encargo-1-2')).toMatchObject({
      padre: 'pagos/cola',
      nombre: 'Encargo de la compra 1, intento 2',
      valor: 'en la cola',
    });
    expect(cifras(dos, 'pagos/cola')).toEqual([
      ['Sitios', 'sin límite'],
      ['Ya no los espera nadie', '0'],
    ]);
    expect(pieza(hasta(insistente, 130), 'encargo-1-2').valor).toBe('en un puesto, y ya no lo espera nadie');
  });
});

describe('un servicio', () => {
  it('cuenta lo que ha hecho, lo que ha rechazado y lo que ha tirado', () => {
    const estado = hasta(con({ plazoMs: 130 }), 9999);
    expect(pieza(estado, 'pagos')).toMatchObject({
      nombre: 'Servicio de pagos',
      valor: 'funciona',
      explicacion: 'Hace falta para cada compra. Atiende unas pocas a la vez y las demás esperan en su cola.',
      partes: ['pagos/cola', 'pagos/puesto-1'],
    });
    expect(cifras(estado, 'pagos')).toEqual([
      ['Llamadas que se le han hecho', '3'],
      ['Cobros hechos', '3'],
      ['Rechazadas por cola llena', '0'],
      ['Saltadas por llegar tarde', '0'],
      ['Trabajo tirado', '67 %'],
    ]);
    const conLimite = hasta(con({ destinos: { pagos: { ...pagos, cola: 0 }, catalogo } }), 9999);
    expect(cifras(conLimite, 'pagos').slice(0, 3)).toEqual([
      ['Llamadas que se le han hecho', '3'],
      ['Cobros hechos', '2'],
      ['Rechazadas por cola llena', '1'],
    ]);
    const mirando = hasta(
      con({ plazoMs: 30, destinos: { pagos: { ...pagos, miraElPlazo: true }, catalogo } }),
      9999,
    );
    expect(cifras(mirando, 'pagos')).toContainEqual(['Saltadas por llegar tarde', '1']);
  });

  it('el catálogo cuenta consultas, y no ha tirado nada antes de empezar', () => {
    const estado = con(DE_LAS_DOS);
    expect(pieza(estado, 'catalogo')).toMatchObject({
      nombre: 'Catálogo',
      explicacion: 'Contesta a las consultas. No tiene nada que ver con pagos.',
      partes: ['catalogo/cola', 'catalogo/puesto-1', 'catalogo/puesto-2'],
    });
    expect(cifras(estado, 'catalogo')).toEqual([
      ['Llamadas que se le han hecho', '0'],
      ['Consultas hechas', '0'],
      ['Rechazadas por cola llena', '0'],
      ['Saltadas por llegar tarde', '0'],
      ['Trabajo tirado', '0 %'],
    ]);
  });

  it('dice si va lento o está apagado', () => {
    const averiado = (salud: 'lento' | 'apagado'): string =>
      pieza(hasta(con({ averias: [{ destino: 'pagos', enMs: 5, salud }] }), 5), 'pagos').valor;
    expect(averiado('lento')).toBe('va 5 veces más lento');
    expect(averiado('apagado')).toBe('apagado');
  });
});

describe('la cola y los puestos', () => {
  it('la cola dice su límite y a quién tiene', () => {
    expect(pieza(con({}), 'pagos/cola')).toMatchObject({
      padre: 'pagos',
      nombre: 'Cola de pagos',
      valor: 'vacía',
      explicacion:
        'No tiene límite. Si llega más trabajo del que se puede hacer, crece y crece, y la espera con ella.',
      partes: [],
      cita: {
        recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures',
        lugar: '§ Queue Management',
      },
    });
    const limitada = hasta(con({ plazoMs: 45, destinos: { pagos: { ...pagos, cola: 4 }, catalogo } }), 130);
    expect(pieza(limitada, 'pagos/cola')).toMatchObject({
      valor: '1 esperando',
      explicacion:
        'Como mucho caben 4. A quien no cabe se le dice que no en el acto, y así los que están dentro no esperan demasiado.',
      partes: ['encargo-2-1'],
    });
    expect(cifras(limitada, 'pagos/cola')).toEqual([
      ['Sitios', '4'],
      ['Ya no los espera nadie', '0'],
    ]);
    // La segunda se cansa a los 165 ms, cinco después de que quede libre el puesto; la tercera, a los 225.
    expect(cifras(hasta(limitada, 230), 'pagos/cola')[1]).toEqual(['Ya no los espera nadie', '1']);
  });

  it('un puesto está libre o con un encargo', () => {
    expect(pieza(con({}), 'pagos/puesto-1')).toMatchObject({
      padre: 'pagos',
      nombre: 'Puesto 1 de pagos',
      valor: 'libre',
      explicacion: 'Hace un encargo cada vez. Cuando acaba, coge el primero de la cola.',
      partes: [],
    });
    const ocupado = hasta(con(DE_LAS_DOS), 125);
    expect(pieza(ocupado, 'pagos/puesto-1')).toMatchObject({
      valor: 'con la compra 1',
      partes: ['encargo-1-1'],
    });
    expect(pieza(ocupado, 'catalogo/puesto-1')).toMatchObject({
      nombre: 'Puesto 1 del catálogo',
      valor: 'con la consulta 3',
    });
    expect(pieza(ocupado, 'catalogo/puesto-2').valor).toBe('libre');
    for (const id of ['catalogo/puesto-3', 'catalogo/puesto-0', 'catalogo/puesto-1x', 'catalogo/xpuesto-1']) {
      expect(examinarCarga(ocupado, id), id).toBeNull();
    }
  });
});

describe('el cortacircuitos', () => {
  it('dice cuántos fallos lleva y qué protege', () => {
    const inicio = con({
      averias: [{ destino: 'pagos', enMs: 0, salud: 'apagado' }],
      plazoMs: 10,
      plomos: { umbral: 2, descansoMs: 300 },
      llegadas: { compra: { cadaMs: 60, reparto: 'fijo', cuantas: 9 } },
    });
    expect(pieza(inicio, 'plomos')).toMatchObject({
      padre: null,
      nombre: 'Cortacircuitos',
      ingles: 'circuit breaker',
      relaciones: [
        { tipo: 'protege', hacia: 'pagos', explicacion: 'Cuando ha saltado, no le llega ninguna llamada.' },
      ],
      cita: { recurso: '16_gui_2014_fowler_circuit_breaker', lugar: '§ Circuit Breaker' },
    });
    expect(pieza(inicio, 'plomos').explicacion).toContain('Tras 2 fallos seguidos deja de llamar');
    expect(cifras(hasta(inicio, 70), 'plomos')).toEqual([
      ['Fallos seguidos', '1 de 2'],
      ['Llamadas que no dejó salir', '0'],
    ]);
    // Salta a los 130 ms y no deja salir las de 180 y 240.
    expect(cifras(hasta(inicio, 250), 'plomos')).toEqual([
      ['Fallos seguidos', '2 de 2'],
      ['Llamadas que no dejó salir', '2'],
      ['Volverá a probar', 'a los 430 ms'],
    ]);
    expect(cifras(hasta(inicio, 480), 'plomos')).toHaveLength(2);
  });
});

describe('las cuentas', () => {
  it('separan compras y consultas', () => {
    const inicio = con({ ...DE_LAS_DOS, plazoMs: 130 });
    expect(pieza(inicio, 'cuentas')).toMatchObject({
      valor: '0 con respuesta, 0 sin ella',
      partes: ['cuentas/compra', 'cuentas/consulta'],
    });
    expect(cifras(inicio, 'cuentas/compra')).toEqual([
      ['Sin respuesta', '0'],
      ['Espera media', 'todavía ninguna'],
      ['Espera más larga', 'todavía ninguna'],
    ]);
    const final = hasta(inicio, 9999);
    expect(pieza(final, 'cuentas')).toMatchObject({
      nombre: 'Cuentas',
      valor: '3 con respuesta, 2 sin ella',
      explicacion: 'Cómo les ha ido a los clientes que ya se han marchado.',
    });
    expect(pieza(final, 'cuentas/compra')).toMatchObject({
      padre: 'cuentas',
      nombre: 'Compras',
      valor: '1 de 3 con respuesta',
      explicacion: 'Las que faltan siguen dentro o se marcharon sin nada.',
    });
    expect(cifras(final, 'cuentas/compra')).toEqual([
      ['Sin respuesta', '2'],
      ['Espera media', '100 ms'],
      ['Espera más larga', '100 ms'],
    ]);
    expect(pieza(final, 'cuentas/consulta')).toMatchObject({
      nombre: 'Consultas',
      valor: '2 de 2 con respuesta',
    });
  });

  it('la media y la más larga no son lo mismo', () => {
    expect(cifras(hasta(con({}), 9999), 'cuentas/compra')).toEqual([
      ['Sin respuesta', '0'],
      ['Espera media', '140 ms'],
      ['Espera más larga', '180 ms'],
    ]);
  });
});

describe('la gráfica de pagos', () => {
  it('va por tramos, y cada uno cuenta lo suyo', () => {
    const inicio = con({ plazoMs: 130, tramoMs: 100 });
    expect(pieza(hasta(inicio, 60), 'curva')).toMatchObject({
      nombre: 'Gráfica de pagos',
      valor: '1 tramo',
      explicacion:
        'Cuántas llamadas recibe pagos en cada tramo, cuántos clientes tienen respuesta y cuántos encargos se le quedan dentro.',
      partes: ['curva/tramo-1'],
    });
    const estado = hasta(inicio, 180);
    expect(pieza(estado, 'curva')).toMatchObject({
      valor: '2 tramos',
      partes: ['curva/tramo-1', 'curva/tramo-2'],
    });
    expect(pieza(estado, 'curva/tramo-2')).toMatchObject({
      padre: 'curva',
      nombre: 'De 100 a 200 ms',
      valor: '2 en pagos al acabar',
      explicacion: 'Si las llamadas suben y las respuestas no, el trabajo se está yendo a otra parte.',
    });
    expect(cifras(estado, 'curva/tramo-2')).toEqual([
      ['Llamadas a pagos', '2'],
      ['Clientes con respuesta', '1'],
      ['Clientes sin respuesta', '0'],
    ]);
    for (const id of ['curva/tramo-3', 'curva/tramo-0', 'curva/tramo-1x', 'xcurva/tramo-1', 'curva/x']) {
      expect(examinarCarga(estado, id), id).toBeNull();
    }
    expect(examinarCarga(hasta(con({}), 60), 'curva/tramo-1')).toBeNull();
  });
});
