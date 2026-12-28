import { fc, it as conAzar } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelProductor } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';
import { BLOQUES_POR_TROZO, TROZOS_COMO_MUCHO, cuentaDe, demasiadoVacio } from './reparto.ts';
import type { Hilo, Reparto } from './reparto.ts';

const { motor, escenarios } = mesaDelProductor;

const REPARTOS: readonly Reparto[] = ['se-lo-queda', 'a-su-dueno', 'hoard'];
const HILOS: readonly Hilo[] = [1, 2];
const LETRAS = Array.from('abcdefghijklmnopqrstuvwxyz');

const pedir = (hilo: Hilo, cuantos: number): Accion => ({ tipo: 'pedir', hilo, cuantos });
const liberar = (hilo: Hilo, objeto: string): Accion => ({ tipo: 'liberar', hilo, objeto });
const liberarTodos = (hilo: Hilo): Accion => ({ tipo: 'liberar-todos', hilo });
const elegir = (reparto: Reparto): Accion => ({ tipo: 'elegir', reparto });

const unHilo = fc.constantFrom(...HILOS);
const pideOLibera = fc.oneof(
  {
    weight: 3,
    arbitrary: fc
      .tuple(unHilo, fc.integer({ min: 1, max: 4 }))
      .map(([hilo, cuantos]) => pedir(hilo, cuantos)),
  },
  {
    weight: 5,
    arbitrary: fc.tuple(unHilo, fc.constantFrom(...LETRAS)).map(([hilo, letra]) => liberar(hilo, letra)),
  },
  { weight: 1, arbitrary: unHilo.map(liberarTodos) },
);
const accionDelLector = fc.oneof(
  { weight: 8, arbitrary: pideOLibera },
  fc.tuple(unHilo, fc.constantFrom(0, -1, 5, 1.5)).map(([hilo, cuantos]) => pedir(hilo, cuantos)),
  fc.constantFrom(...REPARTOS).map(elegir),
);

probarAccionesDelLector(mesaDelProductor, accionDelLector);

const desde = (reparto: Reparto, ...acciones: readonly Accion[]): Estado => {
  let estado = motor.iniciar({ reparto, guion: [] });
  for (const accion of acciones) ({ estado } = motor.reducir(estado, accion));
  return estado;
};

const loQueDice = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

/** De quién es cada trozo y qué hay en sus bloques: `1:ab·d` son `a`, `b`, un hueco y `d`, en el montón 1. */
const dibujo = ({ trozos }: Estado): readonly string[] =>
  trozos.map(({ de, bloques }) => `${de}:${bloques.map((objeto) => objeto ?? '·').join('')}`);

const sitios = (fila: readonly { readonly trozo: number; readonly lugar: number }[]): readonly string[] =>
  fila.map(({ trozo, lugar }) => `${trozo}-${lugar + 1}`);

describe('quien libera se lo queda', () => {
  it('los bloques acaban en la lista del que libera, y el último es el primero que vuelve a salir', () => {
    const estado = desde('se-lo-queda', pedir(1, 3), liberar(2, 'b'), liberar(2, 'a'));
    expect(dibujo(estado)).toEqual(['1:··c·']);
    expect(sitios(estado.listas[2])).toEqual(['1-2', '1-1']);
    expect(sitios(estado.listas[1])).toEqual(['1-4']);
    expect(dibujo(desde('se-lo-queda', pedir(1, 3), liberar(2, 'b'), liberar(2, 'a'), pedir(2, 1)))).toEqual([
      '1:d·c·',
    ]);
  });

  it('cada ronda necesita un trozo nuevo', () => {
    const ronda = [pedir(1, 4), liberarTodos(2)];
    expect(desde('se-lo-queda', ...ronda, ...ronda, ...ronda).trozos).toHaveLength(3);
  });
});

describe('cada bloque vuelve a quien lo pidió', () => {
  it('lo que libera su dueño va a su lista, y lo que libera otro, al buzón', () => {
    const estado = desde('a-su-dueno', pedir(1, 4), liberar(1, 'a'), liberar(2, 'b'), liberar(2, 'c'));
    expect(sitios(estado.listas[1])).toEqual(['1-1']);
    expect(sitios(estado.buzones[1])).toEqual(['1-2', '1-3']);
    expect(estado.buzones[2]).toEqual([]);
  });

  it('el dueño no mira el buzón hasta que se queda sin lista, y entonces se lo lleva entero', () => {
    const antes = desde('a-su-dueno', pedir(1, 3), liberar(2, 'a'), liberar(2, 'b'), pedir(1, 1));
    expect(dibujo(antes)).toEqual(['1:··cd']);
    expect(antes.buzones[1]).toHaveLength(2);
    const despues = motor.reducir(antes, pedir(1, 1)).estado;
    expect(dibujo(despues)).toEqual(['1:·ecd']);
    expect(despues.buzones[1]).toEqual([]);
    expect(sitios(despues.listas[1])).toEqual(['1-1']);
  });

  it('seis rondas caben en el primer trozo', () => {
    const ronda = [pedir(1, 4), liberarTodos(2)];
    const estado = desde('a-su-dueno', ...Array.from({ length: 6 }, () => ronda).flat());
    expect(estado.trozos).toHaveLength(1);
  });
});

