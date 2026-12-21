import { describe, expect, it } from 'vitest';
import type { DatoEnMemoria } from './evidencia.ts';
import { compararInstantes, componerInstantes, tipoLegible } from './observacion.ts';
import type {
  BloqueObservado,
  DatoObservado,
  InstanteObservado,
  Observacion,
  VariableObservada,
} from './observacion.ts';

const PILA = 0x7fff_ffff_e000;
const MONTON = 0x5555_5555_a2a0;
const maquina = { carpeta: '/tmp/ejemplo', casas: ['/home/usuario'], usuario: 'ana', nombre: 'portatil' };

const dato = (cambios: Partial<DatoObservado> = {}): DatoObservado => ({
  nombre: 'x',
  tipo: 'int',
  direccion: PILA - 4,
  bytes: 4,
  valor: '7',
  contenido: '07000000',
  partes: [],
  puntero: null,
  estado: 'vivo',
  ...cambios,
});
const variable = (cambios: Partial<VariableObservada> = {}): VariableObservada => ({
  ...dato(),
  linea: 4,
  ...cambios,
});
const puntero = (a: number, bytes: number, cambios: Partial<VariableObservada> = {}): VariableObservada =>
  variable({
    nombre: 'p',
    tipo: 'int *',
    direccion: PILA - 16,
    bytes: 8,
    valor: '',
    contenido: 'fcdfffffff7f0000',
    puntero: { a, bytes, funcion: null, dentro: a !== 0 },
    ...cambios,
  });

const instante = (
  datos: readonly VariableObservada[],
  resto: Partial<InstanteObservado> = {},
  base = PILA,
): InstanteObservado => ({
  hilos: [
    {
      numero: 1,
      nombre: 'principal',
      archivo: 'uno.c',
      linea: 5,
      pila: [{ numero: 1, funcion: 'main', linea: 5, base, datos }],
    },
  ],
  regiones: [],
  bloques: [],
  salida: '',
  ...resto,
});
const observar = (...instantes: InstanteObservado[]): Observacion => ({
  instantes,
  zonas: [
    [MONTON - 0x2a0, MONTON + 0x20000],
    [PILA - 0x20000, PILA + 0x1000],
  ],
});
const bloque = (cambios: Partial<BloqueObservado> = {}): BloqueObservado => ({
  numero: 1,
  direccion: MONTON,
  bytes: 16,
  estado: 'reservado',
  contenido: [],
  ...cambios,
});

const componer = (vista: Observacion, rellena: Observacion = vista) =>
  componerInstantes(vista, rellena, maquina);
const datosDeMain = (vista: Observacion, rellena: Observacion = vista): readonly DatoEnMemoria[] =>
  componer(vista, rellena)[0]?.hilos[0]?.pila[0]?.datos ?? [];

