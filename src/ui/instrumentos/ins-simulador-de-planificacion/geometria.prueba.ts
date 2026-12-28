import { describe, expect, it } from 'vitest';
import { mesaDePlanificacion } from '#dominio/instrumentos/ins-simulador-de-planificacion/instrumento.ts';
import { avanzar, iniciar, siguiente } from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import type {
  Configuracion,
  Estado,
  Trabajo,
} from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import { trozosDe } from '#dominio/instrumentos/ins-simulador-de-planificacion/piezas.ts';
import { DEDO, numerosDelEje, VUELO, zonasDe } from '../linea-de-tiempo/tiempo.ts';
import {
  cuandoAsoma,
  dondeSeClava,
  dondeVaLaLetra,
  escalaDe,
  hastaDonde,
  lleva,
  loQuePone,
  pisosDe,
  ratosDe,
  subidasDe,
} from './geometria.ts';

const escena = (id: string) => {
  const encontrada = mesaDePlanificacion.escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return encontrada;
};
const correr = (configuracion: Configuracion, pasos: number): Estado => {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = siguiente(estado);
    if (accion === null) break;
    ({ estado } = avanzar(estado, accion));
  }
  return estado;
};
const enEscena = (id: string, pasos: number, cambio: Partial<Configuracion> = {}): Estado =>
  correr({ ...escena(id).configuracion, ...cambio }, pasos);
const otra = (id: string, pasos: number): Estado => {
  const { comparar } = escena(id);
  if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
  return correr(comparar.configuracion, pasos);
};
const cual = ({ trabajos }: Estado, nombre: string): Trabajo => {
  const trabajo = trabajos.find((candidato) => candidato.nombre === nombre);
  if (trabajo === undefined) throw new Error(`No hay ningún ${nombre}`);
  return trabajo;
};

describe('cuándo suben todos', () => {
  it('sin cola de arriba, o sin impulso, no suben nunca', () => {
    expect(subidasDe(enEscena('hambre', 5), 200)).toEqual([]);
    expect(subidasDe(enEscena('libre', 5, { politica: 'turnos' }), 200)).toEqual([]);
  });

  it('las que ya han pasado, cuando pasaron; las demás, a su hora', () => {
    const lento = { politica: 'mlfq', cuanto: 8, cambio: 3, impulso: 25 } as const;
    const suyas = (pasos: number) => subidasDe(enEscena('libre', pasos, lento), 120);
    expect(suyas(0)).toEqual([25, 50, 75, 100]);
    const despues = enEscena('libre', 40, lento);
    const contadas = despues.impulsos;
    // Cambiar cuesta 3 ms, y alguna subida se retrasa.
    expect(contadas.some((cuando) => cuando % 25 !== 0)).toBe(true);
    expect(suyas(40).slice(0, contadas.length)).toEqual(contadas);
    expect(
      suyas(40)
        .slice(contadas.length)
        .every((cuando) => cuando % 25 === 0),
    ).toBe(true);
  });
});

