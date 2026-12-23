import { describe, expect, it } from 'vitest';
import type { Estado } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion, Linea } from './tipos.ts';

const PASO: Accion = { tipo: 'paso' };
const SEGUIDO: Accion = { tipo: 'seguido' };

const ECHAR_42: Linea = { como: 'cruda', metodo: 'echa', argumento: 'entero' };
const SACAR: Linea = { como: 'propia', metodo: 'dame' };

function seguir(configuracion: Configuracion, acciones: readonly Accion[]) {
  let estado = motor.iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos };
}

function hastaElFinal(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const conLineas = (programa: Configuracion['programa'], ...lineas: readonly Linea[]): Configuracion => ({
  programa,
  puentes: true,
  lineas,
});
const textos = (configuracion: Configuracion, acciones: readonly Accion[]): readonly string[] =>
  seguir(configuracion, acciones).sucesos.map((suceso) => motor.narrar(suceso).texto);

describe('compilar las clases', () => {
  it('borra los tipos método a método y añade el puente al final', () => {
    const caja = conLineas('caja');
    expect(textos(caja, [PASO])).toEqual([
      'En `Caja`, `T dame()` se queda en `Comparable dame()`. En lugar de `T` queda su límite, `Comparable`.',
    ]);
    expect(textos(caja, [PASO, PASO])).toEqual([
      'En `Caja`, `int compareTo(Caja<T>)` se queda en `int compareTo(Caja)`. Lo que iba entre `<` y `>` desaparece.',
    ]);
    expect(textos(caja, [PASO, PASO, PASO])).toEqual([
      '`Comparable` tiene `int compareTo(Object)` y en `Caja` ha quedado `int compareTo(Caja)`. Para la máquina virtual son dos métodos distintos. `javac` añade a `Caja` un puente, `int compareTo(Object)`, que comprueba que le llega algo de la clase `Caja` y llama al otro.',
    ]);
    expect(motor.siguiente(seguir(caja, [PASO, PASO, PASO]).estado)).toBeNull();
  });

  it('no cambia un método que no usa genéricos', () => {
    expect(textos(conLineas('hucha'), [PASO, PASO, PASO])).toEqual([
      'En `Hucha`, `void echa(Integer)` no tiene nada que borrar y se queda igual.',
    ]);
  });

  it('sin puentes, acaba un paso antes', () => {
    const sin = { ...conLineas('hucha'), puentes: false };
    expect(motor.siguiente(seguir(sin, [PASO, PASO, PASO]).estado)).toBeNull();
    expect(motor.siguiente(seguir({ ...sin, puentes: true }, [PASO, PASO, PASO]).estado)).toEqual(PASO);
  });

  it('se puede hacer de una vez', () => {
    const { estado, sucesos } = seguir(conLineas('hucha', ECHAR_42), [SEGUIDO]);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['borra', 'borra', 'borra', 'puente']);
    expect(estado).toMatchObject({ compilados: 4, resultados: [], enMarcha: null });
  });
});

