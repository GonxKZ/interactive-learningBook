import { describe, expect, it } from 'vitest';
import { hex } from '../comun/direcciones.ts';
import { abiertaPor, elCamino, escritasEn, procesoMirado } from './consultas.ts';
import { montar, type PaginaDeclarada, type ProcesoDeclarado } from './montar.ts';
import {
  configurar,
  motorDeTraduccion as motor,
  type AccionDeTraduccion,
  type ConfiguracionDeTraduccion,
  type EstadoDeTraduccion,
  type Orden,
  type OrdenDeAcceso,
} from './motor.ts';

const X = 0x7f3a_1234_5678n;
const pagina = (direccion: bigint, marco: number, resto: Partial<PaginaDeclarada> = {}): PaginaDeclarada => ({
  direccion,
  marco,
  contenido: `lo de ${hex(marco)}`,
  ...resto,
});
const proceso = (
  nombre: string,
  identificador: number,
  paginas: readonly PaginaDeclarada[],
): ProcesoDeclarado => ({
  nombre,
  identificador,
  paginas,
});
const acceder = (direccion: bigint, resto: Partial<OrdenDeAcceso> = {}): OrdenDeAcceso => ({
  tipo: 'acceder',
  nucleo: 0,
  direccion,
  clase: 'leer',
  modo: 'usuario',
  ...resto,
});

function partir(
  procesos: readonly ProcesoDeclarado[],
  guion: readonly Orden[],
  resto: Partial<ConfiguracionDeTraduccion> = {},
): EstadoDeTraduccion {
  const { arquitectura = 'x86-64', ...otras } = resto;
  return motor.iniciar(configurar({ ...montar(arquitectura, procesos), nucleos: ['A'], guion, ...otras }));
}

const hacer = (estado: EstadoDeTraduccion, ...acciones: readonly AccionDeTraduccion[]): EstadoDeTraduccion =>
  acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);

function hastaElFinal(estado: EstadoDeTraduccion): EstadoDeTraduccion {
  let actual = estado;
  for (let paso = 0; paso < 500; paso += 1) {
    const accion = motor.siguiente(actual);
    if (accion === null) return actual;
    actual = motor.reducir(actual, accion).estado;
  }
  throw new Error('la historia no termina');
}

const pasosHastaElFinal = (estado: EstadoDeTraduccion): readonly string[] => {
  const sucesos: string[] = [];
  let actual = estado;
  for (;;) {
    const accion = motor.siguiente(actual);
    if (accion === null) return sucesos;
    const paso = motor.reducir(actual, accion);
    sucesos.push(...paso.sucesos.map(({ tipo }) => tipo));
    actual = paso.estado;
  }
};

const SOLO_X = [proceso('A', 1, [pagina(X, 0xabc)])];

describe('un acceso sin nada recordado', () => {
  it('mira las dos TLB, lee una línea de cada tabla y al final lee el dato', () => {
    const inicio = partir(SOLO_X, [acceder(X)]);
    expect(pasosHastaElFinal(inicio)).toEqual([
      'pide',
      'tlb-falla',
      'tlb-falla',
      'nivel-olvidado',
      'linea-lleva-a-tabla',
      'linea-lleva-a-tabla',
      'linea-lleva-a-tabla',
      'linea-lleva-a-pagina',
      'dato',
    ]);
    const { hechos, cuentas } = hastaElFinal(inicio);
    expect(hechos).toMatchObject([
      { lecturas: 4, por: 'tablas', fisica: 0xab_c678n, contenido: 'lo de 0xabc', fallo: null, ajeno: false },
    ]);
    expect(cuentas).toMatchObject({
      accesos: 1,
      recorridos: 1,
      lecturasDeTablas: 4,
      datos: 1,
      excepciones: 0,
    });
  });
  it.each([
    ['x86-64-5', 5],
    ['sv39', 3],
    ['aarch64', 4],
  ] as const)('en %s lee %i líneas', (arquitectura, lineas) => {
    const direccion = arquitectura === 'sv39' ? 0x3f_ffff_f123n : X;
    const { hechos } = hastaElFinal(
      partir([proceso('A', 1, [pagina(direccion, 0xabc)])], [acceder(direccion)], { arquitectura }),
    );
    expect(hechos).toMatchObject([{ lecturas: lineas, contenido: 'lo de 0xabc' }]);
  });
  it.each([
    [21, 3, 0xe0_0000n],
    [30, 2, 0x8000_0000n],
  ] as const)('con una página de 2^%i bytes el recorrido se corta y lee %i líneas', (bits, lineas, base) => {
    const { hechos } = hastaElFinal(
      partir([proceso('A', 1, [pagina(X, Number(base >> 12n), { bits })])], [acceder(X)]),
    );
    expect(hechos).toMatchObject([{ lecturas: lineas, fisica: base | BigInt.asUintN(bits, X) }]);
  });
  it('en AArch64, los bits de arriba eligen la tabla de la que se parte', () => {
    const alta = 0xffff_0000_1234_5678n;
    const inicio = partir(
      [proceso('A', 1, [pagina(X, 1), pagina(alta, 2, { usuario: false })])],
      [acceder(X), acceder(alta, { modo: 'supervisor' })],
      { arquitectura: 'aarch64' },
    );
    expect(hastaElFinal(inicio).hechos).toMatchObject([{ fisica: 0x1678n }, { fisica: 0x2678n }]);
  });
});

