import { describe, expect, test } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { comoAcaba, sobrecarga } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { motor, escenarios } = sobrecarga;
probarMesa(sobrecarga);

const SEGUIR: Accion = { tipo: 'seguir' };
const quitar = (cual: number): Accion => ({ tipo: 'quitar', cual });
const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const abrir = (funciones: string, llamada: string): Estado => motor.iniciar({ funciones, llamada });
/** Lo que se cuenta en cada paso, hasta que se decide. */
function contar(estado: Estado): readonly string[] {
  const accion = motor.siguiente(estado);
  if (accion === null) return [];
  const { estado: despues, sucesos } = motor.reducir(estado, accion);
  return [sucesos.map((suceso) => motor.narrar(suceso).texto).join(' '), ...contar(despues)];
}
const elegida = (funciones: string, llamada: string): string | null => {
  const final = comoAcaba(terminar(motor, abrir(funciones, llamada)));
  return final?.clase === 'una' ? (final.firma ?? null) : (final?.clase ?? null);
};

const MOSTRAR = `void mostrar(int);
void mostrar(double);
void mostrar(const char*);
void mostrar(char, int);
void apuntar(char);`;

test('reúne, descarta y compara, y cuenta cada paso', () => {
  expect(contar(abrir(MOSTRAR, "mostrar('A');"))).toEqual([
    'Hay cuatro funciones que se llaman `mostrar`. `apuntar(char)` se queda fuera, aunque le viniera bien.',
    "`mostrar(int)` se puede llamar. `'A'` se agranda a `int`.",
    "`mostrar(double)` se puede llamar. `'A'` se convierte en `double`.",
    "`mostrar(const char*)` no se puede llamar. `'A'` es un prvalue de tipo `char`, y no se convierte en `const char*`.",
    '`mostrar(char, int)` no se puede llamar. Pide 2 argumentos, y se le da 1.',
    "Gana `mostrar(int)`. Recibe mejor `'A'`: aquí se agranda a `int`, y en la otra se convierte en `double`. No queda ninguna por comparar, y la llamada es a `mostrar(int)`.",
  ]);
});

describe('cómo acaba', () => {
  test('si solo vale una, no hace falta comparar', () => {
    const pasos = contar(abrir('void f(int);\nvoid f(const char*);', 'f(3);'));
    expect(pasos).toHaveLength(3);
    expect(pasos.at(-1)).toContain('Solo queda una, y la llamada es a `f(int)`.');
  });

  test('si no vale ninguna, no compila', () => {
    const pasos = contar(abrir('void f(int&);\nvoid f(const char*);', 'f(3);'));
    expect(pasos.at(-1)).toContain('No queda ninguna, y no compila.');
  });

  test('si cada una gana en un argumento, no compila', () => {
    const pasos = contar(abrir('void pagar(int, double);\nvoid pagar(double, int);', 'pagar(20, 12);'));
    expect(pasos.at(-1)).toBe(
      'Entre `pagar(int, double)` y `pagar(double, int)` no gana ninguna. Una recibe mejor el argumento 1, `20`, y otra, el 2, `12`. No hay una mejor que todas, y no compila.',
    );
  });

  test('la elegida puede estar borrada, y entonces no compila', () => {
    const pasos = contar(abrir('void cobrar(int);\nvoid cobrar(double) = delete;', 'cobrar(19.99);'));
    expect(pasos.at(-1)).toMatch(/la llamada es a `cobrar\(double\)`\. Está borrada, y no compila\.$/u);
  });

  test('ganarle a la que ganó no es ganarles a todas', () => {
    // `T&` le gana a `const int&`, que le gana a `T`. Pero entre `T` y `T&` no gana ninguna.
    const funciones =
      'template <class T> void f(T);\nvoid f(const int&);\ntemplate <class T> void f(T&);\nint n = 1;';
    expect(elegida(funciones, 'f(n);')).toBe('ambigua');
    expect(contar(abrir(funciones, 'f(n);')).at(-1)).toMatch(
      /^Falta comparar `f\(T&\)` con `f\(T\)`, que perdió con otra\. /u,
    );
  });
});

describe('apartar una función', () => {
  const inicial = abrir(MOSTRAR, "mostrar('A');");
  const contarUna = (estado: Estado, accion: Accion): string =>
    motor
      .reducir(estado, accion)
      .sucesos.map((suceso) => motor.narrar(suceso).texto)
      .join(' ');

  test('al acabar, se decide otra vez sin ella', () => {
    const final = terminar(motor, inicial);
    expect(contarUna(final, quitar(0))).toBe('Sin `mostrar(int)`, la llamada es a `mostrar(double)`.');
    const sin = dar(final, quitar(0));
    expect(motor.siguiente(sin)).toBeNull();
    expect(contarUna(sin, quitar(0))).toBe('Con `mostrar(int)`, la llamada es a `mostrar(int)`.');
    expect(dar(sin, quitar(0))).toEqual(final);
  });

  test('antes de acabar, las que ya se han mirado siguen miradas', () => {
    const aMedias = dar(inicial, SEGUIR, SEGUIR, SEGUIR);
    expect(aMedias.miradas).toBe(2);
    expect(dar(aMedias, quitar(0)).miradas).toBe(1);
    expect(dar(aMedias, quitar(2)).miradas).toBe(2);
    expect(dar(aMedias, quitar(0), quitar(0))).toEqual(aMedias);
  });

  test('de la que no se llama igual da lo mismo', () => {
    const { estado } = motor.reducir(inicial, quitar(4));
    expect(estado).toBe(inicial);
    expect(contarUna(inicial, quitar(4))).toBe(
      '`apuntar(char)` no se llama `mostrar`. Esté o no, da lo mismo.',
    );
  });
});

test('las respuestas salen de las historias', () => {
  const respuestas = escenarios.flatMap(({ configuracion, preparacion = [], prediccion }) => {
    if (prediccion?.segun !== 'esta-historia') return [];
    const estado = terminar(motor, dar(motor.iniciar(configuracion), ...preparacion));
    return [prediccion.opciones[prediccion.correcta([{ estado, terminada: true }])]];
  });
  expect(respuestas).toEqual([
    '`mostrar(int)`',
    'A ninguna, no compila',
    '`escribir(bool)`',
    'La plantilla, `guardar(T)`',
  ]);
});

test('al devolver la que está apartada, se arregla', () => {
  const alDevolver = escenarios.flatMap(({ configuracion, preparacion = [] }) => {
    const [apartada] = preparacion;
    if (apartada === undefined) return [];
    const final = terminar(motor, dar(motor.iniciar(configuracion), ...preparacion));
    const como = comoAcaba(dar(final, apartada));
    return como?.clase === 'una' ? [como.firma] : ['nada'];
  });
  expect(alDevolver).toEqual(['pagar(int, int)', 'escribir(const char*)', 'guardar(int)']);
});
