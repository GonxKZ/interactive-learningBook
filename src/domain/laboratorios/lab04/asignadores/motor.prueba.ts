import { describe, expect, it } from 'vitest';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import { crear, liberar, mayorPeticion, pedir, trozosDe } from './asignadores.ts';
import type { EleccionDeAsignador, EstadoDeAsignador } from './asignadores.ts';
import { escenariosDeAsignadores } from './escenarios.ts';
import { mesaDeAsignadores } from './mesa.ts';
import { medidasDe, motorDeAsignadores, nombreLibre, vivos } from './motor.ts';
import type { AccionDeAsignadores, ConfiguracionDeAsignadores, EstadoDeAsignadores, Orden } from './motor.ts';
import { cubren, medir } from './terreno.ts';
import type { Hecho } from './terreno.ts';

const { iniciar, reducir, narrar, describir, siguiente, invariantes, examinar } = motorDeAsignadores;

const AVANZA: AccionDeAsignadores = { tipo: 'terminar' };
const LISTA: EleccionDeAsignador = { clase: 'lista', politica: 'por-tamanos', fusion: true };

const con = (
  asignador: EleccionDeAsignador,
  ordenes: readonly Orden[] = [],
  resto: Partial<ConfiguracionDeAsignadores> = {},
): ConfiguracionDeAsignadores => ({
  terreno: 1024,
  asignadores: [asignador],
  ordenes,
  detalle: 'peticion',
  ...resto,
});

function jugar(
  configuracion: ConfiguracionDeAsignadores,
  ...acciones: readonly AccionDeAsignadores[]
): { readonly estado: EstadoDeAsignadores; readonly textos: readonly string[] } {
  let estado = iniciar(configuracion);
  let textos: readonly string[] = [];
  for (const accion of acciones) {
    const paso = reducir(estado, accion);
    ({ estado } = paso);
    textos = paso.sucesos.map((suceso) => narrar(suceso).texto);
  }
  return { estado, textos };
}

/** Pide y libera, y devuelve los bloques que quedan como «nombre@posición+bytes». */
function repartir(
  eleccion: EleccionDeAsignador,
  terreno: number,
  ...ordenes: readonly (readonly [string, number] | string)[]
): { readonly mapa: string; readonly hechos: readonly Hecho[]; readonly estado: EstadoDeAsignador } {
  let estado = crear(eleccion, terreno);
  let hechos: readonly Hecho[] = [];
  for (const orden of ordenes) {
    const pasos =
      typeof orden === 'string' ? liberar(estado, orden) : pedir(estado, { id: orden[0], bytes: orden[1] });
    estado = pasos.at(-1)?.estado ?? estado;
    hechos = pasos.map(({ hecho }) => hecho);
  }
  const mapa = trozosDe(estado)
    .flatMap((trozo) => (trozo.clase === 'bloque' ? [`${trozo.id}@${trozo.desde}+${trozo.bytes}`] : []))
    .join(' ');
  return { mapa, hechos, estado };
}

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    const muestras = { 'la-misma-lista-para-los-cinco': 4, 'compilar-un-archivo': 4 };
    await expect(leerMesa(mesaDeAsignadores, muestras)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it.each(['arena', 'pool', 'slab', 'buddy', 'lista', 'glibc'] as const)(
    'también al examinar las piezas de %s',
    async (clase) => {
      const programa: readonly Orden[] = [
        { tipo: 'pedir', id: 'a', bytes: 100 },
        { tipo: 'pedir', id: 'b', bytes: 60, objeto: 'inodo' },
        { tipo: 'pedir', id: 'c', bytes: 30 },
        { tipo: 'pedir', id: 'd', bytes: 60, objeto: 'inodo' },
        { tipo: 'liberar', id: 'b' },
        { tipo: 'pedir', id: 'e', bytes: 300_000 },
        { tipo: 'liberar', id: 'a' },
      ];
      const eleccion = {
        arena: { clase: 'arena' },
        pool: { clase: 'pool', casilla: 112 },
        slab: { clase: 'slab', pagina: 256 },
        buddy: { clase: 'buddy', minimo: 16 },
        lista: LISTA,
        glibc: { clase: 'glibc' },
      } as const;
      const { estado } = jugar(con(eleccion[clase], programa), ...programa.map(() => AVANZA));
      await expect(leerPiezas(motorDeAsignadores, estado)).toMatchFileSnapshot(
        `_pruebas/piezas-${clase}.txt`,
      );
    },
  );

  it('los números que dan los enunciados son los del programa', () => {
    const texto = (id: string): string => {
      const escena = escenariosDeAsignadores.find((una) => una.id === id);
      return `${escena?.invitacion ?? ''} ${escena?.prediccion?.pregunta ?? ''}`;
    };
    const libres = (id: string, pasos: number): readonly number[] => {
      const escena = escenariosDeAsignadores.find((una) => una.id === id);
      let estado = iniciar({ ...(escena?.configuracion ?? con(LISTA)), yaHechas: 0 });
      for (let paso = 0; paso < pasos; paso += 1) ({ estado } = reducir(estado, AVANZA));
      return estado.puestos.flatMap(({ asignador }) =>
        trozosDe(asignador).flatMap((trozo) => (trozo.clase === 'hueco' ? [trozo.bytes] : [])),
      );
    };
    expect(texto('un-hueco-que-no-sirve')).toContain('tres huecos de 128');
    expect(libres('un-hueco-que-no-sirve', 10)).toEqual([128, 128, 128]);
    expect(texto('mitades-y-mas-mitades')).toContain('256 libres y seguidos');
    expect(libres('mitades-y-mas-mitades', 7)).toEqual([128, 128]);
    expect(texto('un-solo-objeto-la-retiene')).toContain('de los doce objetos quedan cuatro');
    expect(libres('un-solo-objeto-la-retiene', 20)).toHaveLength(8);
    expect(libres('el-primero-que-sirva', 6)).toHaveLength(3);
  });
});

