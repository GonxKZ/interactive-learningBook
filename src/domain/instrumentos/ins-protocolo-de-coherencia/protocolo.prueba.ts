import { describe, expect, test } from 'vitest';
import { PROTOCOLOS, atender, empezar, interpretar } from './protocolo.ts';
import type { Acceso, Hecho, Protocolo, Sistema, Variable } from './protocolo.ts';

const JUNTAS: readonly Variable[] = [
  { nombre: 'a', byte: 0 },
  { nombre: 'b', byte: 8 },
];
const SEPARADAS: readonly Variable[] = [
  { nombre: 'a', byte: 0 },
  { nombre: 'b', byte: 64 },
];

const lee = (nucleo: number, variable = 0): Acceso => ({ nucleo, clase: 'lee', variable });
const escribe = (nucleo: number, variable = 0): Acceso => ({ nucleo, clase: 'escribe', variable });

/** Interpreta una partitura y devuelve los estados de una línea después de cada acceso. */
function estados(
  protocolo: Protocolo,
  accesos: readonly Acceso[],
  variables: readonly Variable[] = JUNTAS,
  linea = 0,
): string[] {
  let sistema = empezar(protocolo, 2, variables);
  return accesos.map((acceso) => {
    sistema = atender(sistema, acceso).sistema;
    return sistema.lineas[linea]?.copias.map(({ estado }) => estado).join('') ?? '';
  });
}

function hechos(
  protocolo: Protocolo,
  accesos: readonly Acceso[],
  variables: readonly Variable[] = JUNTAS,
): readonly Hecho[] {
  return interpretar(empezar(protocolo, 2, variables), accesos).hechos;
}

const totales = (sistema: Sistema): Sistema['totales'] => sistema.totales;

describe('los estados de la línea', () => {
  test('MSI: leer deja la línea compartida, escribir la deja modificada y quita la copia ajena', () => {
    expect(estados('msi', [lee(0), lee(1), escribe(0), lee(1), escribe(1)])).toEqual([
      'SI',
      'SS',
      'MI',
      'SS',
      'IM',
    ]);
  });

  test('MESI: quien lee sin que nadie más la tenga se queda la línea en exclusiva', () => {
    expect(estados('mesi', [lee(0), escribe(0), lee(1), lee(0)])).toEqual(['EI', 'MI', 'SS', 'SS']);
    expect(estados('mesi', [lee(0), lee(1)])).toEqual(['EI', 'SS']);
  });

  test('MOESI: quien tiene la línea modificada la comparte y sigue respondiendo de ella', () => {
    expect(estados('moesi', [escribe(0), lee(1), lee(0), escribe(0), lee(1), escribe(1)])).toEqual([
      'MI',
      'OS',
      'OS',
      'MI',
      'OS',
      'IM',
    ]);
  });

  test('MOESI: una línea limpia que se comparte queda compartida, no en propiedad', () => {
    expect(estados('moesi', [lee(0), lee(1)])).toEqual(['EI', 'SS']);
  });

  test('cada línea lleva su cuenta: escribir en una no toca la otra', () => {
    const accesos = [escribe(0, 0), escribe(1, 1)];
    expect(estados('mesi', accesos, SEPARADAS, 0)).toEqual(['MI', 'MI']);
    expect(estados('mesi', accesos, SEPARADAS, 1)).toEqual(['II', 'IM']);
  });
});

describe('lo que ocurre en cada acceso', () => {
  test('un acierto no pide nada', () => {
    const [, segundo] = hechos('msi', [lee(0), lee(0)]);
    expect(segundo).toEqual({
      peticion: null,
      motivo: 'acierto',
      da: null,
      invalidados: [],
      escribeMemoria: false,
      callado: false,
    });
  });

  test('la primera vez, la línea la da la memoria', () => {
    expect(hechos('msi', [lee(0)])[0]).toMatchObject({
      peticion: 'leer',
      motivo: 'primera-vez',
      da: 'memoria',
    });
    expect(hechos('msi', [escribe(1)])[0]).toMatchObject({
      peticion: 'escribir',
      motivo: 'primera-vez',
      da: 'memoria',
    });
  });

  test('escribir en una línea compartida pide permiso sin que viaje el dato', () => {
    expect(hechos('msi', [lee(0), lee(1), escribe(0)])[2]).toMatchObject({
      peticion: 'escribir',
      motivo: 'permiso',
      da: null,
      invalidados: [1],
    });
  });

  test('en MSI, leer y escribir cuesta dos peticiones aunque nadie más mire', () => {
    expect(hechos('msi', [lee(0), escribe(0)]).map(({ peticion }) => peticion)).toEqual(['leer', 'escribir']);
  });

  test('en MESI, la segunda se ahorra: pasa de exclusiva a modificada sin avisar', () => {
    expect(hechos('mesi', [lee(0), escribe(0)])[1]).toMatchObject({
      peticion: null,
      motivo: 'acierto',
      callado: true,
    });
  });

  test('escribir en una línea ya modificada no es un paso callado, es un acierto corriente', () => {
    expect(hechos('mesi', [escribe(0), escribe(0)])[1]).toMatchObject({ callado: false });
  });

  test('leer lo que otro tiene modificado escribe en memoria con MSI y MESI, y no con MOESI', () => {
    for (const [protocolo, escribeMemoria] of [
      ['msi', true],
      ['mesi', true],
      ['moesi', false],
    ] as const) {
      expect(hechos(protocolo, [escribe(0), lee(1)])[1]).toMatchObject({ da: 0, escribeMemoria });
    }
  });

  test('pedir para escribir lo que otro tiene modificado no pasa por la memoria', () => {
    for (const protocolo of PROTOCOLOS) {
      expect(hechos(protocolo, [escribe(0), escribe(1)])[1]).toMatchObject({
        da: 0,
        invalidados: [0],
        escribeMemoria: false,
      });
    }
  });

  test('una línea compartida limpia la da la memoria, y una en propiedad, su dueño', () => {
    const tres = (protocolo: Protocolo, accesos: readonly Acceso[]): Hecho | undefined =>
      interpretar(empezar(protocolo, 3, JUNTAS), accesos).hechos.at(-1);
    expect(tres('mesi', [escribe(0), lee(1), lee(2)])?.da).toBe('memoria');
    expect(tres('moesi', [escribe(0), lee(1), lee(2)])?.da).toBe(0);
    expect(tres('mesi', [lee(0), lee(2)])?.da).toBe(0);
  });
});