describe('la TLB', () => {
  const vecinas = [
    proceso(
      'A',
      1,
      [0, 1, 2, 3, 4].map((i) => pagina(X + BigInt(i) * 4096n, 0xa00 + i)),
    ),
  ];
  const leer = (...cuales: readonly number[]) => cuales.map((i) => acceder(X + BigInt(i) * 4096n));

  it('recuerda la página entera: otro byte de la misma no lee ninguna tabla', () => {
    const { hechos } = hastaElFinal(partir(SOLO_X, [acceder(X), acceder(X - 0x600n)]));
    expect(hechos.map(({ lecturas, por }) => [lecturas, por])).toEqual([
      [4, 'tablas'],
      [0, 'tlb1'],
    ]);
  });
  it('olvida la que lleva más tiempo sin usarse; la grande aún la tiene y la devuelve a la pequeña', () => {
    const final = hastaElFinal(partir(vecinas, leer(0, 1, 0, 2, 1, 1), { tlb1: 2, tlb2: 4 }));
    expect(final.hechos.map(({ por }) => por)).toEqual([
      'tablas',
      'tablas',
      'tlb1',
      'tablas',
      'tlb2',
      'tlb1',
    ]);
    expect(final.nucleos[0]?.tlb1).toHaveLength(2);
    expect(final.nucleos[0]?.tlb2).toHaveLength(3);
  });
  it('con la caché de niveles, la página vecina solo necesita leer la última tabla', () => {
    const lecturas = (cacheDeNiveles: number) =>
      hastaElFinal(partir(vecinas, leer(0, 1), { cacheDeNiveles })).hechos.map((hecho) => hecho.lecturas);
    expect(lecturas(4)).toEqual([4, 1]);
    expect(lecturas(0)).toEqual([4, 4]);
  });
  it('sin ninguna, cada acceso cuesta el recorrido entero', () => {
    const inicio = partir(SOLO_X, [acceder(X), acceder(X)], { tlb1: 0, tlb2: 0, cacheDeNiveles: 0 });
    expect(hastaElFinal(inicio).cuentas).toMatchObject({ lecturasDeTablas: 8, datos: 2, aciertosEnTlb1: 0 });
  });
  it('la primera escritura en una página limpia vuelve a la tabla para encender el bit', () => {
    const inicio = partir(SOLO_X, [
      acceder(X),
      acceder(X, { clase: 'escribir' }),
      acceder(X, { clase: 'escribir' }),
    ]);
    const { hechos, tablas } = hastaElFinal(inicio);
    expect(hechos.map(({ por }) => por)).toEqual(['tablas', 'tablas', 'tlb1']);
    expect(Object.values(tablas[0x1003] ?? {})).toEqual([0x8000_0000_00ab_c067n]);
  });
});

describe('los bits de acceso', () => {
  const lineas = ({ tablas }: EstadoDeTraduccion) =>
    Object.values(tablas).flatMap((tabla) => Object.values(tabla));
  const conAcceso = (estado: EstadoDeTraduccion) => lineas(estado).map((linea) => (linea & 0x20n) !== 0n);
  it('se encienden en cada línea usada', () => {
    expect(conAcceso(hastaElFinal(partir(SOLO_X, [acceder(X)])))).toEqual([true, true, true, true]);
  });
  it('si no se da permiso, el de la última línea se queda como estaba, como en un Zen 4', () => {
    const paginas = [pagina(X, 0xabc, { escribir: false })];
    const final = hastaElFinal(partir([proceso('A', 1, paginas)], [acceder(X, { clase: 'escribir' })]));
    expect(final.hechos).toMatchObject([{ fallo: { motivo: 'permiso', nivel: 3 } }]);
    expect(conAcceso(final)).toEqual([true, true, true, false]);
  });
});

