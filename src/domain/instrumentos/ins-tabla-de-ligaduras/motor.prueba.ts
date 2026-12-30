import { describe, expect, it, test } from 'vitest';
import { insTablaDeLigaduras } from './instrumento.ts';
import { ARGUMENTOS, probar, REFERENCIAS } from './ligar.ts';
import type { Referencia, Tipo } from './ligar.ts';
import { elegida, idDeArgumento, idDeCelda, idDeFuncion, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Puestas } from './motor.ts';

const CAER: Accion = { tipo: 'caer' };
const tocar = (funcion: Referencia): Accion => ({ tipo: 'quitar-o-poner', funcion });
const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((ahora, accion) => motor.reducir(ahora, accion).estado, estado);
const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
function hastaQueParen(estado: Estado): Estado {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : hastaQueParen(dar(estado, accion));
}
const donde = ({ bolas }: Estado): readonly string[] => ARGUMENTOS.map((uno) => bolas[uno].en);

/** Las funciones que hay según los bits de un número: el 1 es `int&`, el 2, `int&&`, y así las cuatro. */
const conBits = (bits: number): Puestas => ({
  'int&': (bits & 1) > 0,
  'int&&': (bits & 2) > 0,
  'const int&&': (bits & 4) > 0,
  'const int&': (bits & 8) > 0,
});
/**
 * Lo que eligieron GCC 15.2 y Clang 21.1 con cada juego de funciones, del 0 al 15. En cada grupo van `n`, `c`,
 * `std::move(n)`, `std::move(c)` y un literal. El número es el lugar de la función, y el guion, que no compiló.
 */
const ELEGIDAS: Readonly<Record<Tipo, string>> = {
  int: '----- 0---- --1-1 0-1-1 --222 0-222 --121 0-121 33333 03333 33131 03131 33222 03222 33121 03121',
  double: '----- ----- 11111 11111 22222 22222 11111 11111 33333 33333 11111 11111 22222 22222 11111 11111',
};

describe('lo mismo que los compiladores', () => {
  test.each(['int', 'double'] as const)('con un `%s`, en los dieciséis juegos de funciones', (tipo) => {
    const elegidas = Array.from({ length: 16 }, (_, bits) => {
      const configuracion: Configuracion = { tipo, puestas: conBits(bits) };
      const final = hastaQueParen(motor.iniciar(configuracion));
      expect(donde(final)).toEqual(ARGUMENTOS.map((uno) => elegida(configuracion, uno)));
      return donde(final)
        .map((en) => {
          const lugar = REFERENCIAS.findIndex((una) => una === en);
          return lugar === -1 ? '-' : String(lugar);
        })
        .join('');
    });
    expect(elegidas.join(' ')).toBe(ELEGIDAS[tipo]);
  });

  it('las veinte parejas son las de la tabla del capítulo', () => {
    const filas = REFERENCIAS.map((referencia) =>
      ARGUMENTOS.map((uno) => (probar(uno, 'int', referencia).cabe ? 'sí' : '-')).join(' '),
    );
    expect(filas).toEqual(['sí - - - -', '- - sí - sí', '- - sí sí sí', 'sí sí sí sí sí']);
  });
});

describe('la caída', () => {
  const todas = motor.iniciar({ tipo: 'int', puestas: conBits(15) });

  it('en cada paso bajan un piso, y se cuenta quién se queda y quién sigue', () => {
    expect(contar(todas, CAER)).toBe(
      'En `f(int&)` se queda `n`. `c`, `std::move(n)`, `std::move(c)` y `42` siguen cayendo.',
    );
    const segundo = dar(todas, CAER, CAER);
    expect(donde(segundo)).toEqual(['int&', 'int&&', 'int&&', 'int&&', 'int&&']);
    expect(motor.examinar(segundo, idDeArgumento('c'))?.valor).toBe('buscando función');
    expect(contar(segundo, CAER)).toBe('En `f(const int&&)` se queda `std::move(c)`. `c` sigue cayendo.');
    expect(contar(hastaQueParen(todas), CAER)).toBe('Cada uno está ya en su sitio.');
  });

  it('al suelo llega quien no tiene ninguna', () => {
    const casi = dar(motor.iniciar({ tipo: 'int', puestas: conBits(1) }), CAER, CAER, CAER, CAER);
    expect(contar(casi, CAER)).toBe(
      'Con `c`, `std::move(n)`, `std::move(c)` y `42` no compila, porque no les vale ninguna.',
    );
  });
});

