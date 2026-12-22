import { describe, expect, it } from 'vitest';
import { cuentaDelGrupo, cuentasDe, disponible, ocupada } from './cuentas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const base: Configuracion = {
  total: 1000,
  sistema: 100,
  maximo: null,
  trozos: 10,
  propia: 4,
  copias: 4,
  cache: 0,
  guion: [],
};
const tras = (configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...base, ...configuracion }),
  );
const suceso = (configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): unknown => {
  const accion = acciones.at(-1);
  if (accion === undefined) return null;
  return motor.reducir(tras(configuracion, ...acciones.slice(0, -1)), accion).sucesos[0];
};

describe('cerrar', () => {
  it('deja disponible la memoria única de la copia cerrada', () => {
    expect(suceso({}, { tipo: 'cerrar', proceso: 4 })).toMatchObject({
      tipo: 'cierra',
      proceso: 4,
      liberada: 4,
      antes: { residente: 104, proporcional: 29, unica: 4 },
    });
  });

  it('la última se lleva la tabla entera', () => {
    const [una, otra, tercera] = [2, 3, 4].map((proceso): Accion => ({ tipo: 'cerrar', proceso }));
    if (una === undefined || otra === undefined || tercera === undefined) throw new Error('faltan acciones');
    expect(suceso({}, una, otra, tercera, { tipo: 'cerrar', proceso: 1 })).toMatchObject({ liberada: 104 });
  });

  it('avisa si esa copia no está abierta', () => {
    expect(suceso({}, { tipo: 'cerrar', proceso: 9 })).toMatchObject({
      tipo: 'no-esta',
      proceso: 9,
      piezas: [],
    });
  });
});

describe('abrir otra copia', () => {
  it('comparte la tabla de la primera que siga abierta y gasta solo lo suyo', () => {
    const estado = tras({}, { tipo: 'cerrar', proceso: 1 }, { tipo: 'abrir' });
    expect(estado.procesos.map(({ n }) => n)).toEqual([2, 3, 4, 5]);
    expect(ocupada(estado)).toBe(116);
  });

  it('si no queda ninguna, carga una tabla nueva', () => {
    expect(ocupada(tras({ copias: 0 }, { tipo: 'abrir' }))).toBe(104);
    expect(suceso({ copias: 0 }, { tipo: 'abrir' })).toMatchObject({ tipo: 'abre', gastada: 104, de: null });
  });

  it('no cabe si pasa del máximo del grupo, y nada cambia', () => {
    const justo = { maximo: 118 };
    expect(suceso(justo, { tipo: 'abrir' })).toMatchObject({
      tipo: 'no-cabe',
      hacen: 4,
      quedan: 2,
    });
    expect(tras(justo, { tipo: 'abrir' })).toEqual(tras(justo));
  });

  it('tampoco cabe si se acaba la memoria de la máquina', () => {
    expect(suceso({ total: 217 }, { tipo: 'abrir' })).toMatchObject({ tipo: 'no-cabe', quedan: 1 });
  });

  it('antes de rendirse, se quita sitio a los archivos leídos', () => {
    const estado = tras({ maximo: 200, cache: 84 }, { tipo: 'abrir' });
    expect([estado.procesos.length, estado.cache, cuentaDelGrupo(estado)]).toEqual([5, 80, 200]);
  });
});

describe('escribir en la tabla', () => {
  it('le da al que escribe una copia de ese trozo', () => {
    const estado = tras({}, { tipo: 'escribir', proceso: 2, trozo: 0 });
    expect(ocupada(estado)).toBe(126);
    expect(cuentasDe(estado, 2)?.unica).toBe(14);
    expect(cuentasDe(estado, 1)?.proporcional).toBeCloseTo(4 + 90 / 4 + 10 / 3, 9);
  });

  it('no copia nada si ya era el único que lo veía', () => {
    const escribir: Accion = { tipo: 'escribir', proceso: 2, trozo: 0 };
    expect(suceso({}, escribir, escribir)).toMatchObject({ tipo: 'escribe-en-lo-suyo' });
  });

  it('necesita sitio para la copia', () => {
    expect(suceso({ maximo: 120 }, { tipo: 'escribir', proceso: 2, trozo: 0 })).toMatchObject({
      tipo: 'no-cabe',
      hacen: 10,
      quedan: 4,
    });
  });

  it('avisa si el proceso o el trozo no existen', () => {
    expect(suceso({}, { tipo: 'escribir', proceso: 9, trozo: 0 })).toMatchObject({ tipo: 'no-esta' });
    expect(suceso({}, { tipo: 'escribir', proceso: 1, trozo: 10 })).toMatchObject({ tipo: 'sin-trozo' });
  });
});

