import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea } from './_pruebas/fabrica.ts';
import type { Defecto } from './defectos.ts';
import { excusar, leerDeclaracion, paginaCoincide, validarArchivo } from './excepciones.ts';
import type { ExcepcionDeArchivo } from './excepciones.ts';

describe('declaración en el atributo data-auditoria', () => {
  it('lee varias excepciones separadas por punto y coma', () => {
    expect(
      leerDeclaracion(
        'permite-solape: la flecha cruza el rótulo a propósito; permite-elipsis: el nombre completo está en la ficha',
      ),
    ).toEqual({
      permisos: [
        { clase: 'solape', motivo: 'la flecha cruza el rótulo a propósito' },
        { clase: 'elipsis', motivo: 'el nombre completo está en la ficha' },
      ],
      errores: [],
    });
  });

  it('una excepción sin motivo, o con un motivo de una palabra, no vale', () => {
    expect(leerDeclaracion('permite-solape').errores).toEqual([
      '«permite-solape» no dice por qué: escríbelo como «permite-solape: motivo»',
    ]);
    expect(leerDeclaracion('permite-solape: ok').errores).toEqual([
      '«permite-solape: ok»: el motivo tiene que explicar por qué, con al menos tres palabras',
    ]);
  });

  it('una clase que no existe, o algo que no es una excepción, se avisa', () => {
    expect(leerDeclaracion('permite-solapes: la flecha cruza el rótulo').errores).toEqual([
      '«permite-solapes»: no hay ninguna clase de defecto «solapes» (la lista está en docs/guias/auditoria-visual.md)',
    ]);
    expect(leerDeclaracion('ignora-todo: porque sí, claro que sí').errores).toEqual([
      '«ignora-todo» no es una excepción: todas empiezan por «permite-»',
    ]);
    expect(leerDeclaracion('permite-excepcion: para que no se queje nunca').errores).toEqual([
      '«permite-excepcion»: las excepciones mal escritas no se pueden perdonar',
    ]);
    expect(leerDeclaracion('  ').errores).toEqual(['El atributo está vacío']);
  });
});

const defecto = (
  clase: Defecto['clase'],
  elementos: readonly (number | null)[],
  mensaje = 'algo',
): Defecto => ({
  clase,
  mensaje,
  implicados: elementos.map((e) => ({
    elemento: e,
    selector: 's',
    descripcion: 'd',
    caja: caja(0, 0, 1, 1),
  })),
});

describe('perdonar defectos', () => {
  const foto = instantanea({
    elementos: [
      elemento('#rotulo', { declarantes: [0] }),
      elemento('#flecha'),
      elemento('#otro', { declarantes: [1] }),
      elemento('#nota', { excepcionesDeArchivo: [3] }),
    ],
    declaraciones: [
      { elemento: 0, valor: 'permite-cruce: el rótulo va sobre la flecha a propósito' },
      { elemento: 2, valor: 'permite-cosa: sin sentido ninguno aquí' },
    ],
  });
  const archivo: readonly ExcepcionDeArchivo[] = [
    { pagina: '/', selector: '#nada', defecto: 'vacio', motivo: 'no se usa en esta prueba' },
    { pagina: '/', selector: '#nada', defecto: 'vacio', motivo: 'no se usa en esta prueba' },
    {
      pagina: '/',
      mensaje: 'fuentes.example',
      defecto: 'peticion',
      motivo: 'la fuente se carga desde fuera',
    },
    { pagina: '/', selector: '#nota', defecto: 'contraste', motivo: 'el texto es una marca de agua' },
  ];

  it('un defecto se perdona si alguno de sus implicados lo declara, y se anota qué se usó', () => {
    const resultado = excusar(
      [
        defecto('cruce', [0, 1]),
        defecto('solape', [0, 1]),
        defecto('contraste', [3]),
        defecto('peticion', [null], 'Petición a https://fuentes.example/letra.woff2'),
        defecto('consola', [null], 'Error: algo'),
      ],
      foto,
      archivo,
    );
    expect(resultado.quedan.map(({ clase }) => clase)).toEqual(['solape', 'consola', 'excepcion']);
    expect([...resultado.declaracionesUsadas]).toEqual([0]);
    expect([...resultado.archivoUsado].sort()).toEqual([2, 3]);
  });

  it('las declaraciones mal escritas se avisan aunque no perdonen nada', () => {
    const { quedan } = excusar([], foto, archivo);
    expect(quedan.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      [
        'excepcion',
        '#otro: «permite-cosa»: no hay ninguna clase de defecto «cosa» (la lista está en docs/guias/auditoria-visual.md)',
      ],
    ]);
  });
});

describe('archivo de excepciones', () => {
  it('cada entrada dice a qué página, a qué elemento o mensaje y por qué', () => {
    expect(
      validarArchivo([
        { pagina: '/', selector: '#a', defecto: 'solape', motivo: 'dos palabras' },
        { pagina: '', selector: '#a', defecto: 'solape', motivo: 'un motivo con tres palabras' },
        { pagina: '/', defecto: 'consola', motivo: 'un motivo con tres palabras' },
        {
          pagina: '/',
          selector: '#a',
          mensaje: 'x',
          defecto: 'consola',
          motivo: 'un motivo con tres palabras',
        },
      ]),
    ).toEqual([
      'Excepción 1: el motivo tiene que explicar por qué, con al menos tres palabras',
      'Excepción 2: falta la página',
      'Excepción 3: tiene que decir a qué elemento (selector) o a qué mensaje (mensaje) se aplica',
      'Excepción 4: o selector o mensaje, no los dos',
    ]);
  });

  it('la página se escribe entera o como prefijo con asterisco', () => {
    expect(paginaCoincide('/laminas/lam-proceso/', '/laminas/lam-proceso/')).toBe(true);
    expect(paginaCoincide('/laminas/*', '/laminas/lam-proceso/')).toBe(true);
    expect(paginaCoincide('/laminas/*', '/libro/')).toBe(false);
    expect(paginaCoincide('/laminas/lam-proceso/', '/laminas/lam-proceso-2/')).toBe(false);
  });
});