describe('cuando no se puede', () => {
  const fallos = (inicio: EstadoDeTraduccion) => hastaElFinal(inicio).hechos.map(({ fallo }) => fallo);
  it('una dirección no canónica ni siquiera mira la TLB', () => {
    const inicio = partir(SOLO_X, [acceder(0x8000_0000_0000n)]);
    expect(pasosHastaElFinal(inicio)).toEqual(['excepcion']);
    expect(fallos(inicio)).toEqual([{ motivo: 'no-canonica', nivel: null }]);
  });
  it('dice en qué tabla faltaba la línea', () => {
    expect(fallos(partir(SOLO_X, [acceder(X + 4096n), acceder(X + (1n << 21n)), acceder(0n)]))).toEqual([
      { motivo: 'ausente', nivel: 3 },
      { motivo: 'ausente', nivel: 2 },
      { motivo: 'ausente', nivel: 0 },
    ]);
  });
  it('un fallo de página borra de la TLB lo que sabía de esa página', () => {
    const paginas = [pagina(X, 0xabc, { escribir: false })];
    const inicio = partir(
      [proceso('A', 1, paginas)],
      [acceder(X), acceder(X, { clase: 'escribir' }), acceder(X)],
    );
    const final = hastaElFinal(inicio);
    expect(final.hechos.map(({ por, fallo }) => [por, fallo?.motivo])).toEqual([
      ['tablas', undefined],
      [null, 'permiso'],
      ['tablas', undefined],
    ]);
  });
  it('en AArch64, sin el bit de acceso salta una excepción', () => {
    const inicio = partir(SOLO_X, [acceder(X)], { arquitectura: 'aarch64' });
    const sinBit = hacer(inicio, { tipo: 'cambiar-bit-de-linea', marco: 0x1003, linea: 325, bit: 10 });
    expect(fallos(sinBit)).toEqual([{ motivo: 'sin-usar', nivel: 3 }]);
  });
});

describe('cambiar de proceso', () => {
  const dos = [proceso('A', 1, [pagina(X, 0xa)]), proceso('B', 2, [pagina(X, 0xb)])];
  const cambiar = (a: string): Orden => ({ tipo: 'cambiar-de-proceso', nucleo: 0, proceso: a });
  const guion = [acceder(X), cambiar('B'), acceder(X), cambiar('A'), acceder(X)];
  it('la misma dirección lleva a marcos distintos', () => {
    const { hechos } = hastaElFinal(partir(dos, guion));
    expect(hechos.map(({ fisica }) => fisica)).toEqual([0xa678n, 0xb678n, 0xa678n]);
  });
  it('sin identificador se vacía la TLB; con él, al volver sigue todo ahí', () => {
    const lecturas = (conIdentificador: boolean) =>
      hastaElFinal(partir(dos, guion, { conIdentificador })).hechos.map((hecho) => hecho.lecturas);
    expect(lecturas(false)).toEqual([4, 4, 4]);
    expect(lecturas(true)).toEqual([4, 4, 0]);
  });
  it('las páginas globales se quedan siempre', () => {
    const NUCLEO = 0xffff_8000_0000_0000n;
    const comun = pagina(NUCLEO, 0xc, { usuario: false, global: true });
    const conNucleo = dos.map((uno) => ({ ...uno, paginas: [...uno.paginas, comun] }));
    const llamar = acceder(NUCLEO, { modo: 'supervisor' });
    const inicio = partir(conNucleo, [llamar, cambiar('B'), llamar], { conIdentificador: false });
    expect(hastaElFinal(inicio).hechos.map(({ por }) => por)).toEqual(['tablas', 'tlb1']);
  });
  it.each([
    [true, 'Se queda lo que recordaba, 1 traducción y 3 líneas de tablas, con el número de su proceso.'],
    [false, 'Olvida lo que recordaba del otro: 1 traducción y 3 líneas de tablas.'],
  ])('cada página cuenta una vez, aunque esté en las dos TLB (con número: %s)', (conIdentificador, dice) => {
    let estado = partir(dos, [acceder(X), cambiar('B')], { conIdentificador, detalle: 'ordenes' });
    estado = hacer(estado, { tipo: 'orden-entera', nucleo: 0 });
    const [suceso] = motor.reducir(estado, { tipo: 'orden-entera', nucleo: 0 }).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toContain(dice);
  });
});

