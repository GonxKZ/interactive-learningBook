import { describe, expect, it } from 'vitest';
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
const [, pml4, pdpt, pd, pt, otraPt] = motor.piezas(estado);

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
      padre: null,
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
      padre: null,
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
