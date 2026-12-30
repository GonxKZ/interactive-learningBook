/** Se aparta y se suelta lo que dice cada paso, la libreta puede ir por detrás, y del escalón no se vuelve a subir. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-saga-con-pivote/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-saga-con-pivote/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-saga-con-pivote/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const pasos = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
    estadoDelPaso(recorrido, i),
  );
const buscar = (estado: Estado, cual: string): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
const dice = (estado: Estado, cual: string): string =>
  (buscar(estado, cual).impresos ?? []).map(({ texto }) => texto).join(' ');
/** Los asientos y las habitaciones que quedan libres. Los apartados son de cobre. */
const libres = (estado: Estado): readonly [asientos: number, habitaciones: number] => {
  const { solidos } = montaje(estado);
  const [asientos = 0, camas = 0] = [/^asiento-\d$/u, /^cama-\d$/u].map(
    (cual) => solidos.filter(({ id, material }) => cual.test(id) && material !== 'cobre').length,
  );
  return [asientos, camas];
};
const monedas = (estado: Estado): number =>
  montaje(estado).solidos.filter(({ id, en }) => id.startsWith('moneda') && en[1] > 1).length;
const libreta = (estado: Estado): string =>
  `${dice(estado, 'libreta-cuantos')}, ${dice(estado, 'libreta-hacia')}`;

describe('lo que hay en las tarimas', () => {
  it('si todo sale quedan nueve asientos y nueve habitaciones, como en `apagones.py`', () => {
    expect(pasos('sale').map(libres)).toEqual([
      [9, 10],
      [9, 9],
      [9, 9],
      [9, 9],
      [9, 9],
    ]);
    expect(pasos('sale').map(monedas)).toEqual([0, 0, 3, 3, 3]);
  });

  it('sin saldo no se cobra nada, y al cancelar vuelven a estar los diez de cada', () => {
    const estados = pasos('no-paga');
    expect(estados.map(monedas)).toEqual([0, 0, 0, 0, 0]);
    expect(estados.slice(2).map((estado) => dice(estado, 'datafono-dice'))).toEqual(['no', 'no', 'no']);
    expect(estados.map(libres).at(-1)).toEqual([10, 10]);
  });

  it('el billete y el sobre no están hasta que les toca', () => {
    expect(pasos('sale').map((estado) => dice(estado, 'billete'))).toEqual(['', '', '', 'Ana', 'Ana']);
    expect(pasos('sale').map((estado) => buscar(estado, 'sobre').material)).toEqual([
      'carton',
      'carton',
      'carton',
      'carton',
      'papel',
    ]);
  });
});

describe('la libreta', () => {
  it('cuenta los pasos, y dice cuándo se va hacia atrás', () => {
    expect(pasos('sale').map(libreta)).toEqual(
      [1, 2, 3, 4, 5].map((cuantos) => `van ${cuantos}, hacia delante`),
    );
    expect(pasos('no-paga').slice(2).map(libreta)).toEqual([
      'van 2, hacia delante',
      'van 2, hacia atrás',
      'van 0, hacia atrás',
    ]);
  });

  it('en el corte se queda en dos con el pago ya hecho', () => {
    const [cortado, vuelto, repetido] = pasos('corte');
    if (cortado === undefined || vuelto === undefined || repetido === undefined)
      throw new Error('faltan pasos');
    expect([monedas(cortado), libreta(cortado)]).toEqual([3, 'van 2, hacia delante']);
    // Quien manda está tumbado mientras dura el corte, y no pide nada.
    expect([cortado, vuelto].map((estado) => buscar(estado, 'coordinador-cuerpo').giro)).toEqual([
      [0, 0, -90],
      undefined,
    ]);
    expect(libreta(vuelto)).toBe('van 2, hacia delante');
    // Al pedirlo otra vez no se cobra dos veces.
    expect([monedas(repetido), libreta(repetido)]).toEqual([3, 'van 3, hacia delante']);
  });
});

describe('el escalón', () => {
  const alto = (estado: Estado): number => buscar(estado, 'maleta').en[1];
  const alPasarElPago = alto(REPOSO);

  it('la maleta lo baja después del pago, y ya no vuelve a subir', () => {
    for (const { id } of lamina.recorridos.filter((uno) => uno.id !== 'correo-antes')) {
      const altos = pasos(id).map(alto);
      altos.forEach((ahora, i) => {
        const antes = altos[i - 1];
        if (antes === alPasarElPago) expect([id, i, ahora]).toEqual([id, i, alPasarElPago]);
      });
    }
    expect(alto(pasos('sale')[2] ?? REPOSO)).toBeGreaterThan(alPasarElPago);
  });

  it('con el correo antes del pago sí vuelve a subir, y el que ya ha salido solo se arregla con otro', () => {
    const estados = pasos('correo-antes');
    expect(estados.slice(0, 2).map((estado) => alto(estado) > alPasarElPago)).toEqual([false, true]);
    const perdones = estados.map((estado) =>
      montaje(estado).solidos.filter(({ impresos }) => impresos?.some(({ texto }) => texto === 'perdón')),
    );
    expect(perdones.map(({ length }) => length)).toEqual([0, 0, 0, 1]);
    // Todo lo demás se ha deshecho.
    expect(estados.map(libres).at(-1)).toEqual([10, 10]);
    expect(monedas(estados.at(-1) ?? REPOSO)).toBe(0);
  });

  it('delante de cada tarima alta de antes hay una parada que la cancela, y de las otras no', () => {
    const paradas = montaje(REPOSO).solidos.filter(({ id }) => /^parada-\d$/u.test(id));
    expect(paradas.map(({ id, en }) => [id, en[0]])).toEqual(
      [2, 1].map((paso) => [`parada-${paso}`, buscar(REPOSO, `tarima-${paso}`).en[0]]),
    );
  });
});
