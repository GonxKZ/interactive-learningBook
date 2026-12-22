import { fc, it as conAzar } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaArena } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeLaArena;

const pedir = (bytes: number): Accion => ({ tipo: 'pedir', bytes });
const escribir = (letra: string): Accion => ({ tipo: 'escribir', letra });
const MARCAR: Accion = { tipo: 'marcar' };
const VOLVER: Accion = { tipo: 'volver' };
const VACIAR: Accion = { tipo: 'vaciar' };
const ENTREGAR: Accion = { tipo: 'entregar' };

const accionDelLector = fc.oneof(
  fc.integer({ min: -1, max: 1_100_000 }).map(pedir),
  fc.constantFrom(1, 16, 100, 0.5, 4096, 65_536).map(pedir),
  fc.constantFrom('a', 'b', 'c', 'z').map(escribir),
  fc.constantFrom(MARCAR, VOLVER, VACIAR, ENTREGAR),
);

probarAccionesDelLector(mesaDeLaArena, accionDelLector);

const hacer = (...acciones: readonly Accion[]): Estado => {
  let estado = motor.iniciar({ guion: [] });
  for (const accion of acciones) ({ estado } = motor.reducir(estado, accion));
  return estado;
};

const loQueDice = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

/** Lo que enseña la tabla del programa del capítulo: avance, KiB comprometidos y KiB residentes. */
const medidas = ({ avance, comprometido, conMarco }: Estado): readonly number[] => [
  avance,
  comprometido / 1024,
  conMarco.length * 4,
];

const KIB = 1024;

describe('las tres medidas de la arena', () => {
  it('recién reservada no gasta nada', () => {
    expect(medidas(hacer())).toEqual([0, 0, 0]);
  });

  it('pedir mueve el avance y escribir trae los marcos', () => {
    expect(medidas(hacer(pedir(100)))).toEqual([112, 64, 0]);
    expect(medidas(hacer(pedir(100), escribir('a')))).toEqual([112, 64, 4]);
  });

  it('un objeto grande sin tocar compromete memoria y no gasta marcos', () => {
    expect(medidas(hacer(pedir(100), escribir('a'), pedir(200 * KIB)))).toEqual([204_912, 256, 4]);
  });

  it('escribir trae un marco por cada página que toca y que no lo tenía', () => {
    const estado = hacer(pedir(5000), escribir('a'), pedir(5000));
    expect(estado.conMarco).toEqual([0, 1]);
    expect(motor.reducir(estado, escribir('b')).estado.conMarco).toEqual([0, 1, 2]);
    expect(loQueDice(estado, escribir('b'))).toBe(
      'El programa escribe `b` entero, que ocupa 2 páginas. Una no tenía marco, y llega con un fallo de página.',
    );
  });

  it('vaciar solo mueve el avance, y entregar devuelve los marcos', () => {
    const llena = [pedir(200 * KIB), escribir('a'), VACIAR];
    expect(medidas(hacer(...llena))).toEqual([0, 256, 200]);
    expect(medidas(hacer(...llena, ENTREGAR))).toEqual([0, 256, 0]);
  });

  it('entregar no toca las páginas que todavía tienen algo', () => {
    const estado = hacer(pedir(5000), escribir('a'), pedir(20_000), escribir('b'), MARCAR);
    expect(
      hacer(pedir(5000), escribir('a'), MARCAR, pedir(20_000), escribir('b'), VOLVER, ENTREGAR).conMarco,
    ).toEqual([0, 1]);
    expect(loQueDice(estado, ENTREGAR)).toBe(
      'No hay nada que entregar. Todas las páginas con marco están antes del avance.',
    );
  });

  it('volver a una marca suelta solo lo que vino después', () => {
    const estado = hacer(pedir(100), MARCAR, pedir(300), pedir(16), VOLVER);
    expect(estado.avance).toBe(112);
    expect(estado.objetos.map(({ letra }) => letra)).toEqual(['a']);
    expect(motor.reducir(estado, pedir(16)).estado.objetos.at(-1)).toEqual({
      letra: 'd',
      inicio: 112,
      mide: 16,
      pedido: 16,
      escrito: false,
    });
  });

  it('la marca se pierde al vaciar', () => {
    expect(hacer(pedir(100), MARCAR, VACIAR).marca).toBeNull();
    expect(loQueDice(hacer(pedir(100), MARCAR, VACIAR), VOLVER)).toBe(
      'No hay ninguna marca apuntada a la que volver.',
    );
  });

  it('permite el ejercicio del capítulo: más de 500 KiB residentes con menos de 100 bytes de avance', () => {
    const [avance = Infinity, , residente = 0] = medidas(
      hacer(pedir(600 * KIB), escribir('a'), VACIAR, pedir(16)),
    );
    expect(avance).toBeLessThan(100);
    expect(residente).toBeGreaterThan(500);
  });

  conAzar.prop([fc.array(accionDelLector, { maxLength: 30 })])(
    'el avance siempre es múltiplo de 16 y lo residente está comprometido',
    (acciones) => {
      const { avance, comprometido, conMarco } = hacer(...acciones);
      expect(avance % 16).toBe(0);
      expect(comprometido % (64 * KIB)).toBe(0);
      expect(avance).toBeLessThanOrEqual(comprometido);
      for (const pagina of conMarco) expect(pagina * 4096).toBeLessThan(comprometido);
    },
  );
});

