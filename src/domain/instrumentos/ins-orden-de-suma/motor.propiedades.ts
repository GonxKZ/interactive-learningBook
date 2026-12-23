import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { redondearDecimal } from '../../numeros/decimal.ts';
import { deClave, racional, sumar } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import { mesaDelOrden } from './instrumento.ts';
import { sumaExactaDe } from './lectura.ts';
import { MANERAS, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const centesimas = fc.integer({ min: -200_000, max: 200_000 });
const lista = fc.array(centesimas, { minLength: 2, maxLength: 9 });
const escribirLista = (valores: readonly number[]): string =>
  valores.map((valor) => (valor / 100).toFixed(2)).join('; ');

const id = fc
  .tuple(fc.constantFrom('numero', 'suma'), fc.integer({ min: 0, max: 8 }))
  .map(([clase, cual]) => `${clase}-${String(cual)}`);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  { weight: 4, arbitrary: fc.tuple(id, id).map(([uno, otro]): Accion => ({ tipo: 'juntar', uno, otro })) },
  { weight: 1, arbitrary: fc.constantFrom(...MANERAS).map((cual): Accion => ({ tipo: 'manera', cual })) },
  {
    weight: 1,
    arbitrary: fc.integer({ min: 0, max: 9 }).map((cuantas): Accion => ({ tipo: 'cifras', cuantas })),
  },
  {
    weight: 1,
    arbitrary: fc
      .oneof(lista.map(escribirLista), fc.constantFrom('', '1; x', '7'))
      .map((texto): Accion => ({ tipo: 'escribir', texto })),
  },
);

probarAccionesDelLector(mesaDelOrden, accion, { historias: 60 });

function acabar(estado: Estado): Estado {
  let ahora = estado;
  for (let toca = motor.siguiente(ahora); toca !== null; toca = motor.siguiente(ahora))
    ahora = motor.reducir(ahora, toca).estado;
  return ahora;
}

const resultado = ({ nodos }: Estado): Racional => deClave(nodos.at(-1)?.valor ?? '0/1');

test.prop([lista, fc.integer({ min: 2, max: 7 })])(
  'hacia delante y hacia atrás dan lo mismo que un bucle',
  (valores, cifras) => {
    const guardados = valores.map((valor) => redondearDecimal(racional(BigInt(valor), 100n), cifras));
    const bucle = (orden: readonly Racional[]): Racional =>
      orden.reduce((total, sumando) => redondearDecimal(sumar(total, sumando), cifras));
    const numeros = escribirLista(valores);
    expect(resultado(acabar(motor.iniciar({ numeros, manera: 'adelante', cifras })))).toEqual(
      bucle(guardados),
    );
    expect(resultado(acabar(motor.iniciar({ numeros, manera: 'atras', cifras })))).toEqual(
      bucle(guardados.toReversed()),
    );
  },
);

test.prop([lista, fc.constantFrom(...MANERAS)])(
  'la suma exacta no depende del orden y hacen falta tantas sumas como números menos uno',
  (valores, manera) => {
    const estado = acabar(motor.iniciar({ numeros: escribirLista(valores), manera, cifras: 7 }));
    const [raiz = ''] = estado.raices;
    expect(estado.raices).toHaveLength(1);
    expect(estado.nodos).toHaveLength(2 * valores.length - 1);
    expect(sumaExactaDe(estado, raiz)).toEqual(
      racional(BigInt(valores.reduce((total, valor) => total + valor, 0)), 100n),
    );
  },
);
