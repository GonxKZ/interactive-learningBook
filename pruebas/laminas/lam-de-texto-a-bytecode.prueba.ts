/**
 * Lo que se lee en el dibujo, de cada uno de los diecisiete programas, contra lo que queda en cada etapa al compilarlo con
 * CPython (`cpython-en-marcha/compilar`), y las cuentas de los relatos contra lo que escriben esos mismos guiones.
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-de-texto-a-bytecode/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-de-texto-a-bytecode/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-de-texto-a-bytecode/montaje.ts';
import { PROGRAMAS } from '#contenido/laminas/lam-de-texto-a-bytecode/programas.ts';
import type { Nombre } from '#contenido/laminas/lam-de-texto-a-bytecode/programas.ts';
import { RELATOS } from '#contenido/laminas/lam-de-texto-a-bytecode/relatos.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { LETRAS, PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { altoDeLetra, esquinasDelLetrero, letrerosDe, SE_QUITA } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano } from '#dominio/libro/recorrido.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { medirTexto } from '#ui/dibujo/letra/tipografias.ts';
import medido from '../../ejemplos/cpython-en-marcha/compilar/resultados.json';
import { ANCHOS } from './anchos.ts';

/* ---- Lo que ha escrito CPython ---- */

interface Nodo {
  readonly pone: string;
  readonly hijos: readonly Nodo[];
}
/** En la salida va lo que pone, su línea, sus dos columnas y, detrás, los nodos que cuelgan de él. */
const Nodo: z.ZodType<Nodo> = z.lazy(() =>
  z
    .tuple([z.string(), z.number(), z.number(), z.number()])
    .rest(Nodo)
    .transform(([pone, , , , ...hijos]) => ({ pone, hijos })),
);
const Cortado = z.object({
  programa: z.custom<Nombre>((uno) => typeof uno === 'string' && uno in PROGRAMAS),
  texto: z.array(z.string()),
  /** Clase, letras, línea y columnas. */
  piezas: z.array(z.tuple([z.string(), z.string(), z.number(), z.number(), z.number()])),
});
const Parado = Cortado.extend({ error: z.string() });
const Compilado = Cortado.extend({
  arbol: Nodo,
  nombres: z.record(z.string(), z.string()),
  /** Instrucción, dato, línea y columnas. */
  secuencia: z.array(z.tuple([z.string(), z.number().nullable(), z.number(), z.number(), z.number()])),
  /** Instrucción, lo que dice `dis` de su dato, sus dos bytes, los huecos de detrás, la línea y las columnas. */
  bytecode: z.array(
    z.tuple([z.string(), z.string(), z.string(), z.number(), z.number(), z.number(), z.number()]),
  ),
  constantes: z.array(z.string()),
  variables: z.array(z.string()),
  'de fuera': z.array(z.string()),
  pila: z.number(),
  bytes: z.number(),
  lineas: z.string(),
});
type Compilado = z.infer<typeof Compilado>;

const salidaDe = (paso: string): string => {
  const suya = medido.pasos.find(({ id }) => id === paso);
  if (suya === undefined) throw new RangeError(`El ejemplo no tiene ningún paso «${paso}»`);
  return suya.salida;
};
const programas = salidaDe('etapas')
  .trim()
  .split('\n')
  .map((linea) => z.union([Compilado, Parado]).parse(JSON.parse(linea)));
const compilados = programas.flatMap((uno) => ('arbol' in uno ? [uno] : []));
const parados = programas.flatMap((uno) => ('error' in uno ? [uno] : []));
const elCompilado = (programa: Nombre): Compilado => {
  const suyo = compilados.find((uno) => uno.programa === programa);
  if (suyo === undefined) throw new RangeError(`«${programa}» no se compila`);
  return suyo;
};
const elDeSiempre = elCompilado('como está');

/* ---- Lo que se lee en el dibujo ---- */

