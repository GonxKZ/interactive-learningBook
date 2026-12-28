/**
 * Que lo que se ve en cada uno de los cinco caminos sea lo que dieron los programas de verdad, los de
 * `ejemplos/lenguaje-e-implementacion/cinco-caminos` y los que ya enseñaba el capítulo.
 */
import { describe, expect, it, test } from 'vitest';
import { PASOS, REPOSO } from '../../contenido/laminas/lam-del-texto-a-la-ejecucion/casos.ts';
import type { Estado } from '../../contenido/laminas/lam-del-texto-a-la-ejecucion/casos.ts';
import { montaje } from '../../contenido/laminas/lam-del-texto-a-la-ejecucion/montaje.ts';
import { RELATOS } from '../../contenido/laminas/lam-del-texto-a-la-ejecucion/relatos.ts';
import caminos from '../../ejemplos/lenguaje-e-implementacion/cinco-caminos/resultados.json' with { type: 'json' };
import conYSin from '../../ejemplos/lenguaje-e-implementacion/con-y-sin/resultados.json' with { type: 'json' };
import hilos from '../../ejemplos/lenguaje-e-implementacion/runtime/resultados.json' with { type: 'json' };
import trazas from '../../ejemplos/lenguaje-e-implementacion/trazas/resultados.json' with { type: 'json' };
import v8 from '../../ejemplos/lenguaje-e-implementacion/v8/resultados.json' with { type: 'json' };

interface Grabado {
  readonly pasos: readonly { readonly id: string; readonly salida: string }[];
}
const loQueDijo = ({ pasos }: Grabado, cual: string): string => {
  const paso = pasos.find(({ id }) => id === cual);
  if (paso === undefined) throw new Error(`No se grabó el paso ${cual}`);
  return paso.salida.trimEnd();
};
const paso = (caso: string, numero: number): Estado => {
  const estado = PASOS[caso]?.[numero - 1];
  if (estado === undefined) throw new Error(`No hay paso ${String(numero)} en ${caso}`);
  return estado;
};
/** Lo que se lee en los sólidos cuyo nombre empieza así, en orden. */
const seLee = (estado: Estado, empieza: string): readonly string[] =>
  montaje(estado)
    .solidos.filter(({ id }) => id.startsWith(empieza))
    .flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));