describe('la arena', () => {
  it('avanza de 16 en 16 y no reutiliza lo que se libera', () => {
    const { mapa, hechos } = repartir({ clase: 'arena' }, 256, ['a', 20], 'a', ['b', 20]);
    expect(mapa).toBe('b@32+20');
    expect(hechos).toHaveLength(1);
  });

  it('se llena justo hasta el final', () => {
    expect(repartir({ clase: 'arena' }, 64, ['a', 30], ['b', 32]).mapa).toBe('a@0+30 b@32+32');
    expect(repartir({ clase: 'arena' }, 64, ['a', 30], ['b', 33]).mapa).toBe('a@0+30');
    const llena = repartir({ clase: 'arena' }, 64, ['a', 60]).estado;
    expect(mayorPeticion(llena)).toBe(0);
    expect(medir(trozosDe(llena), 0).libres).toBe(4);
  });
});

describe('el pool', () => {
  it('entrega primero la última casilla que se liberó', () => {
    const pool: EleccionDeAsignador = { clase: 'pool', casilla: 32 };
    expect(repartir(pool, 128, ['a', 8], ['b', 8], ['c', 8], 'a', 'b', ['d', 8]).mapa).toBe(
      'd@32+32 c@64+32',
    );
  });

  it('lo que sobra al final del terreno no se usa', () => {
    const { estado } = repartir({ clase: 'pool', casilla: 48 }, 128);
    expect(medir(trozosDe(estado), 0)).toMatchObject({ libres: 96, perdidos: 32 });
  });

  it('distingue lo que no cabe nunca de lo que no cabe ahora', () => {
    const pool: EleccionDeAsignador = { clase: 'pool', casilla: 64 };
    expect(repartir(pool, 64, ['a', 65]).hechos).toMatchObject([{ tipo: 'no-cabe', porque: 'talla' }]);
    expect(repartir(pool, 64, ['a', 64], ['b', 1]).hechos).toMatchObject([
      { tipo: 'no-cabe', porque: 'sin-sitio', libres: 0, mayor: 0 },
    ]);
  });
});

