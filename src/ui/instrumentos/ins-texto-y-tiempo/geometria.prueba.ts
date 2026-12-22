import { describe, expect, it } from 'vitest';
import { motor, type Configuracion, type Estado } from '#dominio/instrumentos/ins-texto-y-tiempo/motor.ts';
import { ELECCIONES } from '#dominio/instrumentos/ins-texto-y-tiempo/programas.ts';
import { disponer, type Plano } from './geometria.ts';

/** Los planos de una historia, del paso 0 al último que da el piloto. */
function planosDe(configuracion: Configuracion): readonly Plano[] {
  const estados: Estado[] = [motor.iniciar(configuracion)];
  for (;;) {
    const estado = estados.at(-1);
    const accion = estado === undefined ? null : motor.siguiente(estado);
    if (estado === undefined || accion === null) break;
    estados.push(motor.reducir(estado, accion).estado);
  }
  return estados.map(({ maquina }) => disponer(maquina));
}

const planoEn = (configuracion: Configuracion, paso: number): Plano => {
  const plano = planosDe(configuracion)[paso];
  if (plano === undefined) throw new Error(`No hay paso ${paso}`);
  return plano;
};

const programa = (cual: 'dos-llamadas' | 'recuerda' | 'solar' | 'colgante' | 'fuga'): Configuracion => ({
  clase: 'programa',
  programa: cual,
});

const TODAS: readonly (readonly [string, Configuracion])[] = [
  ...(['dos-llamadas', 'recuerda', 'solar', 'colgante', 'fuga'] as const).map(
    (cual) => [cual, programa(cual)] as const,
  ),
  ...ELECCIONES.map(
    (eleccion) => [Object.values(eleccion).join(' '), { clase: 'libre', ...eleccion } as const] as const,
  ),
];

