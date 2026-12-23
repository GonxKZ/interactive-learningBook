import { describe, expect, it } from 'vitest';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import { FUERA, bytesDe, cabeceraDe, escribirObjeto, porQueNoCompila } from './codigo.ts';
import type { Archivo, Objeto } from './codigo.ts';
import { SECCIONES, bytesDeSeccion, marcoDe, seccionDe } from './colocar.ts';
import type { Compilador } from './colocar.ts';
import { escenariosDeMapa } from './escenarios.ts';
import { mesaDeMapa } from './mesa.ts';
import { motorDeMapa } from './motor.ts';
import type { AccionDeMapa, Cambio, ConfiguracionDeMapa, EstadoDeMapa, Paso } from './motor.ts';
import { bytesEnElArchivo } from './piezas.ts';

const { iniciar, reducir, narrar, describir, siguiente, invariantes, examinar } = motorDeMapa;

const objeto = (resto: Partial<Objeto> = {}): Objeto => ({
  nombre: 'x',
  donde: FUERA,
  tipo: 'int',
  valor: 'ninguno',
  ...resto,
});
const dentro = (resto: Partial<Objeto> = {}): Objeto => objeto({ donde: 'main', ...resto });
const deAmbos = (uno: Objeto): readonly [unknown, unknown] => [
  seccionDe(uno, 'gcc'),
  seccionDe(uno, 'clang'),
];

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesaDeMapa)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });
});

describe('escrito en C', () => {
  it.each<[Partial<Objeto>, string]>([
    [{}, 'int x'],
    [{ valor: 'cero' }, 'int x = 0'],
    [{ valor: 'otro', constante: true }, 'const int x = 1'],
    [{ almacen: 'static', tipo: 'long' }, 'static long x'],
    [{ almacen: 'hilo' }, '_Thread_local int x'],
    [{ almacen: 'hilo', donde: 'main' }, 'static _Thread_local int x'],
    [{ cuantos: 5, valor: 'cero' }, 'int x[5] = {0}'],
    [{ cuantos: 5, valor: 'otro', tipo: 'char' }, 'char x[5] = {1}'],
    [{ tipo: 'texto', valor: 'otro' }, 'const char *x = "hola"'],
    [{ tipo: 'texto', valor: 'cero', constante: true }, 'const char *const x = NULL'],
    [{ tipo: 'puntero', valor: 'cero' }, 'char *x = NULL'],
    [{ tipo: 'puntero', valor: 'otro', donde: 'main', constante: true }, 'char *const x = malloc(64)'],
    [{ parametro: true, donde: 'main' }, 'int x'],
  ])('%j', (resto, enC) => {
    expect(escribirObjeto(objeto(resto))).toBe(enC);
  });

  it('la cabecera de una función lleva sus parámetros y nada más', () => {
    const archivo: Archivo = {
      funciones: [
        { nombre: 'f', llama: [] },
        { nombre: 'main', llama: ['f'] },
      ],
      objetos: [
        objeto({ nombre: 'g' }),
        objeto({ nombre: 'a', donde: 'f', parametro: true }),
        objeto({ nombre: 'b', donde: 'f', parametro: true, tipo: 'texto' }),
        objeto({ nombre: 'c', donde: 'f' }),
      ],
    };
    expect(cabeceraDe(archivo, 'f')).toBe('void f(int a, const char *b)');
    expect(cabeceraDe(archivo, 'main')).toBe('int main(void)');
  });

  it.each<[string, Partial<Objeto>]>([
    ['un parámetro fuera', { parametro: true }],
    ['un parámetro static', { parametro: true, donde: 'f', almacen: 'static' }],
    ['un parámetro de main', { parametro: true, donde: 'main' }],
    ['un parámetro que es un array', { parametro: true, donde: 'f', cuantos: 3 }],
    ['un parámetro con valor', { parametro: true, donde: 'f', valor: 'otro' }],
    ['un array de textos', { tipo: 'texto', cuantos: 3 }],
    ['un array de punteros', { tipo: 'puntero', cuantos: 3 }],
    ['un malloc fuera de una función', { tipo: 'puntero', valor: 'otro' }],
    ['un malloc en una static', { tipo: 'puntero', valor: 'otro', donde: 'f', almacen: 'static' }],
    ['un array vacío', { cuantos: 0 }],
    ['un array con decimales', { cuantos: 1.5 }],
    ['un array demasiado largo', { cuantos: 2 ** 20 + 1 }],
  ])('no compila %s', (nombre, resto) => {
    expect(`${nombre}: ${porQueNoCompila(objeto(resto)) ?? 'compila'}`).toMatchSnapshot();
  });

  it('compila lo demás', () => {
    const buenos: readonly Partial<Objeto>[] = [
      {},
      { parametro: true, donde: 'f' },
      { cuantos: 1 },
      { cuantos: 2 ** 20 },
      { tipo: 'puntero', valor: 'otro', donde: 'f' },
      { tipo: 'puntero', valor: 'cero' },
      { tipo: 'texto', valor: 'otro', almacen: 'hilo' },
    ];
    expect(buenos.map((resto) => porQueNoCompila(objeto(resto)))).toEqual(buenos.map(() => null));
  });
});

