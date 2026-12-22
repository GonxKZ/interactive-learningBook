import { describe, expect, it } from 'vitest';
import { operar, recorrer, type Entrada, type Etapa } from './camino.ts';
import { FORMATOS, patronDeTexto, type Modo, type NombreDeFormato } from './flotante.ts';

const caso = (
  texto: string,
  {
    formato = 'binary32',
    modo = 'al-par',
    subnormales = true,
  }: { formato?: NombreDeFormato; modo?: Modo; subnormales?: boolean } = {},
): Entrada => {
  const [a = '', signo = '', b = ''] = texto.split(' ');
  const operacion = ({ '+': 'sumar', '-': 'restar', '*': 'multiplicar', '/': 'dividir' } as const)[signo];
  if (operacion === undefined) throw new Error(`«${texto}» no es una operación`);
  const f = FORMATOS[formato];
  const leer = (t: string): bigint => patronDeTexto(f, t) ?? -1n;
  return { formato: f, operacion, a: leer(a), b: leer(b), modo, subnormales };
};
const etapa = <Cual extends Etapa['etapa']>(e: Entrada, cual: Cual): Extract<Etapa, { etapa: Cual }> => {
  const encontrada = recorrer(e).find((una): una is Extract<Etapa, { etapa: Cual }> => una.etapa === cual);
  if (encontrada === undefined) throw new Error(`No pasa por «${cual}»`);
  return encontrada;
};
const etapas = (e: Entrada): string[] => recorrer(e).map((una) => una.etapa);

describe('sumar etapa a etapa', () => {
  it('en 16 777 216 + 1 el 1 se corre 24 posiciones y se queda en el bit de guarda: es un empate', () => {
    const e = caso('16777216 + 1');
    expect(etapas(e)).toEqual(['separar', 'alinear', 'operar', 'normalizar', 'redondear', 'juntar']);
    expect(etapa(e, 'alinear')).toMatchObject({ grande: 'a', distancia: 24, movido: 4n, exponente: 24 });
    expect(etapa(e, 'redondear')).toMatchObject({ resto: 'mitad', sube: false, seLlena: false });
    expect(operar(e).patron).toBe(0x4b80_0000n);
    // El siguiente es impar por dentro, y el empate se resuelve al revés.
    expect(etapa(caso('16777218 + 1'), 'redondear')).toMatchObject({ resto: 'mitad', sube: true });
    expect(operar(caso('16777218 + 1')).patron).toBe(0x4b80_0002n);
  });

  it('dos números de signo contrario se restan, y al perder bits por delante hay que subirlo', () => {
    const e = caso('1.5 - 1.25');
    expect(etapa(e, 'operar')).toMatchObject({ como: 'restar', signo: 0 });
    expect(etapa(e, 'normalizar')).toMatchObject({ movido: -2, exponente: -2, enElFondo: false });
    expect(operar(e).patron).toBe(0x3e80_0000n);
    expect(etapa(caso('-1.5 + 1.25'), 'operar')).toMatchObject({ como: 'restar', signo: 1 });
    expect(etapa(caso('1.25 - 1.5'), 'operar')).toMatchObject({ como: 'restar', signo: 1 });
    expect(etapa(caso('-1.25 - 1.5'), 'operar')).toMatchObject({ como: 'sumar', signo: 1 });
  });

  it('si se cancela todo no hay nada que normalizar, y el signo lo pone el modo', () => {
    expect(etapas(caso('1 - 1'))).toEqual(['separar', 'alinear', 'operar', 'juntar']);
    expect(etapa(caso('1 - 1'), 'juntar')).toMatchObject({ cierre: 'cancelado', patron: 0n });
    expect(operar(caso('1 - 1', { modo: 'hacia-abajo' })).patron).toBe(0x8000_0000n);
  });

  it('al subir se puede llenar y pasar a la potencia siguiente', () => {
    const e = caso('0x3fffffff + 0x33800000');
    expect(etapa(e, 'redondear')).toMatchObject({
      sube: true,
      seLlena: true,
      exponente: 1,
      significando: 0x80_0000n,
    });
    expect(operar(e).patron).toBe(0x4000_0000n);
  });

  it('un operando lejísimos solo deja su rastro en el bit pegajoso', () => {
    expect(etapa(caso('1 + 1e-30'), 'alinear')).toMatchObject({ distancia: 100, movido: 1n });
    expect(operar(caso('1 + 1e-30', { modo: 'hacia-arriba' })).patron).toBe(0x3f80_0001n);
    expect(operar(caso('1 - 1e-30', { modo: 'hacia-cero' })).patron).toBe(0x3f7f_ffffn);
  });
});

describe('multiplicar y dividir', () => {
  it('el producto tiene el doble de bits y puede hacer falta correrlo uno', () => {
    const e = caso('1.5 * 1.5');
    expect(etapa(e, 'operar')).toMatchObject({ exponente: 0, bitsDeMas: 23, registro: 0xc0_0000n ** 2n });
    expect(etapa(e, 'normalizar')).toMatchObject({ movido: 1, exponente: 1 });
    expect(operar(e).patron).toBe(0x4010_0000n);
  });

  it('un cociente que no se acaba deja el bit pegajoso a 1', () => {
    expect(etapa(caso('1 / 3'), 'operar').registro & 1n).toBe(1n);
    expect(etapa(caso('1 / 4'), 'operar').registro & 1n).toBe(0n);
    expect(operar(caso('1 / 3')).patron).toBe(0x3eaa_aaabn);
    expect(operar(caso('-1 / 3')).patron).toBe(0xbeaa_aaabn);
  });
});

