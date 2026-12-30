import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { caminoHasta, enTrozos, nodoEn, oficiosDe } from './clave.ts';
import { PROBLEMAS, SIMBOLOS } from './estado.ts';
import { CLAVE, LINEAS, OFICIOS, SE_ESCRIBE } from './oficios.ts';
import type { Linea } from './oficios.ts';
import { esOficio } from './textos.ts';

const CARPETA = 'ejemplos/simbolos-y-contexto/nodos-del-atlas';
const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync(`${CARPETA}/resultados.json`, 'utf8')));
/** Los nodos que ve Clang en cada espacio de nombres del ejemplo. */
const nodos = new Map(
  (pasos.find(({ id }) => id === 'nodos')?.salida ?? '')
    .trimEnd()
    .split('\n')
    .map((renglon) => {
      const [nombre = '', suyos = ''] = renglon.split(':');
      return [nombre, suyos.trim().split(' ')] as const;
    }),
);
/** Lo que hay detrás de la flecha en cada espacio de nombres. */
const lineas = new Map(
  readFileSync(`${CARPETA}/lineas.cpp`, 'utf8')
    .split(/^namespace (?=[a-z]+_[a-z_]+ \{$)/mu)
    .slice(1)
    .map((trozo) => {
      const nombre = /^\w+/u.exec(trozo)?.[0] ?? '';
      return [nombre, /\/\* → \*\/ (.*)/u.exec(trozo)?.[1] ?? ''] as const;
    }),
);

const suyos = Object.entries(OFICIOS);

describe('cada oficio', () => {
  it('tiene en el ejemplo su línea, que compila con los dos', () => {
    expect(
      suyos.filter(([id, { codigo }]) => !(lineas.get(id) ?? '').startsWith(codigo)).map(([id]) => id),
    ).toEqual([]);
    expect(pasos.find(({ id }) => id === 'gcc')?.salida.trim()).toBe('compilan');
  });

  it('es para Clang el nodo que se dice', () => {
    expect(suyos.filter(([id, { nodo }]) => !(nodos.get(id) ?? []).includes(nodo)).map(([id]) => id)).toEqual(
      [],
    );
  });

  it('sale contestando, y en su línea se ve en qué hay que fijarse', () => {
    const salen = SIMBOLOS.flatMap(oficiosDe);
    expect(salen.toSorted()).toEqual(suyos.map(([id]) => id).toSorted());
    for (const simbolo of SIMBOLOS) {
      for (const oficio of oficiosDe(simbolo)) {
        const camino = caminoHasta(oficio, CLAVE[simbolo]) ?? [];
        expect(nodoEn({ simbolo, camino })).toBe(oficio);
        // Una pista por pregunta, para saber dónde mirar en cada una.
        expect([oficio, OFICIOS[oficio].pistas.length]).toEqual([oficio, camino.length]);
      }
    }
  });
});

describe('las líneas que se dan', () => {
  it('compilan, y Clang ve en ellas lo que se busca', () => {
    expect(lineas.get('problema_asteriscos')).toBe(`${LINEAS['primer-asterisco'].codigo};`);
    expect(LINEAS['segundo-asterisco'].codigo).toBe(LINEAS['primer-asterisco'].codigo);
    expect(nodos.get('problema_asteriscos')).toEqual(
      expect.arrayContaining(['BinaryOperator', 'UnaryOperator']),
    );
    expect(lineas.get('problema_vacia')).toBe(LINEAS.vacia.codigo);
    expect(nodos.get('problema_vacia')).toEqual(['FunctionDecl']);
    expect(lineas.get('problema_tres')).toBe(LINEAS.tres.codigo);
    expect(nodos.get('problema_tres')).toContain('VarDecl');
  });
});

describe('los trozos de una línea', () => {
  const senalado = (linea: Linea): string =>
    enTrozos(linea)
      .map(({ texto, esSimbolo, pista }) =>
        esSimbolo ? `«${texto}»` : pista === null ? texto : `${pista + 1}(${texto})`,
      )
      .join('');

  it('dicen cuál es el símbolo y dónde hay que mirar', () => {
    expect(senalado(OFICIOS.asterisco_puntero)).toBe('1(int)«*» p;');
    expect(senalado(OFICIOS.parentesis_decltype)).toBe('1(decltype()«(»a«)») alias = a;');
    expect(senalado(OFICIOS.flecha_retorno)).toBe('2(auto) media1((int a, int b)) «->» double;');
    expect(senalado(LINEAS['segundo-asterisco'])).toBe('n 1(*) «*»2(p)');
    expect(senalado(LINEAS.vacia)).toBe('std::string 1(vacia)«()»;');
  });

  it('juntos son la línea entera, en todas', () => {
    for (const linea of [...Object.values(OFICIOS), ...PROBLEMAS.map((cual) => LINEAS[cual])]) {
      const trozos = enTrozos(linea);
      expect(trozos.map(({ texto }) => texto).join('')).toBe(linea.codigo);
      const simbolos = trozos.filter(({ esSimbolo }) => esSimbolo).map(({ texto }) => texto);
      expect(simbolos.join('')).toBe(linea.simbolo.join(''));
      // Lo que hay que mirar se señala, si no es el propio símbolo o que no haya nada.
      linea.pistas.forEach((pista, i) => {
        const deMas =
          pista === '' || linea.simbolo.join('').includes(pista) || linea.pistas.indexOf(pista) < i;
        const vista = trozos.some((trozo) => trozo.pista === i);
        expect([linea.codigo, pista, deMas || vista]).toEqual([linea.codigo, pista, true]);
      });
    }
  });

  it('el símbolo es el de su familia', () => {
    for (const simbolo of SIMBOLOS) {
      const letras = SE_ESCRIBE[simbolo].replace(' ', '');
      for (const oficio of oficiosDe(simbolo)) {
        const escrito = OFICIOS[oficio].simbolo.join('');
        // El de desplazar son dos `>`, y el de los atributos, dos corchetes.
        expect(Array.from(escrito).every((letra) => letras.includes(letra))).toBe(true);
        expect(esOficio(oficio)).toBe(true);
      }
    }
  });
});