describe('ejecutar una línea', () => {
  it('pasa por el puente y llega al método de la clase hija', () => {
    const { estado, sucesos } = seguir(conLineas('hucha', ECHAR_42), [SEGUIDO, SEGUIDO]);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['compila', 'encuentra', 'convierte', 'guarda']);
    expect(estado).toMatchObject({
      dentro: 'entero',
      cuenta: 42,
      resultados: [{ acaba: 'bien', ejecuta: 'Hucha', da: null }],
    });
  });

  it('sin el puente, ejecuta el del padre y el total no se mueve', () => {
    const sin = { ...conLineas('hucha', ECHAR_42), puentes: false };
    expect(hastaElFinal(sin)).toMatchObject({
      dentro: 'entero',
      cuenta: 0,
      resultados: [{ acaba: 'bien', ejecuta: 'Buzon' }],
    });
    expect(textos(sin, [SEGUIDO, SEGUIDO]).at(-1)).toBe(
      '`void echa(Object)`, el de `Buzon`, guarda `42`. El que se escribió en la clase hija no se ha enterado: `total` sigue valiendo 0.',
    );
  });

  it('dice con qué variable se compila cada línea, porque de ella depende', () => {
    const conLaVariable = (como: Linea['como']): readonly string[] =>
      textos(conLineas('caja', { como, metodo: 'compareTo', argumento: 'caja' }), [SEGUIDO, PASO]);
    expect(conLaVariable('propia')).toEqual([
      'Con `Caja<Integer> caja`, la línea `caja.compareTo(otra);` se compila como `invokevirtual Caja.compareTo:(LCaja;)I`.',
    ]);
    expect(conLaVariable('generica')).toEqual([
      'Con `Comparable<Caja<Integer>> caja`, la línea `caja.compareTo(otra);` se compila como `invokeinterface Comparable.compareTo:(Ljava/lang/Object;)I`.',
    ]);
    const mala: Linea = { como: 'propia', metodo: 'echa', argumento: 'entero' };
    expect(textos(conLineas('buzon', mala), [SEGUIDO, PASO])).toEqual([
      'Con `Buzon<String> buzon`, la línea `buzon.echa(42);` no compila. `javac` dice `incompatible types: int cannot be converted to String`.',
    ]);
  });

  it('cuenta qué ha comparado, y no lo dice al sacar lo que hay', () => {
    const comparar: Linea = { como: 'propia', metodo: 'compareTo', argumento: 'caja' };
    const [compara, saca] = [comparar, SACAR].map((linea) =>
      textos(conLineas('caja', linea), [SEGUIDO, PASO, PASO, PASO]),
    );
    expect(compara).toEqual(['`int compareTo(Caja)` devuelve `0`. Las dos cajas llevan un 42: son iguales.']);
    expect(saca).toEqual(['`Comparable dame()` devuelve `42`. Falta mirar de qué clase es.']);
  });

  it('sin el puente de una interfaz, no encuentra nada', () => {
    const linea: Linea = { como: 'generica', metodo: 'compareTo', argumento: 'caja' };
    expect(hastaElFinal({ ...conLineas('caja', linea), puentes: false }).resultados).toMatchObject([
      { acaba: 'mal', excepcion: 'AbstractMethodError', donde: 'busqueda' },
    ]);
  });

  it('un 42 entra en un buzón de textos y falla al sacarlo', () => {
    const estado = hastaElFinal(conLineas('buzon', ECHAR_42, SACAR));
    expect(estado.dentro).toBe('entero');
    expect(estado.resultados).toEqual([
      { acaba: 'bien', ejecuta: 'Buzon', da: null },
      {
        acaba: 'mal',
        excepcion: 'ClassCastException',
        mensaje: 'class java.lang.Integer cannot be cast to class java.lang.String',
        donde: 'linea',
      },
    ]);
  });

  it('el puente de `BuzonDeCartas` lo para en la puerta', () => {
    const estado = hastaElFinal(conLineas('buzon-de-cartas', ECHAR_42, SACAR));
    expect(estado).toMatchObject({ dentro: null, cuenta: 0 });
    expect(estado.resultados).toMatchObject([
      { acaba: 'mal', donde: 'puente' },
      { acaba: 'bien', da: 'null' },
    ]);
  });

  it('no compila lo que no encaja si el tipo de la variable lo dice', () => {
    const mala: Linea = { como: 'propia', metodo: 'echa', argumento: 'entero' };
    const { estado, sucesos } = seguir(conLineas('buzon', mala), [SEGUIDO, PASO]);
    expect(sucesos).toMatchObject([
      { tipo: 'no-compila', error: 'incompatible types: int cannot be converted to String' },
    ]);
    expect(estado.dentro).toBeNull();
  });
});

describe('escribir líneas', () => {
  it('las pone al final y se pueden ejecutar aunque ya se hubiera acabado', () => {
    const acabado = hastaElFinal(conLineas('buzon'));
    expect(motor.siguiente(acabado)).toBeNull();
    const { estado, sucesos } = motor.reducir(acabado, { tipo: 'escribir', linea: ECHAR_42 });
    expect(sucesos).toMatchObject([{ tipo: 'escribe', escrita: 'buzon.echa(42);' }]);
    expect(motor.siguiente(estado)).toEqual(PASO);
  });

  it('no admite una variable que el programa no tiene, ni más de doce líneas', () => {
    const vacio = motor.iniciar(conLineas('buzon'));
    const rara = motor.reducir(vacio, { tipo: 'escribir', linea: { como: 'generica', metodo: 'dame' } });
    expect(rara).toEqual({ estado: vacio, sucesos: [{ tipo: 'sin-variable' }] });
    const lleno = motor.iniciar(conLineas('buzon', ...Array.from({ length: 20 }, () => SACAR)));
    expect(lleno.configuracion.lineas).toHaveLength(12);
    expect(motor.reducir(lleno, { tipo: 'escribir', linea: SACAR })).toEqual({
      estado: lleno,
      sucesos: [{ tipo: 'lleno', maximo: 12 }],
    });
  });

  it('cuando no queda nada, lo dice', () => {
    const acabado = hastaElFinal(conLineas('buzon', SACAR));
    for (const accion of [PASO, SEGUIDO]) {
      expect(motor.reducir(acabado, accion)).toEqual({ estado: acabado, sucesos: [{ tipo: 'acabado' }] });
    }
  });
});