const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return solido;
};
const pone = ({ impresos = [] }: Solido): string => impresos.map(({ texto }) => texto).join(' ');
type Caja = Extract<Solido, { readonly mide: V3 }>;
/** Lo que todavía no ha salido del tablero es un punto que no se ve. */
const estaFuera = (solido: Solido): solido is Caja => solido.forma === 'caja' && solido.mide[0] > 0.1;
/** Las cajas que se ven y se llaman así con un número detrás, en el orden de ese número. */
const lasDe = (nombre: string, estado: Estado): readonly Caja[] => {
  const numero = (id: string): number => Number(id.slice(nombre.length + 1));
  return montaje(estado)
    .solidos.filter(estaFuera)
    .filter(({ id }) => id.startsWith(`${nombre}-`) && !Number.isNaN(numero(id)))
    .toSorted((una, otra) => numero(una.id) - numero(otra.id));
};
/** Las tiras de los bloques que quedan vivas, de atrás a delante. */
const tirasVivas = (estado: Estado): readonly Caja[] =>
  montaje(estado)
    .solidos.filter(estaFuera)
    .filter(({ id, material }) => id.startsWith('tira-') && material !== 'oxido')
    .toSorted((una, otra) => una.en[2] - otra.en[2]);
const aLaMismaAltura = (uno: Solido, otro: Solido): boolean => Math.abs(uno.en[2] - otro.en[2]) < 0.01;

const hecho = (programa: Nombre): Estado => ({ programa, hasta: 'objeto' });

describe.each(programas.map((uno) => [uno.programa, uno] as const))(
  '%s: del texto a las piezas',
  (_, uno) => {
    const estado = hecho(uno.programa);

    it('cada letra está en su columna', () => {
      const letras = [...lasDe('linea', estado), el('trozo', estado)].flatMap((solido) =>
        (solido.impresos ?? []).map(({ texto, en, cuerpo, letra = 'interfaz' }) => {
          const largo = medirTexto(texto, { letra, peso: LETRAS[letra].peso }, cuerpo) * PARTE_DE_LETRA;
          return {
            texto,
            z: solido.en[2],
            x: solido.en[0] + en[0] - largo / 2,
            avance: largo / texto.length,
          };
        }),
      );
      // La `d` de `def` está en la columna 0.
      const def = letras.find(({ texto }) => texto.startsWith('def'));
      if (def === undefined) throw new RangeError('No se lee ningún `def`');
      const renglones = new Map<number, string>();
      for (const { texto, z: fondo, x, avance } of letras) {
        const columna = Math.round((x - def.x) / avance);
        expect((x - def.x) / avance, texto).toBeCloseTo(columna);
        const renglon = Math.round(fondo * 100);
        const antes = (renglones.get(renglon) ?? '').padEnd(columna + texto.length);
        renglones.set(renglon, antes.slice(0, columna) + texto + antes.slice(columna + texto.length));
      }
      const leidos = [...renglones].toSorted(([una], [otra]) => una - otra).map(([, renglon]) => renglon);
      const regla = uno.texto.length < 5 ? ['0    5    10   15'] : [];
      expect(leidos).toEqual([...regla, ...uno.texto]);
    });

    it('las piezas son las que se han podido cortar, en su orden', () => {
      const SIGNOS: Readonly<Record<string, string>> = {
        INDENT: '→',
        DEDENT: '←',
        NEWLINE: '↵',
        ENDMARKER: '∎',
      };
      const tipos = montaje(estado)
        .solidos.filter(estaFuera)
        .filter(({ id }) => /^(?:pieza|entra|sale|fin|acaba)-/u.test(id))
        .toSorted((una, otra) => una.en[2] - otra.en[2] || una.en[0] - otra.en[0]);
      expect(tipos.map(pone)).toEqual(uno.piezas.map(([clase, letras]) => SIGNOS[clase] ?? letras));
    });
  },
);

it.each(parados.map(({ programa, error }) => [programa, error] as const))(
  '%s: no se hace el árbol, y en su sitio está el mensaje',
  (programa, error) => {
    expect(pone(el('fallo', hecho(programa)))).toBe(error);
    for (const nombre of ['nodo', 'fila', 'tira', 'bytes'])
      expect(lasDe(nombre, hecho(programa)), nombre).toEqual([]);
  },
);

