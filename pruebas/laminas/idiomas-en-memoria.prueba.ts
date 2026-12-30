/** Lo que se ve en los ladrillos es lo que imprimieron los ejemplos del capítulo, y las cuentas de los letreros salen. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { estadoDelPaso } from '#contenido/laminas/lam-idiomas-en-memoria/casos.ts';
import { deCerca } from '#contenido/laminas/lam-idiomas-en-memoria/de-cerca.ts';
import type { Bandeja, Cosa, Escena } from '#contenido/laminas/lam-idiomas-en-memoria/de-cerca.ts';
import { bloqueDe } from '#contenido/laminas/lam-idiomas-en-memoria/escenas-de-cpp.ts';
import { BITS } from '#contenido/laminas/lam-idiomas-en-memoria/escenas-de-rust.ts';
import lamina from '#contenido/laminas/lam-idiomas-en-memoria/lamina.ts';

const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
/** Lo que imprimió un ejemplo del capítulo. */
function salidaDe(ejemplo: string, paso: string): string {
  const ruta = `../../ejemplos/idiomas-de-cpp-y-rust/${ejemplo}/resultados.json`;
  const { pasos } = RESULTADOS.parse(JSON.parse(readFileSync(resolve(import.meta.dirname, ruta), 'utf8')));
  const salida = pasos.find(({ id }) => id === paso)?.salida;
  if (salida === undefined) throw new Error(`«${ejemplo}» no tiene el paso «${paso}»`);
  return salida;
}
/** Los números de un renglón de lo que imprimió, con la coma o el punto que llevaran. */
const numerosTras = (texto: string, salida: string): readonly number[] =>
  (salida.split('\n').find((renglon) => renglon.startsWith(texto)) ?? '')
    .slice(texto.length)
    .match(/-?\d+(?:[.,]\d+)?/gu)
    ?.map((numero) => Number(numero.replace(',', '.'))) ?? [];

function escenaDe(caso: string, paso: number): Escena {
  const estado = estadoDelPaso(caso, paso);
  if (estado.en === 'mesa') throw new Error(`«${caso}» se cuenta con todos en la mesa`);
  return estado.escena;
}
const DE_CERCA = lamina.recorridos
  .filter(({ id }) => id !== 'una-chispa-por-dentro')
  .flatMap(({ id, pasos }) =>
    pasos.map((_, paso) => [`${id}/${String(paso + 1)}`, escenaDe(id, paso)] as const),
  );

const cosasDe = ({ bandejas }: Escena): readonly Cosa[] => bandejas.flatMap(({ cosas }) => cosas);
function cosa(escena: Escena, cual: string): Cosa {
  const hallada = cosasDe(escena).find(({ id }) => id === cual);
  if (hallada === undefined) throw new Error(`no hay ningún «${cual}»`);
  return hallada;
}
/** El número que pone en lo último que dice. */
const vale = (escena: Escena, cual: string): number =>
  Number((cosa(escena, cual).dice.at(-1) ?? '').replace('−', '-').replace(',', '.'));
const vector = (escena: Escena, cual: string): readonly number[] =>
  [0, 1, 2, 3].map((i) => vale(escena, `${cual}-${String(i)}`));
/** Los bytes que ocupan los ladrillos de una bandeja, sin contar los letreros ni lo que ya no está. */
const BYTES = new Set(['direccion', 'dato', 'malloc', 'marca', 'sobra']);
const ocupa = ({ cosas }: Bandeja): number =>
  cosas.filter(({ clase }) => BYTES.has(clase)).reduce((suma, { en: [, , bytes] }) => suma + bytes, 0);
function bandeja(escena: Escena, cual: string): Bandeja {
  const hallada = escena.bandejas.find(({ id }) => id === cual);
  if (hallada === undefined) throw new Error(`no hay ninguna bandeja «${cual}»`);
  return hallada;
}
const rotulosDe = (escena: Escena, cual: string): readonly string[] =>
  bandeja(escena, cual).rotulos.map(([texto]) => texto);

