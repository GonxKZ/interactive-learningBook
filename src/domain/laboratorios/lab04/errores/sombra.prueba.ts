/** Los números de estas pruebas salen de ejecutar los mismos programas con GCC 15 y `-fsanitize=address`. */
import { describe, expect, it } from 'vitest';
import type { Instruccion } from './programa.ts';
import {
  buscarFugas,
  direccionDe,
  direccionDeSombra,
  ejecutarConSombra,
  sePuede,
  sombraDe,
  sombraVacia,
  zonaRojaDe,
} from './sombra.ts';
import type { EstadoDeSombra } from './sombra.ts';
import type { Resultado } from './hechos.ts';

type Sencilla = Exclude<Instruccion, { tipo: 'tomar' | 'soltar' }>;
const pide = (variable: string, bytes: number): Sencilla => ({ tipo: 'pedir', variable, bytes });
const libera = (variable: string): Sencilla => ({ tipo: 'liberar', variable });

function seguir(programa: readonly Sencilla[], cuarentena = true): Resultado<EstadoDeSombra> {
  let resultado: Resultado<EstadoDeSombra> = {
    estado: sombraVacia(cuarentena),
    hechos: [],
    final: { clase: 'sigue' },
  };
  programa.forEach((instruccion, lugar) => {
    resultado = ejecutarConSombra(resultado.estado, instruccion, { bloque: `n${lugar + 1}`, propio: null });
  });
  return resultado;
}
/** Los bytes de sombra desde 16 antes del bloque hasta 16 después, como los imprime el intérprete. */
function sombraDelPrimero(bytes: number): string {
  const { estado } = seguir([pide('a', bytes)]);
  const base = estado.variables['a'] ?? 0;
  return Array.from({ length: Math.ceil(bytes / 8) + 4 }, (_, lugar) =>
    sombraDe(estado, base + (lugar - 2) * 8)
      .toString(16)
      .padStart(2, '0'),
  ).join('');
}

describe('la sombra', () => {
  it.each([
    [1, 'fafa01fafa'],
    [8, 'fafa00fafa'],
    [10, 'fafa0002fafa'],
    [13, 'fafa0005fafa'],
    [40, 'fafa0000000000fafa'],
    [49, 'fafa00000000000001fafa'],
  ])('de un bloque de %i bytes', (bytes, sombra) => {
    expect(sombraDelPrimero(bytes)).toBe(sombra);
  });

  it('está en (dirección >> 3) + 0x7fff8000', () => {
    expect(direccionDeSombra(0x5020_0000_0010)).toBe(0xa04_7fff_8002);
  });

  it('la zona de delante es de 16 bytes hasta 48 y de 32 a partir de ahí', () => {
    expect([1, 48, 49, 96].map(zonaRojaDe)).toEqual([16, 16, 32, 32]);
  });

  it('los trozos de una clase van seguidos y cada clase tiene su región', () => {
    const { estado } = seguir([pide('a', 10), pide('b', 10), pide('c', 40), pide('d', 48), pide('e', 96)]);
    const { a = 0, b = 0, c = 0, d = 0, e = 0 } = estado.variables;
    expect(b - a).toBe(32);
    expect(d - c).toBe(64);
    expect(c - a).toBe(2 * 0x10_0000_0000);
    expect(e - c).toBe(4 * 0x10_0000_0000 + 16);
  });

  it('deja tocar un entero solo si cabe entero', () => {
    const { estado } = seguir([pide('a', 13)]);
    const base = estado.variables['a'] ?? 0;
    expect([8, 12, 13].map((desde) => sePuede(estado, base + desde, 1))).toEqual([true, true, false]);
    expect([8, 10, 12].map((desde) => sePuede(estado, base + desde, 2))).toEqual([true, true, false]);
    expect([4, 8, 12].map((desde) => sePuede(estado, base + desde, 4))).toEqual([true, true, false]);
  });
});

