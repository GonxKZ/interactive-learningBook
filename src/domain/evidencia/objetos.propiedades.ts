import fc from 'fast-check';
import { expect, it } from 'vitest';
import { datosDeInstante } from './ejecucion.ts';
import { componerObjetos } from './objetos.ts';
import type { CampoDeObjeto, InstanteDeObjetos } from './objetos.ts';

const MAQUINA = { carpeta: '/tmp/ejemplo', casas: ['/home/usuario'], usuario: 'ana', nombre: 'portatil' };

const nombre = fc.constantFrom('a', 'b', 'valor', '[0]', "['a']", '[1]');
/** Lleva a un objeto que quizá ya no viva, o a ninguno. */
const valor = fc.record({
  tipo: fc.constantFrom('int', 'list', 'Nodo'),
  texto: fc.constantFrom('', '7', "'x'"),
  a: fc.option(fc.integer({ min: 1, max: 5 })),
});
const campos: fc.Arbitrary<readonly CampoDeObjeto[]> = fc.array(fc.record({ nombre, valor }), {
  maxLength: 4,
});

const instante: fc.Arbitrary<InstanteDeObjetos> = fc.record({
  archivo: fc.constantFrom('uno.py', 'dos.py'),
  linea: fc.option(fc.integer({ min: 1, max: 9 })),
  pila: fc.array(campos, { maxLength: 3 }).map((marcos) =>
    marcos.map((datos, indice) => ({
      numero: indice + 1,
      funcion: 'f',
      archivo: 'uno.py',
      linea: 1,
      // En un marco, dos variables con el mismo nombre no nacen en la misma línea.
      datos: datos.map((dato, lugar) => ({ ...dato, linea: lugar + 1 })),
    })),
  ),
  estaticas: campos.map((datos) => [{ de: 'modulo' as const, nombre: 'cuentas', datos }]),
  objetos: fc
    .array(fc.record({ campos, vivo: fc.boolean() }), { maxLength: 5 })
    .map((objetos) =>
      objetos.map((objeto, indice) => ({ numero: indice + 1, tipo: 'list', texto: '', ...objeto })),
    ),
  devuelto: fc.option(fc.record({ marco: fc.integer({ min: 1, max: 9 }), valor })),
  salida: fc.constantFrom('', 'hola\n'),
});

it('ningún identificador se repite y ninguna referencia señala algo que no está', () => {
  fc.assert(
    fc.property(fc.array(instante, { minLength: 1, maxLength: 3 }), (observados) => {
      for (const compuesto of componerObjetos(observados, MAQUINA)) {
        const datos = [...datosDeInstante(compuesto)];
        const ids = [...datos.map(({ id }) => id), ...compuesto.dinamica.map(({ id }) => id)];
        expect(new Set(ids).size).toBe(ids.length);
        const vivos = compuesto.dinamica.filter(({ estado }) => estado === 'reservado').map(({ id }) => id);
        const senalados = [...datos, ...(compuesto.devuelto ? [compuesto.devuelto] : [])].map(
          ({ apuntaA }) => apuntaA,
        );
        for (const senalado of senalados) if (senalado !== null) expect(vivos).toContain(senalado);
      }
    }),
  );
});

it('ningún bloque sale de la lista: cada objeto conserva el suyo, viva o no', () => {
  fc.assert(
    fc.property(instante, (observado) => {
      const [compuesto] = componerObjetos([observado], MAQUINA);
      expect(compuesto?.dinamica.map(({ id, estado }) => [id, estado])).toEqual(
        observado.objetos.map(({ numero, vivo }) => [
          `bloque-${String(numero)}`,
          vivo ? 'reservado' : 'liberado',
        ]),
      );
    }),
  );
});
