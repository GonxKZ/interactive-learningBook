import { describe, expect, it } from 'vitest';
import { conGuionesBlandos, cortesDe, GUION_BLANDO, sinGuionesBlandos } from './silabas.ts';

const partida = (palabra: string): string => conGuionesBlandos(palabra).replaceAll(GUION_BLANDO, '-');

describe('partir una palabra al final del renglón', () => {
  it.each([
    ['memoria', 'me-mo-ria'],
    ['procesador', 'pro-ce-sa-dor'],
    ['sistemáticamente', 'sis-te-má-ti-ca-men-te'],
    ['Procesos', 'Pro-ce-sos'],
  ])('una consonante va con la vocal que la sigue: %s', (palabra, esperada) => {
    expect(partida(palabra)).toBe(esperada.replace(/-(?=..$)/u, ''));
  });

  it.each([
    ['ejemplo', 'ejem-plo'],
    ['registro', 're-gis-tro'],
    ['interrumpir', 'in-te-rrum-pir'],
    ['desarrollo', 'de-sa-rro-llo'],
    ['ejecuta', 'eje-cuta'],
    ['escuchar', 'es-cu-char'],
    ['abstracto', 'abs-tracto'],
    ['construcción', 'cons-truc-ción'],
    ['transferir', 'trans-fe-rir'],
    ['algoritmo', 'al-go-ritmo'],
    ['prohibido', 'prohi-bido'],
    ['deshacer', 'des-ha-cer'],
  ])('los grupos se reparten como manda la norma: %s', (palabra, esperada) => {
    expect(partida(palabra)).toBe(esperada);
  });

  it('no separa dos vocales seguidas, ni con una h en medio, ni la y que suena como vocal', () => {
    expect(partida('vehículos')).toBe('vehícu-los');
    expect(partida('coordinar')).toBe('coor-di-nar');
    expect(partida('leeríamos')).toBe('lee-ría-mos');
    expect(partida('proyecto')).toBe('pro-yecto');
  });

  it('respeta el prefijo sub- delante de l y de r', () => {
    expect(partida('subrutina')).toBe('sub-ru-tina');
    expect(partida('sublista')).toBe('sub-lista');
    expect(partida('sublevar')).toBe('su-ble-var');
  });

  it('no deja un trozo malsonante al principio del renglón', () => {
    expect(partida('cálculo')).toBe('cálculo');
    expect(partida('vehículo')).toBe('vehículo');
    expect(partida('computador')).toBe('compu-ta-dor');
    expect(partida('calcular')).toBe('cal-cu-lar');
  });

  it('deja enteras las cortas, las siglas y las de otros idiomas', () => {
    for (const palabra of ['donde', 'CUADERNO', 'hardware', 'buffer', 'thread', 'scheduler', 'commit'])
      expect(cortesDe(palabra)).toEqual([]);
  });

  it('en una frase solo toca las palabras', () => {
    const frase = 'La pila crece: 4.096 bytes, siempre.';
    expect(partida(frase)).toBe('La pila crece: 4.096 bytes, siem-pre.');
    expect(sinGuionesBlandos(conGuionesBlandos(frase))).toBe(frase);
  });
});
