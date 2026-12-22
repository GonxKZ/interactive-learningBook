import { describe, expect, it } from 'vitest';
import {
  ARQUITECTURAS,
  esCanonica,
  indiceEn,
  lineaDePagina,
  lineaDeTabla,
  marcar,
  mirarLinea,
  permite,
  queRecibeElSistema,
  reglasEn,
  REGLAS_HABITUALES,
  type Permisos,
} from './arquitecturas.ts';

const x86 = ARQUITECTURAS['x86-64'];
const x86De5 = ARQUITECTURAS['x86-64-5'];
const sv39 = ARQUITECTURAS.sv39;
const arm = ARQUITECTURAS.aarch64;
const REGLAS = REGLAS_HABITUALES;
const TODO: Permisos = {
  usuario: true,
  leer: true,
  escribir: true,
  ejecutarEnUsuario: true,
  ejecutarEnSupervisor: true,
};
const leida = { clase: 'leer', modo: 'usuario' } as const;

describe('la dirección se parte en índices de nueve bits y un desplazamiento de doce', () => {
  it('en x86-64, con cuatro niveles', () => {
    expect(x86.niveles.map(({ bit }) => indiceEn(0x7f3a_1234_5678n, bit))).toEqual([254, 232, 145, 325]);
  });
  it('en x86-64 con cinco, el primero sale de los bits 48 a 56', () => {
    const indices = x86De5.niveles.map(({ bit }) => indiceEn(0x00ff_7f3a_1234_5678n, bit));
    expect(indices).toEqual([255, 254, 232, 145, 325]);
  });
  it('la página del trampolín de xv6 usa las últimas líneas de sus tablas', () => {
    expect(sv39.niveles.map(({ bit }) => indiceEn(0x3f_ffff_f000n, bit))).toEqual([0xff, 0x1ff, 0x1ff]);
  });
});

describe('qué direcciones son válidas', () => {
  it.each([
    [x86, 0x7fff_ffff_ffffn, true],
    [x86, 0x8000_0000_0000n, false],
    [x86, 0xffff_7fff_ffff_ffffn, false],
    [x86, 0xffff_8000_0000_0000n, true],
    [x86De5, 0x8000_0000_0000n, true],
    [x86De5, 0x0100_0000_0000_0000n, false],
    [x86De5, 0xff00_0000_0000_0000n, true],
    [sv39, 0x3f_ffff_ffffn, true],
    [sv39, 0x40_0000_0000n, false],
    [sv39, 0xffff_ffc0_0000_0000n, true],
    [arm, 0xffff_ffff_ffffn, true],
    [arm, 0x1_0000_0000_0000n, false],
    [arm, 0xffff_0000_0000_0000n, true],
  ] as const)('en %o, %s: %s', (arquitectura, direccion, valida) => {
    expect(esCanonica(arquitectura, direccion)).toBe(valida);
  });
});

describe('lo que dice una línea en x86-64', () => {
  it('sin el bit de presente no dice nada más', () => {
    expect(mirarLinea(x86, 0xffff_ffff_ffff_fffen, 3, REGLAS)).toEqual({ clase: 'ausente' });
  });
  it('en un nivel intermedio, dónde está la tabla siguiente y qué permite', () => {
    expect(mirarLinea(x86, 0x1_2005n, 1, REGLAS)).toEqual({
      clase: 'tabla',
      marco: 0x12,
      permisos: { ...TODO, escribir: false },
    });
  });
  it('en el último, la página, con el bit de no ejecutar arriba del todo', () => {
    const permisos = { ...TODO, ejecutarEnUsuario: false, ejecutarEnSupervisor: false };
    expect(mirarLinea(x86, 0x8000_0000_00ab_c167n, 3, REGLAS)).toEqual({
      clase: 'pagina',
      marco: 0xabc,
      permisos,
      global: true,
      usada: true,
      modificada: true,
    });
  });
  it('con el bit 7 puesto, el PDPT da una página de 1 GiB y el PD una de 2 MiB', () => {
    expect(mirarLinea(x86, 0x4000_0083n, 1, REGLAS)).toMatchObject({ clase: 'pagina', marco: 0x4_0000 });
    expect(mirarLinea(x86, 0x60_0083n, 2, REGLAS)).toMatchObject({ clase: 'pagina', marco: 0x600 });
    expect(mirarLinea(x86, 0x60_0083n, 3, REGLAS)).toMatchObject({ clase: 'pagina', global: false });
  });
  it('hay bits que tienen que estar a cero', () => {
    const reservada = { clase: 'reservada' };
    expect(mirarLinea(x86, 0x1083n, 0, REGLAS)).toEqual(reservada);
    expect(mirarLinea(x86, 0x1103n, 0, REGLAS)).toEqual(reservada);
    expect(mirarLinea(x86, 0x1103n, 1, REGLAS)).toMatchObject({ clase: 'tabla' });
    expect(mirarLinea(x86De5, 0x1083n, 1, REGLAS)).toEqual(reservada);
    expect(mirarLinea(x86, 0x4020_0083n, 1, REGLAS)).toEqual(reservada);
    expect(mirarLinea(x86, 0x60_2083n, 2, REGLAS)).toEqual(reservada);
    expect(mirarLinea(x86, 0x1_0000_0000_1003n, 3, REGLAS)).toEqual(reservada);
    expect(mirarLinea(x86, 0x8000_0000_0000_1003n, 3, { ...REGLAS, nx: false })).toEqual(reservada);
  });
  it('el bit 12 de una página grande no es parte de la dirección', () => {
    expect(mirarLinea(x86, 0x60_1083n, 2, REGLAS)).toMatchObject({ clase: 'pagina', marco: 0x600 });
  });
});