describe('quitar una página con dos núcleos', () => {
  const MARCO = 0xa;
  const OTRA = 0x1000n;
  const procesos = [proceso('A', 1, [pagina(X, MARCO)]), proceso('B', 2, [pagina(OTRA, 0xb)])];
  const guion: readonly Orden[] = [
    acceder(X, { nucleo: 1 }),
    { tipo: 'quitar', nucleo: 0, direccion: X },
    {
      tipo: 'dar',
      nucleo: 0,
      proceso: 'B',
      direccion: OTRA + 4096n,
      marco: MARCO,
      contenido: 'la clave de B',
    },
    acceder(X, { nucleo: 1 }),
  ];
  const partirCon = (avisar: boolean) => partir(procesos, guion, { nucleos: ['A', 'A'], avisar });

  it('avisando, el marco no se suelta hasta que el otro núcleo contesta', () => {
    const inicio = partirCon(true);
    const pasos = pasosHastaElFinal(inicio);
    const retirada = pasos.slice(pasos.indexOf('linea-borrada'), pasos.lastIndexOf('pide'));
    expect(retirada).toEqual(['linea-borrada', 'invalida', 'avisa', 'invalida', 'suelta', 'da']);
    const final = hastaElFinal(inicio);
    expect(final.hechos.at(-1)).toMatchObject({ fallo: { motivo: 'ausente' }, contenido: null });
    expect(final.cuentas).toMatchObject({ ajenos: 0, avisos: 1 });
  });
  it('de una vez, no señala lo que empieza y acaba dentro del paso, como el aviso ya contestado', () => {
    const leido = hacer(partirCon(true), { tipo: 'orden-entera', nucleo: 1 });
    const { sucesos } = motor.reducir(leido, { tipo: 'orden-entera', nucleo: 0 });
    expect(sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual([
      'tabla-1003/linea-325',
      'cuentas',
      'ram/marco-a',
    ]);
  });
  it('sin avisar, el otro núcleo lee lo que ya es de otro proceso', () => {
    const final = hastaElFinal(partirCon(false));
    expect(final.hechos.at(-1)).toMatchObject({ contenido: 'la clave de B', ajeno: true, por: 'tlb1' });
    expect(final.cuentas.ajenos).toBe(1);
  });
  it('un núcleo atiende los avisos entre dos accesos, nunca a mitad de uno', () => {
    let estado = partirCon(true);
    while (estado.nucleos[1]?.tarea?.fase !== 'dato') estado = hacer(estado, { tipo: 'paso', nucleo: 1 });
    const conAviso = hacer(
      estado,
      ...Array.from({ length: 3 }, () => ({ tipo: 'paso', nucleo: 0 }) as const),
    );
    expect(motor.reducir(conAviso, { tipo: 'atender-aviso', nucleo: 1 }).sucesos).toEqual([
      { tipo: 'no-procede', motivo: 'a-medias' },
    ]);
    const entera = hacer(estado, { tipo: 'orden-entera', nucleo: 0 });
    expect(entera.hechos).toMatchObject([{ contenido: 'lo de 0xa', ajeno: false }]);
    expect(entera.marcos[MARCO]?.de).toEqual([]);
  });
  it('dos núcleos que se avisan a la vez se contestan mientras esperan', () => {
    const paginas = [pagina(X, 0xa), pagina(X + 4096n, 0xb)];
    const inicio = partir(
      [proceso('A', 1, paginas)],
      [
        { tipo: 'quitar', nucleo: 0, direccion: X },
        { tipo: 'quitar', nucleo: 1, direccion: X + 4096n },
      ],
      { nucleos: ['A', 'A'] },
    );
    const turnos = [0, 1, 0, 1, 0, 1].map((nucleo) => ({ tipo: 'paso', nucleo }) as const);
    const cruzados = hacer(inicio, ...turnos);
    expect(cruzados.nucleos.map(({ avisos }) => avisos.length)).toEqual([1, 1]);
    const final = hastaElFinal(cruzados);
    expect(Object.values(final.marcos).map(({ de }) => de)).toEqual([[], []]);
  });
  it('mientras espera, el núcleo que avisó no puede seguir, y el avisado sí', () => {
    let estado = partirCon(true);
    while (estado.nucleos[1]?.avisos.length !== 1)
      estado = hacer(estado, motor.siguiente(estado) ?? { tipo: 'paso', nucleo: 0 });
    expect(motor.reducir(estado, { tipo: 'paso', nucleo: 0 }).sucesos).toEqual([
      { tipo: 'no-procede', motivo: 'esperando' },
    ]);
    expect(motor.alternativas?.(estado)).toEqual([
      { tipo: 'atender-aviso', nucleo: 1 },
      { tipo: 'paso', nucleo: 1 },
    ]);
  });
});

describe('lo que hace el lector', () => {
  it('cambia un bit de la dirección y sabe a qué trozo afecta', () => {
    const inicio = hacer(partir(SOLO_X, []), { tipo: 'escribir-direccion', direccion: X });
    const { estado, sucesos } = motor.reducir(inicio, { tipo: 'cambiar-bit', bit: 21 });
    expect(estado.direccion).toBe(X ^ (1n << 21n));
    expect(sucesos).toMatchObject([
      {
        tipo: 'bit-cambiado',
        trozo: { id: 'direccion/indice-2', nombre: 'Índice en la PD', valor: '144' },
        canonica: true,
      },
    ]);
    expect(motor.reducir(inicio, { tipo: 'cambiar-bit', bit: 47 }).sucesos).toMatchObject([
      { canonica: false },
    ]);
    expect(motor.reducir(inicio, { tipo: 'cambiar-bit', bit: 3 }).sucesos).toMatchObject([
      { trozo: { id: 'direccion/desplazamiento', valor: '1648 (0x670)' } },
    ]);
  });
  it('cambia una línea a mano y la TLB no se entera', () => {
    const leida = hastaElFinal(partir(SOLO_X, [acceder(X)]));
    const retocada = hacer(leida, { tipo: 'cambiar-bit-de-linea', marco: 0x1003, linea: 325, bit: 0 });
    const otraVez: AccionDeTraduccion = { tipo: 'mandar', orden: acceder(X) };
    expect(hastaElFinal(hacer(retocada, otraVez)).hechos.at(-1)).toMatchObject({ por: 'tlb1', fallo: null });
    const vaciada = hacer(retocada, { tipo: 'mandar', orden: { tipo: 'vaciar', nucleo: 0 } }, otraVez);
    expect(hastaElFinal(vaciada).hechos.at(-1)).toMatchObject({ fallo: { motivo: 'ausente', nivel: 3 } });
  });
  it.each<[string, AccionDeTraduccion]>([
    ['nucleo-desconocido', { tipo: 'paso', nucleo: 7 }],
    ['nucleo-desconocido', { tipo: 'mandar', orden: acceder(X, { nucleo: -1 }) }],
    ['nada-que-hacer', { tipo: 'paso', nucleo: 0 }],
    ['nada-que-hacer', { tipo: 'orden-entera', nucleo: 0 }],
    ['sin-avisos', { tipo: 'atender-aviso', nucleo: 0 }],
    [
      'proceso-desconocido',
      { tipo: 'mandar', orden: { tipo: 'cambiar-de-proceso', nucleo: 0, proceso: 'Z' } },
    ],
    ['ya-corre', { tipo: 'mandar', orden: { tipo: 'cambiar-de-proceso', nucleo: 0, proceso: 'A' } }],
    ['direccion-imposible', { tipo: 'escribir-direccion', direccion: 1n << 64n }],
    ['direccion-imposible', { tipo: 'mandar', orden: acceder(-1n) }],
    ['bit-imposible', { tipo: 'cambiar-bit', bit: 64 }],
    ['bit-imposible', { tipo: 'cambiar-bit-de-linea', marco: 0x1000, linea: 254, bit: -1 }],
    ['sin-tabla', { tipo: 'cambiar-bit-de-linea', marco: 0x77, linea: 1, bit: 1 }],
    ['sin-tabla', { tipo: 'cambiar-bit-de-linea', marco: 0x1000, linea: 512, bit: 1 }],
    ['sin-pagina', { tipo: 'mandar', orden: { tipo: 'quitar', nucleo: 0, direccion: 0n } }],
    [
      'marco-ocupado',
      {
        tipo: 'mandar',
        orden: { tipo: 'dar', nucleo: 0, proceso: 'A', direccion: X + 4096n, marco: 0xabc, contenido: '' },
      },
    ],
    [
      'pagina-puesta',
      {
        tipo: 'mandar',
        orden: { tipo: 'dar', nucleo: 0, proceso: 'A', direccion: X, marco: 0xd, contenido: '' },
      },
    ],
    [
      'sin-tabla',
      {
        tipo: 'mandar',
        orden: { tipo: 'dar', nucleo: 0, proceso: 'A', direccion: 0n, marco: 0xd, contenido: '' },
      },
    ],
  ])('si no procede (%s), el estado no cambia', (motivo, accion) => {
    const inicio = partir(SOLO_X, []);
    expect(motor.reducir(inicio, accion)).toEqual({
      estado: inicio,
      sucesos: [{ tipo: 'no-procede', motivo }],
    });
  });
  it('no puede mandar nada a un núcleo que tiene algo a medias', () => {
    const aMedias = hacer(partir(SOLO_X, [acceder(X)]), { tipo: 'paso', nucleo: 0 });
    expect(motor.reducir(aMedias, { tipo: 'mandar', orden: acceder(X) }).sucesos).toEqual([
      { tipo: 'no-procede', motivo: 'a-medias' },
    ]);
  });
  it('una orden entera hace lo mismo que sus pasos', () => {
    const inicio = partir(SOLO_X, [acceder(X)]);
    expect(hacer(inicio, { tipo: 'orden-entera', nucleo: 0 })).toEqual(hastaElFinal(inicio));
  });
});

describe('lo que se le dice al lector cuando toca las tablas', () => {
  const contar = (estado: EstadoDeTraduccion, orden: Orden): string => {
    const pedido = motor.reducir(estado, { tipo: 'mandar', orden });
    const hecho = motor.reducir(pedido.estado, { tipo: 'orden-entera', nucleo: 0 });
    return [...pedido.sucesos, ...hecho.sucesos].map((suceso) => motor.narrar(suceso).texto).join(' ');
  };
  const MARCO = 0xa;
  const OTRA = 0x1000n;
  const compartido = [proceso('A', 1, [pagina(X, MARCO)]), proceso('B', 2, [pagina(OTRA, MARCO)])];

  it('al quitar una página que también es de otro, el marco sigue siendo suyo', () => {
    const dicho = contar(partir(compartido, []), { tipo: 'quitar', nucleo: 0, direccion: X });
    expect(dicho).toContain(`El marco ${hex(MARCO)} sigue siendo de B`);
    expect(dicho).not.toContain('queda libre');
  });
  it('al quitar la última, el marco queda libre', () => {
    const dicho = contar(partir(SOLO_X, []), { tipo: 'quitar', nucleo: 0, direccion: X });
    expect(dicho).toContain('queda libre y se puede dar a otro');
  });

  it.each([
    ['con el permiso recién dado', true, 'aunque las tablas ya lo permiten'],
    ['si las tablas tampoco dejan', false, 'y la TLB ya lo sabía'],
  ])('una escritura que para la TLB, %s', (_, seDa, dice) => {
    const leida = hastaElFinal(
      partir([proceso('A', 1, [pagina(X, 0xabc, { escribir: false })])], [acceder(X)]),
    );
    const ultima = leida.hechos.at(-1);
    expect(ultima?.fallo).toBeNull();
    const cambiada = seDa
      ? hacer(leida, { tipo: 'cambiar-bit-de-linea', marco: 0x1003, linea: 325, bit: 1 })
      : leida;
    expect(contar(cambiada, acceder(X, { clase: 'escribir' }))).toContain(dice);
  });
});

describe('un permiso recién dado en una tabla intermedia que el núcleo recuerda', () => {
  it('la página de al lado, que no está en la TLB, tampoco se puede escribir todavía, y se dice por qué', () => {
    const PD = { tipo: 'cambiar-bit-de-linea', marco: 0x1002, linea: 145, bit: 1 } as const;
    const vecinas = [proceso('A', 1, [pagina(X, 0xa), pagina(X + 4096n, 0xb)])];
    const leida = hastaElFinal(hacer(partir(vecinas, [acceder(X)]), PD));
    const escritura: Orden = acceder(X + 4096n, { clase: 'escribir' });
    const dada = hacer(leida, PD, { tipo: 'mandar', orden: escritura });
    const { estado, sucesos } = motor.reducir(dada, { tipo: 'orden-entera', nucleo: 0 });
    expect(estado.hechos.at(-1)?.fallo?.motivo).toBe('permiso');
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')).toContain(
      'El núcleo recuerda que esta página no se podía escribir',
    );
    const otraVez = hastaElFinal(hacer(estado, { tipo: 'mandar', orden: escritura }));
    expect(otraVez.hechos.at(-1)?.fallo).toBeNull();
  });
});

