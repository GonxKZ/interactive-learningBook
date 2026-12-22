import { describe, expect, it } from 'vitest';
import { disponer, PROGRAMAS } from './disposicion.ts';
import type { Disposicion, Mundo } from './disposicion.ts';

const mundo: Mundo = { cuantas: 6, semilla: 7, clases: 3, bytesFrios: 0, barajados: false };

const bloque = (disposicion: Disposicion, id: string) => {
  const encontrado = disposicion.bloques.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`No hay ningún bloque «${id}»`);
  return encontrado;
};
const ficha = (disposicion: Disposicion, particula: number) => {
  const encontrada = disposicion.fichas[particula];
  if (encontrada === undefined) throw new Error(`No hay ninguna partícula ${particula}`);
  return encontrada;
};

describe('la jerarquía de clases', () => {
  const objetos = disponer('objetos', mundo);

  it('pide primero el array de punteros y después un objeto por partícula', () => {
    expect(bloque(objetos, 'punteros')).toMatchObject({ direccion: objetos.base + 16, bytes: 48 });
    expect(bloque(objetos, 'objeto-0')).toMatchObject({ direccion: objetos.base + 16 + 64, bytes: 56 });
  });

  it('redondea cada objeto al alineamiento del puntero a la tabla virtual', () => {
    expect([0, 1, 2].map((i) => bloque(objetos, `objeto-${i}`).bytes)).toEqual([56, 56, 64]);
  });

  it('separa los objetos lo que ocupa cada uno con la cabecera de malloc, de 16 en 16', () => {
    const direcciones = [0, 1, 2, 3].map((i) => bloque(objetos, `objeto-${i}`).direccion);
    expect(direcciones.map((una) => una - (direcciones[0] ?? 0))).toEqual([0, 64, 128, 208]);
  });

  it('llega a cada partícula por su puntero, su puntero a la tabla virtual y la entrada de la tabla', () => {
    const { llegar } = ficha(objetos, 4);
    expect(llegar.map(({ bytes }) => bytes)).toEqual([8, 8, 8]);
    expect(llegar[0]?.direccion).toBe(bloque(objetos, 'punteros').direccion + 4 * 8);
    expect(llegar[1]?.direccion).toBe(bloque(objetos, 'objeto-4').direccion);
    expect(llegar[2]?.direccion).toBe(bloque(objetos, 'tabla-virtual-humo').direccion + 16);
  });

  it('con los punteros barajados, los objetos no se mueven y se recorren en otro orden', () => {
    const barajada = disponer('objetos', { ...mundo, barajados: true });
    expect(barajada.fichas.map(({ x }) => x)).toEqual(objetos.fichas.map(({ x }) => x));
    const orden = barajada.visitas.map(({ particula }) => particula);
    expect(orden).not.toEqual([0, 1, 2, 3, 4, 5]);
    expect([...orden].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5]);
    orden.forEach((particula, lugar) => {
      expect(ficha(barajada, particula).llegar[0]?.direccion).toBe(
        bloque(barajada, 'punteros').direccion + lugar * 8,
      );
    });
  });
});

describe('la tabla de funciones y el variant', () => {
  it('ocupan 60 bytes por partícula, lo que la metralla más la marca de la clase', () => {
    expect(bloque(disponer('tabla', mundo), 'particulas').bytes).toBe(6 * 60);
    expect(bloque(disponer('variante', mundo), 'particulas').bytes).toBe(6 * 60);
  });

  it('la tabla lee la clase, que va al principio, y la entrada de su función', () => {
    const tabla = disponer('tabla', mundo);
    const { llegar, x } = ficha(tabla, 5);
    expect(llegar).toEqual([
      { direccion: bloque(tabla, 'particulas').direccion + 5 * 60, bytes: 1 },
      { direccion: bloque(tabla, 'funciones').direccion + 2 * 8, bytes: 8 },
    ]);
    expect(x).toBe(bloque(tabla, 'particulas').direccion + 5 * 60 + 8);
  });

  it('el variant guarda el índice detrás de la alternativa más grande', () => {
    const variante = disponer('variante', mundo);
    const { llegar, x } = ficha(variante, 5);
    expect(llegar).toEqual([{ direccion: bloque(variante, 'particulas').direccion + 5 * 60 + 56, bytes: 1 }]);
    expect(x).toBe(bloque(variante, 'particulas').direccion + 5 * 60 + 4);
  });

  it('crecen con el campo frío, y la brasa cabe en el hueco de la metralla', () => {
    expect(bloque(disponer('tabla', { ...mundo, bytesFrios: 32 }), 'particulas').bytes).toBe(6 * 92);
    expect(bloque(disponer('variante', { ...mundo, clases: 4 }), 'particulas').bytes).toBe(6 * 60);
  });
});

