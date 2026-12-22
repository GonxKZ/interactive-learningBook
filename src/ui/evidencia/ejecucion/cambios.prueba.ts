import { beforeAll, describe, expect, it } from 'vitest';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import { evidenciaDePrueba } from '../../../../pruebas/visores/evidencia.ts';
import { bloque, dato, instante, marco } from './_pruebas/fabrica.ts';
import { Historia } from './cambios.ts';
import type { Cambios, Origen } from './cambios.ts';
import type { Fuente } from './expresiones.ts';
import { nombrar } from './memoria.ts';

const evidencia = evidenciaDePrueba();

async function historiaDe(id: IdEjemplo): Promise<Historia> {
  const [ejemplo, ejecucion] = await Promise.all([evidencia.ejemplo(id), evidencia.ejecucion(id)]);
  return new Historia(ejecucion.instantes, ejemplo.fuentes);
}

/** Los pasos que ejecutan una línea que contiene ese texto. */
function pasos(historia: Historia, texto: string): readonly number[] {
  return historia.instantes.slice(0, -1).flatMap((_, indice) => {
    const { linea } = historia.cambios(indice);
    return linea !== null && historia.textoDeLinea(linea.archivo, linea.numero).includes(texto)
      ? [indice]
      : [];
  });
}

function enCorto(historia: Historia, indice: number, fuentes: readonly Fuente[]): string {
  return fuentes
    .map((fuente) => {
      if (fuente.clase === 'literal') return `'${fuente.texto}'`;
      if (fuente.clase === 'devuelto') return 'devuelto';
      const nombre = nombrar(historia.memoria(indice), fuente.id);
      return fuente.camino ? `(${nombre})` : nombre;
    })
    .join(' ');
}

/** «`total` pasa de 4 a 12, de …», en corto y con los nombres que ve el lector. */
function resumen(historia: Historia, indice: number): readonly string[] {
  const despues = historia.memoria(indice + 1);
  const de = (origen: Origen): string => {
    if (origen.clase === 'linea') return 'la línea';
    if (origen.clase === 'reserva') return `nace ${nombrar(despues, origen.bloque)}`;
    if (origen.clase === 'direccion') return `dirección de ${nombrar(despues, origen.de)}`;
    return enCorto(historia, indice, origen.fuentes);
  };
  return historia
    .cambios(indice)
    .escrituras.map(
      ({ id, antes, despues: nuevo, origen }) =>
        `${nombrar(despues, id)}: ${antes?.valor ?? '·'} → ${nuevo.valor} ← ${de(origen)}`,
    );
}

