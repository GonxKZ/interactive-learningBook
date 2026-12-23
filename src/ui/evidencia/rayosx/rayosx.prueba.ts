import { describe, expect, it } from 'vitest';
import type { CapaDeRayosX, LineaDeCapa, Tramo } from '#dominio/evidencia/evidencia.ts';
import { decirCapa, decirCorte, haciaAbajo, renglonesDeFrase, yMas } from './palabras.ts';
import { codigoHtml, losQueLoContienen } from './pintar.ts';
import { deQueSale, numerar, repartir, simboloDe, simbolosDe } from './simbolos.ts';
import { elegirInicial, huecoEntre, recortar, tender, topeQueCabe } from './tira.ts';

const tramo = (linea: number, columna: number, columnaFinal: number, lineaFinal = linea): Tramo => ({
  linea,
  columna,
  lineaFinal,
  columnaFinal,
});
const linea = (texto: string, ...origenes: readonly Tramo[]): LineaDeCapa => ({ texto, origenes });
const capa = (clase: 'generada' | 'explicada', ...lineas: readonly LineaDeCapa[]): CapaDeRayosX => ({
  id: 'una',
  profundidad: clase === 'generada' ? 'ensamblador' : 'maquina',
  variante: 'x86-64',
  gramatica: 'asm',
  procedencia:
    clase === 'generada'
      ? { clase, orden: 'gcc -S' }
      : { clase, categoria: 'norma', cita: { recurso: 'intel', lugar: '§1' } },
  lineas,
});

const SUMA = '  s += v[i];';
const codigo = [
  { numero: 4, texto: 'int suma(const int *v) {' },
  { numero: 5, texto: SUMA },
];
const textos = new Map(codigo.map(({ numero, texto }) => [numero, texto]));
const generada = capa(
  'generada',
  linea('mov eax, [rdi]', tramo(5, 8, 12)),
  linea('add ebx, eax', tramo(5, 3, 12)),
  linea('ret', tramo(4, 1, 13, 5)),
);
const simbolos = simbolosDe(codigo, [generada]);

describe('los trozos que se tocan', () => {
  it('salen de los tramos que da el compilador, en el orden en que se leen', () => {
    expect(simbolos.map(({ texto }) => texto)).toEqual(['s += v[i]', 'v[i]']);
  });

  it('una función entera no se toca, ni un tramo que no está en el código', () => {
    expect(simboloDe(tramo(4, 1, 13, 5), textos)).toBeNull();
    expect(simboloDe(tramo(9, 1, 4), textos)).toBeNull();
  });

  it('el punto y coma del final no cuenta: es la misma sentencia para el autor y para el compilador', () => {
    expect(simboloDe(tramo(5, 3, 13), textos)).toEqual(simboloDe(tramo(5, 3, 12), textos));
  });

  it('una línea generada se enciende con su trozo y con lo que lo contiene, no con lo que lleva dentro', () => {
    const [carga, suma, vuelve] = generada.lineas.map((una) => deQueSale(una, generada, simbolos, textos));
    expect(carga).toEqual({ enciende: [0, 1], propio: 1 });
    expect(suma).toEqual({ enciende: [0], propio: 0 });
    expect(vuelve).toEqual({ enciende: [], propio: null });
  });

  it('lo que explica el autor de una sentencia sirve también para sus partes', () => {
    const explicada = capa('explicada', linea('Lee y suma.', tramo(5, 3, 13)));
    const [frase] = explicada.lineas.map((una) => deQueSale(una, explicada, simbolos, textos));
    expect(frase?.enciende).toEqual([0, 1]);
  });

  it('lo que explica de varias líneas seguidas sirve para todo lo que hay en ellas', () => {
    const explicada = capa('explicada', linea('Todo el bucle.', tramo(4, 23, 13, 5)), linea('Otra cosa.'));
    const [frase, suelta] = explicada.lineas.map((una) => deQueSale(una, explicada, simbolos, textos));
    expect(frase).toEqual({ enciende: [0, 1], propio: null });
    expect(suelta?.enciende).toEqual([]);
  });

  it('las líneas del código llevan el número que tienen en el archivo', () => {
    const lineas = [linea(''), linea('int a;', tramo(8, 1, 7)), linea(''), linea('int b;', tramo(10, 1, 7))];
    expect(numerar(lineas).map(({ numero }) => numero)).toEqual([7, 8, 9, 10]);
  });
});

describe('el HTML del código', () => {
  const trozos = repartir({ numero: 5, texto: SUMA }, [{ texto: SUMA, clase: null }], simbolos);

  it('cada letra pertenece a su trozo más pequeño', () => {
    expect(trozos.map(({ texto, simbolo }) => [texto, simbolo])).toEqual([
      ['  ', null],
      ['s += ', 0],
      ['v[i]', 1],
      [';', null],
    ]);
  });

  it('un trozo se enciende también con lo que lo contiene', () => {
    expect(losQueLoContienen(simbolos, 1)).toEqual([0, 1]);
    expect(losQueLoContienen(simbolos, 0)).toEqual([0]);
    expect(codigoHtml(trozos, simbolos, 0)).toBe(
      '  <span class="rx-simbolo" data-propio="0" data-enciende="0" data-primero data-encendido>s += </span>' +
        '<span class="rx-simbolo" data-propio="1" data-enciende="0 1" data-primero data-encendido>v[i]</span>;',
    );
  });

  it('elegido el de dentro, el de fuera no se enciende', () => {
    expect(codigoHtml(trozos, simbolos, 1).match(/data-encendido/gu)).toHaveLength(1);
  });
});