const relato = (pieza: string): string =>
  (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');

/** El bucle de la hoja, hecho aquí: lo que vale `s` antes de la vuelta de `i`, y al acabarla. */
const cuenta = (hasta: number): number =>
  Array.from({ length: hasta }, (_, i) => (i % 10 === 0 ? 0 : i)).reduce((s, i) => s + i, 0);

describe('los cinco caminos', () => {
  it('dan 56', () => {
    expect(cuenta(12)).toBe(56);
    expect(loQueDijo(caminos, 'arbol')).toContain('s = 56 | llamadas: 10 | visitas: 30');
    expect(loQueDijo(caminos, 'mismo').split('\n')).toEqual(['s = 56', 's = 56', 's = 56']);
    expect(loQueDijo(caminos, 'vueltas')).toContain('\ns = 56\n');
    const { da } = paso('los-cinco-dan-lo-mismo', 5);
    expect(Object.values(da ?? {})).toEqual(Array.from({ length: 5 }, () => 's = 56'));
  });

  it('el de C ya no lleva el bucle', () => {
    // 0x38 es 56, y no queda ni una suma ni una comparación.
    expect(loQueDijo(caminos, 'cuenta-hecha')).toMatch(/^\s*movl\s+\$0x38, %esi$/u);
  });

  it('lo que valen `i` y `s` en cada paso es lo que valen en el programa', () => {
    const vistos = Object.entries(PASOS)
      .filter(([caso]) => caso !== 'una-guarda-que-falla-mucho')
      .flatMap(([, estados]) => estados)
      .flatMap(({ valores: [i = '', s = ''] }) =>
        i.startsWith('i = ') ? [[Number(i.slice(4)), Number(s.slice(4))] as const] : [],
      );
    expect(vistos.length).toBeGreaterThan(8);
    // En la hoja está `s` antes de la vuelta o después de ella.
    for (const [i, s] of vistos) expect([cuenta(i), cuenta(i + 1)]).toContain(s);
    // Con mil vueltas, igual.
    expect(paso('una-guarda-que-falla-mucho', 1).valores).toEqual(['i = 30', `s = ${String(cuenta(30))}`]);
    expect(paso('una-guarda-que-falla-mucho', 3).valores).toEqual(['i = 40', `s = ${String(cuenta(40))}`]);
  });
});

it('la máquina solo tiene una instrucción de `suma` entre manos cuando está sumando', () => {
  const conElBucle = Object.values(PASOS)
    .flat()
    .flatMap(({ habla, valores: [i = ''], va }) =>
      habla === 'maquina/bucle' && i.startsWith('i = ') ? [{ i: Number(i.slice(4)), va }] : [],
    );
  expect(conElBucle.length).toBeGreaterThan(2);
  for (const { i, va } of conElBucle) expect(va === 'ninguna').toBe(i % 10 === 0 || i >= 12);
});

describe('el árbol', () => {
  it('se visita tres veces para sumar 3 y 4', () => {
    expect(loQueDijo(caminos, 'arbol')).toContain('suma(3, 4) = 7 | visitas: 3');
    const ultimo = paso('tres-mas-cuatro-en-el-arbol', 4);
    expect(ultimo.nodos).toEqual({ a: '3', b: '4', '+': '7' });
    expect(ultimo.da).toEqual({ arbol: '3 visitas' });
  });
  it('y treinta en el bucle, que acaba sumando 45 y 11', () => {
    const { nodos, da } = paso('diez-llamadas-y-un-arbol', 3);
    expect(nodos).toEqual({ a: String(cuenta(11)), b: '11', '+': '56' });
    expect(da).toEqual({ arbol: '30 visitas' });
  });
  it('demasiado hondo, deja al intérprete sin pila', () => {
    const dijo = loQueDijo(caminos, 'arbol');
    expect(dijo).toContain('100 sumas, una dentro de otra: 101');
    expect(dijo).toContain('10000 sumas, una dentro de otra: se acaba la pila');
    expect(relato('arbol/interprete')).toContain('Con cien sumas');
    expect(relato('arbol/interprete')).toContain('Con diez mil');
  });
});

describe('la máquina virtual', () => {
  /** Sin el número del hueco, que en el dibujo no está. */
  const instrucciones = (dijo: string): readonly string[] =>
    dijo.split('\n').map((linea) => linea.replaceAll(/\s+/gu, ' ').replace(/, \[\d+\]$/u, ''));

  it('hace las tres instrucciones de V8, y las del texto cambiado', () => {
    expect(seLee(REPOSO, 'bytecode-')).toEqual(instrucciones(loQueDijo(v8, 'bytecode')));
    expect(seLee(paso('arrancarlo-otra-vez', 5), 'bytecode-')).toEqual(
      instrucciones(loQueDijo(caminos, 'al-reves')),
    );
  });
  it('traduce cuando el texto ha cambiado, y si no usa lo guardado', () => {
    const traduce = loQueDijo(caminos, 'guardado')
      .split('\n')
      .map((linea) => linea.endsWith('lo traduce y lo guarda'));
    expect(traduce).toEqual([true, false, true, false]);
    const deLaLamina = [2, 3, 5].map((i) => paso('arrancarlo-otra-vez', i).viene === 'traducido');
    expect(deLaLamina).toEqual([true, false, true]);
  });
  it('el bytecode son seis bytes y el código de C, cuatro', () => {
    // Desde la primera hasta la última, que está en el 5 y ocupa uno.
    expect(loQueDijo(v8, 'bytecode').split('\n').at(-1)).toMatch(/^5\s+Return$/u);
    expect(relato('maquina/bytecode')).toContain('En total son seis.');
  });
});

describe('el ejecutable', () => {
  const bytesDe = (procesador: string): string =>
    (
      loQueDijo(caminos, 'otro-procesador')
        .split('\n')
        .find((linea) => linea.startsWith(`${procesador}: `)) ?? ''
    )
      .slice(procesador.length + 2)
      .replaceAll(' ', '');

  test.each([
    ['x86_64', REPOSO],
    ['aarch64', paso('llevarlo-a-un-arm', 3)],
  ] as const)('en %s son los bytes que escribe Clang', (procesador, estado) => {
    const leidos = seLee(estado, 'ejecutable-').join(' ');
    expect(leidos.replaceAll(' ', '')).toBe(bytesDe(procesador));
    // Y en el relato están en el mismo orden.
    const enElRelato = [...relato('antes/ejecutable').matchAll(/`([0-9a-f]{2}(?: [0-9a-f]{2})*)`/gu)].map(
      ([, bytes = '']) => bytes,
    );
    expect(enElRelato.join(' ')).toContain(leidos);
  });
  it('el de un ARM no arranca en un x86', () => {
    expect(loQueDijo(caminos, 'otro-procesador')).toContain('no arranca en este ordenador');
  });
});

describe('lo que compila funciones', () => {
  const escalones = { SignedSmall: 'enteros', Number: 'números', Any: 'de todo' };

  it('apunta los tres escalones de V8', () => {
    const vistos = [...loQueDijo(v8, 'apunte').matchAll(/BinaryOp:(\w+)/gu)].map(([, cual]) => cual);
    expect(vistos).toEqual(['None', ...Object.keys(escalones)]);
    const [antes, despues] = loQueDijo(caminos, 'apunta').split('\n');
    expect([antes, despues]).toEqual(['BinaryOp:SignedSmall', 'BinaryOp:Number']);
    expect(paso('una-suma-que-no-cabe', 1).visto).toBe(escalones.SignedSmall);
    expect(paso('una-suma-que-no-cabe', 4).visto).toBe(escalones.Number);
    expect(paso('llega-un-texto', 4).visto).toBe(escalones.Any);
    for (const [deV8, nuestro] of Object.entries(escalones)) {
      expect(relato('funciones/visto')).toContain(`\`${deV8}\``);
      expect(relato('funciones/visto')).toContain(`«${nuestro}»`);
    }
  });
  it('vuelve a la instrucción 2, tanto si llega un texto como si no cabe', () => {
    expect(loQueDijo(v8, 'traza')).toMatch(/reason: not a Smi\).*bytecode offset 2,/u);
    const noCabe = loQueDijo(caminos, 'no-cabe');
    expect(noCabe).toMatch(/reason: overflow\).*bytecode offset 2,/u);
    expect(seLee(REPOSO, 'vuelta')[0]).toBe('sigue en 2');
    const [primero = '', segundo = ''] = paso('una-suma-que-no-cabe', 3).valores.map((x) => x.slice(4));
    expect(paso('una-suma-que-no-cabe', 3).da).toEqual({
      maquina: `da ${String(Number(primero) + Number(segundo))}`,
    });
    expect(noCabe.split('\n').at(-1)).toBe(String(Number(primero) + Number(segundo)));
  });
  it('escribe dieciséis instrucciones, y una suma', () => {
    const [deCorrido = ''] = loQueDijo(v8, 'codigo').split('…');
    const todas = deCorrido.trimEnd().split('\n');
    expect(todas).toHaveLength(16);
    expect(todas.filter((linea) => linea.includes('addl'))).toHaveLength(1);
  });
  it('con un bucle largo gasta la novena parte, y con uno corto, más', () => {
    const veces = [...loQueDijo(conYSin, 'node').matchAll(/(\d+)\s+([\d.]+) veces/gu)].map(
      ([, vueltas, cuantas]) => [Number(vueltas), Number(cuantas)] as const,
    );
    const de = new Map(veces);
    expect(Math.round(de.get(50_000_000) ?? 0)).toBe(9);
    expect(de.get(1000)).toBeLessThan(1);
  });
});