describe('cada cosa recibe un nombre que dura toda la grabación', () => {
  it('una variable se llama por su marco, su nombre y la línea en que se declara', () => {
    const [uno, otro] = datosDeMain(
      observar(instante([variable({ linea: 4 }), variable({ linea: 7, direccion: PILA - 8 })])),
    );
    expect(uno?.id).toBe('marco-1/x:4');
    expect(otro?.id).toBe('marco-1/x:7');
  });

  it('dos variables con el mismo nombre en la misma línea no comparten identificador', () => {
    const datos = datosDeMain(observar(instante([variable(), variable({ direccion: PILA - 8 })])));
    expect(datos.map(({ id }) => id)).toEqual(['marco-1/x:4', 'marco-1/x:4#2']);
  });

  it('un campo se separa con un punto y un elemento va con su corchete', () => {
    const [caja] = datosDeMain(
      observar(
        instante([
          variable({
            nombre: 'caja',
            tipo: 'struct caja',
            valor: '',
            partes: [
              dato({
                nombre: 'notas',
                partes: [dato({ nombre: '[0]' }), dato({ nombre: '[1]', direccion: PILA })],
              }),
            ],
          }),
        ]),
      ),
    );
    expect(caja?.partes[0]?.id).toBe('marco-1/caja:4.notas');
    expect(caja?.partes[0]?.partes.map(({ id }) => id)).toEqual([
      'marco-1/caja:4.notas[0]',
      'marco-1/caja:4.notas[1]',
    ]);
  });

  it('hilos, marcos, regiones y bloques llevan su número o su nombre', () => {
    const [primero] = componer(
      observar(
        instante([], {
          regiones: [
            {
              seccion: '.bss',
              hilo: null,
              inicio: 100,
              datos: [
                { ...dato({ nombre: 'contador', direccion: 108 }), funcion: 'siguiente', constante: false },
                { ...dato({ nombre: 'total', direccion: 104 }), funcion: null, constante: false },
              ],
            },
          ],
          bloques: [bloque({ contenido: [dato({ nombre: 'valor', direccion: MONTON })] })],
        }),
      ),
    );
    expect(primero?.hilos[0]).toMatchObject({
      id: 'hilo-1',
      nombre: 'principal',
      archivo: 'uno.c',
      linea: 5,
    });
    expect(primero?.hilos[0].pila[0]).toMatchObject({ id: 'marco-1', funcion: 'main', linea: 5 });
    expect(primero?.regiones[0]).toMatchObject({
      id: 'region-bss',
      nombre: '.bss',
      queGuarda: 'Variables globales y estáticas que empiezan a cero',
    });
    expect(primero?.regiones[0]?.datos.map(({ id, desplazamiento }) => [id, desplazamiento])).toEqual([
      ['global/siguiente.contador', 8],
      ['global/total', 4],
    ]);
    expect(primero?.dinamica[0]).toMatchObject({ id: 'bloque-1', bytes: 16, estado: 'reservado' });
    expect(primero?.dinamica[0]?.contenido[0]).toMatchObject({ id: 'bloque-1.valor', desplazamiento: 0 });
  });

  it('las variables propias de un hilo van en una región suya', () => {
    const [primero] = componer(
      observar(
        instante([], {
          regiones: [
            {
              seccion: '.tdata',
              hilo: 2,
              inicio: 200,
              datos: [{ ...dato({ nombre: 'intentos', direccion: 196 }), funcion: null, constante: false }],
            },
          ],
        }),
      ),
    );
    expect(primero?.regiones[0]).toMatchObject({
      id: 'region-hilo-2',
      nombre: 'hilo 2',
      queGuarda: 'Variables propias de este hilo, declaradas con thread_local',
    });
    expect(primero?.regiones[0]?.datos[0]).toMatchObject({ id: 'hilo-2/intentos', desplazamiento: -4 });
  });
});

describe('dónde está cada dato', () => {
  it('el desplazamiento se cuenta desde la base del marco', () => {
    const [x] = datosDeMain(observar(instante([variable({ direccion: PILA - 20 })])));
    expect(x?.desplazamiento).toBe(-20);
  });

  it('un dato que no está en memoria queda en cero', () => {
    const [x] = datosDeMain(observar(instante([variable({ direccion: null, contenido: null })])));
    expect(x).toMatchObject({ desplazamiento: 0, representacion: null, valor: '7' });
  });
});

