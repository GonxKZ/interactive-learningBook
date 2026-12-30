/**
 * Que cada método haga en la lámina lo que hace en `ejemplos/analisis-sintactico/de-l`: las mismas llamadas, las mismas
 * comparaciones, los mismos apuntes y el mismo árbol. Y que cada cuenta dé lo que pone en los nodos.
 */
import { readFileSync } from 'node:fs';
import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it, test } from 'vitest';
import {
  ARBOLES,
  CAMBIADAS,
  FUNCIONES,
  LINEAS,
  NODOS,
  nodosDe,
  PASOS,
} from '../../contenido/laminas/lam-un-arbol-tres-metodos/casos.ts';
import type { Arbol, Fila, Linea, Nodo } from '../../contenido/laminas/lam-un-arbol-tres-metodos/casos.ts';
import lamina from '../../contenido/laminas/lam-un-arbol-tres-metodos/lamina.ts';
import { RELATOS } from '../../contenido/laminas/lam-un-arbol-tres-metodos/relatos.ts';
import grabado from '../../ejemplos/analisis-sintactico/de-l/resultados.json' with { type: 'json' };

const loQueDijo = (cual: string): string => {
  const paso = grabado.pasos.find(({ id }) => id === cual);
  if (paso === undefined) throw new Error(`No se grabó el paso ${cual}`);
  return paso.salida;
};
const pasos = Object.entries(PASOS).flatMap(([caso, estados]) =>
  estados.map((estado, i) => ({ cual: `${caso} ${String(i + 1)}`, estado })),
);
const { velocidad, cambiada, floja, nombre, restas, derecha, parentesis, signo, sinLado, sinSigno } = LINEAS;

describe('por niveles', () => {
  /** Los renglones de una lectura. Cada escalón va sangrado dos espacios más que el de encima. */
  const renglonesDe = (paso: string, cual = 0): readonly string[] => {
    const lecturas = loQueDijo(paso).split(/\n\nllamadas: \d+\n/u);
    return lecturas[cual]?.split('\n') ?? [];
  };
  const grabadas: readonly [string, Linea, string, number][] = [
    ['la línea', velocidad, 'por-niveles', 0],
    ['una `p` sola', nombre, 'otras-por-niveles', 0],
    ['dos restas', restas, 'otras-por-niveles', 1],
    ['con paréntesis', parentesis, 'otras-por-niveles', 2],
    ['dos menos', signo, 'otras-por-niveles', 3],
    ['con dos escalones cambiados', cambiada, 'escalones-cambiados', 0],
  ];

  test.each(grabadas)('%s se lee con las llamadas grabadas', (_, { llamadas }, paso, cual) => {
    const renglones = renglonesDe(paso, cual);
    expect(llamadas).toBe(renglones.map((uno) => String(uno.search(/\S/u) / 2)).join(''));
    const orden = paso === 'escalones-cambiados' ? CAMBIADAS : FUNCIONES;
    expect(renglones.map((uno) => uno.trim().split(' ')[0])).toEqual(
      Array.from(llamadas, (escalon) => orden[Number(escalon)]),
    );
  });

  it('en las dos mal escritas se hacen las mismas llamadas', () => {
    const cuantas = Array.from(loQueDijo('mal-escritas').matchAll(/\((\d+) llamadas\)/gu), ([, n]) =>
      Number(n),
    );
    expect(cuantas).toEqual([sinLado.llamadas.length, sinSigno.llamadas.length]);
  });

  /** Las llamadas que siguen abiertas al hacer la última, de fuera adentro. */
  const cadena = (llamadas: string): readonly number[] => {
    const pila: number[] = [];
    Array.from(llamadas, Number).forEach((escalon, i) => {
      const suyo = (cual: number | undefined): number => Number(llamadas.charAt(cual ?? 0));
      // Un 0 que no es el primero viene de un paréntesis, y lo pide `primario`. Y al ver un menos, `unario` se llama a sí misma.
      const dentro = escalon === 0 || suyo(i - 1) === escalon;
      while (!dentro && pila.length > 0 && suyo(pila.at(-1)) >= escalon) pila.pop();
      pila.push(i);
    });
    return pila;
  };
  // Al cerrarse el paréntesis se vuelve a las de fuera, y eso no se ve en los escalones.
  const conAbiertas = pasos.filter(
    ({ cual, estado }) => estado.abiertas.length > 0 && cual !== 'con-parentesis 3',
  );
  test.each(conAbiertas)('en $cual siguen a medias las que tienen que seguir', ({ estado }) => {
    const { linea, llamadas, abiertas, decide, cambiadas } = estado;
    expect(abiertas).toEqual(cadena(linea.llamadas.slice(0, llamadas)).slice(0, abiertas.length));
    const orden = cambiadas === true ? CAMBIADAS : FUNCIONES;
    if (decide !== undefined) expect(decide).toBe(orden[Number(linea.llamadas.charAt(abiertas.at(-1) ?? 0))]);
  });
});

