import { describe, expect, it } from 'vitest';
import { instanciar } from '../../../ui/lenguaje-l/instanciar-wasm.ts';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { analizar } from '../analisis.ts';
import { CONDICIONES, type Particula } from '../anfitrion.ts';
import { analizarMarcado } from '../../texto/marcado.ts';
import { abrirCaja } from '../wasm/ejecutar-wasm.ts';
import { comparar } from './comparar.ts';
import { extraer, nodoEn, ponerEnHojas, type ProgramaEnHojas } from './hojas.ts';
import { HOJAS, type NombreDeHoja } from './nombres-de-hojas.ts';
import { desvariar, PROGRAMAS_DEL_TALLER, variar } from './programas.ts';

const particulas = Array.from({ length: 50 }, (_, id): Particula => ({
  id: BigInt(id),
  x: 2 * id + 1,
  y: 50,
  vx: id % 7,
  vy: -(id % 5),
  edad: 0n,
}));
const dentro = ({ x, y }: Particula): boolean => x >= 0 && x <= 100 && y >= 0 && y <= 100;

function enHojas(fuente: string): ProgramaEnHojas {
  const { texto, comprobado, fichas } = analizar(fuente);
  if (comprobado === null) throw new TypeError(`Tenía que estar bien escrito:\n${fuente}`);
  return ponerEnHojas(texto, comprobado, fichas);
}
const veces = (texto: string, trozo: string): number => texto.split(trozo).length - 1;

/** El programa con una variación puesta, y cómo era antes. */
function conVariacion(cual: string): {
  readonly antes: string;
  readonly ahora: string;
  readonly elegido: string;
} {
  const [id, suya] = cual.split('/');
  const programa = PROGRAMAS_DEL_TALLER.find((uno) => uno.id === id);
  const variacion = programa?.variaciones.find((una) => una.id === suya);
  const ahora = programa === undefined || variacion === undefined ? null : variar(programa.fuente, variacion);
  if (programa === undefined || variacion === undefined || ahora === null) throw new RangeError(cual);
  return { antes: programa.fuente, ahora, elegido: variacion.elegido };
}
/** Las líneas que da el trozo elegido en una etapa. Las que no estaban antes de la variación, con una marca delante. */
function loQueDa(cual: string, etapa: NombreDeHoja): readonly string[] {
  const { antes, ahora, elegido } = conVariacion(cual);
  const programa = enHojas(ahora);
  const desde = ahora.indexOf(elegido);
  const en = (indice: number) => ({ linea: 0, columna: 0, desplazamiento: 0, indice });
  const nodo = nodoEn(programa, { inicio: en(desde), fin: en(desde + elegido.length) });
  const { nuevas } = comparar(enHojas(antes), programa, etapa);
  return extraer(programa, etapa, nodo).renglones.map(
    ({ id, texto }) => `${nuevas.has(id) ? '> ' : ''}${texto.trim()}`,
  );
}
const VARIACIONES = PROGRAMAS_DEL_TALLER.flatMap(({ id, fuente, variaciones }) =>
  variaciones.map((variacion) => [`${id}/${variacion.id}`, fuente, variacion] as const),
);

describe.each(PROGRAMAS_DEL_TALLER.map((uno) => [uno.id, uno] as const))(
  'el programa «%s» del taller',
  (id, { fuente, elegido }) => {
    it('tiene una sola vez el trozo que aparece elegido', () => {
      expect(fuente.split(elegido)).toHaveLength(2);
    });

    it('mueve las partículas durante diez segundos y las mantiene a la vista', () => {
      const caja = abrirCaja(instanciar, comprobar(fuente), particulas, CONDICIONES);
      const fallos = new Set<bigint>();
      for (let paso = 0; paso < 600; paso += 1)
        for (const fallida of caja.avanzar(1 / 60).fallos) fallos.add(fallida.id);
      const alFinal = particulas.map((_, cual) => caja.leer(cual));
      // Las que caen al centro pasan tan cerca que alguna sale despedida.
      const quedan = alFinal.filter(dentro).length;
      expect(quedan).toBeGreaterThanOrEqual(id === 'giran' ? 25 : 50);
      expect(alFinal.filter(({ x }, cual) => x !== particulas[cual]?.x).length).toBeGreaterThan(40);
      expect(Array.from(fallos)).toEqual(id === 'se-para' ? [0n, 10n, 20n, 30n, 40n] : []);
    });

    it('se puede leer en todas las hojas, y cada línea tiene una explicación bien escrita', () => {
      const programa = enHojas(fuente);
      for (const cual of HOJAS) {
        const renglones = programa.hoja(cual).flatMap((trozo) => trozo.renglones);
        expect(renglones.length).toBeGreaterThan(10);
        for (const { glosa } of renglones) expect(analizarMarcado(glosa).errores).toEqual([]);
      }
    });
  },
);

