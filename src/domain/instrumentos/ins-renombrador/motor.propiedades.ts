import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelRenombrador } from './instrumento.ts';
import { enOrden, motor, porQueEspera, terminado } from './motor.ts';
import type { Accion, Estado } from './motor.ts';
import type { Instruccion } from './programas.ts';

probarAccionesDelLector(mesaDelRenombrador, fc.constantFrom<Accion>({ tipo: 'entrar' }, { tipo: 'ciclo' }));

const nombre = fc.constantFrom('rax', 'rcx', 'rdx');

const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    texto: fc.constant('mov'),
    operacion: fc.constant('pone' as const),
    destino: nombre,
    lee: fc.constant([]),
    dato: fc.integer({ min: 0, max: 9 }),
  }),
  fc.record({
    texto: fc.constant('imul'),
    operacion: fc.constantFrom('multiplica' as const, 'suma' as const),
    destino: nombre,
    lee: fc.tuple(nombre, nombre),
    dato: fc.constant(0),
  }),
  fc.record({
    texto: fc.constant('mov a memoria'),
    operacion: fc.constant('guarda' as const),
    destino: fc.constant(null),
    lee: fc.tuple(nombre, nombre),
    dato: fc.constant(0),
  }),
);

function hastaElFinal(
  programa: readonly Instruccion[],
  fisicos: number,
  renombra: boolean,
  alPasarUnCiclo: (estado: Estado) => void = () => undefined,
): Estado {
  let estado = motor.iniciar({
    programa,
    valores: [
      ['rax', 1],
      ['rcx', 2],
      ['rdx', 3],
    ],
    fisicos,
    renombra,
    leeAntes: true,
  });
  for (let i = 0; i < 1000; i++) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    estado = motor.reducir(estado, accion).estado;
    if (accion.tipo === 'ciclo') alPasarUnCiclo(estado);
  }
  return estado;
}

const programas = fc.array(instruccion, { minLength: 1, maxLength: 14 });

test.prop([programas, fc.integer({ min: 4, max: 20 }), fc.boolean()])(
  'cualquier programa acaba y deja lo mismo que haciéndolo de una en una',
  (programa, fisicos, renombra) => {
    const estado = hastaElFinal(programa, fisicos, renombra);
    expect(terminado(estado)).toBe(true);
    const { valores, guardado } = enOrden(estado);
    expect(estado.guardado).toEqual(guardado);
    for (const [cual, registro] of Object.entries(estado.tabla))
      expect(estado.registros[registro - 1]).toEqual({ valor: valores[cual], listo: true });
  },
);

/** Lo encontró la CI. Sin renombrado, la tercera se retrasa y la cuarta coge antes el multiplicador. */
const TARDA_MAS_AL_RENOMBRAR: readonly Instruccion[] = [
  { texto: 'mov a memoria', operacion: 'guarda', destino: null, lee: ['rdx', 'rax'], dato: 0 },
  { texto: 'suma', operacion: 'suma', destino: 'rdx', lee: ['rax', 'rax'], dato: 0 },
  { texto: 'imul', operacion: 'multiplica', destino: 'rdx', lee: ['rax', 'rax'], dato: 0 },
  { texto: 'imul', operacion: 'multiplica', destino: 'rcx', lee: ['rax', 'rax'], dato: 0 },
  { texto: 'mov a memoria', operacion: 'guarda', destino: null, lee: ['rax', 'rcx'], dato: 0 },
];

/**
 * Quitar las esperas por el nombre adelanta a todas, y también a la que llega antes al multiplicador y se lo
 * quita a otra con más trabajo detrás. Por eso no se puede prometer que renombrar nunca tarde más. Si ninguna
 * hace cola, sí.
 */
test.prop([programas], { examples: [[TARDA_MAS_AL_RENOMBRAR]] })(
  'con registros de sobra, renombrar solo puede costar los ciclos en los que alguien hizo cola en el multiplicador',
  (programa) => {
    let conCola = 0;
    const con = hastaElFinal(programa, 40, true, (estado) => {
      const lista = ({ fase }: Estado['instrucciones'][number], lugar: number): boolean =>
        fase === 'espera' && porQueEspera(estado, lugar).length === 0;
      if (estado.instrucciones.some(lista)) conCola++;
    });
    const sin = hastaElFinal(programa, 40, false);
    expect(con.ciclo).toBeLessThanOrEqual(sin.ciclo + conCola);
  },
);