describe('la sección de cada objeto', () => {
  it('depende del valor con el que empieza', () => {
    expect(deAmbos(objeto())).toEqual(['bss', 'bss']);
    expect(deAmbos(objeto({ valor: 'cero' }))).toEqual(['bss', 'bss']);
    expect(deAmbos(objeto({ valor: 'otro' }))).toEqual(['data', 'data']);
    expect(deAmbos(objeto({ valor: 'otro', tipo: 'texto' }))).toEqual(['data', 'data']);
  });

  it('una constante va a `.rodata` aunque valga cero, salvo que guarde una dirección', () => {
    for (const valor of ['ninguno', 'cero', 'otro'] as const) {
      expect(deAmbos(objeto({ valor, constante: true }))).toEqual(['rodata', 'rodata']);
    }
    expect(deAmbos(objeto({ valor: 'cero', constante: true, tipo: 'texto' }))).toEqual(['rodata', 'rodata']);
    expect(deAmbos(objeto({ valor: 'otro', constante: true, tipo: 'texto' }))).toEqual([
      'data-rel-ro',
      'data-rel-ro',
    ]);
  });

  it('las de hilo tienen las suyas, y en un cero constante GCC y Clang no coinciden', () => {
    expect(deAmbos(objeto({ almacen: 'hilo', valor: 'otro' }))).toEqual(['tdata', 'tdata']);
    expect(deAmbos(objeto({ almacen: 'hilo', valor: 'cero' }))).toEqual(['tbss', 'tbss']);
    expect(deAmbos(objeto({ almacen: 'hilo', valor: 'cero', constante: true }))).toEqual(['tbss', 'tdata']);
    expect(deAmbos(objeto({ almacen: 'hilo', valor: 'otro', constante: true }))).toEqual(['tdata', 'tdata']);
  });

  it('dentro de una función manda el `static`, no el sitio', () => {
    expect(deAmbos(dentro({ valor: 'otro' }))).toEqual([null, null]);
    expect(deAmbos(dentro({ valor: 'otro', constante: true }))).toEqual([null, null]);
    expect(deAmbos(dentro({ valor: 'otro', almacen: 'static' }))).toEqual(['data', 'data']);
    expect(deAmbos(dentro({ almacen: 'hilo' }))).toEqual(['tbss', 'tbss']);
  });

  it('suma lo que mide cada una, con un solo texto literal', () => {
    const objetos = [
      objeto({ nombre: 'a', cuantos: 10 }),
      objeto({ nombre: 'b', tipo: 'texto', valor: 'otro' }),
      objeto({ nombre: 'c', tipo: 'texto', valor: 'otro' }),
      objeto({ nombre: 'd', constante: true, tipo: 'short' }),
      dentro({ nombre: 'e', valor: 'otro' }),
    ];
    const medidas = SECCIONES.map((seccion) => bytesDeSeccion(objetos, seccion, 'gcc'));
    expect(medidas).toEqual([0, 7, 0, 0, 0, 16, 40]);
    expect(bytesDe(objeto({ tipo: 'puntero' }))).toBe(8);
  });
});

