import { describe, expect, it } from 'vitest';
import type { Suelta } from '../anatomia/falta.ts';
import { conFalta } from './faltar.ts';
import type { Montaje, Solido, V3 } from './montaje.ts';

const pose = { mira: [0, 0, 0], distancia: 100, grados: 0, altura: 30 } as const;
const caja = (
  pieza: string,
  en: V3,
  extra: Partial<Pick<Solido, 'aparte' | 'turno' | 'giro' | 'copias'>> = {},
): Solido => ({
  id: `${pieza}/${en.join()}`,
  pieza,
  forma: 'caja',
  mide: [2, 1, 2],
  en,
  material: 'papel',
  ...extra,
});
const deUna = (...solidos: readonly Solido[]): Montaje => ({ metros: 1, pose, solidos });
const suelta = (queda: string, falta: string, relacion = 0): Suelta => ({
  relacion,
  tipo: 'necesita',
  queda,
  falta,
});
const hilos = ({ solidos }: Montaje) =>
  solidos.flatMap((solido) =>
    solido.id.startsWith('hilo-suelto/') && solido.forma === 'hilo' ? [solido] : [],
  );
const sin = (...seVan: readonly string[]) => ({ seVan, sueltas: [suelta('nucleo', 'chip')] });

describe('quitar una pieza, a la vista', () => {
  const montaje = deUna(caja('chip', [10, 0, 0]), caja('nucleo', [0, 0, 0]), caja('reloj', [0, 0, 9]));

  it('primero sale un hilo de lo que sigue en su sitio a lo que se va, y nada se mueve', () => {
    const { solidos } = conFalta(montaje, sin('chip'), 'unida');
    expect(solidos.slice(0, 3)).toEqual(montaje.solidos);
    expect(solidos).toHaveLength(4);
    expect(hilos(conFalta(montaje, sin('chip'), 'unida'))).toMatchObject([
      { en: [0, 1, 0], hasta: [10, 1, 0] },
    ]);
  });

  it('después se levanta solo lo que se va, y del hilo queda un cabo en lo que sigue', () => {
    const alzada = conFalta(montaje, sin('chip'), 'alzada');
    expect(alzada.solidos[0]?.en).toEqual([10, expect.closeTo(7), 0]);
    expect(alzada.solidos.slice(1, 3)).toEqual(montaje.solidos.slice(1));
    const [cabo] = hilos(alzada);
    expect(cabo).toMatchObject({ en: [0, 1, 0], hasta: [2, expect.closeTo(1.8), 0] });
  });

  it('al final ya no está, y el cabo se queda', () => {
    const ida = conFalta(montaje, sin('chip'), 'ida');
    expect(ida.solidos.map(({ pieza }) => pieza)).toEqual(['nucleo', 'reloj', undefined]);
    expect(hilos(ida)).toEqual(hilos(conFalta(montaje, sin('chip'), 'alzada')));
  });

  it('un hilo del dibujo que se va sube entero', () => {
    const cable: Solido = {
      id: 'cable',
      pieza: 'chip',
      forma: 'hilo',
      en: [1, 0, 0],
      hasta: [2, 3, 0],
      radio: 1,
      material: 'oro',
    };
    const [alzado] = conFalta(deUna(cable), { seVan: ['chip'], sueltas: [] }, 'alzada').solidos;
    expect(alzado).toMatchObject({ en: [1, expect.closeTo(7), 0], hasta: [2, expect.closeTo(10), 0] });
  });

  it('el hilo une los dos sólidos más cercanos', () => {
    const varios = deUna(
      caja('chip', [30, 0, 0]),
      caja('chip', [10, 0, 0]),
      caja('nucleo', [-50, 0, 0]),
      caja('nucleo', [0, 0, 0]),
    );
    expect(hilos(conFalta(varios, sin('chip'), 'unida'))).toMatchObject([
      { en: [0, 1, 0], hasta: [10, 1, 0] },
    ]);
  });

  it('dos relaciones entre las mismas piezas son un solo hilo', () => {
    const sueltas = [suelta('nucleo', 'chip', 0), suelta('nucleo', 'chip', 1), suelta('reloj', 'chip', 2)];
    expect(hilos(conFalta(montaje, { seVan: ['chip'], sueltas }, 'unida'))).toHaveLength(2);
  });

  it('de lo que no tiene cuerpo no sale ningún hilo', () => {
    const sueltas = [suelta('idea', 'chip'), suelta('nucleo', 'otra-idea')];
    expect(hilos(conFalta(montaje, { seVan: ['chip'], sueltas }, 'unida'))).toEqual([]);
  });
});

