import { describe, expect, it } from 'vitest';
import { estadosDeEscena } from './_pruebas/escena.ts';
import { avisosDe, esperasDe, finalDe, quitesDe, ratosDe } from './historia.ts';
import { iniciar, reducir, type Accion, type Estado } from './planificador.ts';

const [bucle, prioridades] = estadosDeEscena('superbucle').map((estados) => estados.at(-1));
const [turnos] = estadosDeEscena('turnos').map((estados) => estados.at(-1));
const [encima] = estadosDeEscena('inanicion').map((estados) => estados.at(-1));
if (bucle === undefined || prioridades === undefined || turnos === undefined || encima === undefined) {
  throw new Error('Falta el final de una escena');
}

const ratos = (estado: Estado, tarea: number) =>
  ratosDe(estado, tarea).map(({ desde, hasta, tocaba, espero }) => ({ desde, hasta, tocaba, espero }));

describe('los ratos de procesador', () => {
  it('con el superbucle, el motor paga los 20 ms de la pantalla', () => {
    expect(ratos(bucle, 0).slice(0, 4)).toEqual([
      { desde: 0, hasta: 1, tocaba: 0, espero: 0 },
      { desde: 21, hasta: 22, tocaba: 5, espero: 16 },
      { desde: 22, hasta: 23, tocaba: 10, espero: 12 },
      { desde: 23, hasta: 24, tocaba: 15, espero: 8 },
    ]);
  });

  it('un trabajo a trozos solo espera al empezar', () => {
    const [primero, segundo] = ratosDe(prioridades, 1);
    expect(primero).toMatchObject({ desde: 1, hasta: 5, tocaba: 0, espero: 1 });
    expect(segundo).toMatchObject({ desde: 6, hasta: 10, tocaba: 0, espero: null });
  });
});

describe('cómo acaba cada rato', () => {
  const finales = (estado: Estado, tarea: number) =>
    ratosDe(estado, tarea).map((rato) => finalDe(estado, rato));

  it('el motor acaba siempre, y a la pantalla se lo quita él hasta que acaba', () => {
    expect(finales(prioridades, 0).every((final) => final?.tipo === 'acaba')).toBe(true);
    expect(finales(prioridades, 1).slice(0, 5)).toEqual([
      ...Array.from({ length: 4 }, () => ({ tipo: 'se-lo-quitan', quien: 0 })),
      { tipo: 'acaba' },
    ]);
  });

  it('entre iguales es que se ha acabado el turno', () => {
    expect(finales(turnos, 0)[0]).toEqual({ tipo: 'turno', quien: 1 });
  });

  it('quien lo tiene todavía no lo ha soltado', () => {
    expect(finales(encima, 0)).toEqual([null]);
  });

  it('se sabe quién se lo ha quitado antes de que esa llegue a correr', () => {
    const estados = estadosDeEscena('superbucle')[1];
    const recien = estados.find(({ ahora, actual }) => ahora === 5 && actual === 0);
    if (recien === undefined) throw new Error('El motor no entra en el 5');
    expect(finales(recien, 1)).toEqual([{ tipo: 'se-lo-quitan', quien: 0 }]);
  });

  it('a la que se aparta no se lo ha quitado nadie', () => {
    const acciones: readonly Accion[] = [
      { tipo: 'seguir' },
      { tipo: 'seguir' },
      { tipo: 'suspender', tarea: 0 },
      { tipo: 'seguir' },
      { tipo: 'seguir' },
    ];
    const estado = acciones.reduce(
      (anterior, accion) => reducir(anterior, accion).estado,
      iniciar({
        politica: 'expropiativa',
        turnos: true,
        tic: 1,
        tareas: [
          { nombre: 'a', prioridad: 1, ritmo: null },
          { nombre: 'b', prioridad: 1, ritmo: { periodo: 9, trabajo: 3 } },
        ],
      }),
    );
    expect(finales(estado, 0)).toEqual([{ tipo: 'apartada' }]);
    expect(ratos(estado, 1)).toEqual([{ desde: 1, hasta: 4, tocaba: 0, espero: 1 }]);
  });
});

describe('las esperas y los avisos', () => {
  it('solo cuentan los ratos en la lista', () => {
    expect(esperasDe(prioridades, 0)).toEqual([]);
    expect(esperasDe(prioridades, 1).slice(0, 2)).toEqual([
      { tarea: 1, desde: 0, hasta: 1 },
      { tarea: 1, desde: 5, hasta: 6 },
    ]);
    expect(esperasDe(encima, 1)).toEqual([{ tarea: 1, desde: 0, hasta: encima.ahora }]);
  });

  it('lo que le ha tocado es lo que ha hecho y lo que debe', () => {
    expect(avisosDe(encima, 1)).toEqual([0, 5, 10, 15, 20].filter((momento) => momento <= encima.ahora));
    expect(avisosDe(bucle, 0).slice(0, 5)).toEqual([0, 5, 10, 15, 20]);
  });

  it('un trabajo sabe qué ratos le hicieron esperar', () => {
    const [, tarde, siguiente] = ratosDe(bucle, 0);
    const [puntual, sigue] = [ratosDe(bucle, 0)[0], ratosDe(prioridades, 1)[1]];
    if (tarde === undefined || siguiente === undefined || puntual === undefined || sigue === undefined) {
      throw new Error('Faltan ratos');
    }
    expect(quitesDe(bucle, tarde).map(({ tramo, ms }) => [tramo.tarea, tramo.desde, ms])).toEqual([
      [1, 1, 16],
    ]);
    expect(quitesDe(bucle, siguiente).map(({ ms }) => ms)).toEqual([11]);
    expect(quitesDe(bucle, puntual)).toEqual([]);
    expect(quitesDe(prioridades, sigue)).toEqual([]);
  });
});
