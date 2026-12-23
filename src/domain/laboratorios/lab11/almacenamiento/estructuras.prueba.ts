/** Las piezas de las que están hechos los dos motores, probadas por separado. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  RAIZ,
  apagarArbol,
  arbolVacio,
  buscarEnArbol,
  bytesDe,
  cambiar,
  capacidadesDe,
  cerrarControl,
  contenidoDelArbol,
  enCache,
  escribirPagina,
  forzarRegistro,
  hijoPara,
  hojasDe,
  paginaDe,
  rehacer,
  sucias,
  visitar,
} from './arbol.ts';
import type { Arbol, Cambio, Pagina } from './arbol.ts';
import { bitsDe, filtroDe, funcionesPara, puedeEstar } from './bloom.ts';
import { buscarCelda, conCelda, lugarDe, sinClave } from './comun.ts';
import type { Escritura, Medidas } from './comun.ts';
import { hacerPlan } from './estado.ts';
import {
  buscarEnLsm,
  cabenEn,
  contenidoDelLsm,
  escribirTablas,
  estrenar,
  fundir,
  lsmVacio,
  meterEnMemtable,
  mirarEn,
  planDeFusion,
  planDeVolcado,
  sePisan,
  sinSobrantes,
  sobrantes,
  tirarTablas,
} from './lsm.ts';
import type { FormaDeLsm, Lsm, Plan, Tabla } from './lsm.ts';

const MEDIDAS: Medidas = { pagina: 512, celda: 100, clave: 92, cabeceraDeApunte: 24 };
const CABEN = { porHoja: 4, porRama: 3 };

const pon = (clave: number, version: number): Escritura => ({ clave, version, borra: false });
const lapida = (clave: number, version: number): Escritura => ({ clave, version, borra: true });

function caminoHasta(arbol: Arbol, clave: number): readonly number[] {
  const camino = [RAIZ];
  for (let pagina = paginaDe(arbol, RAIZ); pagina?.tipo === 'rama';) {
    const hijo = hijoPara(pagina, clave);
    camino.push(hijo);
    pagina = paginaDe(arbol, hijo);
  }
  return camino;
}

function escribir(arbol: Arbol, escritura: Escritura): Cambio {
  const cambio = cambiar(arbol, caminoHasta(arbol, escritura.clave), escritura, CABEN, []);
  if (cambio === null) throw new Error('No se ha podido escribir');
  return cambio;
}

const conClaves = (...claves: readonly number[]): Arbol =>
  claves.reduce((arbol, clave, orden) => escribir(arbol, pon(clave, orden + 1)).arbol, arbolVacio());

/** Deja el árbol entero en el disco y la caché vacía. */
function guardado(arbol: Arbol): Arbol {
  let con = forzarRegistro(arbol).arbol;
  for (const id of sucias(con)) con = escribirPagina(con, id, []).arbol;
  return { ...cerrarControl(con), cache: [] };
}

describe('listas ordenadas', () => {
  const celdas = [pon(10, 1), pon(20, 2), pon(30, 3)];

  it('encuentran el sitio de cada clave', () => {
    expect([5, 10, 15, 30, 31].map((clave) => lugarDe(celdas, clave))).toEqual([0, 0, 1, 2, 3]);
    expect(lugarDe([], 7)).toBe(0);
  });

  it('meten, cambian y quitan sin perder el orden', () => {
    expect(conCelda(celdas, pon(15, 4)).map(({ clave }) => clave)).toEqual([10, 15, 20, 30]);
    expect(conCelda(celdas, pon(20, 4))).toEqual([pon(10, 1), pon(20, 4), pon(30, 3)]);
    expect(sinClave(celdas, 20)).toEqual([pon(10, 1), pon(30, 3)]);
    expect(sinClave(celdas, 21)).toBe(celdas);
    expect(buscarCelda(celdas, 30)).toEqual(pon(30, 3));
    expect(buscarCelda(celdas, 29)).toBeUndefined();
  });
});

