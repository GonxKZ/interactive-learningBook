import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { invariantes } from './invariantes.ts';
import { mesaDeCoherencia } from './mesa.ts';
import { motorDeCoherencia } from './motor.ts';
import { memoriaAlDia } from './piezas.ts';
import { lineaDe } from './protocolo.ts';
import { PROTOCOLOS } from './tabla.ts';
import type { Protocolo } from './tabla.ts';
import type { Accion, Configuracion, Cuentas, Estado, Operacion, Variable } from './tipos.ts';

const VARIABLES = 3;
const NUCLEOS = 3;

const operacion: fc.Arbitrary<Operacion> = fc.oneof(
  {
    weight: 3,
    arbitrary: fc.record({ tipo: fc.constant('leer' as const), variable: fc.nat(VARIABLES - 1) }),
  },
  {
    weight: 2,
    arbitrary: fc.record({ tipo: fc.constant('sumar' as const), variable: fc.nat(VARIABLES - 1) }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      tipo: fc.constant('escribir' as const),
      variable: fc.nat(VARIABLES - 1),
      valor: fc.integer({ min: -3, max: 3 }),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({ tipo: fc.constant('echar' as const), variable: fc.nat(VARIABLES - 1) }),
  },
);
const pedidos = fc.array(fc.record({ nucleo: fc.nat(NUCLEOS - 1), operacion }), { maxLength: 30 });
const protocolo = fc.constantFrom(...PROTOCOLOS);
/** Tres variables repartidas de cualquier manera en dos líneas. */
const variables: fc.Arbitrary<readonly Variable[]> = fc
  .uniqueArray(fc.nat(15), { minLength: VARIABLES, maxLength: VARIABLES })
  .map((sitios) => sitios.map((sitio, i) => ({ nombre: 'abc'.charAt(i), byte: 8 * sitio })));

const configurar = (
  cual: Protocolo,
  donde: readonly Variable[],
  ritmo: Configuracion['ritmo'] = 'operacion',
): Configuracion => ({
  protocolo: cual,
  variables: donde,
  programas: Array.from({ length: NUCLEOS }, () => []),
  turnos: [],
  ritmo,
});

interface Pedido {
  readonly nucleo: number;
  readonly operacion: Operacion;
}

/** Hace cada operación hasta el final y devuelve todos los estados por los que pasa. */
function recorrer(configuracion: Configuracion, lista: readonly Pedido[]): readonly Estado[] {
  const estados = [motorDeCoherencia.iniciar(configuracion)];
  const dar = (accion: Accion): void => {
    estados.push(...estados.slice(-1).map((estado) => motorDeCoherencia.reducir(estado, accion).estado));
  };
  for (const { nucleo, operacion: cual } of lista) {
    dar({ tipo: 'pedir', nucleo, operacion: cual });
    while ((estados.at(-1)?.sistema.enCurso ?? null) !== null) dar({ tipo: 'entregar' });
  }
  return estados;
}

const final = (configuracion: Configuracion, lista: readonly Pedido[]): Estado =>
  recorrer(configuracion, lista).at(-1) ?? motorDeCoherencia.iniciar(configuracion);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'entregar' as const }) },
  {
    weight: 1,
    arbitrary: fc.record({ tipo: fc.constant('empezar' as const), nucleo: fc.integer({ min: -1, max: 4 }) }),
  },
  {
    weight: 3,
    arbitrary: fc.record({
      tipo: fc.constant('pedir' as const),
      nucleo: fc.integer({ min: -1, max: 4 }),
      operacion,
    }),
  },
);
probarAccionesDelLector(mesaDeCoherencia, accion);

/** Lo que afirma una frase sobre la memoria o sobre las demás copias, y si es verdad antes o después del paso. */
const PROMESAS: readonly {
  readonly frase: RegExp;
  readonly esVerdad: (antes: Estado, despues: Estado, linea: number, nucleo: number) => boolean;
}[] = [
  { frase: /memoria,? (?:que )?está al día/u, esVerdad: (antes, _, linea) => memoriaAlDia(antes, linea) },
  { frase: /ya tenía lo mismo/u, esVerdad: (antes, _, linea) => memoriaAlDia(antes, linea) },
  { frase: /vuelve a estar al día/u, esVerdad: (_, despues, linea) => memoriaAlDia(despues, linea) },
  {
    frase: /[Nn]o la tiene nadie\.|esta sea la única|sabe que nadie más la tiene/u,
    esVerdad: ({ sistema }, _, linea, nucleo) =>
      sistema.copias.every((suyas, cual) => cual === nucleo || (suyas[linea]?.estado ?? 'I') === 'I'),
  },
  {
    frase: /[Yy]a no la tiene nadie\./u,
    esVerdad: (_, { sistema }, linea) =>
      sistema.copias.every((suyas) => (suyas[linea]?.estado ?? 'I') === 'I'),
  },
];

