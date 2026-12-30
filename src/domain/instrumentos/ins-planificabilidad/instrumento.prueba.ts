import { describe, expect, it } from 'vitest';
import { contestar, estadosDeEscena } from './_pruebas/escena.ts';
import { mesaDePlanificabilidad } from './instrumento.ts';
import type { Estado } from './simulacion.ts';

const { motor } = mesaDePlanificabilidad;
const finales = (escena: string) => estadosDeEscena(escena).map((estados) => estados.at(-1));
const incumplidos = (escena: string) =>
  finales(escena).map((final) => final?.tareas.map((tarea) => tarea.incumplidos));

/** Lo que el capítulo afirma al lado de cada escena. */
describe('las escenas cuentan lo que dice el capítulo', () => {
  it('el motor, el sensor y la pantalla caben aunque pasen de la cota, y la pantalla acaba en el 40', () => {
    const [estados] = estadosDeEscena('justas');
    expect(estados.at(-1)?.tareas.map((tarea) => tarea.incumplidos)).toEqual([0, 0, 0]);
    expect(estados.find(({ tareas }) => tareas[2]?.hechos === 1)?.ahora).toBe(40);
  });

  it('con el 97 % del procesador, B llega tarde una vez con prioridades fijas y ninguna con EDF', () => {
    expect(incumplidos('dos-reglas')).toEqual([
      [0, 1],
      [0, 0],
    ]);
  });

  it('si A necesita más, con prioridades fijas solo sufre B; con EDF, las dos', () => {
    expect(incumplidos('sobrecarga')).toEqual([
      [0, 4],
      [2, 2],
    ]);
  });

  it('en la escena libre caben las tres y la cota ya lo dice', () => {
    expect(incumplidos('libre')[0]).toEqual([0, 0, 0]);
  });

  it.each([
    ['justas', ['motor', 'sensor', 'pantalla']],
    ['dos-reglas', ['A', 'B']],
    ['sobrecarga', ['A', 'B']],
    ['libre', ['motor', 'sensor', 'radio']],
  ])('en «%s» cada tarea se llama por su nombre', (escena, nombres) => {
    for (const [inicio] of estadosDeEscena(escena)) {
      expect(inicio?.tareas.map(({ nombre }) => nombre)).toEqual(nombres);
    }
  });
});

describe('las preguntas de las escenas', () => {
  it('la pantalla llega, y por nada', () => {
    const [final] = finales('justas');
    const { opcion, explicacion } = contestar('justas', final, final);
    expect(opcion).toBe('Sí, y acaba justo cuando vence su plazo');
    expect(explicacion).toMatch(/^La pantalla acaba a los 40 ms de llegar y su plazo son 40\. /u);
  });

  it('contestaría otra cosa si le sobrara tiempo o no llegara', () => {
    const [estados] = estadosDeEscena('justas');
    const final = estados.at(-1);
    if (final === undefined) throw new Error('la escena no tiene final');
    const con = (cambio: Partial<Estado['tareas'][number]>): Estado => ({
      ...final,
      tareas: final.tareas.map((tarea, i) => (i === 2 ? { ...tarea, ...cambio } : tarea)),
    });
    const holgada = con({ peorRespuesta: 39 });
    const tardia = con({ incumplidos: 1 });
    expect(contestar('justas', holgada, holgada).opcion).toBe('Sí, y le sobra tiempo');
    expect(contestar('justas', tardia, tardia).opcion).toBe('No, porque el 98,6 % pasa de la cota');
  });

  it('la más frecuente paga con el plazo más cercano lo que gana la otra', () => {
    const [rm, edf] = finales('dos-reglas');
    if (edf === undefined) throw new Error('la escena no compara dos reglas');
    const { opcion, explicacion } = contestar('dos-reglas', rm, edf);
    expect(opcion).toBe('4 ms');
    expect(explicacion).toMatch(/^Tarda 4\. /u);
    expect(explicacion).toMatch(/fijas se incumplen 1 y con el plazo más cercano, 0\.$/u);
    expect(contestar('dos-reglas', edf, rm).opcion).toBe('2 ms');
    const conPeor = (peorRespuesta: number) => ({
      ...edf,
      tareas: edf.tareas.map((tarea) => ({ ...tarea, peorRespuesta })),
    });
    expect([1, 3, 5, 9].map((peor) => contestar('dos-reglas', rm, conPeor(peor)).opcion)).toEqual([
      '2 ms',
      '3 ms',
      '5 ms o más',
      '5 ms o más',
    ]);
  });

  it('en la sobrecarga, una regla protege a la más frecuente y la otra no', () => {
    const [rm, edf] = finales('sobrecarga');
    const { opcion, explicacion } = contestar('sobrecarga', rm, edf);
    expect(opcion).toBe('Con prioridades fijas, solo B; con el plazo más cercano, las dos');
    expect(explicacion).toMatch(
      /^Con prioridades fijas, A incumple 0 plazos y B, 4\. Con el plazo más cercano, A incumple 2 y B, 2\. /u,
    );
    expect(contestar('sobrecarga', rm, rm).opcion).toBe('Solo B, con las dos reglas');
    expect(contestar('sobrecarga', edf, edf).opcion).toBe('Las dos, con las dos reglas');
  });
});

