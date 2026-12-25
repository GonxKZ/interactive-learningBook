import { describe, expect, it } from 'vitest';
import { momento, partida, pausas, sinPausas } from './estado.ts';
import type { Nombre } from './estado.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const A = { nombre: 'A', trozos: 4, dura: 4 } as const;
const B = { nombre: 'B', trozos: 2, dura: 4 } as const;
const C = { nombre: 'C', trozos: 1, dura: 4 } as const;

function acabar(estado: Estado): { readonly estado: Estado; readonly textos: readonly string[] } {
  const textos: string[] = [];
  let ahora = estado;
  for (let accion = motor.siguiente(ahora); accion !== null; accion = motor.siguiente(ahora)) {
    const tras = motor.reducir(ahora, accion);
    ahora = tras.estado;
    textos.push(...tras.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado: ahora, textos };
}

const ronda = (configuracion: Configuracion) => acabar(partida(configuracion));

describe('una ronda de dos hilos', () => {
  it('dura lo que tarda el último', () => {
    const { estado, textos } = ronda({ hilos: [A, B], perdon: null });
    expect(momento(estado)).toBe(16);
    expect(textos).toEqual([
      'A trabaja del ms 0 al 4.',
      'B trabaja del ms 0 al 4.',
      'A trabaja del ms 4 al 8.',
      'B trabaja del ms 4 al 8.',
      'A trabaja del ms 8 al 12.',
      'B ha acabado en el ms 8 y espera a los demás.',
      'A trabaja del ms 12 al 16.',
      'A acaba el último, y con él la ronda, en el ms 16.',
    ]);
  });

  it('acelerar a B no la acorta, y acelerar a A sí, hasta que manda B', () => {
    const duran = (a: number, b: number): number =>
      momento(
        ronda({
          hilos: [
            { ...A, dura: a },
            { ...B, dura: b },
          ],
          perdon: null,
        }).estado,
      );
    expect([duran(4, 2), duran(3, 4), duran(2, 4), duran(1, 4)]).toEqual([16, 12, 8, 8]);
  });
});

describe('lo que le queda a un hilo', () => {
  it('se sabe desde el principio, y baja con cada trozo y con cada mejora', () => {
    const inicio = partida({ hilos: [A, B], perdon: null });
    const deA = (estado: Estado) => motor.examinar(estado, 'hilo-a')?.valor;
    expect(deA(inicio)).toBe('0 ms de trabajo; le quedan 4 trozos de 4 ms');
    const { estado: mejorada } = motor.reducir(inicio, { tipo: 'mejorar', hilo: 'A' });
    expect(deA(mejorada)).toBe('0 ms de trabajo; le quedan 4 trozos de 3 ms');
    expect(deA(motor.reducir(mejorada, { tipo: 'seguir' }).estado)).toBe(
      '3 ms de trabajo; le quedan 3 trozos de 3 ms',
    );
  });

  it('del último se habla en singular', () => {
    const { estado } = motor.reducir(partida({ hilos: [B], perdon: null }), { tipo: 'seguir' });
    expect(motor.examinar(estado, 'hilo-b')?.valor).toBe('4 ms de trabajo; le queda 1 trozo de 4 ms');
  });
});

describe('perdonar tiempo', () => {
  it('para a B y no a A, y al descontar las pausas da lo que daría acelerarla', () => {
    const { estado, textos } = ronda({ hilos: [A, B], perdon: { a: 'A', ms: 1 } });
    expect(textos[3]).toBe('B se queda parado del ms 4 al 5, porque ese tiempo se le perdona al hilo A.');
    expect(textos.at(-1)).toBe(
      'A acaba el último, y con él la ronda, en el ms 16. Las pausas suman 4 ms, y sin ellas son 12.',
    );
    expect([momento(estado), pausas(estado), sinPausas(estado)]).toEqual([16, 4, 12]);
  });

  it('con tres cuartos es B quien acaba la última', () => {
    const { estado } = ronda({ hilos: [A, B], perdon: { a: 'A', ms: 3 } });
    expect([momento(estado), sinPausas(estado)]).toEqual([20, 8]);
  });

  it('a B se le puede perdonar la mitad sin que se note', () => {
    const { estado } = ronda({ hilos: [A, B], perdon: { a: 'B', ms: 2 } });
    expect([momento(estado), sinPausas(estado)]).toEqual([20, 16]);
  });
});

describe('las mejoras del lector', () => {
  const TRES: Configuracion = { hilos: [A, { ...B, trozos: 3 }, C], perdon: null };
  const conMejoras = (hilos: readonly Nombre[]): number => {
    const estado = hilos.reduce(
      (ahora, hilo) => motor.reducir(ahora, { tipo: 'mejorar', hilo }).estado,
      partida(TRES),
    );
    return momento(acabar(estado).estado);
  };

  it('con cuatro, lo mejor es dos a A y dos a B', () => {
    const NOMBRES = ['A', 'B', 'C'] as const;
    const repartos = NOMBRES.flatMap((a) =>
      NOMBRES.flatMap((b) => NOMBRES.flatMap((c) => NOMBRES.map((d) => [a, b, c, d]))),
    );
    const mejor = Math.min(...repartos.map(conMejoras));
    expect(mejor).toBe(8);
    const ganan = repartos.filter((reparto) => conMejoras(reparto) === mejor);
    expect(new Set(ganan.map((reparto) => reparto.toSorted().join('')))).toEqual(new Set(['AABB']));
    expect([conMejoras([]), conMejoras(['A']), conMejoras(['A', 'A']), conMejoras(['A', 'A', 'B'])]).toEqual([
      16, 12, 12, 9,
    ]);
  });

  it('un trozo no baja de 1 ms, y a un hilo que no está no se le mejora', () => {
    const listo = partida({ hilos: [{ ...A, dura: 1 }, B], perdon: null });
    const tras = motor.reducir(listo, { tipo: 'mejorar', hilo: 'A' });
    expect(tras.estado).toBe(listo);
    expect(tras.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Cada trozo de A dura ya 1 ms, y no se puede bajar más.',
    ]);
    expect(motor.reducir(listo, { tipo: 'mejorar', hilo: 'C' }).estado).toBe(listo);
  });
});

describe('las piezas', () => {
  it('el perfil cuenta solo lo trabajado', () => {
    const { estado } = ronda({ hilos: [A, B], perdon: { a: 'A', ms: 1 } });
    expect(motor.examinar(estado, 'perfil')?.valor).toBe('A, 67 %; B, 33 %');
    expect(motor.examinar(estado, 'hilo-b')?.valor).toBe(
      '8 ms de trabajo y 2 parado; ha acabado en el ms 10',
    );
    expect(motor.examinar(estado, 'ronda')?.valor).toBe('16 ms, y 12 sin las pausas');
    expect(motor.examinar(estado, 'hilo-c')).toBeNull();
  });
});