interface Manera {
  readonly tabla: Readonly<Record<string, number>>;
  readonly pide: (atrae: number) => number;
  readonly entra: (atrae: number, minimo: number) => boolean;
}
const TABLA = { '+': 60, '-': 60, '++': 60, '*': 70, '/': 70, '%': 70 };
const DE_L: Manera = {
  tabla: TABLA,
  pide: (atrae) => atrae + 1,
  entra: (atrae, minimo) => atrae >= minimo,
};
/** El método de Pratt con unas fichas sin paréntesis: un valor, un operador, un valor… */
function conFuerzas(fichas: readonly string[], { tabla, pide, entra }: Manera) {
  const filas: Fila[] = [];
  let i = 0;
  const lee = (minimo: number): string => {
    filas.push({ pide: minimo });
    let izquierda = fichas[i] ?? '';
    i += 1;
    for (;;) {
      const suyo = fichas[i] ?? '';
      const atrae = tabla[suyo];
      if (atrae === undefined) return izquierda;
      filas.push({ signo: suyo, atrae, contra: minimo });
      if (!entra(atrae, minimo)) return izquierda;
      i += 1;
      izquierda = `(${izquierda} ${suyo} ${lee(pide(atrae))})`;
    }
  };
  return { agrupado: lee(0), filas };
}

