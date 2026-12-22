import { describe, expect, it } from 'vitest';
import { huellaTras } from '../../../particulas/bufer.ts';
import { huellaCanonico } from '../../../particulas/modelo.ts';
import { disposicionDe, LIMITES } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';
import { palabraEn, particulasDe } from './programas.ts';
import { bytesUsados } from './rastro.ts';

const configuracion: Configuracion = {
  cuantas: 9,
  semilla: 5,
  clases: 3,
  bytesFrios: 0,
  barajados: false,
  primero: 'objetos',
  conMezcla: false,
  ritmo: 'fotograma',
  pasos: 3,
  bytesDeL1: 1024,
};
const de = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...configuracion, ...cambios });

const seguir = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const repetir = (cuantas: number, accion: Accion): readonly Accion[] =>
  Array.from({ length: cuantas }, () => accion);

const FOTOGRAMA: Accion = { tipo: 'fotograma' };
const VISITA: Accion = { tipo: 'visita' };

const sucesos = (estado: Estado, accion: Accion) => motor.reducir(estado, accion).sucesos;
const cumple = (estado: Estado): readonly boolean[] =>
  motor.invariantes.map(({ seCumple }) => seCumple(estado));
const marcha = (estado: Estado, cual: string) => {
  const suyo = estado.programas.find(({ programa }) => programa === cual);
  if (suyo === undefined) throw new Error(`No está el programa ${cual}`);
  return suyo;
};
const huellas = (estado: Estado): ReadonlySet<string> =>
  new Set(
    estado.programas.map(({ programa, memoria }) =>
      huellaCanonico(particulasDe(disposicionDe(estado.configuracion, programa), memoria)),
    ),
  );

describe('al empezar', () => {
  it('hay cinco programas con las mismas partículas y sin haber tocado nada', () => {
    const estado = de();
    expect(estado.programas.map(({ programa }) => programa)).toEqual([
      'objetos',
      'tabla',
      'variante',
      'campos',
      'ecs',
    ]);
    expect(huellas(estado).size).toBe(1);
    expect(estado).toMatchObject({
      fotograma: 0,
      visita: null,
      mirado: 'objetos',
      poblacion: 64,
      duplicaciones: 0,
    });
    expect(estado.programas.every(({ rastro }) => rastro.lineas.length === 0)).toBe(true);
    expect(de({ conMezcla: true }).programas.at(-1)?.programa).toBe('mezcla');
  });

  it('lo que no se puede simular se lleva al valor más cercano', () => {
    const { configuracion: ajustada } = de({
      cuantas: 0,
      bytesFrios: 131,
      pasos: 1e9,
      semilla: -1,
      bytesDeL1: 1000,
      primero: 'mezcla',
    });
    expect(ajustada).toMatchObject({
      cuantas: 1,
      bytesFrios: 128,
      pasos: LIMITES.pasos.maximo,
      semilla: 2 ** 32 - 1,
      bytesDeL1: 1024,
      primero: 'ecs',
    });
    const rara = de({ cuantas: 500, bytesFrios: 7, pasos: NaN, semilla: NaN, bytesDeL1: 4096 }).configuracion;
    expect(rara).toMatchObject({ cuantas: 96, bytesFrios: 4, pasos: 1, semilla: 0, bytesDeL1: 4096 });
    expect(de({ primero: 'mezcla', conMezcla: true }).mirado).toBe('mezcla');
  });
});

