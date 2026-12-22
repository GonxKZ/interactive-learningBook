/** Qué contesta cada pieza cuando el lector la señala. */
import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { iniciar, reducir } from './reducir.ts';
import type { AccionDeSucesos, ConfiguracionDeSucesos, EstadoDeSucesos, Peticion } from './tipos.ts';

const pide = (conexion: number, en: number, bytes: number, mas: Partial<Peticion> = {}): Peticion => ({
  conexion,
  trozos: [{ en, bytes }],
  disco: 0,
  calculo: 0,
  ...mas,
});

const montar = (cambios: Partial<ConfiguracionDeSucesos>): EstadoDeSucesos =>
  iniciar({
    modo: 'reactor',
    conexiones: 3,
    hilos: 1,
    grupo: 0,
    nucleos: 1,
    aviso: 'nivel',
    apurar: false,
    avisosPorVez: 8,
    bufer: 512,
    peticiones: [pide(1, 10, 900)],
    ...cambios,
  });

const SIGUE: AccionDeSucesos = { tipo: 'sigue' };
function tras(estado: EstadoDeSucesos, pasos: number): EstadoDeSucesos {
  let actual = estado;
  for (let paso = 0; paso < pasos; paso += 1) ({ estado: actual } = reducir(actual, SIGUE));
  return actual;
}