describe('con fuerzas', () => {
  const filasDe = (texto: string): readonly Fila[] =>
    texto.split('\n').flatMap((renglon): readonly Fila[] => {
      const pide = /^ *expresion\((\d+)\)$/u.exec(renglon)?.[1];
      if (pide !== undefined) return [{ pide: Number(pide) }];
      const [, suyo, atrae, contra] = /^ *(\S+) {3}(\d+) [≥<] (\d+),/u.exec(renglon) ?? [];
      return suyo === undefined ? [] : [{ signo: suyo, atrae: Number(atrae), contra: Number(contra) }];
    });
  const otras = loQueDijo('otras-con-fuerzas').split(/^(?=expresion\(0\)$)/mu);
  const grabadas: readonly [string, Linea, string][] = [
    ['la línea', velocidad, loQueDijo('pratt-lamina')],
    ...[nombre, restas, parentesis, signo].map((linea, i): [string, Linea, string] => [
      linea.texto,
      linea,
      otras[i] ?? '',
    ]),
  ];

  test.each(grabadas)('%s se lee con las llamadas y las comparaciones grabadas', (_, { fuerzas }, texto) => {
    expect(fuerzas).toEqual(filasDe(texto));
  });

  it('las que se hacen con otra tabla son las que tocan', () => {
    const fichas = ['p.vy', '-', 'G', '*', 'dt'];
    const tres = ['a', '-', 'b', '-', 'c'];
    expect(conFuerzas(fichas, DE_L)).toEqual({ agrupado: '(p.vy - (G * dt))', filas: velocidad.fuerzas });
    const conCincuenta = conFuerzas(fichas, { ...DE_L, tabla: { ...TABLA, '*': 50 } });
    expect(conCincuenta).toEqual({ agrupado: '((p.vy - G) * dt)', filas: floja.fuerzas });
    const sinElUno = conFuerzas(tres, { ...DE_L, pide: (atrae) => atrae });
    expect(sinElUno).toEqual({ agrupado: '(a - (b - c))', filas: derecha.fuerzas });
    // En las mal escritas, hasta donde se para.
    expect(sinSigno.fuerzas).toEqual(conFuerzas(['p.vy', '-', 'G', 'dt'], DE_L).filas);
    expect(sinLado.fuerzas).toEqual(velocidad.fuerzas.slice(0, 3));
  });

  const cadenas = fc
    .array(fc.constantFrom('+', '-', '++', '*', '/', '%'), { maxLength: 12 })
    .map((signos) => ['v', ...signos.flatMap((uno, i) => [uno, `v${String(i)}`])]);
  conPropiedades.prop([cadenas, fc.integer({ min: 1, max: 10 })])(
    'pedir cualquier número entre el 60 y el 70 agrupa igual que pedir 61',
    (fichas, uno) => {
      const conOtro = conFuerzas(fichas, { ...DE_L, pide: (atrae) => atrae + uno });
      expect(conOtro.agrupado).toBe(conFuerzas(fichas, DE_L).agrupado);
    },
  );
  conPropiedades.prop([cadenas])('como lo compara Pratt, pidiendo 60, también', (fichas) => {
    const deEl: Manera = { tabla: TABLA, pide: (atrae) => atrae, entra: (atrae, minimo) => atrae > minimo };
    expect(conFuerzas(fichas, deEl).agrupado).toBe(conFuerzas(fichas, DE_L).agrupado);
  });
});

describe('con la PEG', () => {
  const NOMBRE = 9;
  const CASILLA = 3;
  const apuntesDe = (tabla = ''): readonly string[] =>
    tabla.split('\n').flatMap((renglon) => {
      const regla = renglon.slice(0, NOMBRE).trim();
      if (regla !== 'suma' && regla !== 'producto') return [];
      const casillas = Array.from({ length: Math.ceil((renglon.length - NOMBRE) / CASILLA) }, (_, i) =>
        renglon.slice(NOMBRE + i * CASILLA, NOMBRE + (i + 1) * CASILLA).trim(),
      );
      return casillas.flatMap((hasta, i) => (hasta === '' ? [] : [`${regla} ${String(i)} ${hasta}`]));
    });
  const otras = loQueDijo('otras-con-apuntes').split(/^llamadas: \d+$/mu);
  const grabadas: readonly [string, Linea, string | undefined][] = [
    [velocidad.texto, velocidad, loQueDijo('apuntes')],
    ...[nombre, restas, parentesis, signo, sinLado, sinSigno].map(
      (linea, i): [string, Linea, string | undefined] => [linea.texto, linea, otras[i]],
    ),
  ];
  test.each(grabadas)('en «%s» quedan los apuntes grabados', (_, { apuntes }, tabla) => {
    const suyos = apuntes.map(
      ({ regla, desde, hasta }) => `${regla} ${String(desde)} ${String(hasta ?? '-')}`,
    );
    expect(suyos.toSorted()).toEqual([...apuntesDe(tabla)].sort());
  });
});