describe('el slab', () => {
  const slab: EleccionDeAsignador = { clase: 'slab', pagina: 4096 };

  it('corre los colores como en el ejemplo de Bonwick: 200 bytes, 20 objetos, de 0 a 64 y vuelta a 0', () => {
    let estado = crear(slab, 12 * 4096);
    const colores: number[] = [];
    for (let numero = 0; numero < 12 * 20; numero += 1) {
      const pasos = pedir(estado, { id: `${numero}`, bytes: 200, objeto: 'foo' });
      estado = pasos.at(-1)?.estado ?? estado;
      for (const { hecho } of pasos) {
        if (hecho.tipo !== 'trae-slab') continue;
        expect(hecho.objetos).toBe(20);
        colores.push(hecho.color);
      }
    }
    expect(colores).toEqual([0, 8, 16, 24, 32, 40, 48, 56, 64, 0, 8, 16]);
  });

  it('llena los slabs a medias antes de tocar los que están enteros libres', () => {
    const deTres: EleccionDeAsignador = { clase: 'slab', pagina: 128 };
    const llenos: (readonly [string, number])[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => [id, 32]);
    // Tres por página: abc, def, g. Se vacía la primera y se deja a medias la segunda.
    const { mapa } = repartir(deTres, 512, ...llenos, 'a', 'b', 'c', 'e', ['h', 32]);
    expect(mapa).toBe('d@128+32 h@160+32 f@192+32 g@256+32');
  });

  it('una petición sin clase va a la caché de su tamaño, y una enorme no cabe', () => {
    expect(repartir(slab, 8192, ['a', 65], ['b', 97], ['c', 2048]).mapa).toBe('a@0+96 b@4096+128');
    expect(repartir(slab, 8192, ['a', 2049]).hechos).toMatchObject([{ porque: 'talla' }]);
  });
});

describe('una caché general del slab', () => {
  const slab: EleccionDeAsignador = { clase: 'slab', pagina: 256 };
  const pide = (id: string, objeto?: string): Orden => ({
    tipo: 'pedir',
    id,
    bytes: 64,
    ...(objeto === undefined ? {} : { objeto }),
  });
  const leer = (estado: EstadoDeAsignadores): string => leerPiezas(motorDeAsignadores, estado).join('\n');

  it('no construye nada: corta la página en trozos, y así lo cuenta', () => {
    const { estado, textos } = jugar(con(slab, [pide('a')]), AVANZA);
    const dicho = [...textos, leer(estado)].join('\n');
    expect(dicho).toContain('la corta en 3 trozos');
    expect(dicho).toContain('1 de 3 trozos en uso');
    expect(dicho).toContain('no construye nada');
    expect(dicho).toContain('Un trozo libre.');
    expect(dicho).not.toMatch(/los construye todos|ya está construido|Objetos construidos/u);
  });

  it('la de un objeto con nombre sí los construye, y solo se cuentan los suyos', () => {
    const { estado, textos } = jugar(con(slab, [pide('a'), pide('b', 'inodo')]), AVANZA, AVANZA);
    expect(textos.join('\n')).toContain('la corta en 3 objetos y los construye todos');
    const dicho = leer(estado);
    expect(dicho).toContain('1 de 3 objetos en uso');
    expect(dicho).toContain('Un objeto libre que ya está construido.');
    expect(estado.puestos[0]?.asignador).toMatchObject({ clase: 'slab', construidos: 3 });
  });

  it('con todas las páginas ocupadas, solo una general atiende lo que se pide sin nombre', () => {
    const lleno = jugar(con(slab, [pide('a', 'inodo')], { terreno: 256 }), AVANZA).estado;
    expect(lleno.puestos.map(({ asignador }) => mayorPeticion(asignador))).toEqual([0]);
    const general = jugar(con(slab, [pide('a')], { terreno: 256 }), AVANZA).estado;
    expect(general.puestos.map(({ asignador }) => mayorPeticion(asignador))).toEqual([64]);
  });
});

