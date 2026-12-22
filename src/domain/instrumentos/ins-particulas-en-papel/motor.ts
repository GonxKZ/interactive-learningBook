/**
 * La caja como mesa: se le da un paso, se coge una partícula y se pone en otra casilla, o se examina una
 * frase con los tres pasos de la demostración. El estado es la nota de la que habla el capítulo, con lo
 * justo para seguir. La hoja y todo lo demás se calculan a partir de ella.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Caja, Sentido } from './caja.ts';
import {
  buscarCiclo,
  contrario,
  darPaso,
  dibujar,
  estaDentro,
  huella,
  juntas,
  normalizar,
  seCruzan,
} from './caja.ts';
import { CONJETURAS } from './conjeturas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { cuandoFalla, examenDe, PASOS_DE_LA_PRUEBA } from './estado.ts';
import { narrar } from './narrar.ts';
import { haciaDonde } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

/** Si la caja ha vuelto a un dibujo o a un estado por el que ya había pasado. */
function vueltas({ inicial, rebote }: Estado, ahora: Caja, t: number): readonly Suceso[] {
  if (!rebote) return [];
  const { empiezaEn, periodo } = buscarCiclo(inicial);
  const seRepite: readonly Suceso[] =
    t > empiezaEn && (t - empiezaEn) % periodo === 0 ? [{ tipo: 'se-repite', como: empiezaEn, periodo }] : [];
  if (dibujar(ahora) !== dibujar(inicial) || huella(ahora) === huella(inicial)) return seRepite;
  const mismas = ahora.particulas.every(({ x }, i) => x === inicial.particulas[i]?.x);
  return [...seRepite, { tipo: 'mismo-dibujo', porque: mismas ? 'sentidos' : 'cambiadas' }];
}

function avanzar(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const { ahora: antes, rebote } = estado;
  const ahora = darPaso(antes, rebote);
  const t = estado.t + 1;
  const casillaDe = (nombre: string): number => antes.particulas.find((una) => una.nombre === nombre)?.x ?? 0;
  const deCadaUna = antes.particulas.flatMap(({ nombre, x: desde, v }, i): readonly Suceso[] => {
    const despues = ahora.particulas[i];
    if (despues === undefined) return [];
    if (despues.v !== v) return [{ tipo: 'rebota', nombre, desde, v, hasta: despues.x }];
    return estaDentro(desde, antes.ancho) && !estaDentro(despues.x, antes.ancho)
      ? [{ tipo: 'se-sale', nombre, casilla: despues.x }]
      : [];
  });
  return {
    estado: { ...estado, ahora, t },
    sucesos: [
      { tipo: 'avanzan', t, nombres: ahora.particulas.map(({ nombre }) => nombre) },
      ...deCadaUna,
      ...juntas(ahora).map((reunion): Suceso => ({ tipo: 'coinciden', ...reunion })),
      ...seCruzan(antes, ahora).map((nombres): Suceso => ({
        tipo: 'se-cruzan',
        nombres,
        casillas: [casillaDe(nombres[0]), casillaDe(nombres[1])],
      })),
      ...vueltas(estado, ahora, t),
    ],
  };
}

/** La misma caja con una partícula cambiada, otra vez en t = 0. */
function recolocar(
  estado: Estado,
  nombre: string,
  cambio: { readonly x?: number; readonly v?: Sentido },
): Estado {
  const inicial = {
    ...estado.inicial,
    particulas: estado.inicial.particulas.map((una) => (una.nombre === nombre ? { ...una, ...cambio } : una)),
  };
  return { ...estado, inicial, ahora: inicial, t: 0, probados: 0 };
}

const QUE_SE_PRUEBA = [
  'Se mira si la frase vale al empezar',
  'Se mira si cada paso la conserva',
  'Se mira si con ella basta',
] as const;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-particulas-en-papel',
  iniciar: ({ caja, rebote, conjetura }) => {
    const inicial = normalizar(caja);
    return { inicial, ahora: inicial, t: 0, rebote, conjetura, probados: 0 };
  },
  reducir: (estado, accion) => {
    const nada = (suceso: Suceso) => ({ estado, sucesos: [suceso] });
    if (accion.tipo === 'paso') return avanzar(estado);
    if (accion.tipo === 'proponer') {
      const { conjetura } = accion;
      if (conjetura === estado.conjetura && estado.probados === 0)
        return nada({ tipo: 'ya-propuesta', conjetura });
      return { estado: { ...estado, conjetura, probados: 0 }, sucesos: [{ tipo: 'propuesta', conjetura }] };
    }
    if (accion.tipo === 'probar') {
      const examen = examenDe(estado);
      if (examen === null || estado.probados >= PASOS_DE_LA_PRUEBA) {
        return nada({ tipo: 'nada-que-probar', hayFrase: examen !== null });
      }
      const paso = estado.probados + 1;
      return {
        estado: { ...estado, probados: paso },
        sucesos: [
          { tipo: 'probado', paso, inicial: estado.inicial, examen, cuando: cuandoFalla(examen, estado) },
        ],
      };
    }
    const { nombre } = accion;
    const particula = estado.inicial.particulas.find((una) => una.nombre === nombre);
    if (particula === undefined) return nada({ tipo: 'no-esta', nombre });
    if (accion.tipo === 'girar') {
      const v = contrario(particula.v);
      return { estado: recolocar(estado, nombre, { v }), sucesos: [{ tipo: 'girada', nombre, v }] };
    }
    const { casilla } = accion;
    const { ancho } = estado.inicial;
    if (!Number.isInteger(casilla) || !estaDentro(casilla, ancho))
      return nada({ tipo: 'no-cabe', casilla, ancho });
    if (casilla === particula.x && estado.t === 0) return nada({ tipo: 'ya-estaba', nombre, casilla });
    return {
      estado: recolocar(estado, nombre, { x: casilla }),
      sucesos: [{ tipo: 'puesta', nombre, casilla }],
    };
  },
  siguiente: ({ conjetura, probados }) => {
    if (conjetura === null) return { tipo: 'paso' };
    return probados < PASOS_DE_LA_PRUEBA ? { tipo: 'probar' } : null;
  },
  describir: (accion, { t, probados, inicial }) => {
    switch (accion.tipo) {
      case 'paso':
        return `Todas avanzan una casilla y se llega a t = ${t + 1}`;
      case 'poner':
        return `${accion.nombre} pasa a salir de la casilla ${accion.casilla}`;
      case 'girar': {
        const v = inicial.particulas.find(({ nombre }) => nombre === accion.nombre)?.v ?? 1;
        return `${accion.nombre} pasa a salir hacia ${haciaDonde(contrario(v))}`;
      }
      case 'proponer':
        return `Se pone a prueba «${CONJETURAS[accion.conjetura].texto}»`;
      case 'probar':
        return QUE_SE_PRUEBA[probados] ?? 'La prueba ya ha terminado';
    }
  },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'ninguna partícula se sale de la caja',
      seCumple: ({ ahora: { ancho, particulas } }) => particulas.every(({ x }) => estaDentro(x, ancho)),
      exigible: ({ rebote }) => rebote,
    },
    {
      nombre: 'cada partícula cambia de par a impar, o al revés, en cada paso',
      seCumple: ({ inicial, ahora, t }) =>
        ahora.particulas.every(({ x }, i) => (x - (inicial.particulas[i]?.x ?? x) - t) % 2 === 0),
    },
  ],
};
