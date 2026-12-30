import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPereza } from './instrumento.ts';
import { arrancar, darPaso } from './maquina.ts';
import type { Estado, Estrategia } from './maquina.ts';

probarAccionesDelLector(mesaDeLaPereza, fc.constant({ tipo: 'seguir' as const }));

/** Programas que acaban siempre: cada función solo llama a las que vienen detrás. */
const FUNCIONES = [
  { nombre: 'f', parametros: ['x', 'y'] },
  { nombre: 'g', parametros: ['x', 'y'] },
  { nombre: 'h', parametros: ['x'] },
] as const;

function cuenta(variables: readonly string[], desde: number, hondo: number): fc.Arbitrary<string> {
  const numero = fc.integer({ min: 0, max: 9 }).map(String);
  const suelta = variables.length === 0 ? numero : fc.oneof(numero, fc.constantFrom(...variables));
  if (hondo === 0) return suelta;
  const otra = cuenta(variables, desde, hondo - 1);
  const llamadas = FUNCIONES.slice(desde).map(({ nombre, parametros }) =>
    fc
      .array(
        fc.tuple(fc.boolean(), otra).map(([forzada, texto]) => (forzada ? `!(${texto})` : texto)),
        { minLength: parametros.length, maxLength: parametros.length },
      )
      .map((argumentos) => `${nombre}(${argumentos.join(', ')})`),
  );
  return fc.oneof(
    suelta,
    fc.tuple(otra, fc.constantFrom('+', '-', '*'), otra).map(([a, signo, b]) => `(${a}) ${signo} (${b})`),
    fc
      .tuple(otra, fc.constantFrom('<', '==', '>'), otra, otra, otra)
      .map(([a, signo, b, c, d]) => `(si (${a}) ${signo} (${b}) entonces ${c} si no ${d})`),
    ...llamadas,
  );
}

const programa = fc
  .tuple(...FUNCIONES.map(({ parametros }, lugar) => cuenta(parametros, lugar + 1, 2)), cuenta([], 0, 2))
  .map((cuerpos) =>
    cuerpos
      .map((cuerpo, lugar) => {
        const suya = FUNCIONES[lugar];
        return suya === undefined ? cuerpo : `${suya.nombre}(${suya.parametros.join(', ')}) = ${cuerpo}`;
      })
      .join('\n'),
  );

function acabar(texto: string, estrategia: Estrategia): Estado {
  let estado = arrancar(texto, estrategia);
  for (let paso = 0; !estado.acabado; paso += 1) {
    if (paso > 20_000) throw new Error('No acaba');
    estado = darPaso(estado).estado;
  }
  return estado;
}

test.prop([programa])('las tres maneras dan el mismo resultado', (texto) => {
  const porNecesidad = acabar(texto, 'necesidad');
  expect(porNecesidad.fallo).toBeNull();
  for (const otra of ['valor', 'nombre'] as const)
    expect(acabar(texto, otra).foco).toEqual(porNecesidad.foco);
});

test.prop([programa])(
  'por necesidad nunca se hacen más operaciones que de las otras dos maneras',
  (texto) => {
    const { operaciones } = acabar(texto, 'necesidad');
    expect(operaciones).toBeLessThanOrEqual(acabar(texto, 'valor').operaciones);
    expect(operaciones).toBeLessThanOrEqual(acabar(texto, 'nombre').operaciones);
  },
);
