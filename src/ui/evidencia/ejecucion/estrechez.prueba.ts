/** Lo que se cierra cuando la mesa es baja, y el hilo de un puntero cuyo bloque ya no tiene hoja. */
import { describe, expect, it } from 'vitest';
import { bloque, dato, instante, marco } from './_pruebas/fabrica.ts';
import { Historia } from './cambios.ts';
import { Disposicion } from './escena.ts';
import type { Hoja } from './escena.ts';

const programa = (...lineas: readonly string[]) => new Map([['p.c', lineas.join('\n')]]);
const entero = (nombre: string, lugar: number, valor: string) =>
  dato(`m/${nombre}`, { nombre, desplazamiento: lugar * 8, valor });

describe('en una mesa baja', () => {
  const lleno = (numero: number) =>
    bloque(`b${numero}`, 32, [
      dato(`b${numero}/0`, {
        nombre: `bloque ${numero}`,
        bytes: 32,
        partes: [0, 1, 2, 3].map((i) =>
          dato(`b${numero}/${i}`, { nombre: `[${i}]`, bytes: 8, desplazamiento: i * 8 }),
        ),
      }),
    ]);
  const pila = (valor: string) => [
    marco('m', 'main', [
      dato('m/p', { nombre: 'p', tipo: 'int *', bytes: 8, desplazamiento: 0, apuntaA: 'b1', valor: '‹A›' }),
      ...['uno', 'dos', 'tres', 'cuatro'].map((nombre, i) => entero(nombre, i + 1, '1')),
      entero('cuenta', 5, valor),
    ]),
  ];
  const historia = new Historia(
    ['0', '1'].map((valor) => instante({ pila: pila(valor), bloques: [lleno(1), lleno(2), lleno(3)] })),
    programa('cuenta = 1;'),
  );
  const hojasCon = (alto: number): ReadonlyMap<string, Hoja> =>
    new Disposicion(historia, { enFila: false, conBytes: false, alto }).escena(1).hojas;
  const detalles = (alto: number) =>
    [...hojasCon(alto).values()].map(({ id, detalle }) => `${id} ${detalle}`);

  it('primero se cierra lo que nadie señala, y se queda de canto', () => {
    expect(detalles(400)).toEqual(['b1 entera', 'b2 entera', 'b3 entera', 'm entera']);
    expect(detalles(85)).toEqual(['b1 cerrada', 'b2 cerrada', 'b3 canto', 'm apretada']);
  });

  it('después se dobla la función en curso por lo que no toca, y se lee qué hay en el doblez', () => {
    const hoja = hojasCon(60).get('m');
    expect(hoja?.detalle).toBe('doblada');
    expect(
      hoja?.impresos
        .filter(({ clase }) => clase !== 'relleno')
        .map((impreso) => (impreso.clase === 'doblez' ? impreso.de.map(({ nombre }) => nombre) : impreso.id)),
    ).toEqual([['p', 'uno', 'dos', 'tres', 'cuatro'], 'm/cuenta']);
  });

  it('nada mide más de lo que hay, salvo que ni doblado quepa', () => {
    for (const alto of [400, 120, 85, 60]) {
      const disposicion = new Disposicion(historia, { enFila: false, conBytes: false, alto });
      expect(disposicion.alto).toBeLessThanOrEqual(alto);
      for (const { caja } of disposicion.escena(1).hojas.values())
        expect(caja.y + caja.alto).toBeLessThanOrEqual(disposicion.alto);
    }
  });
});

it('un puntero a un bloque cuyo sitio ocupa ya otro lleva su hilo a la hoja que se ve', () => {
  const p = dato('m/p', { nombre: 'p', tipo: 'int *', bytes: 8, apuntaA: 'b1', valor: '‹A›' });
  const libre = (id: string) => ({ ...bloque(id, 16, [], 'liberado'), desplazamiento: 16 });
  const historia = new Historia(
    [instante({ pila: [marco('m', 'main', [p])], bloques: [libre('b1'), libre('b2')] })],
    new Map(),
  );
  const { hojas, hilos } = new Disposicion(historia, { enFila: true, conBytes: false, alto: 100 }).escena(0);
  expect([...hojas.keys()]).toEqual(['b2', 'm']);
  expect(hilos.get('m/p')).toMatchObject({ aHoja: 'b2', suelto: true });
});