describe('por qué se vuelve a pedir una línea perdida', () => {
  test('si el otro cambió lo mismo que buscas, los dos comparten de verdad', () => {
    expect(hechos('mesi', [lee(0, 0), escribe(1, 0), lee(0, 0)])[2]?.motivo).toBe('verdadera');
  });

  test('si el otro cambió su variable y tú buscas la tuya, solo comparten la línea', () => {
    expect(hechos('mesi', [lee(0, 0), escribe(1, 1), lee(0, 0)])[2]?.motivo).toBe('falsa');
  });

  test('con cada variable en su línea, el mismo programa no vuelve a pedir nada', () => {
    const accesos = [escribe(0, 0), escribe(1, 1), escribe(0, 0), escribe(1, 1)];
    const { sistema } = interpretar(empezar('mesi', 2, SEPARADAS), accesos);
    expect(totales(sistema)).toEqual({
      peticiones: 2,
      invalidaciones: 0,
      entreCaches: 0,
      escriturasEnMemoria: 0,
      falsas: 0,
      verdaderas: 0,
    });
  });
});

describe('las cuentas', () => {
  test('dos contadores en la misma línea, a turnos', () => {
    const accesos = [escribe(0, 0), escribe(1, 1), escribe(0, 0), escribe(1, 1)];
    const { sistema } = interpretar(empezar('mesi', 2, JUNTAS), accesos);
    expect(totales(sistema)).toEqual({
      peticiones: 4,
      invalidaciones: 3,
      entreCaches: 3,
      escriturasEnMemoria: 0,
      falsas: 2,
      verdaderas: 0,
    });
  });

  test('uno escribe y otro lee, a turnos: MOESI no escribe en memoria', () => {
    const accesos = [escribe(0), lee(1), escribe(0), lee(1), escribe(0), lee(1)];
    const cuenta = (protocolo: Protocolo): Sistema['totales'] =>
      totales(interpretar(empezar(protocolo, 2, JUNTAS), accesos).sistema);
    expect(cuenta('msi')).toMatchObject({ escriturasEnMemoria: 3, verdaderas: 2, entreCaches: 3 });
    expect(cuenta('mesi')).toMatchObject({ escriturasEnMemoria: 3, peticiones: 6 });
    expect(cuenta('moesi')).toMatchObject({ escriturasEnMemoria: 0, peticiones: 6 });
  });
});

describe('los datos', () => {
  test('cada escritura deja el número siguiente, y la copia invalidada conserva el viejo', () => {
    const { sistema } = interpretar(empezar('mesi', 2, JUNTAS), [lee(1), escribe(0), escribe(0)]);
    const [linea] = sistema.lineas;
    expect(linea?.copias).toEqual([
      { estado: 'M', valores: [2, 0] },
      { estado: 'I', valores: [0, 0] },
    ]);
    expect(linea?.memoria).toEqual([0, 0]);
  });

  test('un núcleo que nunca ha tenido la línea no guarda ningún valor', () => {
    const { sistema } = interpretar(empezar('mesi', 2, JUNTAS), [lee(0)]);
    expect(sistema.lineas[0]?.copias[1]).toEqual({ estado: 'I', valores: null });
  });
});

describe('accesos que no tienen sentido', () => {
  test.each([
    ['un núcleo que no existe', lee(2)],
    ['una variable que no existe', lee(0, 5)],
  ])('%s no cambia nada', (_, acceso) => {
    const sistema = empezar('mesi', 2, JUNTAS);
    expect(atender(sistema, acceso)).toEqual({ sistema, hecho: null });
  });
});