const SIGNO: Readonly<Record<number, string>> = { 5: '*', 11: '/', 132: '>' };
/** Una instrucción del bytecode como la escribe `dis`. En el salto no se pone adónde va, que lo dice la flecha. */
const comoEnDis = ([orden, dato, bytes]: Compilado['bytecode'][number]): string =>
  orden === 'LOAD_SMALL_INT'
    ? `${orden} ${String(Number.parseInt(bytes.slice(2), 16))}`
    : `${orden} ${dato.startsWith('to ') ? '' : dato}`.trim();
const sitioDe = ([, , , , linea, de, a]: Compilado['bytecode'][number]): string =>
  a === 0 ? String(linea) : `${String(linea)}:${String(de)}-${String(a)}`;
/** En qué byte empieza cada instrucción. */
const empiezan = ({ bytecode }: Compilado): readonly number[] =>
  bytecode.map((_, i) => bytecode.slice(0, i).reduce((total, [, , , huecos]) => total + 2 + 2 * huecos, 0));

describe.each(compilados.map((uno) => [uno.programa, uno] as const))(
  '%s: del árbol a los bytes',
  (_, uno) => {
    const estado = hecho(uno.programa);

    it('de cada nodo cuelga lo suyo, en el orden en que está escrito', () => {
      const { solidos } = montaje(estado);
      const nodos = solidos.filter(estaFuera).filter(({ id }) => id.startsWith('nodo-'));
      /** El nodo que hay donde acaba su rama. */
      const padreDe = ({ id }: Solido): string | undefined => {
        const rama = solidos.find((otro) => otro.id === id.replace('nodo', 'rama'));
        if (rama?.forma !== 'hilo') return undefined;
        const [x, , fondo] = rama.hasta;
        return nodos.find(({ en }) => Math.hypot(en[0] - x, en[2] - fondo) < 0.5)?.id;
      };
      const leer = (nodo: Solido): Nodo => ({
        pone: pone(nodo),
        hijos: nodos
          .filter((otro) => padreDe(otro) === nodo.id)
          .toSorted((una, otra) => una.en[0] - otra.en[0])
          .map(leer),
      });
      expect(leer(el('nodo-def', estado))).toEqual(uno.arbol);
    });

    it('las filas de la secuencia son las de CPython, y el salto lleva a la suya', () => {
      const escrito = (linea: number, de: number, a: number): string =>
        linea < 0 ? 'None' : (uno.texto[linea - 1] ?? '').slice(de, a);
      const filas = lasDe('fila', estado);
      expect(filas.map(pone)).toEqual(
        uno.secuencia.map(([orden, dato, linea, de, a]) => {
          const signo = SIGNO[dato ?? -1];
          if (signo !== undefined && orden.endsWith('_OP')) return `${orden} ${signo}`;
          return orden.startsWith('LOAD_') ? `${orden} ${escrito(linea, de, a)}` : orden;
        }),
      );
      const salto = uno.secuencia.findIndex(([orden]) => orden === 'POP_JUMP_IF_FALSE');
      const [desde, hasta] = [filas[salto], filas[uno.secuencia[salto]?.[1] ?? -1]];
      if (desde === undefined || hasta === undefined)
        throw new RangeError('El salto no lleva a ninguna fila');
      expect(aLaMismaAltura(el('salto/0', estado), desde)).toBe(true);
      expect(aLaMismaAltura(el('salto/punta', estado), hasta)).toBe(true);
    });

    it('en los bloques quedan sus instrucciones, y al lado de cada una, sus bytes y de dónde salió', () => {
      const tiras = tirasVivas(estado);
      expect(tiras.map(pone)).toEqual(uno.bytecode.map(comoEnDis));

      const bytes = lasDe('bytes', estado);
      expect(bytes.map((una) => pone(una).replace(' ', ''))).toEqual(uno.bytecode.map(([, , dos]) => dos));
      expect(bytes.map(({ en }) => en[2].toFixed(2))).toEqual(tiras.map(({ en }) => en[2].toFixed(2)));
      expect(lasDe('sitio', estado).map(pone)).toEqual(empiezan(uno).map(String));
      expect(bytes.map((_una, i) => lasDe(`hueco-${String(i)}`, estado).length)).toEqual(
        uno.bytecode.map(([, , , huecos]) => huecos),
      );
      const apuntes = lasDe('apunte', estado);
      uno.bytecode.forEach((instruccion, i) => {
        const centro = bytes[i]?.en[2] ?? 0;
        const suyos = apuntes.filter(({ en, mide }) => Math.abs(en[2] - centro) < mide[2] / 2 + 0.4);
        expect([...new Set(suyos.map(pone))], comoEnDis(instruccion)).toEqual([sitioDe(instruccion)]);
      });
      const enBytes = lasDe('apunte', { ...estado, enBytes: true }).map(pone);
      expect(enBytes.join(' ').replaceAll(' ', '')).toBe(uno.lineas);
    });

    it('en las tablas está lo que hace falta para leerlos', () => {
      expect(lasDe('constante', estado).map(pone)).toEqual(uno.constantes);
      expect(lasDe('variable', estado).map(pone)).toEqual(uno.variables);
      expect(lasDe('de-fuera', estado).map(pone)).toEqual(uno['de fuera']);
      expect(pone(el('pila-rotulo', estado))).toBe(`pila ${String(uno.pila)}`);
      expect(lasDe('sitio-de-la-pila', estado)).toHaveLength(uno.pila);
      expect(lasDe('nombre', estado).map(pone)).toEqual(
        Object.entries(uno.nombres).map(([nombre, de]) => `${nombre}: ${de}`),
      );
    });
  },
);

