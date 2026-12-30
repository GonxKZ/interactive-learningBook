import { describe, expect, it } from 'vitest';
import { cuantasTiene, cuantosCambios, haAcabado, mesaDeMaglev } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeMaglev;
const configuracionDe = (id: string): Configuracion =>
  (escenarios.find((una) => una.id === id) ?? escenarios[0]).configuracion;
const hacer = (desde: Estado, ...acciones: readonly Accion[]) => {
  let estado = desde;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const SIGUE: Accion = { tipo: 'sigue' };
const hastaElFinal = (desde: Estado) => {
  let estado = desde;
  const textos: string[] = [];
  while (!haAcabado(estado)) {
    const da = hacer(estado, SIGUE);
    ({ estado } = da);
    textos.push(...da.textos);
  }
  return { estado, textos };
};
const deCada = (estado: Estado, ...quienes: readonly string[]): readonly number[] =>
  quienes.map((quien) => cuantasTiene(estado, quien));

describe('por turnos, y luego falta uno', () => {
  const { estado, textos } = hastaElFinal(motor.iniciar(configuracionDe('por-turnos')));
  it('son trece turnos, la caída y otros trece', () => {
    expect(textos).toHaveLength(27);
    expect(textos[0]).toBe('Le toca a s0. En su lista va la 8, está libre y se la queda.');
    expect(textos[12]).toMatch(/La tabla está llena\. s0 tiene 4 y los demás, 3\.$/u);
    expect(textos[13]).toBe('s0 se cae. La tabla se llena otra vez sin él, y la de antes se queda dentro.');
  });
  it('cambian las cuatro de s0 y dos más, y se vuelven a repartir por igual', () => {
    expect(textos.at(-1)).toMatch(
      /Además de las 4 casillas que tenían que cambiar, han cambiado otras 2 sin motivo\.$/u,
    );
    expect(deCada(estado, 's0', 's1', 's2', 's3')).toEqual([0, 5, 4, 4]);
  });
  it('dice cuáles estaban cogidas', () => {
    expect(textos.filter((texto) => /La \d+ está cogida/u.test(texto)).length).toBeGreaterThan(2);
    expect(
      textos.filter((texto) => /La \d+(?:, la \d+)* y la \d+ están cogidas/u.test(texto)).length,
    ).toBeGreaterThan(2);
  });
});

it('con el resto de dividir cambian muchas más', () => {
  const { estado, textos } = hastaElFinal(motor.iniciar(configuracionDe('con-el-resto')));
  expect(textos[13]).toContain('todas las listas cambian');
  expect(cuantosCambios(estado, 'sin-motivo')).toBe(6);
  expect(cuantosCambios(estado, 'igual')).toBe(3);
});

describe('la del artículo', () => {
  const llena = hastaElFinal(motor.iniciar(configuracionDe('siete-casillas'))).estado;
  it('al quitar B1, la 6 cambia sin que se haya caído ninguno de los dos', () => {
    const { estado } = hastaElFinal(hacer(llena, { tipo: 'toca', quien: 'b1' }).estado);
    expect(motor.examinar(estado, 'casilla/6')).toMatchObject({
      valor: 'de B2',
      explicacion:
        'Antes era de B0, que sigue en pie. Una conexión que caiga aquí cambia de servidor sin motivo.',
    });
    expect(cuantosCambios(estado, 'sin-motivo')).toBe(1);
  });
  it('si B1 vuelve, la tabla es la de antes', () => {
    const sin = hastaElFinal(hacer(llena, { tipo: 'toca', quien: 'b1' }).estado).estado;
    const con = hastaElFinal(hacer(sin, { tipo: 'toca', quien: 'b1' }).estado).estado;
    expect(con.reparto.tabla).toEqual(llena.reparto.tabla);
  });
  it('el último no se puede quitar', () => {
    const { estado, textos } = hacer(
      llena,
      { tipo: 'toca', quien: 'b0' },
      { tipo: 'toca', quien: 'b1' },
      { tipo: 'toca', quien: 'b2' },
    );
    expect(estado.vivos).toEqual(['b2']);
    expect(textos.at(-1)).toBe('Es el único que queda. Sin él no hay a quién mandar nada.');
  });
  it('si falta otro a medio llenar, se compara con la última que se llenó', () => {
    const { estado } = hacer(llena, { tipo: 'toca', quien: 'b0' }, SIGUE, { tipo: 'toca', quien: 'b0' });
    expect(estado.antes?.tabla).toEqual(llena.reparto.tabla);
    expect(cuantosCambios(hastaElFinal(estado).estado, 'igual')).toBe(7);
  });
});

it('con ocho casillas, B0 da vueltas y no se puede seguir', () => {
  const { estado, textos } = hastaElFinal(motor.iniciar(configuracionDe('ocho-casillas')));
  expect(textos.at(-1)).toBe(
    'Le toca a B0. La 1, la 3, la 5 y la 7 están cogidas, y desde la 7 su lista vuelve a la 1. Daría vueltas siempre, con la 0 y la 2 libres.',
  );
  expect(motor.siguiente(estado)).toBeNull();
  expect(motor.examinar(estado, 'lista')).toMatchObject({ nombre: 'La lista de B0', valor: '1, 3, 5, 7' });
});