describe('Hoard', () => {
  it('no suelta nada mientras lo que sobra quepa en un trozo, y con uno más suelta el más vacío', () => {
    const llenos = [pedir(1, 4), pedir(1, 4), ...['a', 'b', 'e', 'f'].map((letra) => liberar(2, letra))];
    expect(dibujo(desde('hoard', ...llenos))).toEqual(['1:··cd', '1:··gh']);
    expect(dibujo(desde('hoard', ...llenos, liberar(1, 'c')))).toEqual(['global:···d', '1:··gh']);
  });

  it('con cinco trozos ya manda la fracción', () => {
    const llenos = Array.from({ length: 5 }, () => pedir(1, 4));
    const letras = Array.from('aeimq');
    const cinco = [...llenos, ...letras.map((letra) => liberar(1, letra))];
    expect(desde('hoard', ...cinco).trozos.map(({ de }) => de)).toEqual([1, 1, 1, 1, 1]);
    expect(desde('hoard', ...cinco, liberar(1, 'f')).trozos.map(({ de }) => de)).toEqual([
      1,
      'global',
      1,
      1,
      1,
    ]);
  });

  it('quien no tiene sitio coge del global el trozo más lleno antes de pedir otro', () => {
    const acciones = [pedir(1, 4), pedir(1, 4), pedir(1, 4), liberarTodos(1)];
    expect(dibujo(desde('hoard', ...acciones))).toEqual(['global:····', 'global:····', '1:····']);
    expect(dibujo(desde('hoard', ...acciones, pedir(2, 4), pedir(2, 4), pedir(2, 4)))).toEqual([
      '2:mnop',
      '2:qrst',
      '1:····',
      '2:uvwx',
    ]);
  });

  it('un bloque liberado en un trozo del global se queda en él', () => {
    const acciones = [pedir(1, 4), pedir(1, 4), ...Array.from('abefc').map((letra) => liberar(1, letra))];
    const estado = desde('hoard', ...acciones, liberar(2, 'd'));
    expect(dibujo(estado)).toEqual(['global:····', '1:··gh']);
  });

  it.each([
    [{ enUso: 4, recibidos: 8 }, false],
    [{ enUso: 3, recibidos: 8 }, true],
    [{ enUso: 12, recibidos: 16 }, false],
    [{ enUso: 11, recibidos: 16 }, true],
    [{ enUso: 15, recibidos: 20 }, false],
    [{ enUso: 14, recibidos: 20 }, true],
    [{ enUso: 0, recibidos: 4 }, false],
    [{ enUso: 0, recibidos: 0 }, false],
  ])('%o está demasiado vacío: %s', (cuenta, vacio) => {
    expect(demasiadoVacio(cuenta)).toBe(vacio);
  });
});