describe.each(VARIACIONES)('la variación «%s»', (_, fuente, variacion) => {
  it('se hace y se deshace, y deja a la vista lo que cambia', () => {
    const ahora = variar(fuente, variacion);
    if (ahora === null) throw new TypeError('No se puede hacer');
    expect(desvariar(ahora, variacion)).toBe(fuente);
    expect(veces(ahora, variacion.elegido)).toBe(1);
    // Ya está puesta: no hay dónde ponerla otra vez.
    expect(variar(ahora, variacion)).toBeNull();
  });

  it('mueve las partículas', () => {
    const caja = abrirCaja(
      instanciar,
      enHojas(variar(fuente, variacion) ?? '').comprobado,
      particulas,
      CONDICIONES,
    );
    for (let paso = 0; paso < 60; paso += 1) caja.avanzar(1 / 60);
    const movidas = particulas.filter(({ x, y }, cual) => {
      const ahora = caja.leer(cual);
      return ahora.x !== x || ahora.y !== y;
    });
    expect(movidas.length).toBeGreaterThan(40);
  });

  it('dice lo que ha pasado en tres renglones', () => {
    expect(analizarMarcado(variacion.queHaPasado).errores).toEqual([]);
    expect(variacion.queHaPasado.length).toBeLessThanOrEqual(180);
  });
});