describe('a qué apunta cada puntero', () => {
  const caja = variable({
    nombre: 'caja',
    tipo: 'struct caja',
    direccion: PILA - 32,
    bytes: 8,
    valor: '',
    partes: [dato({ nombre: 'ancho', direccion: PILA - 32 }), dato({ nombre: 'alto', direccion: PILA - 28 })],
  });

  it('nulo no apunta a nada y se escribe NULL', () => {
    const [p] = datosDeMain(observar(instante([puntero(0, 4)])));
    expect(p).toMatchObject({ valor: 'NULL', apuntaA: null, representacion: null });
  });

  it('si varias piezas empiezan ahí, elige la que tiene el tamaño de lo apuntado', () => {
    const aEntero = datosDeMain(observar(instante([caja, puntero(PILA - 32, 4)])))[1];
    const aCaja = datosDeMain(observar(instante([caja, puntero(PILA - 32, 8)])))[1];
    expect(aEntero?.apuntaA).toBe('marco-1/caja:4.ancho');
    expect(aCaja?.apuntaA).toBe('marco-1/caja:4');
  });

  it('un puntero sin tipo señala la pieza más grande que empieza ahí', () => {
    const p = datosDeMain(observar(instante([caja, puntero(PILA - 32, 0)])))[1];
    expect(p?.apuntaA).toBe('marco-1/caja:4');
  });

  it('si apunta a la mitad de algo, señala lo más pequeño que lo contiene', () => {
    const p = datosDeMain(observar(instante([caja, puntero(PILA - 30, 1)])))[1];
    expect(p?.apuntaA).toBe('marco-1/caja:4.ancho');
  });

  it('justo después del final ya no es la pieza', () => {
    const p = datosDeMain(observar(instante([caja, puntero(PILA - 24, 4)])))[1];
    expect(p).toMatchObject({ apuntaA: null, valor: '‹A›' });
  });

  it('un bloque liberado sigue siendo el destino mientras nadie reutilice su dirección', () => {
    const liberado = bloque({ estado: 'liberado' });
    const nuevo = bloque({ numero: 2 });
    const destino = (bloques: readonly BloqueObservado[]) =>
      componer(observar(instante([puntero(MONTON, 16)], { bloques })))[0]?.hilos[0].pila[0]?.datos[0]
        ?.apuntaA;
    expect(destino([liberado])).toBe('bloque-1');
    expect(destino([liberado, nuevo])).toBe('bloque-2');
  });

  it('un puntero a una función dice cuál es', () => {
    const [p] = datosDeMain(
      observar(
        instante([
          puntero(0x5555_5555_5149, 1, {
            puntero: { a: 0x5555_5555_5149, bytes: 1, funcion: 'menor', dentro: true },
          }),
        ]),
      ),
    );
    expect(p).toMatchObject({ valor: 'menor', apuntaA: null });
  });

  it('un valor que no es una dirección del programa se escribe tal cual', () => {
    const [p] = datosDeMain(
      observar(
        instante([puntero(0xdead, 4, { puntero: { a: 0xdead, bytes: 4, funcion: null, dentro: false } })]),
      ),
    );
    expect(p).toMatchObject({ valor: '0xdead', apuntaA: null });
  });
});

describe('las direcciones reciben una letra', () => {
  it('la misma para la misma dirección en toda la grabación, por orden de aparición', () => {
    const uno = instante([puntero(PILA - 100, 4, { nombre: 'p' }), puntero(PILA - 200, 4, { nombre: 'q' })]);
    const otro = instante([puntero(PILA - 200, 4, { nombre: 'p' })]);
    const [primero, segundo] = componer(observar(uno, otro));
    expect(primero?.hilos[0].pila[0]?.datos.map(({ valor }) => valor)).toEqual(['‹A›', '‹B›']);
    expect(segundo?.hilos[0].pila[0]?.datos[0]?.valor).toBe('‹B›');
  });

  it('también en lo que escribe el programa, en hexadecimal o en decimal', () => {
    const [primero] = componer(
      observar(
        instante([puntero(PILA - 100, 4)], {
          salida: `p = 0x${(PILA - 100).toString(16)}, otra ${String(PILA - 200)}, 2026 y 0x10\n`,
        }),
      ),
    );
    expect(primero?.salida).toBe('p = ‹A›, otra ‹B›, 2026 y 0x10\n');
  });

  it('un texto constante se nombra con la letra de su dirección', () => {
    const [primero] = componer(
      observar(
        instante([puntero(MONTON + 8, 1)], {
          regiones: [
            {
              seccion: '.rodata',
              hilo: null,
              inicio: MONTON,
              datos: [
                {
                  ...dato({
                    nombre: '"hola"',
                    tipo: 'char [5]',
                    direccion: MONTON + 8,
                    bytes: 5,
                    valor: '"hola"',
                  }),
                  funcion: null,
                  constante: true,
                },
              ],
            },
          ],
        }),
      ),
    );
    expect(primero?.regiones[0]?.datos[0]).toMatchObject({
      id: 'constante/‹A›',
      nombre: '"hola"',
      desplazamiento: 8,
    });
    expect(primero?.hilos[0].pila[0]?.datos[0]?.apuntaA).toBe('constante/‹A›');
  });

  it('un dato que lleva dentro una dirección no enseña sus bytes', () => {
    const [nodo] = datosDeMain(
      observar(
        instante([
          variable({
            nombre: 'nodo',
            valor: '',
            contenido: '0a00',
            partes: [dato(), puntero(PILA - 100, 4)],
          }),
        ]),
      ),
    );
    expect(nodo?.representacion).toBeNull();
    expect(nodo?.partes.map(({ representacion }) => representacion)).toEqual(['07000000', null]);
  });
});

