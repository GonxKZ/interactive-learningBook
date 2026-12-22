import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mcs } from './algoritmos.ts';
import { escenas } from './escenas.ts';
import { estaAtascada, haAcabado, hayDosDentro } from './maquina.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './tipos.ts';

/** Lo que pasa en una historia si nadie toca nada: en cuántos pasos acaba y qué se ve por el camino. */
function piloto(configuracion: Configuracion, horizonte: number): string {
  let estado = motor.iniciar(configuracion);
  let pasos = 0;
  let coinciden = false;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    if (pasos === horizonte) return `no acaba en ${horizonte}`;
    estado = motor.reducir(estado, accion).estado;
    coinciden ||= hayDosDentro(estado.algoritmo, estado.maquina);
    pasos += 1;
  }
  const final = estaAtascada(estado.algoritmo, estado.maquina)
    ? 'se atasca'
    : haAcabado(estado.algoritmo, estado.maquina)
      ? 'acaba'
      : 'se queda a medias';
  return `${coinciden ? 'entran dos y ' : ''}${final} en ${pasos}`;
}

describe('lo que enseña cada escena si nadie toca nada', () => {
  it.each<[string, readonly string[]]>([
    ['comprobar-y-entrar', ['entran dos y acaba en 8', 'acaba en 6']],
    ['despues-de-ti', ['se atasca en 2']],
    ['dekker', ['acaba en 19']],
    ['peterson', ['acaba en 10']],
    ['peterson-sin-orden', ['entran dos y acaba en 16', 'acaba en 10']],
    ['panaderia', ['acaba en 18']],
    ['cola-con-turno', ['acaba en 12', 'acaba en 9']],
    ['cada-uno-en-su-sitio', ['acaba en 29', 'acaba en 16']],
    ['dormir-en-vez-de-girar', ['acaba en 3', 'acaba en 13']],
    ['despertar-perdido', ['se atasca en 5', 'acaba en 10']],
    ['uno-espera-al-otro', ['se atasca en 2', 'acaba en 10']],
    ['filosofos', ['se atasca en 5', 'acaba en 25']],
    ['libre', ['acaba en 21']],
  ])('%s', (id, esperados) => {
    const escena = escenas.find((una) => una.id === id);
    if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
    const { configuracion, comparar, horizonte } = escena;
    const historias = [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])];
    expect(historias.map((una) => piloto(una, horizonte))).toEqual(esperados);
  });

  it('están todas', () => {
    expect(escenas.at(-1)?.id).toBe('libre');
    expect(escenas).toHaveLength(13);
  });
});

describe('las preguntas', () => {
  /** La opción correcta y su explicación; con `alReves`, con las dos historias cambiadas de sitio. */
  function responder(id: string, alReves = false): { readonly opcion: string; readonly porque: string } {
    const escena = escenas.find((una) => una.id === id);
    if (escena?.prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
    const { configuracion, comparar } = escena;
    const respuesta = responderEscena(
      motor,
      alReves && comparar !== undefined
        ? {
            ...escena,
            configuracion: comparar.configuracion,
            comparar: { ...comparar, configuracion },
          }
        : escena,
    );
    if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    return { opcion: escena.prediccion.opciones[respuesta.opcion] ?? '', porque: respuesta.explicacion };
  }

  it.each<[string, string, string]>([
    ['comprobar-y-entrar', 'En cuatro', 'El camino más corto tiene 4 pasos'],
    ['despues-de-ti', 'Que no entre ninguno', 'bastan 2 pasos para que no entre nadie'],
    ['dekker', 'No, ninguna de las dos cosas', 'ha mirado los 99 estados'],
    ['peterson', 'No, en ningún orden', 'Hay 34 estados'],
    [
      'peterson-sin-orden',
      'Con `release` y `acquire` puede pasar, y con `seq_cst` no',
      'Con `release` bastan 6 pasos.',
    ],
    ['panaderia', 'Entra el hilo de número menor y el otro espera', 'En los 152 estados'],
    ['cola-con-turno', 'No: entran por el orden de los números', 'ha mirado 115 estados'],
    ['cada-uno-en-su-sitio', 'En MCS', 'En MCS hay 3 relecturas y con turno, 6.'],
    ['dormir-en-vez-de-girar', 'Ninguna', 'Cuando coinciden dos hacen falta 3.'],
    ['despertar-perdido', 'Sí, si el que avisa no coge el `mutex`', 'Bastan 5 pasos.'],
    ['uno-espera-al-otro', 'Pueden, si cada uno los coge en un orden', 'Bastan 2 pasos'],
    ['filosofos', 'Sí', 'en 5 pasos cada uno tiene un tenedor'],
  ])('%s', (id, opcion, frase) => {
    const respuesta = responder(id);
    expect(respuesta.opcion).toBe(opcion);
    expect(respuesta.porque).toContain(frase);
  });

  it('no contestan «no se puede» sin haberlo mirado todo', { timeout: 60_000 }, () => {
    const pregunta = escenas.find(({ id }) => id === 'dekker')?.prediccion;
    if (pregunta?.segun !== 'todas-las-historias') throw new Error('falta la pregunta de Dekker');
    const estado = motor.iniciar({ algoritmo: mcs(5), memoria: 'x86', busca: null, cuenta: false });
    expect(() => pregunta.correcta([{ estado, terminada: true }])).toThrow('demasiados estados');
  });

  it('cambian de respuesta si cambia lo que ocurre', () => {
    const conPareja = escenas.filter(({ comparar }) => comparar !== undefined).map(({ id }) => id);
    expect(Object.fromEntries(conPareja.map((id) => [id, responder(id, true).opcion]))).toEqual({
      'comprobar-y-entrar': 'No se puede: quien lo encuentra cerrado espera',
      'peterson-sin-orden': 'No, es el algoritmo de Peterson',
      'cola-con-turno': 'Sí, si es más rápido',
      'cada-uno-en-su-sitio': 'En el cerrojo con turno',
      'dormir-en-vez-de-girar': 'Dos, al cogerlo y al soltarlo',
      'despertar-perdido': 'No, el hilo 2 siempre avisa después de cambiar `listo`',
      'uno-espera-al-otro': 'No, alguno acaba soltando el suyo',
      filosofos: 'No hace falta: siempre come alguien',
    });
  });
});