/** Los números salen de compilar estas mismas funciones con GCC 15 y Clang 21 y `-O0`. */
describe('el marco de una función', () => {
  const marco = (
    compilador: Compilador,
    parametros: string,
    locales: string,
    llama: readonly string[] = [],
  ): string => {
    const leer = (lista: string, parametro: boolean): readonly Objeto[] =>
      lista === ''
        ? []
        : lista.split(',').map((uno): Objeto => {
            const [, tipo = 'int', nombre = '', cuantos] =
              /^(\w+) (\w+)(?:\[(\d+)\])?$/u.exec(uno.trim()) ?? [];
            const suyo = (['char', 'short', 'int', 'long', 'double', 'texto'] as const).find(
              (nombre_) => nombre_ === tipo,
            );
            return objeto({
              nombre,
              donde: 'f',
              tipo: suyo ?? 'int',
              ...(parametro ? { parametro } : {}),
              ...(cuantos === undefined ? {} : { cuantos: Number(cuantos) }),
            });
          });
    const archivo = {
      funciones: [{ nombre: 'f', llama }],
      objetos: [...leer(parametros, true), ...leer(locales, false)],
    };
    const { objetos, reserva } = marcoDe(archivo, 'f', compilador);
    return `${objetos
      .toSorted((una, otra) => una.nombre.localeCompare(otra.nombre))
      .map(({ nombre, desde }) => `${nombre}${desde}`)
      .join(' ')} (${reserva})`;
  };

  it.each([
    ['', 'int a, int b, int c', 'a-4 b-8 c-12 (16)', 'a-4 b-8 c-12 (16)'],
    ['int x, int y', 'int a', 'a-4 x-20 y-24 (24)', 'a-12 x-4 y-8 (16)'],
    [
      'char x, long y, short z',
      'char a, long b, char c, short d',
      'a-1 b-16 c-17 d-20 x-36 y-48 z-40 (48)',
      'a-19 b-32 c-33 d-36 x-1 y-16 z-18 (48)',
    ],
    [
      '',
      'char a[10], int b, char c[16], char d[40], char e',
      'a-10 b-16 c-32 d-80 e-81 (96)',
      'a-10 b-16 c-32 d-80 e-81 (96)',
    ],
    ['int x', '', 'x-4 (8)', 'x-4 (16)'],
    [
      'double x, int y, texto z',
      'double a, int b[5], char c',
      'a-8 b-32 c-33 x-56 y-60 z-72 (80)',
      'a-32 b-64 c-65 x-8 y-12 z-24 (80)',
    ],
    ['char a, char b, char c, char d', 'short s', 'a-20 b-24 c-28 d-32 s-2 (32)', 'a-1 b-2 c-3 d-4 s-6 (16)'],
    ['int a', 'long x[3], char y', 'a-52 x-32 y-33 (64)', 'a-4 x-32 y-33 (48)'],
    ['', '', ' (0)', ' (0)'],
  ])('f(%s) { %s }', (parametros, locales, conGcc, conClang) => {
    expect(marco('gcc', parametros, locales)).toBe(conGcc);
    expect(marco('clang', parametros, locales)).toBe(conClang);
  });

  it('con GCC se queda en múltiplos de 8 si nadie de los que llama necesita más', () => {
    const enCadena = (hoja: Partial<Objeto>, compilador: Compilador): readonly number[] => {
      const recibe = (donde: string, tipo: Objeto['tipo'], nombre: string): Objeto =>
        objeto({ nombre, donde, tipo, parametro: true });
      const archivo: Archivo = {
        funciones: [
          { nombre: 'hoja', llama: [] },
          { nombre: 'medio', llama: ['hoja'] },
          { nombre: 'raiz', llama: ['medio'] },
        ],
        objetos: [
          objeto({ nombre: 'a', donde: 'hoja', ...hoja }),
          recibe('medio', 'long', 'b'),
          recibe('medio', 'long', 'c'),
          recibe('medio', 'int', 'd'),
          recibe('raiz', 'long', 'e'),
        ],
      };
      return ['hoja', 'medio', 'raiz'].map((funcion) => marcoDe(archivo, funcion, compilador).reserva);
    };
    expect(enCadena({}, 'gcc')).toEqual([16, 24, 8]);
    expect(enCadena({}, 'clang')).toEqual([16, 32, 16]);
    expect(enCadena({ cuantos: 4 }, 'gcc')).toEqual([16, 32, 16]);
    expect(enCadena({ cuantos: 3 }, 'gcc')).toEqual([16, 24, 8]);
    expect(enCadena({ tipo: 'puntero', valor: 'otro' }, 'gcc')).toEqual([16, 32, 16]);
    expect(enCadena({ tipo: 'puntero' }, 'gcc')).toEqual([16, 24, 8]);
    expect(enCadena({ almacen: 'static', cuantos: 40 }, 'gcc')).toEqual([0, 24, 8]);
  });
});