describe('el principio y el final de la regla', () => {
  it('por debajo del menor normal no se puede subir más', () => {
    const e = caso('0x00800000 / 2');
    expect(etapa(e, 'normalizar')).toMatchObject({ enElFondo: true, movido: 1, exponente: -126 });
    expect(etapa(e, 'juntar')).toMatchObject({ cierre: 'subnormal', patron: 0x0040_0000n });
    expect(operar(e).avisos).toMatchObject({ seQuedaCorto: false, inexacta: false });
    expect(operar(caso('1 / 0x7f7fffff')).avisos).toMatchObject({ seQuedaCorto: true, inexacta: true });
  });

  it('por debajo del menor subnormal queda en cero, y avisa', () => {
    const e = caso('0x00000001 / 4');
    expect(etapa(e, 'juntar')).toMatchObject({ cierre: 'a-cero', patron: 0n });
    expect(operar(e).avisos).toMatchObject({ seQuedaCorto: true, inexacta: true });
    expect(operar(caso('0x00000001 / 4', { modo: 'hacia-arriba' })).patron).toBe(1n);
  });

  it('sin subnormales entran y salen ceros', () => {
    const e = caso('0x00800001 - 0x00800000', { subnormales: false });
    expect(etapa(e, 'juntar')).toMatchObject({ cierre: 'volcado', patron: 0n });
    expect(operar(e).avisos).toMatchObject({ seQuedaCorto: true, inexacta: true });
    const entra = caso('0x00000001 * 0x7f000000', { subnormales: false });
    expect(etapa(entra, 'separar').a).toMatchObject({ clase: 'cero', volcado: true });
    expect(etapa(entra, 'separar').b.volcado).toBe(false);
    expect(operar(entra).patron).toBe(0n);
  });

  it('por arriba desborda, y siempre avisa de que no es exacto', () => {
    const e = caso('0x7f7fffff + 0x7f7fffff');
    expect(etapa(e, 'juntar')).toMatchObject({ cierre: 'desbordado', patron: 0x7f80_0000n });
    expect(operar(e).avisos).toMatchObject({ desborda: true, inexacta: true });
    expect(operar(caso('0x7f7fffff + 0x7f7fffff', { modo: 'hacia-cero' })).patron).toBe(0x7f7f_ffffn);
  });
});

describe('las reglas que contestan sin hacer la cuenta', () => {
  const NADA = 0xffc0_0000n;
  it.each([
    ['0 / 0', 'cero-entre-cero', NADA, 'invalida'],
    ['inf - inf', 'infinito-menos-infinito', NADA, 'invalida'],
    ['inf + -inf', 'infinito-menos-infinito', NADA, 'invalida'],
    ['0 * inf', 'cero-por-infinito', NADA, 'invalida'],
    ['-inf * 0', 'cero-por-infinito', NADA, 'invalida'],
    ['inf / -inf', 'infinito-entre-infinito', NADA, 'invalida'],
    ['1 / -0', 'algo-entre-cero', 0xff80_0000n, 'entreCero'],
    ['inf + 1', 'infinito-mas-algo', 0x7f80_0000n, null],
    ['1 - inf', 'infinito-mas-algo', 0xff80_0000n, null],
    ['inf + inf', 'infinito-mas-algo', 0x7f80_0000n, null],
    ['-2 * inf', 'infinito-por-algo', 0xff80_0000n, null],
    ['inf / -2', 'infinito-entre-algo', 0xff80_0000n, null],
    ['-inf / 0', 'infinito-entre-algo', 0xff80_0000n, null],
    ['-1 / inf', 'algo-entre-infinito', 0x8000_0000n, null],
    ['0 / -3', 'cero-entre-algo', 0x8000_0000n, null],
    ['-3 * 0', 'cero-por-algo', 0x8000_0000n, null],
    ['0 + -0', 'suma-de-ceros', 0n, null],
    ['-0 + -0', 'suma-de-ceros', 0x8000_0000n, null],
    ['0 + 1.5', 'suma-con-un-cero', 0x3fc0_0000n, null],
    ['0 - 1.5', 'suma-con-un-cero', 0xbfc0_0000n, null],
    ['-1.5 - 0', 'suma-con-un-cero', 0xbfc0_0000n, null],
  ] as const)('%s', (texto, regla, patron, aviso) => {
    const e = caso(texto);
    expect(etapas(e)).toEqual(['separar', 'regla']);
    expect(etapa(e, 'regla')).toMatchObject({ regla, patron });
    const encendidos = Object.entries(operar(e).avisos).flatMap(([cual, si]) => (si ? [cual] : []));
    expect(encendidos).toEqual(aviso === null ? [] : [aviso]);
  });

  it('hacia abajo, 0 + (−0) es −0', () => {
    expect(operar(caso('0 + -0', { modo: 'hacia-abajo' })).patron).toBe(0x8000_0000n);
  });

  it('un `NaN` pasa de largo con su carga, y si avisaba se calla', () => {
    const e = caso('0x7f800001 + 0xffc00002');
    expect(etapa(e, 'regla')).toMatchObject({ regla: 'nan', de: 'a', patron: 0x7fc0_0001n });
    expect(operar(e).avisos.invalida).toBe(true);
    expect(etapa(caso('1 + 0xffc00002'), 'regla')).toMatchObject({ de: 'b', patron: 0xffc0_0002n });
    expect(operar(caso('1 + 0xffc00002')).avisos.invalida).toBe(false);
  });
});
