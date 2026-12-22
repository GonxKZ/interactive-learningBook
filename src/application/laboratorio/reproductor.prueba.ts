import { describe, expect, it } from 'vitest';
import { mesaDeCuenta, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { MesaDeCuenta } from './_pruebas/cuenta.ts';
import {
  crearReproductor,
  duracion,
  esperaRespuesta,
  instantes,
  momentoDe,
  VELOCIDADES,
} from './reproductor.ts';
import type { Orden } from './reproductor.ts';

type Configuracion = MesaDeCuenta['escenarios'][0]['configuracion'];
type OrdenDeCuenta = Orden<Configuracion, { readonly hilo: number }>;

const reproductor = crearReproductor(mesaDeCuenta);
type ReproduccionDeCuenta = ReturnType<typeof reproductor.abrir>;

const tras = (inicio: ReproduccionDeCuenta, ...ordenes: readonly OrdenDeCuenta[]): ReproduccionDeCuenta =>
  ordenes.reduce(reproductor.ordenar, inicio);
const cuenta = (reproduccion: ReproduccionDeCuenta, cual = 0): number | undefined =>
  instantes(reproduccion)[cual]?.estado.cuenta;

describe('abrir una escena', () => {
  it('calcula la historia entera y espera en el paso 0', () => {
    const inicio = reproductor.abrir('dos-hilos');
    expect(inicio.marca).toBe(0);
    expect(inicio.sentido).toBe(0);
    expect(inicio.velocidad).toBe(1);
    expect(inicio.apuesta).toBe('no-hay');
    expect(duracion(inicio)).toBe(4);
    expect(cuenta(inicio)).toBe(0);
    expect(instantes(inicio)[0]).toMatchObject({
      paso: 0,
      pasos: 4,
      anterior: null,
      sucesos: [],
      dado: null,
    });
  });

  it('dice qué escenas hay si le piden una que no existe', () => {
    expect(() => reproductor.abrir('nada')).toThrow(
      '«lab01/cuenta» no tiene ninguna escena que se llame «nada»',
    );
  });

  it('abre las dos historias de una comparación', () => {
    const inicio = reproductor.abrir('mas-hilos', { apuesta: 'pasada' });
    expect(inicio.pistas).toHaveLength(2);
    expect(instantes(inicio).map(({ configuracion }) => configuracion.hilos)).toEqual([2, 3]);
    expect(duracion(inicio)).toBe(6);
  });

  it('conserva la velocidad que se le pide', () => {
    expect(reproductor.abrir('dos-hilos', { velocidad: 4 }).velocidad).toBe(4);
  });
});

describe('moverse por la historia', () => {
  const inicio = reproductor.abrir('dos-hilos');

  it('avanza, retrocede y salta sin salirse', () => {
    expect(cuenta(tras(inicio, { tipo: 'adelante' }))).toBe(1);
    expect(cuenta(tras(inicio, { tipo: 'adelante' }, { tipo: 'adelante' }, { tipo: 'atras' }))).toBe(1);
    expect(cuenta(tras(inicio, { tipo: 'atras' }))).toBe(0);
    expect(cuenta(tras(inicio, { tipo: 'ir', marca: 3 }))).toBe(3);
    expect(tras(inicio, { tipo: 'ir', marca: 99 }).marca).toBe(4);
    expect(tras(inicio, { tipo: 'ir', marca: -5 }).marca).toBe(0);
    expect(tras(inicio, { tipo: 'ir', marca: 1.6 }).marca).toBe(2);
    expect(tras(inicio, { tipo: 'ir', marca: Number.NaN }).marca).toBe(0);
  });

  it('cuenta en cada instante el paso que ha llevado hasta ahí', () => {
    const [ahora] = instantes(tras(inicio, { tipo: 'ir', marca: 3 }));
    expect(ahora?.anterior?.cuenta).toBe(2);
    expect(ahora?.sucesos).toEqual([{ tipo: 'suma', hilo: 2, cuenta: 3 }]);
    expect(ahora?.dado?.accion).toEqual({ hilo: 2 });
  });

  it('se reproduce a cada latido y se para al llegar al final', () => {
    let ahora = tras(inicio, { tipo: 'reproducir', sentido: 1 });
    expect(ahora.sentido).toBe(1);
    ahora = tras(ahora, { tipo: 'latido' }, { tipo: 'latido' }, { tipo: 'latido' });
    expect([ahora.marca, ahora.sentido]).toEqual([3, 1]);
    ahora = tras(ahora, { tipo: 'latido' });
    expect([ahora.marca, ahora.sentido]).toEqual([4, 0]);
    expect(tras(ahora, { tipo: 'latido' })).toBe(ahora);
  });

  it('vuelve a empezar si se reproduce desde el final', () => {
    const final = tras(inicio, { tipo: 'ir', marca: 4 }, { tipo: 'reproducir', sentido: 1 });
    expect([final.marca, final.sentido]).toEqual([0, 1]);
  });

  it('se rebobina hacia atrás hasta el principio', () => {
    let ahora = tras(inicio, { tipo: 'ir', marca: 2 }, { tipo: 'reproducir', sentido: -1 });
    ahora = tras(ahora, { tipo: 'latido' });
    expect([ahora.marca, ahora.sentido]).toEqual([1, -1]);
    ahora = tras(ahora, { tipo: 'latido' });
    expect([ahora.marca, ahora.sentido]).toEqual([0, 0]);
    expect(tras(inicio, { tipo: 'reproducir', sentido: -1 })).toBe(inicio);
  });

  it('se para en cuanto el lector toma el control', () => {
    const andando = tras(inicio, { tipo: 'reproducir', sentido: 1 });
    for (const orden of [
      { tipo: 'pausar' },
      { tipo: 'adelante' },
      { tipo: 'atras' },
      { tipo: 'ir', marca: 2 },
      { tipo: 'actuar', pista: 0, accion: { hilo: 2 } },
    ] satisfies readonly OrdenDeCuenta[]) {
      expect(tras(andando, orden).sentido).toBe(0);
    }
  });

  it('cambia de velocidad sin dejar de andar', () => {
    const andando = tras(inicio, { tipo: 'reproducir', sentido: 1 }, { tipo: 'velocidad', velocidad: 4 });
    expect([andando.velocidad, andando.sentido]).toEqual([4, 1]);
    expect(VELOCIDADES).toContain(1);
  });
});

describe('actuar', () => {
  const inicio = reproductor.abrir('dos-hilos');

  it('cambia lo que venía después, avanza un paso y lo dice', () => {
    const ahora = tras(inicio, { tipo: 'adelante' }, { tipo: 'actuar', pista: 0, accion: { hilo: 2 } });
    expect(ahora.marca).toBe(2);
    expect(ahora.aviso).toEqual({ clase: 'futuro-cambiado', decisiones: 0 });
    expect(ahora.pistas[0]?.pasos.map(({ accion }) => accion.hilo)).toEqual([1, 2, 1, 2]);
  });

  it('dice cuántas decisiones del lector se han perdido', () => {
    const ahora = tras(
      inicio,
      { tipo: 'actuar', pista: 0, accion: { hilo: 2 } },
      { tipo: 'actuar', pista: 0, accion: { hilo: 2 } },
      { tipo: 'ir', marca: 0 },
    );
    expect(ahora.aviso).toBeNull();
    // Volver a hacer lo que ya se hizo no pierde nada.
    expect(tras(ahora, { tipo: 'actuar', pista: 0, accion: { hilo: 2 } }).aviso).toBeNull();
    const otra = tras(ahora, { tipo: 'adelante' }, { tipo: 'actuar', pista: 0, accion: { hilo: 1 } });
    expect(otra.aviso).toEqual({ clase: 'futuro-cambiado', decisiones: 1 });
  });

  it('explica por qué no procede y se queda donde estaba', () => {
    const ahora = tras(inicio, { tipo: 'ir', marca: 2 }, { tipo: 'actuar', pista: 0, accion: { hilo: 1 } });
    expect(ahora.marca).toBe(2);
    expect(ahora.aviso).toEqual({
      clase: 'no-procede',
      pista: 0,
      sucesos: [{ tipo: 'ya-ha-terminado', hilo: 1 }],
    });
    expect(ahora.pistas).toBe(inicio.pistas);
    expect(tras(ahora, { tipo: 'atras' }).aviso).toBeNull();
  });

  it('se deshace, una decisión tras otra', () => {
    const una = tras(inicio, { tipo: 'actuar', pista: 0, accion: { hilo: 2 } });
    const dos = tras(una, { tipo: 'actuar', pista: 0, accion: { hilo: 2 } });
    const vuelta = tras(dos, { tipo: 'deshacer' });
    expect(vuelta.pistas).toEqual(una.pistas);
    expect(vuelta.marca).toBe(1);
    expect(vuelta.aviso).toBeNull();
    const principio = tras(vuelta, { tipo: 'deshacer' });
    expect(principio.pistas).toEqual(inicio.pistas);
    expect(principio.marca).toBe(0);
    expect(tras(principio, { tipo: 'deshacer' })).toBe(principio);
  });

  it('actúa sobre la historia que se toca y deja quieta la otra', () => {
    const dos = reproductor.abrir('mas-hilos', { apuesta: 'pasada' });
    const ahora = tras(dos, { tipo: 'actuar', pista: 1, accion: { hilo: 3 } });
    expect(ahora.pistas[0]).toBe(dos.pistas[0]);
    expect(ahora.pistas[1]?.pasos[0]).toMatchObject({ accion: { hilo: 3 }, propio: true });
    expect(ahora.marca).toBe(1);
    expect(tras(dos, { tipo: 'actuar', pista: 7, accion: { hilo: 1 } })).toBe(dos);
  });

  it('deja seguir por su mano más allá del horizonte', () => {
    const corta = crearReproductor({
      ...mesaDeCuenta,
      escenarios: [{ ...mesaDeCuenta.escenarios[0], horizonte: 2 }],
    });
    const final = corta.ordenar(corta.abrir('dos-hilos'), { tipo: 'ir', marca: 2 });
    expect(final.pistas[0]?.cierre).toBe('cortada');
    const ahora = corta.ordenar(final, { tipo: 'actuar', pista: 0, accion: { hilo: 2 } });
    expect(ahora.marca).toBe(3);
    expect(ahora.pistas[0]?.pasos).toHaveLength(3);
    const seguida = corta.ordenar(final, { tipo: 'seguir' });
    expect(seguida.pistas[0]?.pasos).toHaveLength(4);
    expect(seguida.pistas[0]?.cierre).toBe('terminada');
    expect(seguida.marca).toBe(2);
    expect(corta.ordenar(seguida, { tipo: 'seguir' })).toBe(seguida);
  });
});

describe('la pregunta antes de ver', () => {
  const inicio = reproductor.abrir('mas-hilos');

  it('no deja moverse ni actuar hasta que se contesta, y no adelanta cuánto dura', () => {
    expect(inicio.apuesta).toBe('pendiente');
    expect(duracion(inicio)).toBe(8);
    expect(instantes(inicio).map(({ pasos }) => pasos)).toEqual([8, 8]);
    for (const orden of [
      { tipo: 'adelante' },
      { tipo: 'atras' },
      { tipo: 'ir', marca: 3 },
      { tipo: 'reproducir', sentido: 1 },
      { tipo: 'latido' },
      { tipo: 'actuar', pista: 0, accion: { hilo: 1 } },
      { tipo: 'seguir' },
    ] satisfies readonly OrdenDeCuenta[]) {
      expect(tras(inicio, orden)).toBe(inicio);
    }
  });

  it('se abre al contestar, o si se prefiere mirar', () => {
    const contestada = tras(inicio, { tipo: 'contestar', opcion: 1 });
    expect(contestada.apuesta).toBe(1);
    expect(duracion(contestada)).toBe(6);
    expect(tras(contestada, { tipo: 'adelante' }).marca).toBe(1);
    // Lo dicho, dicho está.
    expect(tras(contestada, { tipo: 'contestar', opcion: 0 })).toBe(contestada);
    expect(tras(inicio, { tipo: 'contestar', opcion: null }).apuesta).toBe('pasada');
    expect(tras(inicio, { tipo: 'contestar', opcion: 9 })).toBe(inicio);
  });

  it('no estorba en una escena sin pregunta', () => {
    const libre = reproductor.abrir('libre');
    expect(tras(libre, { tipo: 'contestar', opcion: 0 })).toBe(libre);
  });
});

describe('cambiar la configuración', () => {
  it('empieza otra historia desde el paso 0', () => {
    const antes = tras(reproductor.abrir('libre'), { tipo: 'ir', marca: 5 });
    const ahora = tras(antes, { tipo: 'configurar', configuraciones: [{ hilos: 1, vueltas: 2 }] });
    expect(ahora.marca).toBe(0);
    expect(duracion(ahora)).toBe(2);
    expect(tras(ahora, { tipo: 'deshacer' }).marca).toBe(5);
  });

  describe('al arrastrar un ajuste', () => {
    const vueltas = (cuantas: number, moviendo?: string) =>
      ({
        tipo: 'configurar',
        configuraciones: [{ hilos: 1, vueltas: cuantas }],
        ...(moviendo === undefined ? {} : { moviendo }),
      }) as const;
    const antes = tras(reproductor.abrir('libre'), { tipo: 'ir', marca: 3 });

    it('todos los valores por los que pasa se deshacen de una vez', () => {
      const ahora = tras(antes, vueltas(2, 'vueltas'), vueltas(3, 'vueltas'), vueltas(4, 'vueltas'));
      expect(duracion(ahora)).toBe(4);
      expect(ahora.anteriores).toHaveLength(1);
      const vuelta = tras(ahora, { tipo: 'deshacer' });
      expect([vuelta.pistas, vuelta.marca]).toEqual([antes.pistas, 3]);
    });

    it('otro ajuste es otra decisión, y también el mismo si entre medias se ha hecho algo', () => {
      expect(tras(antes, vueltas(2, 'vueltas'), vueltas(3, 'hilos')).anteriores).toHaveLength(2);
      expect(tras(antes, vueltas(2), vueltas(3)).anteriores).toHaveLength(2);
      expect(tras(antes, vueltas(2, 'vueltas'), vueltas(3), vueltas(4, 'vueltas')).anteriores).toHaveLength(
        3,
      );
      for (const orden of [{ tipo: 'adelante' }, { tipo: 'deshacer' }, { tipo: 'reiniciar' }] as const) {
        const entreMedias = tras(antes, vueltas(2, 'vueltas'), orden);
        expect(tras(entreMedias, vueltas(3, 'vueltas')).anteriores).toHaveLength(
          entreMedias.anteriores.length + 1,
        );
      }
    });
  });

  it('deja de preguntar: la respuesta era de la configuración de la escena', () => {
    const configuracion = { hilos: 2, vueltas: 1 };
    const ahora = tras(reproductor.abrir('mas-hilos'), {
      tipo: 'configurar',
      configuraciones: [configuracion, configuracion],
    });
    expect(ahora.aMedida).toBe(true);
    expect(esperaRespuesta(ahora)).toBe(false);
    expect(duracion(ahora)).toBe(2);
    // La pregunta sigue sin contestar cuando se vuelve a la escena.
    expect(esperaRespuesta(tras(ahora, { tipo: 'reiniciar' }))).toBe(true);
  });

  it('no hace nada si no trae una configuración por historia', () => {
    const dos = reproductor.abrir('mas-hilos', { apuesta: 'pasada' });
    expect(tras(dos, { tipo: 'configurar', configuraciones: [{ hilos: 1, vueltas: 1 }] })).toBe(dos);
  });

  it('vuelve a la escena tal como era al reiniciar', () => {
    const inicio = reproductor.abrir('mas-hilos');
    const movida = tras(
      inicio,
      { tipo: 'contestar', opcion: 2 },
      { tipo: 'velocidad', velocidad: 2 },
      { tipo: 'actuar', pista: 0, accion: { hilo: 2 } },
      {
        tipo: 'configurar',
        configuraciones: [
          { hilos: 1, vueltas: 1 },
          { hilos: 1, vueltas: 2 },
        ],
      },
      { tipo: 'reiniciar' },
    );
    expect(movida.pistas).toEqual(inicio.pistas);
    expect([movida.marca, movida.apuesta, movida.velocidad, movida.aMedida]).toEqual([0, 2, 2, false]);
    expect(movida.aviso).toBeNull();
  });
});

describe('una historia larga', () => {
  const larga = crearReproductor(
    {
      ...mesaDeCuenta,
      escenarios: [{ ...mesaDeCuenta.escenarios[0], configuracion: { hilos: 1, vueltas: 9 }, horizonte: 20 }],
    },
    4,
  );

  it('se calcula por lotes sin dejar de atender', () => {
    const inicio = larga.abrir('dos-hilos');
    expect(inicio.calculando).toBe(true);
    expect(duracion(inicio)).toBe(20);
    expect(larga.ordenar(inicio, { tipo: 'ir', marca: 9 }).marca).toBe(4);
    let ahora = larga.ordenar(inicio, { tipo: 'calcular' });
    expect(ahora.marcas).toHaveLength(9);
    ahora = larga.ordenar(ahora, { tipo: 'calcular' });
    expect(ahora.calculando).toBe(false);
    expect(duracion(ahora)).toBe(9);
    expect(larga.ordenar(ahora, { tipo: 'calcular' })).toBe(ahora);
  });

  it('espera en lo último que sabe, sin pararse, hasta que haya más', () => {
    const inicio = larga.ordenar(larga.abrir('dos-hilos'), { tipo: 'ir', marca: 4 });
    const andando = larga.ordenar(inicio, { tipo: 'reproducir', sentido: 1 });
    expect([andando.marca, andando.sentido]).toEqual([4, 1]);
    const esperando = larga.ordenar(andando, { tipo: 'latido' });
    expect([esperando.marca, esperando.sentido]).toEqual([4, 1]);
    const conMas = larga.ordenar(larga.ordenar(esperando, { tipo: 'calcular' }), { tipo: 'latido' });
    expect([conMas.marca, conMas.sentido]).toEqual([5, 1]);
  });
});

describe('el momento que se lee', () => {
  it('es el del reloj del motor', () => {
    const ahora = tras(reproductor.abrir('dos-hilos'), { tipo: 'ir', marca: 2 });
    expect(momentoDe(motorDeCuenta, ahora)).toBe('20 ns');
  });

  it('con dos historias es el de la que va por delante', () => {
    const ahora = tras(reproductor.abrir('mas-hilos', { apuesta: 'pasada' }), { tipo: 'ir', marca: 6 });
    expect(momentoDe(motorDeCuenta, ahora)).toBe('60 ns');
  });

  it('no existe si el motor no tiene reloj', () => {
    const { reloj: _reloj, ...motor } = motorDeCuenta;
    expect(momentoDe(motor, reproductor.abrir('dos-hilos'))).toBeNull();
  });
});
