import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenas } from './escenas.ts';
import { contenido } from './maquina.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './tipos.ts';

/** Cómo acaba una historia si nadie toca nada: los pasos, lo que queda guardado y lo que sigue sin liberar. */
function piloto(configuracion: Configuracion, horizonte: number): string {
  let estado = motor.iniciar(configuracion);
  let pasos = 0;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    if (pasos === horizonte) return `no acaba en ${horizonte}`;
    estado = motor.reducir(estado, accion).estado;
    pasos += 1;
  }
  const rota = estado.rotura === null ? '' : ', rota';
  return `${pasos} pasos, queda ${contenido(estado).join(' ') || 'nada'}, esperan ${estado.retirados.length}${rota}`;
}

describe('lo que pasa en cada escena si nadie toca nada', () => {
  it.each<[string, readonly string[]]>([
    ['el-que-llega-tarde-repite', ['13 pasos, queda 1, esperan 0', '12 pasos, queda nada, esperan 0']],
    ['cola-michael-scott', ['16 pasos, queda 1 2 3, esperan 0']],
    ['leer-lo-borrado', ['6 pasos, queda 2, esperan 0, rota']],
    ['todo-parece-igual', ['14 pasos, queda nada, esperan 0']],
    ['un-numero-de-mas', ['17 pasos, queda 3, esperan 0', '14 pasos, queda nada, esperan 0']],
    ['estoy-mirando-esto', ['28 pasos, queda 3, esperan 0', '14 pasos, queda nada, esperan 0']],
    ['cuando-todos-hayan-pasado', ['12 pasos, queda 2, esperan 0', '6 pasos, queda 2, esperan 0, rota']],
    ['un-lector-dormido', ['19 pasos, queda 5, esperan 0', '20 pasos, queda 5, esperan 0']],
    ['libre', ['41 pasos, queda 4, esperan 0']],
  ])('%s', (id, esperados) => {
    const escena = escenas.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
    const { configuracion, comparar, horizonte } = escena;
    const historias = [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])];
    expect(historias.map((una) => piloto(una, horizonte))).toEqual(esperados);
  });

  it('los nodos esperan al que duerme, y al despertar se liberan', () => {
    const { configuracion, comparar } = escenas.find(({ id }) => id === 'un-lector-dormido') ?? {};
    const esperando = [configuracion, comparar?.configuracion].map((una) => {
      if (una === undefined) throw new Error('falta la historia');
      let estado = motor.iniciar(una);
      const cuantos = [];
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        if (accion.tipo === 'avanzar' && accion.hilo === 1) cuantos.push(estado.retirados.length);
        estado = motor.reducir(estado, accion).estado;
      }
      return [...cuantos, estado.retirados.length];
    });
    // Con épocas, el que duerme da dos pasos antes y dos después: leer y salir. Con punteros de peligro, tres y uno.
    expect(esperando).toEqual([
      [0, 0, 4, 4, 0],
      [0, 0, 0, 1, 0],
    ]);
  });

  it('están todas', () => {
    expect(escenas.at(-1)?.id).toBe('libre');
    expect(escenas).toHaveLength(9);
  });
});