describe('el plano de texto y tiempo', () => {
  it.each(TODAS)('no cambia de alto ni se mueve nada de sitio al avanzar: %s', (_, configuracion) => {
    const planos = planosDe(configuracion);
    expect(new Set(planos.map(({ carriles }) => carriles)).size).toBe(1);
    expect(new Set(planos.map(({ filas }) => JSON.stringify(filas))).size).toBe(1);
    expect(new Set(planos.map(({ salida }) => salida.map(({ texto }) => texto).join('|'))).size).toBe(1);
    const carrilDe = new Map<number, number>();
    for (const { objeto, carril } of planos.flatMap(({ barras }) => barras)) {
      expect(carrilDe.get(objeto.id) ?? carril).toBe(carril);
      carrilDe.set(objeto.id, carril);
    }
  });

  it.each(TODAS)(
    'dos barras del mismo carril nunca se pisan, salvo la que va dentro de otra: %s',
    (_, configuracion) => {
      for (const { barras } of planosDe(configuracion)) {
        const sueltas = barras.filter(({ objeto }) => objeto.dentroDe === null);
        for (const [lugar, una] of sueltas.entries())
          for (const otra of sueltas.slice(lugar + 1))
            if (una.carril === otra.carril)
              expect(una.sitio.hasta <= otra.sitio.desde || otra.sitio.hasta <= una.sitio.desde).toBe(true);
      }
    },
  );

  it('guarda sitio desde el principio a las barras que aún no han nacido', () => {
    const conBarra = (plano: Plano) =>
      plano.filas.filter((fila) => fila.conBarra).map(({ numero }) => numero);
    expect(conBarra(planoEn(programa('dos-llamadas'), 0))).toEqual([4]);
    expect(conBarra(planoEn(programa('solar'), 0))).toEqual([14, 17, 19]);
  });

  it('la ejecución baja y sube por las líneas que se ejecutan', () => {
    const { tramos, filas } = planoEn(programa('dos-llamadas'), 7);
    const lineaDe = (carril: number) => filas.find((fila) => fila.carril === carril)?.numero;
    expect(tramos.map(({ carril }) => lineaDe(carril))).toEqual([9, 10, 3, 4, 5, 6, 10]);
    expect(tramos[0]?.antes).toBeNull();
    expect(tramos.slice(1).map(({ antes }) => antes)).toEqual(
      tramos.slice(0, -1).map(({ carril }) => carril),
    );
  });

  it('cada llamada tiene su barra a la altura de la declaración, una detrás de otra', () => {
    const { barras } = planoEn(programa('dos-llamadas'), 15);
    expect(barras.map(({ carril }) => carril)).toEqual([4, 4]);
    expect(barras.map(({ abierta }) => abierta)).toEqual([false, false]);
    expect(barras.map(({ valores }) => valores.map(({ texto }) => texto))).toEqual([
      ['', '0', '1'],
      ['', '0', '1'],
    ]);
    expect(barras.flatMap(({ valores }) => valores).some(({ ultimo }) => ultimo)).toBe(false);
  });

  it('el valor de una barra abierta llega hasta el presente', () => {
    const [barra] = planoEn(programa('dos-llamadas'), 5).barras;
    expect(barra).toMatchObject({ abierta: true, sitio: { desde: 3, hasta: 6 } });
    expect(barra?.valores.at(-1)).toEqual({ desde: 5, hasta: 6, texto: '1', ultimo: true });
  });

  it('la flecha sigue saliendo cuando al otro lado ya no hay nada', () => {
    const planos = planosDe(programa('colgante'));
    const [flecha] = planos.at(-1)?.flechas ?? [];
    expect(flecha).toMatchObject({ rotaDesde: 5.5, desde: 9, hasta: 4 });
    expect(planos.at(-1)?.barras.find(({ objeto }) => objeto.id === flecha?.destino)?.abierta).toBe(false);
    // Mientras lo que señala sigue ahí, no hay nada que romper.
    const enFuga = planosDe(programa('fuga')).flatMap(({ flechas }) => flechas);
    expect(enFuga.length).toBeGreaterThan(0);
    expect(enFuga.every(({ rotaDesde }) => rotaDesde === null)).toBe(true);
  });

  it('lo que se pierde se marca justo donde acaba quien guardaba su dirección', () => {
    const planos = planosDe(programa('fuga'));
    const barras = planos.at(-1)?.barras ?? [];
    const bloques = barras.filter(({ perdida }) => perdida !== null);
    const notas = barras.filter(({ objeto }) => objeto.tipo === 'int*');
    expect(bloques).toHaveLength(2);
    expect(bloques.map(({ perdida }) => perdida?.desde)).toEqual(notas.map(({ sitio }) => sitio.hasta));
    for (const { sitio, perdida } of bloques) expect(perdida?.hasta).toBe(sitio.hasta);
    expect(planos.at(-1)?.flechas).toEqual([]);
  });

  it('un faro va en el carril de su almacén, y el almacén solo es sitio', () => {
    const { barras } = planoEn(programa('solar'), 24);
    const [almacen] = barras;
    expect(almacen).toMatchObject({ vida: null, valores: [] });
    const faros = barras.filter(({ objeto }) => objeto.dentroDe !== null);
    expect(faros.map(({ carril }) => carril)).toEqual([almacen?.carril, almacen?.carril]);
    expect(faros.map(({ valores }) => valores.map(({ texto }) => texto))).toEqual([['1'], ['2']]);
  });

  it('dos ámbitos que coinciden van uno al lado del otro', () => {
    const { franjas, columnasDeFranjas } = planoEn(programa('fuga'), 0);
    expect(columnasDeFranjas).toBe(2);
    expect(new Set(franjas.map(({ columna }) => columna)).size).toBe(2);
  });

  it('las líneas en las que no pasa nada se distinguen', () => {
    expect(planoEn(programa('dos-llamadas'), 0).filas.map(({ clase }) => clase)).toEqual([
      'andamio',
      'vacia',
      ...Array<string>(5).fill('viva'),
      'vacia',
      ...Array<string>(4).fill('viva'),
    ]);
  });

  it('lo que falta por imprimir guarda su sitio', () => {
    const { salida } = planoEn(programa('dos-llamadas'), 7);
    expect(salida).toEqual([
      { texto: '1', impresa: true },
      { texto: '1', impresa: false },
    ]);
  });
});
