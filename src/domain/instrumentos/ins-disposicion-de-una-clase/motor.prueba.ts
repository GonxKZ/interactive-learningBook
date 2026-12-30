import { describe, expect, it, test } from 'vitest';
import { colocar, huecosDe, sinUsar } from './clase.ts';
import type { Miembro, Tipo } from './clase.ts';
import { insDisposicionDeUnaClase } from './instrumento.ts';
import { idDeMiembro, idDeParte, idEnElObjeto, idFuera, motor, objetoDe } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const SEGUIR: Accion = { tipo: 'seguir' };
const VIVA: Miembro = { nombre: 'viva', tipo: 'bool' };
const X: Miembro = { nombre: 'x', tipo: 'double' };
const LUZ: Miembro = { nombre: 'luz', tipo: 'short' };
const VAN: Miembro = { nombre: 'van', tipo: 'int', estatico: true };
const AZAR: Miembro = { nombre: 'azar', tipo: 'Vacia' };

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((ahora, accion) => motor.reducir(ahora, accion).estado, estado);
const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
function entera(miembros: readonly Miembro[]): Estado {
  let estado = motor.iniciar({ miembros });
  while (motor.siguiente(estado) !== null) estado = dar(estado, SEGUIR);
  return estado;
}
/** Todo lo que se cuenta al colocarla, paso a paso. */
function historiaDe(miembros: readonly Miembro[]): readonly string[] {
  const dicho: string[] = [];
  for (
    let estado = motor.iniciar({ miembros });
    motor.siguiente(estado) !== null;
    estado = dar(estado, SEGUIR)
  )
    dicho.push(contar(estado, SEGUIR));
  return dicho;
}

/**
 * Lo que dijeron `sizeof` y `offsetof` con GCC 15.2 y con Clang 21.1. `V` es una `Vacia` y `v`, una con
 * `[[no_unique_address]]`.
 */
const MEDIDAS: readonly (readonly [miembros: string, mide: number, desde: readonly number[]])[] = [
  ['b', 1, [0]],
  ['bd', 16, [0, 8]],
  ['bds', 24, [0, 8, 16]],
  ['dsb', 16, [0, 8, 10]],
  ['bsid', 16, [0, 2, 4, 8]],
  ['V', 1, [0]],
  ['v', 1, [0]],
  ['Vi', 8, [0, 4]],
  ['vi', 4, [0, 0]],
  ['iv', 4, [0, 0]],
  ['vv', 2, [0, 1]],
  ['vV', 2, [0, 1]],
  ['Vv', 2, [0, 1]],
  ['VV', 2, [0, 1]],
  ['vvi', 4, [0, 1, 0]],
  ['vdvb', 16, [0, 0, 8, 8]],
];
const CLAVES: Readonly<Record<string, Omit<Miembro, 'nombre'>>> = {
  b: { tipo: 'bool' },
  s: { tipo: 'short' },
  i: { tipo: 'int' },
  d: { tipo: 'double' },
  V: { tipo: 'Vacia' },
  v: { tipo: 'Vacia', sinSitio: true },
};
const deClaves = (claves: string): readonly Miembro[] =>
  Array.from(claves, (clave, i) => ({ nombre: `m${i}`, ...(CLAVES[clave] ?? { tipo: 'bool' }) }));

test.each(MEDIDAS)('la clase %s mide %d, igual que con los compiladores', (claves, mide, desde) => {
  const miembros = deClaves(claves);
  const objeto = colocar(miembros, miembros.length, true);
  expect([objeto.mide, objeto.colocados.map((uno) => uno.desde / 8)]).toEqual([mide, desde]);
});

describe('la cuenta, miembro a miembro', () => {
  it('dice cuánto se salta, qué está fuera y qué se añade al final', () => {
    expect(historiaDe([VIVA, X, LUZ, VAN])).toEqual([
      '`viva` va al byte 0.',
      '`x` es un `double` y tiene que empezar en un múltiplo de 8. Se saltan 7 bytes, y va al 8.',
      '`luz` va al byte 16, justo detrás de lo anterior.',
      '`van` es estático. Hay uno para toda la clase, con las variables globales, y en el objeto no ocupa nada.',
      'El más exigente pide múltiplos de 8, y el tamaño también tiene que serlo. Se añaden 6 bytes al final, y la clase mide 24.',
    ]);
  });

  it('una vacía se lleva un byte, lo comparte o choca con otra', () => {
    const [sola, compartida] = [historiaDe(deClaves('Vi')), historiaDe(deClaves('vi'))];
    expect(sola[0]).toMatch(/aun así se lleva el byte 0/u);
    expect(compartida[0]).toMatch(/puede compartir el byte 0/u);
    expect(compartida.at(-1)).toBe('Ocupa 4 bytes, que ya es múltiplo de 4, y así se queda.');
    expect(historiaDe(deClaves('vv'))[1]).toMatch(/pero no con otra `Vacia`.*va al 1/u);
    expect(historiaDe(deClaves('vV'))[1]).toMatch(/ya hay otra `Vacia`.*va al byte 1/u);
    expect(historiaDe(deClaves('ds'))[2]).toMatch(/Se añaden 6 bytes/u);
    expect(historiaDe(deClaves('sb'))[2]).toMatch(/Se añade 1 byte al final/u);
  });

  it('sin nada dentro mide 1 byte', () => {
    expect(historiaDe([VAN]).at(-1)).toMatch(/^Un objeto sin nada dentro mide 1 byte/u);
    expect(motor.examinar(entera([VAN]), 'objeto/hueco-final')?.explicacion).toMatch(/su propia dirección/u);
  });

  it('los huecos saben quién los pide', () => {
    const objeto = objetoDe(entera([VIVA, X, LUZ]));
    expect(huecosDe(objeto)).toEqual([
      { desde: 1, bytes: 7, por: 'x' },
      { desde: 18, bytes: 6, por: null },
    ]);
    expect(sinUsar(objeto)).toBe(13);
  });
});