describe('el árbol', () => {
  it('sus capacidades salen de los bytes de una página', () => {
    expect(capacidadesDe(MEDIDAS)).toEqual({ porHoja: 4, porRama: 5 });
    expect(capacidadesDe({ ...MEDIDAS, pagina: 4096, clave: 20 })).toEqual({ porHoja: 40, porRama: 146 });
    expect(capacidadesDe({ ...MEDIDAS, pagina: 64 })).toEqual({ porHoja: 2, porRama: 3 });
  });

  it('empieza con una sola hoja, que es la raíz', () => {
    const arbol = conClaves(30, 10, 20, 40);
    expect(paginaDe(arbol, RAIZ)).toMatchObject({ tipo: 'hoja', lsn: 4 });
    expect(contenidoDelArbol(arbol).map(({ clave }) => clave)).toEqual([10, 20, 30, 40]);
  });

  it('con la quinta clave la raíz se parte en dos y pasa a señalarlas', () => {
    const { arbol, cambiadas, nuevas, apunte } = escribir(conClaves(10, 20, 30, 40), pon(25, 5));
    expect(nuevas).toEqual([2, 3]);
    expect(cambiadas).toEqual([2, 3, RAIZ]);
    expect(paginaDe(arbol, RAIZ)).toEqual({ tipo: 'rama', id: 1, lsn: 5, claves: [30], hijos: [2, 3] });
    expect(hojasDe(arbol).map(({ hoja }) => hoja.celdas.map(({ clave }) => clave))).toEqual([
      [10, 20, 25],
      [30, 40],
    ]);
    // Una división se apunta con sus páginas enteras.
    expect(apunte).toMatchObject({ tipo: 'paginas', lsn: 5 });
    expect(bytesDe(apunte, MEDIDAS)).toBe(24 + 3 * 512);
  });

  it('una hoja que se parte deja su clave de en medio en la rama', () => {
    const arbol = conClaves(10, 20, 30, 40, 50, 60, 70, 80);
    const raiz = paginaDe(arbol, RAIZ);
    expect(raiz).toMatchObject({ tipo: 'rama', claves: [40, 70], hijos: [2, 3, 4] });
    if (raiz?.tipo !== 'rama') throw new Error('La raíz tenía que ser una rama');
    expect([5, 39, 40, 69, 70, 99].map((clave) => hijoPara(raiz, clave))).toEqual([2, 2, 3, 3, 4, 4]);
  });

  it('cuando la raíz tampoco da más de sí, el árbol crece un piso y las hojas siguen parejas', () => {
    const arbol = conClaves(...Array.from({ length: 40 }, (_, orden) => orden + 1));
    const alturas = new Set(hojasDe(arbol).map(({ altura }) => altura));
    expect(alturas.size).toBe(1);
    expect([...alturas][0]).toBeGreaterThanOrEqual(2);
    for (let clave = 1; clave <= 40; clave += 1) expect(buscarEnArbol(arbol, clave)?.version).toBe(clave);
    expect(buscarEnArbol(arbol, 41)).toBeUndefined();
  });

  it('borrar quita la clave de su hoja y no toca nada más', () => {
    const arbol = escribir(conClaves(10, 20, 30), lapida(20, 4)).arbol;
    expect(contenidoDelArbol(arbol).map(({ clave }) => clave)).toEqual([10, 30]);
    expect(bytesDe({ tipo: 'cambio', lsn: 1, pagina: 1, escritura: lapida(20, 4) }, MEDIDAS)).toBe(116);
    expect(bytesDe({ tipo: 'cambio', lsn: 1, pagina: 1, escritura: pon(20, 4) }, MEDIDAS)).toBe(124);
  });

  it('el primer cambio de una página desde el punto de control la apunta entera, y el segundo, no', () => {
    const arbol = guardado(conClaves(10, 20));
    const primero = escribir(arbol, pon(10, 3));
    expect(primero.apunte).toMatchObject({ tipo: 'paginas', lsn: 3 });
    expect(escribir(primero.arbol, pon(20, 4)).apunte).toEqual({
      tipo: 'cambio',
      lsn: 4,
      pagina: RAIZ,
      escritura: pon(20, 4),
    });
    const sinRegla = cambiar(arbol, [RAIZ], pon(10, 3), CABEN, ['guardar-la-pagina-entera']);
    expect(sinRegla?.apunte.tipo).toBe('cambio');
  });
});

