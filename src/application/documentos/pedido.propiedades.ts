/**
 * Leyes de la dirección pedida: lo que sale es siempre una ruta segura, y cualquier ruta segura va y
 * vuelve sin cambios.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { esRutaSegura } from '#dominio/catalogo/coherencia.ts';
import { leerPedido } from './pedido.ts';

const trozoHostil = fc.constantFrom(
  '..',
  '.',
  '/',
  '//',
  '%2e',
  '%2E%2e',
  '%252e',
  '%25',
  '%2f',
  '%2F',
  '%5c',
  '\\',
  '%00',
  '%c0%ae',
  '%u002e',
  ':',
  '?',
  '#',
  'a',
  'etc',
  'passwd',
  '~',
  '：',
  '．．',
  '\u2215',
  'documentos',
);
const direccionHostil = fc.array(fc.oneof(trozoHostil, fc.string({ unit: 'binary', maxLength: 4 })), {
  maxLength: 12,
});

describe('la dirección pedida', () => {
  test.prop([direccionHostil])('nunca da una ruta que salga de su carpeta', (trozos) => {
    const pedido = leerPedido(`/${trozos.join('')}`);
    if (pedido === null) return;
    expect(pedido.ruta === '' || esRutaSegura(pedido.ruta)).toBe(true);
    expect(pedido.ruta === '' ? pedido.carpeta : true).toBe(true);
  });

  const tramo = fc
    .string({ unit: 'grapheme', minLength: 1, maxLength: 12 })
    .filter((texto) => esRutaSegura(texto) && !texto.includes('/'));

  test.prop([fc.array(tramo, { minLength: 1, maxLength: 5 }), fc.boolean()])(
    'una ruta segura va y vuelve sin cambios',
    (tramos, carpeta) => {
      const direccion = `/${tramos.map((uno) => encodeURIComponent(uno)).join('/')}${carpeta ? '/' : ''}`;
      expect(leerPedido(direccion)).toEqual({ ruta: tramos.join('/'), carpeta, consulta: '' });
    },
  );
});
