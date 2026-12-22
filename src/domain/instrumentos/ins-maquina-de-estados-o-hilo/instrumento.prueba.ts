import { describe, expect, it } from 'vitest';
import { mesaDeEstadosOHilo } from './instrumento.ts';
import type { Estado } from './motor.ts';
import { motor } from './motor.ts';

/** Cómo acaba una conversación cuando le llegan todos sus bytes, si el modelo no se para antes. */
function final(...llegan: readonly string[]) {
  let estado: Estado = motor.iniciar({ llegan });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return { estado, terminada: true };
}

/** Un final en el que solo se han elegido los mensajes que ha entregado cada versión. */
function entregan(maquina: readonly string[], hilo: readonly string[]) {
  const { estado } = final('');
  return {
    estado: {
      ...estado,
      conversaciones: estado.conversaciones.map((conversacion) => ({
        ...conversacion,
        maquina: { ...conversacion.maquina, entregados: maquina },
        hilo: { ...conversacion.hilo, entregados: hilo },
      })),
    },
    terminada: true,
  };
}

function escena(id: string) {
  const encontrada = mesaDeEstadosOHilo.escenarios.find((escenario) => escenario.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
}

/** Lo que el lector lee como respuesta buena, y su explicación, para unos finales. */
function respuesta(
  id: string,
  ...[primero, ...resto]: [ReturnType<typeof final>, ...ReturnType<typeof final>[]]
) {
  const { prediccion } = escena(id);
  if (prediccion?.segun === 'esta-historia') {
    return {
      opcion: prediccion.opciones[prediccion.correcta([primero])],
      explicacion: prediccion.explicacion([primero]),
    };
  }
  if (prediccion?.segun === 'todas-las-historias') {
    return {
      opcion: prediccion.opciones[prediccion.correcta([primero, ...resto])],
      explicacion: prediccion.explicacion([primero, ...resto]),
    };
  }
  throw new Error(`La escena «${id}» no pregunta nada que sepa contestar esta prueba`);
}

describe('qué queda en texto después de dos mensajes', () => {
  it('queda «sol» y la última letra de «hola»', () => {
    const { opcion, explicacion } = respuesta('una-conversacion', final('4hola3sol'));
    expect(opcion).toBe('La palabra «sola»');
    expect(explicacion).toContain('Hay «sola»');
  });

  it('quedaría un hueco si el primer mensaje fuera más corto', () => {
    const { opcion, explicacion } = respuesta('una-conversacion', final('2no3sol'));
    expect(opcion).toBe('La palabra «sol» y un hueco');
    expect(explicacion).toContain('Hay «sol »');
  });

  it('quedaría «hola» si el segundo mensaje no llegara', () => {
    expect(respuesta('una-conversacion', final('4hola')).opcion).toBe('La palabra «hola»');
  });
});

describe('si el orden de las letras cambia los mensajes', () => {
  it('no, cuando todos los finales entregan lo mismo', () => {
    const acaba = final('4hola3sol', '2no5adios');
    const { opcion, explicacion } = respuesta('dos-a-la-vez', acaba, acaba);
    expect(opcion).toBe('No, da igual cómo se mezclen');
    expect(explicacion).toContain('cada versión entrega 4 mensajes');
  });

  it.each([
    ['la máquina', entregan(['no'], ['sol'])],
    ['el hilo', entregan(['sol'], ['no'])],
  ])('sí, en cuanto un final se distingue de los demás en lo que entrega %s', (_quien, otro) => {
    expect(respuesta('dos-a-la-vez', entregan(['sol'], ['sol']), otro).opcion).toMatch(/^Sí/);
  });

  it('distingue dos mensajes de uno solo, y a la máquina del hilo', () => {
    expect(respuesta('dos-a-la-vez', entregan(['a', 'b'], []), entregan(['ab'], [])).opcion).toMatch(/^Sí/);
    expect(respuesta('dos-a-la-vez', entregan(['a'], []), entregan([], ['a'])).opcion).toMatch(/^Sí/);
  });

  it('distingue en qué conversación se entregó cada mensaje', () => {
    const una = final('1a', '');
    const otra = final('', '1a');
    expect(respuesta('dos-a-la-vez', una, otra).opcion).toMatch(/^Sí/);
  });
});

describe('quién entrega más mensajes después de un cero', () => {
  it('el hilo, que cuenta también el mensaje vacío', () => {
    const { opcion, explicacion } = respuesta('un-cero', final('04hola3sol4hola'));
    expect(opcion).toBe('El hilo');
    expect(explicacion).toMatch(/^La máquina entrega 0 y el hilo \d+\./);
  });

  it('la máquina, si fuera ella la que entrega más', () => {
    expect(respuesta('un-cero', entregan(['a', 'b'], ['a'])).opcion).toBe('La máquina de estados');
  });

  it('los mismos, si las dos entregan igual', () => {
    expect(respuesta('un-cero', entregan(['a'], ['a'])).opcion).toBe('Las dos versiones, los mismos');
  });
});
