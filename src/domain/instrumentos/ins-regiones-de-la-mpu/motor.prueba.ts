import { describe, expect, it } from 'vitest';
import type { RegionDeMpu } from '#dominio/cortex-m/mpu.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const GUARDIA: RegionDeMpu = { numero: 0, base: 0x20000820, tamano: 32, permiso: 'nada', ejecutable: false };
const HABITUAL: Configuracion = { caja: 0x20000000, quietas: 0x20000800, pila: 0x20002000, guardia: null };
const AVANZAR: Accion = { tipo: 'avanzar' };

function historia(configuracion: Configuracion): {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
} {
  let estado = motor.iniciar(configuracion);
  const sucesos: Suceso[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    sucesos.push(...paso.sucesos);
  }
  return { estado, sucesos };
}

const resumen = (sucesos: readonly Suceso[]): readonly unknown[] =>
  sucesos.map((suceso) => {
    if (suceso.tipo === 'borra') return [suceso.tipo, suceso.desde, suceso.cuantos, suceso.pisa];
    if (suceso.tipo === 'dibuja') return [suceso.tipo, suceso.desde, suceso.hasta, suceso.pisa];
    return suceso.tipo;
  });

describe('la pantalla sobre la caja', () => {
  it('sin MPU, borra la última partícula, dibuja encima y nadie se queja', () => {
    const { estado, sucesos } = historia(HABITUAL);
    expect(resumen(sucesos)).toEqual([
      'llena',
      'guarda',
      ['borra', 0x200007f8, 8, 'caja'],
      ['borra', 0x20000800, 4, 'quietas'],
      ['borra', 0x20000804, 6132, null],
      ['dibuja', 0, 0, 'caja'],
      ['dibuja', 1, 191, null],
      ['dibuja', 192, 192, 'caja'],
      ['dibuja', 193, 255, null],
      'cuenta',
    ]);
    expect(estado.cuenta).toBe(1);
    const ultimas = motor.examinar(estado, 'particulas-248');
    expect(ultimas?.valor).toBe('la 255 ha cambiado');
    expect(ultimas?.cifras?.slice(-2).map(({ nombre, valor }) => [nombre, valor])).toEqual([
      ['Partícula 254', 'casilla 62, sentido 1'],
      ['Partícula 255', 'casilla 1, sentido 0'],
    ]);
    expect(motor.examinar(estado, 'particulas-240')?.valor).toBe('como las puso main');
  });

  it('con una región sin permisos detrás de las variables, salta 40 bytes tarde', () => {
    const { estado } = historia({ ...HABITUAL, guardia: GUARDIA });
    expect(estado.fallo).toEqual({ clase: 'mpu', direccion: 0x20000820, estropeadas: 1 });
    expect(estado.cuenta).toBeNull();
    expect(motor.examinar(estado, 'fila-0')?.valor).toBe('a cero los 40 primeros bytes');
    expect(motor.siguiente(estado)).toBeNull();
  });

  it('con la pila debajo de la caja, salta sin haber estropeado nada', () => {
    const { estado } = historia({ caja: 0x200017f8, quietas: 0x20001ff8, pila: 0x200017f8, guardia: null });
    expect(estado.fallo).toEqual({ clase: 'nadie', direccion: 0x1ffffff0, estropeadas: 0 });
  });

  it('una región encima de la caja salta al llenarla', () => {
    const { estado } = historia({ ...HABITUAL, guardia: { ...GUARDIA, base: 0x20000100 } });
    expect(estado.fallo).toEqual({ clase: 'mpu', direccion: 0x20000100, estropeadas: 0 });
    expect(motor.examinar(estado, 'particulas-24')?.valor).toBe('como las puso main');
    expect(motor.examinar(estado, 'particulas-32')?.valor).toBe('ruido');
    expect(motor.examinar(estado, 'caja')?.valor).toBe('32 de 256 partículas');
  });

  it('una región encima de los registros salta al guardarlos', () => {
    const { estado } = historia({ ...HABITUAL, guardia: { ...GUARDIA, base: 0x20001fe0 } });
    expect(estado.fallo).toEqual({ clase: 'mpu', direccion: 0x20001ff8, estropeadas: 0 });
  });

  it('una región de solo lectura también para la escritura', () => {
    const { estado } = historia({ ...HABITUAL, guardia: { ...GUARDIA, permiso: 'todos-leen' } });
    expect(estado.fallo?.direccion).toBe(0x20000820);
  });

  it('una región encima de quietas salta al contar si nada la ha pisado antes', () => {
    const { estado } = historia({
      caja: 0x20000000,
      quietas: 0x20001ffc,
      pila: 0x20001fe0,
      guardia: { ...GUARDIA, base: 0x20001fe0 },
    });
    expect(estado.fallo).toMatchObject({ clase: 'mpu', direccion: 0x20001ffc });
  });
});

