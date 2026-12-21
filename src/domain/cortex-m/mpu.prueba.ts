import { describe, expect, it } from 'vitest';
import { defectosDeRegion, juzgar, primeraProhibida } from './mpu.ts';
import type { ConfiguracionDeMpu, Permiso, RegionDeMpu } from './mpu.ts';

const TODA_LA_SRAM: RegionDeMpu = {
  numero: 0,
  base: 0x20000000,
  tamano: 8192,
  permiso: 'todos-escriben',
  ejecutable: true,
};
const HUECO: RegionDeMpu = { numero: 1, base: 0x20000820, tamano: 32, permiso: 'nada', ejecutable: false };

const encendida = (...regiones: readonly RegionDeMpu[]): ConfiguracionDeMpu => ({
  activa: true,
  fondo: false,
  regiones,
});
const escribe = (direccion: number, privilegiado = true) =>
  ({ clase: 'escribir', direccion, privilegiado }) as const;
const lee = (direccion: number, privilegiado = true) => ({ clase: 'leer', direccion, privilegiado }) as const;
const ejecuta = (direccion: number, privilegiado = true) =>
  ({ clase: 'ejecutar', direccion, privilegiado }) as const;

describe('una región bien escrita', () => {
  it('mide una potencia de dos entre 32 bytes y 4 GiB', () => {
    expect(defectosDeRegion(HUECO)).toEqual([]);
    expect(defectosDeRegion({ ...HUECO, base: 0, tamano: 2 ** 32 })).toEqual([]);
    for (const tamano of [0, 16, 48, 33, 2 ** 33, -32]) {
      expect(defectosDeRegion({ ...HUECO, base: 0, tamano })).toEqual(['tamano']);
    }
  });

  it('empieza en un múltiplo de su tamaño', () => {
    expect(defectosDeRegion({ ...HUECO, tamano: 64 })).toEqual(['alineacion']);
    expect(defectosDeRegion({ ...HUECO, base: 0x20000840, tamano: 64 })).toEqual([]);
    expect(defectosDeRegion({ ...HUECO, base: 0x20000821 })).toEqual(['alineacion']);
    expect(defectosDeRegion({ ...HUECO, base: -32 })).toEqual(['alineacion']);
  });

  it('lleva un número del 0 al 7', () => {
    expect(defectosDeRegion({ ...HUECO, numero: 7 })).toEqual([]);
    expect(defectosDeRegion({ ...HUECO, numero: 8 })).toEqual(['numero']);
    expect(defectosDeRegion({ ...HUECO, numero: -1 })).toEqual(['numero']);
    expect(defectosDeRegion({ ...HUECO, numero: 1.5 })).toEqual(['numero']);
  });
});

describe('con la MPU apagada', () => {
  const apagada: ConfiguracionDeMpu = { activa: false, fondo: false, regiones: [HUECO] };

  it('manda el mapa del procesador, aunque haya regiones escritas', () => {
    expect(juzgar(apagada, escribe(0x20000820))).toEqual({ permitido: true, decide: { quien: 'mapa' } });
    expect(juzgar(apagada, ejecuta(0x20000820, false)).permitido).toBe(true);
  });

  it('sigue sin poderse ejecutar desde los periféricos', () => {
    expect(juzgar(apagada, ejecuta(0x40020000))).toEqual({ permitido: false, decide: { quien: 'mapa' } });
    expect(juzgar(apagada, lee(0x40020000)).permitido).toBe(true);
  });
});