describe('lo que no procede', () => {
  it('se explica sin cambiar nada', () => {
    const inicial = motor.iniciar({ guion: [VACIAR] });
    const casos: readonly (readonly [Accion, string])[] = [
      [pedir(0), 'Aquí se piden bytes enteros, al menos 1.'],
      [pedir(1.5), 'Aquí se piden bytes enteros, al menos 1.'],
      [escribir('z'), 'No hay ningún objeto que se llame `z`.'],
      [VOLVER, 'No hay ninguna marca apuntada a la que volver.'],
      [ENTREGAR, 'No hay nada que entregar. Todavía no hay ninguna página con marco.'],
      [
        pedir(1025 * KIB),
        'No cabe. De las direcciones reservadas quedan 1\u202f048\u202f576 bytes y se piden 1\u202f049\u202f600.',
      ],
    ];
    for (const [accion, texto] of casos) {
      expect(motor.reducir(inicial, accion).estado).toBe(inicial);
      expect(loQueDice(inicial, accion)).toBe(texto);
    }
  });
});

describe('las piezas', () => {
  it('cada página dice si tiene marco y cada tramo, si se puede usar', () => {
    const estado = hacer(pedir(5000), escribir('a'), pedir(100_000));
    expect(motor.examinar(estado, 'pagina-1')?.valor).toBe('con marco');
    expect(motor.examinar(estado, 'pagina-2')?.valor).toBe('sin marco');
    expect(motor.examinar(estado, 'pagina-32')).toBeNull();
    expect(motor.examinar(estado, 'tramo-1')?.valor).toBe('con permiso, 0 de 16 páginas con marco');
    expect(motor.examinar(estado, 'tramo-2')?.valor).toBe('sin permiso');
    expect(motor.examinar(estado, 'tramo-16')).toBeNull();
    expect(motor.examinar(estado, 'objeto-a')?.relaciones.map(({ hacia }) => hacia)).toEqual(['pagina-0']);
    expect(motor.examinar(estado, 'objeto-z')).toBeNull();
    expect(motor.examinar(estado, 'avance')?.valor).toBe('byte 105\u202f008');
    expect(motor.examinar(estado, 'marca')?.valor).toBe('sin apuntar');
  });
});

describe('las escenas', () => {
  it('son las que cita el capítulo', () => {
    expect(escenarios.map(({ id }) => id)).toEqual([
      'avanza-sin-gastar',
      'vaciar-no-entrega',
      'volver-a-una-marca',
      'libre',
    ]);
  });
});