describe('lo que dice una línea en Sv39', () => {
  it('la que imprime el laboratorio de xv6 lleva a la dirección que él imprime', () => {
    expect(mirarLinea(sv39, 0x21fc_f45bn, 2, REGLAS)).toEqual({
      clase: 'pagina',
      marco: 0x8_7f3d,
      permisos: {
        usuario: true,
        leer: true,
        escribir: false,
        ejecutarEnUsuario: true,
        ejecutarEnSupervisor: false,
      },
      global: false,
      usada: true,
      modificada: false,
    });
  });
  it('sin permisos es un puntero a la tabla siguiente, y en el último nivel no puede serlo', () => {
    expect(mirarLinea(sv39, 0x21fd_a801n, 0, REGLAS)).toEqual({
      clase: 'tabla',
      marco: 0x8_7f6a,
      permisos: TODO,
    });
    expect(mirarLinea(sv39, 0x21fd_a801n, 2, REGLAS)).toEqual({ clase: 'ausente' });
  });
  it('una página de 2 MiB tiene que empezar en un múltiplo de 2 MiB', () => {
    expect(mirarLinea(sv39, (0x8_0200n << 10n) | 0xcfn, 1, REGLAS)).toMatchObject({ clase: 'pagina' });
    expect(mirarLinea(sv39, (0x8_0201n << 10n) | 0xcfn, 1, REGLAS)).toEqual({ clase: 'reservada' });
    expect(mirarLinea(sv39, (0x8_0200n << 10n) | 0xcfn, 0, REGLAS)).toEqual({ clase: 'reservada' });
  });
  it('escribir sin leer está reservado, y también los bits de arriba', () => {
    expect(mirarLinea(sv39, 0x05n, 2, REGLAS)).toEqual({ clase: 'reservada' });
    expect(mirarLinea(sv39, (1n << 54n) | 0xcfn, 2, REGLAS)).toEqual({ clase: 'reservada' });
    expect(mirarLinea(sv39, 0x41n, 0, REGLAS)).toEqual({ clase: 'reservada' });
  });
});

describe('lo que dice una línea en AArch64', () => {
  it('los dos últimos bits dicen de qué clase es', () => {
    expect(mirarLinea(arm, 0x1_2000n, 1, REGLAS)).toEqual({ clase: 'ausente' });
    expect(mirarLinea(arm, 0x1_2002n, 1, REGLAS)).toEqual({ clase: 'ausente' });
    expect(mirarLinea(arm, 0x1_2003n, 1, REGLAS)).toEqual({ clase: 'tabla', marco: 0x12, permisos: TODO });
    expect(mirarLinea(arm, 0x4000_0401n, 1, REGLAS)).toMatchObject({ clase: 'pagina', marco: 0x4_0000 });
    expect(mirarLinea(arm, 0x4000_0401n, 0, REGLAS)).toEqual({ clase: 'ausente' });
    expect(mirarLinea(arm, 0x4000_0401n, 3, REGLAS)).toEqual({ clase: 'ausente' });
  });
  it.each([
    [0b00n, { usuario: false, escribir: true }],
    [0b01n, { usuario: true, escribir: true }],
    [0b10n, { usuario: false, escribir: false }],
    [0b11n, { usuario: true, escribir: false }],
  ] as const)('los bits AP %s son los de la tabla del manual', (ap, permisos) => {
    expect(mirarLinea(arm, 0x1_2403n | (ap << 6n), 3, REGLAS)).toMatchObject({ permisos });
  });
  it('se puede prohibir ejecutar por separado al usuario y al supervisor', () => {
    expect(mirarLinea(arm, 0x1_2403n | (1n << 54n), 3, REGLAS)).toMatchObject({
      permisos: { ejecutarEnUsuario: false, ejecutarEnSupervisor: true },
    });
    expect(mirarLinea(arm, 0x1_2403n | (1n << 53n), 3, REGLAS)).toMatchObject({
      permisos: { ejecutarEnUsuario: true, ejecutarEnSupervisor: false },
    });
  });
  it('el bit 11 dice lo contrario que el global de x86', () => {
    expect(mirarLinea(arm, 0x1_2403n, 3, REGLAS)).toMatchObject({ global: true });
    expect(mirarLinea(arm, 0x1_2c03n, 3, REGLAS)).toMatchObject({ global: false });
  });
  it('sin el bit de acceso, la página existe pero todavía no se puede usar', () => {
    expect(mirarLinea(arm, 0x1_2003n, 3, REGLAS)).toMatchObject({ clase: 'pagina', usada: false });
  });
});