/* ---- Lo que va pasando ---- */

type Valor = number | boolean;
interface Ejecutada {
  readonly fila: number;
  /** Lo que hay en la pila cuando acaba. */
  readonly pila: readonly Valor[];
}
/** El bytecode ejecutado como lo haría el intérprete, instrucción a instrucción. */
function ejecutar(
  { bytecode }: Compilado,
  x: Valor,
): { readonly pasos: readonly Ejecutada[]; readonly da: string } {
  const pasos: Ejecutada[] = [];
  const pila: Valor[] = [];
  const saca = (): Valor => {
    const valor = pila.pop();
    if (valor === undefined) throw new RangeError('La pila está vacía');
    return valor;
  };
  const destino = bytecode.findIndex((_, i) => bytecode[i - 1]?.[0] === 'RETURN_VALUE');
  for (let fila = 0; fila < bytecode.length; fila += 1) {
    const [orden = '', dato = '', bytes = ''] = bytecode[fila] ?? [];
    let siguiente = fila;
    if (orden === 'LOAD_FAST_BORROW') pila.push(x);
    else if (orden === 'LOAD_SMALL_INT') pila.push(Number.parseInt(bytes.slice(2), 16));
    else if (orden === 'TO_BOOL') pila.push(Boolean(saca()));
    else if (orden === 'POP_JUMP_IF_FALSE') {
      // Si no salta, pasa por encima de `NOT_TAKEN`, que solo se ejecuta cuando alguien vigila la función.
      const primera = bytecode[fila + 1]?.[0] === 'NOT_TAKEN' ? fila + 1 : fila;
      siguiente = saca() === false ? destino - 1 : primera;
    } else if (orden === 'COMPARE_OP') {
      const [derecha, izquierda] = [saca(), saca()];
      pila.push(izquierda > derecha);
    } else if (orden === 'BINARY_OP') {
      const [derecha, izquierda] = [Number(pila.at(-1)), Number(pila.at(-2))];
      if (dato === '/' && derecha === 0) return { pasos, da: 'ZeroDivisionError: division by zero' };
      pila.splice(-2, 2, dato === '/' ? izquierda / derecha : izquierda * derecha);
    } else if (orden === 'RETURN_VALUE') {
      const da = String(saca());
      return { pasos: [...pasos, { fila, pila: [...pila] }], da };
    }
    pasos.push({ fila, pila: [...pila] });
    fila = siguiente;
  }
  throw new RangeError('La función se acaba sin devolver nada');
}
const comoEnPython = (valor: Valor): string =>
  typeof valor === 'boolean' ? (valor ? 'True' : 'False') : String(valor);
