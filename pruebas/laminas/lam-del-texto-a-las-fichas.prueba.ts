/**
 * Que la línea se parta como la parte el autómata de `ejemplos/gramaticas/de-l`, por los mismos estados y con las mismas
 * marcas, y que lo que dice L en cada caso lo diga de verdad.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, test } from 'vitest';
import { LINEAS, PASOS } from '../../contenido/laminas/lam-del-texto-a-las-fichas/casos.ts';
import type { Lectura, Linea } from '../../contenido/laminas/lam-del-texto-a-las-fichas/casos.ts';
import { cabezaDe, marcasDe, NO_VALEN } from '../../contenido/laminas/lam-del-texto-a-las-fichas/montaje.ts';
import { RELATOS } from '../../contenido/laminas/lam-del-texto-a-las-fichas/relatos.ts';
import grabado from '../../ejemplos/gramaticas/de-l/resultados.json' with { type: 'json' };
import { analizar } from '#dominio/lenguaje-l/analisis.ts';
import { partirEnFichas } from '#dominio/lenguaje-l/lexico.ts';

const loQueDijo = (cual: string): string => {
  const paso = grabado.pasos.find(({ id }) => id === cual);
  if (paso === undefined) throw new Error(`No se grabó el paso ${cual}`);
  return paso.salida;
};

/** Un renglón de lo grabado: el trozo que empieza en una columna, por dónde se pasó y detrás de cuáles valía. */
interface Corte {
  readonly columna: number;
  readonly clase: string;
  readonly texto: string;
  readonly camino: readonly number[];
  readonly vale: readonly number[];
}
const RENGLON =
  /^ *(?<columna>\d+) {2}(?<clase>\S+) +(?<texto>.*?) *por (?<camino>[\d ]+) · vale tras (?<vale>.+)$/u;
const numeros = (escritos = ''): readonly number[] => (escritos.match(/\d+/gu) ?? []).map(Number);
const cortesDe = (paso: string, { texto }: Pick<Linea, 'texto'>): readonly Corte[] => {
  const [, detras = ''] = loQueDijo(paso).split(`«${texto}»\n`);
  const suyos = detras.split('\n\n')[0]?.split('\n') ?? [];
  const cortes = suyos.flatMap((renglon): readonly Corte[] => {
    const { columna, clase = '', texto: suyo = '', camino, vale } = RENGLON.exec(renglon)?.groups ?? {};
    return columna === undefined
      ? []
      : [{ columna: Number(columna), clase, texto: suyo, camino: numeros(camino), vale: numeros(vale) }];
  });
  if (cortes.length === 0) throw new Error(`En ${paso} no está «${texto}»`);
  return cortes;
};
/** Con qué se comprueba cada línea: dos se cortan con otra regla, y las demás, con las de L. */
const pasoDe = (linea: Linea): string =>
  linea === LINEAS.troceada ? 'camina-corta' : linea === LINEAS.restaConSigno ? 'con-signo' : 'camina';
/** El autómata se para en lo que no puede cortar. Lo que sigue lo corta L. */
const CON_ERROR: readonly Linea[] = [LINEAS.desconocida, LINEAS.supuesta];
const SOLO_AUTOMATA: readonly Linea[] = [...CON_ERROR, LINEAS.abierta];

const lineas = Object.entries(LINEAS).map(([cual, linea]) => ({ cual, linea }));
const lecturas = Object.entries(PASOS).flatMap(([caso, estados]) =>
  estados.flatMap((estado, i) =>
    estado.lee === undefined ? [] : [{ cual: `${caso} ${String(i + 1)}`, estado, lee: estado.lee }],
  ),
);
const corteDe = (linea: Linea, { desde }: Lectura): Corte => {
  const corte = cortesDe(pasoDe(linea), linea).find(({ columna }) => columna === desde + 1);
  if (corte === undefined) throw new Error(`No empieza ninguna ficha en ${String(desde)}`);
  return corte;
};

