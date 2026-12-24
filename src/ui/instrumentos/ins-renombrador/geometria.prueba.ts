import { describe, expect, it } from 'vitest';
import { mesaDelRenombrador } from '#dominio/instrumentos/ins-renombrador/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import {
  barraDe,
  CICLOS_A_LA_VISTA,
  desdeQueCiclo,
  hiloDelNombre,
  hilosDe,
  porDondeVa,
  renombrada,
  sinRegistro,
  situacionDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

function configuracionDe(escena: string): Configuracion {
  const una = mesaDelRenombrador.escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  return una.configuracion;
}

/** Los estados de una historia, del primero al último. */
function historia(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (;;) {
    const estado = estados.at(-1);
    const accion = estado === undefined ? null : motor.siguiente(estado);
    if (estado === undefined || accion === null || estados.length > 200) return estados;
    estados.push(motor.reducir(estado, accion).estado);
  }
}

function alFinal(configuracion: Configuracion): Estado {
  const estado = historia(configuracion).at(-1);
  if (estado === undefined) throw new Error('La historia está vacía');
  return estado;
}

const escritas = ({ programa, instrucciones, registros }: Estado): readonly string[] =>
  programa.map((instruccion, lugar) => {
    const suya = instrucciones[lugar];
    return suya === undefined
      ? ''
      : renombrada(instruccion, suya, registros)
          .map(({ texto }) => texto)
          .join('');
  });

describe('una instrucción sin nombres', () => {
  it('queda escrita como en la tabla del capítulo', () => {
    expect(escritas(alFinal(configuracionDe('dos-productos')))).toEqual([
      'P5 = [P4]',
      'P6 = P5 × P3',
      '[P2] = P6',
      'P7 = [P4 + 8]',
      'P8 = P7 × P3',
      '[P2 + 8] = P8',
    ]);
  });

  it('no dice nada hasta que entra', () => {
    expect(escritas(motor.iniciar(configuracionDe('dos-productos')))).toEqual(['', '', '', '', '', '']);
  });

  it('enseña que se espera a sí misma si se apunta antes de leer', () => {
    const estado = alFinal(configuracionDe('la-tabla-antes-de-leer'));
    expect(escritas(estado)[1]).toBe('P6 = P6 × P3');
    const [suya] = hilosDe(estado);
    expect(suya).toMatchObject({ de: 'programa/2', a: 'registros/p6' });
  });
});

describe('la regla de los ciclos', () => {
  it('enseña desde el primero hasta que no caben, y entonces se corre', () => {
    expect(desdeQueCiclo(0)).toBe(0);
    expect(desdeQueCiclo(CICLOS_A_LA_VISTA - 2)).toBe(0);
    expect(desdeQueCiclo(CICLOS_A_LA_VISTA + 3)).toBe(5);
  });

  it('cada barra dura lo que tarda su operación', () => {
    const estado = alFinal(configuracionDe('dos-productos'));
    const largos = estado.programa.map((_, lugar) => {
      const barra = barraDe(estado, lugar);
      return barra === null ? 0 : barra.hasta - barra.desde;
    });
    expect(largos).toEqual([4, 3, 1, 4, 3, 1]);
  });

  it('nada empieza antes de entrar', () => {
    expect(barraDe(motor.iniciar(configuracionDe('dos-productos')), 0)).toBeNull();
  });
});

describe('los registros', () => {
  it('con ocho llega un momento en que la siguiente no puede entrar', () => {
    const estados = historia(configuracionDe('pocos-registros'));
    const atascado = estados.find((estado) => sinRegistro(estado) !== null);
    expect(atascado?.libres).toEqual([]);
    expect(atascado?.registros.map((_, i) => situacionDe(atascado, i + 1))).toContain('por-soltar');
  });

  it('la lista sigue a la primera que queda dentro', () => {
    const estados = historia(configuracionDe('dos-productos'));
    expect(estados.map(porDondeVa)).toEqual(estados.map(porDondeVa).toSorted((a, b) => a - b));
    expect(porDondeVa(alFinal(configuracionDe('dos-productos')))).toBe(5);
  });

  it('un nombre que no se ha movido baja recto, y los demás van por el canal de su cajón', () => {
    expect(hiloDelNombre(0, 1)).toBe('M56 0V36');
    expect(hiloDelNombre(0, 9)).toMatch(/^M56 0V[\d.]+H207V186H213$/u);
  });
});

describe('los viajes', () => {
  it('busca, coge un registro y lo apunta, por ese orden', () => {
    const [primero, segundo] = historia(configuracionDe('dos-productos'));
    if (primero === undefined || segundo === undefined) throw new Error('Faltan pasos');
    const { sucesos } = motor.reducir(primero, { tipo: 'entrar' });
    expect(
      viajes({ sucesos, anterior: primero, estado: segundo }).map(({ desde, hacia, que }) => [
        desde,
        hacia,
        que,
      ]),
    ).toEqual([
      ['tabla/rdi', 'programa/1', 'P4'],
      ['libres', 'programa/1', 'P5'],
      ['programa/1', 'tabla/rax', 'P5'],
    ]);
  });
});
