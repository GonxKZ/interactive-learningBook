import { describe, expect, it } from 'vitest';
import { donde, MIB, REGIONES, sitioDe } from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/cajonera.ts';
import { PASOS } from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/casos.ts';
import lamina from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/montaje.ts';
import { aliasDelBit, bitDelAlias, enHexadecimal, MAPA, STM32F429 } from '#dominio/cortex-m/mapa.ts';
import { letrerosDe } from '#dominio/libro/legible.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const LOS_PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza }, paso) => ({ id, paso, pieza })),
);
const EN_REPOSO = montaje(REPOSO).solidos;
const enElPaso = (recorrido: string, paso: number): readonly Solido[] =>
  montaje(estadoDelPaso(recorrido, paso)).solidos;

const hay = (solidos: readonly Solido[], cual: string): boolean => solidos.some(({ id }) => id === cual);
type Caja = Extract<Solido, { readonly forma: 'caja' | 'cilindro' | 'esfera' }>;
/** Una caja o un cilindro del dibujo, por su nombre. */
function pieza(solidos: readonly Solido[], cual: string): Caja {
  const suya = solidos.find(({ id }) => id === cual);
  if (suya?.forma !== 'caja' && suya?.forma !== 'cilindro') throw new Error(`no está «${cual}»`);
  return suya;
}
const encendida = (solidos: readonly Solido[], cual: string): boolean => (pieza(solidos, cual).luz ?? 0) > 0;
/** Lo que pone en una ficha, renglón a renglón. */
const pone = (solidos: readonly Solido[], cual: string): readonly string[] =>
  letrerosDe([pieza(solidos, cual)]).map(({ texto }) => texto);

/** Dónde empieza una memoria del chip y cuántos bytes tiene. */
function memoria(cual: string): { readonly desde: number; readonly bytes: number } {
  const suya = STM32F429.find(({ id }) => id === cual);
  if (suya === undefined) throw new Error(`el chip no lleva «${cual}»`);
  return { desde: suya.desde, bytes: suya.hasta - suya.desde + 1 };
}
const [FLASH, SRAM] = [memoria('flash'), memoria('memoria-sram')];

/** Lo que mide una casilla en el dibujo, de lado a lado. */
const CASILLA = donde(MIB, 0)[0] - donde(0, 0)[0];
const CIFRAS = [0x00000000, 0x08000000, 0x20000020, 0x22002014, 0x40020014, 0xe000ed08, 0xffffffff];

describe('la cajonera, a escala', () => {
  it.each(CIFRAS.map((una) => [enHexadecimal(una), una] as const))(
    '%s está donde dicen sus tres primeras cifras',
    (escrita, direccion) => {
      const { armario, cajon, casilla } = sitioDe(direccion);
      const cifras = [armario, cajon, casilla].map((uno) => uno.toString(16).toUpperCase()).join('');
      expect(`0x${cifras}`).toBe(escrita.slice(0, 5));
    },
  );

  it('cada región empieza en su armario y mide los suyos, y entre todas llenan los dieciséis', () => {
    const POR_ARMARIO = 256 * MIB;
    expect(REGIONES.reduce((suma, { cuantos }) => suma + cuantos, 0) * POR_ARMARIO).toBe(2 ** 32);
    for (const { pieza: suya, desde, cuantos } of REGIONES) {
      const enElMapa = MAPA.find(({ id }) => id === suya);
      // En el armario E está primero lo del procesador, que es solo una casilla, y detrás, lo del fabricante.
      const principio = suya === 'fabricante' ? 0xe0100000 : desde * POR_ARMARIO;
      expect([suya, enElMapa?.desde]).toEqual([suya, principio]);
      expect([suya, enElMapa?.hasta]).toEqual([suya, (desde + cuantos) * POR_ARMARIO - 1]);
    }
  });

  it('un cajón más allá está debajo, y un armario más allá, a la derecha', () => {
    const [aqui, debajo, alLado] = [donde(0, 0), donde(16 * MIB, 0), donde(256 * MIB, 0)];
    expect(debajo[0]).toBeCloseTo(aqui[0]);
    expect(debajo[1]).toBeLessThan(aqui[1]);
    expect(alLado[0]).toBeGreaterThan(aqui[0] + 15 * CASILLA);
    expect(alLado[1]).toBeCloseTo(aqui[1]);
  });

  it('la flash llena sus dos casillas, y desde la 0 se ven las mismas', () => {
    expect(FLASH.bytes).toBe(2 * MIB);
    for (const cual of ['mapa/flash', 'mapa/repetida'])
      expect([cual, pieza(EN_REPOSO, cual).mide[0]]).toEqual([cual, expect.closeTo(2 * CASILLA)]);
    // La SRAM no llega a un quinto de casilla, y se dibuja algo más ancha para que se vea.
    expect(SRAM.bytes / MIB).toBeLessThan(0.2);
    expect(pieza(EN_REPOSO, 'mapa/sram').mide[0]).toBeLessThan(CASILLA / 2);
  });
});