describe('los cortes', () => {
  test.each(lineas.filter(({ linea }) => !SOLO_AUTOMATA.includes(linea)))(
    'en «$cual» salen las fichas que da el autómata, cada una en su columna',
    ({ linea }) => {
      const deVerdad = cortesDe(pasoDe(linea), linea).filter(({ clase }) => clase !== 'hueco');
      expect(linea.fichas.map(({ desde, clase, texto }) => [desde + 1, clase, texto])).toEqual(
        deVerdad.map(({ columna, clase, texto }) => [columna, clase, texto]),
      );
    },
  );

  test.each(CON_ERROR.map((linea) => ({ texto: linea.texto, linea })))(
    'en «$texto» L deja lo que no puede cortar y sigue',
    ({ linea }) => {
      const { fichas } = partirEnFichas(linea.texto);
      const buenas = fichas.filter(({ clase }) => clase !== 'fin' && clase !== 'texto');
      expect(linea.fichas.map(({ desde, texto }) => [desde, texto])).toEqual(
        buenas.map(({ tramo, lexema }) => [tramo.inicio.indice, lexema]),
      );
      // Lo que se queda suelto empieza donde el autómata no encontró nada.
      const parada = cortesDe('camina', linea).at(-1);
      expect(parada?.clase).toBe('nada');
      expect(linea.sueltos[0]).toBe((parada?.columna ?? 0) - 1);
    },
  );

  it('la comilla sin cerrar se queda con todo lo que hay detrás', () => {
    const { texto, fichas, sueltos } = LINEAS.abierta;
    const cortes = cortesDe('camina', LINEAS.abierta).filter(({ clase }) => clase !== 'hueco');
    expect(fichas.map(({ texto: suyo }) => suyo)).toEqual(cortes.slice(0, -1).map((corte) => corte.texto));
    expect(sueltos.map((i) => texto.charAt(i)).join('')).toBe(cortes.at(-1)?.texto);
  });
});

describe('por dónde se pasa', () => {
  test.each(lecturas)('$cual va por los estados grabados y deja la marca donde valía', ({ estado, lee }) => {
    const { camino, vale } = corteDe(estado.linea, lee);
    expect(lee.camino).toEqual(camino.slice(0, lee.camino.length));
    if (lee.para === true) expect(lee.camino).toEqual(camino);
    const leidos = lee.desde + lee.camino.length - 1;
    // Si se para, la cabeza está en el carácter que no encaja, y si no, en el último leído.
    if (leidos > lee.desde) expect(cabezaDe(estado)).toBe(lee.para === true ? leidos : leidos - 1);
    const suyas = marcasDe(estado).filter((marca) => marca > lee.desde);
    const valian = vale.filter((fin) => fin <= leidos);
    expect(suyas.at(-1)).toBe(valian.at(-1));
    for (const marca of suyas) expect(valian).toContain(marca);
  });

  it('valen los mismos estados que en la tabla, y son 47', () => {
    const vistos = lineas.flatMap(({ linea }) =>
      pasoDe(linea) === 'con-signo'
        ? []
        : cortesDe(pasoDe(linea), linea).flatMap(({ columna, camino, vale }) =>
            camino.map((estado, i) => ({ estado, vale: vale.includes(columna - 1 + i) && i > 0 })),
          ),
    );
    for (const { estado, vale } of vistos) expect(NO_VALEN.has(estado), `el ${String(estado)}`).toBe(!vale);
    const [estados = 0, valen = 0] = numeros(loQueDijo('casillas').split('\n')[1]);
    expect(estados - NO_VALEN.size).toBe(valen);
  });
});

describe('lo que dice L', () => {
  const enSuelo = (linea: string): string =>
    `regla suelo(p: Particula, dt: Num) -> Particula {\n${linea}\n        devuelve p;\n    }\n    devuelve p;\n}\n`;
  const errores = (fuente: string): readonly string[] =>
    analizar(fuente).errores.map(({ mensaje }) => mensaje.replaceAll('`', ''));
  const dichos = Object.entries(PASOS).flatMap(([caso, estados]) =>
    estados.flatMap(({ linea: { texto }, dice }) => (dice === undefined ? [] : [{ caso, texto, dice }])),
  );

  test.each(dichos)('en $caso, «$dice»', ({ texto, dice }) => {
    expect(errores(enSuelo(texto))).toContain(dice);
  });

  it('lo que se cuenta y no se dibuja también es verdad', () => {
    const conEsta = (linea: string): readonly string[] => errores(enSuelo(linea));
    expect(conEsta('    si p . y < 0.0 y p . vy < 0.0 {')).toEqual([]);
    expect(conEsta('    si py < 0.0 y p.vy < 0.0 {')).toEqual(['py no está declarado aquí.']);
    // En el sitio de la segunda `y`, a la gramática sí le importa qué nombre es.
    expect(conEsta('    si p.y < 0.0 p p.vy < 0.0 {')).toContain('Entre 0.0 y p falta algo.');
    expect(conEsta('    si p.y < 0.0y p.vy < 0.0 {')).toContain('0.0y no es un número ni un nombre.');
    expect(conEsta('    si p.si < 0.0 y p.vy < 0.0 {')).toContain(
      'si es una palabra de L y no puede ser un nombre.',
    );
    expect(conEsta('    Si p.y < 0.0 y p.vy < 0.0 {')).toContain('Si no existe.');
    expect(conEsta('    si p.z < 0.0 y p.vy < 0.0 {')).toEqual(['Particula no tiene ningún campo z.']);
    expect(conEsta('    si p.y < .5 y p.vy < 0.0 {')).toContain('Al número .5 le faltan cifras.');
    expect(conEsta('    si p.y < 5. y p.vy < 0.0 {')).toContain('Al número 5. le faltan cifras.');
    expect(conEsta('    si p x < 0.0 {')).toContain('Entre p y x falta algo.');
    expect(conEsta(LINEAS.ceros.texto)).toContain('El entero 007 empieza por cero.');
    // Con la línea comentada, la llave que cerraba el `si` cierra la función.
    const [error] = analizar(enSuelo(LINEAS.comentada.texto)).errores;
    expect(error?.tramo.inicio).toMatchObject({ linea: 4, columna: 5 });
    expect(error?.mensaje).toContain('La función se acaba en esta');
  });
});