const enLaPila = (estado: Estado): readonly string[] => lasDe('valor', estado).map(pone);
const filaEncendida = (estado: Estado): number =>
  lasDe('bytes', estado).findIndex(({ luz = 0 }) => luz === 1);

const relatos = Object.values(RELATOS)
  .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos))
  .join('\n');

describe('lo que va pasando', () => {
  it('al recorrer el árbol, cada nodo se enciende con las instrucciones que deja', () => {
    const salen = Array.from({ length: 6 }, (_, paso) => {
      const filas = lasDe('fila', estadoDelPaso('del-arbol-a-la-fila', paso));
      const nuevas = filas.filter(({ luz = 0 }) => luz === 1);
      // Las encendidas son siempre las últimas que hay escritas.
      expect(nuevas).toEqual(filas.slice(-nuevas.length));
      return nuevas.map(pone);
    });
    expect(salen).toEqual([
      ['LOAD_FAST x'],
      ['LOAD_CONST 2', 'LOAD_CONST 3', 'BINARY_OP *'],
      ['COMPARE_OP >', 'TO_BOOL', 'POP_JUMP_IF_FALSE'],
      ['LOAD_FAST x', 'LOAD_CONST 2', 'BINARY_OP /', 'RETURN_VALUE'],
      ['NOP', 'LOAD_CONST 0', 'RETURN_VALUE'],
      ['LOAD_CONST None', 'RETURN_VALUE'],
    ]);
  });

  it('de 17 se llega a 12 quitando dos, cambiando por `NOP` las que sobran y poniendo una', () => {
    const cuentas = [0, 1, 2, 3, 4].map((paso) => {
      const vivas = tirasVivas(estadoDelPaso('arreglar', paso));
      return [vivas.length, vivas.filter((una) => pone(una) === 'NOP').length];
    });
    expect(cuentas).toEqual([
      [17, 1],
      [15, 1],
      [15, 3],
      [15, 4],
      [12, 0],
    ]);
  });

  it('entre el salto y su destino hay tantas parejas como dice su dato', () => {
    const contadas = lasDe('pareja', estadoDelPaso('contar-el-salto', 1));
    expect(contadas.map(pone)).toEqual(contadas.map((_, i) => String(i + 1)));
    const salto = elDeSiempre.bytecode.findIndex(([orden]) => orden === 'POP_JUMP_IF_FALSE');
    const [, , bytes = '', huecos = 0] = elDeSiempre.bytecode[salto] ?? [];
    expect(contadas).toHaveLength(Number.parseInt(bytes.slice(2), 16));
    const detras = (empiezan(elDeSiempre)[salto] ?? 0) + 2 + 2 * huecos;
    expect([detras, detras + 2 * contadas.length]).toEqual([14, 34]);
    const destino = lasDe('bytes', REPOSO)[empiezan(elDeSiempre).indexOf(34)];
    expect(destino?.en[2]).toBeCloseTo(el('salto-del-grafo/punta', REPOSO).en[2]);
  });

  it.each([
    ['contar-la-pila', 'como está', 7, [0, 1, 2, 3, 4, 5, 6]],
    ['parentesis', 'con paréntesis', 5, [3, 4]],
  ] as const)('«%s»: en la pila hay lo que deja cada instrucción', (caso, programa, x, cuales) => {
    const { pasos } = ejecutar(elCompilado(programa), x);
    for (const paso of cuales) {
      const estado = estadoDelPaso(caso, paso);
      const suyo = pasos.find(({ fila }) => fila === filaEncendida(estado));
      expect(enLaPila(estado), `paso ${String(paso + 1)}`).toEqual(suyo?.pila.map(comoEnPython));
    }
  });

  it('la división entre cero se queda con tres valores esperando', () => {
    const { pasos, da } = ejecutar(elCompilado('entre cero'), 7);
    const estado = estadoDelPaso('entre-cero', 3);
    expect(enLaPila(estado)).toEqual(pasos.at(-1)?.pila.map(comoEnPython));
    expect(filaEncendida(estado)).toBe((pasos.at(-1)?.fila ?? 0) + 1);
    expect(salidaDe('llamar')).toContain(da);
  });

  it('nunca hay más valores que los que dice el objeto, y da lo mismo que en Python', () => {
    for (const [programa, x, da] of [
      ['como está', 7, 'mitad(7) da 3.5'],
      ['como está', 5, 'mitad(5) da 0'],
      ['con paréntesis', 5, 'mitad(5) da 2.5'],
    ] as const) {
      const ejecutado = ejecutar(elCompilado(programa), x);
      expect(Math.max(...ejecutado.pasos.map(({ pila }) => pila.length))).toBe(elCompilado(programa).pila);
      expect(`mitad(${String(x)}) da ${ejecutado.da}`).toBe(da);
      expect(salidaDe('llamar')).toContain(da);
    }
    expect([5, 7].map((x) => ejecutar(elDeSiempre, x).pasos.length)).toEqual([7, 9]);
    expect(relatos).toContain('Con un 5 se ejecutan siete de las doce instrucciones, y con un 7, nueve');
  });

  it('en el archivo guardado están los números que lee Python en el suyo', () => {
    const [version = '', marcas = '', tamano = ''] = ['version', 'marcas', 'tamano-guardado'].map((id) =>
      pone(el(id, REPOSO)),
    );
    expect(salidaDe('guardar')).toContain(`versión ${version} y detrás b'\\r\\n' · marcas ${marcas}\n`);
    expect(salidaDe('guardar')).toContain(`y el tamaño también: True ${tamano}\n`);
    expect(elDeSiempre.texto.join('\n').length + 1).toBe(Number(tamano));
  });

  it.each([
    ['un-texto', 2, 'como está'],
    ['otro-nombre', 3, 'con otro nombre'],
    ['entre-cero', 4, 'entre cero'],
  ] as const)('«%s»: se subraya el trozo que dice Python', (caso, paso, titulo) => {
    const dicho = salidaDe('llamar')
      .split(/^(?=\[)/mu)
      .find((trozo) => trozo.startsWith(`[${titulo}]`) && trozo.includes('de la columna'));
    const [, de = NaN, a = NaN] = (/columna (\d+) a la (\d+)/u.exec(dicho ?? '') ?? []).map(Number);
    const estado = estadoDelPaso(caso, paso);
    const [marca, primera, trozo] = [el('marca', estado), el('linea-1', estado), el('trozo', estado)];
    if (!estaFuera(marca) || !estaFuera(trozo)) throw new TypeError('No hay ninguna marca');
    // Lo que mide una columna se saca de la primera línea, `def mitad(x):`, que son trece letras y empieza en la 0.
    const [{ texto, en, cuerpo } = { texto: '', en: [0, 0], cuerpo: 1 }] = primera.impresos ?? [];
    const largo = medirTexto(texto, { letra: 'codigo', peso: LETRAS.codigo.peso }, cuerpo) * PARTE_DE_LETRA;
    const enColumnas = (x: number): number => (x - (primera.en[0] + en[0] - largo / 2)) / (largo / 13);
    expect(enColumnas(marca.en[0] - marca.mide[0] / 2)).toBeCloseTo(de);
    expect(enColumnas(marca.en[0] + marca.mide[0] / 2)).toBeCloseTo(a);
  });
});

describe('lo que se cuenta', () => {
  const pasos = lamina.recorridos.flatMap((uno) => uno.pasos.map(({ texto }) => texto)).join('\n');
  const dicho = medido.pasos.map(({ salida }) => salida).join('\n');

  it.each([
    'ZeroDivisionError: division by zero',
    "NameError: name 'y' is not defined",
    "TypeError: '>' not supported between instances of 'str' and 'int'",
    'unterminated string literal (detected at line 2)',
    "expected ':'",
    "cannot access local variable 'total' where it is not associated with a value",
    "unsupported operand type(s) for +: 'NoneType' and 'int'",
  ])('el mensaje «%s» es el de Python', (mensaje) => {
    expect(`${relatos}\n${pasos}`).toContain(mensaje);
    expect(dicho).toContain(mensaje);
  });

  it.each([
    ['Sin una sola letra salen tres instrucciones, que son seis bytes', "'RETURN_VALUE'] 6 bytes"],
    ['`24 * 60 * 60` en lugar de 86400', 'LOAD_CONST 86400'],
    ['De `x>2*3` salen las mismas que de `x > 2 * 3`', 'x>2*3 da las mismas piezas: True'],
    ['`returnx`, en cambio, sería un nombre', "['returnx']"],
    ['Tampoco la habría con `3 > if`', "3 > if: ['3', '>', 'if']"],
    ['Con uno, con dos o con ocho por nivel salen los mismos', 'con 8 por nivel, los mismos bytes: True'],
    ['un error aparte, `TabError`', 'TabError: inconsistent use of tabs'],
    ['`x * 3 * 5` es 1.5000000000000002 y `x * 15` es 1.5', 'da 1.5000000000000002 y 0.1 * 15 da 1.5'],
    ['puede llegar a 4096 letras, y con 4097', "'=' * 4097, hecha al compilar: False"],
    ['Con `x > -6` la instrucción es `LOAD_CONST`', 'con un -6: LOAD_CONST -6'],
    ['En un `if x > 6 and x < 3:` no entra ningún número', 'x > 6 and x < 3 se queda: True'],
    ['Con `if False:`', 'if False y if 0, los mismos bytes: True'],
    ['`mitad(6)` da 0, mientras que `mitad(6.5)` da 3.25', 'de 6, de 6.5 y de 8: 0 3.25 4.0'],
    ['que pasaría de `0b` a `02`', "con //: ['0b 02']"],
    ['Si un mismo texto sale en diez sitios, se guarda una vez', "constantes: ('hola', 1.5, 300, None)"],
    ['`mitad(7)` sigue dando 3.5', 'con la lista vacía, mitad(7) da 3.5'],
    ['`distancia_recorrida_en_metros` en su lugar salen los mismos', "mismos bytes: True ('distancia_"],
    ['entre las instrucciones, la que escribe en su casilla', 'STORE_FAST sobra'],
    ['En `p.x`, la `x` es el nombre de un campo', "p.x: ('x',)"],
    ['Si llamara a `print`, aquí pondría `print`', "print: ('print',)"],
    ['Con `LIMITE = 6` fuera de la función', 'LIMITE: LOAD_GLOBAL LIMITE'],
    ['hubiera 28 renglones con una división cada uno, habría que saltar 253', '28 líneas: salta 253 huecos'],
    ['Con 29 son 262', '29 líneas: salta 262 huecos y se escribe 45 01 64 06'],
    ['En el archivo pone `2 * 4`, y `mitad(7)` da 3.5', 'en el archivo pone if x > 2 * 4:\n'],
    ['En `a / b + c / d`, `division by zero` no dice', 'a / b + c / d con la d a cero, se subraya c / d'],
    ['con 7, 5, 7 y 7, las cuatro del final son 0, 1, 0 y 0', 'llamarla con 7, 5, 7 y 7: 0101010101010100'],
  ])('«%s»', (escrito, impreso) => {
    expect(relatos).toContain(escrito);
    expect(dicho).toContain(impreso);
  });

  it('cuántas instrucciones y cuántos bytes salen de cada programa, o cuántas piezas', () => {
    const cuenta = programas.map((uno) =>
      'arbol' in uno
        ? `${uno.programa}: ${String(uno.bytecode.length)} en ${String(uno.bytes)}`
        : `${uno.programa}: ${String(uno.piezas.length)} piezas`,
    );
    expect(cuenta).toEqual([
      'como está: 12 en 38',
      'sin una comilla: 11 piezas',
      'sin los dos puntos: 27 piezas',
      'sin sangrar: 26 piezas',
      'a medio sangrar: 22 piezas',
      'con un comentario: 12 en 38',
      'con paréntesis de más: 12 en 38',
      'con paréntesis: 15 en 60',
      'con un 6: 12 en 38',
      'con un 4: 12 en 38',
      'con otro nombre: 12 en 46',
      'entre cero: 14 en 52',
      'cien por tres: 12 en 38',
      'la x delante: 15 en 68',
      'la x detrás: 13 en 54',
      'sin el último return: 12 en 38',
      'con un cero: 4 en 8',
    ]);
  });

  it('el apunte del 6 se lee a mano como se cuenta', () => {
    const fila = elDeSiempre.bytecode.findIndex(([, , bytes]) => bytes === '5e06');
    const [, , , , linea, de, a] = elDeSiempre.bytecode[fila] ?? [];
    const apuntado = lasDe('apunte', { ...hecho('como está'), enBytes: true }).map(pone);
    expect(apuntado).toContain('88 35');
    expect(relatos).toContain('es `88 35`');
    const [primero = 0, segundo = 0] = ['88', '35'].map((byte) => Number.parseInt(byte, 16));
    expect(primero.toString(2)).toBe('10001000');
    const columna = 8 * ((primero >> 3) & 0b1111) + (segundo >> 4);
    expect([columna, columna + (segundo & 0b1111)]).toEqual([de, a]);
    expect((primero & 0b111) + 1).toBe(1);
    // En los apuntes de esta clase no va la línea, y es la misma que la de la instrucción de antes.
    expect(elDeSiempre.bytecode[fila - 1]?.[4]).toBe(linea);
  });

  it('sin el archivo, el mensaje da la línea y no enseña el renglón', () => {
    const [, mensajes = ''] = salidaDe('preguntas').split('[sin el archivo]\n');
    const dos = mensajes.split('ya no está mitad.py:\n');
    expect(dos.map((uno) => [uno.includes('line 2'), uno.includes('if x > 2 * 3:')])).toEqual([
      [true, true],
      [true, false],
    ]);
  });
});

describe('se lee', () => {
  const { casos } = planoDe(lamina, leerMontaje({ montaje, REPOSO, estadoDelPaso }));

  /** En un teléfono no caben a la vez los bytes y el grafo. De la tira de una instrucción asoma el final, al lado de los suyos. */
  const DEL_OBJETO = ['objeto', 'bytecode', 'tamano-de-pila', 'salto-contado'];
  const quedaAlLado = ({ id }: Solido, pieza: string): boolean =>
    id.startsWith('tira-') && DEL_OBJETO.includes(pieza);

  it.each(lamina.recorridos)('«$id»: lo que se enciende se ve entero y se lee', ({ id: caso, pasos }) => {
    const mal = Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto }]) =>
      aSuTamano(casos[caso] ?? [], tamano, alto / PAPELES[tamano].alto).flatMap(({ pose }, paso) => {
        if (pose === undefined) throw new RangeError(`El paso ${String(paso + 1)} no tiene cámara`);
        const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
        const dentro = (lugar: V3): boolean => {
          const { x, y } = mirada.proyector(lugar);
          return x > -1 && y > -1 && x < ancho + 1 && y < alto + 1;
        };
        const encendidos = montaje(estadoDelPaso(caso, paso)).solidos.filter(({ luz = 0 }) => luz === 1);
        return encendidos.flatMap((solido) => {
          const alLado = tamano === 'estrecho' && quedaAlLado(solido, pasos[paso]?.pieza ?? '');
          return letrerosDe([solido])
            .filter(
              (letrero) =>
                altoDeLetra(letrero, mirada) < SE_QUITA ||
                (!alLado && !esquinasDelLetrero(letrero).every(dentro)),
            )
            .map(({ texto }) => `${ventana}, paso ${String(paso + 1)}: ${texto}`);
        });
      }),
    );
    expect(mal).toEqual([]);
  });
});
