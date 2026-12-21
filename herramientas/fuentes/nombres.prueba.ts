import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { cambiosDeNombre, nombrePostScript, nombresReservados, usosDeNombresReservados } from './nombres.ts';
import { abrirSfnt, conNombres, leerNombres } from './sfnt.ts';
import type { RegistroDeNombre } from './sfnt.ts';

const licencia = (paquete: string): string =>
  readFileSync(new URL(`../../node_modules/${paquete}/LICENSE`, import.meta.url), 'utf8');

const registro = (id: number, texto: string): RegistroDeNombre => ({
  plataforma: 3,
  codificacion: 1,
  idioma: 0x409,
  id,
  texto,
});

describe('nombres reservados por la licencia', () => {
  it('lee los de Charis', () => {
    expect(nombresReservados(licencia('@fontsource/charis'))).toEqual(['Charis', 'SIL']);
  });

  it('no encuentra ninguno donde la licencia no reserva nada', () => {
    expect(nombresReservados(licencia('@fontsource/iosevka'))).toEqual([]);
    expect(nombresReservados(licencia('@fontsource-variable/archivo'))).toEqual([]);
  });

  it('entiende también la forma con un solo nombre', () => {
    expect(nombresReservados('Copyright 2010 Alguien, with Reserved Font Name "Ejemplo".')).toEqual([
      'Ejemplo',
    ]);
    expect(nombresReservados('with Reserved Font Names "Uno", "Dos" and "Tres".')).toEqual([
      'Uno',
      'Dos',
      'Tres',
    ]);
  });
});

describe('dónde aparecen los nombres reservados', () => {
  it('señala los nombres con los que la fuente se presenta y deja pasar la atribución', () => {
    const registros = [
      registro(0, 'Copyright (c) 1997-2025 SIL Global'),
      registro(1, 'Charis'),
      registro(4, 'Charis Bold'),
      registro(8, 'SIL Global'),
      registro(13, 'Licensed under the SIL Open Font License'),
      registro(16, 'Estratos Texto'),
      registro(300, 'Silent alternates'),
    ];
    expect(usosDeNombresReservados(registros, ['Charis', 'SIL']).map((r) => r.id)).toEqual([1, 4]);
  });

  it('no confunde un nombre reservado con una palabra que lo contiene', () => {
    expect(usosDeNombresReservados([registro(1, 'Silicio'), registro(4, 'Sigil')], ['SIL'])).toEqual([]);
  });
});

describe('nombre PostScript', () => {
  it('quita espacios y tildes', () => {
    expect(nombrePostScript('Estratos Código', 'SemiBold Italic')).toBe('EstratosCodigo-SemiBoldItalic');
  });

  test.prop([fc.string({ maxLength: 80 }), fc.string({ maxLength: 40 })])(
    'siempre es ASCII imprimible, sin espacios ni signos prohibidos, y de 63 caracteres como mucho',
    (familia, estilo) => {
      const nombre = nombrePostScript(familia, estilo);
      expect(nombre.length).toBeLessThanOrEqual(63);
      expect(nombre).toMatch(/^[!-~]*$/u);
      expect(nombre).not.toMatch(/[[\](){}<>/%]/u);
    },
  );
});

describe('cambios de nombre de una cara', () => {
  const charis = abrirSfnt(
    new Uint8Array(
      readFileSync(
        new URL('../../node_modules/@fontsource/charis/files/charis-latin-600-italic.woff', import.meta.url),
      ),
    ),
  );

  it('da a la cara la familia nueva con el peso y el estilo que tiene', () => {
    const cambios = cambiosDeNombre(leerNombres(charis), {
      familia: 'Estratos Texto',
      peso: 600,
      estilo: 'italic',
      origen: 'Charis 7.000 (SIL Global)',
    });
    expect(Object.fromEntries(cambios)).toMatchObject({
      1: 'Estratos Texto SemiBold',
      2: 'Italic',
      4: 'Estratos Texto SemiBold Italic',
      6: 'EstratosTexto-SemiBoldItalic',
      7: null,
      16: 'Estratos Texto',
      17: 'SemiBold Italic',
    });
    expect(cambios.get(3)).toMatch(/^7\.000;EstratosTexto-SemiBoldItalic$/u);
    expect(cambios.get(10)).toMatch(/Charis 7\.000 \(SIL Global\)/u);
  });

  it('las caras de siempre se quedan con la familia sin apellidos', () => {
    const cambios = cambiosDeNombre([registro(5, 'Version 1.2')], {
      familia: 'Estratos Texto',
      peso: 700,
      estilo: 'normal',
      origen: 'X',
    });
    expect([cambios.get(1), cambios.get(2), cambios.get(4), cambios.get(17)]).toEqual([
      'Estratos Texto',
      'Bold',
      'Estratos Texto Bold',
      'Bold',
    ]);
    expect(cambios.get(3)).toBe('1.2;EstratosTexto-Bold');
  });

  it('una fuente variable recibe además el prefijo de sus instancias', () => {
    const cambios = cambiosDeNombre([registro(25, 'Archivo')], {
      familia: 'Estratos Interfaz',
      peso: 400,
      estilo: 'normal',
      origen: 'Archivo',
    });
    expect(cambios.get(25)).toBe('EstratosInterfaz');
    expect(cambiosDeNombre([], { familia: 'E', peso: 400, estilo: 'normal', origen: 'X' }).has(25)).toBe(
      false,
    );
  });

  it('después del cambio, la fuente ya no se presenta con ningún nombre reservado', () => {
    const renombrada = conNombres(
      charis,
      cambiosDeNombre(leerNombres(charis), {
        familia: 'Estratos Texto',
        peso: 600,
        estilo: 'italic',
        origen: 'Charis 7.000 (SIL Global)',
      }),
    );
    const nombres = leerNombres(renombrada);
    expect(usosDeNombresReservados(nombres, ['Charis', 'SIL'])).toEqual([]);
    expect(nombres.some((n) => n.id === 7)).toBe(false);
    expect(nombres.find((n) => n.id === 13)?.texto).toMatch(/Reserved Font Names "Charis" and "SIL"/u);
  });
});
