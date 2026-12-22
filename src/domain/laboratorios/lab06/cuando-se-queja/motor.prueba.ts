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

/** Cuándo se ha parado cada uno, o lo que ha escrito. */
const comoAcaban = ({ franjas }: Estado): Readonly<Record<string, string>> =>
  Object.fromEntries(
    LENGUAJES.map((lenguaje) => {
      const { queja, salida, momento } = franjas[lenguaje];
      return [
        lenguaje,
        queja === null ? (salida?.join(' ') ?? String(momento)) : `${queja.momento}: ${queja.donde}`,
      ];
    }),
  );

const acaba = (configuracion: Configuracion) => comoAcaban(seguir(configuracion, momentos(4)).estado);

describe('en qué momento se queja cada uno', () => {
  it('sin pedir lo que se usa, tres al compilarla, C++ al usarla y Python solo si empatan', () => {
    const carta: Configuracion = { pide: 'comparar', tipo: 'carta', empatan: false };
    const hasta = {
      cpp: 'usar: funcion',
      conceptos: 'usar: funcion',
      rust: 'compilar: funcion',
      java: 'compilar: funcion',
      typescript: 'compilar: funcion',
    };
    expect(acaba(carta)).toEqual({ ...hasta, python: '9' });
    expect(acaba({ ...carta, empatan: true })).toEqual({ ...hasta, python: 'ejecutar: funcion' });
  });

  it('pidiéndolo todo, los que pueden pedir señalan la llamada', () => {
    expect(acaba({ pide: 'las-dos', tipo: 'carta', empatan: false })).toEqual({
      cpp: 'usar: funcion',
      conceptos: 'usar: llamada',
      rust: 'usar: llamada',
      java: 'usar: llamada',
      typescript: 'usar: llamada',
      python: '9',
    });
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

  it('quien se ha quejado no vuelve a tener turno', () => {
    const configuracion: Configuracion = { pide: 'nada', tipo: 'carta', empatan: false };
    const { estado, sucesos } = seguir(configuracion, [...momentos(2), PASO, PASO, PASO]);
    expect(sucesos).toMatchObject([{ lenguaje: 'python', tipo: 'usa' }]);
    expect(seguir(configuracion, momentos(4)).estado.franjas.python.salida).toEqual([9]);
    expect(motor.siguiente(estado)).toEqual(PASO);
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

  it('usarla con otra cosa no arregla a quien no aceptó la función', () => {
    const cambiar: Accion = { tipo: 'usar', con: 'moneda', empatan: true };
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

  it('nada, si nadie lo toca', () => {
    expect(rotas(final)).toEqual([]);
  });

  it.each([
    ['un Rust que señala dentro después de aceptarla', estropear('rust', { queja: DENTRO }), [0, 3]],
    ['un concepto completo que señala dentro', estropear('conceptos', { queja: DENTRO }), [3]],
    ['uno que se queja y escribe', estropear('java', { salida: [9] }), [1]],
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
