/** Lo que se puede hacer en la mesa de la ocupación y lo que no puede pasar nunca. */
import { describe, expect, it } from 'vitest';
import { BLOQUE, CICLO, FINAL, cadenas, hacer, inicio, tesela } from './_pruebas/historia.ts';
import { motorDeOcupacion as motor } from './motor.ts';
import type { AccionDeOcupacion, EstadoDeOcupacion } from './motor.ts';

const mandar = (bloques: number): AccionDeOcupacion => ({ tipo: 'mandar', bloques });
const registros = (cuantos: number): AccionDeOcupacion => ({ tipo: 'registros', registros: cuantos });
const poner = (programa: ReturnType<typeof cadenas>): AccionDeOcupacion => ({ tipo: 'poner', programa });

describe('al empezar', () => {
  it('usa los registros del compilador si no se dicen otros', () => {
    expect(inicio(tesela(12), 3)).toMatchObject({ registros: 182, bloques: 3, hechos: [] });
    expect(inicio(cadenas(1), 3, { registros: 40 }).registros).toBe(40);
    expect(inicio(tesela(12), 3).sm.entrados).toBe(2);
  });
});

describe('dejar correr el SM', () => {
  const desde = inicio(cadenas(1), 5);

  it('un ciclo, hasta que acabe un bloque o hasta el final', () => {
    expect(hacer(desde, CICLO).estado.sm.ciclo).toBe(1);
    expect(hacer(desde, CICLO, BLOQUE).estado.sm.ciclo).toBe(253);
    const { estado } = hacer(desde, CICLO, BLOQUE, FINAL);
    expect(estado.sm).toEqual(hacer(desde, FINAL).estado.sm);
    expect(estado.hechos.map(({ ciclos }) => ciclos)).toEqual([509]);
  });

  it('cuando ha acabado, no hay más que hacer', () => {
    const { estado } = hacer(desde, FINAL);
    expect(hacer(estado, CICLO)).toEqual({
      estado,
      relato: ['Todos los bloques han acabado ya. Mándale otra vez trabajo, o cambia algo.'],
    });
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('cambiar algo', () => {
  const corrido = hacer(inicio(cadenas(1), 2), FINAL).estado;

  it('vuelve al principio y guarda lo que se tardó', () => {
    const { estado } = hacer(corrido, mandar(3));
    expect(estado).toMatchObject({ bloques: 3, registros: 12 });
    expect(estado.sm.ciclo).toBe(0);
    expect(estado.hechos).toBe(corrido.hechos);
  });

  it('otro kernel trae sus registros, y se le mandan los mismos bloques', () => {
    const { estado } = hacer(corrido, registros(200), poner(tesela(8)));
    expect(estado).toMatchObject({ programa: tesela(8), registros: 95, bloques: 2 });
  });

  it('con más registros caben menos', () => {
    const { estado } = hacer(corrido, mandar(12), registros(41));
    expect(estado).toMatchObject({ registros: 41, bloques: 12 });
    expect(estado.sm.entrados).toBe(10);
  });

  it('se le pueden volver a mandar los mismos bloques, si ya ha empezado', () => {
    expect(hacer(corrido, mandar(2)).estado.sm.ciclo).toBe(0);
    expect(hacer(inicio(cadenas(1), 2), mandar(2)).relato).toEqual(['Ya estaba así.']);
  });

  it.each([
    [poner(tesela(5)), 'Ese kernel no está medido, y la mesa solo enseña los que sí lo están.'],
    [poner(cadenas(1)), 'Ya estaba así.'],
    [registros(12), 'Ya estaba así.'],
    [registros(11), 'Con menos de 12 registros no le cabe lo que tiene que recordar.'],
    [registros(0), 'Un hilo puede usar entre 1 y 255 registros.'],
    [registros(256), 'Un hilo puede usar entre 1 y 255 registros.'],
    [registros(40.5), 'Un hilo puede usar entre 1 y 255 registros.'],
    [mandar(0), 'En esta mesa se le mandan al SM entre 1 y 12 bloques.'],
    [mandar(13), 'En esta mesa se le mandan al SM entre 1 y 12 bloques.'],
    [mandar(1.5), 'En esta mesa se le mandan al SM entre 1 y 12 bloques.'],
  ])('no se puede con %j, y dice por qué', (accion, porque) => {
    expect(hacer(corrido, accion)).toEqual({ estado: corrido, relato: [porque] });
  });

  it('los valores de los extremos sí valen', () => {
    expect(hacer(corrido, registros(255)).estado.registros).toBe(255);
    expect(hacer(corrido, mandar(12)).estado.bloques).toBe(12);
    expect(hacer(corrido, mandar(1)).estado.bloques).toBe(1);
  });

  it('un kernel compilado con tope no admite más registros', () => {
    expect(hacer(inicio(tesela(6, 40), 1), registros(50)).relato).toEqual([
      'Este kernel está compilado con un tope de 40 registros, y no puede usar más.',
    ]);
  });
});

describe('el guion', () => {
  const guion = [FINAL, mandar(2), FINAL];

  it('se sigue por orden y acaba cuando no queda nada', () => {
    let estado = inicio(cadenas(1), 1, { guion });
    const hechas: AccionDeOcupacion[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      hechas.push(accion);
      estado = hacer(estado, accion).estado;
    }
    expect(hechas).toEqual(guion);
    expect(estado.guion).toEqual([]);
    expect(estado.hechos.map(({ bloques }) => bloques)).toEqual([1, 2]);
  });

  it('si el lector hace otra cosa, sigue donde estaba', () => {
    const { estado } = hacer(inicio(cadenas(1), 1, { guion }), CICLO);
    expect(estado.guion).toBe(guion);
    expect(motor.siguiente(estado)).toEqual(FINAL);
  });

  it('se salta lo que ya no se puede hacer', () => {
    const { estado } = hacer(inicio(cadenas(1), 1, { guion: [CICLO, mandar(2), FINAL] }), FINAL);
    expect(estado.guion).toHaveLength(3);
    expect(motor.siguiente(estado)).toEqual(mandar(2));
    expect(hacer(estado, mandar(2)).estado.guion).toEqual([FINAL]);
  });

  it('sin guion, sigue hasta el final', () => {
    expect(motor.siguiente(inicio(cadenas(1), 1))).toEqual(FINAL);
  });
});

describe('los invariantes', () => {
  const incumplidos = (estado: EstadoDeOcupacion): readonly string[] =>
    motor.invariantes
      .filter(({ seCumple }) => !seCumple(estado))
      .map(({ nombre }) => nombre.split(' ').slice(0, 4).join(' '));
  const amedias = hacer(inicio(tesela(12), 4), CICLO, BLOQUE).estado;
  const con = (sm: Partial<EstadoDeOcupacion['sm']>, de = amedias): EstadoDeOcupacion => ({
    ...de,
    sm: { ...de.sm, ...sm },
  });

  it('se cumplen en marcha y al final', () => {
    expect(incumplidos(amedias)).toEqual([]);
    expect(incumplidos(hacer(amedias, FINAL).estado)).toEqual([]);
  });

  it('notan un bloque que no cabía o que no existe', () => {
    expect(incumplidos(con({ entrados: 4 }))).toEqual(['los registros de los']);
    expect(incumplidos(con({ entrados: 5 }, inicio(cadenas(1), 4)))).toEqual(['los registros de los']);
  });

  it('notan un dato que tarda demasiado o que llegó antes de empezar', () => {
    const [warp] = amedias.sm.warps;
    if (warp === undefined) throw new Error('No hay warps');
    const limite = amedias.sm.ciclo + 24 + 29;
    expect(incumplidos(con({ warps: [{ ...warp, tabla: [limite] }] }))).toEqual([]);
    expect(incumplidos(con({ warps: [{ ...warp, tabla: [limite + 1] }] }))).toEqual(['nada de lo que']);
    expect(incumplidos(con({ warps: [{ ...warp, leidos: [-1] }] }))).toEqual(['nada de lo que']);
  });

  it('notan un ciclo de más y una cuenta de menos', () => {
    expect(incumplidos(con({ ciclo: amedias.sm.ciclo + 1 }))).toEqual(['cada parte del SM']);
    const final = hacer(amedias, FINAL).estado;
    const { lanzadas } = final.sm;
    expect(incumplidos(con({ lanzadas: { ...lanzadas, cuenta: lanzadas.cuenta - 1 } }, final))).toEqual([
      'al acabar se han',
    ]);
    expect(incumplidos(con({ lanzadas: { ...lanzadas } }))).toEqual(['al acabar se han']);
  });
});
