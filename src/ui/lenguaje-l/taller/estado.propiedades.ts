import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { PROGRAMAS_DEL_TALLER } from '#dominio/lenguaje-l/taller/programas.ts';
import { empezar, reducir, variacionPuesta, type AccionDeTaller } from './estado.ts';

const programa = fc.constantFrom(...PROGRAMAS_DEL_TALLER);

/** Lo que puede hacer un lector, también a destiempo: una variación de otro programa, una letra que no está. */
const accion: fc.Arbitrary<AccionDeTaller> = fc.oneof(
  programa.map((uno) => ({ tipo: 'poner-programa', programa: uno }) as const),
  fc.record({
    tipo: fc.constant('variar' as const),
    variacion: programa.chain(({ variaciones }) => fc.constantFrom(...variaciones)),
    seMueve: fc.boolean(),
  }),
  fc.record({ tipo: fc.constant('elegir-letra' as const), indice: fc.nat({ max: 900 }) }),
  fc.record({ tipo: fc.constant('seguir' as const), cual: fc.integer({ min: -5, max: 12_000 }) }),
  fc.record({ tipo: fc.constant('cuantas' as const), cuantas: fc.constantFrom(1, 100, 2000, 10_000) }),
  fc.record({ tipo: fc.constant('marcha' as const), enMarcha: fc.boolean() }),
  fc.constantFrom<AccionDeTaller>({ tipo: 'como-estaba' }, { tipo: 'reiniciar' }, { tipo: 'descubrir' }),
);

test.prop([programa, fc.array(accion, { maxLength: 6 }), fc.string({ maxLength: 12 }), fc.nat()], {
  numRuns: 60,
})('haga lo que haga el lector, lo que se ve es de un mismo programa', (primero, acciones, letras, donde) => {
  let estado = empezar(primero, 'pila');
  const comprobar = (): void => {
    const { analisis, programa: enMarcha, original, deCasa, elegido, siguiendo, cuantas } = estado;
    expect(enMarcha.arbol.has(elegido)).toBe(true);
    expect(original.texto).toBe(deCasa.fuente);
    expect(siguiendo).toBeGreaterThanOrEqual(0);
    expect(siguiendo).toBeLessThan(cuantas);
    if (analisis.comprobado !== null) expect(enMarcha.texto).toBe(analisis.texto);
    const puesta = variacionPuesta(estado);
    if (puesta !== null) expect(deCasa.variaciones).toContain(puesta);
  };
  for (const una of acciones) {
    estado = reducir(estado, una);
    comprobar();
  }
  // Y si escribe algo en cualquier sitio, valga o no.
  const { texto } = estado.analisis;
  const cursor = donde % (texto.length + 1);
  estado = reducir(estado, {
    tipo: 'escribir',
    texto: `${texto.slice(0, cursor)}${letras}${texto.slice(cursor)}`,
    cursor,
  });
  comprobar();
  expect(reducir(estado, { tipo: 'como-estaba' }).analisis.texto).toBe(estado.deCasa.fuente);
});