describe('cambiar las cosas de sitio', () => {
  const alFinal = historia(HABITUAL).estado;

  it('vuelve a empezar el programa', () => {
    const { estado, sucesos } = motor.reducir(alFinal, { tipo: 'colocar', que: 'pila', en: 0x20001f00 });
    expect(estado).toEqual(motor.iniciar({ ...HABITUAL, pila: 0x20001f00 }));
    expect(sucesos).toMatchObject([{ tipo: 'coloca', que: 'pila', en: 0x20001f00 }]);
  });

  it.each<[Accion, string]>([
    [{ tipo: 'colocar', que: 'quietas', en: 0x20000002 }, 'mal-alineado'],
    [{ tipo: 'colocar', que: 'quietas', en: 0x20000100 }, 'se-pisan'],
    [{ tipo: 'colocar', que: 'caja', en: 0x20002000 }, 'fuera'],
    [{ tipo: 'colocar', que: 'pila', en: 0x20000100 }, 'pila-encima'],
    [{ tipo: 'poner-region', base: 0x20000820, tamano: 48 }, 'tamano'],
    [{ tipo: 'poner-region', base: 0x20000820, tamano: 64 }, 'alineacion'],
    [{ tipo: 'poner-region', base: 0, tamano: 2 ** 29 }, 'tapa-el-programa'],
  ])('%j no se puede, y dice por qué', (accion, por) => {
    expect(motor.reducir(alFinal, accion)).toEqual({
      estado: alFinal,
      sucesos: [{ tipo: 'rechaza', por, piezas: [] }],
    });
  });

  it('se pone y se quita la región sin permisos', () => {
    const { estado } = motor.reducir(alFinal, { tipo: 'poner-region', base: 0x20000820, tamano: 32 });
    expect(estado).toEqual(motor.iniciar({ ...HABITUAL, guardia: GUARDIA }));
    expect(motor.examinar(estado, 'region-0')?.valor).toBe('de 0x20000820 a 0x2000083F, sin permisos');
    const quitada = motor.reducir(estado, { tipo: 'quitar-region' });
    expect(quitada.estado).toEqual(motor.iniciar(HABITUAL));
    expect(motor.examinar(quitada.estado, 'region-0')).toBeNull();
    expect(motor.reducir(quitada.estado, { tipo: 'quitar-region' }).sucesos).toMatchObject([
      { tipo: 'rechaza', por: 'no-hay-region' },
    ]);
  });

  it('al acabar, avanzar no hace nada y lo dice', () => {
    expect(motor.reducir(alFinal, AVANZAR)).toEqual({
      estado: alFinal,
      sucesos: [{ tipo: 'acabado', piezas: [] }],
    });
  });
});

describe('las piezas', () => {
  const { estado } = historia(HABITUAL);

  it('la caja se mira de ocho en ocho partículas y la pantalla, por filas', () => {
    expect(motor.examinar(estado, 'caja')?.partes).toHaveLength(32);
    expect(motor.examinar(estado, 'puntos')?.partes).toHaveLength(64);
    for (const id of ['particulas-256', 'particulas-255', 'particulas-08', 'fila-64', 'nada']) {
      expect(motor.examinar(estado, id)).toBeNull();
    }
  });

  it('la caja y la pantalla dicen que comparten bytes', () => {
    expect(motor.examinar(estado, 'caja')?.relaciones).toMatchObject([{ tipo: 'compite', hacia: 'puntos' }]);
    const separadas = motor.iniciar({ ...HABITUAL, caja: 0x20001800, quietas: 0x20001000, pila: 0x20001000 });
    expect(motor.examinar(separadas, 'caja')?.relaciones).toEqual([]);
  });

  it('si cambian varias partículas seguidas las cuenta todas', () => {
    const { estado: pisada } = historia({ ...HABITUAL, caja: 0x20000800, quietas: 0x20000000 });
    expect(motor.examinar(pisada, 'particulas-248')?.valor).toBe(
      'han cambiado las partículas 248, 249, 250, 251, 252, 253, 254 y 255',
    );
  });

  it('las partículas seguidas que pisan lo mismo van en un solo paso', () => {
    const { sucesos } = historia({ ...HABITUAL, caja: 0x20000800, quietas: 0x20000000 });
    // Son 256 partículas, y casi todas caen encima de la caja.
    expect(sucesos.length).toBeLessThan(25);
    const encima = sucesos.find((suceso) => suceso.tipo === 'dibuja' && suceso.pisa === 'caja');
    expect(encima === undefined ? '' : motor.narrar(encima).texto).toMatch(
      /^Los puntos de las partículas \d+ a \d+ caen encima de otra cosa. /u,
    );
  });

  it('una fila enseña sus puntos', () => {
    expect(motor.examinar(estado, 'fila-1')?.valor).toBe('puntos en las columnas 1, 33 y 65');
  });
});