describe('leer archivos', () => {
  it('sube la cuenta del grupo y no baja la memoria disponible', () => {
    const antes = tras({});
    const despues = tras({}, { tipo: 'leer', mib: 200 });
    expect(cuentaDelGrupo(despues) - cuentaDelGrupo(antes)).toBe(200);
    expect(disponible(despues)).toBe(disponible(antes));
  });

  it('no pasa del máximo: lo nuevo ocupa el sitio de lo viejo', () => {
    expect(cuentaDelGrupo(tras({ maximo: 300 }, { tipo: 'leer', mib: 500 }))).toBe(300);
    expect(suceso({ maximo: 300 }, { tipo: 'leer', mib: 500 })).toMatchObject({
      tipo: 'lee',
      guardados: 184,
    });
  });

  it('no hay nada que hacer si se piden cero', () => {
    expect(suceso({}, { tipo: 'leer', mib: 0 })).toMatchObject({ tipo: 'sin-leer' });
    expect(tras({}, { tipo: 'leer', mib: -5 })).toEqual(tras({}));
  });
});

describe('poner un máximo al grupo', () => {
  it('expulsa archivos hasta que el grupo cabe', () => {
    const estado = tras({ cache: 200 }, { tipo: 'maximo', mib: 150 });
    expect([estado.maximo, estado.cache]).toEqual([150, 34]);
  });

  it('si ni así cabe, el sistema mata copias, y como lo compartido se queda, una puede no bastar', () => {
    const escribir: Accion = { tipo: 'escribir', proceso: 3, trozo: 0 };
    const poner: Accion = { tipo: 'maximo', mib: 120 };
    const estado = tras({}, escribir, poner);
    expect(estado.procesos.map(({ n }) => n)).toEqual([1, 2]);
    expect(cuentaDelGrupo(estado)).toBe(108);
    expect(motor.reducir(tras({}, escribir), poner).sucesos).toMatchObject([
      { tipo: 'nuevo-maximo', mib: 120, expulsados: 0 },
      { tipo: 'mata', proceso: 4, residente: 104, liberada: 4 },
      { tipo: 'mata', proceso: 3, residente: 104, liberada: 14 },
    ]);
  });

  it('se puede quitar', () => {
    expect(tras({ maximo: 200 }, { tipo: 'maximo', mib: null }).maximo).toBeNull();
    expect(suceso({}, { tipo: 'maximo', mib: null })).toMatchObject({ tipo: 'mismo-maximo' });
  });
});

describe('las preguntas', () => {
  const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

  it('cada una tiene su cifra', () => {
    const estado = tras({ cache: 50, maximo: 400 });
    expect(valor(estado, 'pregunta-cerrar')).toBe('4 MiB');
    expect(valor(estado, 'pregunta-entre-todas')).toBe('116 MiB');
    expect(valor(estado, 'pregunta-otra-mas')).toBe('4 MiB');
    expect(valor(estado, 'pregunta-cuantas-caben')).toBe('71 más');
  });

  it('sin copias abiertas, abrir una cuesta la tabla entera', () => {
    const vacia = tras({ copias: 0 });
    expect(valor(vacia, 'pregunta-cerrar')).toBe('ninguna abierta');
    expect(valor(vacia, 'pregunta-otra-mas')).toBe('104 MiB');
    expect(valor(vacia, 'pregunta-cuantas-caben')).toBe('200');
  });
});

describe('las piezas', () => {
  it('un proceso enseña sus tres cuentas con el nombre que tienen en Linux', () => {
    expect(motor.examinar(tras({}), 'proceso-2')?.cifras).toEqual([
      { nombre: 'Residente (Rss)', valor: '104 MiB', categoria: 'ilustracion' },
      { nombre: 'Proporcional (Pss)', valor: '29 MiB', categoria: 'ilustracion' },
      { nombre: 'Única (Private)', valor: '4 MiB', categoria: 'ilustracion' },
    ]);
  });

  it('un trozo dice cuántos lo ven', () => {
    expect(motor.examinar(tras({}), 'trozo-1')?.valor).toBe('lo ven 4 procesos');
    expect(motor.examinar(tras({ copias: 1 }), 'trozo-1')?.valor).toBe('lo ve un proceso');
    expect(motor.examinar(tras({}), 'trozo-11')).toBeNull();
  });

  it('redondea con un decimal y coma', () => {
    const estado = tras({}, { tipo: 'cerrar', proceso: 4 });
    expect(motor.examinar(estado, 'proceso-1')?.cifras?.[1]?.valor).toBe('37,3 MiB');
  });

  it('no hay más piezas que las que existen', () => {
    for (const id of ['proceso-5', 'trozo-0', 'pregunta-nada', 'otra']) {
      expect(motor.examinar(tras({}), id)).toBeNull();
    }
  });
});

describe('el guion', () => {
  it('gasta el paso aunque no quepa', () => {
    const inicio = motor.iniciar({ ...base, maximo: 116, guion: [{ tipo: 'abrir' }] });
    expect(motor.siguiente(inicio)).toEqual({ tipo: 'abrir' });
    expect(motor.siguiente(motor.reducir(inicio, { tipo: 'abrir' }).estado)).toBeNull();
  });
});
