import { describe, expect, it } from 'vitest';
import { idDeTabla } from './identificadores.ts';
import { motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

/** La página de `x`: líneas 170, 341, 170 y 344. La segunda está al lado, y la tercera, a 2 MiB. */
const X = 0x555555558;
const poner = (desde: number, salto: number): Accion => ({ tipo: 'poner-varias', desde, cuantas: 2, salto });

function con(...acciones: readonly Accion[]): Estado {
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ guion: [] }),
  );
}

const estado = con(poner(X, 1), { tipo: 'poner-varias', desde: X + 512, cuantas: 1, salto: 1 });
const [pml4, pdpt, pd, pt, otraPt] = estado.tablas.map(idDeTabla);

/** Lo que enseña una pieza. Las explicaciones se miran aparte. */
function ver(id: string | undefined): object | null {
  const pieza = motor.examinar(estado, id ?? '');
  if (pieza === null) return null;
  const { nombre, valor, padre, partes, relaciones, termino, cifras = [] } = pieza;
  return {
    nombre,
    valor,
    padre,
    partes,
    termino,
    relaciones: relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`),
    cifras: cifras.map((cifra) => `${cifra.nombre}: ${cifra.valor}`),
  };
}

const explica = (id: string | undefined): string => motor.examinar(estado, id ?? '')?.explicacion ?? '';

describe('las tablas', () => {
  it('van de la primera a las últimas', () => {
    expect([pml4, pdpt, pd]).toEqual(['tabla-3-0', 'tabla-2-170', `tabla-1-${170 * 512 + 341}`]);
  });

  it.each([
    [pml4, 'La PML4', '1 línea ocupada de 512', '256 TiB', [170]],
    [pdpt, 'La PDPT de `0x550000000000`', '1 línea ocupada de 512', '512 GiB', [341]],
    [pd, 'La PD de `0x555540000000`', '2 líneas ocupadas de 512', '1 GiB', [170, 171]],
    [pt, 'La PT de `0x555555400000`', '2 líneas ocupadas de 512', '2 MiB', [344, 345]],
    [otraPt, 'La PT de `0x555555600000`', '1 línea ocupada de 512', '2 MiB', [344]],
  ] as const)('%s dice cuántas líneas usa y cuánto cubre', (id, nombre, valor, cubre, lineas) => {
    expect(ver(id)).toEqual({
      nombre,
      valor,
      padre: id === pt || id === otraPt ? 'piso-0' : null,
      partes: lineas.map((linea) => `${id ?? ''}/linea-${linea}`),
      termino: 'tabla-de-paginas',
      relaciones: [],
      cifras: ['Ocupa: 4 KiB', `Cubre: ${cubre}`],
    });
  });

  it('cada una cuenta por qué existe', () => {
    expect(explica(pml4)).toContain('CR3');
    expect(explica(pdpt)).toContain('los 512 GiB que cubre');
    expect(explica(pd)).toContain('del GiB que cubre');
    expect(explica(pt)).toContain('cubre 2 MiB');
  });

  it('dicen de dónde sale lo que ocupan', () => {
    expect(motor.examinar(estado, 'tabla-3-0')?.cifras?.[0]?.cita).toEqual({
      recurso: 'intel-2026-sdm-vol3a',
      lugar: '§5.5.4',
    });
  });
});

describe('las líneas', () => {
  it.each([
    [pml4, 170, 'PML4', 'la PDPT de `0x550000000000`', pdpt, '512 GiB'],
    [pdpt, 341, 'PDPT de `0x550000000000`', 'la PD de `0x555540000000`', pd, '1 GiB'],
    [pd, 170, 'PD de `0x555540000000`', 'la PT de `0x555555400000`', pt, '2 MiB'],
    [pd, 171, 'PD de `0x555540000000`', 'la PT de `0x555555600000`', otraPt, '2 MiB'],
    [pt, 345, 'PT de `0x555555400000`', 'la página `0x555555559000`', `pagina-${X + 1}`, '4 KiB'],
  ] as const)('en %s, la %i lleva a su sitio', (tabla, linea, siglas, lleva, hacia, cubre) => {
    const id = `${tabla ?? ''}/linea-${linea}`;
    expect(ver(id)).toEqual({
      nombre: `La línea ${linea} de la ${siglas}`,
      valor: `Lleva a ${lleva}`,
      padre: tabla,
      partes: [],
      termino: 'entrada-de-tabla-de-paginas',
      relaciones: [`apunta ${hacia ?? ''}`],
      cifras: [],
    });
    expect(explica(id)).toBe(
      `Se encarga de ${cubre} de direcciones. Si estuviera vacía, todo eso se daría por vacío sin gastar nada más.`,
    );
    expect(motor.examinar(estado, id)?.relaciones[0]?.explicacion).toContain('dirección física');
  });
});

describe('las páginas y las cuentas', () => {
  it('una página dice sus cuatro líneas y qué tabla la apunta', () => {
    expect(ver(`pagina-${X + 512}`)).toEqual({
      nombre: 'La página `0x555555758000`',
      valor: 'líneas 170, 341, 171 y 344',
      padre: 'paginas',
      partes: [],
      termino: 'pagina',
      relaciones: [`necesita ${otraPt ?? ''}`],
      cifras: ['Ocupa: 4 KiB'],
    });
    expect(explica(`pagina-${X}`)).toContain('Los cuatro números salen de su dirección');
    expect(motor.examinar(estado, `pagina-${X}`)?.relaciones[0]?.explicacion).toContain('en qué marco está');
  });

  it('las cuentas comparan los datos, las tablas y la lista sin cortar', () => {
    expect(ver('cuentas')).toEqual({
      nombre: 'Lo que cuesta',
      valor: '20 KiB de tablas para 12 KiB de datos',
      padre: null,
      partes: [],
      termino: undefined,
      relaciones: [],
      cifras: ['Datos: 12 KiB', 'Tablas: 20 KiB', 'Una lista sin cortar: 512 GiB'],
    });
    expect(explica('cuentas')).toContain('tenga una línea escrita o las 512');
    expect(motor.examinar(estado, 'cuentas')?.cifras?.[2]?.matiz).toContain('48 bits');
  });
});

describe('lo que va junto', () => {
  it('las tablas de un piso, en cuanto hay más de una', () => {
    expect(motor.piezas(estado)).toEqual(['cuentas', pml4, pdpt, pd, 'piso-0', 'paginas']);
    expect(ver('piso-0')).toEqual({
      nombre: 'Las 2 PT',
      valor: '8 KiB entre todas',
      padre: null,
      partes: [pt, otraPt],
      termino: 'tabla-de-paginas',
      relaciones: [],
      cifras: [],
    });
    expect(explica('piso-0')).toContain('caben 1024 líneas, y hay 3 ocupadas.');
    expect(motor.examinar(estado, 'piso-1')).toBeNull();
  });

  it('las páginas, y a cuánto están la primera y la última', () => {
    expect(ver('paginas')).toMatchObject({
      nombre: 'Las 3 páginas',
      valor: '12 KiB de datos',
      padre: null,
      partes: [X, X + 1, X + 512].map((pagina) => `pagina-${pagina}`),
      termino: 'pagina',
    });
    expect(explica('paginas')).toContain('De la primera a la última hay 2 MiB.');
  });

  it('con una sola página no hay ningún grupo', () => {
    const una = con({ tipo: 'poner-varias', desde: X, cuantas: 1, salto: 1 });
    expect(motor.examinar(una, 'paginas')).toBeNull();
    expect(motor.examinar(una, 'piso-0')).toBeNull();
    expect(motor.piezas(una)).toEqual(['cuentas', pml4, pdpt, pd, pt, `pagina-${X}`]);
    expect(motor.examinar(una, pt ?? '')?.padre).toBeNull();
    expect(motor.examinar(una, `pagina-${X}`)?.padre).toBeNull();
  });
});

describe('la página que está entrando', () => {
  /** La segunda página, cuando ya se ha bajado de la PML4 a la PDPT. */
  const aMedias = con(
    { tipo: 'poner-varias', desde: X, cuantas: 1, salto: 1 },
    { tipo: 'poner', pagina: X + 512 },
    { tipo: 'seguir' },
  );
  const de = (id: string) => motor.examinar(aMedias, id);

  it('es una pieza mientras entra, y dice qué toca', () => {
    expect(motor.piezas(aMedias).slice(0, 2)).toEqual(['cuentas', 'la-que-entra']);
    expect(motor.piezas(estado)).not.toContain('la-que-entra');
    expect(motor.examinar(estado, 'la-que-entra')).toBeNull();
    expect(de('la-que-entra')).toMatchObject({
      nombre: 'La página `0x555555758000`, a medio poner',
      valor: 'toca mirar la línea 341 de la PDPT',
      padre: null,
      partes: [3, 2, 1, 0].map((piso) => `la-que-entra/numero-${piso}`),
      relaciones: [],
    });
    const alFinal = ['seguir', 'seguir'].reduce(
      (antes) => motor.reducir(antes, { tipo: 'seguir' }).estado,
      aMedias,
    );
    expect(motor.examinar(alFinal, 'la-que-entra')?.valor).toBe('toca apuntarla en la línea 344 de la PT');
  });

  it.each([
    [3, 'PML4', '170, ya usado', 'del 47 al 39', 'el mismo número aquí pasa', 'tabla-3-0'],
    [2, 'PDPT', '341, el que toca ahora', 'del 38 al 30', 'aquí y en los pisos de encima', 'tabla-2-170'],
    [1, 'PD', '171, sin usar todavía', 'del 29 al 21', 'aquí y en los pisos de encima', pd ?? ''],
    [0, 'PT', '344, sin usar todavía', 'del 20 al 12', 'aquí y en los pisos de encima', null],
  ])('el número %i es el de la %s', (piso, siglas, valor, bits, comparte, tabla) => {
    const numero = de(`la-que-entra/numero-${piso}`);
    expect(numero).toMatchObject({ nombre: `El número de la ${siglas}`, valor, padre: 'la-que-entra' });
    expect(numero?.explicacion).toContain(`Son los bits ${bits} de la dirección.`);
    expect(numero?.explicacion).toContain(comparte);
    expect(numero?.relaciones.map(({ hacia }) => hacia)).toEqual(tabla === null ? [] : [tabla]);
    if (tabla !== null) expect(numero?.relaciones[0]?.explicacion).toContain('qué línea mirar');
  });

  it('no tiene más números que pisos hay', () => {
    expect(de('la-que-entra/numero-4')).toBeNull();
    expect(motor.examinar(estado, 'la-que-entra/numero-3')).toBeNull();
  });
});