describe('lo que nadie ha escrito todavía está sin inicializar', () => {
  const BASURA = 'c1c1c1c1';

  it('lo es un dato que conserva el relleno en la segunda pasada, y enseña lo que había en la primera', () => {
    const [x] = datosDeMain(
      observar(instante([variable({ valor: '32767', contenido: 'ff7f0000' })])),
      observar(instante([variable({ valor: '-1044266559', contenido: BASURA })])),
    );
    expect(x).toMatchObject({ estado: 'sin-inicializar', valor: '32767', representacion: 'ff7f0000' });
  });

  it('un solo byte escrito ya no es relleno', () => {
    const [x] = datosDeMain(
      observar(instante([variable()])),
      observar(instante([variable({ contenido: 'c1c1c100' })])),
    );
    expect(x?.estado).toBe('vivo');
  });

  it('se mira elemento a elemento, y el conjunto solo lo está si lo están todos', () => {
    const vector = (contenidos: readonly string[]) =>
      variable({
        nombre: 'v',
        valor: '',
        contenido: contenidos.join(''),
        partes: contenidos.map((contenido, indice) => dato({ nombre: `[${String(indice)}]`, contenido })),
      });
    const estados = (contenidos: readonly string[]) => {
      const [v] = datosDeMain(
        observar(instante([vector(['01000000', '00000000'])])),
        observar(instante([vector(contenidos)])),
      );
      return [v?.estado, ...(v?.partes.map(({ estado }) => estado) ?? [])];
    };
    expect(estados(['01000000', BASURA])).toEqual(['vivo', 'vivo', 'sin-inicializar']);
    expect(estados([BASURA, BASURA])).toEqual(['sin-inicializar', 'sin-inicializar', 'sin-inicializar']);
  });

  it('un puntero sin inicializar no señala nada', () => {
    const [p] = datosDeMain(
      observar(instante([puntero(PILA - 100, 4)])),
      observar(instante([puntero(0xc1c1c1c1c1, 4, { contenido: BASURA + BASURA })])),
    );
    expect(p).toMatchObject({ estado: 'sin-inicializar', valor: '‹?›', apuntaA: null, representacion: null });
  });

  it('vale lo que diga el depurador si no pudo rellenar la variable', () => {
    const sinRelleno = observar(instante([variable({ estado: 'sin-inicializar' })]));
    expect(datosDeMain(sinRelleno)[0]?.estado).toBe('sin-inicializar');
  });

  it('lo que dice la línea en la primera pasada cede ante el relleno de la segunda', () => {
    const [x] = datosDeMain(
      observar(instante([variable({ estado: 'sin-inicializar' })])),
      observar(instante([variable({ contenido: '07000000' })])),
    );
    expect(x?.estado).toBe('vivo');
  });

  it('un objeto movido o terminado conserva su estado', () => {
    const vista = observar(
      instante([variable({ estado: 'movido' }), variable({ linea: 5, estado: 'terminado' })]),
    );
    expect(datosDeMain(vista).map(({ estado }) => estado)).toEqual(['movido', 'terminado']);
  });

  it('si las dos pasadas se separan, desde ahí vale lo que dijo la primera', () => {
    const vista = observar(
      instante([variable({ estado: 'sin-inicializar' })]),
      instante([variable({ estado: 'sin-inicializar' })]),
    );
    const conOtraLinea = instante([variable()]);
    const [hilo] = conOtraLinea.hilos;
    const rellena = observar(instante([variable()]), {
      ...conOtraLinea,
      hilos: [{ ...hilo, linea: 9 }],
    });
    const instantes = componer(vista, rellena);
    expect(instantes.map(({ hilos }) => hilos[0].pila[0]?.datos[0]?.estado)).toEqual([
      'vivo',
      'sin-inicializar',
    ]);
  });
});