describe('un fotograma', () => {
  it('mueve las partículas de todos los programas y cuenta lo que ha tocado cada uno', () => {
    const antes = de();
    const { estado, sucesos: ocurrido } = motor.reducir(antes, FOTOGRAMA);
    expect(estado.fotograma).toBe(1);
    expect(huellas(estado).size).toBe(1);
    expect(huellas(estado)).not.toEqual(huellas(antes));
    expect(ocurrido).toHaveLength(2);
    expect(ocurrido[0]).toEqual({ tipo: 'fotograma', numero: 1, cuantas: 9, iguales: true });
    const { rastro } = marcha(estado, 'objetos');
    expect(ocurrido[1]).toEqual({
      tipo: 'recorrido',
      programa: 'objetos',
      lineas: rastro.lineas.length,
      fallos: rastro.fallos,
      bytes: bytesUsados(rastro),
      otros: (['tabla', 'variante', 'campos', 'ecs'] as const).map((programa) => ({
        programa,
        lineas: marcha(estado, programa).rastro.lineas.length,
      })),
    });
    // Nueve objetos: cada uno, su puntero, su puntero a la tabla virtual y siete números, y tres tablas.
    expect(bytesUsados(rastro)).toBe(9 * (8 + 8 + 28) + 3 * 8);
  });

  it('con una sola clase, los cinco programas dan la huella de la caja del modelo', () => {
    const estado = seguir(
      de({ clases: 1, cuantas: 16, semilla: 2026, conMezcla: true }),
      ...repetir(10, FOTOGRAMA),
    );
    expect([...huellas(estado)]).toEqual([huellaTras(16, 10, 2026)]);
    // La de 16 partículas y 10 pasos que publica la guía del modelo.
    expect([...huellas(estado)]).toEqual([
      '4eed0e45b75b853451e4ed74e1ac148f271e8956f7eb5c8f60d19f0dbb39342b',
    ]);
  });

  it('el rastro empieza de cero en cada uno, y la caché no', () => {
    const uno = seguir(de(), FOTOGRAMA);
    const dos = seguir(uno, FOTOGRAMA);
    expect(marcha(dos, 'campos').rastro.accesos).toBeLessThan(marcha(uno, 'campos').rastro.accesos * 2);
    expect(marcha(uno, 'campos').rastro.fallos).toBeGreaterThan(0);
    // Lo que tocan nueve partículas en los arrays cabe en la L1: la segunda vez no falta nada.
    expect(marcha(dos, 'campos').rastro.fallos).toBe(0);
  });
});

describe('visita a visita', () => {
  it('dar todas las de un fotograma deja lo mismo que darlo de golpe', () => {
    for (const primero of ['objetos', 'tabla', 'ecs'] as const) {
      const { visitas } = disposicionDe(de({ primero }).configuracion, primero);
      const deGolpe = seguir(de({ primero }), FOTOGRAMA);
      const aPasos = seguir(de({ primero }), ...repetir(visitas.length, VISITA));
      expect(aPasos.fotograma).toBe(1);
      expect(aPasos.visita).toBeNull();
      expect(aPasos.programas.map(({ memoria }) => memoria)).toEqual(
        deGolpe.programas.map(({ memoria }) => memoria),
      );
      expect(marcha(aPasos, primero).rastro.accesos).toBe(marcha(deGolpe, primero).rastro.accesos);
      expect(marcha(aPasos, primero).rastro.lineas.map(({ linea }) => linea)).toEqual(
        marcha(deGolpe, primero).rastro.lineas.map(({ linea }) => linea),
      );
    }
  });

  it('un fotograma empezado se puede terminar, y sale el mismo', () => {
    const a = seguir(de(), VISITA, VISITA, FOTOGRAMA);
    expect(a.programas.map(({ memoria }) => memoria)).toEqual(
      seguir(de(), FOTOGRAMA).programas.map(({ memoria }) => memoria),
    );
    expect(a.fotograma).toBe(1);
  });

  it('a medias solo ha movido una partícula, y los demás programas esperan', () => {
    const antes = de();
    const despues = seguir(antes, VISITA);
    expect(despues).toMatchObject({ visita: 1, fotograma: 0 });
    expect(marcha(despues, 'tabla')).toEqual(marcha(antes, 'tabla'));
    const xs = (estado: Estado) =>
      particulasDe(disposicionDe(estado.configuracion, 'objetos'), marcha(estado, 'objetos').memoria).map(
        ({ x }) => x,
      );
    expect(xs(despues).map((x, cual) => x !== xs(antes)[cual])).toEqual([
      true,
      ...Array<boolean>(8).fill(false),
    ]);
    expect(cumple(despues)).toEqual([true, true]);
  });

  it('dice qué ha hecho, con quién y de dónde han venido las líneas', () => {
    const [suceso] = sucesos(de(), VISITA);
    expect(suceso).toEqual({
      tipo: 'visita',
      programa: 'objetos',
      sistema: 'todo',
      particula: 0,
      clase: 'chispa',
      cambia: true,
      // El puntero, el objeto (que ocupa una línea y un poco de la anterior o la siguiente) y la tabla.
      lineas: 4,
      deL2: 0,
      deMemoria: 4,
    });
    const segunda = sucesos(seguir(de(), VISITA), VISITA)[0];
    expect(segunda).toMatchObject({ particula: 1, clase: 'humo', deMemoria: 2 });
  });

  it('en la última se cierra el fotograma', () => {
    const { visitas } = disposicionDe(de({ primero: 'campos' }).configuracion, 'campos');
    const casi = seguir(de({ primero: 'campos' }), ...repetir(visitas.length - 1, VISITA));
    expect(casi.visita).toBe(visitas.length - 1);
    expect(sucesos(casi, VISITA).map(({ tipo }) => tipo)).toEqual(['visita', 'fotograma', 'recorrido']);
  });
});