describe('los números de los relatos', () => {
  const leido = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');
  const { buena } = LINEAS;

  it('los de la línea', () => {
    const cuantos = Array.from(buena.texto).filter((signo) => signo === ' ').length;
    expect([buena.texto.length, cuantos, buena.fichas.length]).toEqual([31, 12, 13]);
    expect(numeros(loQueDijo('camina').split('\n\n')[0]?.split('\n').at(-1))).toEqual([31, 13, 52]);
    const trozos = cortesDe('camina', buena);
    expect(trozos.map(({ camino }) => camino.length).reduce((a, b) => a + b, -1)).toBe(52);
    expect(trozos.filter(({ clase }) => clase === 'hueco')).toHaveLength(9);
    expect(leido('automata')).toContain('en 22 trozos, trece fichas y nueve huecos');
    expect(leido('automata')).toContain('Son 31 y otras 21, que hacen 52 consultas');
    expect([LINEAS.pegada.fichas.length, LINEAS.sinPunto.fichas.length]).toEqual([11, 12]);
    expect(LINEAS.troceada.fichas).toHaveLength(19);
    for (const [signo, codigo] of [
      ['s', 115],
      ['i', 105],
      [' ', 32],
      ['0', 48],
      ['.', 46],
    ] as const)
      expect(signo.codePointAt(0)).toBe(codigo);
  });

  it('los de la tabla', () => {
    const deCada = loQueDijo('casillas').split('sin la de las palabras reservadas');
    expect(numeros(deCada[0])).toEqual([57, 47, 91, 35, 5187, 1842]);
    expect(numeros(deCada[1]).slice(0, 3)).toEqual([23, 13, 72]);
    for (const numero of ['57', '47', '91', '35', '5187', '1842', '23', '72'])
      expect(leido('automata')).toMatch(new RegExp(String.raw`\b${numero}\b`, 'u'));
  });

  it('los del programa entero', () => {
    const suelo = readFileSync(new URL('../../ejemplos/gramaticas/de-l/suelo.l', import.meta.url), 'utf8');
    expect(Array.from(suelo)).toHaveLength(268);
    expect(loQueDijo('programas')).toMatch(/^suelo\.l +fichas: 73,/u);
    expect(leido('fichas')).toContain('268 caracteres y da 73 fichas');
  });

  it('los de los ceros seguidos se suman', () => {
    // Desde cada cero se lee hasta el `;`, que también se mira.
    const consultas = (ceros: number): number => ((ceros + 1) * (ceros + 2)) / 2 - 1;
    const diez = cortesDe('camina', { texto: '    sea n = 0000000000;' });
    const deCada = diez.filter(({ clase }) => clase === 'entero').map(({ camino }) => camino.length);
    expect(deCada).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    expect(deCada.reduce((a, b) => a + b)).toBe(consultas(10));
    expect(consultas(10)).toBe(65);
    expect(consultas(1000)).toBe(501_500);
    expect(leido('ultimo-bueno')).toContain('que suman 65. Con mil ceros serían 501 500.');
  });

  it('los de los espacios que se pueden quitar', () => {
    const cortes = (texto: string): readonly string[] =>
      partirEnFichas(texto).fichas.flatMap(({ clase, lexema }) => (clase === 'fin' ? [] : [lexema]));
    const trece = buena.fichas.map(({ texto }) => texto);
    expect(cortes(LINEAS.apretada.texto)).toEqual(trece);
    expect(LINEAS.apretada.texto).toHaveLength(31 - 5);
    // Sin el sangrado, tampoco cambian. Con uno menos de los otros tres, sí.
    const sinSangrado = LINEAS.apretada.texto.trimStart();
    expect(cortes(sinSangrado)).toEqual(trece);
    const quedan = Array.from(sinSangrado.matchAll(/ /gu), ({ index }) => index);
    expect(quedan).toHaveLength(3);
    for (const cual of quedan)
      expect(cortes(sinSangrado.slice(0, cual) + sinSangrado.slice(cual + 1))).not.toEqual(trece);
  });
});
