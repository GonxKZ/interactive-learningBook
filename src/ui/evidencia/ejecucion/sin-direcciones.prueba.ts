/**
 * Las ejecuciones en Python y en Java. El lenguaje no dice dónde está un objeto ni cuánto ocupa: la grabación lo deja en
 * `null`, y ni el dibujo ni la frase pueden hablar de bytes ni de direcciones.
 */
import { describe, expect, it } from 'vitest';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { Historia } from './cambios.ts';
import { contarPaso, explicarDato } from './contar.ts';
import { filasDe } from './filas.ts';
import { mesasDe } from './mesas.ts';
import { contenidoDeHoja } from './pintar.ts';
import { prepararEjecucion } from './preparar.ts';

const evidencia = abrirEvidencia();
async function abrir(id: string) {
  const ejecucion = await prepararEjecucion(evidencia, { id: `_modelos/${id}` });
  const historia = new Historia(ejecucion.instantes, ejecucion.fuentes);
  const pasos = ejecucion.instantes.slice(1).map((_, paso) => contarPaso(historia, paso));
  return { ...ejecucion, historia, pasos };
}

describe('un programa en Python', () => {
  it('cuenta qué nombre lleva a qué objeto', async () => {
    const { pasos } = await abrir('nombres-en-python');
    expect(pasos).toEqual([
      'Queda definida la clase `Cuenta`.',
      'Queda definida la función `apuntar`.',
      "Aparece el bloque 1, de tipo `Cuenta`. Empieza `Cuenta.__init__`: `self` apunta al bloque 1 y `titular` vale `'Ana'`.",
      "`titular` del bloque 1 empieza valiendo `'Ana'`.",
      '`Cuenta.__init__` termina y su hoja desaparece. Aparece el bloque 2, de tipo `list`. `ana` apunta al bloque 1. `apuntes` del bloque 1 apunta al bloque 2.',
      '`otra` apunta al bloque 1.',
      'Empieza `apuntar`: `cuenta` apunta al bloque 1 y `importe` vale `30`.',
      'La casilla `[0]` del bloque 2 empieza valiendo `30`.',
      '`apuntar` termina y su hoja desaparece.',
      'Escribe `[30]`.',
      '`ana` apuntaba al bloque 1 y ahora vale `None`.',
      '`otra` apuntaba al bloque 1 y ahora vale `None`. Se destruye el bloque 1. Se destruye el bloque 2.',
      'Escribe `fin`.',
    ]);
  });

  it('una lista vacía no se confunde con una dirección perdida', async () => {
    const { historia } = await abrir('nombres-en-python');
    expect(explicarDato(historia, 5, 'bloque-2/0')?.que).toBe(
      'El bloque 2 no guarda nada que se vea. Es un `list`.',
    );
  });
});

describe('lo que sale de una lista', () => {
  /** La misma grabación, con la lista `[30]` cambiada por esta entre el instante en que se imprime y el siguiente. */
  async function conLista(antes: readonly string[], despues: readonly string[]): Promise<string> {
    const { instantes, fuentes } = await abrir('nombres-en-python');
    const [instante] = instantes.slice(9);
    if (instante === undefined) throw new Error('La grabación es más corta');
    const con = (valores: readonly string[]) => ({
      ...instante,
      dinamica: instante.dinamica.map((bloque) =>
        bloque.id === 'bloque-2'
          ? {
              ...bloque,
              contenido: bloque.contenido.map((raiz) => ({
                ...raiz,
                partes: valores.map((valor, i) => ({
                  ...raiz,
                  id: `${raiz.id}[${i}]`,
                  nombre: `[${i}]`,
                  tipo: 'int',
                  valor,
                  partes: [],
                })),
              })),
            }
          : bloque,
      ),
    });
    return contarPaso(new Historia([con(antes), con(despues)], fuentes), 0);
  }

  it('se dice qué casilla desaparece, y si se queda vacía', async () => {
    expect(await conLista(['1', '2'], ['1'])).toBe('La casilla `[1]` del bloque 2 desaparece.');
    expect(await conLista(['1', '2'], ['2'])).toBe(
      'La casilla `[0]` del bloque 2 pasa de `1` a `2`. La casilla `[1]` del bloque 2 desaparece.',
    );
    expect(await conLista(['1', '2'], [])).toBe('El bloque 2 queda vacío.');
    expect(await conLista(['1', '2', '3', '4', '5'], ['1'])).toBe('Desaparecen 4 datos del bloque 2.');
  });
});

