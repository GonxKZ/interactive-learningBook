/**
 * El buscador de nombres visto desde la página: pregunta a un trabajador, que tiene el índice y busca sin
 * ocupar el hilo en el que se escribe y se pinta.
 *
 * El trabajador atiende una pregunta cada vez. Si mientras tanto el lector sigue escribiendo, de las que
 * esperan solo le llega la última: las otras se contestan vacías, porque ya nadie va a mirar su respuesta.
 */
import type { Avance, BuscadorDeNombres, Consulta, Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import { esDelTrabajador } from './mensajes.ts';
import type { DelTrabajador, Trabajador } from './mensajes.ts';

interface Pregunta {
  readonly consulta: Consulta;
  readonly respuesta: PromiseWithResolvers<readonly Hallazgo[]>;
}

export function crearBuscadorDeNombres(abrir: () => Trabajador): BuscadorDeNombres {
  const oyentes = new Set<(avance: Avance) => void>();
  let trabajador: Trabajador | null = null;
  /** Se cumple con la primera parte del índice. `null` si hay que pedirlo, por primera vez o de nuevo. */
  let listo: PromiseWithResolvers<undefined> | null = null;
  let falta = false;
  let numero = 0;
  let enCurso: Pregunta | null = null;
  let siguiente: Pregunta | null = null;

  const tirar = (error: Error): void => {
    listo?.reject(error);
    listo = null;
  };

  function preguntar(): void {
    if (enCurso !== null || siguiente === null) return;
    enCurso = siguiente;
    siguiente = null;
    numero += 1;
    trabajador?.postMessage({ tipo: 'buscar', numero, consulta: enCurso.consulta });
  }

  function atender(mensaje: DelTrabajador): void {
    if (mensaje.tipo === 'avance') {
      const { partes, falta: motivo } = mensaje;
      falta = motivo !== null;
      if (partes > 0) listo?.resolve(undefined);
      else tirar(new Error(motivo ?? 'El índice de nombres no tiene nada'));
      for (const oyente of oyentes) oyente({ partes, falta: motivo });
      return;
    }
    if (mensaje.numero !== numero) return;
    const respuesta = enCurso?.respuesta;
    enCurso = null;
    if (mensaje.tipo === 'respuesta') respuesta?.resolve(mensaje.hallazgos);
    else respuesta?.reject(new Error(mensaje.motivo));
    preguntar();
  }

  function contratar(): Trabajador {
    const nuevo = abrir();
    nuevo.alOir(({ data }) => {
      if (esDelTrabajador(data)) atender(data);
    });
    nuevo.alCaer(() => {
      const caida = new Error('El buscador ha dejado de funcionar');
      trabajador = null;
      tirar(caida);
      for (const pregunta of [enCurso, siguiente]) pregunta?.respuesta.reject(caida);
      enCurso = null;
      siguiente = null;
    });
    return nuevo;
  }

  const preparar = async (): Promise<void> => {
    trabajador ??= contratar();
    if (listo === null || falta) {
      falta = false;
      listo ??= Promise.withResolvers();
      trabajador.postMessage({ tipo: 'preparar' });
    }
    await listo.promise;
  };

  return {
    preparar,
    buscar: async (consulta) => {
      const pregunta: Pregunta = { consulta, respuesta: Promise.withResolvers() };
      // Si falla antes de que nadie la espere, quien se entera es `preparar`.
      pregunta.respuesta.promise.catch(() => undefined);
      siguiente?.respuesta.resolve([]);
      siguiente = pregunta;
      try {
        await preparar();
      } catch (error) {
        if (siguiente === pregunta) siguiente = null;
        throw error;
      }
      preguntar();
      return pregunta.respuesta.promise;
    },
    alAvanzar: (oyente) => {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
  };
}