describe.each(DE_CERCA)('%s', (_, escena) => {
  it('en cada fila caben dieciséis bytes y ninguna cosa pisa a la siguiente', () => {
    for (const { cosas, filas } of escena.bandejas)
      filas.forEach((__, fila) => {
        const suyas = cosas.filter(({ en }) => en[0] === fila).toSorted((a, b) => a.en[1] - b.en[1]);
        suyas.reduce((libre, { en: [, desde, bytes] }) => {
          expect(desde).toBeGreaterThanOrEqual(libre - 1e-9);
          return desde + bytes;
        }, 0);
        const [, desde = 0, bytes = 0] = suyas.at(-1)?.en ?? [];
        expect(desde + bytes).toBeLessThanOrEqual(16);
      });
  });

  it('los hilos van de una cosa a otra, y se enciende algo que está', () => {
    const cosas = cosasDe(escena).map(({ id }) => id);
    const hilos = escena.hilos ?? [];
    for (const { de, a } of hilos) expect(cosas).toEqual(expect.arrayContaining([de[0], a[0]]));
    const chispas = escena.suelo?.chispas.map((__, i) => `suelo/chispa-${String(i)}`) ?? [];
    const visibles = [
      ...cosas,
      ...hilos.map(({ id }) => id),
      ...(escena.fichas ?? []).map(({ id }) => id),
      ...chispas,
      ...(escena.suelo === undefined ? [] : ['suelo/caja']),
    ];
    expect(visibles).toEqual(expect.arrayContaining([...(escena.luces ?? [])]));
  });
});

describe('la chispa', () => {
  it('el bloque es un múltiplo de 16 en el que cabe lo que se pide, lo de `malloc` y poco más', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10_000 }), (datos) => {
        const bloque = bloqueDe(datos);
        expect(bloque % 16).toBe(0);
        expect(bloque).toBeGreaterThanOrEqual(datos + 8);
        expect(bloque - datos - 8).toBeLessThan(datos < 9 ? 24 : 16);
      }),
    );
  });

  it('mide 20 bytes a la vista y 40 escondida, como dice el ejemplo', () => {
    const cuesta = salidaDe('precio', 'cuesta');
    const [aLaVista = 0] = numerosTras('a la vista', cuesta);
    const [puntero = 0, todo = 0] = numerosTras('con un puntero', cuesta);
    const escena = escenaDe('preguntar-la-altura', 0);
    const datos = [0, 1, 2, 3, 4].map((i) => cosa(escena, `chispa/dentro-${String(i)}`).en[2]);
    expect(datos.reduce((a, b) => a + b, 0)).toBe(aLaVista);
    expect([ocupa(bandeja(escena, 'pila')), ocupa(bandeja(escena, 'monton'))]).toEqual([
      puntero,
      todo - puntero,
    ]);
    expect(todo - puntero).toBe(bloqueDe(aLaVista));
  });

  it('con el brillo cabe en el mismo bloque, y con el giro hace falta el siguiente', () => {
    const tamanos = [0, 1].map((paso) => vale(escenaDe('otra-variable', paso), 'chispa/cabecera') - 1);
    expect(tamanos).toEqual([bloqueDe(24), bloqueDe(28)]);
    expect([0, 1].map((paso) => ocupa(bandeja(escenaDe('otra-variable', paso), 'monton')))).toEqual(tamanos);
  });

  it('desde el nivel se ve un bloque cerrado, y desde `chispa.cpp`, el mismo abierto', () => {
    const [sinEl, declarado, escrito] = [0, 1, 2].map((paso) =>
      escenaDe('quien-escribe-el-destructor', paso),
    );
    if (sinEl === undefined || declarado === undefined || escrito === undefined)
      throw new Error('faltan pasos');
    for (const escena of [sinEl, declarado]) {
      const { cosas, filas } = bandeja(escena, 'monton');
      expect(cosas.map(({ clase, en: [, , bytes], filas: suyas }) => [clase, bytes, suyas])).toEqual([
        ['tapado', 16, filas.length],
      ]);
    }
    expect(ocupa(bandeja(escrito, 'monton'))).toBe(bloqueDe(20));
    expect(bandeja(escrito, 'monton').filas).toEqual(bandeja(sinEl, 'monton').filas);
  });
});