const enElPaso = (escena: string, historia: 0 | 1, paso: number): Estado => {
  const estado = estadosDeEscena(escena)[historia][paso];
  if (estado === undefined) throw new Error(`«${escena}» no llega al paso ${paso}`);
  return estado;
};
const leer = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  return pieza === null ? null : [pieza.nombre, pieza.valor, pieza.explicacion];
};

describe('lo que se lee al señalar cada pieza', () => {
  const rm = enElPaso('dos-reglas', 0, 2);
  const edf = enElPaso('dos-reglas', 1, 2);

  it('las piezas de primer nivel', () => {
    expect(motor.piezas(rm)).toEqual(['reloj', 'procesador', 'cuentas', 'tarea-1', 'tarea-2']);
    expect(motor.reloj?.momento(rm)).toBe(5);
    expect(motor.reloj?.describir(5)).toBe('5 ms');
  });

  it('el reloj, si la historia se para antes de que vuelvan a coincidir', () => {
    const con = (periodos: readonly number[]) =>
      leer(
        motor.iniciar({
          regla: 'rm',
          tareas: periodos.map((periodo) => ({ nombre: 'A', computo: 1, periodo })),
        }),
        'reloj',
      );
    expect(con([5, 7, 40, 100])).toEqual([
      'El reloj',
      '0 ms',
      'Aquí se cuenta hasta el 1000. Todas vuelven a llegar a la vez en el 1400.',
    ]);
    expect(con([997, 991])?.[2]).toMatch(/ en el 988\u202f027\.$/u);
    expect(con([999_983, 999_979, 999_961])?.[2]).toMatch(/que aquí no cabe ni el número\.$/u);
    expect(con([1000])?.[2]).toBe('En el 1000 vuelven a llegar todas a la vez, y desde ahí se repite todo.');
  });

  it('el reloj y el procesador, con prioridades fijas', () => {
    expect(leer(rm, 'reloj')).toEqual([
      'El reloj',
      '5 ms',
      'En el 35 vuelven a llegar todas a la vez, y desde ahí se repite todo.',
    ]);
    expect(leer(rm, 'procesador')).toEqual([
      'El procesador',
      'le toca a «A»',
      'Se lo queda la tarea con trabajo que tenga el periodo más corto, y se lo quita a la que esté corriendo.',
    ]);
    expect(motor.examinar(rm, 'procesador')?.cifras).toEqual([
      { nombre: 'Tiempo sin hacer nada', valor: '0 ms', categoria: 'ilustracion' },
    ]);
  });

  it('el procesador, con el plazo más cercano y cuando no hay trabajo', () => {
    expect(leer(edf, 'procesador')).toEqual([
      'El procesador',
      'le toca a «B»',
      'Se lo queda la tarea con trabajo que tenga el plazo más cercano, y se lo quita a la que esté corriendo.',
    ]);
    const sinTrabajo = estadosDeEscena('dos-reglas')[0].at(-1);
    if (sinTrabajo === undefined) throw new Error('la escena no tiene final');
    expect(leer(sinTrabajo, 'procesador')?.[1]).toBe('libre');
  });

  it('las cuentas con prioridades fijas', () => {
    expect(motor.examinar(rm, 'cuentas')).toMatchObject({
      nombre: 'La cuenta hecha antes de empezar',
      valor: 'no caben',
      explicacion:
        'La cota no lo asegura, así que hay que calcular la respuesta de cada tarea. Alguna pasa de su plazo.',
      partes: ['cuentas/uso', 'cuentas/cota'],
    });
    expect(leer(rm, 'cuentas/uso')).toEqual([
      'Utilización',
      '97,1\u00a0%',
      'La parte del procesador que piden entre todas: 2/5 + 4/7.',
    ]);
    expect(leer(rm, 'cuentas/cota')).toEqual([
      'Cota de Liu y Layland',
      '82,8\u00a0%',
      'Con 2 tareas y prioridades por frecuencia, hasta aquí caben siempre. Por encima puede que sí o puede que no.',
    ]);
  });

  it('las cuentas cuando la cota no llega pero las respuestas sí, y cuando basta la cota', () => {
    expect(leer(enElPaso('justas', 0, 0), 'cuentas')?.slice(1)).toEqual([
      'caben',
      'La cota no lo asegura, así que hay que calcular la respuesta de cada tarea. Ninguna pasa de su plazo.',
    ]);
    expect(leer(enElPaso('libre', 0, 0), 'cuentas')?.slice(1)).toEqual([
      'caben',
      'La utilización no llega a la cota, y con eso basta.',
    ]);
  });

  it('las cuentas con el plazo más cercano solo miran la utilización', () => {
    expect(motor.examinar(edf, 'cuentas')).toMatchObject({
      valor: 'caben',
      explicacion: 'Con esta regla caben siempre que no pidan más del 100 % del procesador.',
      partes: ['cuentas/uso'],
    });
    expect(motor.examinar(edf, 'cuentas/cota')).toBeNull();
    expect(leer(enElPaso('sobrecarga', 1, 0), 'cuentas')?.slice(1)).toEqual([
      'no caben',
      'Piden más del 100 % del procesador, así que no hay ninguna regla con la que quepan.',
    ]);
  });

  it('si se pasa del 100 %, con prioridades fijas tampoco hay nada que hacer', () => {
    expect(leer(enElPaso('sobrecarga', 0, 0), 'cuentas')?.[2]).toBe(
      'Piden más del 100 % del procesador, así que no hay ninguna regla con la que quepan.',
    );
  });

  it('una tarea que espera a otra con prioridades fijas', () => {
    expect(motor.examinar(rm, 'tarea-2')).toEqual({
      id: 'tarea-2',
      padre: null,
      nombre: 'Tarea «B»',
      valor: 'espera, y le falta 1 ms',
      explicacion: 'Llega un trabajo cada 7 ms y necesita 4 ms de procesador.',
      termino: 'tarea-periodica',
      cifras: [
        { nombre: 'Trabajos acabados', valor: '0', categoria: 'ilustracion' },
        { nombre: 'Plazos incumplidos', valor: '0', categoria: 'ilustracion' },
        { nombre: 'Lo más que ha tardado', valor: 'todavía nada', categoria: 'ilustracion' },
      ],
      partes: ['tarea-2/trabajo', 'tarea-2/plazo', 'tarea-2/respuesta', 'tarea-2/historia'],
      relaciones: [
        {
          tipo: 'espera',
          hacia: 'tarea-1',
          explicacion: 'A «A» le llega trabajo cada 5 ms y a esta, cada 7.',
        },
      ],
    });
  });

  it('una tarea que espera a otra con el plazo más cercano', () => {
    expect(motor.examinar(edf, 'tarea-1')).toMatchObject({
      valor: 'espera, y le faltan 2 ms',
      cifras: [{ valor: '1' }, { valor: '0' }, { valor: '2 ms' }],
      partes: ['tarea-1/trabajo', 'tarea-1/plazo', 'tarea-1/historia'],
      relaciones: [
        { hacia: 'tarea-2', explicacion: 'El plazo de «B» vence en el 7 y el de esta, en el 10.' },
      ],
    });
  });

  it('la que tiene el procesador y la que ha acabado no esperan a nadie', () => {
    expect(motor.examinar(rm, 'tarea-1')).toMatchObject({
      valor: 'le toca, y le faltan 2 ms',
      relaciones: [],
    });
    expect(motor.examinar(enElPaso('dos-reglas', 0, 1), 'tarea-1')).toMatchObject({
      valor: 'ha acabado',
      relaciones: [],
    });
  });

  it('por dentro de una tarea', () => {
    expect(leer(rm, 'tarea-2/trabajo')).toEqual([
      'Trabajo entre manos',
      'falta 1 de 4 ms',
      'Llegó en el 0. Si vence el plazo antes de que acabe, lo que falte se tira.',
    ]);
    expect(leer(enElPaso('dos-reglas', 0, 1), 'tarea-1/trabajo')).toEqual([
      'Trabajo entre manos',
      'acabado',
      'Llegó en el 0. El siguiente llega en el 5.',
    ]);
    expect(leer(rm, 'tarea-2/plazo')).toEqual([
      'Plazo',
      'el 7',
      'Es el momento en que le llega el trabajo siguiente. Lo que esté hecho después no vale.',
    ]);
    expect(motor.examinar(rm, 'tarea-2/plazo')).toMatchObject({ padre: 'tarea-2', termino: 'plazo' });
  });

  it('la respuesta en el peor caso, con la cuenta escrita', () => {
    expect(leer(rm, 'tarea-2/respuesta')).toEqual([
      'Respuesta en el peor caso',
      '4 → 6 → 8',
      'Empieza por lo que necesita ella y suma lo que le quitan en ese rato las que llegan más a menudo. Con 8 ya se ha pasado de su plazo, que son 7 ms.',
    ]);
    expect(leer(enElPaso('justas', 0, 0), 'tarea-3/respuesta')).toEqual([
      'Respuesta en el peor caso',
      '20 → 30 → 36 → 40',
      'Empieza por lo que necesita ella y suma lo que le quitan en ese rato las que llegan más a menudo. Deja de crecer en 40 ms, y su plazo son 40.',
    ]);
    expect(leer(rm, 'tarea-1/respuesta')?.[2]).toBe(
      'Ninguna llega más a menudo que ella, así que tarda lo que necesita.',
    );
    expect(motor.examinar(edf, 'tarea-2/respuesta')).toBeNull();
  });

  it('lo que no existe no se puede examinar', () => {
    expect(
      ['tarea-0', 'tarea-3', 'tarea-1/nada', 'cuentas/nada', 'nada', ''].map((id) => motor.examinar(rm, id)),
    ).toEqual([null, null, null, null, null, null]);
  });
});

