import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { aplanarFicha } from './fichas.ts';
import { motorLexico, tokenizar } from './lexico.ts';
import { longitudUtf8 } from './posicion.ts';

describe('propiedades del analizador léxico de L', () => {
  test.prop([fc.string({ unit: 'grapheme', maxLength: 120 })], { numRuns: 200 })(
    'cualquier texto termina en fichas o errores sin lanzar excepciones y con posiciones crecientes',
    (fuente) => {
      const resultado = tokenizar(fuente);
      expect(resultado.fichas.length).toBeGreaterThanOrEqual(1);
      const ultima = resultado.fichas[resultado.fichas.length - 1];
      expect(ultima?.tipo).toBe('fin');
      const maxBytes = longitudUtf8(resultado.fuenteNormalizada);
      for (let i = 0; i < resultado.fichas.length; i += 1) {
        const ficha = resultado.fichas[i];
        expect(ficha).toBeDefined();
        if (ficha === undefined) continue;
        expect(ficha.tramo.inicio.linea).toBeGreaterThanOrEqual(1);
        expect(ficha.tramo.inicio.columna).toBeGreaterThanOrEqual(1);
        expect(ficha.tramo.inicio.desplazamiento).toBeLessThanOrEqual(ficha.tramo.fin.desplazamiento);
        expect(ficha.tramo.fin.desplazamiento).toBeLessThanOrEqual(maxBytes);
        const previa = resultado.fichas[i - 1];
        if (previa !== undefined) {
          expect(ficha.tramo.inicio.desplazamiento).toBeGreaterThanOrEqual(previa.tramo.fin.desplazamiento);
        }
      }
    },
  );

  test.prop([fc.string({ maxLength: 80 })], { numRuns: 100 })(
    'el motor paso a paso coincide con tokenizar y cumple sus invariantes en cada paso',
    (fuente) => {
      const directo = tokenizar(fuente);
      let estado = motorLexico.iniciar({ fuente });
      for (const inv of motorLexico.invariantes) expect(inv.seCumple(estado)).toBe(true);
      let pasos = 0;
      for (
        let accion = motorLexico.siguiente(estado);
        accion !== null;
        accion = motorLexico.siguiente(estado)
      ) {
        const trans = motorLexico.reducir(estado, accion);
        estado = trans.estado;
        pasos += 1;
        expect(pasos).toBeLessThanOrEqual(fuente.length + 5);
        for (const s of trans.sucesos) expect(motorLexico.narrar(s).texto.length).toBeGreaterThan(0);
        for (const inv of motorLexico.invariantes) expect(inv.seCumple(estado)).toBe(true);
      }
      expect(estado.fichas).toEqual(directo.fichas.map(aplanarFicha));
      expect(estado.errores).toEqual(directo.errores);
    },
  );
});