describe('lo que compila vueltas', () => {
  const quien = new Map(
    [...loQueDijo(caminos, 'vueltas').matchAll(/^i = +(\d+) {2}(.+)$/gmu)].map(([, i, hace]) => [
      `i = ${i ?? ''}`,
      hace,
    ]),
  );
  test.each([
    ['un-bucle-grabado', 1, 'el intérprete'],
    ['un-bucle-grabado', 2, 'el intérprete, y se graba'],
    ['un-bucle-grabado', 3, 'la traza'],
    ['un-bucle-grabado', 4, 'la traza'],
    ['la-vuelta-del-diez', 1, 'la traza hasta «r», y el intérprete desde la 3'],
    ['la-vuelta-del-diez', 3, 'la traza hasta «c», y el intérprete desde la 6'],
  ] as const)('%s, paso %i: la da %s', (caso, numero, hace) => {
    const [i = ''] = paso(caso, numero).valores;
    expect(quien.get(i)).toBe(hace);
  });
  it('las seis operaciones son las que grabó el intérprete', () => {
    const grabadas = loQueDijo(trazas, 'solo-traza')
      .split('\n')
      .slice(0, 6)
      .map((linea) => (linea.includes('guarda') ? 'guarda' : linea.replace(/^.*? = /u, '')));
    expect(seLee(REPOSO, 'traza-')).toEqual(grabadas);
  });
  it('las cuentas de mil vueltas', () => {
    const dijo = loQueDijo(caminos, 'vueltas');
    expect(dijo).toContain('mil vueltas con una traza: s = 450000, 896 enteras y 100 salidas');
    expect(dijo).toContain('mil vueltas con otra en la guarda: s = 450000, 992 enteras y 4 salidas');
    expect(relato('trazas/codigo')).toContain('da enteras 896. De otras cien se sale');
    expect(relato('trazas/guarda')).toContain('solo se vuelve a la máquina cuatro veces');
    expect(2 ** 10).toBe(1024);
  });
  it('sin la primera guarda saldrían 66', () => {
    expect(cuenta(12) + 10).toBe(66);
    expect(relato('trazas/guarda')).toContain('saldrían 66 en vez de 56');
  });
});