describe('las reglas que se vigilan', () => {
  const [plazos, tiempo] = motor.invariantes;
  if (plazos === undefined || tiempo === undefined) throw new Error('faltan reglas');

  it('si la cuenta dice que caben, nadie puede llegar tarde', () => {
    const [estados] = estadosDeEscena('justas');
    const final = estados.at(-1);
    if (final === undefined) throw new Error('la escena no tiene final');
    expect(plazos.exigible?.(final)).toBe(true);
    expect(plazos.seCumple(final)).toBe(true);
    const tarde = { ...final, tareas: final.tareas.map((tarea) => ({ ...tarea, incumplidos: 1 })) };
    expect(plazos.seCumple(tarde)).toBe(false);
  });

  it('deja de exigirse si la cuenta decía que no, o si un trabajo se alarga', () => {
    const [rm, edf] = estadosDeEscena('dos-reglas').map(([inicio]) => inicio);
    if (rm === undefined || edf === undefined) throw new Error('faltan historias');
    expect(plazos.exigible?.(rm)).toBe(false);
    expect(plazos.exigible?.(edf)).toBe(true);
    expect(plazos.exigible?.(motor.reducir(edf, { tipo: 'alargar', tarea: 0 }).estado)).toBe(false);
  });

  it('no se puede perder ni inventar tiempo', () => {
    const final = estadosDeEscena('dos-reglas')[0].at(-1);
    if (final === undefined) throw new Error('la escena no tiene final');
    expect(final.ocioso).toBe(2);
    expect(tiempo.seCumple(final)).toBe(true);
    expect(tiempo.seCumple({ ...final, ocioso: 0 })).toBe(false);
    expect(tiempo.seCumple({ ...final, diario: final.diario.slice(1) })).toBe(false);
  });
});