describe('un fallo de página y las tablas intermedias', () => {
  it('solo olvida las del camino de esa dirección, y su vecina sigue costando una línea', () => {
    const LEJOS = 0x5600_0000_0000n;
    const final = hastaElFinal(
      partir(
        [proceso('A', 1, [pagina(X, 0xa), pagina(X + 4096n, 0xb)])],
        [acceder(X), acceder(LEJOS), acceder(X + 4096n)],
      ),
    );
    expect(final.hechos.map(({ lecturas, fallo }) => [lecturas, fallo?.motivo])).toEqual([
      [4, undefined],
      [1, 'ausente'],
      [1, undefined],
    ]);
  });
});

describe('lo que se está mirando', () => {
  const OTRA = 0x1000n;
  const dos = [proceso('A', 1, [pagina(X, 0xa)]), proceso('B', 2, [pagina(OTRA, 0xb)])];
  const estado = partir(dos, [], { nucleos: ['A', 'B'] });
  const mandar = (orden: Orden): AccionDeTraduccion => ({ tipo: 'mandar', orden });

  it('es lo del último núcleo que ha hecho algo, aunque el otro siga a medias', () => {
    const pedido = hacer(estado, mandar(acceder(X)));
    expect([pedido.mirada, procesoMirado(pedido)]).toEqual([
      { nucleo: 0, proceso: null, enUnAcceso: true },
      'A',
    ]);
    const elOtro = hacer(pedido, mandar(acceder(OTRA, { nucleo: 1 })), { tipo: 'paso', nucleo: 1 });
    expect([elOtro.direccion, procesoMirado(elOtro)]).toEqual([OTRA, 'B']);
    const vuelve = hacer(elOtro, { tipo: 'paso', nucleo: 0 });
    expect([vuelve.direccion, vuelve.mirada.nucleo, procesoMirado(vuelve)]).toEqual([X, 0, 'A']);
  });
  it('si no se puede hacer lo que se pide, es lo mismo de antes', () => {
    const pedido = hacer(estado, mandar(acceder(X)));
    expect(hacer(pedido, mandar(acceder(OTRA)))).toEqual(pedido);
    expect(hacer(pedido, { tipo: 'paso', nucleo: 1 })).toEqual(pedido);
  });
  it('al dar una página, es la dirección del que la recibe y no la del que corre en el núcleo', () => {
    const dada = hacer(
      estado,
      mandar({
        tipo: 'dar',
        nucleo: 0,
        proceso: 'B',
        direccion: OTRA + 4096n,
        marco: 0xc,
        contenido: 'nueva',
      }),
    );
    expect([dada.mirada, procesoMirado(dada)]).toEqual([{ nucleo: 0, proceso: 'B', enUnAcceso: false }, 'B']);
    expect(elCamino(dada).final).toMatchObject({ clase: 'pagina', marco: 0xc });
  });
  it('una dirección que escribe el lector no la usa nadie', () => {
    const leida = hastaElFinal(partir(SOLO_X, [acceder(X)]));
    expect(leida.mirada.enUnAcceso).toBe(true);
    const bit = hacer(leida, { tipo: 'cambiar-bit', bit: 0 });
    const escrita = hacer(leida, { tipo: 'escribir-direccion', direccion: OTRA });
    expect([bit, escrita].map(({ mirada }) => mirada.enUnAcceso)).toEqual([false, false]);
  });
});