describe('con la MPU encendida', () => {
  it('un acceso fuera de todas las regiones falla', () => {
    expect(juzgar(encendida(HUECO), lee(0x20000000))).toEqual({
      permitido: false,
      decide: { quien: 'nadie' },
    });
  });

  it('salvo que el mapa de fondo esté puesto y el código tenga privilegios', () => {
    const conFondo = { ...encendida(HUECO), fondo: true };
    expect(juzgar(conFondo, lee(0x20000000))).toEqual({ permitido: true, decide: { quien: 'fondo' } });
    expect(juzgar(conFondo, lee(0x20000000, false))).toEqual({
      permitido: false,
      decide: { quien: 'nadie' },
    });
    expect(juzgar(conFondo, ejecuta(0x40020000)).permitido).toBe(false);
  });

  it('si dos regiones se pisan manda la de número más alto, estén en el orden que estén', () => {
    const conHueco = { permitido: false, decide: { quien: 'region', numero: 1 } };
    expect(juzgar(encendida(TODA_LA_SRAM, HUECO), escribe(0x20000820))).toEqual(conHueco);
    expect(juzgar(encendida(HUECO, TODA_LA_SRAM), escribe(0x20000820))).toEqual(conHueco);
    const alReves = encendida({ ...TODA_LA_SRAM, numero: 2 }, HUECO);
    expect(juzgar(alReves, escribe(0x20000820))).toEqual({
      permitido: true,
      decide: { quien: 'region', numero: 2 },
    });
  });

  it('una región llega hasta su último byte y no más', () => {
    const configuracion = encendida(TODA_LA_SRAM, HUECO);
    expect(juzgar(configuracion, escribe(0x2000081f)).permitido).toBe(true);
    expect(juzgar(configuracion, escribe(0x2000083f)).permitido).toBe(false);
    expect(juzgar(configuracion, escribe(0x20000840)).permitido).toBe(true);
    expect(juzgar(configuracion, escribe(0x20001fff)).permitido).toBe(true);
    expect(juzgar(configuracion, escribe(0x20002000)).permitido).toBe(false);
  });

  it('una región mal escrita no cuenta', () => {
    const torcida = { ...HUECO, tamano: 64 };
    expect(juzgar(encendida(TODA_LA_SRAM, torcida), escribe(0x20000830))).toEqual({
      permitido: true,
      decide: { quien: 'region', numero: 0 },
    });
  });

  it.each<[Permiso, string]>([
    ['nada', '----'],
    ['privilegiado-escribe', 'rw--'],
    ['los-demas-leen', 'rwr-'],
    ['todos-escriben', 'rwrw'],
    ['privilegiado-lee', 'r---'],
    ['todos-leen', 'r-r-'],
  ])('el permiso «%s» deja %s', (permiso, esperado) => {
    const configuracion = encendida({ ...TODA_LA_SRAM, permiso });
    const puede = (juicio: { permitido: boolean }, letra: string) => (juicio.permitido ? letra : '-');
    const d = 0x20000000;
    expect(
      puede(juzgar(configuracion, lee(d)), 'r') +
        puede(juzgar(configuracion, escribe(d)), 'w') +
        puede(juzgar(configuracion, lee(d, false)), 'r') +
        puede(juzgar(configuracion, escribe(d, false)), 'w'),
    ).toBe(esperado);
  });

  it('para ejecutar hacen falta permiso de lectura y que la región lo admita', () => {
    const d = 0x20000000;
    expect(juzgar(encendida(TODA_LA_SRAM), ejecuta(d)).permitido).toBe(true);
    expect(juzgar(encendida({ ...TODA_LA_SRAM, ejecutable: false }), ejecuta(d)).permitido).toBe(false);
    expect(juzgar(encendida({ ...TODA_LA_SRAM, permiso: 'nada' }), ejecuta(d)).permitido).toBe(false);
    expect(juzgar(encendida({ ...TODA_LA_SRAM, permiso: 'privilegiado-lee' }), ejecuta(d, false)).permitido).toBe(
      false,
    );
  });

  it('los circuitos del propio procesador se quedan fuera: siempre valen las reglas del mapa', () => {
    const cerrada = encendida({ ...HUECO, base: 0, tamano: 2 ** 32 });
    expect(juzgar(cerrada, escribe(0xe000ed94))).toEqual({ permitido: true, decide: { quien: 'mapa' } });
    expect(juzgar(cerrada, ejecuta(0xe000ed94)).permitido).toBe(false);
    expect(juzgar(cerrada, escribe(0xe0100000)).permitido).toBe(false);
  });
});

describe('la primera dirección prohibida de un tramo', () => {
  const configuracion = encendida(TODA_LA_SRAM, HUECO);

  it('es el principio del hueco si el tramo empieza antes', () => {
    expect(primeraProhibida(configuracion, 'escribir', 0x200007f8, 96)).toBe(0x20000820);
  });

  it('es la primera del tramo si ya empieza dentro', () => {
    expect(primeraProhibida(configuracion, 'escribir', 0x20000830, 4)).toBe(0x20000830);
  });

  it('no hay si el tramo no lo toca', () => {
    expect(primeraProhibida(configuracion, 'escribir', 0x20000000, 0x820)).toBeNull();
    expect(primeraProhibida(configuracion, 'escribir', 0x20000840, 96)).toBeNull();
    expect(primeraProhibida(configuracion, 'escribir', 0x20000820, 0)).toBeNull();
  });

  it('también cambia donde cambian las reglas del mapa', () => {
    const apagada = { ...configuracion, activa: false };
    expect(primeraProhibida(apagada, 'ejecutar', 0x3ffffff0, 32)).toBe(0x40000000);
    expect(primeraProhibida(apagada, 'leer', 0x3ffffff0, 32)).toBeNull();
  });

  it('es la que sigue a la última región si detrás no hay ninguna', () => {
    expect(primeraProhibida(configuracion, 'escribir', 0x20001ff0, 32)).toBe(0x20002000);
  });
});