/** Lo que cuentan las variaciones, línea a línea. */
describe('lo que pasa con cada variación', () => {
  it('con más espacios solo cambia la columna del error', () => {
    const da = (etapa: NombreDeHoja): readonly string[] => loQueDa('cuadrado/espacios', etapa);
    for (const etapa of ['fichas', 'arbol', 'pila', 'intermedio'] as const)
      expect(da(etapa).filter((linea) => linea.startsWith('>'))).toEqual([]);
    expect(da('llvm').filter((linea) => linea.startsWith('>'))).toEqual([
      '> call void @l_error(i32 1, i32 2, i32 17)',
    ]);
    expect(da('procesador')).toEqual(['imul rsi, rsi', expect.stringMatching(/^> jo \.L\d+_p1_2_17$/u)]);
    expect(da('navegador').filter((linea) => linea.startsWith('>'))).toEqual(['> i32.const 17']);
  });

  it('una suma cambia en cada hoja la instrucción que hace la cuenta', () => {
    const una = (etapa: NombreDeHoja): string | undefined =>
      loQueDa('cuadrado/suma', etapa).find((linea) => linea.startsWith('>'));
    expect(una('fichas')).toBe('> +');
    expect(una('arbol')).toBe('> +');
    expect(una('pila')).toBe('> SUMA_E');
    expect(una('llvm')).toContain('@llvm.sadd.with.overflow.i64');
    expect(una('intermedio')).toContain('suma_e');
    expect(una('procesador')).toBe('> add rsi, rsi');
    expect(una('navegador')).toBe('> call $suma');
    // Y en LLVM IR el salto, porque el nombre de los bloques sale del de la cuenta.
    expect(loQueDa('cuadrado/suma', 'llvm').filter((linea) => linea.startsWith('>'))).toEqual([
      expect.stringContaining('@llvm.sadd.with.overflow.i64'),
      expect.stringMatching(/^> br i1 %\d+, label %suma\.\d+\.no_cabe, label %suma\.\d+\.cabe$/u),
    ]);
  });

  it('el número que no cabe para a las partículas de 93 en adelante', () => {
    const todas = Array.from({ length: 101 }, (_, id): Particula => ({
      id: BigInt(id),
      x: 50,
      y: 50,
      vx: 0,
      vy: 0,
      edad: 0n,
    }));
    const { comprobado } = enHojas(conVariacion('cuadrado/no-cabe').ahora);
    const { fallos } = abrirCaja(instanciar, comprobado, todas, CONDICIONES).avanzar(1 / 60);
    expect(fallos.map(({ id }) => Number(id))).toEqual([93, 94, 95, 96, 97, 98, 99, 100]);
    expect(new Set(fallos.map(({ fallo }) => fallo.clase))).toEqual(new Set(['desbordamiento']));
    expect(loQueDa('cuadrado/no-cabe', 'procesador').at(-1)).toMatch(/^jo /u);
  });

  it('con decimales, de ocho líneas de LLVM IR quedan tres', () => {
    const { antes } = conVariacion('cuadrado/decimales');
    const programa = enHojas(antes);
    const desde = antes.indexOf('n * n');
    const en = (indice: number) => ({ linea: 0, columna: 0, desplazamiento: 0, indice });
    const nodo = nodoEn(programa, { inicio: en(desde), fin: en(desde + 5) });
    expect(extraer(programa, 'llvm', nodo).renglones).toHaveLength(8);
    expect(loQueDa('cuadrado/decimales', 'llvm')).toEqual([
      '> %1 = load double, ptr %n',
      '> %2 = load double, ptr %n',
      '> %3 = fmul double %1, %2',
    ]);
    expect(loQueDa('cuadrado/decimales', 'procesador')).toEqual(['> mulsd xmm0, xmm0']);
  });

  it('la gravedad de la Luna no toca ninguna instrucción de x86-64', () => {
    const { antes, ahora } = conVariacion('rebotan/luna');
    expect(comparar(enHojas(antes), enHojas(ahora), 'procesador')).toEqual({
      nuevas: new Set(),
      quitadas: 0,
    });
    for (const etapa of HOJAS)
      expect(comparar(enHojas(antes), enHojas(ahora), etapa).nuevas.size).toBeLessThanOrEqual(1);
  });

  it('el producto por 1.0 sigue en todas las hojas', () => {
    const da = (etapa: NombreDeHoja): string => loQueDa('rebotan/sin-perder', etapa).join('\n');
    expect(da('pila')).toContain('MUL_N');
    expect(da('llvm')).toContain('fmul');
    expect(da('intermedio')).toContain('mul_n');
    expect(da('procesador')).toContain('mulsd');
    expect(da('navegador')).toContain('f64.mul');
  });

  it('con el viento del revés, en cada etapa aparece lo que cambia el signo de 30.0', () => {
    const nuevas = (etapa: NombreDeHoja): string =>
      loQueDa('viento/reves', etapa)
        .filter((linea) => linea.startsWith('>'))
        .join(' ');
    expect(nuevas('fichas')).toBe('> -');
    expect(nuevas('arbol')).toContain('-');
    expect(nuevas('pila')).toBe('> NEG_N');
    expect(nuevas('llvm')).toContain('fneg');
    expect(nuevas('intermedio')).toContain('neg_n');
    expect(nuevas('procesador')).toContain('xorpd');
    expect(nuevas('navegador')).toBe('> f64.neg');
  });

  it('con un divisor que nunca es cero, la comprobación sigue ahí', () => {
    const { ahora } = conVariacion('se-para/nunca-cero');
    const caja = abrirCaja(instanciar, enHojas(ahora).comprobado, particulas, CONDICIONES);
    expect(caja.avanzar(1 / 60).fallos).toEqual([]);
    expect(loQueDa('se-para/nunca-cero', 'llvm').join('\n')).toMatch(/icmp eq i64 %\d+, 0/u);
  });

  it('entre cero con decimales da `inf`, y la partícula deja de estar en algún sitio', () => {
    const { ahora } = conVariacion('se-para/decimales');
    const caja = abrirCaja(instanciar, enHojas(ahora).comprobado, particulas, CONDICIONES);
    expect(caja.avanzar(1 / 60).fallos).toEqual([]);
    expect(particulas.filter((_, cual) => Number.isNaN(caja.leer(cual).x)).map(({ id }) => id)).toEqual([
      0n,
      10n,
      20n,
      30n,
      40n,
    ]);
  });
});
