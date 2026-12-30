import { describe, expect, it } from 'vitest';
import { conFuentes, correr, enUnaLinea, fuente } from './_pruebas/historias.ts';
import { cerradas, iniciar, laQueToca, proximo, quien, reducir, siguiente } from './cronograma.ts';

const SEGUIR = { tipo: 'seguir' } as const;
const tipos = (sucesos: readonly { readonly tipo: string }[]): readonly string[] =>
  sucesos.map(({ tipo }) => tipo);

describe('una interrupción sola', () => {
  it('apila, corre el manejador, desapila y vuelve', () => {
    const { estado, sucesos } = correr(conFuentes([fuente('A')]));
    expect(enUnaLinea(estado)).toBe('programa 0-2, apila 2-6, 0 6-9, desapila 9-13');
    expect(tipos(sucesos)).toEqual(['pide', 'apila', 'empieza', 'desapila', 'vuelve']);
    expect(estado).toMatchObject({ apilados: 1, avance: 2, activas: [], fase: { tipo: 'corre' } });
    expect(estado.fuentes[0]).toMatchObject({
      atendidas: 1,
      perdidas: 0,
      peorEspera: 4,
      pendienteDesde: null,
    });
  });

  it('dice a quién deja a medias y a quién se vuelve', () => {
    const { sucesos } = correr(conFuentes([fuente('A')]));
    expect(sucesos).toContainEqual({ tipo: 'apila', quien: { fuente: 0, nombre: 'A' }, deja: null });
    expect(sucesos.at(-1)).toEqual({ tipo: 'vuelve', a: null });
  });
});

describe('las peticiones, para dibujarlas', () => {
  it('apunta cuándo llega cada una y cuándo empieza su manejador', () => {
    const { estado } = correr(conFuentes([fuente('A', { cada: 20 })]), 8);
    expect(estado.fuentes[0]?.peticiones).toEqual([
      { desde: 2, entra: 6, perdida: false },
      { desde: 22, entra: 26, perdida: false },
    ]);
  });

  it('la que se pierde no entra nunca, y la que esperaba sí', () => {
    const { estado } = correr(conFuentes([fuente('A')]), 1);
    const otra = reducir(estado, { tipo: 'pedir', fuente: 0 }).estado;
    const esperando = { desde: 2, entra: null, perdida: false };
    const perdida = { desde: 2, entra: null, perdida: true };
    expect(otra.fuentes[0]?.peticiones).toEqual([esperando, perdida]);
    expect(reducir(otra, SEGUIR).estado.fuentes[0]?.peticiones).toEqual([
      { ...esperando, entra: 6 },
      perdida,
    ]);
  });
});

