import fc from 'fast-check';
import { expect, test } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { encontradas, LUGARES } from './buscar.ts';
import type { Programa } from './buscar.ts';
import { conjuntoDeBusqueda, lasQueHay } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const { motor } = conjuntoDeBusqueda;
const cambiar = fc.record({ tipo: fc.constant('cambiar'), lugar: fc.constantFrom(...LUGARES) });
probarAccionesDelLector(conjuntoDeBusqueda, fc.oneof(fc.constant<Accion>({ tipo: 'seguir' }), cambiar));

const que = fc.constantFrom('nada', 'funcion', 'variable');
const siONo = fc.constantFrom('nada', 'funcion');
const programa: fc.Arbitrary<Programa> = fc.record({
  hay: fc.record({
    bloque: que,
    clase: siONo,
    base: siONo,
    espacio: siONo,
    global: que,
    tipo: siONo,
    amiga: siONo,
  }),
  argumento: fc.constantFrom('punto', 'puntero', 'vector', 'entero'),
  llamada: fc.constantFrom('suelta', 'parentesis', 'global'),
});

test('tocar los sitios en cualquier momento da lo mismo que haberlos puesto así desde el principio', () => {
  fc.assert(
    fc.property(programa, fc.array(cambiar, { maxLength: 6 }), fc.nat(9), (inicial, toques, cuando) => {
      let estado = motor.iniciar(inicial);
      for (let paso = 0; paso < cuando; paso += 1) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
      for (const toque of toques) estado = motor.reducir(estado, toque).estado;
      expect(lasQueHay(terminar(motor, estado))).toEqual(encontradas(estado.programa));
    }),
  );
});

test('de la primera búsqueda sale una como mucho, y las otras, del argumento', () => {
  fc.assert(
    fc.property(programa, (uno) => {
      const deDentro = encontradas(uno).filter((lugar) => lugar !== 'tipo' && lugar !== 'amiga');
      expect(deDentro.length).toBeLessThanOrEqual(1);
    }),
  );
});
