/**
 * La mesa del bucle del juego: qué hace el programa con el tiempo que pasa de un fotograma al siguiente.
 *
 * El bucle con acumulador es el de Fiedler, operación a operación. La máquina que lo ejecuta es de
 * mentira: su reloj avanza lo que se le dice que cuesta cada cosa. Así la misma partida se puede repetir
 * en una pantalla de 30 Hz y en una de 144.
 */
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { cifra } from '../comun/texto.ts';
import {
  duracion,
  faltaAlgunPaso,
  iniciar,
  lleva,
  LIMITES,
  MICROS,
  pasosQueTocan,
  proximaImagen,
} from './estado.ts';
import type { Accion, Configuracion, Dibujo, Estado, Fotograma, Suceso } from './estado.ts';
import { avanzar, EN_LA_SALIDA } from './fisica.ts';
import type { Cuerpo } from './fisica.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

function leerElReloj(estado: Estado): Transicion<Estado, Suceso> {
  const { configuracion, reloj, fotogramas, teclasPulsadas } = estado;
  const { politica, paso, tope, teclas } = configuracion;
  const ahora = reloj / MICROS;
  const medido = ahora - estado.leido;
  const lapso = tope !== null && medido > tope ? tope : medido;
  // El atado no usa el reloj, así que no acumula nada.
  const porVivir = lapso + (lleva(configuracion, 'fijo', 'interpolado') ? estado.acumulador : 0);
  const acumulador = politica === 'atado' ? 0 : porVivir;
  const numero = fotogramas.length + 1;
  const nuevas = teclas.slice(teclasPulsadas).filter((cuando) => cuando <= reloj).length;
  const despues: Estado = {
    ...estado,
    leido: ahora,
    acumulador,
    teclasPulsadas: teclasPulsadas + nuevas,
    quiereSaltar: estado.quiereSaltar || nuevas > 0,
    fotogramas: [
      ...fotogramas,
      { numero, leidoEn: reloj, lapso, recortado: medido - lapso, pasos: [], dibujo: null },
    ],
  };
  const sucesos: Suceso[] = [
    {
      tipo: 'leido',
      politica,
      numero,
      lapso,
      recortado: medido - lapso,
      acumulador,
      caben: pasosQueTocan(despues),
      paso,
    },
    ...(nuevas > 0 ? [{ tipo: 'tecla' as const, numero }] : []),
  ];
  return { estado: { ...despues, fase: faltaAlgunPaso(despues, 0) ? 'actualizar' : 'dibujar' }, sucesos };
}

const conElUltimo = (
  fotogramas: readonly Fotograma[],
  cambiar: (ultimo: Fotograma) => Fotograma,
): readonly Fotograma[] =>
  fotogramas.map((uno, lugar) => (lugar === fotogramas.length - 1 ? cambiar(uno) : uno));

function darPaso(estado: Estado): Transicion<Estado, Suceso> {
  const { configuracion, actual, quiereSaltar } = estado;
  const { politica, nivel, costeDelPaso } = configuracion;
  const dt = duracion(estado);
  const { cuerpo, contactos } = avanzar(actual, nivel, dt, quiereSaltar);
  const numero = estado.pasos + 1;
  const dado = { numero, dt, salta: quiereSaltar, cuerpo };
  const fotogramas = conElUltimo(estado.fotogramas, (uno) => ({ ...uno, pasos: [...uno.pasos, dado] }));
  const despues: Estado = {
    ...estado,
    reloj: estado.reloj + costeDelPaso,
    fotogramas,
    acumulador: politica === 'atado' ? 0 : estado.acumulador - dt,
    tiempo: estado.tiempo + dt,
    actual: cuerpo,
    anterior: actual,
    pasos: numero,
    quiereSaltar: false,
  };
  const enEste = fotogramas.at(-1)?.pasos.length ?? 0;
  return {
    estado: { ...despues, fase: faltaAlgunPaso(despues, enEste) ? 'actualizar' : 'dibujar' },
    sucesos: [
      {
        tipo: 'paso',
        politica,
        numero,
        dt,
        acumulador: despues.acumulador,
        salta: quiereSaltar,
        enElAire: !actual.apoyado,
      },
      ...contactos.map((contacto): Suceso => ({ tipo: 'contacto', contacto })),
    ],
  };
}

/** Lo que se dibuja: el último paso o, si se interpola, un punto entre los dos últimos. */
function componer(estado: Estado, visibleEn: number): Dibujo {
  const { configuracion, acumulador, actual, anterior, tiempo } = estado;
  if (configuracion.politica !== 'interpolado') {
    return { x: actual.x, y: actual.y, alfa: 1, instante: tiempo, visibleEn };
  }
  const alfa = acumulador / configuracion.paso;
  const mezclar = (campo: 'x' | 'y'): number => actual[campo] * alfa + anterior[campo] * (1 - alfa);
  // Antes del primer paso no hay dos estados: se dibuja la salida.
  const instante = estado.pasos === 0 ? 0 : tiempo - configuracion.paso + acumulador;
  return { x: mezclar('x'), y: mezclar('y'), alfa, instante, visibleEn };
}