describe('dos interrupciones', () => {
  const lenta = fuente('Lenta', { prioridad: 2, dura: 10 });

  it('la más urgente deja a medias a la otra, que sigue después', () => {
    const { estado, sucesos } = correr(conFuentes([lenta, fuente('Urgente', { primera: 8 })]));
    expect(enUnaLinea(estado)).toBe(
      'programa 0-2, apila 2-6, 0 6-8, apila 8-12, 1 12-15, desapila 15-19, 0 19-27, desapila 27-31',
    );
    expect(estado.apilados).toBe(2);
    expect(sucesos).toContainEqual({
      tipo: 'apila',
      quien: { fuente: 1, nombre: 'Urgente' },
      deja: { fuente: 0, nombre: 'Lenta' },
    });
    expect(sucesos).toContainEqual({ tipo: 'vuelve', a: { fuente: 0, nombre: 'Lenta' } });
  });

  it.each([2, 3])('con prioridad %i no la interrumpe, y se encadena al acabar', (prioridad) => {
    const { estado, sucesos } = correr(conFuentes([lenta, fuente('Otra', { primera: 8, prioridad })]));
    expect(enUnaLinea(estado)).toBe(
      'programa 0-2, apila 2-6, 0 6-16, encadena 16-18, 1 18-21, desapila 21-25',
    );
    expect(estado.apilados).toBe(1);
    expect(estado.fuentes[1]?.peorEspera).toBe(10);
    expect(sucesos).toContainEqual({
      tipo: 'espera',
      quien: { fuente: 1, nombre: 'Otra' },
      porque: 'menos-urgente',
    });
  });

  it('sin ahorrar, saca las ocho palabras y las vuelve a meter', () => {
    const otra = fuente('Otra', { primera: 8, prioridad: 2 });
    expect(enUnaLinea(correr(conFuentes([lenta, otra], { ahorra: false })).estado)).toBe(
      'programa 0-2, apila 2-6, 0 6-16, desapila 16-20, apila 20-24, 1 24-27, desapila 27-31',
    );
  });

  it('si la urgente llega durante el apilado, entra antes y lo aprovecha', () => {
    const { estado, sucesos } = correr(conFuentes([lenta, fuente('Urgente', { primera: 4 })]));
    expect(enUnaLinea(estado)).toBe('programa 0-2, apila 2-6, 1 6-9, encadena 9-11, 0 11-21, desapila 21-25');
    expect(sucesos).toContainEqual({
      tipo: 'espera',
      quien: { fuente: 1, nombre: 'Urgente' },
      porque: 'ocupado',
    });
    expect(sucesos).toContainEqual({
      tipo: 'empieza',
      quien: { fuente: 1, nombre: 'Urgente' },
      espera: 2,
      adelantaA: { fuente: 0, nombre: 'Lenta' },
      durante: 'apila',
    });
  });

  it('sin ahorrar, el apilado es de quien lo empezó, y la urgente apila otra vez', () => {
    const urgente = fuente('Urgente', { primera: 4 });
    expect(enUnaLinea(correr(conFuentes([lenta, urgente], { ahorra: false })).estado)).toBe(
      'programa 0-2, apila 2-6, apila 6-10, 1 10-13, desapila 13-17, 0 17-27, desapila 27-31',
    );
  });

  it('si la que llega durante el apilado tiene la misma prioridad, no se adelanta', () => {
    const { estado } = correr(conFuentes([fuente('A', { primera: 5 }), fuente('B', { primera: 3 })]));
    expect(enUnaLinea(estado)).toBe(
      'programa 0-3, apila 3-7, 1 7-10, encadena 10-12, 0 12-15, desapila 15-19',
    );
  });

  it('si la urgente llega durante un encadenado, se cuela por delante', () => {
    const { estado, sucesos } = correr(
      conFuentes([
        fuente('Letra', { prioridad: 2, primera: 1 }),
        fuente('Botón', { prioridad: 3, primera: 3 }),
        fuente('Reloj', { primera: 9 }),
      ]),
    );
    expect(enUnaLinea(estado)).toBe(
      'programa 0-1, apila 1-5, 0 5-8, encadena 8-10, 2 10-13, encadena 13-15, 1 15-18, desapila 18-22',
    );
    expect(sucesos).toContainEqual({
      tipo: 'empieza',
      quien: { fuente: 2, nombre: 'Reloj' },
      espera: 1,
      adelantaA: { fuente: 1, nombre: 'Botón' },
      durante: 'encadena',
    });
  });

  it('la que vuelve a pedir paso con su manejador sin terminar espera a que acabe', () => {
    const { estado, sucesos } = correr(conFuentes([fuente('A', { primera: 1, cada: 7, dura: 10 })]), 4);
    expect(enUnaLinea(estado)).toBe('programa 0-1, apila 1-5, 0 5-15');
    expect(sucesos).toContainEqual({
      tipo: 'espera',
      quien: { fuente: 0, nombre: 'A' },
      porque: 'ya-corre',
    });
  });

  it('si llega durante el desapilado, no se dice que lo de antes ha seguido', () => {
    const { estado, sucesos } = correr(
      conFuentes([fuente('A', { primera: 1 }), fuente('B', { prioridad: 2, primera: 9 })]),
    );
    expect(enUnaLinea(estado)).toBe(
      'programa 0-1, apila 1-5, 0 5-8, desapila 8-12, apila 12-16, 1 16-19, desapila 19-23',
    );
    expect(tipos(sucesos).filter((tipo) => tipo === 'vuelve')).toEqual(['vuelve']);
  });

  it('si piden a la vez con la misma prioridad, entra la primera de la lista', () => {
    const { estado, sucesos } = correr(conFuentes([fuente('A'), fuente('B')]));
    expect(enUnaLinea(estado)).toBe('programa 0-2, apila 2-6, 0 6-9, encadena 9-11, 1 11-14, desapila 14-18');
    expect(sucesos).toContainEqual({
      tipo: 'espera',
      quien: { fuente: 1, nombre: 'B' },
      porque: 'otra-antes',
    });
  });

  it.each([
    ['al acabar un manejador, si las dos llegan entonces', 8, 'encadena'],
    ['al acabar de desapilar, si la otra esperaba desde antes', 12, 'apila'],
  ] as const)('%s, la menos urgente espera a la que va delante', (_, tercera, pasaA) => {
    const { sucesos } = correr(
      conFuentes([
        fuente('A', { primera: 1 }),
        fuente('B', { prioridad: 2, primera: tercera === 8 ? 8 : 9 }),
        fuente('C', { prioridad: 3, primera: tercera }),
      ]),
    );
    const suya = sucesos.findIndex((suceso) => suceso.tipo === 'pide' && suceso.quien.nombre === 'C');
    const delInstante = sucesos.slice(suya + 1, suya + 4);
    expect(tipos(delInstante)).toContain(pasaA);
    expect(delInstante).toContainEqual({
      tipo: 'espera',
      quien: { fuente: 2, nombre: 'C' },
      porque: 'otra-antes',
    });
  });
});