describe('cambiar de programa', () => {
  it('no mueve nada', () => {
    const antes = seguir(de(), FOTOGRAMA);
    const { estado, sucesos: ocurrido } = motor.reducir(antes, { tipo: 'mirar', programa: 'ecs' });
    expect(estado).toEqual({ ...antes, mirado: 'ecs' });
    const { rastro } = marcha(antes, 'ecs');
    expect(ocurrido).toEqual([
      {
        tipo: 'mirado',
        programa: 'ecs',
        lineas: rastro.lineas.length,
        bytes: bytesUsados(rastro),
        aMedias: false,
      },
    ]);
  });

  it('con un fotograma a medias, primero lo termina', () => {
    const { estado, sucesos: ocurrido } = motor.reducir(seguir(de(), VISITA), {
      tipo: 'mirar',
      programa: 'tabla',
    });
    expect(estado).toMatchObject({ mirado: 'tabla', visita: null, fotograma: 1 });
    expect(ocurrido.map(({ tipo }) => tipo)).toEqual(['fotograma', 'recorrido', 'mirado']);
    expect(ocurrido[1]).toMatchObject({ programa: 'objetos' });
    expect(ocurrido[2]).toMatchObject({ aMedias: true });
  });

  it('al que ya se mira, o a uno que no está, no cambia nada', () => {
    const estado = de();
    expect(motor.reducir(estado, { tipo: 'mirar', programa: 'objetos' })).toEqual({
      estado,
      sucesos: [{ tipo: 'ya-se-mira', programa: 'objetos' }],
    });
    expect(motor.reducir(estado, { tipo: 'mirar', programa: 'mezcla' })).toEqual({
      estado,
      sucesos: [{ tipo: 'no-esta', programa: 'mezcla' }],
    });
  });
});