describe('los árboles', () => {
  /** Como lo escribe el ejemplo, con unos paréntesis por operación. */
  const agrupa = ({ id, hijos }: Arbol): string => {
    const [uno, otro] = hijos.map(agrupa);
    const [rotulo] = NODOS[id];
    if (uno === undefined) return rotulo;
    if (otro === undefined) return id === 'campo' ? `${uno}${rotulo}` : `(${rotulo}${uno})`;
    return `(${uno} ${rotulo} ${otro})`;
  };
  const agrupados = (paso: string): readonly string[] =>
    Array.from(loQueDijo(paso).matchAll(/ se agrupa como {3}(.+)$/gmu), ([, suyo = '']) => suyo);

  it('son los que salen del ejemplo', () => {
    const { bueno, alReves, porLaIzquierda, porLaDerecha, conSigno, soloElCampo, sinDt } = ARBOLES;
    expect(agrupados('pratt-lamina')).toEqual([agrupa(bueno)]);
    expect(agrupados('otras-con-fuerzas')).toEqual(
      [ARBOLES.nombre, porLaIzquierda, alReves, conSigno].map(agrupa),
    );
    expect(agrupados('derecha')).toEqual([agrupa(porLaDerecha)]);
    expect(agrupados('menos-fuerza')).toEqual([agrupa(alReves)]);
    expect(loQueDijo('escalones-cambiados')).toContain(`por niveles  ${agrupa(alReves)} (17 llamadas)`);
    // Lo que la PEG da por bueno en las mal escritas.
    const [hastaDonde = 0, yEnLaOtra = 0] = Array.from(
      loQueDijo('mal-escritas').matchAll(/con la PEG +lee (\d+) de/gu),
      ([, n]) => Number(n),
    );
    expect(sinLado.texto.slice(0, hastaDonde).trim()).toBe(agrupa(soloElCampo));
    expect(`(${sinSigno.texto.slice(0, yEnLaOtra).trim()})`).toBe(agrupa(sinDt));
  });

  test.each(pasos)('en $cual, un nodo no se hace antes que sus hijos', ({ estado }) => {
    if (estado.arbol === undefined) return;
    const mira = ({ id, hijos }: Arbol): void => {
      if (estado.hechos.includes(id))
        for (const hijo of hijos) expect(estado.hechos, `falta debajo de ${id}`).toContain(hijo.id);
      hijos.forEach(mira);
    };
    mira(estado.arbol);
    for (const id of estado.hechos) expect(nodosDe(estado.arbol)).toContain(id);
  });

  const HACE: Readonly<Partial<Record<Nodo, (uno: number, otro: number) => number>>> = {
    resta: (uno, otro) => uno - otro,
    otra: (uno, otro) => uno - otro,
    producto: (uno, otro) => uno * otro,
    signo: (uno) => -uno,
  };
  const cuentas = pasos.filter(({ estado }) => estado.valores !== undefined);
  test.each(cuentas)('en $cual, cada nodo tiene lo que da su cuenta', ({ estado }) => {
    const { arbol, valores = {} } = estado;
    const numero = (id: Nodo): number => Number(valores[id]?.replace('−', '-').replace(',', '.'));
    const mira = ({ id, hijos }: Arbol): void => {
      const hace = HACE[id];
      const [uno, otro] = hijos;
      if (valores[id] !== undefined && hace !== undefined && uno !== undefined)
        expect(numero(id), id).toBeCloseTo(hace(numero(uno.id), otro === undefined ? 0 : numero(otro.id)));
      hijos.forEach(mira);
    };
    if (arbol !== undefined) mira(arbol);
  });
});

