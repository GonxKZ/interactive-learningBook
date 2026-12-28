import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDelEjecutor } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const DOS: Configuracion = { esperas: [300, 100], sinAviso: [] };
const avisar = (tarea: number): Accion => ({ tipo: 'avisar', tarea });
const sonar = (tarea: number): Accion => ({ tipo: 'sonar', tarea });

interface Historia {
  readonly estados: readonly Estado[];
  readonly textos: readonly string[];
}
/** Una historia que sigue sola, desde un estado cualquiera. */
function seguir(desde: Estado): Historia {
  const estados = [desde];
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
const historia = (configuracion: Configuracion = DOS): Historia => seguir(motor.iniciar(configuracion));
const ultimo = ({ estados }: Historia): Estado => estados[estados.length - 1] ?? motor.iniciar(DOS);
const tras = (pasos: number, configuracion?: Configuracion): Estado => {
  const suyo = historia(configuracion).estados[pasos];
  if (suyo === undefined) throw new Error(`No llega al paso ${pasos}`);
  return suyo;
};
const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
const preguntas = ({ tareas }: Estado): readonly number[] => tareas.map((tarea) => tarea.preguntas);

describe('si todas avisan', () => {
  it('escribe lo mismo que el programa del capítulo', () => {
    expect(ultimo(historia({ esperas: [300, 100, 200], sinAviso: [] })).salida).toEqual([
      'las patatas: al fuego',
      'el huevo: al fuego',
      'la salsa: al fuego',
      'el huevo: listo',
      'la salsa: listo',
      'las patatas: listo',
      'no queda nada por hacer',
    ]);
  });

  it('bastan dos preguntas para cada una, y tarda lo que la más lenta', () => {
    const final = ultimo(historia());
    expect(preguntas(final)).toEqual([2, 2]);
    expect(final.ahora).toBe(300);
  });

  it('cada paso se cuenta', () => {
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
      'Han acabado todas. El ejecutor sale de su bucle.',
    ]);
  });

  it('y se anuncia en el botón', () => {
    expect(
      historia().estados.flatMap((estado) => {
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

describe('si una no se guarda el despertador', () => {
  const SIN: Configuracion = { ...DOS, sinAviso: [0] };

  it('su espera termina sin que nadie lo sepa, y el ejecutor se queda dormido', () => {
    const { estados, textos } = historia(SIN);
    expect(textos[1]).toBe(
      'Escribe «las patatas: al fuego» y llega al `await`. Faltan 300 ms, así que contesta `Pending`, pero nadie se guarda el despertador.',
    );
    expect(textos.at(-1)).toBe(
      'A los 300 ms acaba la espera de las patatas. Como nadie tiene su despertador, el ejecutor no se entera. Se queda dormido para siempre.',
    );
    const final = estados.at(-1);
    expect(final).toMatchObject({ ahora: 300, acabado: false, cola: [] });
    expect(final?.tareas.map(({ futuro }) => futuro)).toEqual(['esperando', 'acabado']);
    expect(final === undefined ? null : pieza(final, 'ejecutor').valor).toBe('duerme para siempre');
  });

  it('un aviso a tiempo la salva', () => {
    const { estados } = seguir(hacer(ultimo(historia(SIN)), avisar(0)));
    expect(estados.at(-1)).toMatchObject({ acabado: true, tareas: [{ preguntas: 2 }, { preguntas: 2 }] });
  });
});

describe('si alguien avisa de más', () => {
  /** Las dos esperando, y el ejecutor a punto de dormirse. */
  const ESPERAN = tras(4);

  it('hay una pregunta más por cada aviso, y contesta que todavía no', () => {
    const avisado = hacer(ESPERAN, avisar(1), avisar(1));
    expect(avisado.cola.map(({ tarea }) => tarea)).toEqual([1, 1]);
    const { estados, textos } = seguir(avisado);
    expect(textos.slice(0, 2)).toEqual([
      'Saca de la cola el huevo y vuelve a llamar a `poll`.',
      'El temporizador no ha sonado todavía, así que contesta `Pending` otra vez.',
    ]);
    expect(estados.at(-1)).toMatchObject({ acabado: true, tareas: [{ preguntas: 2 }, { preguntas: 4 }] });
  });

  it('si ya había acabado, no pasa nada', () => {
    // Suena, y además lo avisan. Con el primer turno acaba y el segundo sobra.
    const { textos, estados } = seguir(hacer(tras(5), avisar(1)));
    expect(textos).toContain('El huevo ya había acabado. El ejecutor lo ve y no hace nada.');
    expect(estados.at(-1)?.salida.filter((linea) => linea === 'el huevo: listo')).toHaveLength(1);
  });

  it('no se puede avisar a una que no ha empezado, y en la cola caben dos turnos de cada una', () => {
    const nadie = motor.iniciar(DOS);
    expect(motor.reducir(nadie, avisar(0)).estado).toEqual(nadie);
    const dos = hacer(ESPERAN, avisar(0), avisar(0));
    expect(motor.reducir(dos, avisar(0)).estado).toEqual(dos);
    expect(motor.reducir(dos, avisar(1)).estado.cola).toHaveLength(3);
  });

  it('el aviso se cuenta', () => {
    const [suceso] = motor.reducir(ESPERAN, avisar(0)).sucesos;
    expect(suceso === undefined ? null : motor.narrar(suceso).texto).toBe(
      'Alguien que tiene una copia del despertador llama a `wake`, y las patatas vuelven a la cola.',
    );
    expect(motor.describir(avisar(0), ESPERAN)).toBe('Avisar a las patatas');
  });
});

describe('las piezas', () => {
  it('un turno va de la cola al ejecutor, y desaparece cuando la tarea contesta', () => {
    const padres = historia().estados.map((estado) => motor.examinar(estado, 'turno-2')?.padre ?? null);
    expect(padres.slice(0, 5)).toEqual(['cola', 'cola', 'cola', 'ejecutor', null]);
  });

  it('el despertador lo tiene el temporizador hasta que suena', () => {
    expect(pieza(tras(4), 'despertador-2').padre).toBe('temporizador-2');
    expect(motor.examinar(tras(5), 'despertador-2')).toBeNull();
  });

  it('el futuro dice por dónde va, y cuántas veces se le ha preguntado', () => {
    expect(historia().estados.map((estado) => pieza(estado, 'futuro-1').valor)).toEqual([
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
  const EMPATE: Configuracion = { esperas: [200, 200], sinAviso: [] };

  it('puede avisar primero cualquiera de los dos hilos', () => {
    expect(motor.alternativas?.(tras(4, EMPATE))).toEqual([sonar(0), sonar(1)]);
    const { estado } = motor.reducir(tras(4, EMPATE), sonar(1));
    expect(estado.cola.map(({ tarea }) => tarea)).toEqual([1]);
    expect(motor.alternativas?.(estado)).toEqual([sonar(0), { tipo: 'preguntar' }]);
  });

  it('no puede sonar uno que no ha vencido, ni el de una tarea que no existe', () => {
    for (const tarea of [0, 7]) {
      const { estado, sucesos } = motor.reducir(tras(4), sonar(tarea));
      expect(estado).toEqual(tras(4));
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Eso ahora no puede ocurrir.']);
    }
  });
});

it('los tiempos que no caben se quedan en el más cercano', () => {
  const { tareas } = motor.iniciar({ esperas: [20, 9000, Number.NaN], sinAviso: [] });
  expect(tareas.map(({ espera }) => espera)).toEqual([50, 500, 100]);
});

describe('las escenas', () => {
  it.each(mesaDelEjecutor.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s llega a su final dentro de su horizonte',
    (_, { configuracion, horizonte, preparacion = [] }) => {
      const { textos } = seguir(hacer(motor.iniciar(configuracion), ...preparacion));
      expect(textos.length).toBeLessThanOrEqual(horizonte);
    },
  );
});
