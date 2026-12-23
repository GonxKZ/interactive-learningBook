import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { bloqueNecesario, escalonesDe } from './camino.ts';
import type { Accion, Estado } from './camino.ts';
import { instrumento } from './instrumento.ts';

const { motor } = instrumento;

const nombre = fc.constantFrom(
  'apuntes',
  'nota.txt',
  'numeros.txt',
  'idea.txt',
  'hoy',
  'lost+found',
  '.',
  '..',
  'x',
);
const ruta = fc.array(nombre, { maxLength: 5 }).map((nombres) => `/${nombres.join('/')}`);
const configuracion = fc.record({
  disco: fc.constantFrom('sencillo' as const, 'con-enlaces' as const),
  ruta,
});
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'leer' as const, bloque: -100 }) },
  {
    weight: 3,
    arbitrary: fc.record({ tipo: fc.constant('leer' as const), bloque: fc.integer({ min: -1, max: 65 }) }),
  },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('pedir' as const), ruta }) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'olvidar' as const }) },
);

probarAccionesDelLector(instrumento, accion);

/** Una de cada tantas veces se deja que el núcleo elija: así las historias llegan a alguna parte. */
const dar = (estado: Estado, pedida: Accion): Estado => {
  const elegida =
    pedida.tipo === 'leer' && pedida.bloque === -100 ? (motor.siguiente(estado) ?? pedida) : pedida;
  const { estado: despues, sucesos } = motor.reducir(estado, elegida);
  expect(sucesos.length).toBeGreaterThan(0);
  for (const suceso of sucesos) expect(motor.narrar(suceso).texto).toMatch(/^[A-ZÁÉÍÓÚ].*\.$/u);
  return despues;
};

test.prop([configuracion, fc.array(accion, { maxLength: 40 })])(
  'haga lo que haga quien lo maneja, se cumplen los invariantes',
  (inicio, acciones) => {
    let estado = motor.iniciar(inicio);
    for (const pedida of acciones) {
      estado = dar(estado, pedida);
      for (const { nombre: cual, seCumple } of motor.invariantes) expect(seCumple(estado), cual).toBe(true);
      expect(motor.examinar(estado, 'nucleo')?.valor).not.toBe('');
    }
  },
);

test.prop([configuracion])('el núcleo termina siempre, y sin leer dos veces el mismo bloque', (inicio) => {
  let estado = motor.iniciar(inicio);
  for (let i = 0; i < 200; i += 1) {
    const elegida = motor.siguiente(estado);
    if (elegida === null) break;
    ({ estado } = motor.reducir(estado, elegida));
  }
  expect(motor.siguiente(estado)).toBeNull();
  expect(estado.desenlace).not.toBeNull();
  expect(estado.lecturas).toBe(estado.enMemoria.length);
});

test.prop([configuracion, fc.array(accion, { maxLength: 40 })])(
  'el camino dice siempre a dónde ha llegado el núcleo y qué le falta',
  (inicio, acciones) => {
    let estado = motor.iniciar(inicio);
    for (const pedida of acciones) {
      estado = dar(estado, pedida);
      const { necesita, desenlace, recorrido, pendientes, abierto, enMemoria } = estado;
      const escalones = escalonesDe(estado);
      const hallados = escalones.filter(({ inodo }) => inodo !== null);
      expect(escalones).toHaveLength(Math.max(1, recorrido.length) + pendientes.length);
      expect(hallados.at(-1)?.inodo).toBe(recorrido.at(-1)?.inodo ?? 2);
      if (necesita?.que === 'nombre' || necesita?.que === 'datos') {
        expect(hallados.at(-1)?.contenido).toEqual({ clase: 'bloque', bloque: bloqueNecesario(estado) });
      }
      if (desenlace?.clase === 'encontrado') {
        expect(escalones.at(-1)?.contenido).toEqual({ clase: 'bloque', bloque: desenlace.bloque });
      }
      expect(escalones.filter(({ falta }) => falta)).toHaveLength(desenlace?.clase === 'no-existe' ? 1 : 0);
      if (abierto !== null) expect(enMemoria).toContain(abierto);
    }
  },
);