describe('las curvas', () => {
  /** La media de 64 valores de una recta que va de 1 a `hasta`. */
  const media = (hasta: number): number =>
    Array.from({ length: 64 }, (_, i) => 1 + ((hasta - 1) * (i + 0.5)) / 64).reduce((a, b) => a + b, 0) / 64;

  it('miden lo que dice el ejemplo, y crecen de 8 en 8 y de 4 en 4', () => {
    const cuesta = salidaDe('crtp', 'cuesta');
    const [conTabla = 0] = numerosTras('funciones virtuales', cuesta);
    const [conCrtp = 0] = numerosTras('CRTP', cuesta);
    const medidas = [0, 1, 2].map((paso) => {
      const escena = escenaDe('mas-numeros', paso);
      return [ocupa(bandeja(escena, 'virtual')), ocupa(bandeja(escena, 'recurrente'))];
    });
    expect(medidas).toEqual([
      [conTabla, conCrtp],
      [16, 8],
      [24, 12],
    ]);
  });

  it('las instrucciones y los bytes de código son los del ejemplo', () => {
    const cuesta = salidaDe('crtp', 'cuesta');
    const { fichas = [], ...escena } = escenaDe('la-media-de-las-dos-maneras', 2);
    const suyas = [numerosTras('funciones virtuales', cuesta), numerosTras('CRTP', cuesta)];
    expect(fichas.map(({ cuantas }) => cuantas)).toEqual(suyas.map(([, , , instrucciones]) => instrucciones));
    const enPapel = ['virtual', 'recurrente'].flatMap((cual) =>
      rotulosDe(escena, cual).map((texto) => Number.parseFloat(texto.replace(',', '.'))),
    );
    expect(enPapel).toEqual(suyas.flatMap(([, , codigo, instrucciones]) => [instrucciones, codigo]));
  });

  it('al cuarto de su vida, la recta va por 0,75 y el escalón sigue en 1', () => {
    const recta = escenaDe('la-misma-llamada', 2);
    const escalon = escenaDe('la-misma-llamada', 3);
    expect(vale(recta, 'respuesta')).toBe(1 + (vale(recta, 'virtual/dato') - 1) * 0.25);
    expect(vale(escalon, 'respuesta')).toBe(vale(escalon, 'virtual/dato') > 0.25 ? 1 : 0);
  });

  it('el parpadeo que se toma por una recta da una media de 4,5', () => {
    const escena = escenaDe('la-base-equivocada', 1);
    expect(vale(escena, 'ficha')).toBeCloseTo(media(vale(escena, 'recurrente/dato')), 9);
    expect(media(0)).toBeCloseTo(0.5, 9);
  });

  it('la que olvida `en` mide lo mismo que las demás, y la función que falta no aparece nunca', () => {
    const pasos = [0, 1].map((paso) => escenaDe('la-que-olvida-en', paso));
    for (const escena of pasos) {
      expect(rotulosDe(escena, 'pila')).toContain(`${String(ocupa(bandeja(escena, 'pila')))} bytes`);
      expect(cosa(escena, 'en').clase).toBe('huella');
    }
    expect(pasos.map((escena) => cosa(escena, 'media').clase)).toEqual(['huella', 'papel']);
  });
});

describe('la fuerza', () => {
  it('mide 8 bytes, y dentro del modelo el peso son 4', () => {
    const [fuerza, peso] = numerosTras('sizeof(Fuerza)', salidaDe('borrado', 'ocupa'));
    const escena = escenaDe('preguntar-a-la-fuerza', 0);
    expect(ocupa(bandeja(escena, 'pila'))).toBe(fuerza);
    expect(cosa(escena, 'fuerza/peso').en[2]).toBe(peso);
  });

  it('en ningún momento hay un puntero sin su modelo, salvo la que se ha movido, que tiene un 0', () => {
    for (const { id, pasos } of lamina.recorridos.filter(({ id: caso }) => caso.endsWith('-la-fuerza')))
      pasos.forEach((_, paso) => {
        const escena = escenaDe(id, paso);
        const punteros = cosasDe(escena).filter(({ id: cual }) => cual.startsWith('fuerza/puntero'));
        const suyos = punteros.filter(({ clase }) => clase === 'direccion');
        const conHilo = (escena.hilos ?? []).map(({ de: [cual] }) => cual);
        for (const { id: cual, dice } of suyos) expect(conHilo.includes(cual)).toBe(dice.at(-1) !== '0');
      });
  });

  it('un peso, un viento, un imán y el vector que los tiene gastan lo que imprimió el ejemplo', () => {
    const [, gastados] = numerosTras('Fuerza, el tipo borrado', salidaDe('borrado', 'ocupa'));
    const [fuerza = 0] = numerosTras('sizeof(Fuerza)', salidaDe('borrado', 'ocupa'));
    const enElMonton = (caso: string, paso: number) => ocupa(bandeja(escenaDe(caso, paso), 'monton'));
    const modelos = [
      enElMonton('preguntar-a-la-fuerza', 0),
      enElMonton('un-viento-en-su-sitio', 2),
      enElMonton('pedirle-otra-cosa', 0),
    ];
    const bloques = [...modelos, fuerza * modelos.length].map(bloqueDe);
    expect(bloques.reduce((a, b) => a + b, 0)).toBe(gastados);
  });
});

