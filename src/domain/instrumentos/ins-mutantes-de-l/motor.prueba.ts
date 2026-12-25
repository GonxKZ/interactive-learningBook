import { describe, expect, it } from 'vitest';
import { BISIESTO, NOTA } from './instrumento.ts';
import { motor, proporcion } from './motor.ts';
import type { Argumentos } from './motor.ts';
import { llamar, mutantesDe } from './mutantes.ts';
import type { Funcion } from './mutantes.ts';

const pasar = (funcion: Funcion, pruebas: readonly Argumentos[]) => {
  let estado = motor.iniciar({ funcion, pruebas });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado;
};
const vivos = (estado: ReturnType<typeof pasar>): readonly string[] =>
  estado.mutantes.flatMap(({ linea, habia, pone }, lugar) =>
    estado.muertos[lugar] === null ? [`${linea}: ${habia} → ${pone}`] : [],
  );

describe('los mutantes', () => {
  it('cambian una sola ficha y siguen siendo de L', () => {
    const mutantes = mutantesDe(BISIESTO);
    expect(mutantes).toHaveLength(14);
    expect(mutantes[1]).toMatchObject({ linea: 2, habia: '4', pone: '5' });
    expect(new Set(mutantes.map(({ fuente }) => fuente)).size).toBe(14);
    for (const { desde, habia, pone, fuente } of mutantes) {
      expect(BISIESTO.fuente.slice(desde, desde + habia.length)).toBe(habia);
      expect(fuente.slice(desde, desde + pone.length)).toBe(pone);
    }
  });

  it('no se cuentan los cambios que dejan de ser un programa', () => {
    const une: Funcion = {
      nombre: 'une',
      parametros: 1,
      fuente: 'fn une(n: Ent) -> Bool { devuelve n == 1 == cierto; }',
    };
    expect(mutantesDe(une).every(({ fuente }) => llamar(une, fuente, ['1']) !== '')).toBe(true);
  });

  it('una función que falla dice por qué', () => {
    const entre: Funcion = {
      nombre: 'f',
      parametros: 2,
      fuente: 'fn f(a: Ent, b: Ent) -> Ent { devuelve a / b; }',
    };
    expect(llamar(entre, entre.fuente, ['7', '-2'])).toBe('-3');
    expect(llamar(entre, entre.fuente, ['7', '0'])).toBe('division-por-cero');
  });
});

describe('las pruebas', () => {
  it('con dos años normales sobrevive la mitad, y con los de fin de siglo no queda ninguno', () => {
    expect(proporcion(pasar(BISIESTO, [['2023'], ['2024']]))).toBe(50);
    const todas = pasar(BISIESTO, [['2023'], ['2024'], ['1900'], ['2000']]);
    expect(vivos(todas)).toEqual([]);
  });

  it('pegadas al borde ven más que lejos', () => {
    const lejos = pasar(NOTA, [['-5'], ['50'], ['150']]);
    const cerca = pasar(NOTA, [['-1'], ['50'], ['101']]);
    expect([proporcion(lejos), proporcion(cerca)]).toEqual([33, 50]);
  });

  it('a los equivalentes no los mata ningún número', () => {
    const muchas = Array.from({ length: 401 }, (_, i) => [String(i - 200)]);
    expect(vivos(pasar(NOTA, muchas))).toEqual(['2: < → <=', '2: 0 → 1', '3: > → >=']);
  });
});

describe('escribir una prueba', () => {
  const estado = motor.iniciar({ funcion: BISIESTO, pruebas: [['2023']] });

  it('se pasa a todos los que siguen vivos', () => {
    const paso = motor.reducir(estado, { tipo: 'prueba', argumentos: ['1900'] });
    expect(paso.estado.pasadas).toEqual([{ argumentos: ['1900'], esperado: 'falso' }]);
    expect(paso.sucesos[0]).toMatchObject({ tipo: 'pasada', mueren: 6 });
    expect(motor.siguiente(paso.estado)).toEqual({ tipo: 'pasa' });
  });

  it('de un mutante muerto se sabe qué ha dado y qué tenía que dar', () => {
    const { estado: con } = motor.reducir(estado, { tipo: 'prueba', argumentos: ['2024'] });
    expect(motor.examinar(con, 'mutantes/2')).toMatchObject({
      valor: 'muerto por la prueba 1',
      explicacion:
        'Cambia `4` por `5` en la línea 2. `bisiesto(2024)` tiene que dar cierto, y con él da falso.',
    });
    expect(motor.examinar(con, 'mutantes/3')?.explicacion).toMatch(/ y con él da falso\.$/u);
    expect(motor.examinar(con, 'mutantes/7')?.explicacion).toMatch(/Ninguna prueba lo distingue/u);
  });

  it('repetida o mal escrita no cambia nada', () => {
    const { estado: con } = motor.reducir(estado, { tipo: 'prueba', argumentos: ['2000'] });
    expect(motor.reducir(con, { tipo: 'prueba', argumentos: ['2000'] }).estado).toBe(con);
    for (const argumentos of [[], ['dos mil'], ['1', '2'], ['99999999999999999999']])
      expect(motor.reducir(con, { tipo: 'prueba', argumentos }).estado).toBe(con);
  });

  it('cuando no quedan, no pasa nada', () => {
    const { estado: con } = motor.reducir(estado, { tipo: 'pasa' });
    expect(motor.siguiente(con)).toBeNull();
    expect(motor.reducir(con, { tipo: 'pasa' }).estado).toBe(con);
  });
});