describe('las preguntas', () => {
  /** La opción correcta y su explicación, con otra configuración si se da. */
  function responder(
    id: string,
    otra?: (escena: (typeof escenas)[number]) => Partial<(typeof escenas)[number]>,
  ): { readonly opcion: string; readonly porque: string } {
    const escena = escenas.find((una) => una.id === id);
    if (escena?.prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
    const respuesta = responderEscena(motor, { ...escena, ...otra?.(escena) });
    if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    return { opcion: escena.prediccion.opciones[respuesta.opcion] ?? '', porque: respuesta.explicacion };
  }

  it.each<[string, string, string]>([
    [
      'el-que-llega-tarde-repite',
      'No, si escribe la cabeza sin mirar',
      'Con CAS saca 2 y 3, y sin mirar, 2 y 1.',
    ],
    ['cola-michael-scott', 'Mueve él el final y mete el suyo detrás', 'La cola acaba con 1, 2 y 3.'],
    [
      'leer-lo-borrado',
      'Sí, si otro lo saca y lo libera entre medias',
      'Hay historias en las que el hilo 1 mira detrás de A cuando ya está liberado. El CAS se habría dado cuenta',
    ],
    [
      'todo-parece-igual',
      'No, encuentra la misma dirección y acierta',
      'deja en la cabeza B, que ya está liberado',
    ],
    ['un-numero-de-mas', 'Solo con el contador', 'Lo que queda guardado es 3. Con otro reparto'],
    ['estoy-mirando-esto', 'Otra dirección', 'Le dan D.'],
    [
      'cuando-todos-hayan-pasado',
      'Con RCU, el valor viejo. Liberando en el acto, memoria liberada',
      'el hilo 1 lee 1 y el 3, que ha entrado después, 2.',
    ],
    [
      'un-lector-dormido',
      'Con épocas cinco, y con punteros de peligro tres',
      'Con épocas hacen falta 5 y con punteros de peligro, 3. El hilo dormido no dice qué mira, solo que está dentro',
    ],
  ])('%s', (id, opcion, frase) => {
    const respuesta = responder(id);
    expect(respuesta.opcion).toBe(opcion);
    expect(respuesta.porque).toContain(frase);
  });

  it('cambian de respuesta si cambia lo que ocurre', () => {
    /** Las dos historias iguales a la primera o a la segunda. */
    const repetir =
      (cual: 'primera' | 'segunda') =>
      ({ configuracion, comparar }: (typeof escenas)[number]): Partial<(typeof escenas)[number]> => {
        if (comparar === undefined) throw new Error('la escena no compara nada');
        const una = cual === 'primera' ? configuracion : comparar.configuracion;
        return { configuracion: una, comparar: { ...comparar, configuracion: una } };
      };
    const conPareja = escenas.filter(({ comparar }) => comparar !== undefined).map(({ id }) => id);
    expect(
      Object.fromEntries(
        conPareja.map((id) => [
          id,
          [responder(id, repetir('primera')).opcion, responder(id, repetir('segunda')).opcion],
        ]),
      ),
    ).toEqual({
      'el-que-llega-tarde-repite': ['Sí, en las dos historias', 'No, en ninguna de las dos'],
      'un-numero-de-mas': ['En las dos', 'En ninguna'],
      'estoy-mirando-esto': ['Otra dirección', 'A, que acaba de sacarlo él'],
      'cuando-todos-hayan-pasado': [
        'El valor viejo, en las dos historias',
        'El valor nuevo, en las dos historias',
      ],
      'un-lector-dormido': ['Cinco, en las dos historias', 'Tres, en las dos historias'],
    });
    const con =
      (recuperacion: Configuracion['recuperacion']) =>
      ({ configuracion }: (typeof escenas)[number]): Partial<(typeof escenas)[number]> => ({
        configuracion: { ...configuracion, recuperacion },
      });
    // Anotar y comprobar son pasos de más, y la historia se alarga.
    const anotando = (escena: (typeof escenas)[number]): Partial<(typeof escenas)[number]> => ({
      ...con('peligro')(escena),
      horizonte: 40,
    });
    expect(responder('leer-lo-borrado', anotando).opcion).toBe('No, si lo ha leído es que estaba en la pila');
    expect(responder('leer-lo-borrado', anotando).porque).toContain('no ocurre en ninguna historia');
    expect(responder('todo-parece-igual', con('contador')).opcion).toBe('Sí, falla y vuelve a empezar');
    const alReves = ({ configuracion }: (typeof escenas)[number]): Partial<(typeof escenas)[number]> => ({
      configuracion: { ...configuracion, turnos: [{ hilo: 2, acabadas: 1 }] },
    });
    expect(responder('cola-michael-scott', alReves).opcion).toBe('Mete el suyo en el sitio del otro');
    const solo = ({ configuracion }: (typeof escenas)[number]): Partial<(typeof escenas)[number]> => ({
      configuracion: { ...configuracion, hilos: configuracion.hilos.slice(0, 1) },
    });
    expect(responder('cola-michael-scott', solo).opcion).toBe('Espera a que el hilo 1 siga');
  });
});