describe('quitar y poner', () => {
  const final = hastaQueParen(motor.iniciar({ tipo: 'int', puestas: conBits(15) }));

  it('al quitar una caen los que estaban en ella, y nadie más se mueve', () => {
    expect(contar(final, tocar('int&&'))).toBe(
      '`f(int&&)` ya no está. `std::move(n)` y `42`, que estaban ahí, tienen que buscar otra.',
    );
    const despues = dar(final, tocar('int&&'));
    expect(motor.piezas(despues)).not.toContain(idDeArgumento('n'));
    expect(donde(hastaQueParen(despues))).toEqual([
      'int&',
      'const int&',
      'const int&&',
      'const int&&',
      'const int&&',
    ]);
  });

  it('al volver a ponerla, los que la prefieren caen otra vez desde arriba', () => {
    const sin = hastaQueParen(dar(final, tocar('int&&')));
    expect(contar(sin, tocar('int&&'))).toBe(
      'Ahora está también `f(int&&)`. A `std::move(n)` y `42` les va mejor que donde estaban, y vuelven a caer.',
    );
    expect(donde(dar(sin, tocar('int&&')))).toEqual([
      'int&',
      'const int&',
      'arriba',
      'const int&&',
      'arriba',
    ]);
    expect(hastaQueParen(dar(sin, tocar('int&&')))).toEqual(final);
  });

  it('hay funciones que no le hacen falta a nadie', () => {
    const una = hastaQueParen(motor.iniciar({ tipo: 'double', puestas: conBits(2) }));
    expect(contar(una, tocar('const int&'))).toMatch(/A nadie le hace falta/u);
    expect(contar(dar(una, tocar('const int&')), tocar('const int&'))).toMatch(/no cambia nada/u);
  });

  it('al cambiar el tipo se empieza otra vez', () => {
    const otro: Accion = { tipo: 'cambiar-de-tipo', a: 'double' };
    const estado = dar(final, otro);
    expect(new Set(donde(estado))).toEqual(new Set(['arriba']));
    expect(motor.examinar(estado, idDeArgumento('literal'))?.nombre).toBe('`f(4.2)`');
    expect(motor.examinar(estado, idDeCelda('int&', 'n'))?.valor).toBe('no se liga');
    expect(motor.examinar(estado, idDeCelda('int&&', 'n'))?.valor).toBe('se liga');
  });
});

it('una casilla contiene al argumento que está en ella', () => {
  const estado = dar(motor.iniciar({ tipo: 'int', puestas: conBits(15) }), CAER);
  expect(motor.examinar(estado, idDeCelda('int&', 'c'))?.partes).toEqual([idDeArgumento('c')]);
  expect(motor.examinar(estado, idDeArgumento('c'))?.padre).toBe(idDeCelda('int&', 'c'));
  expect(motor.examinar(estado, idDeFuncion('int&'))?.valor).toBe('puesta');
  expect(motor.examinar(estado, 'funcion-7')).toBeNull();
});

test.each([
  ['las-cuatro', 'Uno'],
  ['copiar-o-mover', 'En `f(const int&)`'],
])('la pregunta de «%s» se contesta con lo que hace el motor', (id, respuesta) => {
  const escena = insTablaDeLigaduras.escenarios.find((una) => una.id === id);
  if (escena?.prediccion?.segun !== 'esta-historia') throw new Error('falta la pregunta');
  const estado = hastaQueParen(motor.iniciar(escena.configuracion));
  expect(escena.prediccion.opciones[escena.prediccion.correcta([{ estado, terminada: true }])]).toBe(
    respuesta,
  );
});