describe('lo que cambia el lector', () => {
  const clase = entera([VIVA, X, LUZ, VAN]);

  it('subir una línea recoloca la clase, y se dice lo que medía', () => {
    expect(contar(clase, { tipo: 'subir', miembro: 'x' })).toBe(
      '`x` va ahora delante de `viva`. La clase medía 24 bytes y ahora mide 16.',
    );
    expect(contar(clase, { tipo: 'subir', miembro: 'van' })).toBe(
      '`van` va ahora delante de `luz`. La clase sigue midiendo 24 bytes.',
    );
    expect(contar(clase, { tipo: 'subir', miembro: 'viva' })).toBe('`viva` ya es el primero.');
    expect(dar(clase, { tipo: 'subir', miembro: 'viva' })).toBe(clase);
  });

  it('el tipo da la vuelta por los cinco, y una `Vacia` no puede ser estática', () => {
    const tipos: Tipo[] = [];
    let estado = clase;
    for (let i = 0; i < 5; i++) {
      estado = dar(estado, { tipo: 'otro-tipo', miembro: 'van' });
      const van = estado.miembros.find(({ nombre }) => nombre === 'van');
      if (van !== undefined) tipos.push(van.tipo);
      if (van?.tipo === 'Vacia') expect(van.estatico).toBeUndefined();
    }
    expect(tipos).toEqual(['double', 'Vacia', 'bool', 'short', 'int']);
  });

  it('lo estático sale del objeto y lo demás ocupa su sitio', () => {
    const alternar: Accion = { tipo: 'alternar', miembro: 'x' };
    expect(contar(clase, alternar)).toBe(
      'Ahora hay un solo `x` para toda la clase, y sale del objeto. La clase medía 24 bytes y ahora mide 4.',
    );
    const sin = dar(clase, alternar);
    expect(motor.examinar(sin, idEnElObjeto('x'))).toBeNull();
    expect(motor.examinar(sin, idFuera('x'))?.valor).toBe('un `double` para todos');
    expect(dar(sin, alternar)).toEqual(clase);
  });

  it('a una vacía se le quita la dirección, y se le devuelve', () => {
    const con = entera([AZAR, { nombre: 'id', tipo: 'int' }]);
    const alternar: Accion = { tipo: 'alternar', miembro: 'azar' };
    expect(contar(con, alternar)).toBe(
      '`azar` renuncia a tener una dirección para ella sola. La clase medía 8 bytes y ahora mide 4.',
    );
    expect(motor.describir(alternar, dar(con, alternar))).toBe('Quítale a `azar` `[[no_unique_address]]`');
    expect(motor.examinar(dar(con, alternar), idDeParte('azar', 'delante'))?.valor).toBe(
      '`[[no_unique_address]]`',
    );
  });

  it('si el compilador va por la mitad, sigue por donde iba', () => {
    const aMedias = dar(motor.iniciar({ miembros: [VIVA, X, LUZ] }), SEGUIR, SEGUIR);
    expect(contar(aMedias, { tipo: 'otro-tipo', miembro: 'viva' })).toBe(
      '`viva` es ahora un `short`. Lo que falta se coloca a partir de aquí.',
    );
    expect(motor.examinar(aMedias, 'objeto')?.valor).toBe('lleva 16 bytes');
  });

  it('un miembro que no existe no cambia nada', () => {
    const nadie: Accion = { tipo: 'subir', miembro: 'nadie' };
    expect(dar(clase, nadie)).toBe(clase);
    expect(contar(clase, nadie)).toMatch(/no tiene ningún miembro/u);
    expect(contar(clase, SEGUIR)).toBe('Ya están todos en su sitio.');
    expect(motor.examinar(clase, idDeMiembro('nadie'))).toBeNull();
  });
});

test.each([
  ['como-se-escribio', '24 bytes'],
  ['una-vacia', '4 bytes'],
])('la pregunta de «%s» se contesta con lo que hace el motor', (id, respuesta) => {
  const escena = insDisposicionDeUnaClase.escenarios.find((una) => una.id === id);
  if (escena?.prediccion === undefined) throw new Error('falta la pregunta');
  const suya = { estado: entera(escena.configuracion.miembros), terminada: true };
  const { prediccion, comparar } = escena;
  if (prediccion.segun === 'esta-historia')
    expect(prediccion.opciones[prediccion.correcta([suya])]).toBe(respuesta);
  if (prediccion.segun === 'las-dos-historias' && comparar !== undefined) {
    const otra = { estado: entera(comparar.configuracion.miembros), terminada: true };
    expect(prediccion.opciones[prediccion.correcta([suya, otra])]).toBe(respuesta);
  }
});