describe('a quién se deja pasar', () => {
  const supervisor = (clase: 'leer' | 'escribir' | 'ejecutar') => ({ clase, modo: 'supervisor' }) as const;
  it('un programa solo entra en páginas de usuario', () => {
    expect(permite(TODO, leida, REGLAS)).toBe(true);
    expect(permite({ ...TODO, usuario: false }, leida, REGLAS)).toBe(false);
    expect(permite({ ...TODO, escribir: false }, { clase: 'escribir', modo: 'usuario' }, REGLAS)).toBe(false);
    expect(permite({ ...TODO, leer: false }, leida, REGLAS)).toBe(false);
    expect(
      permite({ ...TODO, ejecutarEnUsuario: false }, { clase: 'ejecutar', modo: 'usuario' }, REGLAS),
    ).toBe(false);
  });
  it('con SMAP y SMEP, el supervisor no toca ni ejecuta páginas de usuario', () => {
    const sin = { ...REGLAS, smap: false, smep: false };
    for (const clase of ['leer', 'escribir', 'ejecutar'] as const) {
      expect(permite(TODO, supervisor(clase), REGLAS)).toBe(false);
      expect(permite(TODO, supervisor(clase), sin)).toBe(true);
      expect(permite({ ...TODO, usuario: false }, supervisor(clase), REGLAS)).toBe(true);
    }
    expect(permite(TODO, supervisor('ejecutar'), { ...REGLAS, smep: false })).toBe(true);
    expect(permite(TODO, supervisor('leer'), { ...REGLAS, smap: false })).toBe(true);
  });
  it('sin WP, el supervisor escribe hasta en lo que es de solo lectura', () => {
    const soloLectura = { ...TODO, usuario: false, escribir: false };
    expect(permite(soloLectura, supervisor('escribir'), REGLAS)).toBe(false);
    expect(permite(soloLectura, supervisor('escribir'), { ...REGLAS, wp: false })).toBe(true);
  });
});

describe('qué protecciones existen', () => {
  const NINGUNA = { wp: false, nx: false, smep: false, smap: false };
  it('en x86-64 se pueden apagar todas', () => {
    expect(reglasEn('x86-64', NINGUNA)).toEqual(NINGUNA);
  });
  it('en Sv39 solo se elige si el supervisor puede tocar páginas de usuario', () => {
    expect(reglasEn('sv39', NINGUNA)).toEqual({ wp: true, nx: true, smep: true, smap: false });
    expect(reglasEn('sv39', { ...NINGUNA, smap: true })).toMatchObject({ smap: true });
  });
  it('en AArch64 mandan solo los permisos de la línea', () => {
    expect(reglasEn('aarch64', REGLAS)).toEqual({ wp: true, nx: true, smep: false, smap: false });
  });
});

