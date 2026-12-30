import { describe, expect, it } from 'vitest';
import type { DatoEnMemoria } from './evidencia.ts';
import { compararInstantes, componerInstantes, funcionLegible, tipoLegible } from './observacion.ts';
import type {
  BloqueObservado,
  DatoObservado,
  InstanteObservado,
  MarcoObservado,
  Observacion,
  RegionObservada,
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
  texto: false,
  estado: 'vivo',
  ...cambios,
});
const variable = (cambios: Partial<VariableObservada> = {}): VariableObservada => ({
  ...dato(),
  linea: 4,
  nacida: true,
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

const marco = (cambios: Partial<MarcoObservado> = {}): MarcoObservado => ({
  numero: 1,
  funcion: 'main',
  archivo: 'uno.c',
  linea: 5,
  inicio: PILA - 48,
  fin: PILA,
  guardados: [],
  datos: [],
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
      pila: [marco({ fin: base, inicio: base - 48, datos })],
    },
  ],
  regiones: [],
  bloques: [],
  devuelto: null,
  salida: '',
  ...resto,
});
const observar = (...instantes: InstanteObservado[]): Observacion => ({
  instantes,
  zonas: [
    [MONTON - 0x2a0, MONTON + 0x20000],
    [PILA - 0x20000, PILA + 0x1000],
  ],
  monton: [MONTON - 0x2a0, MONTON + 0x20000],
});
const bloque = (cambios: Partial<BloqueObservado> = {}): BloqueObservado => ({
  numero: 1,
  direccion: MONTON,
  bytes: 16,
  estado: 'reservado',
  contenido: null,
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
          bloques: [
            bloque({
              contenido: dato({
                nombre: '',
                tipo: 'struct nodo',
                direccion: MONTON,
                bytes: 16,
                partes: [dato({ nombre: 'valor', direccion: MONTON })],
              }),
            }),
          ],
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
    const [nodo] = primero?.dinamica[0]?.contenido ?? [];
    expect(nodo).toMatchObject({ id: 'bloque-1/0', nombre: 'bloque 1', tipo: 'struct nodo' });
    expect(nodo?.partes[0]).toMatchObject({ id: 'bloque-1/0.valor', desplazamiento: 0 });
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

  it('dos variables estáticas que se llaman igual en dos archivos no comparten identificador', () => {
    const estatica = (direccion: number) => ({
      ...dato({ nombre: 'OPERACIONES', direccion, bytes: 24 }),
      funcion: null,
      constante: false,
    });
    const regiones: readonly RegionObservada[] = [
      { seccion: '.data', hilo: null, inicio: 100, datos: [estatica(100), estatica(132)] },
      { seccion: '.bss', hilo: null, inicio: 200, datos: [estatica(200)] },
    ];
    const [primero] = componer(observar(instante([puntero(132, 24)], { regiones })));
    expect(primero?.regiones.flatMap(({ datos }) => datos.map(({ id }) => id))).toEqual([
      'global/OPERACIONES',
      'global/OPERACIONES#2',
      'global/OPERACIONES#3',
    ]);
    expect(primero?.hilos[0].pila[0]?.datos[0]?.apuntaA).toBe('global/OPERACIONES#2');
  });
});

