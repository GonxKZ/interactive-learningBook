import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { AccionDeBase, ConfiguracionDeBase, EstadoDeBase, Metodo } from './estado.ts';
import { motor } from './motor.ts';
import { ANCHURAS, bitDe, casos, leer } from './representacion.ts';

const anchura = fc.constantFrom(...ANCHURAS);
const metodo = fc.constantFrom<Metodo>('restos', 'grupos', 'pesos');

const configuracion: fc.Arbitrary<ConfiguracionDeBase> = anchura.chain((bits) =>
  fc.record({
    anchura: fc.constant(bits),
    patron: fc.integer({ min: 0, max: casos(bits) - 1 }),
    conSigno: fc.boolean(),
    metodo,
  }),
);

/** También acciones que no proceden: lugares que no existen y números que no caben. */
const accion: fc.Arbitrary<AccionDeBase> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<AccionDeBase>({ tipo: 'avanzar' }) },
  fc.integer({ min: -2, max: 40 }).map((lugar): AccionDeBase => ({ tipo: 'cambiar-bit', lugar })),
  fc.oneof(fc.integer(), fc.integer({ min: -200, max: 300 }), fc.double()).map((numero): AccionDeBase => ({
    tipo: 'escribir',
    numero,
  })),
  fc.boolean().map((conSigno): AccionDeBase => ({ tipo: 'leer', conSigno })),
  anchura.map((bits): AccionDeBase => ({ tipo: 'anchura', anchura: bits })),
  metodo.map((cual): AccionDeBase => ({ tipo: 'usar', metodo: cual })),
);

const estado: fc.Arbitrary<EstadoDeBase> = fc
  .tuple(configuracion, fc.array(accion, { maxLength: 30 }))
  .map(([inicio, acciones]) =>
    acciones.reduce((anterior, cual) => motor.reducir(anterior, cual).estado, motor.iniciar(inicio)),
  );

function hastaElFinal(inicio: EstadoDeBase): EstadoDeBase {
  let actual = inicio;
  for (let cual = motor.siguiente(actual); cual !== null; cual = motor.siguiente(actual)) {
    actual = motor.reducir(actual, cual).estado;
  }
  return actual;
}

/** Todas las piezas que se alcanzan desde las de primer nivel. */
function todas(de: EstadoDeBase): readonly string[] {
  const bajar = (id: string): readonly string[] => [
    id,
    ...(motor.examinar(de, id)?.partes ?? []).flatMap(bajar),
  ];
  return motor.piezas(de).flatMap(bajar);
}

describe('propiedades del cambio de base', () => {
  it('los invariantes aguantan cualquier cosa que haga el lector', () => {
    fc.assert(
      fc.property(estado, (actual) => {
        for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(actual), nombre).toBe(true);
      }),
    );
  });

  it('dividiendo entre dos salen los bits del patrón, y ninguno más que haga falta', () => {
    fc.assert(
      fc.property(configuracion, (inicio) => {
        const { filas, patron } = hastaElFinal(motor.iniciar({ ...inicio, metodo: 'restos' }));
        expect(filas.map(({ cifra }) => cifra)).toEqual(filas.map((_, i) => bitDe(patron, i)));
        expect(patron).toBeLessThan(2 ** filas.length);
        if (patron > 0) expect(filas.at(-1)?.cifra).toBe(1);
      }),
    );
  });

  it('sumando pesos sale el número que se lee', () => {
    fc.assert(
      fc.property(configuracion, (inicio) => {
        const {
          filas,
          patron,
          anchura: bits,
          conSigno,
        } = hastaElFinal(motor.iniciar({ ...inicio, metodo: 'pesos' }));
        expect(filas).toHaveLength(bits);
        expect(filas.at(-1)?.queda).toBe(leer(patron, bits, conSigno));
      }),
    );
  });

  it('dé lo que dé el lector, la cuenta es la que saldría al hacerla desde el principio', () => {
    fc.assert(
      fc.property(estado, (actual) => {
        let deNuevo = motor.iniciar(actual);
        for (const _ of actual.filas) deNuevo = motor.reducir(deNuevo, { tipo: 'avanzar' }).estado;
        expect(actual).toEqual(deNuevo);
      }),
    );
  });

  it('cambiar dos veces el mismo bit deja la cuenta acabada como estaba', () => {
    fc.assert(
      fc.property(configuracion, fc.nat(31), (inicio, cual) => {
        const acabada = hastaElFinal(motor.iniciar(inicio));
        const lugar = cual % acabada.anchura;
        const ida = motor.reducir(acabada, { tipo: 'cambiar-bit', lugar }).estado;
        expect(ida.patron).not.toBe(acabada.patron);
        expect(motor.reducir(ida, { tipo: 'cambiar-bit', lugar }).estado).toEqual(acabada);
      }),
    );
  });

  it('cualquier acción se cuenta en una frase entera y sin huecos', () => {
    fc.assert(
      fc.property(estado, accion, (actual, cual) => {
        const { sucesos } = motor.reducir(actual, cual);
        expect(sucesos).toHaveLength(1);
        for (const texto of [...sucesos.map((suceso) => motor.narrar(suceso).texto)]) {
          expect(texto).toMatch(/^[A-ZÁÉÍÓÚ0-9−].*\.$/u);
          expect(texto).not.toMatch(/undefined|NaN|null|\s{2}/u);
        }
        expect(motor.describir(cual, actual)).not.toMatch(/undefined|null|\.$/u);
      }),
    );
  });

  it('las piezas forman un árbol y sus relaciones llegan a algún sitio', () => {
    fc.assert(
      fc.property(estado, (actual) => {
        const ids = todas(actual);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) {
          const pieza = motor.examinar(actual, id);
          expect(pieza?.id).toBe(id);
          for (const parte of pieza?.partes ?? []) expect(motor.examinar(actual, parte)?.padre).toBe(id);
          for (const { hacia } of pieza?.relaciones ?? []) expect(ids).toContain(hacia);
        }
      }),
    );
  });
});
