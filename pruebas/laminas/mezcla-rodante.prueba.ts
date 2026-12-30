/** La hoja nueva sale de mezclar de verdad, y con lo que queda en el disco siempre se puede seguir después de un corte. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-mezcla-rodante/lamina.ts';
import {
  BLOQUES,
  bolitas,
  CUENTAS,
  DEL_PUNTO,
  DESDE_EL_PUNTO,
  enTresCifras,
  GASTADAS,
  HOJAS,
  juntasCon,
  MEZCLADAS,
  POR_HOJA,
  PRIMERA,
  salenDe,
  SOLO_DOS,
  total,
  TRAMO,
  TROZOS,
  VIEJA,
} from '#contenido/laminas/lam-mezcla-rodante/mezcla.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-mezcla-rodante/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-mezcla-rodante/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-mezcla-rodante/relatos.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const capitulo = readFileSync('contenido/v7/arboles-lsm.mdx', 'utf8');

const pasos = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
    estadoDelPaso(recorrido, i),
  );
const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
const queEmpiezanPor = (estado: Estado, comienzo: string): readonly Solido[] =>
  solidosDe(estado).filter(({ id }) => id.startsWith(comienzo));
const buscar = (estado: Estado, cual: string): Solido => {
  const solido = solidosDe(estado).find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Cuántas veces se repite un sólido que va en fila: las hojas de un cajón o los apuntes del registro. */
const enFila = (estado: Estado, cual: string): number =>
  solidosDe(estado).find(({ id }) => id === cual)?.copias?.cuantas[0] ?? 0;
const media = (cuantas: readonly number[]): number => total(cuantas) / cuantas.length;
const esperanEn = ({ c0 }: Estado): number => (c0 === null ? 0 : total(bolitas(c0)));

describe('la hoja que se mezcla', () => {
  it('lleva las cuentas que salen de los datos del banco', () => {
    expect(capitulo).toContain('576 millones de entradas de 16 bytes');
    expect(capitulo).toContain('cien millones de cuentas');
    expect(Math.floor(POR_HOJA / (576e6 / 100e6))).toBe(CUENTAS);
    for (const cuenta of [...VIEJA, ...TRAMO]) {
      expect(cuenta).toBeGreaterThanOrEqual(PRIMERA);
      expect(cuenta).toBeLessThan(PRIMERA + CUENTAS);
    }
  });

  it('está en orden, no pierde ninguna, y lo nuevo va detrás de lo viejo de su cuenta', () => {
    expect(MEZCLADAS).toHaveLength(VIEJA.length + TRAMO.length);
    for (const [i, { cuenta, nueva }] of MEZCLADAS.entries()) {
      const antes = MEZCLADAS[i - 1];
      if (antes === undefined) continue;
      expect(antes.cuenta).toBeLessThanOrEqual(cuenta);
      if (antes.cuenta === cuenta) expect(antes.nueva && !nueva).toBe(false);
    }
  });

  it('se llena entera con las diez de C₀, y las diez que no caben son de la última cuenta', () => {
    const escritas = (estado: Estado): number =>
      total(queEmpiezanPor(estado, 'nueva/viejas/').map(({ copias }) => copias?.cuantas[0] ?? 0));
    const conCobre = (estado: Estado): number => queEmpiezanPor(estado, 'nueva/nuevas/').length;
    expect(pasos('un-paso').map(escritas)).toEqual([0, 0, 0, POR_HOJA, POR_HOJA]);
    expect(pasos('un-paso').map(conCobre)).toEqual([0, 0, 0, 10, 10]);
    const fuera = MEZCLADAS.slice(POR_HOJA).map(({ cuenta }) => enTresCifras(cuenta));
    expect(fuera).toEqual(Array.from({ length: 10 }, () => '059'));
  });

  it('las diez dejan C₀ y la ventana del cursor cuando la hoja está acabada, y no antes', () => {
    const estados = pasos('un-paso');
    expect(estados.map((estado) => queEmpiezanPor(estado, 'c0/tramo').length)).toEqual([1, 1, 1, 1, 0]);
    expect(estados.map((estado) => queEmpiezanPor(estado, 'tramo/').length)).toEqual([0, 0, 10, 10, 0]);
  });

  it('con media hoja gastada, en la nueva están esas y las de C₀ que van delante', () => {
    const [aMedias] = pasos('buscar-en-la-hoja');
    if (aMedias?.mesa === undefined || aMedias.mesa === null) throw new Error('falta la mesa');
    const { vieja, nueva } = aMedias.mesa;
    const yaPuestas = MEZCLADAS.slice(0, nueva);
    expect(nueva).toBe(juntasCon(POR_HOJA - vieja));
    expect(yaPuestas.filter((una) => !una.nueva)).toHaveLength(POR_HOJA - vieja);
  });

  it('cuando Noa puede leer la hoja nueva, sus filas ya no están en C₀, y la siguiente empieza con las que sobran', () => {
    const [, , abiertas, siguiente] = pasos('buscar-en-la-hoja');
    if (abiertas === undefined || siguiente === undefined) throw new Error('faltan pasos');
    expect(queEmpiezanPor(abiertas, 'c0/tramo')).toEqual([]);
    expect(queEmpiezanPor(abiertas, 'tramo/')).toEqual([]);
    expect(siguiente.mesa?.nueva).toBe(MEZCLADAS.length - POR_HOJA);
  });

  it('al borrar no pasan a la hoja nueva ni la fila ni su marca, y en la vieja y en su bloque la fila sigue', () => {
    const [, , antes, despues, elViejo] = pasos('borrar');
    if (antes === undefined || despues === undefined || elViejo === undefined)
      throw new Error('faltan pasos');
    const enNegro = (estado: Estado): readonly string[] =>
      solidosDe(estado).flatMap(({ id }) => (id.includes('/borrada') ? [id.split('/')[0] ?? ''] : []));
    expect(enNegro(antes)).toEqual(['vieja']);
    expect(enNegro(despues)).toEqual(['vieja']);
    expect(enNegro(elViejo)).toEqual(['bloque']);
    expect(queEmpiezanPor(despues, 'nueva/nuevas/')).toHaveLength(9);
  });
});