describe('lo que la coherencia promete', () => {
  test.prop([protocolo, variables, pedidos, fc.constantFrom('mensaje' as const, 'operacion' as const)])(
    'lo que se lee de la memoria y de las demás copias es verdad en ese momento',
    (cual, donde, lista, ritmo) => {
      let estado = motorDeCoherencia.iniciar(configurar(cual, donde, ritmo));
      for (const { nucleo, operacion: suya } of lista) {
        const linea = lineaDe(donde[suya.variable] ?? { nombre: '', byte: 0 });
        let accion: Accion | null = { tipo: 'pedir', nucleo, operacion: suya };
        while (accion !== null) {
          const { estado: despues, sucesos } = motorDeCoherencia.reducir(estado, accion);
          const texto = sucesos.map((suceso) => motorDeCoherencia.narrar(suceso).texto).join(' ');
          for (const { frase, esVerdad } of PROMESAS)
            if (frase.test(texto)) expect(esVerdad(estado, despues, linea, nucleo), texto).toBe(true);
          estado = despues;
          accion = estado.sistema.enCurso === null ? null : { tipo: 'entregar' };
        }
      }
    },
  );

  test.prop([protocolo, variables, pedidos])(
    'todos los invariantes se cumplen después de cada mensaje',
    (cual, donde, lista) => {
      for (const estado of recorrer(configurar(cual, donde, 'mensaje'), lista)) {
        expect(invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre)).toEqual(
          [],
        );
      }
    },
  );

  test.prop([protocolo, variables, pedidos])(
    'cada lectura da lo mismo que en una memoria sin cachés',
    (cual, donde, lista) => {
      const memoria = donde.map(() => 0);
      let estado = motorDeCoherencia.iniciar(configurar(cual, donde));
      for (const pedido of lista) {
        const { nucleo, operacion: hecha } = pedido;
        if (hecha.tipo === 'escribir') memoria[hecha.variable] = hecha.valor;
        if (hecha.tipo === 'sumar') memoria[hecha.variable] = (memoria[hecha.variable] ?? 0) + 1;
        estado = motorDeCoherencia.reducir(estado, { tipo: 'pedir', ...pedido }).estado;
        if (hecha.tipo === 'leer') expect(estado.leido[nucleo]?.dato.valor).toBe(memoria[hecha.variable]);
      }
      expect(estado.sistema.vigente.map(({ valor }) => valor)).toEqual(memoria);
    },
  );

  test.prop([protocolo, variables, pedidos])(
    'contar cada mensaje o la operación entera deja la mesa igual',
    (cual, donde, lista) => {
      expect(final(configurar(cual, donde, 'mensaje'), lista).sistema).toEqual(
        final(configurar(cual, donde, 'operacion'), lista).sistema,
      );
    },
  );
});

describe('lo que cambia de un protocolo a otro', () => {
  const cuentas = (cual: Protocolo, donde: readonly Variable[], lista: readonly Pedido[]): Cuentas =>
    final(configurar(cual, donde), lista).sistema.cuentas;

  test.prop([variables, pedidos])('el estado E solo quita peticiones', (donde, lista) => {
    expect(cuentas('mesi', donde, lista).peticiones).toBeLessThanOrEqual(
      cuentas('msi', donde, lista).peticiones,
    );
  });

  test.prop([variables, pedidos])('el estado O solo quita líneas que van a la memoria', (donde, lista) => {
    expect(cuentas('moesi', donde, lista).aLaMemoria).toBeLessThanOrEqual(
      cuentas('mesi', donde, lista).aLaMemoria,
    );
  });

  test.prop([variables, pedidos])(
    'el directorio nunca hace mirar a más cachés que el bus',
    (donde, lista) => {
      expect(cuentas('directorio', donde, lista).busquedas).toBeLessThanOrEqual(
        cuentas('mesi', donde, lista).busquedas,
      );
    },
  );

  test.prop([protocolo, pedidos])(
    'con una variable en cada línea no hay compartición falsa',
    (cual, lista) => {
      const separadas = [0, 64, 128].map((byte, i) => ({ nombre: 'abc'.charAt(i), byte }));
      expect(cuentas(cual, separadas, lista).falsas).toBe(0);
    },
  );
});