describe('lo que se cuenta', () => {
  const leido = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');
  const enElPaso = (caso: string, i: number): string =>
    lamina.recorridos.find(({ id }) => id === caso)?.pasos[i]?.texto ?? '';
  const delEjemplo = (archivo: string): string =>
    readFileSync(new URL(`../../ejemplos/analisis-sintactico/de-l/${archivo}`, import.meta.url), 'utf8');

  it('los errores son los del ejemplo, en su columna', () => {
    const dichos = Array.from(
      loQueDijo('mal-escritas').matchAll(/columna (\d+): (.+?)(?: \(|$)/gmu),
      ([, columna = '', suyo = '']) => ({ columna, suyo: suyo.replaceAll(/[«»]/gu, '') }),
    );
    // Los dos primeros métodos dicen lo mismo.
    expect(dichos[0]).toEqual(dichos[1]);
    expect(dichos[2]).toEqual(dichos[3]);
    const avisos = pasos.flatMap(({ estado: { dice } }) => (dice === undefined ? [] : [dice]));
    expect(avisos.map((dice) => dice.toLowerCase().replace(/\.$/u, ''))).toEqual([
      dichos[0]?.suyo,
      dichos[2]?.suyo,
    ]);
    expect(dichos[0]?.columna).toBe('8');
    expect(enElPaso('falta-un-lado', 2)).toContain('en la columna 8 falta una expresión y hay un `*`');
  });

  it('los números de la escalera', () => {
    const renglones = loQueDijo('por-niveles').split('\n\n')[0]?.split('\n') ?? [];
    const de = (ficha: string): number => renglones.filter((uno) => uno.endsWith(` ${ficha}`)).length;
    expect([de('p'), de('G'), de('dt'), renglones.length]).toEqual([10, 4, 3, 17]);
    expect(leido('niveles')).toContain(
      'Para la `G` hacen falta cuatro, de `producto` a `primario`, y para `dt`, tres.',
    );
    expect(loQueDijo('muy-hondo')).toMatch(
      /^63 paréntesis: 640 llamadas a la vez\n10000 .+ stack size exceeded$/mu,
    );
    expect(leido('niveles')).toContain('que aquí serían 640 llamadas a la vez');
  });

  it('las cuentas del mismo escalón', () => {
    const conLasDos = loQueDijo('mismo-escalon');
    for (const suyo of ['((10 - 2) + 5)', '((12 / 2) * 3)', '((p.vy - (G * dt)) - 1)'])
      expect(conLasDos).toContain(`por niveles  ${suyo} (`);
    // Con unos paréntesis de más sale el árbol de siempre.
    expect(conLasDos.split('(p.vy) - G * dt\n')[1]).toContain('por niveles  (p.vy - (G * dt)) (');
    expect(leido('llamada-suma')).toContain('`10 - 2 + 5` es 13');
    expect(leido('llamada-producto')).toContain('`12 / 2 * 3` da 18');
  });

  it('la tabla de L', () => {
    const tabla = delEjemplo('expresiones.ts');
    for (const renglon of ["[10, 'izquierda', ['o']]", "[60, 'izquierda', ['+', '-', '++']]", "['-', 80]"])
      expect(tabla).toContain(renglon);
    expect(tabla).toContain("[70, 'izquierda', ['*', '/', '%']]");
    expect(tabla).toMatch(/\{ fuerza: 90, sigue: \(l, antes\) => crea\('campo'/u);
    expect(leido('nodo-campo')).toContain('En la tabla de L tiene un 90, y el asterisco, un 70.');
  });

  it('las reglas que se empiezan, con apuntes y sin ellos', () => {
    const [conLaDeL = '', suyas = '', conDosFormas = ''] = loQueDijo('veces').split('\n');
    expect(conLaDeL).toContain('con apuntes 36, sin ellos 36, y 10 apuntes');
    expect(conDosFormas).toContain('con apuntes 36, sin ellos 88');
    expect(suyas).toContain('hueco 7, nombre 4,');
    expect(leido('peg')).toContain(
      'Siete veces se empieza la regla de los espacios y cuatro, la de los nombres.',
    );
    const reglas = delEjemplo('l.peg').match(/^\w+ +<-/gmu)?.length ?? 0;
    const sitios = velocidad.texto.length + 1;
    expect([reglas, sitios, reglas * sitios, reglas * 100_000]).toEqual([13, 14, 182, 1_300_000]);
    expect(leido('apunte-producto')).toContain('caben 182 apuntes. Se han rellenado 36.');
    // Cada paréntesis de más multiplica por ocho las que hay que empezar sin apuntes.
    const sinEllos = Array.from(
      loQueDijo('veces-con-parentesis').matchAll(/dos-formas\.peg.+sin ellos (\d+)/gu),
      ([, n]) => Number(n),
    );
    const [, uno = 0, dos = 0, tres = 0] = sinEllos;
    expect([Math.round(dos / uno), Math.round(tres / dos)]).toEqual([8, 8]);
  });
});