describe('lo que espera en C₀', () => {
  it('donde más hay es delante del cursor, y donde menos, detrás', () => {
    const esperan = bolitas({ va: BLOQUES / 2 });
    const cursor = TROZOS / 2;
    expect(esperan[cursor]).toBe(TRAMO.length);
    expect(media(esperan.slice(cursor, cursor + 12))).toBeGreaterThan(8);
    expect(media(esperan.slice(cursor - 12, cursor))).toBeLessThan(2);
    // En las dos puntas hace lo mismo que pasó: acaba una vuelta y empieza la otra.
    expect(Math.abs(media(esperan.slice(0, 8)) - media(esperan.slice(-8)))).toBeLessThan(1.2);
  });

  it('al acabar la vuelta queda una cuesta de punta a punta, y es la misma con la que empieza la siguiente', () => {
    const alFinal = bolitas({ va: BLOQUES });
    const tercio = Math.floor(TROZOS / 3);
    const [primero, segundo, ultimo] = [0, 1, 2].map((i) =>
      media(alFinal.slice(i * tercio, (i + 1) * tercio)),
    );
    expect(primero).toBeGreaterThan(segundo ?? 0);
    expect(segundo).toBeGreaterThan(ultimo ?? 0);
    expect(media(bolitas({ va: 0 }))).toBeCloseTo(media(alFinal), 0);
  });

  it('cada bolita son las filas que dice la lámina', () => {
    const hojasPorTrozo = (BLOQUES * HOJAS) / TROZOS;
    expect(Math.round(hojasPorTrozo)).toBe(17);
    expect(lamina.omite.join(' ')).toContain('cada bolita son unas diecisiete filas');
  });

  it('la fila de Eva cae por delante del cursor y la de Leo por detrás, así que solo se va la primera', () => {
    const [, enC0, , , alFinal] = pasos('dos-filas');
    if (enC0 === undefined || alFinal === undefined) throw new Error('faltan pasos');
    const cursor = buscar(enC0, 'cursor/linea/atras').en[0];
    expect(buscar(enC0, 'c0/eva').en[0]).toBeGreaterThan(cursor);
    expect(buscar(enC0, 'c0/leo').en[0]).toBeLessThan(cursor);
    expect(queEmpiezanPor(alFinal, 'c0/eva')).toEqual([]);
    expect(queEmpiezanPor(alFinal, 'c0/leo')).toHaveLength(1);
  });

  it('con la quinta parte de memoria hay la quinta parte, y a la hoja le tocan dos', () => {
    const [conMenos] = pasos('menos-memoria');
    if (conMenos === undefined) throw new Error('falta el paso');
    const entre = esperanEn(REPOSO) / esperanEn(conMenos);
    expect(entre).toBeGreaterThan(4);
    expect(entre).toBeLessThan(6);
    expect(SOLO_DOS).toHaveLength(TRAMO.length / 5);
  });
});

