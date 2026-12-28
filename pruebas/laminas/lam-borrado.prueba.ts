/** Lo que se escribe entre ángulos y lo que queda, contra `Caja.java` y contra lo que `javap` dijo de ella. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-borrado/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-borrado/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-borrado/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const fuente = readFileSync('ejemplos/genericos-en-java/caja/Caja.java', 'utf8');
const salidas = readFileSync('ejemplos/genericos-en-java/caja/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);

const fichas = (estado: Estado): readonly Solido[] =>
  montaje(estado).solidos.filter(({ impresos = [] }) => impresos.length > 0);
const dichoDe = ({ impresos = [] }: Solido): string => impresos.map(({ texto }) => texto).join('');
/** Lo que se lee seguido en un renglón, de izquierda a derecha. */
const renglon = (id: string): string =>
  fichas(REPOSO)
    .filter((uno) => uno.id.startsWith(`${id}/`))
    .toSorted((a, b) => a.en[0] - b.en[0])
    .map(dichoDe)
    .join('');
const enElPaso = (recorrido: string, pieza: string): Estado =>
  estadoDelPaso(
    recorrido,
    lamina.recorridos?.find(({ id }) => id === recorrido)?.pasos.findIndex((paso) => paso.pieza === pieza) ??
      -1,
  );

describe('lo que se escribe', () => {
  it('es lo que pone en `Caja.java`', () => {
    const seguido = fuente.replaceAll(/\s/gu, '');
    expect(seguido).toContain(`<${renglon('cota').replaceAll(' ', '')}>`);
    expect(renglon('dame')).toBe('Tdame()');
    expect(seguido).toContain(renglon('dame'));
    expect(renglon('compara')).toBe('compareTo(Caja<T>)');
    expect(seguido).toContain('compareTo(Caja<T>otra)');
  });

  it('va en verde lo que hay entre ángulos y cada `T`, y nada más', () => {
    for (const ficha of fichas(REPOSO))
      expect(ficha.material === 'laca', dichoDe(ficha)).toBe(/^T$|^<T>$|^T extends/u.test(dichoDe(ficha)));
  });
});

describe('lo que se compila', () => {
  it('es lo que dice `javap`, sin ninguna `T`', () => {
    expect(renglon('dato')).toBe('Comparabledato');
    expect(salidas).toContain('private java.lang.Comparable dato;');
    expect(renglon('puente')).toBe('compareTo(Object)');
    expect(renglon('borrada')).toBe('compareTo(Caja)');
    expect(salidas).toContain('public int Caja.compareTo(java.lang.Object)  puente');
    expect(salidas).toContain('public int Caja.compareTo(Caja)\n');
  });

  it('las `T` solo siguen en `Signature`', () => {
    expect(renglon('firma')).toBe('SignatureTdame()');
    const verdes = fichas(REPOSO).filter(({ material }) => material === 'laca');
    const arriba = verdes.filter(({ pieza = '' }) => pieza.startsWith('fuente/'));
    expect(verdes.filter(({ pieza }) => pieza === 'clase/firma')).toHaveLength(1);
    expect(arriba).toHaveLength(verdes.length - 1);
  });

  it('va en negro lo que ha puesto el compilador', () => {
    const negras = fichas(REPOSO).flatMap((ficha) => (ficha.material === 'resina' ? [dichoDe(ficha)] : []));
    expect(negras.toSorted()).toEqual(['Comparable', 'checkcast Integer', 'compareTo(Object)']);
  });
});

describe('la memoria', () => {
  it('son dos objetos de 16 bytes, con 12 de cabecera cada uno', () => {
    for (const cual of ['caja', 'numero']) {
      const bytes = montaje(REPOSO).solidos.filter(({ id }) => id.startsWith(`byte/${cual}/`));
      expect(bytes).toHaveLength(16);
      expect(bytes.filter(({ material }) => material === 'aluminio')).toHaveLength(12);
    }
    expect(renglon('objeto')).not.toMatch(/<|T/u);
  });
});

describe('sacar el número', () => {
  it('el 1945 llega a la línea al final, cuando ya se ha comprobado', () => {
    const llega = (estado: Estado): boolean => fichas(estado).some(({ id }) => id === 'sale');
    expect(llega(enElPaso('sacar-el-numero', 'clase/dato'))).toBe(false);
    expect(llega(enElPaso('sacar-el-numero', 'uso/conversion'))).toBe(false);
    expect(llega(enElPaso('sacar-el-numero', 'memoria/numero'))).toBe(true);
    expect(llega(REPOSO)).toBe(true);
  });

  it('en cada paso de los tres recorridos se enciende su pieza', () => {
    for (const { id, pasos } of lamina.recorridos ?? [])
      for (const [i, { pieza }] of pasos.entries()) {
        const encendidas = montaje(estadoDelPaso(id, i)).solidos.filter((uno) => uno.luz === 1);
        expect(
          encendidas.map((uno) => uno.pieza),
          `${id} ${String(i + 1)}`,
        ).toContain(pieza);
      }
  });
});