describe('lo que contesta AddressSanitizer', () => {
  const lee = (variable: string, desde: number, ancho: 1 | 2 | 4 = 1): Sencilla => ({
    tipo: 'leer',
    variable,
    desde,
    ancho,
  });
  const base = seguir([pide('a', 13)]).estado.variables['a'] ?? 0;

  it('dice zona roja también cuando el error cae en el grupo a medias', () => {
    expect(seguir([pide('a', 13), lee('a', 13)]).final).toEqual({
      clase: 'avisa',
      aviso: { por: 'zona-roja', direccion: base + 13, sombra: 0xfa },
    });
    expect(seguir([pide('a', 13), lee('a', -8, 4)]).final).toMatchObject({
      aviso: { por: 'zona-roja', direccion: base - 8 },
    });
  });

  it('`strcpy` para en el primer byte prohibido y no copia nada', () => {
    const { final, estado } = seguir([
      pide('a', 13),
      { tipo: 'texto', variable: 'a', texto: 'catorce bytes!' },
    ]);
    expect(final).toMatchObject({ aviso: { por: 'zona-roja', direccion: base + 13 } });
    expect(estado.bloques[0]?.memoria[0]).toBe(0xbe);
    expect(seguir([pide('a', 13), { tipo: 'texto', variable: 'a', texto: 'trece bytes.' }]).final.clase).toBe(
      'sigue',
    );
  });

  it('un puntero necesita sus ocho bytes', () => {
    const guarda = (desde: number): Sencilla => ({ tipo: 'enlazar', en: 'a', desde, variable: 'a' });
    expect(seguir([pide('a', 13), guarda(0)]).final.clase).toBe('sigue');
    expect(seguir([pide('a', 13), guarda(8)]).final).toMatchObject({ aviso: { por: 'zona-roja' } });
  });

  it('en cuarentena se ve quién estuvo; sin ella, el sitio deja de ser de nadie', () => {
    const usoTrasLiberar = [pide('a', 13), libera('a'), lee('a', 0)];
    expect(seguir(usoTrasLiberar).final).toMatchObject({ aviso: { por: 'liberada', sombra: 0xfd } });
    expect(seguir(usoTrasLiberar, false).final).toMatchObject({ aviso: { por: 'zona-roja', sombra: 0xfa } });
    const doble = [pide('a', 13), libera('a'), libera('a')];
    expect(seguir(doble).final).toMatchObject({ aviso: { por: 'doble-liberacion' } });
    expect(seguir(doble, false).final).toMatchObject({ aviso: { por: 'libera-lo-que-no-es' } });
  });

  it('sin cuarentena, el último liberado es el primero que sale', () => {
    const programa = [pide('a', 16), pide('b', 16), libera('a'), libera('b'), pide('c', 16), pide('d', 16)];
    const { variables, bloques } = seguir(programa, false).estado;
    expect([variables['c'], variables['d']]).toEqual([variables['b'], variables['a']]);
    expect(bloques.map(({ bloque }) => bloque)).toEqual(['n5', 'n6']);
    const conElla = seguir(programa).estado;
    expect(new Set(Object.values(conElla.variables)).size).toBe(4);
  });

  it('una lectura de memoria recién pedida encuentra el relleno', () => {
    expect(seguir([pide('a', 13), lee('a', 0, 4)]).hechos).toMatchObject([
      { tipo: 'lee', valor: 0xbebe_bebe },
    ]);
  });
});

describe('LeakSanitizer', () => {
  const guarda = (en: string, desde: number, variable: string): Sencilla => ({
    tipo: 'enlazar',
    en,
    desde,
    variable,
  });
  const olvida = (variable: string): Sencilla => ({ tipo: 'olvidar', variable });
  const fugas = (...programa: readonly Sencilla[]): ReturnType<typeof buscarFugas> =>
    buscarFugas(seguir(programa).estado);

  it('distingue la que no tiene dueño de la que cuelga de otra', () => {
    const cadena = [pide('a', 16), pide('b', 16), guarda('a', 0, 'b'), olvida('b')];
    expect(fugas(...cadena)).toBeNull();
    expect(fugas(...cadena, olvida('a'))).toEqual({ por: 'fugas', directas: ['n1'], indirectas: ['n2'] });
  });

  it('en un ciclo todas son indirectas', () => {
    const ciclo = [
      pide('a', 16),
      pide('b', 16),
      guarda('a', 0, 'b'),
      guarda('b', 8, 'a'),
      olvida('a'),
      olvida('b'),
    ];
    expect(fugas(...ciclo)).toEqual({ por: 'fugas', directas: [], indirectas: ['n1', 'n2'] });
  });

  it('apuntarse a sí mismo no cuenta como dueño', () => {
    expect(fugas(pide('a', 16), guarda('a', 0, 'a'), olvida('a'))).toEqual({
      por: 'fugas',
      directas: ['n1'],
      indirectas: [],
    });
  });

  it('un puntero desalineado o hacia algo liberado no sujeta nada', () => {
    expect(fugas(pide('a', 16), pide('b', 16), libera('a'), olvida('b'))).toMatchObject({ directas: ['n2'] });
  });

  it('un puntero al interior del bloque también lo alcanza', () => {
    const { estado } = seguir([pide('a', 16), pide('b', 16), guarda('a', 0, 'b'), olvida('b')]);
    const [primero, segundo] = estado.bloques;
    const corrido = {
      ...estado,
      bloques: estado.bloques.map((uno) =>
        uno === primero && segundo !== undefined
          ? { ...uno, memoria: uno.memoria.with(0, (direccionDe(segundo) + 15) % 256) }
          : uno,
      ),
    };
    expect(buscarFugas(corrido)).toBeNull();
  });
});