describe('los bloques', () => {
  it('de las hojas viejas salen algunas más, porque llevan también lo de C₀', () => {
    const [quedan, lleva] = [enFila(REPOSO, 'se-vacia/fichas'), enFila(REPOSO, 'se-llena/fichas')];
    expect(quedan + 1 + GASTADAS).toBe(HOJAS);
    expect(lleva).toBe(salenDe(GASTADAS));
    // Justas: si sobraran filas, la hoja nueva de la mesa no empezaría vacía.
    expect((GASTADAS * MEZCLADAS.length) % POR_HOJA).toBe(0);
    const seVacia = RELATOS['memoria/se-vacia']?.apartados[0]?.parrafos.join(' ');
    expect(seVacia).toContain(`Ya se han gastado ${String(GASTADAS)}, `);
    expect(seVacia).toContain(`en el cajón quedan ${String(quedan)}.`);
    expect(RELATOS['memoria/se-llena']?.apartados[0]?.parrafos.join(' ')).toContain(
      `Ahora lleva ${String(lleva)}, `,
    );
  });

  it('de las 64 del bloque no falta ninguna mientras se mezcla: o está gastada, o en la mesa, o en el cajón', () => {
    const deUnaHoja = ['un-paso', 'buscar-en-la-hoja', 'borrar', 'menos-memoria'];
    for (const estado of deUnaHoja.flatMap((id) => pasos(id).slice(0, 4))) {
      if (estado.mesa === null) throw new Error('falta la mesa');
      const { quedan, lleva, tramo, vieja, nueva } = estado.mesa;
      const enLaMesa = vieja > 0 || nueva > 0 ? 1 : 0;
      const gastadas = HOJAS - quedan - enLaMesa;
      const conMenos = estado.c0?.entre !== undefined || tramo === 'dos';
      expect(lleva).toBe(conMenos ? gastadas : salenDe(gastadas));
    }
  });

  it('el nuevo no está en el disco hasta que se llena', () => {
    const elUltimo = `bloque/delante/${BLOQUES / 2 - 1}`;
    const pieza = (estado: Estado): string | undefined =>
      solidosDe(estado).find(({ id }) => id === elUltimo)?.pieza;
    expect(pasos('un-bloque').map(pieza)).toEqual([
      undefined,
      undefined,
      undefined,
      'disco/recien-escritos',
      'disco/recien-escritos',
    ]);
  });

  it('en la vuelta siguiente se lee de donde se escribía, y se escribe donde se leía', () => {
    const [, , , siguiente] = pasos('fin-de-vuelta');
    if (siguiente === undefined) throw new Error('falta el paso');
    const filaDe = (estado: Estado, pieza: string): ReadonlySet<string | undefined> =>
      new Set(
        queEmpiezanPor(estado, 'bloque/').flatMap((uno) =>
          uno.pieza === pieza ? [uno.id.split('/')[1]] : [],
        ),
      );
    expect(filaDe(REPOSO, 'disco/por-mezclar')).toEqual(new Set(['detras']));
    expect(filaDe(REPOSO, 'disco/recien-escritos')).toEqual(new Set(['delante']));
    expect(filaDe(siguiente, 'disco/por-mezclar')).toEqual(new Set(['delante']));
    expect(filaDe(siguiente, 'disco/recien-escritos')).toEqual(new Set(['detras']));
  });
});

describe('si se fuera la luz', () => {
  const ancho = (solido: Solido): number => ('mide' in solido ? solido.mide[0] : 0);
  /** Lo que mide un bloque entero. Uno a medio escribir se queda en menos de la mitad. */
  const ENTERO = ancho(buscar(REPOSO, 'bloque/detras/20'));
  /** Los tramos de claves que no están enteros en ningún sitio, si hubiera que seguir desde el punto de control. */
  const irrecuperables = (estado: Estado): readonly number[] => {
    const { cursor } = estado.punto;
    const enteros = queEmpiezanPor(estado, 'bloque/').filter((uno) => ancho(uno) === ENTERO);
    return Array.from({ length: BLOQUES }, (_, i) => i).filter((i) => {
      const hace = i < cursor ? ['disco/recien-escritos'] : ['disco/por-mezclar', 'disco/viejos'];
      return !enteros.some(({ id, pieza }) => id.endsWith(`/${String(i)}`) && hace.includes(pieza ?? ''));
    });
  };

  it('de cada tramo de claves queda en el disco un bloque entero desde el que seguir, en todos los pasos', () => {
    for (const { id } of lamina.recorridos.filter((uno) => uno.id !== 'encima-de-lo-viejo'))
      expect([id, pasos(id).map(irrecuperables)]).toEqual([id, pasos(id).map(() => [])]);
  });

  it('escribiendo encima de lo viejo no queda ninguno de los que se han pisado', () => {
    const pisados = [DEL_PUNTO, DEL_PUNTO + 1];
    expect(pasos('encima-de-lo-viejo').slice(1).map(irrecuperables)).toEqual([pisados, pisados, []]);
  });

  it('de la memoria no queda nada, y con la copia y lo que hay detrás de la señal vuelve a estar todo', () => {
    const [sinLuz, laCopia, conElRegistro, , otraVez] = pasos('se-va-la-luz');
    if (sinLuz === undefined || laCopia === undefined || conElRegistro === undefined || otraVez === undefined)
      throw new Error('faltan pasos');
    const enLaMemoria = solidosDe(sinLuz).filter(({ pieza }) => pieza?.startsWith('memoria') ?? false);
    expect(enLaMemoria.map(({ id }) => id)).toEqual(['memoria', 'c0', 'c0/rotulo']);
    expect(esperanEn(sinLuz)).toBe(0);
    expect(esperanEn(conElRegistro) - esperanEn(laCopia)).toBe(DESDE_EL_PUNTO);
    expect(enFila(conElRegistro, 'registro/filas')).toBe(DESDE_EL_PUNTO);
    expect(otraVez.va).toBe(REPOSO.va);
    expect(otraVez.c0).toEqual(REPOSO.c0);
  });

  it('recién hecho un punto de control, en el registro no hay nada que releer', () => {
    const [, , apuntado] = pasos('guardar');
    if (apuntado === undefined) throw new Error('falta el paso');
    expect(enFila(REPOSO, 'registro/filas')).toBe(DESDE_EL_PUNTO);
    expect(enFila(apuntado, 'registro/filas')).toBe(0);
  });
});