describe('lo que se dice antes de cada acción', () => {
  const decir = (configuracion: Configuracion, antes: readonly Accion[], accion: Accion = PASO): string =>
    motor.describir(accion, seguir(configuracion, antes).estado);
  const enteros = conLineas('hucha', ECHAR_42, SACAR);

  it('sigue el paso que toca', () => {
    expect(decir(enteros, [])).toBe('Se compila `void echa(T)`');
    expect(decir(enteros, [PASO, PASO, PASO])).toBe('Se añade el puente `void echa(Object)`');
    expect(decir(enteros, [SEGUIDO])).toBe('Se compila la línea `hucha.echa(42);`');
    expect(decir(enteros, [SEGUIDO, PASO])).toBe('Se busca el método en el objeto');
    expect(decir(enteros, [SEGUIDO, PASO, PASO])).toBe('El puente comprueba el argumento');
    expect(decir(enteros, [SEGUIDO, PASO, PASO, PASO])).toBe('Se ejecuta el método');
    expect(decir(enteros, [SEGUIDO, SEGUIDO, PASO, PASO, PASO])).toBe('Se comprueba lo que ha vuelto');
    expect(decir(enteros, [SEGUIDO, SEGUIDO, SEGUIDO])).toBe('No queda nada que hacer');
  });

  it('y lo que se hará de una vez o se escribirá', () => {
    expect(decir(enteros, [], SEGUIDO)).toBe('Se acaban de compilar las clases');
    expect(decir(enteros, [SEGUIDO, SEGUIDO], SEGUIDO)).toBe('Se ejecuta entera la línea 2');
    expect(decir(enteros, [SEGUIDO, SEGUIDO, SEGUIDO], SEGUIDO)).toBe('No queda nada que hacer');
    expect(decir(enteros, [], { tipo: 'escribir', linea: SACAR })).toBe(
      'Se escribe la línea `Integer dato = hucha.dame();`',
    );
    const rara: Accion = { tipo: 'escribir', linea: { como: 'generica', metodo: 'dame' } };
    expect(decir(conLineas('buzon'), [], rara)).toBe('Se usa una variable que no existe');
  });
});

describe('los invariantes', () => {
  const rotos = (estado: Estado): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  const exigidos = (estado: Estado): readonly boolean[] =>
    motor.invariantes.map(({ exigible }) => exigible?.(estado) ?? true);

  it('se cumplen con los puentes, y sin ellos deja de cumplirse el primero', () => {
    const con = hastaElFinal(conLineas('hucha', ECHAR_42));
    expect(rotos(con)).toEqual([]);
    expect(exigidos(con)).toEqual([true, true, true]);
    const sin = hastaElFinal({ ...conLineas('hucha', ECHAR_42), puentes: false });
    expect(rotos(sin)).toEqual(['llamar con el tipo del padre lleva al método que lo sobrescribe']);
    expect(exigidos(sin)).toEqual([false, true, true]);
  });

  it('un tipo que no es el prometido solo se admite si una línea sin comprobar lo ha metido', () => {
    const contaminado = hastaElFinal(conLineas('buzon', ECHAR_42));
    expect(rotos(contaminado)).toEqual(['lo que hay guardado es del tipo que se prometió']);
    expect(exigidos(contaminado)).toEqual([true, false, true]);
    expect(exigidos(motor.iniciar(conLineas('buzon-de-cartas', ECHAR_42)))).toEqual([true, true, true]);
  });

  it('no se ejecuta nada con las clases a medias', () => {
    const inicio = motor.iniciar(conLineas('buzon', SACAR));
    const roto = { ...inicio, resultados: [{ acaba: 'sin-compilar', error: '' }] } as const;
    expect(rotos(roto)).toEqual(['solo se ejecutan líneas cuando las clases están compiladas']);
  });
});
