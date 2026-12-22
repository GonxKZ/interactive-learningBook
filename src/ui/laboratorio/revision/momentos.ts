/** Los momentos de una mesa en los que se mira su dibujo. */
import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { alargar, empezar, estadoEn } from '#aplicacion/laboratorio/pista.ts';
import type { Instante } from '#aplicacion/laboratorio/reproductor.ts';
import { historiasDe } from '#aplicacion/laboratorio/recorrido.ts';
import type { HistoriaRevisable } from '#aplicacion/laboratorio/recorrido.ts';
import type { Escenario, Motor } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Momento<Configuracion, Estado, Accion, Suceso> {
  /** «escena «sb», historia «Sin búfer», paso 3». */
  readonly lugar: string;
  readonly escena: string;
  /** «escena «sb», historia «Sin búfer»»: los momentos que se ven uno detrás de otro en el mismo sitio. */
  readonly historia: string;
  readonly instante: Instante<Configuracion, Estado, Accion, Suceso>;
}

/** La historia que se cuenta sola, que es la que se imprime y la que ve quien no toca nada. */
function momentosDelPiloto<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  { escenario, lugar }: HistoriaRevisable<Configuracion, Estado, Accion>,
): readonly Momento<Configuracion, Estado, Accion, Suceso>[] {
  const { configuracion, horizonte, id: escena } = escenario;
  const pista = alargar(motor, empezar(motor, escenario, configuracion), horizonte, Infinity);
  return [null, ...pista.pasos].map((dado, paso) => ({
    lugar: `${lugar}, paso ${paso}`,
    escena,
    historia: lugar,
    instante: {
      configuracion,
      paso,
      pasos: pista.pasos.length,
      estado: estadoEn(pista, paso),
      anterior: paso === 0 ? null : estadoEn(pista, paso - 1),
      sucesos: dado?.sucesos ?? [],
      dado,
    },
  }));
}

/**
 * Los momentos de una escena, sin repetir estados: primero los de sus historias enteras y después, hasta
 * `limite`, los que salen de elegir otra cosa. `acciones` son las del lector que el dibujo ofrece aparte.
 */
export function momentosDe<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escena: Escenario<Configuracion, Estado, Accion>,
  acciones: (estado: Estado) => readonly Accion[],
  limite: number,
): readonly Momento<Configuracion, Estado, Accion, Suceso>[] {
  return historiasDe(escena).flatMap((historia) => {
    const momentos = [...momentosDelPiloto(motor, historia)];
    const vistos = new Set(momentos.map(({ instante }) => claveDe(instante.estado)));
    // La lista crece mientras se recorre: de cada estado nuevo también se sale.
    for (const { lugar, instante } of momentos) {
      const { estado, paso } = instante;
      if (paso >= escena.horizonte) continue;
      for (const accion of [...(motor.alternativas?.(estado) ?? []), ...acciones(estado)]) {
        if (momentos.length >= limite) return momentos;
        const { estado: siguiente, sucesos } = motor.reducir(estado, accion);
        const clave = claveDe(siguiente);
        if (vistos.has(clave)) continue;
        vistos.add(clave);
        momentos.push({
          lugar: `${lugar} → ${motor.describir(accion, estado)}`,
          escena: escena.id,
          historia: historia.lugar,
          instante: {
            ...instante,
            paso: paso + 1,
            pasos: Math.max(instante.pasos, paso + 1),
            estado: siguiente,
            anterior: estado,
            sucesos,
            dado: { accion, sucesos, estado: siguiente, propio: true },
          },
        });
      }
    }
    return momentos;
  });
}