describe('las cifras que se leen', () => {
  const texto = Object.values(RELATOS)
    .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos))
    .join('\n');
  const enElLibro = (cuanto: number, decimales = 0): string => {
    const [entera = '', decimal] = cuanto.toFixed(decimales).split('.');
    const conHuecos = entera.length > 4 ? entera.replace(/\B(?=(?:\d{3})+$)/gu, '\u202F') : entera;
    return decimal === undefined ? conHuecos : `${conHuecos},${decimal}`;
  };
  const [LEER, POR_SEGUNDO, FILA, PAGINA] = [0.095, 1000, 16, 4096];
  const hojas = 576e6 / POR_HOJA;
  const enUnaVuelta = hojas * TRAMO.length;

  it.each([
    ['las hojas de C₁', enElLibro(hojas)],
    ['los bloques de C₁', enElLibro(hojas / HOJAS)],
    ['lo que dura una vuelta', `${enElLibro(enUnaVuelta / POR_SEGUNDO / 3600, 1)} horas`],
    ['las filas que esperan', enElLibro(enUnaVuelta / 2)],
    ['lo que ocupa C₀', `${enElLibro((enUnaVuelta / 2) * (FILA / 1e6))} MB`],
    ['lo que dura un bloque', `${enElLibro((HOJAS * TRAMO.length) / POR_SEGUNDO, 2)} segundos`],
    ['lo que paga cada fila', `cada fila paga ${enElLibro((2 * LEER * 1000) / (HOJAS * TRAMO.length), 1)}`],
    ['y con menos memoria', `${enElLibro((2 * LEER * 1000) / (HOJAS * 2), 1)} milisegundos`],
    ['los bloques de copiar C₀', `${enElLibro(((enUnaVuelta / 2) * FILA) / (HOJAS * PAGINA))} bloques`],
    [
      'lo que se tarda en copiarla',
      `${enElLibro((((enUnaVuelta / 2) * FILA) / (HOJAS * PAGINA)) * LEER)} segundos`,
    ],
    ['las páginas que dicen dónde está cada hoja', `${enElLibro(hojas / 200)} páginas`],
    ['lo que se lee del registro', `${enElLibro(300 * POR_SEGUNDO)} filas`],
    ['y en cuántos bloques', `${enElLibro(Math.ceil((300 * POR_SEGUNDO * 50) / (HOJAS * PAGINA)))} bloques`],
    [
      'las que llegarían si se mezclara todo de una vez',
      `${enElLibro(((2 * hojas) / HOJAS) * (LEER / 10) * POR_SEGUNDO)} filas`,
    ],
    ['lo que ocupa el registro de veinte días', `${enElLibro((576e6 * 50) / 1e9, 1)} GB`],
  ])('%s: %s', (_, cifra) => {
    expect(texto).toContain(cifra);
  });

  it('al escribir encima se pierden las filas que venían de C₀', () => {
    const escritas = (HOJAS / 2) * POR_HOJA;
    const viejas = Math.round((escritas * POR_HOJA) / (POR_HOJA + TRAMO.length));
    expect(texto).toContain(`${enElLibro(escritas - viejas)} han venido de C₀`);
    expect(texto).toContain(`viejas solo hay ${enElLibro(viejas)}`);
    expect(Math.ceil((escritas - viejas) / POR_HOJA)).toBe(2);
    expect(texto).toContain('iban en las dos hojas siguientes');
  });
});
