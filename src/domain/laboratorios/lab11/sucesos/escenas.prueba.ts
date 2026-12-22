/**
 * Lo que tiene que descubrir quien juega cada escena. La respuesta sale de cómo acaban las historias, así que
 * si se cambian las historias tiene que cambiar la respuesta.
 */
import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeSucesos } from './motor.ts';
import { buferes, contestadas, olvidadas } from './piezas.ts';
import type { ConfiguracionDeSucesos, EstadoDeSucesos } from './tipos.ts';

type Escena = (typeof ESCENAS)[number];

function escena(id: string): Escena {
  const suya = ESCENAS.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return suya;
}

function contestar(suya: Escena): { readonly opcion: number; readonly explicacion: string } {
  const respuesta = responderEscena(motorDeSucesos, suya);
  if (respuesta?.clase !== 'respondida') throw new Error(`«${suya.id}» se queda sin respuesta`);
  return respuesta;
}

function historias(id: string): readonly [ConfiguracionDeSucesos, ConfiguracionDeSucesos] {
  const { configuracion, comparar } = escena(id);
  if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
  return [configuracion, comparar.configuracion];
}

function final(configuracion: ConfiguracionDeSucesos): EstadoDeSucesos {
  let estado = motorDeSucesos.iniciar(configuracion);
  for (;;) {
    const accion = motorDeSucesos.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motorDeSucesos.reducir(estado, accion));
  }
}

describe('la respuesta cambia si cambian las historias', () => {
  // Opción correcta con las historias como están, intercambiadas, y con la primera o la segunda repetidas.
  it.each([
    ['avisame-cuando-haya', 1, 0, 2, 2],
    ['avisa-una-sola-vez', 1, 0, 1, 0],
    ['avisame-cuando-este', 2, 1, 0, 0],
    ['el-que-lo-atasca-todo', 2, 0, 2, 0],
    ['que-lo-haga-otro', 1, 0, 1, 0],
  ])('%s', (id, comoEsta, alReves, laPrimera, laSegunda) => {
    const [una, otra] = historias(id);
    const rotulos = ['Una', 'Otra'] as const;
    const siFueran = (primera: ConfiguracionDeSucesos, segunda: ConfiguracionDeSucesos): number =>
      contestar({ ...escena(id), configuracion: primera, comparar: { rotulos, configuracion: segunda } })
        .opcion;
    expect(contestar(escena(id)).opcion).toBe(comoEsta);
    expect(siFueran(otra, una)).toBe(alReves);
    expect(siFueran(una, una)).toBe(laPrimera);
    expect(siFueran(otra, otra)).toBe(laSegunda);
  });

  it('uno-detras-de-otro', () => {
    const suya = escena('uno-detras-de-otro');
    const con = (cambios: Partial<ConfiguracionDeSucesos>): number =>
      contestar({ ...suya, horizonte: 80, configuracion: { ...suya.configuracion, ...cambios } }).opcion;
    const sinElPrimero = suya.configuracion.peticiones.slice(1);
    expect([con({}), con({ hilos: 100 }), con({ peticiones: sinElPrimero })]).toEqual([1, 0, 2]);
  });

  it('un-hilo-por-cliente', () => {
    const suya = escena('un-hilo-por-cliente');
    const aLaVez = suya.configuracion.peticiones.map((una) => ({
      ...una,
      trozos: [{ en: 10, bytes: 300 }] as const,
    }));
    const con = (cambios: Partial<ConfiguracionDeSucesos>): number =>
      contestar({ ...suya, configuracion: { ...suya.configuracion, ...cambios } }).opcion;
    expect(con({})).toBe(2);
    expect(con({ peticiones: aLaVez })).toBe(1);
    expect(con({ conexiones: 1, hilos: 1, peticiones: aLaVez.slice(0, 1) })).toBe(0);
  });
});