describe('qué recibe el sistema operativo', () => {
  const escribir = { clase: 'escribir', modo: 'usuario' } as const;
  const ejecutar = { clase: 'ejecutar', modo: 'supervisor' } as const;
  it('en x86-64, el código de error que da la MMU de un Zen 4', () => {
    const codigo = (acceso: Parameters<typeof permite>[1], motivo: 'ausente' | 'reservada' | 'permiso') =>
      queRecibeElSistema('x86-64', acceso, { motivo, nivel: 2 }, REGLAS);
    expect(codigo(leida, 'ausente')).toBe('#PF con el código 0x4');
    expect(codigo(leida, 'permiso')).toBe('#PF con el código 0x5');
    expect(codigo(escribir, 'permiso')).toBe('#PF con el código 0x7');
    expect(codigo(escribir, 'reservada')).toBe('#PF con el código 0xf');
    expect(codigo(ejecutar, 'ausente')).toBe('#PF con el código 0x10');
    expect(queRecibeElSistema('x86-64', leida, { motivo: 'no-canonica', nivel: null }, REGLAS)).toBe('#GP');
  });
  it('el código solo dice que era una ejecución si NX o SMEP están activos', () => {
    const fallo = { motivo: 'ausente', nivel: 0 } as const;
    expect(queRecibeElSistema('x86-64', ejecutar, fallo, { ...REGLAS, nx: false })).toContain('0x10');
    const sin = { ...REGLAS, nx: false, smep: false };
    expect(queRecibeElSistema('x86-64', ejecutar, fallo, sin)).toBe('#PF con el código 0x0');
  });
  it('en Sv39, una causa distinta para cada clase de acceso', () => {
    const fallo = { motivo: 'permiso', nivel: 2 } as const;
    expect(queRecibeElSistema('sv39', ejecutar, fallo, REGLAS)).toBe('scause 12');
    expect(queRecibeElSistema('sv39', leida, fallo, REGLAS)).toBe('scause 13');
    expect(queRecibeElSistema('sv39', escribir, fallo, REGLAS)).toBe('scause 15');
  });
  it('en AArch64, qué ha fallado y en qué nivel', () => {
    const recibe = (motivo: 'no-canonica' | 'ausente' | 'permiso' | 'sin-usar', nivel: number | null) =>
      queRecibeElSistema('aarch64', leida, { motivo, nivel }, REGLAS);
    expect(recibe('ausente', 2)).toBe('un fallo de traducción de nivel 2');
    expect(recibe('no-canonica', null)).toBe('un fallo de traducción de nivel 0');
    expect(recibe('permiso', 3)).toBe('un fallo de permiso de nivel 3');
    expect(recibe('sin-usar', 3)).toBe('un fallo del bit de acceso de nivel 3');
  });
});

describe('escribir líneas', () => {
  const casos = Object.entries(ARQUITECTURAS).flatMap(([id, arquitectura]) =>
    arquitectura.niveles.flatMap(({ pagina }, nivel) =>
      pagina === null ? [] : [[id, nivel, arquitectura] as const],
    ),
  );
  it.each(casos)('en %s, una página del nivel %i se lee como se escribió', (_id, nivel, arquitectura) => {
    for (const usuario of [true, false]) {
      for (const escribir of [true, false]) {
        for (const ejecutar of [true, false]) {
          const pedida = { usuario, escribir, ejecutar, global: escribir, marco: 0x8_0000 };
          const linea = lineaDePagina(arquitectura, nivel, pedida);
          expect(mirarLinea(arquitectura, linea, nivel, REGLAS)).toMatchObject({
            clase: 'pagina',
            marco: 0x8_0000,
            global: escribir,
            permisos: { usuario, escribir, leer: true, ejecutarEnUsuario: ejecutar && usuario },
          });
        }
      }
    }
  });
  it('una línea que lleva a otra tabla se lee como se escribió', () => {
    for (const arquitectura of Object.values(ARQUITECTURAS)) {
      const linea = lineaDeTabla(arquitectura, 0x1234);
      expect(mirarLinea(arquitectura, linea, 0, REGLAS)).toMatchObject({ clase: 'tabla', marco: 0x1234 });
    }
  });
});

describe('los bits que enciende el procesador', () => {
  it('en x86-64, el de acceso en todos los niveles y el de modificada en el último', () => {
    expect(marcar(x86, 0x1003n, { esPagina: false, escribe: true })).toBe(0x1023n);
    expect(marcar(x86, 0x1003n, { esPagina: true, escribe: false })).toBe(0x1023n);
    expect(marcar(x86, 0x1003n, { esPagina: true, escribe: true })).toBe(0x1063n);
  });
  it('en Sv39, solo en la línea de la página', () => {
    expect(marcar(sv39, 0x1n, { esPagina: false, escribe: true })).toBe(0x1n);
    expect(marcar(sv39, 0xfn, { esPagina: true, escribe: false })).toBe(0x4fn);
    expect(marcar(sv39, 0xfn, { esPagina: true, escribe: true })).toBe(0xcfn);
  });
  it('en AArch64, ninguno: el de acceso lo enciende el sistema operativo', () => {
    expect(marcar(arm, 0x3n, { esPagina: true, escribe: true })).toBe(0x3n);
  });
});