describe('una lista enlazada que crece y se vacía', () => {
  let lista: Historia;
  beforeAll(async () => {
    lista = await historiaDe('ejecuciones/lista');
  });
  const paso = (texto: string, vez = 0): number => pasos(lista, texto)[vez] ?? -1;

  it('una variable nace con el número o el nulo que dice su línea', () => {
    expect(resumen(lista, 0)).toEqual(["`lista`: · → NULL ← 'NULL'"]);
  });

  it('malloc: el puntero sale del bloque que acaba de nacer', () => {
    const indice = paso('malloc(sizeof');
    expect(lista.cambios(indice).bloquesNuevos).toEqual(['bloque-1']);
    expect(resumen(lista, indice)).toEqual(['`nuevo`: · → ‹A› ← nace bloque 1']);
  });

  it('escribir a través de un puntero copia el valor de la variable', () => {
    expect(resumen(lista, paso('nuevo->valor = valor'))).toEqual(['`valor` de bloque 1: · → 10 ← `valor`']);
    expect(resumen(lista, paso('nuevo->siguiente = cabeza', 1))).toEqual([
      '`siguiente` de bloque 2: · → ‹A› ← `cabeza`',
    ]);
  });

  it('al volver, lo devuelto sale de la variable del return y luego llega a su destino', () => {
    const vuelta = paso('}', 0);
    const cambios = lista.cambios(vuelta);
    expect(cambios.marcosIdos).toHaveLength(1);
    expect(enCorto(lista, vuelta, cambios.devuelto)).toBe('`nuevo`');
    expect(resumen(lista, vuelta + 1)[0]).toBe('`lista` de `main`: NULL → ‹A› ← devuelto');
  });

  it('los argumentos se calculan con lo que la propia línea acaba de cambiar', () => {
    const indice = paso('for (int i = 1', 1);
    expect(resumen(lista, indice)).toEqual([
      '`lista` de `main`: NULL → ‹A› ← devuelto',
      '`i` de `main`: 1 → 2 ← `i`',
      '`cabeza`: · → ‹A› ← `lista`',
      "`valor`: · → 20 ← `i` '10'",
    ]);
  });

  it('seguir un puntero lee dos sitios, y solo el segundo es el valor', () => {
    expect(resumen(lista, paso('printf', 1))).toEqual(['`p`: ‹C› → ‹B› ← (`p`) `siguiente` de bloque 3']);
  });

  it('lo que se imprime sale del nodo', () => {
    const [primera] = pasos(lista, 'printf').filter((indice) => lista.cambios(indice).impresion !== null);
    const impresion = lista.cambios(primera ?? -1).impresion;
    expect(impresion?.texto).toBe('30\n');
    expect(impresion?.datos).toEqual([
      {
        fuentes: [
          { clase: 'dato', id: 'marco-1/p@31', camino: true },
          { clase: 'dato', id: 'bloque-3/0.valor', camino: false },
        ],
        texto: '30',
        lugar: 0,
      },
    ]);
  });

  it('free no escribe nada: el bloque deja de ser del programa', () => {
    const cambios = lista.cambios(paso('free(cabeza)'));
    expect(cambios.bloquesLiberados).toEqual(['bloque-3']);
    expect(cambios.escrituras).toEqual([]);
  });
});

