import { describe, expect, it } from 'vitest';
import type { Estado } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Suceso } from './sucesos.ts';
import { LENGUAJES } from './tipos.ts';
import type { Configuracion, Lenguaje } from './tipos.ts';

const PASO: Accion = { tipo: 'paso' };
const MOMENTO: Accion = { tipo: 'momento' };

function seguir(configuracion: Configuracion, acciones: readonly Accion[]) {
  let estado = motor.iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos };
}

const momentos = (cuantos: number): readonly Accion[] => Array.from({ length: cuantos }, () => MOMENTO);

/** De qué se ha quejado cada uno y lo que ha escrito. Si nada de eso, por dónde va. */
const comoAcaban = ({ franjas }: Estado): Readonly<Record<string, string>> =>
  Object.fromEntries(
    LENGUAJES.map((lenguaje) => {
      const { quejas, salida, momento } = franjas[lenguaje];
      const cuenta = [
        ...quejas.map((queja) => `${queja.momento}: ${queja.donde}`),
        ...(salida === null ? [] : [salida.join(' ')]),
      ];
      return [lenguaje, cuenta.length === 0 ? String(momento) : cuenta.join(', ')];
    }),
  );

const acaba = (configuracion: Configuracion) => comoAcaban(seguir(configuracion, momentos(4)).estado);

describe('en qué momento se queja cada uno', () => {
  it('sin pedir lo que se usa, tres al compilarla, C++ al usarla y Python solo si empatan', () => {
    // Al ejecutarla, TypeScript hace lo mismo que Python.
    const carta: Configuracion = { pide: 'comparar', tipo: 'carta', empatan: false };
    const hasta = {
      cpp: 'usar: funcion',
      conceptos: 'usar: funcion',
      rust: 'compilar: funcion',
      java: 'compilar: funcion',
    };
    expect(acaba(carta)).toEqual({ ...hasta, typescript: 'compilar: funcion, 9', python: '9' });
    expect(acaba({ ...carta, empatan: true })).toEqual({
      ...hasta,
      typescript: 'compilar: funcion, ejecutar: funcion',
      python: 'ejecutar: funcion',
    });
  });

  it('pidiéndolo todo, los que pueden pedir señalan la llamada', () => {
    expect(acaba({ pide: 'las-dos', tipo: 'carta', empatan: false })).toEqual({
      cpp: 'usar: funcion',
      conceptos: 'usar: llamada',
      rust: 'usar: llamada',
      java: 'usar: llamada',
      typescript: 'usar: llamada, 9',
      python: '9',
    });
  });

  it('TypeScript puede quejarse tres veces: de la función, de la llamada y al ejecutarla', () => {
    expect(acaba({ pide: 'comparar', tipo: 'punto', empatan: false })['typescript']).toBe(
      'compilar: funcion, usar: llamada, ejecutar: funcion',
    );
    // Y quejarse de un programa que funciona.
    expect(acaba({ pide: 'nada', tipo: 'moneda', empatan: true })['typescript']).toBe(
      'compilar: funcion, 7 7',
    );
  });

  it('a Rust y a Java no les basta con que el tipo lo tenga', () => {
    expect(acaba({ pide: 'las-dos', tipo: 'sello', empatan: true })).toEqual({
      cpp: '7 7',
      conceptos: '7 7',
      rust: 'usar: llamada',
      java: 'usar: llamada',
      typescript: '7 7',
      python: '7 7',
    });
  });

  it('con un tipo que lo tiene y lo declara todo, llegan los seis', () => {
    expect(new Set(Object.values(acaba({ pide: 'las-dos', tipo: 'moneda', empatan: false })))).toEqual(
      new Set(['9']),
    );
  });

  it('un punto no sabe hacer nada: Python se para aunque no empaten', () => {
    const { python, cpp, conceptos } = acaba({ pide: 'nada', tipo: 'punto', empatan: false });
    expect([python, cpp, conceptos]).toEqual(['ejecutar: funcion', 'usar: funcion', 'usar: funcion']);
  });
});

describe('el orden', () => {
  it('la función se escribe de una vez, y después van de uno en uno y momento a momento', () => {
    const { estado } = seguir({ pide: 'las-dos', tipo: 'moneda', empatan: false }, [PASO, PASO, PASO]);
    expect(comoAcaban(estado)).toEqual({
      cpp: 'compilar',
      conceptos: 'compilar',
      rust: 'escribir',
      java: 'escribir',
      typescript: 'escribir',
      python: 'escribir',
    });
  });

  it('quien se ha quejado no vuelve a tener turno, salvo TypeScript', () => {
    const configuracion: Configuracion = { pide: 'nada', tipo: 'carta', empatan: false };
    const turnos = [3, 4].map((pasos) =>
      seguir(configuracion, [...momentos(2), ...Array.from({ length: pasos }, () => PASO)]),
    );
    expect(turnos.map(({ sucesos }) => sucesos)).toMatchObject([
      [{ lenguaje: 'typescript', tipo: 'usa', yaSeQuejo: true }],
      [{ lenguaje: 'python', tipo: 'usa', yaSeQuejo: false }],
    ]);
    expect(turnos.map(({ estado }) => motor.siguiente(estado))).toEqual([PASO, PASO]);
    expect(seguir(configuracion, momentos(4)).estado.franjas.python.salida).toEqual([9]);
    expect(motor.siguiente(seguir(configuracion, momentos(4)).estado)).toBeNull();
  });

  it('un momento entero cuenta lo de cada uno', () => {
    const { sucesos } = seguir({ pide: 'las-dos', tipo: 'moneda', empatan: false }, momentos(2));
    expect(sucesos.map((suceso) => ('lenguaje' in suceso ? suceso.lenguaje : ''))).toEqual(LENGUAJES);
  });

  it('al acabar no queda nada que hacer', () => {
    const final = seguir({ pide: 'nada', tipo: 'moneda', empatan: true }, momentos(4)).estado;
    for (const accion of [PASO, MOMENTO]) {
      expect(motor.reducir(final, accion)).toEqual({ estado: final, sucesos: [{ tipo: 'acabado' }] });
      expect(motor.describir(accion, final)).toBe('No queda nada que hacer');
    }
  });
});