describe('la cuenta', () => {
  it.each(['hacer-la-cuenta', 'cambiar-un-lado'])(
    'en «%s» lo que se escribe en `y` es la suma de ahora',
    (caso) => {
      const pasos = lamina.recorridos.find(({ id }) => id === caso)?.pasos.length ?? 0;
      const escena = escenaDe(caso, pasos - 1);
      const [a, b, y] = [vector(escena, 'a'), vector(escena, 'b'), vector(escena, 'y')];
      expect(y).toEqual(a.map((uno, i) => uno + (b[i] ?? Number.NaN)));
    },
  );

  it('detrás del vector corto están el hueco de su bloque y el tamaño del siguiente, y se suman', () => {
    const escena = escenaDe('uno-mas-corto', 2);
    const suyos = (cual: string) =>
      cosasDe(escena)
        .filter(({ id }) => id.startsWith(`${cual}-`))
        .map(({ id }) => vale(escena, id));
    const [a, b, detras, y] = [suyos('a'), suyos('b'), suyos('detras'), suyos('y')];
    const hueco = bloqueDe(8 * b.length) - 8 - 8 * b.length;
    expect(detras).toEqual([...Array.from({ length: hueco / 8 }, () => 0), bloqueDe(8 * y.length) + 1]);
    /** Lo que sale al leer como `double` los 8 bytes de un entero. */
    const comoDouble = (entero: number): number =>
      new Float64Array(new BigUint64Array([BigInt(entero)]).buffer)[0] ?? Number.NaN;
    expect(y).toEqual(a.map((uno, i) => uno + ([...b, ...detras.map(comoDouble)][i] ?? Number.NaN)));
  });

  it('ocupa los 16 bytes de sus dos direcciones', () => {
    expect(salidaDe('expresiones', 'tipo')).toContain('16 bytes');
    for (const caso of ['hacer-la-cuenta', 'guardada-para-luego', 'uno-mas-corto'])
      expect(ocupa(bandeja(escenaDe(caso, 0), 'cuenta'))).toBe(16);
  });
});

describe('la guarda', () => {
  it('mide lo que dice el ejemplo con una captura y con tres', () => {
    const medidas = numerosTras('scope_exit', salidaDe('guarda', 'ocupa'));
    const pilas = [0, 1].map((paso) => bandeja(escenaDe('lo-que-lleva-la-accion', paso), 'pila'));
    expect(pilas.map(ocupa)).toEqual(medidas);
    expect(pilas.map(({ rotulos }) => rotulos.at(-1)?.[0])).toEqual(medidas.map((n) => `${String(n)} bytes`));
  });

  it('al salir solo resta si sigue activa', () => {
    const abiertos = (caso: string, paso: number) => vale(escenaDe(caso, paso), 'abiertos');
    expect([abiertos('falla-al-escribir', 1), abiertos('falla-al-escribir', 2)]).toEqual([4, 3]);
    expect([abiertos('todo-ha-ido-bien', 1), abiertos('todo-ha-ido-bien', 2)]).toEqual([4, 4]);
    expect([abiertos('nadie-la-suelta', 0), abiertos('nadie-la-suelta', 1)]).toEqual([4, 3]);
    expect(vale(escenaDe('todo-ha-ido-bien', 1), 'guarda/activa')).toBe(0);
  });
});