describe('otros programas grabados', () => {
  it('intercambiar dos variables por sus direcciones', async () => {
    const marcos = await historiaDe('ejecuciones/marcos');
    const llamada = pasos(marcos, 'intercambiar(&x, &y)')[0] ?? -1;
    expect(resumen(marcos, llamada)).toEqual([
      '`a`: · → ‹A› ← dirección de `x` de `main`',
      '`b`: · → ‹B› ← dirección de `y` de `main`',
    ]);
    expect(resumen(marcos, llamada + 2)).toEqual(['`x` de `main`: 3 → 8 ← (`b`) `y` de `main`']);
    expect(resumen(marcos, llamada + 3)).toEqual(['`y` de `main`: 8 → 3 ← `auxiliar`']);
  });

  it('una lista entre llaves reparte sus números por el array', async () => {
    const orden = await historiaDe('ejecuciones/orden');
    expect(resumen(orden, 1).slice(0, 2)).toEqual(["`notas[0]`: · → 7 ← '7'", "`notas[1]`: · → 3 ← '3'"]);
    expect(resumen(orden, pasos(orden, 'v[j] = v[j - 1]')[0] ?? -1)).toEqual([
      '`notas[1]` de `main`: 3 → 7 ← (`v`) (`j`) `notas[0]` de `main`',
    ]);
  });

  it('un texto se copia byte a byte, y solo cambia uno cada vez', async () => {
    const copia = await historiaDe('ejecuciones/copia');
    const [primera = -1, segunda = -1] = pasos(copia, '*hasta = *desde');
    expect(copia.cambios(primera).escrituras.map(({ bytes }) => bytes)).toEqual([[0]]);
    expect(copia.cambios(segunda).escrituras.map(({ bytes }) => bytes)).toEqual([[1]]);
    expect(resumen(copia, segunda)).toEqual([
      '`copia` de `main`: "D" → "De" ← (`desde`) `nombre[1]` de `main`',
    ]);
    expect(copia.cambios(1).escrituras[0]?.origen).toMatchObject({ fuentes: [{ texto: '"Dennis"' }] });
  });

  it('cada llamada recursiva suma lo suyo a lo que le han devuelto', async () => {
    const recursion = await historiaDe('ejecuciones/recursion');
    const vueltas = recursion.instantes.flatMap(({ devuelto }, indice) =>
      devuelto === undefined ? [] : [indice],
    );
    expect(vueltas).toHaveLength(31);
    const fuentes = vueltas.map((indice) =>
      enCorto(recursion, indice - 1, recursion.cambios(indice - 1).devuelto),
    );
    expect(fuentes[0]).toBe("'0'");
    expect(new Set(fuentes.slice(1))).toEqual(new Set(['`n` devuelto']));
  });

  it('un puntero que no cambia no se escribe, aunque malloc ponga otro bloque en su sitio', async () => {
    const sitio = await historiaDe('ejecuciones/sitio');
    const indice = pasos(sitio, 'int *c = malloc')[0] ?? -1;
    expect(sitio.cambios(indice).bloquesNuevos).toEqual(['bloque-3']);
    expect(resumen(sitio, indice)).toEqual(['`c`: · → ‹A› ← nace bloque 3']);
  });

  it('un puntero a puntero elige rama con la condición de la línea', async () => {
    const arbol = await historiaDe('ejecuciones/arbol');
    const [primera = -1] = pasos(arbol, '&(*raiz)->menor');
    expect(resumen(arbol, primera)).toEqual(['`raiz`: ‹A› → ‹C› ← dirección de `menor` de bloque 1']);
  });

  it('ningún origen que se afirma contradice lo que vio el depurador', async () => {
    const ids = [
      'lista',
      'marcos',
      'orden',
      'copia',
      'recursion',
      'sitio',
      'arbol',
      'colgante',
      'estaticas',
      'enredo',
      'origenes',
    ];
    const historias = await Promise.all(ids.map((id) => historiaDe(`ejecuciones/${id}`)));
    let conocidos = 0;
    let total = 0;
    for (const historia of historias) {
      for (let indice = 0; indice < historia.instantes.length - 1; indice++) {
        for (const { origen, despues } of historia.cambios(indice).escrituras) {
          total++;
          if (origen.clase !== 'linea') conocidos++;
          if (origen.clase !== 'fuentes') continue;
          const directas = origen.fuentes.filter((fuente) => fuente.clase !== 'dato' || !fuente.camino);
          const [unica] = directas;
          // Una sola fuente es una copia: tiene que valer lo mismo, salvo en `i++`.
          if (directas.length !== 1 || unica?.clase !== 'dato' || unica.id === despues.id) continue;
          const copiado =
            historia.memoria(indice).fichas.get(unica.id)?.dato ??
            historia.memoria(indice + 1).fichas.get(unica.id)?.dato;
          const valores = [copiado?.valor, historia.memoria(indice + 1).fichas.get(unica.id)?.dato.valor];
          if (copiado !== undefined) expect(valores).toContain(despues.valor);
        }
      }
    }
    // Lo que no se sabe es lo que hace una línea entera de golpe, como un bucle escrito en una sola.
    expect(conocidos / total).toBeGreaterThan(0.8);
  });
});