describe('la caché', () => {
  const arbol = guardado(conClaves(10, 20, 30, 40, 50, 60, 70, 80));

  it('trae del disco lo que no tiene y recuerda lo que sí', () => {
    const primera = visitar(arbol, RAIZ, [], 2, []);
    expect(primera).toMatchObject({ acierto: false, salen: [] });
    expect(visitar(primera.arbol, RAIZ, [], 2, [])).toMatchObject({ acierto: true, salen: [] });
  });

  it('suelta la que lleva más tiempo sin usarse, menos las del camino', () => {
    let con = arbol;
    for (const id of [1, 2, 3]) con = visitar(con, id, [], 3, []).arbol;
    con = visitar(con, 1, [], 3, []).arbol;
    expect(con.cache.map(({ pagina }) => pagina.id)).toEqual([2, 3, 1]);
    expect(visitar(con, 4, [], 3, []).salen).toEqual([{ pagina: 2, escrita: null }]);
    expect(visitar(con, 4, [2], 3, []).salen).toEqual([{ pagina: 3, escrita: null }]);
    expect(visitar(con, 4, [1, 2, 3], 3, []).arbol.cache).toHaveLength(4);
  });

  it('antes de soltar una con cambios la escribe, y antes de escribirla lleva sus apuntes al registro', () => {
    let con = visitar(visitar(arbol, 1, [], 2, []).arbol, 2, [1], 2, []).arbol;
    con = escribir(con, pon(10, 9)).arbol;
    const { salen, arbol: despues } = visitar(con, 3, [1], 2, []);
    expect(salen).toMatchObject([{ pagina: 2, escrita: { pagina: 2, aMedias: false } }]);
    expect(salen[0]?.escrita?.apuntes.map(({ lsn }) => lsn)).toEqual([9]);
    expect(despues.registro).toHaveLength(1);
    expect(despues.disco[2]).toMatchObject({ lsn: 9 });
    // Sin la regla, la página llega al disco y el registro no lo sabe.
    const sin = visitar(con, 3, [1], 2, ['apuntar-antes-de-escribir-la-pagina']);
    expect(sin.salen[0]?.escrita?.apuntes).toEqual([]);
    expect(sin.arbol.registro).toEqual([]);
  });

  it('una página rota se lee como si no tuviera nada', () => {
    const rota = escribirPagina(visitar(arbol, 2, [], 2, []).arbol, 2, [], true).arbol;
    expect(rota.disco[2]).toBeNull();
    expect(visitar(apagarArbol(rota), 2, [], 2, []).pagina).toEqual({
      tipo: 'hoja',
      id: 2,
      lsn: 0,
      celdas: [],
    });
    expect(escribirPagina(arbol, 9, []).escrita).toEqual({ pagina: 9, apuntes: [], aMedias: false });
  });
});