describe('a qué escala va el tiempo', () => {
  it.each(mesaDePlanificacion.escenarios.map((una) => [una.id, una] as const))(
    'en «%s», al tocar el centro de un trozo responde ese',
    (_, { configuracion, comparar, horizonte }) => {
      const historias = comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion];
      const { minima, ventana, salto } = escalaDe(historias, horizonte);
      for (const [historia, hasta] of historias.flatMap((una) =>
        Array.from({ length: horizonte + 1 }, (_, paso) => [una, paso] as const),
      )) {
        const estado = correr(historia, hasta);
        expect(estado.ahora).toBeLessThanOrEqual(ventana);
        const trozos = trozosDe(estado);
        for (const [lugar, zona] of zonasDe(trozos, DEDO / minima).entries()) {
          const { desde = 0, hasta = 0 } = trozos[lugar] ?? {};
          expect(zona.desde).toBeLessThanOrEqual((desde + hasta) / 2);
          expect(zona.hasta).toBeGreaterThanOrEqual((desde + hasta) / 2);
        }
      }
      // Los números del eje no se pisan ni en la página más estrecha.
      expect(salto * Math.max(minima, 150 / ventana)).toBeGreaterThanOrEqual(28);
      expect(numerosDelEje(ventana, salto).length).toBeGreaterThan(2);
    },
  );

  it('si elige quien lee, también en el orden que menos sitio deja', () => {
    const { configuracion, horizonte } = escena('el-mejor-orden');
    const { minima } = escalaDe([configuracion], horizonte);
    let estado = iniciar(configuracion);
    for (const elige of ['C', 'B', 'A']) {
      ({ estado } = avanzar(estado, { elige }));
      const trozos = trozosDe(estado);
      for (const [lugar, zona] of zonasDe(trozos, DEDO / minima).entries()) {
        const { desde = 0, hasta = 0 } = trozos[lugar] ?? {};
        expect(zona.desde).toBeLessThanOrEqual((desde + hasta) / 2);
        expect(zona.hasta).toBeGreaterThanOrEqual((desde + hasta) / 2);
      }
    }
    expect(minima).toBeGreaterThan(escalaDe([{ ...configuracion, politica: 'fifo' }], horizonte).minima);
  });

  it('sin ningún trozo, se ven diez milisegundos', () => {
    expect(escalaDe([escena('convoy').configuracion], 0)).toEqual({ minima: 0.5, ventana: 10, salto: 2 });
  });

  it('el papel llega hasta donde hay algo dibujado', () => {
    expect(hastaDonde(enEscena('llega-tarde', 0), 40)).toBe(45);
    expect(hastaDonde(enEscena('llega-tarde', 0), 100)).toBe(100);
    expect(hastaDonde(enEscena('convoy', 9), 40)).toBe(96);
    expect(hastaDonde(otra('solapar', 1), 10)).toBe(20);
    expect(numerosDelEje(45, 20)).toEqual([0, 20, 40]);
  });
});

describe('qué ha sido de cada trabajo', () => {
  const escritos = (estado: Estado, nombre: string): string =>
    ratosDe(estado, cual(estado, nombre))
      .map(({ que, desde, hasta }) => `${que} ${String(desde)}-${String(hasta)}`)
      .join(', ');

  it('espera en la cola, corre y vuelve a esperar', () => {
    const estado = otra('llega-tarde', 9);
    expect(escritos(estado, 'A')).toBe('corre 0-20, espera 20-26, corre 26-66');
    expect(escritos(estado, 'B')).toBe('espera 45-66, corre 66-96');
    expect(escritos(estado, 'C')).toBe('corre 20-26');
  });

  it('el que aún no ha llegado no tiene nada, y el que espera, hasta ahora', () => {
    expect(escritos(otra('llega-tarde', 1), 'B')).toBe('');
    expect(escritos(enEscena('convoy', 1), 'C')).toBe('espera 0-60');
  });

  it('lo del disco no es esperar en la cola, y si no suelta el procesador se dice', () => {
    expect(escritos(otra('solapar', 1), 'A')).toBe('corre 0-6');
    expect(escritos(otra('solapar', 2), 'A')).toBe('corre 0-6, disco 6-20');
    expect(escritos(enEscena('solapar', 1), 'A')).toBe('corre 0-6, retiene 6-20');
    expect(escritos(enEscena('solapar', 1), 'B')).toBe('espera 0-20');
  });

  it('si el disco contesta mientras corre otro, después espera en la cola', () => {
    const estado = correr(
      {
        ...escena('convoy').configuracion,
        encargos: [
          { nombre: 'A', llega: 0, dura: 4, disco: { cada: 2, tarda: 3 } },
          { nombre: 'B', llega: 0, dura: 10 },
        ],
      },
      9,
    );
    expect(escritos(estado, 'A')).toBe('corre 0-2, disco 2-5, espera 5-12, corre 12-14');
  });

  it('lo que lleva desde que llegó', () => {
    const estado = otra('llega-tarde', 2);
    expect(['A', 'B', 'C'].map((nombre) => lleva(estado, cual(estado, nombre)))).toEqual([26, 0, 6]);
  });

  it('por qué colas ha pasado un trozo', () => {
    const [primero, segundo] = trozosDe(enEscena('aprende', 20));
    if (primero === undefined || segundo === undefined) throw new Error('Faltan trozos');
    expect(pisosDe(primero)).toEqual([
      { nivel: 2, desde: 0, hasta: 10 },
      { nivel: 1, desde: 10, hasta: 20 },
      { nivel: 0, desde: 20, hasta: 44 },
    ]);
    expect(pisosDe(segundo)).toEqual([{ nivel: 2, desde: 44, hasta: 52 }]);
    // Si el cambio cuesta, se eligió antes de que empezara el trozo.
    const caro = trozosDe(enEscena('aprende', 20, { cambio: 2 }))[1];
    expect(caro === undefined ? null : pisosDe(caro)[0]?.desde).toBe(caro?.desde);
  });

  it('la letra de un trozo va en la cola en la que más ha corrido y, si empatan, en la primera', () => {
    const letraEn = (id: string, pasos: number, lugar: number) => {
      const trozo = trozosDe(enEscena(id, pasos))[lugar];
      if (trozo === undefined) throw new Error('Falta el trozo');
      return dondeVaLaLetra(trozo);
    };
    // A corre 10 ms arriba, 10 en medio y 24 abajo. En medio de los 44 no hay nada suyo a la altura de la primera.
    expect(letraEn('aprende', 20, 0)).toEqual({ nivel: 0, desde: 20, hasta: 44 });
    expect(letraEn('hambre', 3, 0)).toEqual({ nivel: 2, desde: 0, hasta: 10 });
    expect(letraEn('aprende', 20, 1)).toEqual({ nivel: 2, desde: 44, hasta: 52 });
  });

  it('si no hay colas, la letra va en medio de su trozo', () => {
    const [trozo] = trozosDe(enEscena('convoy', 1));
    if (trozo === undefined) throw new Error('Falta el trozo');
    expect(dondeVaLaLetra({ ...trozo, elecciones: [] })).toEqual({ nivel: 0, desde: 0, hasta: 60 });
  });
});