function pieza(estado: EstadoDeSucesos, id: string): PiezaViva {
  const suya = examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
const valor = (estado: EstadoDeSucesos, id: string): string => pieza(estado, id).valor;
const valores = (estado: EstadoDeSucesos, id: string, pasos: number): readonly string[] =>
  Array.from({ length: pasos + 1 }, (_, paso) => valor(tras(estado, paso), id));
const vinculos = (estado: EstadoDeSucesos, id: string): readonly string[] =>
  pieza(estado, id).relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`);
const cifraDe = (estado: EstadoDeSucesos, nombre: string): string | undefined =>
  pieza(estado, 'cuentas').cifras?.find((una) => una.nombre === nombre)?.valor;

describe('qué piezas hay', () => {
  it.each([
    [{ modo: 'reactor' }, ['cuentas', 'lista', 'hilo-1']],
    [{ modo: 'reactor', grupo: 2 }, ['cuentas', 'lista', 'encargos', 'hilo-1', 'hilo-2', 'hilo-3']],
    [{ modo: 'proactor' }, ['cuentas', 'pedidas', 'hechas', 'hilo-1']],
    [{ modo: 'hilo-por-cliente', hilos: 1 }, ['cuentas', 'puerta', 'hilo-1']],
    [{ modo: 'hilo-por-cliente', hilos: 3 }, ['cuentas', 'hilo-1', 'hilo-2', 'hilo-3']],
  ] as const)('%o', (cambios, suyas) => {
    expect(piezas(montar(cambios))).toEqual([...suyas, 'conexion-1', 'conexion-2', 'conexion-3']);
  });

  it('las que no son de este servidor, o no existen, no se pueden examinar', () => {
    const estado = montar({});
    for (const id of [
      'hechas',
      'puerta',
      'encargos',
      'hilo-0',
      'hilo-2',
      'hilo-01',
      'hilo-',
      'conexion-4',
      'sistema-0',
      'bufer-1',
      'nada',
    ])
      expect(examinar(estado, id)).toBeNull();
  });
});

describe('una conexión', () => {
  it('cuenta por dónde va su petición', () => {
    expect(valores(montar({}), 'conexion-2', 7)).toEqual([
      'callada',
      'el programa tiene 0 de 900 bytes',
      'el programa tiene 0 de 900 bytes',
      'el programa tiene 0 de 900 bytes',
      'el programa tiene 512 de 900 bytes',
      'el programa tiene 512 de 900 bytes',
      'el programa tiene toda la petición',
      'contestada en 13 µs',
    ]);
  });

  it('dice que espera al disco mientras el sistema hace esa lectura', () => {
    const conDisco = montar({ modo: 'proactor', peticiones: [pide(1, 10, 300, { disco: 1000 })] });
    expect(valores(conDisco, 'conexion-2', 4)).toEqual([
      'callada',
      'el programa tiene 0 de 300 bytes',
      'el programa tiene 0 de 300 bytes',
      'espera al disco',
      'el programa tiene toda la petición',
    ]);
  });

  it('distingue al cliente que no ha acabado de hablar del que espera', () => {
    const aMedias = reducir(montar({}), { tipo: 'habla', conexion: 2, clase: 'a-medias' }).estado;
    expect(valor(aMedias, 'conexion-3')).toBe(
      'el programa tiene 0 de 600 bytes, y el cliente no los ha mandado todos',
    );
    const entera = reducir(aMedias, { tipo: 'habla', conexion: 2, clase: 'corta' }).estado;
    expect(valor(entera, 'conexion-3')).toBe('el programa tiene 0 de 600 bytes');
  });

  it('dice si se ha quedado olvidada', () => {
    const final = tras(montar({ aviso: 'flanco' }), 4);
    expect(valor(final, 'conexion-2')).toBe('olvidada, con datos sin leer');
    expect(vinculos(final, 'conexion-2')).toEqual([]);
  });

  it('dice si el cliente ha colgado, y si ya está cerrada por eso', () => {
    const { estado } = reducir(montar({}), { tipo: 'cuelga', conexion: 2 });
    expect(valor(estado, 'conexion-3')).toBe('el cliente ha colgado');
    expect(valor(estado, 'sistema-3')).toBe('vacío, y el cliente ha colgado');
    expect(valor(tras(estado, 3), 'conexion-3')).toBe('cerrada, porque el cliente colgó');
  });

  it('señala a quien la tiene esperando', () => {
    const enLaPuerta = tras(montar({ modo: 'hilo-por-cliente' }), 1);
    expect(vinculos(enLaPuerta, 'conexion-2')).toEqual(['espera puerta']);
    expect(vinculos(enLaPuerta, 'puerta')).toEqual(['apunta conexion-2', 'apunta conexion-3']);
    const conSuHilo = tras(montar({ modo: 'hilo-por-cliente', hilos: 3 }), 1);
    expect(vinculos(conSuHilo, 'conexion-2')).toEqual(['espera hilo-2']);
    expect(pieza(conSuHilo, 'conexion-2').explicacion).toContain('lleva 0 µs esperando');
  });

  it('al cerrarse se queda sin partes', () => {
    const final = tras(montar({}), 7);
    expect(pieza(final, 'conexion-2').partes).toEqual([]);
    expect(examinar(final, 'sistema-2')).toBeNull();
    expect(examinar(final, 'bufer-2')).toBeNull();
  });
});

describe('los dos búferes', () => {
  it('en el reactor, el programa aparta el suyo cuando ya ha leído algo', () => {
    const estado = montar({});
    expect(valores(estado, 'sistema-2', 6)).toEqual([
      'vacío',
      '900 bytes',
      '900 bytes',
      '900 bytes',
      '388 bytes',
      '388 bytes',
      'vacío',
    ]);
    expect(pieza(estado, 'conexion-2').partes).toEqual(['sistema-2']);
    expect(pieza(tras(estado, 4), 'conexion-2').partes).toEqual(['sistema-2', 'bufer-2']);
    expect(valor(tras(estado, 4), 'bufer-2')).toBe('512 bytes');
  });

  it('en el proactor ya está puesto, y se llena antes de que el programa se entere', () => {
    const estado = montar({ modo: 'proactor', peticiones: [pide(1, 10, 300)] });
    expect(valor(estado, 'bufer-2')).toBe('vacío');
    expect(vinculos(estado, 'sistema-2')).toEqual(['alimenta bufer-2']);
    const lleno = tras(estado, 1);
    expect(valor(lleno, 'bufer-2')).toBe('300 bytes');
    expect(valor(lleno, 'conexion-2')).toBe('el programa tiene 0 de 300 bytes');
    expect(pieza(lleno, 'bufer-2').explicacion).toContain('El sistema ya ha copiado aquí');
    expect(vinculos(lleno, 'sistema-2')).toEqual([]);
  });
});

describe('un hilo', () => {
  it('dice qué está haciendo', () => {
    const conDisco = [pide(1, 10, 300, { disco: 100, calculo: 100 })];
    expect(valores(montar({ peticiones: conDisco }), 'hilo-1', 8)).toEqual([
      'duerme, espera un aviso',
      'se pone en marcha',
      'recoge las novedades',
      'lee la conexión 2',
      'duerme, espera al disco',
      'se pone en marcha',
      'calcula para la conexión 2',
      'contesta a la conexión 2',
      'duerme, espera un aviso',
    ]);
  });

  it('señala lo que espera, o las conexiones que tiene por delante', () => {
    const dos = montar({ peticiones: [pide(1, 10, 300), pide(0, 10, 300)] });
    expect(vinculos(dos, 'hilo-1')).toEqual(['espera lista']);
    expect(vinculos(tras(dos, 4), 'hilo-1')).toEqual(['alimenta conexion-2', 'alimenta conexion-1']);
    expect(vinculos(montar({ modo: 'proactor' }), 'hilo-1')).toEqual(['espera hechas']);
    expect(vinculos(montar({ grupo: 1 }), 'hilo-2')).toEqual(['espera encargos']);
    expect(vinculos(montar({ modo: 'hilo-por-cliente' }), 'hilo-1')).toEqual(['espera conexion-1']);
  });

  it('se llama por lo que hace, y dice cuánto lleva dormido', () => {
    const estado = montar({ grupo: 1 });
    expect([pieza(estado, 'hilo-1').nombre, pieza(estado, 'hilo-2').nombre]).toEqual([
      'El hilo',
      'Trabajador 1',
    ]);
    const cada = montar({ modo: 'hilo-por-cliente', hilos: 3 });
    expect(pieza(cada, 'hilo-3').nombre).toBe('Hilo 3');
    expect(valor(cada, 'hilo-3')).toBe('duerme, espera la conexión 3');
    expect(pieza(cada, 'hilo-3').explicacion).not.toContain('Lleva dormido');
    expect(pieza(tras(cada, 1), 'hilo-3').explicacion).toContain('Lleva dormido 10 µs.');
  });

  it('espera turno si no hay núcleo, y termina si no le queda nadie', () => {
    const estado = montar({
      modo: 'hilo-por-cliente',
      hilos: 3,
      peticiones: [pide(0, 10, 300), pide(1, 10, 300)],
    });
    expect(valor(tras(estado, 2), 'hilo-2')).toBe('espera un núcleo libre');
    expect(valor(tras(estado, 5), 'hilo-1')).toBe('ha terminado');
  });

  it('encarga lo que tarda', () => {
    const estado = montar({ grupo: 1, peticiones: [pide(1, 10, 300, { calculo: 100 })] });
    expect(valor(tras(estado, 4), 'hilo-1')).toBe('encarga la conexión 2');
  });
});

describe('las colas y las cuentas', () => {
  it('cada cola apunta a sus conexiones', () => {
    const lista = tras(montar({}), 1);
    expect([valor(montar({}), 'lista'), valor(lista, 'lista')]).toEqual(['vacía', '1']);
    expect(vinculos(lista, 'lista')).toEqual(['apunta conexion-2']);
    const pro = montar({
      modo: 'proactor',
      peticiones: [pide(1, 10, 300, { calculo: 100 }), pide(0, 10, 300)],
    });
    expect(pieza(tras(pro, 1), 'hechas').relaciones[0]?.explicacion).toBe('Hecho: lectura de la conexión 2.');
    // Mientras calcula la segunda, la respuesta de la primera ya está pedida.
    const alReves = montar({
      modo: 'proactor',
      peticiones: [pide(0, 10, 300), pide(1, 10, 300, { calculo: 100 })],
    });
    expect(pieza(tras(alReves, 4), 'pedidas').relaciones.map(({ explicacion }) => explicacion)).toEqual([
      'Pedido: respuesta a la conexión 1.',
    ]);
  });

  it('las cuentas dicen lo que ha costado', () => {
    const final = tras(montar({}), 7);
    expect(valor(final, 'cuentas')).toBe('1 contestada');
    expect(cifraDe(final, 'Clientes sin respuesta')).toBe('0');
    // Dos veces pregunta, dos lee, una contesta y la última se duerme.
    expect(cifraDe(final, 'Llamadas al sistema')).toBe('5');
    expect(cifraDe(final, 'Veces que se despierta un hilo')).toBe('1');
    expect(cifraDe(final, 'Hilos despiertos ahora')).toBe('0 de 1');
    expect(cifraDe(montar({ modo: 'proactor' }), 'Búferes apartados por el programa')).toBe('3, 1536 bytes');
  });
});