describe('los arrays por campo', () => {
  const campos = disponer('campos', mundo);

  it('tienen un array por campo y por clase, y no hay que leer nada para llegar', () => {
    expect(campos.bloques.map(({ id }) => id).slice(0, 11)).toEqual([
      'chispa-id',
      'chispa-x',
      'chispa-y',
      'chispa-vx',
      'chispa-vy',
      'chispa-fx',
      'chispa-fy',
      'chispa-brillo',
      'chispa-color',
      'chispa-edad',
      'chispa-propio',
    ]);
    expect(ficha(campos, 3).llegar).toEqual([]);
  });

  it('recorren una clase detrás de otra', () => {
    expect(campos.visitas.map(({ particula }) => particula)).toEqual([0, 3, 1, 4, 2, 5]);
  });

  it('no piden memoria para una clase vacía ni para un campo frío que no existe', () => {
    const una = disponer('campos', { ...mundo, cuantas: 1 });
    expect(una.bloques.every(({ clase }) => clase === 'chispa')).toBe(true);
    expect(una.bloques.some(({ id }) => id === 'chispa-frio')).toBe(false);
    expect(disponer('campos', { ...mundo, bytesFrios: 8 }).bloques.some(({ id }) => id === 'humo-frio')).toBe(
      true,
    );
  });
});

describe('el ECS', () => {
  const ecs = disponer('ecs', mundo);

  it('guarda el freno y la ligereza solo en las tablas que los usan', () => {
    const sueltos = ({ bloques }: Disposicion) =>
      bloques.map(({ id }) => id).filter((id) => /-(?:freno|ligereza)$/u.test(id));
    expect(sueltos(ecs)).toEqual(['humo-freno', 'metralla-ligereza']);
    expect(ficha(ecs, 0).regla).toMatchObject({ freno: null, ligereza: null });
    expect(ficha(ecs, 1).regla?.freno).toBe(bloque(ecs, 'humo-freno').direccion);
    expect(ficha(ecs, 5).regla?.ligereza).toBe(bloque(ecs, 'metralla-ligereza').direccion + 4);
    // La brasa no trae ningún componente nuevo: junta el freno del humo y la ligereza de la metralla.
    expect(sueltos(disponer('ecs', { ...mundo, clases: 4 })).slice(2)).toEqual([
      'brasa-freno',
      'brasa-ligereza',
    ]);
  });

  it('pasa un sistema detrás de otro, y cada uno por todas las tablas que le valen', () => {
    expect(ecs.visitas.map(({ sistema, particula }) => `${sistema} ${particula}`)).toEqual([
      ...['amortiguar 2', 'amortiguar 5'],
      ...['caer 0', 'caer 3', 'caer 1', 'caer 4', 'caer 2', 'caer 5'],
      ...['frenar 1', 'frenar 4'],
      ...['mover 0', 'mover 3', 'mover 1', 'mover 4', 'mover 2', 'mover 5'],
      ...['rebotar 0', 'rebotar 3', 'rebotar 1', 'rebotar 4', 'rebotar 2', 'rebotar 5'],
    ]);
  });
});

describe('la mezcla', () => {
  it('lleva la metralla en objetos y lo demás en tablas', () => {
    const mezcla = disponer('mezcla', mundo);
    expect(mezcla.bloques.some(({ id }) => id === 'humo-posicion')).toBe(true);
    expect(mezcla.bloques.some(({ id }) => id === 'metralla-posicion')).toBe(false);
    expect(mezcla.bloques.some(({ id }) => id === 'objeto-2')).toBe(true);
    expect(mezcla.visitas.at(-1)).toEqual({ particula: 5, sistema: 'todo' });
  });
});

describe('con una sola clase', () => {
  it('todas son chispas, pero los elementos siguen midiendo lo que la clase más grande', () => {
    const chispas: Mundo = { ...mundo, clases: 1 };
    for (const programa of PROGRAMAS)
      expect(disponer(programa, chispas).fichas.map(({ clase }) => clase)).toEqual(Array(6).fill('chispa'));
    expect(bloque(disponer('tabla', chispas), 'particulas').bytes).toBe(6 * 60);
  });
});

describe('cualquier programa', () => {
  it.each(PROGRAMAS)('%s no solapa ningún bloque y deja sitio a la cabecera de malloc', (programa) => {
    const { bloques, base, hasta } = disponer(programa, { ...mundo, clases: 4, bytesFrios: 16 });
    const dinamicos = bloques.filter(({ direccion }) => direccion >= base);
    let libre = base;
    for (const { direccion, bytes } of dinamicos) {
      expect(direccion).toBeGreaterThanOrEqual(libre + 8);
      expect(direccion % 16).toBe(0);
      libre = direccion + bytes;
    }
    expect(hasta).toBeGreaterThanOrEqual(libre);
  });

  it.each(PROGRAMAS)(
    '%s pide lo que ocupan sus bloques, y no la cabecera de lo que venga después',
    (programa) => {
      const { bloques, base, hasta, pedida } = disponer(programa, { ...mundo, clases: 4, bytesFrios: 16 });
      const trozos = bloques
        .filter(({ direccion }) => direccion >= base)
        .map(({ bytes }) => Math.max(32, Math.ceil((bytes + 8) / 16) * 16));
      expect(pedida).toBe(trozos.reduce((suma, uno) => suma + uno, 0));
      expect(hasta - base - pedida).toBe(16);
    },
  );

  it.each(PROGRAMAS)('%s no tiene nada que recorrer si no hay partículas', (programa) => {
    expect(disponer(programa, { ...mundo, cuantas: 0 }).visitas).toEqual([]);
  });
});