describe('de dónde sale el hilo', () => {
  const hiloDesde = (nucleo: Solido): unknown =>
    hilos(conFalta(deUna(nucleo, caja('chip', [99, 0, 0])), sin('chip'), 'unida'))[0]?.en;

  it('del medio de todas las copias, por arriba', () => {
    const copias = { cuantas: [3, 2, 5], paso: [4, 6, 1] } as const;
    expect(hiloDesde(caja('nucleo', [0, 0, 0], { copias }))).toEqual([4, 7, 2]);
  });

  it('de la cara de arriba, también si está girada', () => {
    const [x, y, z] = [expect.closeTo(-1), expect.closeTo(0), expect.closeTo(0)];
    expect(hiloDesde(caja('nucleo', [0, 0, 0], { giro: [0, 0, 90] }))).toEqual([x, y, z]);
  });

  it('del centro de una hoja', () => {
    const hoja: Solido = {
      id: 'hoja',
      pieza: 'nucleo',
      forma: 'hoja',
      en: [1, 0, 1],
      material: 'papel',
      hoja: {
        contorno: [
          [0, 0],
          [4, 0],
          [4, -2],
          [0, -2],
        ],
      },
    };
    expect(hiloDesde(hoja)).toEqual([3, 0, 0]);
  });
});

describe('quitar una pieza con el dibujo despiezado', () => {
  const montaje = deUna(
    caja('chip', [10, 0, 0], { aparte: [0, 20, 0], turno: 0 }),
    caja('nucleo', [0, 0, 0], { aparte: [0, 5, 0], turno: 1 }),
    caja('placa', [0, -1, 0]),
  );

  it('el hilo llega a donde está ahora cada una', () => {
    const [hilo] = hilos(conFalta(montaje, sin('chip'), 'unida', [1]));
    // El motor lo aparta con la pieza que sigue en su sitio, que ha subido 5.
    expect(hilo).toMatchObject({ en: [0, 1, 0], hasta: [10, 16, 0], aparte: [0, 5, 0], turno: 1 });
  });

  it('las demás siguen saliendo en su turno, aunque ya no quede nadie en el primero', () => {
    expect(conFalta(montaje, sin('chip'), 'ida', [1]).turnos).toEqual([0, 1]);
  });

  it('si el montaje ya traía sus turnos, son esos', () => {
    expect(conFalta({ ...montaje, turnos: [0, 0.5, 1] }, sin('chip'), 'ida').turnos).toEqual([0, 0.5, 1]);
  });
});

describe('quitar una pieza con otro montaje dentro', () => {
  const dentro = deUna(caja('puerta', [3, 0, 0]), caja('canal', [0, 0, 0]));
  const montaje: Montaje = {
    ...deUna(caja('chip', [10, 0, 0]), caja('nucleo', [0, 0, 0])),
    dentro: { pieza: 'chip', en: [10, 0, 0], montaje: dentro },
  };

  it('lo de dentro sigue ahí mientras se levanta y se va con ella', () => {
    expect(conFalta(montaje, sin('chip'), 'alzada').dentro?.montaje.solidos).toEqual(dentro.solidos);
    expect(conFalta(montaje, sin('chip'), 'ida')).not.toHaveProperty('dentro');
  });

  it('entre piezas de dentro, el hilo sale dentro', () => {
    const falta = { seVan: ['puerta'], sueltas: [suelta('canal', 'puerta')] };
    const puesto = conFalta(montaje, falta, 'ida');
    expect(hilos(puesto)).toEqual([]);
    expect(puesto.dentro?.montaje.solidos.map(({ id }) => id)).toEqual([
      'canal/0,0,0',
      'hilo-suelto/canal/puerta',
    ]);
  });
});
