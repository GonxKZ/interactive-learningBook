/** La historia de `relajado.py`, la tabla de `quorum.py` y lo que dice la solución del ejercicio. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  alEmpezar,
  cambiar,
  devolver,
  escribir,
  leer,
  MAQUINAS,
} from '#dominio/instrumentos/ins-quorum-de-dynamo/almacen.ts';
import type { Id, Maquina, Reglas } from '#dominio/instrumentos/ins-quorum-de-dynamo/almacen.ts';

const RESULTADOS = readFileSync('ejemplos/repartir-datos/copias/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);
const CAPITULO = readFileSync('contenido/v7/repartir-datos.mdx', 'utf8');
const DOS: Reglas = { relajado: true, w: 2, r: 2 };
const ESTRICTO: Reglas = { ...DOS, relajado: false };
const cambiando = (maquinas: readonly Maquina[], ...cuales: readonly Id[]): readonly Maquina[] =>
  cuales.reduce(cambiar, maquinas);
const enPalabras = (libros: number): string => ['nada', 'un libro', 'dos libros'][libros] ?? '';

describe('la historia de `relajado.py`', () => {
  const sinDos = cambiando(alEmpezar, 'a', 'b');
  it('sin relajar no se puede, y relajado se escribe donde dice', () => {
    expect(RESULTADOS).toContain('sin relajar:  no se puede');
    expect(escribir(sinDos, 2, ESTRICTO).hecha).toBe(false);
    const [, donde] = /relajado: +escrito en \[([A-F, ]+)\]/u.exec(RESULTADOS) ?? [];
    expect(
      escribir(sinDos, 2, DOS)
        .en.map(({ id }) => id.toUpperCase())
        .join(', '),
    ).toBe(donde);
  });
  it('se lee lo viejo, y lo nuevo cuando devuelven lo suyo', () => {
    const vuelven = cambiando(escribir(sinDos, 2, DOS).maquinas, 'a', 'b', 'c');
    const [, antes] = /y cae C, se lee: +([\p{L} ]+)/u.exec(RESULTADOS) ?? [];
    const [, despues] = /D y E devuelven lo suyo: +([\p{L} ]+)/u.exec(RESULTADOS) ?? [];
    expect(enPalabras(leer(vuelven, DOS).ve)).toBe(antes);
    expect(enPalabras(leer(devolver(vuelven), DOS).ve)).toBe(despues);
  });
});

/** Todas las maneras de tener apagadas algunas de las seis. */
const APAGONES: readonly (readonly Id[])[] = Array.from({ length: 2 ** MAQUINAS.length }, (_, cuales) =>
  MAQUINAS.filter((_id, i) => (cuales >> i) % 2 === 1),
);
/** ¿Hay algún par de apagones con los que una lectura no vea una escritura terminada? */
function sePuedeNoVer(reglas: Reglas): boolean {
  return APAGONES.some((alEscribir) => {
    const { hecha, maquinas } = escribir(cambiando(alEmpezar, ...alEscribir), 2, reglas);
    return (
      hecha &&
      APAGONES.some((alLeer) => {
        const otra = maquinas.map((una) => ({ ...una, viva: !alLeer.includes(una.id) }));
        const lectura = leer(otra, reglas);
        return lectura.hecha && lectura.ve < 2;
      })
    );
  });
}

describe('el ejercicio', () => {
  it('con el quórum relajado se consigue, también con W = 3, y sin relajar no', () => {
    expect(CAPITULO).toContain('Sin relajar no se puede.');
    expect(CAPITULO).toContain('Con W = 3 pasa lo mismo que antes si el quórum es relajado');
    expect(sePuedeNoVer(DOS)).toBe(true);
    expect(sePuedeNoVer({ ...DOS, w: 3 })).toBe(true);
    expect(sePuedeNoVer(ESTRICTO)).toBe(false);
    expect(sePuedeNoVer({ ...ESTRICTO, w: 3 })).toBe(false);
  });
  it('sin relajar, se puede no ver justo cuando la tabla de `quorum.py` no llega al 100 %', () => {
    const filas = [...RESULTADOS.matchAll(/^3 {2}(\d) {2}(\d) +(\d+) %/gmu)];
    expect(filas).toHaveLength(5);
    for (const [, w, r, ven] of filas)
      expect(sePuedeNoVer({ relajado: false, w: Number(w), r: Number(r) }), `${w}, ${r}`).toBe(ven !== '100');
  });
});