describe('lo que se ve en cada escena', () => {
  it('todas tienen cien conexiones y hablan doce clientes', () => {
    for (const { configuracion } of ESCENAS) {
      expect(configuracion.conexiones).toBe(100);
      expect(new Set(configuracion.peticiones.map(({ conexion }) => conexion)).size).toBe(12);
    }
  });

  it('el proactor acaba con un búfer por cada cliente callado, y el reactor con ninguno', () => {
    const [este, haya] = historias('avisame-cuando-este');
    expect([buferes(final(este)), buferes(final(haya))]).toEqual([88, 0]);
  });

  it('con el aviso único, los cuatro que se quedan esperando ya lo han mandado todo', () => {
    const [una, otra] = historias('avisa-una-sola-vez');
    const estado = final(una);
    expect(olvidadas(estado).map((conexion) => conexion + 1)).toEqual([8, 14, 25, 88]);
    expect(
      estado.conexiones.filter(({ completa, contestada }) => completa !== null && contestada === null),
    ).toHaveLength(4);
    expect(contestadas(final(otra))).toBe(12);
  });
});

describe('lo que lee el lector al destapar la respuesta', () => {
  const explicar = (id: string): string => contestar(escena(id)).explicacion;

  it('uno-detras-de-otro', () => {
    expect(explicar('uno-detras-de-otro')).toMatchInlineSnapshot(
      `"Contesta a 1 cliente. Después pasa a la conexión 2, que está abierta y callada, y el hilo se duerme esperando a que ese cliente diga algo. Los otros 11 ya han preguntado y sus bytes están en el sistema, pero no hay nadie que los mire. No falta procesador: está sin hacer nada."`,
    );
  });
  it('un-hilo-por-cliente', () => {
    expect(explicar('un-hilo-por-cliente')).toMatchInlineSnapshot(
      `"Como mucho, 3: los que hablan en el mismo momento. Los demás hilos existen solo para esperar. Dormidos no gastan procesador, pero cada uno tiene 8 MiB de direcciones reservados para su pila, 800 en total, y cada vez que uno despierta hay que cambiar de hilo. En esta mesa eso cuesta 5 µs, y leer el mensaje, 2."`,
    );
  });
  it('avisame-cuando-haya', () => {
    expect(explicar('avisame-cuando-haya')).toMatchInlineSnapshot(
      `"Con cien hilos, 12 veces: una por cliente. Con uno, 4: una por tanda, porque al despertar recoge juntos todos los avisos que haya. Lo que se paga es la cola. El último de cada tanda espera 18 µs, y con un hilo para él solo serían 9 µs."`,
    );
  });
  it('avisa-una-sola-vez', () => {
    expect(explicar('avisa-una-sola-vez')).toMatchInlineSnapshot(
      `"Los 4 se quedan sin respuesta. El hilo leyó 512 bytes, vio que faltaban y se fue a dormir hasta el siguiente aviso. Los otros 388 ya habían llegado, así que no habrá otro aviso: el servidor espera al cliente y el cliente espera al servidor. Con el aviso repetido contesta a los 12. Quien elige el aviso único tiene que leer hasta que no quede nada."`,
    );
  });
  it('avisame-cuando-este', () => {
    expect(explicar('avisame-cuando-este')).toMatchInlineSnapshot(
      `"8 llamadas frente a 28. En cada una entrega juntas todas las respuestas y recoge juntas todas las lecturas. También se paga algo: el que pide por adelantado tiene un búfer ocupado por cada cliente conectado, y al acabar siguen apartados 88 para gente que no ha dicho nada. El otro aparta uno cuando el cliente ya ha hablado."`,
    );
  });
  it('el-que-lo-atasca-todo', () => {
    expect(explicar('el-que-lo-atasca-todo')).toMatchInlineSnapshot(
      `"A 11, y el que más espera tarda 5 ms. A un archivo del disco no se le puede poner un aviso, como a una conexión, así que el hilo se duerme en el disco y con él se duerme el servidor entero. Quien pide las cosas por adelantado también puede pedir esa lectura y seguir: allí el que más espera tarda 13 µs."`,
    );
  });
  it('que-lo-haga-otro', () => {
    expect(explicar('que-lo-haga-otro')).toMatchInlineSnapshot(
      `"Sí: esperan 11, y el que más, 5 ms. El disco trabaja solo y avisa al acabar, pero un cálculo necesita un hilo que lo haga, y aquí no hay otro. Con dos trabajadores, el que más espera de los once tarda 13 µs. El hilo de los avisos tiene que hacer solo cosas cortas."`,
    );
  });
});
