import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDelEjecutor } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const DOS: Configuracion = { esperas: [300, 100], guarda: true };

/** Los estados por los que pasa una historia que nadie toca, con lo que se cuenta en cada paso. */
function historia(configuracion: Configuracion = DOS): {
  readonly estados: readonly Estado[];
  readonly textos: readonly string[];
} {
  const estados = [motor.iniciar(configuracion)];
  const textos: string[] = [];
  for (;;) {
    const ahora = estados.at(-1);
    const accion = ahora === undefined ? null : motor.siguiente(ahora);
    if (ahora === undefined || accion === null) return { estados, textos };
    const { estado, sucesos } = motor.reducir(ahora, accion);
    estados.push(estado);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
}
const final = (configuracion?: Configuracion): Estado => {
  const suyo = historia(configuracion).estados.at(-1);
  if (suyo === undefined) throw new Error('No hay final');
  return suyo;
};
const tras = (pasos: number, configuracion?: Configuracion): Estado => {
  const suyo = historia(configuracion).estados[pasos];
  if (suyo === undefined) throw new Error(`No llega al paso ${pasos}`);
  return suyo;
};
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}

describe('escribe lo mismo que el programa del capítulo', () => {
  it('con las tres tareas', () => {
    expect(final({ esperas: [300, 100, 200], guarda: true }).salida).toEqual([
      'las patatas: al fuego',
      'el huevo: al fuego',
      'la salsa: al fuego',
      'el huevo: listo',
      'la salsa: listo',
      'las patatas: listo',
      'no queda nada por hacer',
    ]);
  });

  it('tarda lo que la más lenta', () => {
    expect(final({ esperas: [300, 100, 200], guarda: true }).ahora).toBe(300);
  });

  it('si nadie se guarda el despertador, acaba sin que nada esté listo', () => {
    const acabado = final({ ...DOS, guarda: false });
    expect(acabado.salida).toEqual([
      'las patatas: al fuego',
      'el huevo: al fuego',
      'no queda nada por hacer',
    ]);
    expect(acabado.ahora).toBe(0);
    expect(acabado.tareas.map(({ futuro }) => futuro)).toEqual(['destruido', 'destruido']);
  });
});

describe('cada paso', () => {
  it('se cuenta', () => {
    expect(historia().textos).toEqual([
      'Saca de la cola las patatas y llama a `poll`. El futuro estaba sin empezar.',
      'Escribe «las patatas: al fuego» y llega al `await`. Faltan 300 ms, así que contesta `Pending`, y el temporizador se guarda el despertador.',
      'Saca de la cola el huevo y llama a `poll`. El futuro estaba sin empezar.',
      'Escribe «el huevo: al fuego» y llega al `await`. Faltan 100 ms, así que contesta `Pending`, y el temporizador se guarda el despertador.',
      'La cola está vacía y el ejecutor duerme. A los 100 ms, el hilo del temporizador llama a `wake`, y el huevo vuelve a la cola.',
      'Saca de la cola el huevo y vuelve a llamar a `poll`.',
      'El temporizador ya ha sonado. Sigue detrás del `await`, escribe «el huevo: listo» y contesta `Ready`.',
      'La cola está vacía y el ejecutor duerme. A los 300 ms, el hilo del temporizador llama a `wake`, y las patatas vuelven a la cola.',
      'Saca de la cola las patatas y vuelve a llamar a `poll`.',
      'El temporizador ya ha sonado. Sigue detrás del `await`, escribe «las patatas: listo» y contesta `Ready`.',
      'No queda ninguna tarea ni ningún despertador, así que ya nadie puede llenar la cola. El ejecutor acaba.',
    ]);
  });

  it('sin despertador, la tarea se pierde', () => {
    expect(historia({ ...DOS, guarda: false }).textos[1]).toBe(
      'Escribe «las patatas: al fuego» y llega al `await`. Faltan 300 ms, así que contesta `Pending`, pero nadie se guarda el despertador. Era lo único que conservaba la tarea, que se destruye a medias.',
    );
  });

  it('se anuncia en el botón', () => {
    const { estados } = historia();
    expect(
      estados.flatMap((estado) => {
        const accion = motor.siguiente(estado);
        return accion === null ? [] : [motor.describir(accion, estado)];
      }),
    ).toEqual([
      'Preguntar a las patatas',
      'Que conteste',
      'Preguntar al huevo',
      'Que conteste',
      'Dormir hasta que suene el huevo',
      'Preguntar al huevo',
      'Que conteste',
      'Dormir hasta que suenen las patatas',
      'Preguntar a las patatas',
      'Que conteste',
      'Acabar',
    ]);
  });
});

describe('la ficha de una tarea está siempre en un solo sitio', () => {
  it('va de la cola a quien pregunta, de ahí al temporizador y otra vez a la cola', () => {
    const padres = historia().estados.map((estado) => motor.examinar(estado, 'ficha-2')?.padre ?? null);
    expect(padres).toEqual([
      'cola',
      'cola',
      'cola',
      'preguntando',
      'temporizador-2',
      'cola',
      'preguntando',
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('el futuro dice por dónde va, y cuántas veces se le ha preguntado', () => {
    const { estados } = historia();
    expect(estados.map((estado) => pieza(estado, 'futuro-1').valor)).toEqual([
      'sin empezar',
      'corriendo',
      ...Array.from({ length: 7 }, () => 'parado en el `await`'),
      'corriendo',
      'acabado',
      'acabado',
    ]);
    expect(pieza(tras(11), 'futuro-1').cifras).toMatchObject([
      { nombre: 'Veces que se le ha preguntado', valor: '2' },
    ]);
  });
});

describe('dos que suenan a la vez', () => {
  const EMPATE: Configuracion = { esperas: [200, 200], guarda: true };
  const suena = (tarea: number): Accion => ({ tipo: 'sonar', tarea });

  it('puede avisar primero cualquiera de los dos hilos', () => {
    expect(motor.alternativas?.(tras(4, EMPATE))).toEqual([suena(0), suena(1)]);
    const { estado } = motor.reducir(tras(4, EMPATE), suena(1));
    expect(estado.cola).toEqual([1]);
    expect(motor.alternativas?.(estado)).toEqual([suena(0), { tipo: 'preguntar' }]);
  });

  it('no puede sonar uno que no ha vencido, ni una tarea que no existe', () => {
    for (const tarea of [0, 7]) {
      const { estado, sucesos } = motor.reducir(tras(4), suena(tarea));
      expect(estado).toEqual(tras(4));
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Eso ahora no puede ocurrir.']);
    }
  });
});

it('lo que se escribe con otros tiempos no se sale de la regla', () => {
  expect(final({ esperas: [20, 9000, Number.NaN], guarda: true }).tareas.map(({ espera }) => espera)).toEqual(
    [50, 500, 100],
  );
});

describe('las escenas', () => {
  it.each(mesaDelEjecutor.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s acaba dentro de su horizonte',
    (_, { configuracion, horizonte }) => {
      expect(historia(configuracion).textos.length).toBeLessThanOrEqual(horizonte);
      expect(final(configuracion).acabado).toBe(true);
    },
  );
});