describe('un programa de C++ lleno de valores que podrían venir de dos sitios', () => {
  let origenes: Historia;
  beforeAll(async () => {
    origenes = await historiaDe('ejecuciones/origenes');
  });
  const escrito = (texto: string): readonly (readonly string[])[] =>
    pasos(origenes, texto)
      .map((indice) => resumen(origenes, indice))
      .filter((lineas) => lineas.length > 0);

  it('fib(n - 1) + fib(n - 2): cada argumento, de su llamada; de la suma no se dice nada', () => {
    expect(escrito('fib(n - 1) + fib(n - 2)')).toEqual([
      ["`n`: · → 2 ← `n` '1'"],
      ["`n`: · → 1 ← `n` '1'"],
      ["`n`: · → 0 ← `n` '2'"],
      ["`n`: · → 1 ← `n` '2'"],
    ]);
    const sumas = origenes.instantes.flatMap(({ devuelto }, k) =>
      devuelto !== undefined && ['marco-2', 'marco-3'].includes(devuelto.marco)
        ? [origenes.cambios(k - 1).devuelto]
        : [],
    );
    expect(sumas).toEqual([[], []]);
  });

  it('el 0 al que vuelve `turno` no es el del principio', () => {
    const turnos = escrito('int turno = 0').flat();
    expect(turnos[0]).toBe("`turno`: · → 0 ← '0'");
    expect(new Set(turnos.slice(1).map((linea) => linea.split('← ')[1]))).toEqual(
      new Set(["`turno` '1' '2'"]),
    );
  });

  it('dos variables `veces` y una macro que cambia dos cosas: la línea, y nada más', () => {
    expect(escrito('veces += 1').flat()).toEqual(['`veces`: 1 → 2 ← la línea', '`veces`: 1 → 2 ← la línea']);
    expect(escrito('CAMBIA(a, b)')).toEqual([['`a`: 5 → 7 ← la línea', '`b`: 7 → 5 ← la línea']]);
  });

  it('un método lee los campos de su objeto', () => {
    expect(escrito('saldo += cuanto')).toEqual([
      ['`cuenta.saldo` de `main`: 1 → 6 ← (`this`) `cuenta.saldo` de `main` `cuanto`'],
    ]);
  });

  it('en la salida, cada dato en su hueco', () => {
    const impreso = (texto: string) =>
      pasos(origenes, texto).flatMap((indice) => {
        const { impresion } = origenes.cambios(indice);
        return impresion === null
          ? []
          : [
              impresion.datos.map(
                ({ fuentes, lugar }) => `${enCorto(origenes, indice, fuentes)} en ${lugar}`,
              ),
            ];
      });
    expect(impreso('Paso 1')).toEqual([['`a` en 8']]);
    // La primera llamada se escribió antes de hacer la segunda: ya no se sabe qué fue cada 1.
    expect(impreso('" de "')).toEqual([[]]);
    expect(impreso('%d%% de %d')).toEqual([['`a` en 0', 'devuelto en 6']]);
  });
});

describe('casos que ningún programa grabado tiene', () => {
  const con = (
    linea: string,
    antes: Parameters<typeof instante>[0],
    despues: Parameters<typeof instante>[0],
  ): Cambios => new Historia([instante(antes), instante(despues)], new Map([['p.c', linea]])).cambios(0);
  const x = (valor: string) => dato('m:x', { nombre: 'x', valor });

  it('si el cálculo no da lo que se vio, no se afirma nada', () => {
    const cambios = con(
      'x = 3;',
      { pila: [marco('m', 'main', [x('1')])] },
      { pila: [marco('m', 'main', [x('4')])] },
    );
    expect(cambios.escrituras[0]?.origen).toEqual({ clase: 'linea' });
  });

  it.each([
    ['x += 4;', '5'],
    ['x -= 4;', '-3'],
    ['x <<= 3;', '8'],
    ['++x;', '2'],
    ['x--;', '0'],
  ])('%s', (linea, valor) => {
    const cambios = con(
      linea,
      { pila: [marco('m', 'main', [x('1')])] },
      { pila: [marco('m', 'main', [x(valor)])] },
    );
    const origen = cambios.escrituras[0]?.origen;
    const fuentes = origen?.clase === 'fuentes' ? origen.fuentes : [];
    expect(fuentes[0]).toEqual({ clase: 'dato', id: 'm:x', camino: false });
  });

  it('una línea que no existe o un hilo que espera no rompen nada', () => {
    const historia = new Historia(
      [
        instante({ linea: 40, pila: [marco('m', 'main', [x('1')])] }),
        instante({ pila: [marco('m', 'main', [x('2')])] }),
      ],
      new Map(),
    );
    expect(historia.cambios(0).escrituras[0]?.origen).toEqual({ clase: 'linea' });
    expect(historia.textoDeLinea('p.c', 40)).toBe('');
    expect(() => historia.memoria(2)).toThrow('no tiene un instante 2');
  });

  it('una constante que aparece porque alguien la señala no se ha escrito', () => {
    const region = { id: 'r', nombre: '.rodata', queGuarda: 'x', datos: [dato('r:h', { valor: '"h"' })] };
    expect(con('p = "h";', {}, { regiones: [region] }).escrituras).toEqual([]);
  });

  it('cada paso se calcula una sola vez', () => {
    const historia = new Historia([instante({}), instante({ bloques: [bloque('b', 8)] })], new Map());
    expect(historia.cambios(0)).toBe(historia.cambios(0));
    expect(historia.cambios(0).bloquesNuevos).toEqual(['b']);
  });
});