describe('las cifras de glibc', () => {
  const KIB = 1024;
  const jugarEnGlibc = (...ordenes: readonly Orden[]) =>
    jugar(con({ clase: 'glibc' }, ordenes), ...ordenes.map(() => AVANZA));
  const llamadas = (...ordenes: readonly Orden[]): unknown =>
    jugarEnGlibc(...ordenes).estado.puestos.map(({ asignador }) =>
      asignador.clase === 'glibc' ? asignador.llamadas : null,
    )[0];
  const pide = (id: string, bytes: number): Orden => ({ tipo: 'pedir', id, bytes });
  const cambia = (id: string, bytes: number): Orden => ({ tipo: 'cambiar', id, bytes });
  const NINGUNA = { brk: 0, mmap: 0, munmap: 0, mremap: 0, madvise: 0 };

  it('un bloque que crece donde está también cuenta para saber hasta dónde se ha llegado', () => {
    const { estado } = jugarEnGlibc(pide('n', 40), pide('v', 40), cambia('v', 100), cambia('v', 400));
    const [puesto] = estado.puestos;
    const suyo = trozosDe(puesto?.asignador ?? crear(LISTA, 0)).find(
      (trozo) => trozo.clase === 'bloque' && trozo.id === 'v',
    );
    expect(puesto?.cumbre).toBe((suyo?.desde ?? 0) + (suyo?.bytes ?? 0));
    expect(puesto?.cumbre).toBeGreaterThan(400);
  });

  it('el montón nace con dos `brk` y crece con uno', () => {
    expect(llamadas(pide('a', 24))).toEqual({ ...NINGUNA, brk: 2 });
    expect(llamadas(...['a', 'b', 'c'].map((id) => pide(id, 120_000)))).toEqual({ ...NINGUNA, brk: 3 });
  });

  it('al encoger un bloque, lo que le sobra es un hueco desde el primer momento', () => {
    const ordenes = [pide('a', 41), cambia('a', 1)];
    let estado = iniciar(con({ clase: 'glibc' }, ordenes, { detalle: 'movimiento' }));
    const rotos: string[] = [];
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
      ({ estado } = reducir(estado, accion));
      for (const { nombre, seCumple } of invariantes) if (!seCumple(estado)) rotos.push(nombre);
    }
    expect(rotos).toEqual([]);
    const bloques = estado.puestos.flatMap(({ asignador }) => trozosDe(asignador));
    expect(bloques.find(({ clase }) => clase === 'bloque')).toMatchObject({ id: 'a', bytes: 32 });
  });

  it('cambiar el tamaño de una zona propia es un `mremap`, salvo que no cambien sus páginas', () => {
    const zona = pide('a', 200 * KIB);
    expect(llamadas(zona)).toEqual({ ...NINGUNA, mmap: 1 });
    expect(llamadas(zona, cambia('a', 400 * KIB))).toEqual({ ...NINGUNA, mmap: 1, mremap: 1 });
    expect(llamadas(zona, cambia('a', 200 * KIB + 100))).toEqual({ ...NINGUNA, mmap: 1 });
  });
});

describe('las parejas', () => {
  const buddy: EleccionDeAsignador = { clase: 'buddy', minimo: 32 };

  it('parten hasta el tamaño justo y se vuelven a juntar del todo', () => {
    const { mapa, hechos, estado } = repartir(buddy, 256, ['a', 33], 'a');
    expect(mapa).toBe('');
    expect(hechos.map(({ tipo }) => tipo)).toEqual(['suelta', 'junta', 'junta']);
    expect(mayorPeticion(estado)).toBe(256);
  });

  it('avisan de un vecino libre que no es su pareja, a un lado y al otro', () => {
    const cuatro = ['a', 'b', 'c', 'd'].map((id) => [id, 64] as const);
    expect(repartir(buddy, 256, ...cuatro, 'b', 'c').hechos.at(-1)).toMatchObject({
      tipo: 'pareja-ocupada',
      desde: 128,
      pareja: 192,
      vecinoLibre: true,
    });
    expect(repartir(buddy, 256, ...cuatro, 'c', 'b').hechos.at(-1)).toMatchObject({
      desde: 64,
      pareja: 0,
      vecinoLibre: true,
    });
    expect(repartir(buddy, 256, ...cuatro, 'c').hechos.at(-1)).toMatchObject({ vecinoLibre: false });
  });
});

describe('las listas de huecos', () => {
  const trio = [
    ['a', 40],
    ['x', 40],
    ['b', 100],
    ['y', 40],
    ['c', 72],
    ['z', 40],
  ] as const;
  const politica = (cual: 'primero' | 'siguiente' | 'mejor' | 'peor' | 'por-tamanos'): string =>
    repartir({ clase: 'lista', politica: cual, fusion: true }, 1024, ...trio, 'a', 'b', 'c', ['n', 56])
      .mapa.split(' ')
      .find((bloque) => bloque.startsWith('n')) ?? '';

  // Huecos: 48 en el 8, 112 en el 104, 80 en el 264 y el resto del terreno desde el 392.
  it('cada política elige un hueco distinto', () => {
    expect(politica('primero')).toBe('n@104+64');
    expect(politica('siguiente')).toBe('n@392+64');
    expect(politica('mejor')).toBe('n@264+80');
    expect(politica('peor')).toBe('n@392+64');
    expect(politica('por-tamanos')).toBe('n@264+80');
  });

  it('un resto de menos de 32 bytes se queda dentro del bloque', () => {
    const dos = [
      ['a', 88],
      ['x', 8],
    ] as const;
    expect(repartir(LISTA, 512, ...dos, 'a', ['n', 72]).mapa).toBe('n@8+96 x@104+32');
    expect(repartir(LISTA, 512, ...dos, 'a', ['n', 56]).mapa).toBe('n@8+64 x@104+32');
  });

  it('entre dos huecos iguales sale antes el que lleva más tiempo libre', () => {
    const programa = [
      ['a', 24],
      ['x', 24],
      ['b', 24],
      ['y', 24],
    ] as const;
    expect(repartir(LISTA, 512, ...programa, 'b', 'a', ['n', 24]).mapa).toContain('n@72+32');
    expect(repartir(LISTA, 512, ...programa, 'a', 'b', ['n', 24]).mapa).toContain('n@8+32');
  });
});