describe('dónde está cada cosa', () => {
  it('en la pila se cuenta desde el byte que sigue al marco más antiguo, así que es negativo', () => {
    const [primero] = componer(
      observar({
        ...instante([]),
        hilos: [
          {
            ...instante([]).hilos[0],
            archivo: 'dos.c',
            pila: [
              marco({ datos: [variable({ direccion: PILA - 20 })] }),
              marco({
                numero: 2,
                funcion: 'sumar',
                archivo: 'dos.c',
                inicio: PILA - 96,
                fin: PILA - 48,
                guardados: [
                  { registro: 'rip', direccion: PILA - 56 },
                  { registro: 'rbp', direccion: PILA - 64 },
                ],
                datos: [variable({ direccion: PILA - 72 })],
              }),
            ],
          },
        ],
      }),
    );
    const [main, sumar] = primero?.hilos[0].pila ?? [];
    expect(main).toMatchObject({ archivo: 'uno.c', tramo: { desde: -48, hasta: 0 }, guardados: [] });
    expect(main?.datos[0]?.desplazamiento).toBe(-20);
    expect(sumar).toMatchObject({ id: 'marco-2', tramo: { desde: -96, hasta: -48 } });
    expect(sumar).not.toHaveProperty('archivo');
    expect(sumar?.datos[0]?.desplazamiento).toBe(-72);
    expect(sumar?.guardados).toEqual([
      { registro: 'rbp', desplazamiento: -64, bytes: 8 },
      { registro: 'rip', desplazamiento: -56, bytes: 8 },
    ]);
  });

  it('de un bloque se dice a qué distancia está del principio del montón, si está en él', () => {
    const [primero] = componer(
      observar(instante([], { bloques: [bloque(), bloque({ numero: 2, direccion: PILA - 0x10000 })] })),
    );
    expect(primero?.dinamica[0]?.desplazamiento).toBe(0x2a0);
    expect(primero?.dinamica[1]).not.toHaveProperty('desplazamiento');
  });

  it('de un dato que no está en su marco no se dice dónde está', () => {
    const [x] = datosDeMain(observar(instante([variable({ direccion: null, contenido: null })])));
    expect(x).toMatchObject({ desplazamiento: null, representacion: null, valor: '7' });
  });
});

describe('lo que devuelve una función', () => {
  const devolver = (cambios: Partial<DatoObservado>) =>
    componer(
      observar(
        instante([], {
          bloques: [bloque()],
          devuelto: { marco: 3, dato: dato({ direccion: null, contenido: null, ...cambios }) },
        }),
      ),
    )[0];

  it('va con el marco que acaba de desaparecer', () => {
    expect(devolver({})?.devuelto).toEqual({ marco: 'marco-3', valor: '7', apuntaA: null });
  });

  it('si es una dirección, dice de qué', () => {
    const puntero = { a: MONTON, bytes: 16, funcion: null, dentro: true };
    expect(devolver({ valor: '', puntero })?.devuelto).toEqual({
      marco: 'marco-3',
      valor: '‹A›',
      apuntaA: 'bloque-1',
    });
  });

  it('no aparece si no hay nada que enseñar', () => {
    expect(devolver({ valor: '' })).not.toHaveProperty('devuelto');
    expect(componer(observar(instante([])))[0]).not.toHaveProperty('devuelto');
  });
});