describe('la escala', () => {
  it('dobla y parte por la mitad las partículas con las que se cuenta', () => {
    const doble = motor.reducir(de(), { tipo: 'duplicar' });
    expect(doble.estado).toMatchObject({ poblacion: 128, duplicaciones: 1 });
    expect(doble.sucesos[0]).toMatchObject({ tipo: 'poblacion', cuantas: 128 });
    expect(seguir(doble.estado, { tipo: 'reducir' })).toMatchObject({ poblacion: 64, duplicaciones: 2 });
  });

  it('tiene principio y final', () => {
    const estado = de();
    expect(motor.reducir(estado, { tipo: 'reducir' })).toEqual({
      estado,
      sucesos: [{ tipo: 'sin-mas-poblacion', cuantas: 64 }],
    });
    const arriba = seguir(estado, ...repetir(15, { tipo: 'duplicar' }));
    expect(arriba.poblacion).toBe(LIMITES.poblacion.maximo);
    expect(motor.reducir(arriba, { tipo: 'duplicar' }).estado).toBe(arriba);
  });

  it('dice en qué nivel cabe cada programa', () => {
    const [suceso] = sucesos(seguir(de(), ...repetir(3, { tipo: 'duplicar' })), { tipo: 'duplicar' });
    if (suceso?.tipo !== 'poblacion') throw new Error('Tenía que contar la población');
    // Con 1024, los objetos y las dos tablas de elementos se salen de los 32 KiB de L1.
    expect(suceso.programas.map(({ programa, nivel }) => `${programa} ${nivel}`)).toEqual([
      'objetos L2',
      'tabla L2',
      'variante L2',
      'campos L1d',
      'ecs L2',
    ]);
  });
});

describe('lo que pasa si nadie toca nada', () => {
  it('va al ritmo de la escena y se para al llegar', () => {
    expect(motor.siguiente(de())).toEqual(FOTOGRAMA);
    expect(motor.siguiente(de({ ritmo: 'visita' }))).toEqual(VISITA);
    expect(motor.siguiente(seguir(de(), ...repetir(3, FOTOGRAMA)))).toBeNull();
    expect(motor.siguiente(de({ ritmo: 'duplicar', pasos: 2 }))).toEqual({ tipo: 'duplicar' });
    expect(
      motor.siguiente(seguir(de({ ritmo: 'duplicar', pasos: 2 }), ...repetir(2, { tipo: 'duplicar' }))),
    ).toBeNull();
    const tope = seguir(de({ ritmo: 'duplicar', pasos: 200 }), ...repetir(15, { tipo: 'duplicar' }));
    expect(motor.siguiente(tope)).toBeNull();
  });
});

describe('los invariantes se rompen si algo va mal', () => {
  const conUnaPalabraCambiada = (
    estado: Estado,
    programa: 'ecs' | 'objetos',
    campo: 'x' | 'color',
  ): Estado => ({
    ...estado,
    programas: estado.programas.map((uno) => {
      if (uno.programa !== programa) return uno;
      const disposicion = disposicionDe(estado.configuracion, programa);
      const ficha = disposicion.fichas[4];
      const donde = campo === 'x' ? ficha?.x : ficha?.quietos.find((dato) => dato.campo === campo)?.direccion;
      if (donde === undefined) throw new Error('No está ese dato');
      const lugar = (donde - disposicion.base) / 4;
      const palabra = palabraEn(disposicion, uno.memoria, donde);
      // El último bit de la fracción: la menor diferencia que cabe en un float.
      return { ...uno, memoria: uno.memoria.with(lugar, (palabra ^ 1) >>> 0) };
    }),
  });

  it('un solo bit distinto en una posición', () => {
    const mal = conUnaPalabraCambiada(seguir(de(), FOTOGRAMA), 'ecs', 'x');
    expect(cumple(mal)).toEqual([false, true]);
    expect(sucesos(mal, FOTOGRAMA)[0]).toMatchObject({ iguales: false });
  });

  it('a mitad de un fotograma se comparan los que esperan', () => {
    const mal = conUnaPalabraCambiada(seguir(de(), VISITA), 'ecs', 'x');
    expect(cumple(mal)).toEqual([false, true]);
    expect(cumple(conUnaPalabraCambiada(seguir(de(), VISITA), 'objetos', 'x'))).toEqual([true, true]);
  });

  it('un color que nadie tenía que tocar', () => {
    expect(cumple(conUnaPalabraCambiada(de(), 'objetos', 'color'))).toEqual([true, false]);
  });
});