describe('lo que puede hacer el lector', () => {
  const TRES: readonly Orden[] = [
    { tipo: 'pedir', id: 'a', bytes: 100 },
    { tipo: 'pedir', id: 'b', bytes: 100 },
    { tipo: 'liberar', id: 'a' },
  ];

  it('sus peticiones se atienden ya, y el programa sigue después por donde iba', () => {
    const { estado } = jugar(con(LISTA, TRES), AVANZA, { tipo: 'pedir', bytes: 50 }, AVANZA);
    expect(estado.ordenes.map(({ numero, tipo }) => `${numero} ${tipo}`)).toEqual([
      '1 pedir',
      '4 pedir',
      '2 pedir',
      '3 liberar',
    ]);
    expect(vivos(estado)).toEqual(['a', 'c', 'b']);
  });

  it('termina primero la petición que estuviera a medias', () => {
    const configuracion = con(LISTA, TRES, { detalle: 'movimiento' });
    const { estado, textos } = jugar(configuracion, { tipo: 'avanzar' }, { tipo: 'liberar', id: 'a' });
    expect(estado.empezadas).toBe(2);
    expect(textos.at(-1)).toBe('Los 112 bytes de `a`, desde el byte 8, quedan libres.');
  });

  it.each<[AccionDeAsignadores, string]>([
    [{ tipo: 'pedir', bytes: 0 }, 'Solo se puede pedir entre 1 y 1024 bytes.'],
    [{ tipo: 'pedir', bytes: 1025 }, 'Solo se puede pedir entre 1 y 1024 bytes.'],
    [{ tipo: 'pedir', bytes: 1.5 }, 'Solo se puede pedir entre 1 y 1024 bytes.'],
    [{ tipo: 'liberar', id: 'q' }, 'El programa no tiene ningún bloque `q`.'],
    [{ tipo: 'cambiar', id: 'q', bytes: 8 }, 'El programa no tiene ningún bloque `q`.'],
    [{ tipo: 'liberar-todo' }, 'El programa no tiene ningún bloque que liberar.'],
    [
      { tipo: 'devolver-paginas' },
      'Este terreno no es de ningún sistema operativo al que entregarle páginas.',
    ],
    [AVANZA, 'El programa ha terminado.'],
  ])('%j no cambia nada y dice por qué', (accion, porque) => {
    const antes = iniciar(con(LISTA));
    const { estado, sucesos } = reducir(antes, accion);
    expect(estado).toBe(antes);
    expect(sucesos.map((suceso) => narrar(suceso).texto)).toEqual([porque]);
    expect(`${describir(accion, antes)}.`).toBe(porque);
  });

  it('en glibc se puede pedir mucho más, hasta 64 MiB', () => {
    const glibc = con({ clase: 'glibc' });
    expect(jugar(glibc, { tipo: 'pedir', bytes: 2 ** 26 }).textos).toHaveLength(3);
    expect(jugar(glibc, { tipo: 'pedir', bytes: 2 ** 26 + 1 }).textos).toEqual([
      'Solo se puede pedir entre 1 y 67\u202f108\u202f864 bytes.',
    ]);
  });

  it('un bloque que no cupo no se puede liberar', () => {
    const { textos } = jugar(con(LISTA), { tipo: 'pedir', bytes: 1024 }, { tipo: 'liberar', id: 'a' });
    expect(textos.at(-1)).toBe('`a` no llegó a caber, así que no hay nada que liberar.');
  });

  it('fuera de glibc no hay realloc', () => {
    const { textos } = jugar(con(LISTA, TRES), AVANZA, { tipo: 'cambiar', id: 'a', bytes: 8 });
    expect(textos.at(-1)).toContain('no sabe cambiar el tamaño de `a`');
  });

  it('los nombres nuevos siguen el abecedario y luego dan otra vuelta', () => {
    const ordenes = Array.from('abcdefghijklmnopqrstuvwxyz', (id): Orden => ({
      tipo: 'pedir',
      id,
      bytes: 1,
    }));
    expect(nombreLibre(iniciar(con(LISTA, ordenes.slice(0, 3))))).toBe('d');
    expect(nombreLibre(iniciar(con(LISTA, ordenes)))).toBe('a2');
  });
});

