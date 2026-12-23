import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { BITS_DE_UNA_PALABRA, bytesDe, cabenEn, colocar, leer, repartir, vaciar } from './palabra.ts';

const palabra = fc.integer({ min: 0, max: 0xffff_ffff });
const declarados = fc
  .array(fc.integer({ min: 0, max: 32 }), { minLength: 1, maxLength: 12 })
  .map((anchos) => anchos.map((ancho, i) => ({ nombre: ancho === 0 ? '' : `c${String(i)}`, ancho })));
const enCualquierSitio = fc
  .integer({ min: 0, max: 31 })
  .chain((desde) =>
    fc.integer({ min: 1, max: 32 - desde }).map((ancho) => ({ nombre: 'campo', ancho, palabra: 0, desde })),
  );

describe('el reparto', () => {
  test.prop([declarados])('conserva el orden, no pisa a nadie y no parte ningún campo', (campos) => {
    const puestos = repartir(campos);
    expect(puestos.map(({ nombre }) => nombre)).toEqual(
      campos.filter(({ ancho }) => ancho > 0).map(({ nombre }) => nombre),
    );
    let libre = 0;
    for (const { palabra: donde, desde, ancho } of puestos) {
      const bit = donde * BITS_DE_UNA_PALABRA + desde;
      expect(bit).toBeGreaterThanOrEqual(libre);
      expect(desde + ancho).toBeLessThanOrEqual(BITS_DE_UNA_PALABRA);
      libre = bit + ancho;
    }
  });

  test.prop([declarados])('solo deja hueco cuando el siguiente no cabe o se lo han pedido', (campos) => {
    const puestos = new Map(repartir(campos).map((puesto) => [puesto.nombre, puesto]));
    campos.forEach(({ nombre }, i) => {
      const antes = campos[i - 1];
      const suyo = puestos.get(nombre);
      const anterior = antes === undefined ? undefined : puestos.get(antes.nombre);
      if (suyo === undefined || anterior === undefined) return;
      const final = anterior.desde + anterior.ancho;
      const cabe = final + suyo.ancho <= BITS_DE_UNA_PALABRA;
      expect([suyo.palabra, suyo.desde]).toEqual(
        cabe ? [anterior.palabra, final] : [anterior.palabra + 1, 0],
      );
    });
  });
});

describe('escribir un campo', () => {
  test.prop([palabra, enCualquierSitio, fc.nat()])(
    'deja su valor y no toca ningún otro bit',
    (w, campo, n) => {
      const valor = n % cabenEn(campo);
      const escrita = colocar(vaciar(w, campo), campo, valor);
      expect(leer(escrita, campo)).toBe(valor);
      expect(vaciar(escrita, campo)).toBe(vaciar(w, campo));
    },
  );

  test.prop([palabra, enCualquierSitio])('con el valor que ya tenía, no cambia nada', (w, campo) => {
    expect(colocar(vaciar(w, campo), campo, leer(w, campo))).toBe(w);
  });
});

test.prop([fc.array(palabra, { minLength: 1, maxLength: 4 })])(
  'los bytes son los que guarda la máquina',
  (w) => {
    const vista = new DataView(new ArrayBuffer(4 * w.length));
    w.forEach((valor, i) => {
      vista.setUint32(4 * i, valor, true);
    });
    expect(bytesDe(w)).toEqual([...new Uint8Array(vista.buffer)]);
  },
);