describe('con los tres repartos', () => {
  conAzar.prop([fc.constantFrom(...REPARTOS), fc.array(pideOLibera, { maxLength: 40 })])(
    'cada objeto se queda en su bloque hasta que alguien lo libera',
    (reparto, acciones) => {
      let estado = motor.iniciar({ reparto, guion: [] });
      for (const accion of acciones) {
        const sigue = motor.reducir(estado, accion).estado;
        for (const [puesto, { bloques }] of estado.trozos.entries())
          for (const [lugar, objeto] of bloques.entries()) {
            const ahora = sigue.trozos[puesto]?.bloques[lugar];
            const vive = sigue.objetos.some(({ nombre }) => nombre === objeto);
            if (objeto !== null) expect(ahora === objeto).toBe(vive);
          }
        estado = sigue;
      }
    },
  );

  conAzar.prop([fc.constantFrom(...REPARTOS), fc.array(pideOLibera, { maxLength: 40 })])(
    'solo se pide otro trozo cuando el hilo no tiene ningún sitio a mano',
    (reparto, acciones) => {
      let estado = motor.iniciar({ reparto, guion: [] });
      for (const accion of acciones) {
        const { estado: sigue } = motor.reducir(estado, accion);
        if (accion.tipo === 'pedir' && sigue.trozos.length > estado.trozos.length) {
          const { enUso, recibidos } = cuentaDe(estado, accion.hilo);
          const libres =
            reparto === 'hoard'
              ? recibidos - enUso
              : estado.listas[accion.hilo].length + estado.buzones[accion.hilo].length;
          expect(libres).toBeLessThan(accion.cuantos);
        }
        estado = sigue;
      }
    },
  );

  it('dice que no caben más trozos y no reparte los que faltan', () => {
    const llenos = Array.from({ length: TROZOS_COMO_MUCHO }, () => pedir(1, BLOQUES_POR_TROZO));
    for (const reparto of REPARTOS) {
      const estado = desde(reparto, ...llenos);
      expect(estado.objetos).toHaveLength(48);
      expect(motor.reducir(estado, pedir(2, 1)).estado).toBe(estado);
      expect(loQueDice(estado, pedir(2, 1))).toBe(
        'El hilo 2 necesita otro trozo y en el dibujo no caben más. Un programa de verdad seguiría pidiendo.',
      );
    }
  });

  it('entrega los que quedan aunque no lleguen a todos los pedidos', () => {
    const casi = [...Array.from({ length: 11 }, () => pedir(1, 4)), pedir(1, 2)];
    const estado = desde('a-su-dueno', ...casi, pedir(1, 4));
    expect(estado.objetos).toHaveLength(48);
    expect(estado.guion).toEqual([]);
  });

  it('después de la zeta los nombres llevan un número', () => {
    const estado = desde('a-su-dueno', ...Array.from({ length: 7 }, () => pedir(1, 4)));
    expect(estado.objetos.slice(24).map(({ nombre }) => nombre)).toEqual(['y', 'z', 'a2', 'b2']);
  });
});

describe('lo que no procede', () => {
  it('se explica sin cambiar nada', () => {
    const inicial = motor.iniciar({ reparto: 'hoard', guion: [liberarTodos(1)] });
    const casos: readonly (readonly [Accion, string])[] = [
      [pedir(1, 0), 'Aquí se piden de 1 a 4 bloques cada vez.'],
      [pedir(1, 5), 'Aquí se piden de 1 a 4 bloques cada vez.'],
      [pedir(1, 1.5), 'Aquí se piden de 1 a 4 bloques cada vez.'],
      [liberar(1, 'z'), 'No hay ningún objeto que se llame `z`.'],
      [liberarTodos(1), 'No hay ningún bloque en uso que liberar.'],
      [elegir('hoard'), 'Ya se reparte así, y no hay nada que vaciar.'],
    ];
    for (const [accion, texto] of casos) {
      expect(motor.reducir(inicial, accion).estado).toBe(inicial);
      expect(loQueDice(inicial, accion)).toBe(texto);
    }
  });
});

describe('el guion', () => {
  it('sigue si se hace lo que tocaba y se abandona si se hace otra cosa', () => {
    const inicial = motor.iniciar({ reparto: 'hoard', guion: [pedir(1, 4), liberarTodos(2)] });
    expect(motor.siguiente(inicial)).toEqual(pedir(1, 4));
    expect(motor.siguiente(motor.reducir(inicial, pedir(1, 4)).estado)).toEqual(liberarTodos(2));
    expect(motor.siguiente(motor.reducir(inicial, pedir(1, 3)).estado)).toBeNull();
  });

  it('cambiar de reparto vacía todo, incluso si es el mismo', () => {
    const estado = desde('hoard', pedir(1, 4));
    for (const reparto of REPARTOS)
      expect(motor.reducir(estado, elegir(reparto)).estado).toEqual(motor.iniciar({ reparto, guion: [] }));
  });
});

describe('las escenas', () => {
  const alFinal = (id: string, otra: boolean): Estado => {
    const escena = escenarios.find((una) => una.id === id);
    const configuracion = otra ? escena?.comparar?.configuracion : escena?.configuracion;
    if (configuracion === undefined) throw new Error(`no hay ${id}`);
    let estado = motor.iniciar(configuracion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      ({ estado } = motor.reducir(estado, accion));
    return estado;
  };

  it('son las que cita el capítulo', () => {
    expect(escenarios.map(({ id }) => id)).toEqual(['uno-pide-y-otro-libera', 'dos-fases', 'libre']);
  });

  it('gastan los trozos que cuenta el texto', () => {
    expect(alFinal('uno-pide-y-otro-libera', false).trozos).toHaveLength(6);
    expect(alFinal('uno-pide-y-otro-libera', true).trozos).toHaveLength(1);
    expect(alFinal('dos-fases', false).trozos).toHaveLength(4);
    expect(alFinal('dos-fases', true).trozos).toHaveLength(6);
  });
});