describe('un array de char es un texto', () => {
  const saludo = (contenido: string) =>
    variable({ nombre: 'saludo', tipo: 'char [6]', bytes: 6, valor: '', contenido, texto: true });

  it('se enseña entre comillas hasta su cero, con los bytes que nadie ha escrito marcados', () => {
    const [texto] = datosDeMain(
      observar(instante([saludo('c3b1610000ff')])),
      observar(instante([saludo('c3b16100c1c1')])),
    );
    expect(texto).toMatchObject({
      valor: '"ña"',
      representacion: 'c3b16100____',
      estado: 'vivo',
      partes: [],
    });
  });

  it('sin su cero, llega hasta donde se haya escrito', () => {
    const [texto] = datosDeMain(
      observar(instante([saludo('686f00000000')])),
      observar(instante([saludo('686fc1c1c1c1')])),
    );
    expect(texto).toMatchObject({ valor: '"ho"', representacion: '686f________' });
  });

  it.each([
    ['letras de uno, dos, tres y cuatro bytes', '61c3b1e282acf09f8eb500', 'añ€🎵'],
    ['una letra cortada por la mitad', '61c300', 'a\uFFFD'],
    ['una letra cortada con otra detrás', 'e2826100', '\uFFFD\uFFFDa'],
    ['bytes que no son UTF-8', '61ff80c0af6200', 'a\uFFFD\uFFFD\uFFFD\uFFFDb'],
  ])('%s', (_caso, contenido, esperado) => {
    const bytes = contenido.length / 2;
    const [texto] = datosDeMain(
      observar(instante([variable({ tipo: 'char [n]', bytes, valor: '', contenido, texto: true })])),
    );
    expect(texto?.valor).toBe(JSON.stringify(esperado));
  });

  it('está sin inicializar si nadie ha escrito ningún byte', () => {
    const [texto] = datosDeMain(
      observar(instante([saludo('686f6c610000')])),
      observar(instante([saludo('c1c1c1c1c1c1')])),
    );
    expect(texto).toMatchObject({ valor: '', representacion: null, estado: 'sin-inicializar' });
  });

  it('un puntero a la mitad dice a qué letra', () => {
    const p = datosDeMain(
      observar(instante([saludo('686f6c610000'), puntero(PILA - 2, 1), puntero(PILA - 4, 1)])),
    );
    expect(p[1]?.apuntaA).toBe('marco-1/saludo:4[2]');
    expect(p[2]?.apuntaA).toBe('marco-1/saludo:4');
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
    // Si el segundo también se libera, el puntero se queda en él: no vuelve al que hubo antes.
    expect(destino([liberado, bloque({ numero: 2, estado: 'liberado' })])).toBe('bloque-2');
  });

  it('entre dos bloques liberados manda el último, aunque el primero fuera más grande', () => {
    const bloques = [
      bloque({ bytes: 64, estado: 'liberado' }),
      bloque({ numero: 2, bytes: 16, estado: 'liberado' }),
    ];
    const destino = (a: number) =>
      componer(observar(instante([puntero(a, 64)], { bloques })))[0]?.hilos[0].pila[0]?.datos[0]?.apuntaA;
    expect(destino(MONTON)).toBe('bloque-2');
    // Donde el segundo ya no llega, solo estuvo el primero.
    expect(destino(MONTON + 32)).toBe('bloque-1');
  });

  it('una variable que aún no ha nacido no es el destino de nadie, aunque su sitio sea el mismo', () => {
    const futura = variable({ nombre: 'y', linea: 9, nacida: false, estado: 'sin-inicializar' });
    const p = datosDeMain(observar(instante([futura, variable(), puntero(PILA - 4, 4)])))[2];
    expect(p?.apuntaA).toBe('marco-1/x:4');
  });

  it('un puntero a la clase base señala el objeto y no su tabla virtual, aunque midan lo mismo', () => {
    const tabla = dato({ nombre: '_vptr.Animal', tipo: 'vtable *', direccion: MONTON, bytes: 8 });
    const perro = dato({ nombre: '', tipo: 'Perro', direccion: MONTON, bytes: 16, partes: [tabla] });
    const [p] = datosDeMain(
      observar(instante([puntero(MONTON, 8)], { bloques: [bloque({ contenido: perro })] })),
    );
    expect(p?.apuntaA).toBe('bloque-1');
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

  it.each([
    ['doble(int)', 'doble'],
    ['vtable for Caja<int, std::allocator<int> >', 'vtable for Caja<int>'],
  ])('un puntero a %s se lee %s', (funcion, esperado) => {
    const a = 0x5555_5555_5149;
    const [p] = datosDeMain(
      observar(instante([puntero(a, 1, { puntero: { a, bytes: 1, funcion, dentro: true } })])),
    );
    expect(p?.valor).toBe(esperado);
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

  it('los bytes se enseñan dato a dato: ni los de un conjunto ni los de una dirección', () => {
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

  it('lo es un dato que conserva el relleno en la segunda pasada, y no se enseña lo que hubiera ahí', () => {
    const [x] = datosDeMain(
      observar(instante([variable({ valor: '32767', contenido: 'ff7f0000' })])),
      observar(instante([variable({ valor: '-1044266559', contenido: BASURA })])),
    );
    expect(x).toMatchObject({ estado: 'sin-inicializar', valor: '', representacion: null });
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
    expect(p).toMatchObject({ estado: 'sin-inicializar', valor: '', apuntaA: null, representacion: null });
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

  it('los campos de un objeto sin escribir son los de la segunda pasada, y no los que sugiere la basura', () => {
    // Un std::string enseña su búfer o su capacidad según lo que valga su puntero.
    const cadena = (base: number, contenido: string, segundo: string, bytes: number): VariableObservada =>
      variable({
        nombre: 'nombre',
        tipo: 'std::string',
        direccion: base,
        bytes: 32,
        valor: '"basura"',
        contenido: null,
        partes: [
          dato({ nombre: '_M_p', direccion: base, bytes: 8, contenido: contenido.repeat(8) }),
          dato({ nombre: segundo, direccion: base + 16, bytes, contenido: contenido.repeat(bytes) }),
        ],
      });
    const otra = 0x7ffc_0000_1000;
    const vista = observar(instante([cadena(PILA - 48, '41', '_M_local_buf', 16)]));
    const rellena = observar(instante([cadena(otra - 48, 'c1', '_M_capacity', 8)], {}, otra));
    const [nombre] = datosDeMain(vista, rellena);
    expect(nombre).toMatchObject({ estado: 'sin-inicializar', valor: '', desplazamiento: -48 });
    expect(nombre?.partes).toMatchObject([
      { id: 'marco-1/nombre:4._M_p', desplazamiento: -48, estado: 'sin-inicializar', valor: '' },
      { id: 'marco-1/nombre:4._M_capacity', desplazamiento: -32, bytes: 8, estado: 'sin-inicializar' },
    ]);
    expect(compararInstantes(componer(vista, rellena), componer(rellena))).toBeNull();

    // Si alguien ha escrito en él, manda lo que se ve en la primera.
    const escrita = observar(instante([cadena(otra - 48, '41', '_M_capacity', 8)], {}, otra));
    expect(datosDeMain(vista, escrita)[0]?.partes[1]?.nombre).toBe('_M_local_buf');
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
    ['std::_Sp_counted_base<(__gnu_cxx::_Lock_policy)2> *', 'std::_Sp_counted_base *'],
    ['std::__shared_ptr<Perro, (__gnu_cxx::_Lock_policy)2>', 'std::__shared_ptr<Perro>'],
    [
      'std::_Sp_counted_ptr_inplace<Perro, std::allocator<void>, (__gnu_cxx::_Lock_policy)2>',
      'std::_Sp_counted_ptr_inplace<Perro>',
    ],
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

describe('los nombres de las funciones se pueden leer', () => {
  it.each([
    ['main', 'main'],
    ['main()', 'main'],
    ['Pista::cuantas() const', 'Pista::cuantas'],
    ['Pista::Pista(std::string, int)', 'Pista::Pista'],
    ['Pista::Pista(Pista&&)', 'Pista::Pista'],
    ['doble<int>(int)', 'doble<int>'],
    ['Pila<std::vector<int, std::allocator<int> > >::poner(int)', 'Pila<std::vector<int>>::poner'],
    ['Suma::operator()(int) const', 'Suma::operator()'],
    ['operator<<(std::ostream&, Pista const&)', 'operator<<'],
    ['main()::<lambda(int)>::operator()(int) const', 'lambda de main'],
    ['Pista::afinar(int)::{lambda()#1}::operator()() const', 'lambda de Pista::afinar'],
    ['(anonymous namespace)::ayuda(int)', '(anonymous namespace)::ayuda'],
    ['aplicar<main()::<lambda(int)> >(main()::<lambda(int)>, int)', 'aplicar<lambda de main>'],
  ])('%s se escribe %s', (deGdb, esperado) => {
    expect(funcionLegible(deGdb)).toBe(esperado);
  });
});