describe('el reloj y los nombres', () => {
  it('cuenta peticiones terminadas, no movimientos', () => {
    const { reloj } = motorDeAsignadores;
    let estado = iniciar(con(LISTA, [{ tipo: 'pedir', id: 'a', bytes: 8 }], { detalle: 'movimiento' }));
    const momentos = [reloj?.momento(estado)];
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
      ({ estado } = reducir(estado, accion));
      momentos.push(reloj?.momento(estado));
    }
    expect(momentos).toEqual([0, 0, 0, 0, 1]);
    expect([0, 1].map((momento) => reloj?.describir(momento))).toEqual(['antes de empezar', 'petición 1']);
  });

  it('dos asignadores de la misma clase tienen piezas distintas', () => {
    const dos = iniciar(con(LISTA, [], { asignadores: [LISTA, { ...LISTA, politica: 'peor' }] }));
    expect(motorDeAsignadores.piezas(dos)).toEqual(['programa', 'lista', 'lista-2']);
    expect(examinar(dos, 'lista-2')?.nombre).toBe('El hueco más grande');
  });
});

describe('los invariantes notan un terreno mal repartido', () => {
  const sano = jugar(con(LISTA), { tipo: 'pedir', bytes: 100 }, { tipo: 'pedir', bytes: 60 }).estado;
  const [puesto] = sano.puestos;
  const rotos = (estado: EstadoDeAsignadores): readonly string[] =>
    invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  const conTrozos = (
    cambiar: (
      trozos: Extract<EstadoDeAsignador, { clase: 'lista' }>['trozos'],
    ) => Extract<EstadoDeAsignador, { clase: 'lista' }>['trozos'],
  ): EstadoDeAsignadores => {
    if (puesto?.asignador.clase !== 'lista') throw new Error('Hace falta una lista');
    const { asignador } = puesto;
    return {
      ...sano,
      puestos: [{ ...puesto, asignador: { ...asignador, trozos: cambiar(asignador.trozos) } }],
    };
  };

  it('sano no rompe ninguno', () => {
    expect(rotos(sano)).toEqual([]);
  });

  it('un bloque que pisa al siguiente', () => {
    expect(
      rotos(
        conTrozos((trozos) => trozos.map((trozo, lugar) => (lugar === 0 ? { ...trozo, bytes: 128 } : trozo))),
      ),
    ).toContain('Los bloques, los huecos y lo perdido llenan el terreno sin pisarse');
  });

  it('un bloque más pequeño que lo que pidió el programa', () => {
    const grande = conTrozos((trozos) =>
      trozos.map((trozo) =>
        trozo.bloque === null ? trozo : { ...trozo, bloque: { ...trozo.bloque, pedidos: 105 } },
      ),
    );
    expect(rotos(grande)).toContain('Cada bloque está alineado y tiene sitio para lo que pidió el programa');
  });

  it('un bloque perdido', () => {
    const perdido = conTrozos((trozos) => trozos.map((trozo) => ({ ...trozo, bloque: null })));
    expect(rotos(perdido)).toEqual([
      'Cada bloque que el programa tiene está entregado una vez, o se le dijo que no cabía',
      'Al terminar una petición no quedan dos huecos seguidos sin juntar',
    ]);
  });
});

describe('las medidas', () => {
  it('separan lo pedido, lo que sobra dentro, lo libre y lo perdido', () => {
    const { estado } = jugar(con(LISTA), { tipo: 'pedir', bytes: 100 });
    expect(estado.puestos.map(medidasDe)).toEqual([
      { datos: 100, dentro: 12, libres: 896, perdidos: 16, mayor: 888 },
    ]);
  });

  it('un terreno cubierto a medias o con un salto no vale', () => {
    const hueco = (desde: number, bytes: number) => ({ clase: 'hueco', desde, bytes }) as const;
    expect(cubren([hueco(0, 8), hueco(8, 8)], 16)).toBe(true);
    expect(cubren([hueco(0, 8)], 16)).toBe(false);
    expect(cubren([hueco(0, 4), hueco(8, 8)], 16)).toBe(false);
    expect(cubren([hueco(0, 16), hueco(16, 0)], 16)).toBe(false);
  });
});
