import { createHash } from 'node:crypto';
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { sha256 } from './sha256.ts';

describe('SHA-256 frente a la de Node', () => {
  // Los tamaños rodean los bordes del relleno: 55 y 56 bytes caben o no en el último bloque de 64.
  test.prop([fc.uint8Array({ minLength: 0, maxLength: 300 })])(
    'da el mismo resumen que node:crypto para cualquier contenido',
    (bytes) => {
      expect(sha256(bytes)).toBe(createHash('sha256').update(bytes).digest('hex'));
    },
  );

  test.prop([fc.integer({ min: 50, max: 130 }), fc.integer({ min: 0, max: 255 })])(
    'acierta en todas las longitudes cercanas a uno y dos bloques',
    (longitud, byte) => {
      const bytes = new Uint8Array(longitud).fill(byte);
      expect(sha256(bytes)).toBe(createHash('sha256').update(bytes).digest('hex'));
    },
  );
});