const PROGRAMA: Archivo = {
  funciones: [
    { nombre: 'f', llama: [] },
    { nombre: 'main', llama: ['f'] },
  ],
  objetos: [
    objeto({ nombre: 'uno', valor: 'otro' }),
    objeto({ nombre: 'texto', tipo: 'texto', valor: 'otro' }),
    objeto({ nombre: 'suya', almacen: 'hilo', valor: 'otro' }),
    objeto({ nombre: 'p', donde: 'f', parametro: true }),
    objeto({ nombre: 'bloque', donde: 'f', tipo: 'puntero', valor: 'otro' }),
    objeto({ nombre: 'cuenta', donde: 'f', almacen: 'static' }),
    objeto({ nombre: 'local', donde: 'main', valor: 'otro' }),
  ],
};
const coloca = (nombre: string): Paso => ({ tipo: 'colocar', nombre });
const GUION: readonly Paso[] = [
  coloca('uno'),
  coloca('texto'),
  coloca('suya'),
  coloca('local'),
  coloca('main'),
  { tipo: 'proyectar', segmento: 'cabeceras' },
  { tipo: 'proyectar', segmento: 'codigo' },
  { tipo: 'proyectar', segmento: 'constantes' },
  { tipo: 'proyectar', segmento: 'datos' },
  { tipo: 'llamar', funcion: 'main' },
  { tipo: 'llamar', funcion: 'f' },
  { tipo: 'hilo', nombre: 'a' },
  { tipo: 'volver' },
];
const CONFIGURACION: ConfiguracionDeMapa = { archivo: PROGRAMA, compilador: 'gcc', guion: GUION };

function jugar(pasos: number, ...acciones: readonly AccionDeMapa[]): { estado: EstadoDeMapa; texto: string } {
  let estado = iniciar(CONFIGURACION);
  let texto = '';
  const todas = [...Array.from({ length: pasos }, () => ({ tipo: 'avanzar' }) as const), ...acciones];
  for (const accion of todas) {
    const paso = reducir(estado, accion);
    ({ estado } = paso);
    texto = paso.sucesos.map((suceso) => narrar(suceso).texto).join('\n');
  }
  return { estado, texto };
}
const cambia = (nombre: string, cambio: Cambio): AccionDeMapa => ({ tipo: 'cambiar', nombre, cambio });