describe('rehacer', () => {
  const base = guardado(conClaves(10, 20, 30));

  it('repite solo lo que la página no tiene', () => {
    const { arbol } = escribir(base, pon(20, 4));
    const [apunte] = forzarRegistro(arbol).arbol.registro;
    if (apunte === undefined) throw new Error('Falta el apunte');
    const vuelve = rehacer(apagarArbol(base), apunte);
    expect(vuelve.como).toBe('aplicado');
    expect(buscarEnArbol(vuelve.arbol, 20)?.version).toBe(4);
    expect(vuelve.arbol.ultimoLsn).toBe(4);
    expect(rehacer(vuelve.arbol, apunte).como).toBe('ya-estaba');
  });

  it('un cambio sobre una página rota no se puede repetir, y una página entera, sí', () => {
    const rota: Arbol = { ...base, disco: { [RAIZ]: null } };
    const cambio = { tipo: 'cambio', lsn: 4, pagina: RAIZ, escritura: pon(20, 4) } as const;
    expect(rehacer(rota, cambio).como).toBe('pagina-rota');
    const pagina: Pagina = { tipo: 'hoja', id: RAIZ, lsn: 4, celdas: [{ clave: 20, version: 4 }] };
    const entera = { tipo: 'paginas', lsn: 4, paginas: [pagina], escritura: pon(20, 4) } as const;
    expect(rehacer(rota, entera).como).toBe('aplicado');
    expect(rehacer(base, { ...cambio, lsn: 3 }).como).toBe('ya-estaba');
  });

  it('una división se rehace aunque solo una de sus páginas llegara al disco', () => {
    const { arbol, nuevas } = escribir(conClaves(10, 20, 30, 40), pon(25, 5));
    const [primera = 0] = nuevas;
    const cortado = apagarArbol(escribirPagina(arbol, primera, []).arbol);
    const vuelto = cortado.registro.reduce((con, apunte) => rehacer(con, apunte).arbol, cortado);
    expect(contenidoDelArbol(vuelto).map(({ clave }) => clave)).toEqual([10, 20, 25, 30, 40]);
    expect(vuelto.ultimaPagina).toBe(3);
  });
});

describe('el filtro de Bloom', () => {
  it('con diez bits por clave convienen siete funciones', () => {
    expect([1, 2, 5, 10, 16].map(funcionesPara)).toEqual([1, 1, 3, 7, 11]);
  });

  test.prop([fc.uniqueArray(fc.nat(9999), { minLength: 1, maxLength: 60 }), fc.integer({ min: 1, max: 16 })])(
    'nunca niega una clave que sí está',
    (claves, bits) => {
      const filtro = filtroDe(claves, bits);
      expect(claves.every((clave) => puedeEstar(filtro, clave))).toBe(true);
    },
  );

  it('los bits caen dentro del filtro y no siempre en el mismo sitio', () => {
    const bits = bitsDe(42, 100, 7);
    expect(bits).toHaveLength(7);
    expect(bits.every((bit) => bit >= 0 && bit < 100)).toBe(true);
    expect(new Set(bits).size).toBeGreaterThan(3);
    expect(filtroDe([], 10).bits).toHaveLength(1);
  });
});

