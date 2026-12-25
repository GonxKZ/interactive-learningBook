import { describe, expect, it } from 'vitest';
import { apagar, elegidos, empezar, entregar, intentoDe, MAQUINAS, PROPONENTES, QUITADAS } from './paxos.ts';
import type { Contestacion, Grupo, Maquina, Quitada } from './paxos.ts';
import { HISTORIAS } from './historias.ts';
import type { Paso } from './historias.ts';

/** «1a» entrega lo del 1 a la A, y «x-a» apaga la A y la vuelve a encender. */
function repartir(
  grupo: Grupo,
  pasos: readonly Paso[],
): { grupo: Grupo; contestan: readonly Contestacion[] } {
  const contestan: Contestacion[] = [];
  let ahora = grupo;
  for (const paso of pasos) {
    if (paso.tipo === 'apaga') {
      ahora = apagar(ahora, paso.maquina);
      continue;
    }
    const despues = entregar(ahora, paso.numero, paso.maquina);
    if (despues === null) throw new Error(`No hay nada en camino del ${paso.numero} para ${paso.maquina}`);
    ahora = despues.grupo;
    contestan.push(despues.contesta);
  }
  return { grupo: ahora, contestan };
}

const llega = (numero: number, maquina: Maquina): Paso => ({ tipo: 'entrega', numero, maquina });
const dos = (quitada: Quitada): Grupo => empezar(quitada, PROPONENTES);

describe('las dos fases', () => {
  it('propone al tener dos promesas, y con dos votos queda elegido', () => {
    const { grupo, contestan } = repartir(dos('ninguna'), [
      llega(1, 'a'),
      llega(1, 'b'),
      llega(1, 'a'),
      llega(1, 'b'),
    ]);
    expect(contestan.map(({ que, dice, propone, elige }) => [que, dice, propone, elige])).toEqual([
      ['prepara', 'si', null, false],
      ['prepara', 'si', 'rojo', false],
      ['acepta', 'si', null, false],
      ['acepta', 'si', null, true],
    ]);
    expect(elegidos(grupo)).toEqual(['rojo']);
    expect(grupo.maquinas.c).toEqual({ prometido: 0, aceptada: null });
  });

  it('quien encuentra algo aceptado propone eso, aunque quisiera otra cosa', () => {
    const { grupo, contestan } = repartir(dos('ninguna'), [
      llega(1, 'a'),
      llega(1, 'b'),
      llega(1, 'b'),
      llega(2, 'b'),
      llega(2, 'c'),
    ]);
    expect(contestan.at(-2)?.cuenta).toEqual({ numero: 1, valor: 'rojo' });
    expect(intentoDe(grupo, 2)).toMatchObject({ propone: 'rojo', copiaDe: 1 });
  });

  it('de lo que le cuentan, vale lo que lleva el número más alto', () => {
    // El rojo se queda en la A con el 1, y el azul, en la B con el 2. Ana vuelve con el 3 y las oye a las dos.
    const { grupo } = repartir(dos('ninguna'), [
      llega(1, 'a'),
      llega(1, 'b'),
      llega(1, 'a'),
      llega(2, 'b'),
      llega(2, 'c'),
      llega(1, 'b'),
      llega(2, 'b'),
      llega(3, 'a'),
      llega(3, 'b'),
    ]);
    expect(grupo.maquinas.a.aceptada).toEqual({ numero: 1, valor: 'rojo' });
    expect(grupo.maquinas.b.aceptada).toEqual({ numero: 2, valor: 'azul' });
    expect(intentoDe(grupo, 3)).toMatchObject({ propone: 'azul', copiaDe: 2 });
  });
});

describe('si hay un número más alto', () => {
  it('el aceptador dice que no, y el proponente vuelve a preguntar con otro que lo pasa', () => {
    const { grupo, contestan } = repartir(dos('ninguna'), [llega(2, 'a'), llega(1, 'a')]);
    expect(contestan.at(-1)).toMatchObject({ dice: 'no', prometido: 2, vuelveCon: 3 });
    expect(intentoDe(grupo, 1)?.dejado).toBe(true);
    expect(grupo.intentos.map(({ numero }) => numero)).toEqual([1, 2, 3]);
  });

  it('los mensajes de un intento que se ha dejado siguen en camino, y un segundo «no» no lo repite', () => {
    const { grupo, contestan } = repartir(dos('ninguna'), [
      llega(2, 'a'),
      llega(2, 'b'),
      llega(1, 'a'),
      llega(1, 'b'),
    ]);
    expect(contestan.map(({ vuelveCon }) => vuelveCon)).toEqual([null, null, 3, null]);
    expect(entregar(grupo, 1, 'c')?.contesta).toMatchObject({ dice: 'si', propone: null });
  });

  it('se quitan el turno cinco veces cada uno, entregándolo todo, y no se elige nada', () => {
    let grupo = dos('ninguna');
    const todoLoDe = (numero: number, que: 'prepara' | 'acepta'): void => {
      for (const maquina of MAQUINAS) {
        const despues = entregar(grupo, numero, maquina);
        expect(despues?.contesta.que).toBe(que);
        grupo = despues?.grupo ?? grupo;
      }
    };
    // Cada uno consigue sus promesas justo antes de que lleguen las propuestas del otro.
    const preguntas = (numero: number): void => {
      for (const maquina of ['a', 'b'] as const) grupo = entregar(grupo, numero, maquina)?.grupo ?? grupo;
    };
    preguntas(1);
    for (let numero = 2; numero <= 10; numero++) {
      preguntas(numero);
      todoLoDe(numero - 1, 'acepta');
    }
    expect(grupo.intentos).toHaveLength(11 - 1);
    expect(elegidos(grupo)).toEqual([]);
    for (const { quien } of grupo.intentos)
      expect(grupo.intentos.filter((uno) => uno.quien === quien)).toHaveLength(5);
  });
});

describe('al quitar una regla', () => {
  it.each(QUITADAS)('«%s»: su historia elige dos valores solo si falta algo', (quitada) => {
    const { grupo } = repartir(dos(quitada), HISTORIAS[quitada]);
    expect(elegidos(grupo)).toEqual(
      quitada === 'ninguna' ? ['rojo'] : expect.arrayContaining(['rojo', 'azul']),
    );
  });

  it('con todas las reglas, ninguna de esas historias elige dos', () => {
    for (const quitada of QUITADAS) {
      let grupo = dos('ninguna');
      for (const paso of HISTORIAS[quitada])
        grupo =
          paso.tipo === 'apaga'
            ? apagar(grupo, paso.maquina)
            : (entregar(grupo, paso.numero, paso.maquina)?.grupo ?? grupo);
      expect(elegidos(grupo).length).toBeLessThan(2);
    }
  });

  it('con todas las reglas, no se eligen dos en ninguno de los estados con dos intentos', () => {
    const vistos = new Set<string>();
    const cola: Grupo[] = [dos('ninguna')];
    for (let grupo = cola.pop(); grupo !== undefined; grupo = cola.pop()) {
      const clave = JSON.stringify(grupo);
      if (vistos.has(clave) || grupo.intentos.length > 2) continue;
      vistos.add(clave);
      expect(elegidos(grupo).length).toBeLessThan(2);
      for (const { numero } of grupo.intentos)
        for (const maquina of MAQUINAS) {
          const despues = entregar(grupo, numero, maquina);
          if (despues !== null) cola.push(despues.grupo);
        }
    }
    expect(vistos.size).toBeGreaterThan(500);
  });
});