describe('con las interrupciones cerradas', () => {
  const cerrando = (dura: number) =>
    correr(conFuentes([fuente('A', { primera: 4, cada: 10 })], { seccion: { desde: 2, dura } }), 8);

  it('la petición espera a que se abran', () => {
    const { estado, sucesos } = cerrando(5);
    expect(enUnaLinea(estado)).toMatch(/^programa 0-2, cerrado 2-7, apila 7-11, 0 11-14/u);
    expect(estado.fuentes[0]?.perdidas).toBe(0);
    expect(tipos(sucesos).slice(0, 5)).toEqual(['cierra', 'pide', 'espera', 'abre', 'apila']);
    expect(sucesos[2]).toMatchObject({ porque: 'cerrado' });
  });

  it('la segunda petición se pierde, y la espera se cuenta desde la primera', () => {
    const { estado, sucesos } = cerrando(15);
    expect(estado.fuentes[0]).toMatchObject({ perdidas: 1, peorEspera: 17 });
    expect(sucesos).toContainEqual({ tipo: 'se-pierde', quien: { fuente: 0, nombre: 'A' }, ahora: 14 });
  });

  it('solo están cerradas mientras el programa está dentro de ese trozo', () => {
    let estado = iniciar(conFuentes([], { seccion: { desde: 2, dura: 3 } }));
    expect(cerradas(estado)).toBe(false);
    ({ estado } = reducir(estado, SEGUIR));
    expect([estado.ahora, cerradas(estado)]).toEqual([2, true]);
    ({ estado } = reducir(estado, SEGUIR));
    expect([estado.ahora, cerradas(estado)]).toEqual([5, false]);
    expect(proximo(estado)).toBeNull();
  });
});

describe('lo que pide el lector', () => {
  it('entra en ese instante', () => {
    const partida = iniciar(conFuentes([fuente('A', { primera: 50 })]));
    const { estado, sucesos } = reducir(partida, { tipo: 'pedir', fuente: 0 });
    expect(tipos(sucesos)).toEqual(['pide', 'apila']);
    expect(estado).toMatchObject({ ahora: 0, fase: { tipo: 'apila', hasta: 4, para: 0 } });
    expect(estado.fuentes[0]?.proxima).toBe(50);
  });

  it('una fuente que no existe no cambia nada', () => {
    const partida = iniciar(conFuentes([fuente('A')]));
    expect(reducir(partida, { tipo: 'pedir', fuente: 1 })).toEqual({
      estado: partida,
      sucesos: [{ tipo: 'no-existe' }],
    });
    expect(quien(partida, 1).fuente).toBe(1);
  });
});

describe('los bordes', () => {
  it('sin nada por ocurrir, no hay paso siguiente', () => {
    const quieto = iniciar(conFuentes([]));
    expect(siguiente(quieto)).toBeNull();
    expect(reducir(quieto, SEGUIR)).toEqual({ estado: quieto, sucesos: [{ tipo: 'nada-que-hacer' }] });
    expect(siguiente(iniciar(conFuentes([fuente('A')])))).toEqual(SEGUIR);
  });

  it('arregla los números que no valen', () => {
    const rara = fuente('A', { prioridad: -2, primera: 0, cada: 0, dura: Number.NaN });
    const { fuentes, seccion } = iniciar(conFuentes([rara], { seccion: { desde: 0, dura: 2.9 } }));
    expect(fuentes[0]).toMatchObject({ prioridad: 0, primera: 1, proxima: 1, cada: 1, dura: 1 });
    expect(seccion).toEqual({ desde: 1, dura: 2 });
  });

  it('nadie toca si nadie espera, o si lo que espera no es más urgente', () => {
    const partida = iniciar(conFuentes([fuente('A'), fuente('B', { prioridad: 0 })]));
    expect(laQueToca(partida)).toBeNull();
    const pendientes = {
      ...partida,
      fuentes: partida.fuentes.map((viva) => ({ ...viva, pendienteDesde: 1 })),
    };
    expect(laQueToca(pendientes)).toBe(1);
    expect(laQueToca({ ...pendientes, activas: [{ fuente: 1, queda: 2 }] })).toBeNull();
    expect(laQueToca({ ...pendientes, activas: [{ fuente: 0, queda: 2 }] })).toBe(1);
  });
});
