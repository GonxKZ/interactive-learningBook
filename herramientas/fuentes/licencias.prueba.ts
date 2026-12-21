import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defectosDePublicacion } from '../repo/reglas-publicacion.ts';
import { textoDeLicencia } from './licencias.ts';

const licencia = (paquete: string): string =>
  readFileSync(new URL(`../../node_modules/${paquete}/LICENSE`, import.meta.url), 'utf8');

describe('licencia que acompaña a cada familia', () => {
  it('explica de dónde viene la letra y por qué cambia de nombre, y copia la licencia entera', () => {
    const original = licencia('@fontsource/charis');
    const texto = textoDeLicencia({
      familia: 'Estratos Texto',
      origen: 'Charis 7.000',
      reservados: ['Charis', 'SIL'],
      licencia: original,
    });
    expect(texto).toMatch(/^Estratos Texto es un recorte de Charis 7\.000/u);
    expect(texto).toMatch(/reserva los nombres «Charis» y «SIL»/u);
    expect(texto.endsWith(original.replace(/\r\n/gu, '\n'))).toBe(true);
  });

  it('cuando nada está reservado no dice que lo esté', () => {
    const texto = textoDeLicencia({
      familia: 'Estratos Interfaz',
      origen: 'Archivo 2.001',
      reservados: [],
      licencia: licencia('@fontsource-variable/archivo'),
    });
    expect(texto).not.toMatch(/reserva/u);
  });

  it('deja fuera las direcciones de correo, que el repositorio no publica, y dice dónde está el aviso completo', () => {
    const original = licencia('@fontsource/iosevka');
    const texto = textoDeLicencia({
      familia: 'Estratos Código',
      origen: 'Iosevka 22.1.2',
      reservados: [],
      licencia: original,
    });
    expect(texto).toContain('Copyright (c) 2015-2023, Renzhi Li (aka. Belleve Invis)\n');
    expect(texto).toMatch(/registro 0 de la tabla «name»/u);
    expect(defectosDePublicacion({ ruta: 'public/fuentes/x.txt', bytes: texto.length, texto })).toEqual([]);
    expect(texto).toContain(original.slice(original.indexOf('\n')));
  });
  it('escribe los saltos de línea como el resto del repositorio, aunque la licencia original no', () => {
    const texto = textoDeLicencia({
      familia: 'Estratos Texto',
      origen: 'Charis 7.000',
      reservados: [],
      licencia: 'Copyright (c) 2025\r\nThis Font Software is licensed\r\n',
    });
    expect(texto).not.toContain('\r');
    expect(texto).toContain('Copyright (c) 2025\nThis Font Software is licensed\n');
  });
});