describe('lo que cambia el lector', () => {
  const partida: Configuracion = { pide: 'comparar', tipo: 'carta', empatan: false };

  it('cambiar lo que pide la función obliga a empezar de nuevo', () => {
    const { estado } = seguir(partida, [...momentos(4), { tipo: 'pedir', pide: 'las-dos' }]);
    expect(estado).toEqual(motor.iniciar({ ...partida, pide: 'las-dos' }));
  });

  it('usarla con otra cosa borra lo que se dijo de la llamada, y no lo que se dijo de la función', () => {
    const cambiar: Accion = { tipo: 'usar', con: 'moneda', empatan: true };
    const punto = seguir({ ...partida, tipo: 'punto' }, [...momentos(4), cambiar]).estado;
    expect(comoAcaban(punto)).toMatchObject({ python: 'compilar', typescript: 'compilar: funcion' });
    const { estado } = seguir(partida, [...momentos(4), cambiar]);
    expect(comoAcaban(estado)).toEqual({
      cpp: 'compilar',
      conceptos: 'compilar',
      rust: 'compilar: funcion',
      java: 'compilar: funcion',
      typescript: 'compilar: funcion',
      python: 'compilar',
    });
    expect(comoAcaban(seguir(partida, [...momentos(4), cambiar, ...momentos(2)]).estado)).toMatchObject({
      cpp: '7 7',
      conceptos: '7 7',
      typescript: 'compilar: funcion, 7 7',
      python: '7 7',
    });
  });

  it('antes de compilarla, cambiar el uso no adelanta nada', () => {
    const { estado } = seguir(partida, [MOMENTO, { tipo: 'usar', con: 'punto', empatan: false }]);
    expect(new Set(Object.values(comoAcaban(estado)))).toEqual(new Set(['escribir']));
  });

  it.each<Accion>([
    { tipo: 'pedir', pide: 'comparar' },
    { tipo: 'usar', con: 'carta', empatan: false },
  ])('dejarlo como estaba no hace nada', (accion) => {
    const { estado } = seguir(partida, momentos(3));
    expect(motor.reducir(estado, accion)).toEqual({ estado, sucesos: [{ tipo: 'igual' }] });
  });

  it('cambiar solo si empatan también cuenta', () => {
    const { estado } = seguir(partida, [{ tipo: 'usar', con: 'carta', empatan: true }]);
    expect(estado.configuracion).toEqual({ ...partida, empatan: true });
  });
});

describe('lo que se rompe si el estado no es de fiar', () => {
  const final = seguir({ pide: 'las-dos', tipo: 'carta', empatan: false }, momentos(4)).estado;
  const estropear = (lenguaje: Lenguaje, cambio: Partial<Estado['franjas'][Lenguaje]>): Estado => ({
    ...final,
    franjas: { ...final.franjas, [lenguaje]: { ...final.franjas[lenguaje], ...cambio } },
  });
  const rotas = (estado: Estado): readonly number[] =>
    motor.invariantes.flatMap(({ seCumple }, cual) => (seCumple(estado) ? [] : [cual]));
  const DENTRO = { momento: 'usar', donde: 'funcion', falta: ['mostrar'] } as const;
  const AL_EJECUTAR = { quejas: [{ ...DENTRO, momento: 'ejecutar' }], salida: null } as const;

  it('nada, si nadie lo toca', () => {
    expect(rotas(final)).toEqual([]);
  });

  it.each([
    ['un Rust que señala dentro después de aceptarla', estropear('rust', { quejas: [DENTRO] }), [0, 3]],
    ['un TypeScript que falla sin haber avisado', estropear('typescript', AL_EJECUTAR), [0]],
    ['un concepto completo que señala dentro', estropear('conceptos', { quejas: [DENTRO] }), [3]],
    ['un Java que se queja y sigue', estropear('java', { momento: 'ejecutar', salida: [9] }), [1]],
    ['uno que se para y escribe', estropear('java', { salida: [9] }), [2]],
    ['uno que falla y escribe', estropear('python', { ...AL_EJECUTAR, salida: [9] }), [2]],
    ['uno que escribe otra cosa', estropear('python', { salida: [7] }), [2]],
    ['uno que acaba sin escribir', estropear('python', { salida: null }), [2]],
  ])('%s', (_, estado, cuales) => {
    expect(rotas(estado)).toEqual(cuales);
  });

  it('solo se exige señalar la llamada si la función lo pide todo', () => {
    const exigencia = motor.invariantes[3]?.exigible;
    expect(exigencia?.(final)).toBe(true);
    expect(exigencia?.(motor.iniciar({ pide: 'mostrar', tipo: 'carta', empatan: false }))).toBe(false);
  });
});