describe('lo que se guarda se puede publicar', () => {
  it('la salida se limpia de rutas y nombres de la máquina', () => {
    const [primero] = componer(observar(instante([], { salida: '/tmp/ejemplo/datos.txt de ana\n' })));
    expect(primero?.salida).toBe('datos.txt de ‹usuario›\n');
  });

  it('el comentario lo pone después quien lee el manifiesto', () => {
    expect(componer(observar(instante([])))[0]?.comentario).toBeNull();
  });
});

describe('los nombres de los tipos se pueden leer', () => {
  it.each([
    ['struct nodo *', 'struct nodo *'],
    ['std::vector<int, std::allocator<int> >', 'std::vector<int>'],
    ['std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> >', 'std::string'],
    [
      'std::vector<std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> >, std::allocator<std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> > > >',
      'std::vector<std::string>',
    ],
    ['std::unique_ptr<Nodo, std::default_delete<Nodo> >', 'std::unique_ptr<Nodo>'],
    ['Caja<Caja<int> >', 'Caja<Caja<int>>'],
    ['std::map<int, int, std::less<int>, std::allocator<std::pair<int const, int> > >', 'std::map<int, int>'],
  ])('%s se escribe %s', (deGdb, esperado) => {
    expect(tipoLegible(deGdb)).toBe(esperado);
  });
});

describe('comparar las dos pasadas', () => {
  const comparar = (una: Observacion, otra: Observacion) =>
    compararInstantes(componer(una, otra), componer(otra, otra));

  it('no hay nada que decir si solo cambian las direcciones y lo que está sin inicializar', () => {
    const movida = (sitio: number, basura: string) =>
      observar(
        instante(
          [
            puntero(sitio - 100, 4, { direccion: sitio - 16 }),
            variable({
              direccion: sitio - 4,
              valor: basura,
              contenido: basura === '-1' ? 'ffffffff' : 'c1c1c1c1',
            }),
          ],
          {},
          sitio,
        ),
      );
    expect(comparar(movida(PILA, '-1'), movida(PILA - 0x800, '-1044266559'))).toBeNull();
  });

  it('dice en qué instante, en qué línea y qué dato cambia', () => {
    const vale = (valor: string) => observar(instante([]), instante([variable({ valor })]));
    expect(comparar(vale('3'), vale('7'))).toBe(
      'en el instante 2 (uno.c, línea 5), «marco-1/x:4» vale 3 en una ejecución y 7 en la otra',
    );
  });

  it('dice si se separan en el recorrido o en lo que escriben', () => {
    const corta = observar(instante([]));
    const larga = observar(instante([]), instante([]));
    expect(comparar(corta, larga)).toBe('una ejecución tiene 1 instante y la otra, 2');
    const escribe = (salida: string) => observar(instante([], { salida }));
    expect(comparar(escribe('1\n'), escribe('2\n'))).toBe(
      'en el instante 1 (uno.c, línea 5), lo escrito hasta ahí no es lo mismo',
    );
    const enLinea = (linea: number) => {
      const base = instante([]);
      return observar({ ...base, hilos: [{ ...base.hilos[0], linea }] });
    };
    expect(comparar(enLinea(5), enLinea(6))).toBe(
      'en el instante 1, una ejecución está en la línea 5 de uno.c y la otra, en la 6',
    );
  });

  it('avisa si cambia algo que no es el valor de un dato', () => {
    const con = (bytes: number) => observar(instante([], { bloques: [bloque({ bytes })] }));
    expect(comparar(con(16), con(24))).toBe(
      'en el instante 1 (uno.c, línea 5), la memoria no está dispuesta igual',
    );
  });
});