describe('lo que acompaña al programa', () => {
  const objetos = (caso: string, numero: number): readonly string[] => seLee(paso(caso, numero), 'objeto-');
  const siguen = (cuando: string): readonly string[] => {
    const renglones = loQueDijo(caminos, 'recolector').split('\n');
    const suyo = renglones.find((renglon) => renglon.startsWith(cuando)) ?? '';
    return suyo.replace(/^[^:]*: +/u, '').split(', ');
  };

  it('el recolector deja los dos que se usan', () => {
    expect(objetos('pasa-el-recolector', 1)).toEqual(siguen('antes de que pase'));
    expect(objetos('pasa-el-recolector', 3)).toEqual(siguen('después'));
  });
  it('la clase se carga al llegar a la llamada, y si falta se nota allí', () => {
    const [principal, empieza, suma, primera] = loQueDijo(caminos, 'java').split('\n');
    expect([principal, empieza, suma, primera]).toEqual([
      'Principal (cargada)',
      'empieza',
      'Suma (cargada)',
      '7',
    ]);
    expect(paso('cargar-al-usar', 3).da).toEqual({ maquina: `da ${primera ?? ''}` });
    const [antes, error] = loQueDijo(caminos, 'falta').split('\n');
    expect(antes).toBe('empieza');
    expect(error).toContain('NoClassDefFoundError: Suma');
  });
  it('el error sube de `suma` a `bucle` y de `bucle` a `main`', () => {
    const estaba = [...loQueDijo(caminos, 'java').matchAll(/estaba en (\w+)/gu)]
      .map(([, cual]) => cual)
      .filter((cual) => cual !== 'addExact');
    const arriba = [1, 2, 3].map((i) => paso('un-error-que-sube', i).pila?.at(-1));
    expect(arriba).toEqual(estaba);
    expect(loQueDijo(caminos, 'java')).toMatch(/30\s+41\s+44\s+Class java\/lang\/ArithmeticException/u);
    expect(relato('runtime/excepciones')).toContain('entre las instrucciones 30 y 41');
  });
  it('un saludo, y los hilos de cada uno', () => {
    expect([...loQueDijo(hilos, 'hilos').matchAll(/soy (\d+)/gu)].map(([, n]) => n)).toEqual([
      '1',
      '1',
      '7',
      '19',
    ]);
  });
});