describe('el recorrido', () => {
  it('cada paso cuenta lo suyo', async () => {
    const lineas = GUION.map((_, lugar) => {
      const antes = jugar(lugar).estado;
      return `${describir({ tipo: 'avanzar' }, antes)}\n   ${jugar(lugar + 1).texto}`;
    });
    await expect(`${lineas.join('\n')}\n`).toMatchFileSnapshot('_pruebas/pasos.txt');
  });

  it('las piezas a mitad de camino y al final', async () => {
    const { motor } = mesaDeMapa;
    const lineas = [4, 12, 13].flatMap((pasos) => [
      `== paso ${pasos}`,
      ...leerPiezas(motor, jugar(pasos).estado),
    ]);
    await expect(`${lineas.join('\n')}\n`).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('un marco va debajo del de quien llama, con sitio para el retorno y el `%rbp`', () => {
    const { marcos, bloques } = jugar(11).estado;
    expect(marcos.map(({ funcion, base, reserva, numero }) => [numero, funcion, base, reserva])).toEqual([
      [1, 'main', 0, 16],
      [2, 'f', -32, 32],
    ]);
    expect(bloques).toEqual([{ numero: 1, puntero: 'bloque', marco: 2, bytes: 64 }]);
    expect(jugar(13).estado.marcos.map(({ funcion }) => funcion)).toEqual(['main']);
    expect(jugar(13).estado.bloques).toEqual(bloques);
  });

  it('al acabar no queda nada por hacer, y lo dice', () => {
    const { estado } = jugar(GUION.length);
    expect(siguiente(estado)).toBeNull();
    expect(siguiente(jugar(GUION.length - 1).estado)).toEqual({ tipo: 'avanzar' });
    const { estado: igual, sucesos } = reducir(estado, { tipo: 'avanzar' });
    expect(igual).toBe(estado);
    expect(sucesos.map((suceso) => narrar(suceso).texto)).toEqual(['Ya está todo en su sitio.']);
    expect(describir({ tipo: 'avanzar' }, estado)).toBe('Ya está todo en su sitio');
  });
});

describe('cambiar una declaración', () => {
  it('rehace todo hasta el mismo punto', () => {
    const antes = jugar(11).estado;
    const { estado, texto } = jugar(11, cambia('bloque', { que: 'valor', valor: 'cero' }));
    expect(estado.hechos).toBe(antes.hechos);
    // Sin `malloc`, `f` ya no llama a nada de fuera y GCC no tiene que redondear su marco a 16.
    expect(estado.marcos).toEqual(
      antes.marcos.map((marco) => (marco.funcion === 'f' ? { ...marco, reserva: 24 } : marco)),
    );
    expect(estado.bloques).toEqual([]);
    expect(texto).toBe(
      'Ahora dice `char *bloque = NULL;`. Sigue en la pila. `bloque` no tiene sitio en el ejecutable: lo tendrá en la pila cada vez que se llame a `f`.',
    );
  });

  it.each<[string, Cambio, string]>([
    ['uno', { que: 'constante', constante: true }, 'rodata'],
    ['uno', { que: 'almacen', almacen: 'hilo' }, 'tdata'],
    ['uno', { que: 'valor', valor: 'cero' }, 'bss'],
    ['uno', { que: 'cuantos', cuantos: 3 }, 'data'],
    ['suya', { que: 'almacen', almacen: null }, 'data'],
    ['texto', { que: 'constante', constante: true }, 'data-rel-ro'],
  ])('%s con %j va a %s', (nombre, cambio, seccion) => {
    const { estado } = jugar(4, cambia(nombre, cambio));
    expect(examinar(estado, `objeto/${nombre}`)?.padre).toBe(`seccion/${seccion}`);
  });

  it('se puede meter en una función y volver a sacar, y con el tamaño igual', () => {
    const { estado } = jugar(10, cambia('uno', { que: 'donde', donde: 'main' }));
    expect(examinar(estado, 'objeto/uno')).toBeNull();
    expect(examinar(estado, 'marco/1/uno')?.valor).toBe('`-4(%rbp)`');
    const vuelto = reducir(estado, cambia('uno', { que: 'donde', donde: FUERA })).estado;
    expect(vuelto).toEqual(jugar(10).estado);
    const largo = jugar(4, cambia('uno', { que: 'cuantos', cuantos: 3 })).estado;
    expect(reducir(largo, cambia('uno', { que: 'cuantos', cuantos: null })).estado).toEqual(jugar(4).estado);
    const conHilo = jugar(
      4,
      cambia('uno', { que: 'cuantos', cuantos: 3 }),
      cambia('uno', { que: 'almacen', almacen: 'hilo' }),
    );
    expect(conHilo.estado.archivo.objetos[0]).toEqual(
      objeto({ nombre: 'uno', valor: 'otro', cuantos: 3, almacen: 'hilo' }),
    );
    expect(
      reducir(conHilo.estado, cambia('uno', { que: 'cuantos', cuantos: 4 })).estado.archivo.objetos[0],
    ).toEqual(objeto({ nombre: 'uno', valor: 'otro', cuantos: 4, almacen: 'hilo' }));
  });

  it('lo que ningún paso coloca está en su sección desde el principio, y una local cae en ella al hacerla `static`', () => {
    const { estado } = jugar(0);
    expect(estado.colocados).toEqual(['f', 'cuenta']);
    expect(examinar(estado, 'objeto/cuenta')?.padre).toBe('seccion/bss');
    expect(examinar(estado, 'objeto/bloque')).toBeNull();
    const quieta = jugar(
      0,
      cambia('bloque', { que: 'valor', valor: 'ninguno' }),
      cambia('bloque', { que: 'almacen', almacen: 'static' }),
    );
    expect(quieta.texto).toContain('Pasa de la pila a `.bss`.');
    expect(examinar(quieta.estado, 'objeto/bloque')?.padre).toBe('seccion/bss');
    expect(examinar(quieta.estado, 'seccion/bss')?.partes).toEqual(['objeto/bloque', 'objeto/cuenta']);
  });

  it.each<[string, Cambio, string]>([
    ['nadie', { que: 'constante', constante: true }, 'En este archivo no se declara ningún `nadie`'],
    ['uno', { que: 'constante', constante: false }, '`uno` ya está así'],
    ['uno', { que: 'donde', donde: 'g' }, 'En este archivo no hay ninguna función `g`'],
    ['uno', { que: 'donde', donde: FUERA }, '`uno` ya está así'],
    ['p', { que: 'almacen', almacen: 'static' }, 'Un parámetro no puede ser `static` ni `_Thread_local`'],
  ])('dice por qué no: %s con %j', (nombre, cambio, porque) => {
    const { estado } = jugar(4);
    const accion = cambia(nombre, cambio);
    const { estado: igual, sucesos } = reducir(estado, accion);
    expect(igual).toBe(estado);
    expect(sucesos.map((suceso) => narrar(suceso).texto)).toEqual([`${porque}.`]);
    expect(describir(accion, estado)).toBe(porque);
  });

  it('antes de hacerlo, dice cómo quedará escrita', () => {
    expect(describir(cambia('uno', { que: 'constante', constante: true }), jugar(0).estado)).toBe(
      'Escribir `const int uno = 1`',
    );
  });
});

describe('lo que siempre se cumple', () => {
  const bueno = jugar(11).estado;
  const [enOrden, seguidos, colocado, segmentos] = invariantes;
  const conMarco = (cambio: Partial<EstadoDeMapa['marcos'][number]>): EstadoDeMapa => ({
    ...bueno,
    marcos: bueno.marcos.map((marco, lugar) => (lugar === 1 ? { ...marco, ...cambio } : marco)),
  });

  it('en un estado bueno, todo', () => {
    expect(invariantes.map(({ seCumple }) => seCumple(bueno))).toEqual([true, true, true, true]);
  });

  it('al final no puede faltar nada en el ejecutable, y a medias sí', () => {
    const final = jugar(GUION.length).estado;
    expect(colocado?.seCumple(final)).toBe(true);
    expect(colocado?.seCumple({ ...bueno, colocados: [] })).toBe(true);
    for (const falta of ['uno', 'f']) {
      const colocados = final.colocados.filter((nombre) => nombre !== falta);
      expect(colocado?.seCumple({ ...final, colocados })).toBe(false);
    }
  });

  it.each([
    [
      'dos que se pisan',
      [
        { nombre: 'p', desde: -20, bytes: 4 },
        { nombre: 'bloque', desde: -24, bytes: 8 },
      ],
    ],
    ['uno desalineado', [{ nombre: 'p', desde: -21, bytes: 4 }]],
    ['uno que se sale por abajo', [{ nombre: 'p', desde: -36, bytes: 4 }]],
    ['uno que se sale por arriba', [{ nombre: 'bloque', desde: 0, bytes: 8 }]],
    ['uno con otro tamaño', [{ nombre: 'p', desde: -20, bytes: 2 }]],
    ['uno que no se ha declarado', [{ nombre: 'nadie', desde: -20, bytes: 4 }]],
  ])('un marco con %s no vale', (_, objetos) => {
    expect(enOrden?.seCumple(conMarco({ objetos }))).toBe(false);
  });

  it('justo en el borde sí vale', () => {
    expect(
      enOrden?.seCumple(
        conMarco({
          objetos: [
            { nombre: 'p', desde: -32, bytes: 4 },
            { nombre: 'bloque', desde: -8, bytes: 8 },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('un marco separado o encima del anterior no vale, ni un primero que no empiece en cero', () => {
    expect(seguidos?.seCumple(conMarco({ base: -48 }))).toBe(false);
    expect(seguidos?.seCumple(conMarco({ base: -16 }))).toBe(false);
    const [primero] = bueno.marcos;
    const corrido = primero === undefined ? [] : [{ ...primero, base: -16 }];
    expect(seguidos?.seCumple({ ...bueno, marcos: corrido })).toBe(false);
  });

  it('los segmentos no se saltan ni se desordenan', () => {
    expect(segmentos?.seCumple({ ...bueno, proyectados: ['cabeceras', 'constantes'] })).toBe(false);
    expect(segmentos?.seCumple({ ...bueno, proyectados: ['codigo', 'cabeceras'] })).toBe(false);
    expect(segmentos?.seCumple({ ...bueno, proyectados: [] })).toBe(true);
  });
});

describe('las escenas', () => {
  const alFinal = (configuracion: ConfiguracionDeMapa): EstadoDeMapa =>
    configuracion.guion.reduce(
      (estado) => reducir(estado, { tipo: 'avanzar' }).estado,
      iniciar(configuracion),
    );

  it('dan todos sus pasos y ninguno sobra', () => {
    for (const { id, configuracion, horizonte } of escenariosDeMapa) {
      // En la libre sobran pasos, para que quepa lo que haga el lector por su cuenta.
      const holgura = id === 'libre' ? 26 : 0;
      expect([id, configuracion.guion.length + holgura]).toEqual([id, horizonte]);
    }
  });

  it('un mebibyte de ceros no ocupa nada en el archivo, y un solo 1 lo hace entrar entero', () => {
    const { configuracion, comparar } = escenariosDeMapa.find(({ id }) => id === 'los-ceros-no-ocupan') ?? {};
    const medidas = [configuracion, comparar?.configuracion].map((una) =>
      una === undefined ? -1 : bytesEnElArchivo(alFinal(una)),
    );
    expect(medidas).toEqual([0, 2 ** 20]);
  });
});