describe('el LSM', () => {
  const FORMA: FormaDeLsm = {
    politica: 'niveles',
    enMemoria: 4,
    enNivelCero: 2,
    razon: 3,
    porTabla: 4,
    porPagina: 2,
    bitsPorClave: 0,
  };
  const tabla = (id: number, ...celdas: readonly Escritura[]): Tabla => ({ id, celdas });

  /** Un LSM con estas tablas en cada nivel. */
  function con(...niveles: readonly (readonly Tabla[])[]): Lsm {
    const todas = niveles.flat();
    return {
      ...lsmVacio(),
      archivos: Object.fromEntries(todas.map((una) => [una.id, una])),
      manifiesto: niveles.map((nivel) => nivel.map(({ id }) => id)),
      ultimaTabla: Math.max(0, ...todas.map(({ id }) => id)),
    };
  }

  it('funde quedándose con lo más nuevo, y quita las lápidas solo si se le dice', () => {
    const listas = [
      [pon(1, 9), lapida(3, 8)],
      [pon(1, 2), pon(2, 3), pon(3, 4)],
    ];
    expect(fundir(listas, false)).toEqual([pon(1, 9), pon(2, 3), lapida(3, 8)]);
    expect(fundir(listas, true)).toEqual([pon(1, 9), pon(2, 3)]);
    expect(fundir(listas.toReversed(), false)).toEqual(fundir(listas, false));
  });

  it('busca de lo más nuevo a lo más antiguo y se para en la primera que encuentra', () => {
    const lsm = meterEnMemtable(
      con([tabla(3, lapida(5, 7)), tabla(2, pon(5, 6), pon(8, 5))], [tabla(1, pon(5, 1), pon(9, 2))]),
      pon(9, 8),
      true,
    );
    expect(buscarEnLsm(lsm, 9)).toEqual(pon(9, 8));
    expect(buscarEnLsm(lsm, 5)).toEqual(lapida(5, 7));
    expect(buscarEnLsm(lsm, 8)).toEqual(pon(8, 5));
    expect(buscarEnLsm(lsm, 7)).toBeUndefined();
    expect(contenidoDelLsm(lsm)).toEqual([pon(8, 5), pon(9, 8)]);
    expect(lsm.registro).toEqual([pon(9, 8)]);
    expect(meterEnMemtable(lsm, pon(1, 9), false).registro).toHaveLength(1);
  });

  it('una tabla solo se lee si no la descartan sus extremos ni su filtro', () => {
    const una = tabla(1, pon(10, 1), pon(20, 2));
    expect(mirarEn(una, 9, FORMA).mirada).toBe('fuera-de-rango');
    expect(mirarEn(una, 21, FORMA).mirada).toBe('fuera-de-rango');
    expect(mirarEn(una, 15, FORMA)).toEqual({ mirada: 'no-estaba', celda: null });
    expect(mirarEn(una, 20, FORMA)).toEqual({ mirada: 'encontrada', celda: pon(20, 2) });
    const conFiltro = { ...FORMA, bitsPorClave: 16 };
    const negadas = Array.from({ length: 9 }, (_, orden) => mirarEn(una, 11 + orden, conFiltro).mirada);
    expect(negadas).toContain('el-filtro-dice-que-no');
    expect(mirarEn(una, 10, conFiltro).mirada).toBe('encontrada');
  });

  it('volcar pasa la memoria a una tabla nueva del nivel 0 y vacía el registro', () => {
    const lleno = [pon(3, 1), pon(1, 2)].reduce(
      (lsm, una) => meterEnMemtable(lsm, una, true),
      con([tabla(4, pon(1, 0))]),
    );
    const plan = planDeVolcado(lleno);
    expect(plan).toMatchObject({ causa: 'volcado', salen: [{ id: 5, celdas: [pon(1, 2), pon(3, 1)] }] });
    const escrito = escribirTablas(lleno, plan);
    expect(sobrantes(escrito)).toEqual([5]);
    expect(escrito.registro).toHaveLength(2);
    const hecho = estrenar(escrito, plan, FORMA);
    expect(hecho).toMatchObject({ manifiesto: [[5, 4]], registro: [], memtable: [], ultimaTabla: 5 });
    expect(sobrantes(hecho)).toEqual([]);
  });

  it('por niveles, del 0 bajan todas con las que pisan, y de los demás, la de la escritura más antigua', () => {
    expect([0, 1, 2, 3].map((nivel) => cabenEn(nivel, FORMA))).toEqual([2, 2, 6, 18]);
    const pisan = con(
      [tabla(4, pon(1, 9)), tabla(3, pon(6, 8))],
      [tabla(1, pon(1, 1), pon(3, 2)), tabla(2, pon(9, 3), pon(12, 4))],
    );
    expect(planDeFusion(pisan, FORMA, [])).toMatchObject({
      desde: 0,
      hasta: 1,
      entran: [4, 3, 1],
      tiradas: 1,
      lapidas: 0,
    });
    const lleno = con([], [tabla(5, pon(1, 4)), tabla(7, pon(3, 9), pon(4, 2)), tabla(6, pon(5, 3))]);
    expect(planDeFusion(lleno, FORMA, [])).toMatchObject({ desde: 1, hasta: 2, entran: [7] });
    const empate = con([], [tabla(7, pon(1, 1)), tabla(5, pon(3, 1)), tabla(6, pon(5, 1))]);
    expect(planDeFusion(empate, FORMA, [])).toMatchObject({ desde: 1, hasta: 2, entran: [5] });
    expect(planDeFusion(con([tabla(1, pon(1, 1))], [tabla(2, pon(3, 1))]), FORMA, [])).toBeNull();
  });

  it('por tandas, un nivel espera a tener las suyas y las funde sin mirar abajo', () => {
    const forma: FormaDeLsm = { ...FORMA, politica: 'tamanos' };
    const dos = con([tabla(3, pon(1, 3)), tabla(2, pon(1, 2))], [tabla(1, pon(1, 1))]);
    expect(planDeFusion(dos, forma, [])).toBeNull();
    const tres = con([tabla(4, pon(1, 4)), tabla(3, pon(1, 3)), tabla(2, pon(1, 2))], [tabla(1, pon(1, 1))]);
    const plan = planDeFusion(tres, forma, []);
    expect(plan).toMatchObject({ hasta: 1, entran: [4, 3, 2], salen: [{ id: 5, celdas: [pon(1, 4)] }] });
    if (plan === null) throw new Error('Falta el plan');
    const hecho = tirarTablas(estrenar(escribirTablas(tres, plan), plan, forma), plan);
    expect(hecho.manifiesto).toEqual([[], [5, 1]]);
    expect(Object.keys(hecho.archivos)).toEqual(['1', '5']);
  });

  it('bajar una tabla que no pisa a ninguna la cambia de nivel, y su archivo sigue siendo el mismo', () => {
    const lsm = con(
      [],
      [tabla(1, pon(1, 1)), tabla(2, pon(3, 2)), tabla(3, pon(5, 3))],
      [tabla(4, pon(9, 4))],
    );
    const plan = planDeFusion(lsm, FORMA, []);
    if (plan === null) throw new Error('Falta el plan');
    expect(plan).toMatchObject({ causa: 'mudanza', entran: [1], tiradas: 0 });
    const hecho = hacerPlan(lsm, plan, FORMA);
    expect(hecho.manifiesto).toEqual([[], [2, 3], [1, 4]]);
    expect(hecho.archivos).toEqual(lsm.archivos);
    expect(hecho.ultimaTabla).toBe(4);
  });

  test.prop([fc.uniqueArray(fc.integer({ min: 1, max: 400 }), { minLength: 1, maxLength: 200 })])(
    'ordenar el disco nunca pierde una clave ni deja un nivel con más tablas de las que le caben',
    (claves) => {
      let lsm = lsmVacio();
      claves.forEach((clave, orden) => {
        lsm = meterEnMemtable(lsm, pon(clave, orden + 1), true);
        if (lsm.memtable.length < FORMA.enMemoria) return;
        for (let plan: Plan | null = planDeVolcado(lsm); plan !== null; plan = planDeFusion(lsm, FORMA, [])) {
          lsm = hacerPlan(lsm, plan, FORMA);
        }
      });
      expect(contenidoDelLsm(lsm).map(({ clave }) => clave)).toEqual(claves.toSorted((a, b) => a - b));
      expect(lsm.manifiesto.flat().every((id) => lsm.archivos[id] !== undefined)).toBe(true);
      expect(lsm.manifiesto.every((ids, nivel) => ids.length <= cabenEn(nivel, FORMA))).toBe(true);
    },
  );

  test.prop([
    fc.array(fc.record({ clave: fc.integer({ min: 1, max: 30 }), borra: fc.boolean() }), { maxLength: 120 }),
    fc.constantFrom<FormaDeLsm['politica']>('niveles', 'tamanos'),
  ])('buscar clave a clave y juntar todas las tablas dan lo mismo que un Map', (escrituras, politica) => {
    const forma: FormaDeLsm = { ...FORMA, politica };
    const ultimas = new Map<number, number>();
    let lsm = lsmVacio();
    escrituras.forEach(({ clave, borra }, orden) => {
      lsm = meterEnMemtable(lsm, { clave, version: orden + 1, borra }, true);
      if (borra) ultimas.delete(clave);
      else ultimas.set(clave, orden + 1);
      if (lsm.memtable.length < forma.enMemoria) return;
      for (let plan: Plan | null = planDeVolcado(lsm); plan !== null; plan = planDeFusion(lsm, forma, [])) {
        lsm = hacerPlan(lsm, plan, forma);
      }
    });
    const esperado = [...ultimas].toSorted(([una], [otra]) => una - otra);
    expect(contenidoDelLsm(lsm).map(({ clave, version }) => [clave, version])).toEqual(esperado);
    const buscadas = Array.from({ length: 30 }, (_, orden) => buscarEnLsm(lsm, orden + 1));
    expect(
      buscadas.flatMap((una) => (una === undefined || una.borra ? [] : [[una.clave, una.version]])),
    ).toEqual(esperado);
  });

  it('una lápida se conserva mientras quede algo debajo que tapar', () => {
    const debajo = con([tabla(4, lapida(5, 9)), tabla(3, pon(6, 8))], [], [tabla(1, pon(5, 1))]);
    expect(planDeFusion(debajo, FORMA, [])).toMatchObject({
      salen: [{ id: 5, celdas: [lapida(5, 9), pon(6, 8)] }],
      tiradas: 0,
      lapidas: 0,
    });
    expect(planDeFusion(debajo, FORMA, ['guardar-las-lapidas'])).toMatchObject({
      salen: [{ id: 5, celdas: [pon(6, 8)] }],
      tiradas: 0,
      lapidas: 1,
    });
    const abajo = con([tabla(4, lapida(5, 9)), tabla(3, lapida(6, 8))], [tabla(1, pon(5, 1))]);
    expect(planDeFusion(abajo, FORMA, [])).toMatchObject({
      entran: [4, 3, 1],
      salen: [],
      tiradas: 1,
      lapidas: 2,
    });
  });

  it('las tablas de un nivel quedan en orden, y los niveles vacíos del final desaparecen', () => {
    const lsm = con([tabla(3, pon(5, 5)), tabla(2, pon(4, 4))], [tabla(1, pon(9, 1))]);
    const plan = planDeFusion(lsm, FORMA, []);
    if (plan === null) throw new Error('Falta el plan');
    expect(estrenar(escribirTablas(lsm, plan), plan, FORMA).manifiesto).toEqual([[], [4, 1]]);
    const solo = con([tabla(2, lapida(1, 2)), tabla(1, pon(1, 1))]);
    const nada = planDeFusion(solo, FORMA, []);
    if (nada === null) throw new Error('Falta el plan');
    expect(tirarTablas(estrenar(solo, nada, FORMA), nada)).toMatchObject({ manifiesto: [], archivos: {} });
  });

  it('al volver se borran los archivos que la lista no nombra', () => {
    const lsm = {
      ...con([tabla(1, pon(1, 1))]),
      archivos: { 1: tabla(1, pon(1, 1)), 7: tabla(7, pon(2, 2)) },
    };
    expect(sobrantes(lsm)).toEqual([7]);
    expect(Object.keys(sinSobrantes(lsm).archivos)).toEqual(['1']);
  });

  it('dos tablas se pisan si comparten algún tramo de claves', () => {
    const [una, otra, lejos] = [
      tabla(1, pon(1, 1), pon(5, 1)),
      tabla(2, pon(5, 1), pon(9, 1)),
      tabla(3, pon(6, 1)),
    ];
    expect([sePisan(una, otra), sePisan(otra, una), sePisan(una, lejos), sePisan(lejos, otra)]).toEqual([
      true,
      true,
      false,
      true,
    ]);
  });
});

describe('lo que se busca en memoria', () => {
  it('solo está si la página se ha traído', () => {
    const arbol = guardado(conClaves(10));
    expect(enCache(arbol, RAIZ)).toBeUndefined();
    expect(enCache(visitar(arbol, RAIZ, [], 2, []).arbol, RAIZ)).toMatchObject({ id: RAIZ });
  });
});