describe('el corte', () => {
  const enciende = (cuantas: number) => Array.from({ length: cuantas }, () => ({ enciende: [0] }));

  it('enseña hasta seis líneas de cada capa y dice cuántas quedan', () => {
    expect(recortar(enciende(9), 0)).toEqual({ lugares: [0, 1, 2, 3, 4, 5], quedan: 3 });
  });

  it('si caben todas, no queda ninguna', () => {
    expect(recortar(enciende(6), 0).quedan).toBe(0);
  });

  it('el hilo pasa de largo por la capa vacía y acaba en la última línea encendida', () => {
    const tendidas = tender([
      { encendidos: 1 },
      { encendidos: 0 },
      { encendidos: 2 },
      { encendidos: 0 },
    ]);
    expect(tendidas.map(({ lengueta }) => lengueta.hilo)).toEqual(['pasa', 'pasa', 'pasa', 'nada']);
    expect(tendidas.map(({ pie }) => pie?.hilo ?? null)).toEqual([null, 'pasa', null, 'nada']);
    expect(tendidas[2]?.renglones.map(({ hilo }) => hilo)).toEqual(['entra', 'acaba']);
  });

  it('la luz llega a cada renglón después que al de encima', () => {
    const ordenes = tender([
      { encendidos: 2 },
      { encendidos: 0 },
    ]).flatMap(({ puente, lengueta, renglones, pie }) => [
      puente,
      lengueta.orden,
      ...renglones.map(({ orden }) => orden),
      ...(pie === null ? [] : [pie.orden]),
    ]);
    expect(ordenes).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  describe('el trozo con el que se imprime', () => {
    const una = (...enciende: readonly number[]) => ({ enciende, delAutor: false });
    const dos = [{ texto: 'a > b' }, { texto: 'b' }];

    it('es aquel del que más ha escrito el autor, aunque llegue a menos capas', () => {
      expect(elegirInicial(dos, [[una(0), { enciende: [1], delAutor: true }], [una(0)]])).toBe(1);
    });

    it('si empatan, el que llega a más capas; y si no, el primero', () => {
      expect(elegirInicial(dos, [[una(0), una(1)], [una(1)]])).toBe(1);
      expect(elegirInicial(dos, [[una(0), una(1)]])).toBe(0);
    });

    it('una llave sola, solo si el autor habla de ella', () => {
      const conLlave = [{ texto: 'a' }, { texto: '}' }];
      expect(elegirInicial(conLlave, [[una(0), una(1)], [una(1)]])).toBe(0);
      expect(elegirInicial(conLlave, [[una(0), { enciende: [1], delAutor: true }]])).toBe(1);
    });
  });

  it('con pocas líneas las hojas se separan más, y nunca se tocan', () => {
    const corta = { texto: 'ret', nota: null };
    const anotada = { texto: 'ret', nota: 'n'.repeat(200) };
    expect(huecoEntre([[corta]])).toBe(2.75);
    expect(huecoEntre(Array.from({ length: 5 }, () => [corta, corta, corta, anotada]))).toBe(1.25);
  });

  it('el corte cabe en una página: con muchas capas, menos líneas de cada una', () => {
    const lineas = Array.from({ length: 9 }, () => ({ texto: 'ret', nota: null, enciende: [0] }));
    const tope = (cuantas: number) =>
      topeQueCabe(
        Array.from({ length: cuantas }, () => lineas),
        0,
      );
    expect(tope(1)).toBe(6);
    expect(tope(3)).toBe(6);
    // Cuatro capas son 4 × (1,4 de nombre + 0,83 de hueco) = 8,9 renglones: de 26 quedan 17, a cuatro líneas por capa.
    expect(tope(4)).toBe(4);
    expect(tope(6)).toBe(2);
    expect(tope(20)).toBe(1);
  });
});

describe('lo que se dice al pie', () => {
  it.each([
    [1, 1, 1, 'sale una línea'],
    [1, 1, 3, 'sale una línea, en una capa de 3'],
    [5, 2, 3, 'salen 5 líneas, en 2 capas de 3'],
    [13, 5, 5, 'salen 13 líneas, repartidas en las 5 capas'],
  ])('%i líneas en %i capas de %i', (lineas, capas, todas, frase) => {
    expect(decirCorte(lineas, capas, todas)).toBe(frase);
  });

  it('en las capas enteras', () => {
    expect(decirCapa(0, 8, 1)).toBe('aquí no sale ninguna línea');
    expect(decirCapa(1, 8, 1)).toBe('aquí sale una de 8 líneas');
    expect(decirCapa(9, 14, 3)).toBe('aquí salen 9 de 14 líneas, contando las 3 capas');
  });

  it('su sitio es el de lo más largo que se llega a decir', () => {
    expect(renglonesDeFrase(['a > b', 'b'], 0, 70)).toBe(2);
    expect(renglonesDeFrase(['a > b', 'b'], 0, 42)).toBe(3);
    const largo = 'void esperar_con(volatile uint32_t *registro)';
    expect(renglonesDeFrase(['a > b', largo], 0, 42)).toBe(4);
    expect(renglonesDeFrase([], 0, 70)).toBe(2);
  });

  it('lo que queda por enseñar y a dónde se baja', () => {
    expect([yMas(1), yMas(4)]).toEqual(['y una línea más', 'y 4 líneas más']);
    expect([haciaAbajo('el ensamblador'), haciaAbajo('los bytes')]).toEqual(['al ensamblador', 'a los bytes']);
  });
});