describe('lo que se cuenta con números', () => {
  it('de los 256 cajones, llevan algo nueve, y cuatro son de teclas', () => {
    const cajones = new Set(
      EN_REPOSO.flatMap(({ id }) => /^cajon\/(?<cual>..)\//u.exec(id)?.groups?.['cual'] ?? []),
    );
    expect([...cajones].toSorted()).toEqual(['00', '08', '20', '40', 'e0']);
    const deTeclas = EN_REPOSO.filter(({ id }) => id.startsWith('alias/')).map(
      ({ copias }) => copias?.cuantas[1],
    );
    expect(deTeclas).toEqual([2, 2]);
    expect(EN_REPOSO.filter(({ id }) => /^hilo\/[^/]+\/0$/u.test(id))).toHaveLength(5);
  });

  it('las dos memorias son un byte por cada 1872 direcciones', () => {
    const bytes = FLASH.bytes + SRAM.bytes;
    expect(bytes).toBe(2_293_760);
    expect(Math.floor(2 ** 32 / bytes)).toBe(1872);
  });

  it('las teclas de los casos son las de sus bits', () => {
    expect(aliasDelBit(0x20000100, 5)).toBe(0x22002014);
    expect(0x22002014 - 0x22000000).toBe(256 * 32 + 5 * 4);
    expect(aliasDelBit(0x40020014, 5)).toBe(0x42400294);
    expect(0x40020014 - 0x40000000).toBe(131_092);
    expect(131_092 * 32 + 20).toBe(0x400294);
    expect(bitDelAlias(0x22002000)).toEqual({ direccion: 0x20000100, bit: 0 });
  });
});

describe('los pasos', () => {
  it('cada uno de los que se leen tiene su dibujo, y uno que no existe es un error', () => {
    expect(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length])).toEqual(
      expect.arrayContaining(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
    expect(Object.keys(PASOS)).toHaveLength(lamina.recorridos.length);
    expect(() => estadoDelPaso('encender-una-pata', 3)).toThrow('no conoce el paso 4');
    expect(() => estadoDelPaso('otro', 0)).toThrow('no conoce');
  });

  it('en reposo está dibujada cada pieza de la ficha y ninguna otra, y encendidas, las dos casillas que se piden', () => {
    const dibujadas = EN_REPOSO.flatMap(({ pieza: suya }) => (suya === undefined ? [] : [suya]));
    expect(new Set(dibujadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
    const encendidas = EN_REPOSO.filter(({ luz = 0, material }) => luz > 0 || material === 'dato');
    expect(encendidas.map(({ id }) => id)).toEqual(['casilla/0', 'casilla/1']);
  });

  it.each(LOS_PASOS)('en «$id» $paso no hay dos cosas con el mismo nombre', ({ id, paso }) => {
    const nombres = enElPaso(id, paso).map((uno) => uno.id);
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it.each(LOS_PASOS)('«$id» $paso se distingue de lo que había antes', ({ id, paso }) => {
    expect(enElPaso(id, paso)).not.toEqual(EN_REPOSO);
    if (paso > 0) expect(enElPaso(id, paso)).not.toEqual(enElPaso(id, paso - 1));
  });
});

describe('lo que pasa en cada caso', () => {
  it('la dirección se lee cifra a cifra, y cada vez se enciende un sitio más pequeño', () => {
    const [armario, cajon, casilla, resto] = [0, 1, 2, 3].map((paso) => enElPaso('cifra-a-cifra', paso));
    if (!armario || !cajon || !casilla || !resto) throw new Error('faltan pasos');
    const levantadas = (solidos: readonly Solido[]) =>
      Array.from({ length: 8 }, (_, i) =>
        encendida(solidos, `procesador/dato/cifra/${String(i)}`) ? 1 : 0,
      ).join('');
    expect([armario, cajon, casilla, resto].map(levantadas)).toEqual([
      '10000000',
      '01000000',
      '00100000',
      '00011111',
    ]);
    expect(encendida(armario, 'cifra/4')).toBe(true);
    expect([armario, cajon, casilla].map((uno) => hay(uno, 'casilla/0'))).toEqual([false, false, true]);
  });

  it('mientras llega el 4 vienen también dos instrucciones, por el otro camino', () => {
    const { viajes } = estadoDelPaso('una-suma-de-una-variable', 1);
    expect(viajes.map(({ por }) => por).toSorted()).toEqual(['codigo', 'sistema']);
    const enLaSram = estadoDelPaso('el-programa-en-la-sram', 1);
    expect(enLaSram.viajes.map(({ por }) => por)).toEqual(['sistema']);
    expect(hay(enElPaso('el-programa-en-la-sram', 1), 'espera')).toBe(true);
  });

  it('con tres instrucciones se pierde una bandera, y con las teclas quedan las dos', () => {
    const bits = (caso: 'una-bandera-perdida' | 'una-bandera-con-su-alias') =>
      Array.from({ length: 8 }, (_, bit) => pone(enElPaso(caso, 2), `sram/bit/${String(7 - bit)}`)).join('');
    expect(bits('una-bandera-perdida')).toBe('00100000');
    expect(bits('una-bandera-con-su-alias')).toBe('00100001');
  });

  it('al pulsar una tecla se abren su cajón y el de la palabra', () => {
    const abierto = (solidos: readonly Solido[], cual: string) =>
      pieza(solidos, `cajon/${cual}/suelo`).mide[2];
    const pulsada = enElPaso('una-bandera-con-su-alias', 0);
    expect(abierto(pulsada, '22')).toBe(abierto(pulsada, '20'));
    // El de la flash tiene algo, pero no se le está pidiendo nada, y solo sale una rendija.
    expect(abierto(pulsada, '20')).toBeGreaterThan(abierto(pulsada, '08'));
    expect(encendida(pulsada, 'sram/tecla/5')).toBe(true);
    expect(pieza(pulsada, 'sram/tecla/5').en[1]).toBeLessThan(pieza(pulsada, 'sram/tecla/4').en[1]);
  });

  it('por la puerta cerrada no sale nada', () => {
    const cerradas = LOS_PASOS.map(({ id, paso }) => estadoDelPaso(id, paso)).filter(
      ({ cerrada }) => cerrada !== null,
    );
    expect(cerradas).toHaveLength(5);
    for (const { cerrada, viajes, dato, instruccion } of cerradas) {
      expect(viajes.filter(({ por }) => por === cerrada)).toEqual([]);
      expect(dato.mal === true || instruccion.mal === true).toBe(true);
    }
    expect(hay(enElPaso('saltar-a-un-periferico', 1), 'puerta/sistema/barrera')).toBe(true);
    expect(hay(enElPaso('una-region-prohibida', 1), 'puerta/codigo/barrera')).toBe(true);
    expect(hay(enElPaso('sin-privilegios', 1), 'dentro/barrera')).toBe(true);
  });

  it('de las dieciséis patas se encienden las que dice el número que se escribe', () => {
    const encendidas = (caso: string, paso: number) =>
      Array.from({ length: 16 }, (_, pata) => pata).filter((pata) =>
        encendida(enElPaso(caso, paso), `puerto/pata/${String(pata)}`),
      );
    const patasDe = (numero: number) =>
      Array.from({ length: 16 }, (_, pata) => pata).filter((pata) => ((numero >> pata) & 1) === 1);
    expect(encendidas('escribir-la-palabra-entera', 0)).toEqual(patasDe(0x1008));
    expect(encendidas('escribir-la-palabra-entera', 1)).toEqual(patasDe(0x0020));
    expect(encendidas('escribir-la-palabra-entera', 2)).toEqual(patasDe(0x1008 | 0x0020));
    expect(encendidas('sin-reloj', 0)).toEqual([]);
    expect(encendidas('sin-reloj', 2)).toEqual([5]);
  });

  it('un fallo de lectura deja la dirección en el BFAR, y uno de escritura, no', () => {
    expect(pone(enElPaso('leer-donde-no-hay-nada', 1), 'dentro/guardado')).toEqual(['BFAR', '0x0BADCAFE']);
    expect(pone(enElPaso('escribir-donde-no-hay-nada', 2), 'dentro/guardado')).toEqual(['BFAR', 'no vale']);
    expect(hay(enElPaso('escribir-donde-no-hay-nada', 1), 'dentro/guardado')).toBe(false);
  });

  it('la palabra 15 se busca donde diga el VTOR', () => {
    const [antes, despues] = [estadoDelPaso('mover-la-tabla', 0), estadoDelPaso('mover-la-tabla', 2)];
    expect([antes.vtor, antes.dato.direccion]).toEqual([0, 15 * 4]);
    expect([despues.vtor, despues.dato.direccion]).toEqual([0x20000000, 0x20000000 + 15 * 4]);
    expect(pone(enElPaso('sin-privilegios', 1), 'dentro/vtor')).toEqual(['VTOR', '0x00000000']);
  });

  it('el trozo prohibido a la pila mide 32 bytes, empieza en un múltiplo de 32 y no toca las variables', () => {
    const [cabe, noCabe] = [0, 1].map((paso) => estadoDelPaso('la-pila-llega-al-tope', paso).dato.direccion);
    const [desde, hasta] = [0x20000040, 0x2000005f];
    expect(hasta - desde + 1).toBe(32);
    expect(desde % 32).toBe(0);
    // Las variables del programa son la caja, 32 bytes, y dos palabras.
    expect(desde).toBeGreaterThanOrEqual(0x20000000 + 32 + 2 * 4);
    expect(cabe).toBe(hasta + 1);
    expect(noCabe).toBe(hasta + 1 - 4);
    expect(hay(enElPaso('la-pila-llega-al-tope', 1), 'sram/variable/tope')).toBe(true);
  });

  it('con la pila por delante, el registro que no cabe cae fuera de la SRAM', () => {
    const [cabe, noCabe] = [0, 1].map((paso) => estadoDelPaso('la-pila-por-delante', paso).dato.direccion);
    expect(cabe).toBe(SRAM.desde);
    expect(noCabe).toBe(SRAM.desde - 4);
    expect(sitioDe(noCabe ?? 0)).toEqual({ armario: 1, cajon: 15, casilla: 15 });
  });

  it('el DMA no sale por ninguna puerta', () => {
    const solidos = enElPaso('el-dma-no-pregunta', 1);
    expect(hay(solidos, 'dma')).toBe(true);
    expect(encendida(solidos, 'puerta/sistema')).toBe(false);
    expect(pone(solidos, 'sram/variable')).toEqual(['pasos 9']);
  });

  it('lo de fuera aparece solo en sus casos, y en el otro chip la flash cambia de cajón', () => {
    expect(hay(EN_REPOSO, 'fuera/placa')).toBe(false);
    expect(pone(enElPaso('una-memoria-de-fuera', 1), 'fuera/pone')).toEqual(['guarda 7']);
    expect(pone(enElPaso('una-pantalla-de-fuera', 1), 'fuera/pone')).toEqual(['A']);
    const otro = enElPaso('otro-chip', 1);
    expect(hay(otro, 'cajon/08/suelo')).toBe(false);
    expect(pieza(otro, 'mapa/flash').en[0]).toBeLessThan(pieza(EN_REPOSO, 'mapa/flash').en[0] + CASILLA);
    expect(pone(otro, 'mesa/nombre')).toEqual(['LM3S8962']);
  });
});