function dibujar(estado: Estado): Transicion<Estado, Suceso> {
  const { configuracion, reloj, tironesPasados, fotogramas } = estado;
  const { politica, costeDeDibujar, hercios, tirones } = configuracion;
  const tocan = tirones.slice(tironesPasados).filter(({ desde }) => desde <= reloj);
  const deMas = tocan.reduce((suma, { dura }) => suma + dura, estado.tironPendiente);
  const visibleEn = proximaImagen(reloj + costeDeDibujar + deMas, hercios);
  const dibujo = componer(estado, visibleEn);
  const ultimo = fotogramas.at(-1);
  return {
    estado: {
      ...estado,
      fase: 'leer',
      reloj: visibleEn,
      fotogramas: conElUltimo(fotogramas, (uno) => ({ ...uno, dibujo })),
      tironesPasados: tironesPasados + tocan.length,
      tironPendiente: 0,
    },
    sucesos: [
      ...(deMas > 0 ? [{ tipo: 'tiron' as const, dura: deMas }] : []),
      {
        tipo: 'dibujado',
        politica,
        numero: ultimo?.numero ?? 0,
        alfa: dibujo.alfa,
        pasos: ultimo?.pasos.length ?? 0,
        total: estado.pasos,
        tarda: visibleEn - (ultimo?.leidoEn ?? 0),
        visibleEn,
      },
    ],
  };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  switch (estado.fase) {
    case 'leer':
      return leerElReloj(estado);
    case 'actualizar':
      return darPaso(estado);
    case 'dibujar':
      return dibujar(estado);
  }
}

export function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'seguir':
      return seguir(estado);
    case 'pulsar':
      return {
        estado: { ...estado, quiereSaltar: true },
        sucesos: [{ tipo: 'pulsada', yaEstaba: estado.quiereSaltar }],
      };
    case 'tiron': {
      const { minimo, maximo } = LIMITES.tiron;
      const dura = Number.isFinite(accion.dura)
        ? Math.round(Math.min(maximo, Math.max(minimo, accion.dura)))
        : minimo;
      return {
        estado: { ...estado, tironPendiente: Math.min(maximo, estado.tironPendiente + dura) },
        sucesos: [{ tipo: 'tiron-pedido', dura }],
      };
    }
  }
}

/** Un fotograma empezado se acaba siempre. */
export const siguiente = ({ fase, reloj, configuracion }: Estado): Accion | null =>
  fase === 'leer' && reloj >= configuracion.hasta ? null : { tipo: 'seguir' };

/** La partida entera otra vez, con las mismas teclas en los mismos pasos y todos los pasos iguales. */
export function repetirLaPartida({ configuracion, fotogramas }: Estado): Cuerpo {
  return fotogramas
    .flatMap(({ pasos }) => pasos)
    .reduce(
      (cuerpo, { salta }) => avanzar(cuerpo, configuracion.nivel, configuracion.paso, salta).cuerpo,
      EN_LA_SALIDA,
    );
}

const mismosBits = (a: Cuerpo, b: Cuerpo): boolean =>
  Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.vy, b.vy) && a.apoyado === b.apoyado;

/** Sumar pasos de 0,01 no da 1 exacto. Con menos de un microsegundo de diferencia, es el mismo tiempo. */
const CASI_NADA = 1e-6;

/** Lo que separa el tiempo de la partida del que ha leído en el reloj, sin contar lo que se ha tirado. */
export function desfase({ tiempo, acumulador, leido, fotogramas }: Estado): number {
  const tirado = fotogramas.reduce((suma, { recortado }) => suma + recortado, 0);
  return tiempo + acumulador + tirado - leido;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab10/bucle',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: {
    momento: ({ reloj }) => reloj,
    describir: (momento) => `${cifra(momento / 1000, 1)} ms`,
  },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'al dibujar, en el acumulador queda menos de un paso',
      seCumple: ({ fase, acumulador, configuracion }) =>
        acumulador >= 0 && (fase === 'actualizar' || acumulador < configuracion.paso),
    },
    {
      nombre:
        'lo que ha vivido la partida, más lo que queda por vivir y lo que se ha tirado, es lo que marca el reloj',
      seCumple: (estado) => Math.abs(desfase(estado)) < CASI_NADA,
      exigible: ({ configuracion }) => configuracion.politica !== 'atado',
    },
    {
      nombre: 'con las mismas teclas en los mismos pasos, la partida acaba igual, bit a bit',
      seCumple: (estado) => mismosBits(estado.actual, repetirLaPartida(estado)),
      exigible: ({ configuracion }) => !lleva(configuracion, 'variable', 'semifijo'),
    },
  ],
};