describe('lo que lleva la ficha', () => {
  it('lo que mira la política', () => {
    const pone = (estado: Estado, nombre: string) => loQuePone(estado, cual(estado, nombre));
    expect(pone(enEscena('convoy', 0), 'B')).toBe('30 ms');
    expect(pone(enEscena('solapar', 0), 'A')).toBe('6 ms');
    expect(pone(enEscena('solapar', 0, { politica: 'sjf' }), 'A')).toBe('6 ms');
    expect(pone(enEscena('aprende', 5), 'A')).toBe('4/10');
    expect(pone(enEscena('billetes', 0), 'A')).toBe('50');
    expect(pone(otra('billetes', 3), 'B')).toBe('333,3');
    expect(pone(enEscena('el-mejor-orden', 0), 'C')).toBe('6 ms');
    expect(pone(enEscena('turnos', 1), 'A')).toBe('54 ms');
  });

  it('si no está en la cola, va clavada en su instante', () => {
    const estado = otra('llega-tarde', 2);
    expect(['A', 'B', 'C'].map((nombre) => dondeSeClava(cual(estado, nombre)))).toEqual([0, 45, 26]);
    const enElDisco = otra('solapar', 1);
    expect(dondeSeClava(cual(enElDisco, 'A'))).toBe(20);
  });
});

describe('cuándo pasa cada cosa dentro de un paso', () => {
  it('el que corre vuelve a su sitio al final, el que llega aparece al llegar y el resto no se mueve', () => {
    const antes = correr(escena('llega-tarde').configuracion, 0);
    const accion = siguiente(antes);
    if (accion === null) throw new Error('No hay nada que hacer');
    const { estado, sucesos } = avanzar(antes, accion);
    const asoma = (nombre: string) => cuandoAsoma(cual(estado, nombre), sucesos, antes.ahora, estado.ahora);
    expect(asoma('A')).toBeCloseTo(1 - VUELO);
    expect(asoma('C')).toBeCloseTo(20 / 60 + VUELO);
    expect(cuandoAsoma(cual(estado, 'B'), [], 0, 60)).toBeNull();
  });
});