describe('un programa en Java', () => {
  it('una referencia que cambia de objeto se cuenta, aunque su dirección no se vea', async () => {
    const { pasos } = await abrir('referencias-en-java');
    expect(pasos).toContain('El bloque 2 pasa de `"hola"` a `"hola mundo"`.');
    expect(pasos.filter((paso) => paso.includes('`texto` apunta al bloque 3'))).toHaveLength(1);
  });
});

describe.each(['nombres-en-python', 'referencias-en-java'])('%s', (id) => {
  it('no habla nunca de bytes ni de direcciones', async () => {
    const { historia, instantes, letrasDeFrase, pasos } = await abrir(id);
    const NUNCA = /\bbytes?\b|dirección|``|\bnull\b/u;
    expect(pasos.filter((paso) => NUNCA.test(paso))).toEqual([]);
    for (const { disposicion } of mesasDe(historia, letrasDeFrase)) {
      for (const paso of instantes.keys()) {
        const memoria = historia.memoria(paso);
        for (const hoja of disposicion.escena(paso).hojas.values()) {
          expect(contenidoDeHoja(memoria, hoja).replaceAll(/<[^>]+>/gu, ' ')).not.toMatch(NUNCA);
        }
        for (const dato of memoria.fichas.keys()) {
          expect(explicarDato(historia, paso, dato)?.que).not.toMatch(NUNCA);
        }
      }
    }
  });
});

it('en una zona con datos medidos, el que no tiene sitio también se ve', () => {
  const suelto = {
    tipo: 'int',
    representacion: null,
    partes: [],
    apuntaA: null,
    estado: 'vivo',
  } as const;
  const filas = filasDe(
    [
      { ...suelto, id: 'a', nombre: 'a', valor: '1', desplazamiento: 0, bytes: 4 },
      { ...suelto, id: 'b', nombre: 'b', valor: '2', desplazamiento: null, bytes: null },
    ],
    { maximo: 8 },
  );
  expect(
    filas.flatMap((fila) => (fila.clase === 'datos' ? fila.piezas.map(({ nombre }) => nombre) : [])),
  ).toEqual(['a', 'b']);
});

describe('un vector que no cabe entero', () => {
  const casilla = (i: number) => ({
    id: `v[${i}]`,
    nombre: `[${i}]`,
    tipo: 'int',
    valor: String(i),
    representacion: `0${i}000000`,
    partes: [],
    apuntaA: null,
    estado: 'vivo' as const,
    desplazamiento: 4 * i,
    bytes: 4,
  });
  const vector = {
    ...casilla(0),
    id: 'v',
    nombre: 'v',
    tipo: 'int [8]',
    valor: '',
    bytes: 32,
    partes: Array.from({ length: 8 }, (_, i) => casilla(i)),
  };
  const seLee = (interes: string, recien: readonly string[], maximo = 3) =>
    filasDe([vector], { maximo, interes, recien: new Set(recien) }).map((fila) => {
      if (fila.clase === 'datos') return fila.piezas.map(({ nombre }) => nombre).join('');
      return fila.clase === 'resto' ? `${fila.cuantos} ${fila.lugar}` : fila.clase;
    });

  it('enseña los dos extremos cuando se intercambian, y dice cuántos quedan en medio', () => {
    expect(seLee('v[0]', ['v[0]', 'v[7]'])).toEqual(['[0][1]', '[2][3]', '2 entre', '[6][7]']);
    expect(seLee('v[0]', ['v[0]', 'v[7]'], 2)).toEqual(['[0][1]', '4 entre', '[6][7]']);
  });

  it('si lo escrito está junto, se ve lo de siempre: lo que hay alrededor', () => {
    expect(seLee('v[2]', ['v[2]', 'v[5]'])).toEqual(['[0][1]', '[2][3]', '[4][5]', '2 despues']);
    expect(seLee('v[7]', ['v[7]'])).toEqual(['2 antes', '[2][3]', '[4][5]', '[6][7]']);
  });

  it('si se ha escrito en más filas de las que caben, se ve lo que rodea al primero', () => {
    expect(seLee('v[0]', ['v[0]', 'v[7]'], 1)).toEqual(['[0][1]', '6 despues']);
  });
});