describe('las tablas que se abren', () => {
  const vecinas = [proceso('A', 1, [pagina(X, 0xa), pagina(X + 4096n, 0xb), pagina(X - 4096n, 0xc)])];
  const mirar = (resto: Partial<ConfiguracionDeTraduccion> = {}) => partir(vecinas, [acceder(X)], resto);

  it('son las del camino de la dirección, con las demás líneas que tienen algo escrito', () => {
    expect(abiertaPor(mirar(), 0x1003)).toEqual({ laSuya: 325, vecinas: [324, 326] });
    expect(abiertaPor(mirar(), 0x1000)).toEqual({ laSuya: 254, vecinas: [] });
    expect(abiertaPor(hacer(mirar(), { tipo: 'escribir-direccion', direccion: 0n }), 0x1003)).toBeNull();
  });
  it('de lejos solo enseñan la suya', () => {
    expect(abiertaPor(mirar({ tablasPorDentro: false }), 0x1003)).toEqual({ laSuya: 325, vecinas: [] });
  });
  it('la línea que se borra sigue a la vista, vacía', () => {
    const quitada = hastaElFinal(
      hacer(mirar(), { tipo: 'mandar', orden: { tipo: 'quitar', nucleo: 0, direccion: X + 4096n } }),
    );
    expect(escritasEn(quitada, 0x1003)).toEqual([324, 325]);
    expect(abiertaPor(quitada, 0x1003)?.vecinas).toEqual([324, 326]);
  });
  it.each([true, false])(
    'una tabla que se apunta a sí misma enseña las dos líneas que se leen de ella',
    (porDentro) => {
      // Con ese bit a cero, la línea 254 de la raíz lleva otra vez a la raíz.
      const enBucle = hacer(mirar({ tablasPorDentro: porDentro }), {
        tipo: 'cambiar-bit-de-linea',
        marco: 0x1000,
        linea: 254,
        bit: 12,
      });
      const [, segunda] = elCamino(enBucle).leidas;
      expect(segunda?.marco).toBe(0x1000);
      expect(abiertaPor(enBucle, 0x1000)).toEqual({ laSuya: 254, vecinas: [segunda?.linea] });
      expect(motor.examinar(enBucle, 'tabla-1000')?.partes).toContain(`tabla-1000/linea-${segunda?.linea}`);
    },
  );
  it('quien recuerda dónde está una tabla sigue por ella, y la línea que lee no se señala si está cerrada', () => {
    // La raíz deja de llevar a ningún sitio después de que el núcleo se haya aprendido el camino.
    let estado = hacer(
      hastaElFinal(mirar()),
      { tipo: 'cambiar-bit-de-linea', marco: 0x1000, linea: 254, bit: 0 },
      { tipo: 'mandar', orden: acceder(X + 4096n) },
    );
    const leidas: { readonly seVe: boolean; readonly piezas: readonly string[] }[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      const paso = motor.reducir(estado, accion);
      ({ estado } = paso);
      for (const suceso of paso.sucesos)
        if (suceso.tipo === 'linea-lleva-a-pagina') {
          leidas.push({ seVe: suceso.seVe, piezas: motor.narrar(suceso).piezas ?? [] });
        }
    }
    expect(leidas).toEqual([{ seVe: false, piezas: ['nucleo-0/tarea', 'cuentas'] }]);
  });
  it('un bit que se cambia en una línea cerrada no se señala', () => {
    const seVe = (marco: number, linea: number) =>
      motor.reducir(mirar(), { tipo: 'cambiar-bit-de-linea', marco, linea, bit: 1 }).sucesos;
    expect([seVe(0x1003, 325), seVe(0x1003, 326), seVe(0x1003, 400)]).toMatchObject([
      [{ seVe: true }],
      [{ seVe: true }],
      [{ seVe: true }],
    ]);
    const deLejos = mirar({ tablasPorDentro: false });
    expect(
      motor.reducir(deLejos, { tipo: 'cambiar-bit-de-linea', marco: 0x1003, linea: 326, bit: 1 }).sucesos,
    ).toMatchObject([{ seVe: false }]);
  });
});

describe('lo que se apunta de cada acceso', () => {
  it('por dónde ha pasado y cuántas líneas habría leído sin recordar nada', () => {
    const { hechos } = hastaElFinal(partir(SOLO_X, [acceder(X), acceder(X), acceder(1n << 63n)]));
    expect(
      hechos.map(({ leidas, sinAtajos, bits }) => [leidas.map(({ linea }) => linea), sinAtajos, bits]),
    ).toEqual([
      [[254, 232, 145, 325], 4, 12],
      [[], 4, 12],
      [[], 0, null],
    ]);
  });
  it('en una página grande, lo que hay es lo mismo en todos sus marcos', () => {
    const grande = pagina(0x4000_0000n, 0x400, { bits: 21 });
    const { hechos } = hastaElFinal(
      partir([proceso('A', 1, [grande])], [acceder(0x4000_0000n), acceder(0x4000_5008n)]),
    );
    expect(hechos.map(({ fisica, bits, contenido }) => [fisica, bits, contenido])).toEqual([
      [0x40_0000n, 21, 'lo de 0x400'],
      [0x40_5008n, 21, 'lo de 0x400'],
    ]);
  });
});