describe('los de Rust', () => {
  const registro = (escena: Escena): number =>
    Array.from({ length: 8 }, (_, bit) => vale(escena, `bit-${String(bit)}`) * 2 ** bit).reduce(
      (a, b) => a + b,
      0,
    );

  it('el registro acaba como lo imprimió el programa, con el pin de salida y en alto', () => {
    const escrito = /registro: 0b(?<bits>[01]+)/u.exec(salidaDe('pin', 'usa'))?.groups?.['bits'] ?? '';
    expect(registro(escenaDe('pasar-a-salida', 2))).toBe(Number.parseInt(escrito, 2));
    expect(registro(escenaDe('pasar-a-salida', 2))).toBe(2 ** BITS.salida + 2 ** BITS.alto);
    expect(vale(escenaDe('pasar-a-salida', 0), `bit-${String(BITS.leido)}`)).toBe(0);
  });

  it('el pin mide 8 en Rust, y en C++, 16 o los 8 que deja el atributo', () => {
    const [, corriente, conAtributo] = numerosTras('Entrada', salidaDe('pin', 'vacios'));
    const [enRust] = numerosTras('el pin,', salidaDe('pin', 'usa'));
    const mide = (caso: string, paso: number) => ocupa(bandeja(escenaDe(caso, paso), 'pila'));
    expect(mide('pasar-a-salida', 0)).toBe(enRust);
    expect([mide('el-mismo-en-cpp', 0), mide('el-mismo-en-cpp', 1)]).toEqual([corriente, conAtributo]);
  });

  it('tres kilómetros y medio y diez millas son los del ejemplo', () => {
    const [cruda, , buena] = [0, 1, 2].map((paso) => escenaDe('sumar-millas', paso));
    if (cruda === undefined || buena === undefined) throw new Error('faltan pasos');
    expect(vale(cruda, 'suma')).toBe(3.5 + 10);
    expect(vale(buena, 'distancia/otro')).toBeCloseTo(10 * 1.609344, 2);
    expect(vale(buena, 'suma')).toBeCloseTo(3.5 + 10 * 1.609344, 2);
    expect(numerosTras('', salidaDe('tipo-nuevo', 'distancias'))[0]).toBeCloseTo(vale(buena, 'suma'), 1);
  });

  it('la caja solo se rehace cuando muere el guardián, y si se le olvida se queda corta', () => {
    const usa = salidaDe('edicion', 'usa');
    const caja = (caso: string, paso: number) => escenaDe(caso, paso).suelo?.caja;
    expect(caja('editar-y-soltar', 1)).toEqual([0, 0]);
    expect(caja('editar-y-soltar', 2)).toEqual(numerosTras('la caja va de', usa));
    expect(caja('olvidar-al-guardian', 1)).toEqual(numerosTras('y ahora, de', usa));
    expect(escenaDe('olvidar-al-guardian', 1).suelo?.chispas).toContain(50);
  });

  it('la caja es un marco bajo, y dentro caen las chispas que rodea y ninguna más', () => {
    const escenas = lamina.recorridos
      .filter(({ pasos }) => pasos.some(({ pieza }) => pieza === 'edicion'))
      .flatMap(({ id, pasos }) => pasos.map((_, paso) => escenaDe(id, paso)));
    expect(escenas.length).toBeGreaterThan(5);
    for (const escena of escenas) {
      const { chispas = [], caja: [desde, hasta] = [0, 0] } = escena.suelo ?? {};
      const solidos = deCerca(escena);
      const el = (id: string) => {
        const hallado = solidos.find((solido) => solido.id === id);
        if (hallado === undefined || !('mide' in hallado)) throw new Error(`no está «${id}»`);
        return { x: hallado.en[0], medio: hallado.mide[0] / 2, alto: hallado.mide[1] };
      };
      const [izquierda, derecha] = [el('suelo/caja-desde'), el('suelo/caja-hasta')];
      chispas.forEach((donde, i) => {
        const chispa = el(`suelo/chispa-${String(i)}`);
        const dentro =
          chispa.x - chispa.medio >= izquierda.x + izquierda.medio &&
          chispa.x + chispa.medio <= derecha.x - derecha.medio;
        expect(dentro).toBe(donde >= desde && donde <= hasta);
        expect(izquierda.alto).toBeLessThan(chispa.alto);
      });
    }
  });
});
