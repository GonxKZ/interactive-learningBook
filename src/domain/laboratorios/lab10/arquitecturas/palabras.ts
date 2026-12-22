/** Lo que se dice de cada acción y de cada suceso de la mesa de las arquitecturas. */
import { REGLAS_DE_CLASE } from '../../../particulas/clases.ts';
import type { ClaseDeParticula } from '../../../particulas/clases.ts';
import type { Narracion } from '../../nucleo/motor.ts';
import { cifra, contar, enumerar, tamano } from '../comun/texto.ts';
import type { IdPrograma, Sistema } from './disposicion.ts';
import { disposicionDe, LIMITES } from './estado.ts';
import type { Accion, Estado, Suceso } from './estado.ts';
import { BYTES_POR_LINEA } from './pisada.ts';
import type { NivelDeZen4 } from './pisada.ts';

/** Cómo se nombra cada programa dentro de una frase. */
export const QUIEN: Readonly<Record<IdPrograma, string>> = {
  objetos: 'el programa de objetos',
  tabla: 'el de la tabla en C',
  variante: 'el del variant',
  campos: 'el de los arrays por campo',
  ecs: 'el ECS',
  mezcla: 'el que mezcla ECS y objetos',
};

/** Lo que pone en la lengüeta de cada programa. Distingue piezas que en dos programas se llaman igual. */
export const LENGUETA: Readonly<Record<IdPrograma, string>> = {
  objetos: 'objetos',
  tabla: 'tabla',
  variante: 'variant',
  campos: 'campos',
  ecs: 'ECS',
  mezcla: 'mezcla',
};

export const enMayuscula = (frase: string): string => `${frase.charAt(0).toUpperCase()}${frase.slice(1)}`;

/** El nombre propio de una partícula: «Chispa 3». */
export const nombreDeParticula = (clase: ClaseDeParticula, particula: number): string =>
  `${REGLAS_DE_CLASE[clase].nombre} ${particula}`;

const CON_ARTICULO: Readonly<Record<ClaseDeParticula, string>> = {
  chispa: 'la chispa',
  humo: 'el humo',
  metralla: 'la metralla',
  brasa: 'la brasa',
};

const TODAS: Readonly<Record<ClaseDeParticula, string>> = {
  chispa: 'las chispas',
  humo: 'el humo',
  metralla: 'la metralla',
  brasa: 'las brasas',
};

/** Qué hace cada sistema del ECS. El primero de estos textos vale para los demás programas. */
const QUE_HACE: Readonly<Record<Sistema, string>> = {
  todo: 'mueve',
  amortiguar: 'reduce el empujón que le llega',
  caer: 'suma a la velocidad el peso y los empujones',
  frenar: 'le quita velocidad',
  mover: 'suma la velocidad a la posición',
  rebotar: 'mira si se ha salido de la caja y le ajusta el brillo',
};

export function describir(accion: Accion, estado: Estado): string {
  const proximo = cifra(estado.fotograma + 1);
  switch (accion.tipo) {
    case 'fotograma':
      return estado.visita === null
        ? `Los ${estado.programas.length} programas dan el fotograma ${proximo}`
        : `Termina el fotograma ${proximo}`;
    case 'visita': {
      const { visitas, fichas } = disposicionDe(estado.configuracion, estado.mirado);
      const cual = visitas[estado.visita ?? 0];
      const ficha = fichas[cual?.particula ?? -1];
      if (cual === undefined || ficha === undefined) return `Termina el fotograma ${proximo}`;
      const quien = `${CON_ARTICULO[ficha.clase]} ${cual.particula}`;
      return cual.sistema === 'todo'
        ? `${enMayuscula(QUIEN[estado.mirado])} mueve ${quien}`
        : `El sistema «${cual.sistema}» pasa por ${quien}`;
    }
    case 'mirar':
      return `Mirar la memoria que recorre ${QUIEN[accion.programa]}`;
    case 'duplicar':
      return `Contar lo mismo con ${cifra(estado.poblacion * 2)} partículas`;
    case 'reducir':
      return `Contar lo mismo con ${cifra(estado.poblacion / 2)} partículas`;
  }
}

/** Cómo encuentra el programa la partícula y qué tiene que hacerle. */
function comoLlega(programa: IdPrograma, clase: ClaseDeParticula): string {
  switch (programa) {
    case 'objetos':
    case 'mezcla':
      return 'el programa sigue su puntero hasta el objeto, y el del objeto hasta la tabla virtual de su clase, para saber a qué función llamar';
    case 'tabla':
      return 'el programa lee de qué clase es y busca esa posición en la tabla de funciones';
    case 'variante':
      return 'el programa lee el índice que dice qué clase guarda este elemento';
    case 'campos':
    case 'ecs':
      return `este bucle solo recorre ${TODAS[clase]}, así que no hay nada que averiguar`;
  }
}

function deDondeVienen(lineas: number, deL2: number, deMemoria: number): string {
  const enL1 = lineas - deL2 - deMemoria;
  const partes = [
    ...(enL1 > 0 ? [`${cifra(enL1)} ya en L1`] : []),
    ...(deL2 > 0 ? [`${cifra(deL2)} de L2`] : []),
    ...(deMemoria > 0 ? [`${cifra(deMemoria)} de la memoria`] : []),
  ];
  return `Toca ${contar(lineas, 'línea', 'líneas')} de caché: ${enumerar(partes)}.`;
}

const CABEN: Readonly<Record<NivelDeZen4, string>> = {
  L1d: 'En L1 cabe lo que recorre',
  L2: 'En L2, lo que recorre',
  L3: 'En L3, lo que recorre',
  memoria: 'No cabe en ninguna caché lo que recorre',
};

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'fotograma': {
      const particulas = `${contar(suceso.cuantas, 'partícula', 'partículas')} un paso más allá`;
      return {
        texto: suceso.iguales
          ? `Fotograma ${cifra(suceso.numero)}: ${particulas}, con los mismos bits en todos los programas.`
          : `Fotograma ${cifra(suceso.numero)}: ${particulas}, pero los programas no las dejan iguales.`,
        piezas: ['pecera'],
      };
    }
    case 'recorrido': {
      const media = suceso.lineas === 0 ? 0 : suceso.bytes / suceso.lineas;
      const otros = suceso.otros.map(({ programa, lineas }) => `${QUIEN[programa]}, ${cifra(lineas)}`);
      return {
        texto:
          `${enMayuscula(QUIEN[suceso.programa])} ha tocado ${contar(suceso.lineas, 'línea', 'líneas')} de caché ` +
          `y ha usado, de media, ${cifra(media)} de los 64 bytes de cada una. ` +
          `Ha fallado en L1 ${contar(suceso.fallos, 'vez', 'veces')}. ` +
          `Líneas que han tocado los demás: ${otros.join('; ')}.`,
      };
    }
    case 'visita': {
      const quien = nombreDeParticula(suceso.clase, suceso.particula);
      const accion =
        suceso.sistema === 'todo'
          ? comoLlega(suceso.programa, suceso.clase)
          : `el sistema «${suceso.sistema}» ${QUE_HACE[suceso.sistema]}`;
      return {
        texto: `${quien}: ${accion}. ${deDondeVienen(suceso.lineas, suceso.deL2, suceso.deMemoria)}`,
        piezas: [suceso.programa, 'pecera', ...(suceso.cambia ? [`particula-${suceso.particula}`] : [])],
      };
    }
    case 'mirado': {
      const enLaPecera = suceso.aMedias
        ? 'Primero se ha acabado el fotograma que estaba a medias. El cambio de programa no mueve nada más.'
        : 'En la pecera no se ha movido nada.';
      return {
        texto:
          `Ahora ves la memoria que recorre ${QUIEN[suceso.programa]}: ` +
          `${contar(suceso.lineas, 'línea', 'líneas')} y ${contar(suceso.bytes, 'byte usado', 'bytes usados')}. ${enLaPecera}`,
      };
    }
    case 'ya-se-mira':
      return { texto: `Ya estás viendo ${QUIEN[suceso.programa]}.` };
    case 'no-esta':
      return {
        texto: `En esta escena no está ${QUIEN[suceso.programa]}. Se añade en la configuración, antes de empezar.`,
      };
    case 'poblacion': {
      const niveles = (['L1d', 'L2', 'L3', 'memoria'] as const).flatMap((nivel) => {
        const suyos = suceso.programas
          .filter((uno) => uno.nivel === nivel)
          .map(({ programa, lineas }) => `${QUIEN[programa]} (${tamano(lineas * BYTES_POR_LINEA)})`);
        return suyos.length === 0 ? [] : [`${CABEN[nivel]} ${enumerar(suyos)}.`];
      });
      return {
        texto: `Con ${cifra(suceso.cuantas)} partículas, en un Zen 4. ${niveles.join(' ')}`,
        piezas: ['escala'],
      };
    }
    case 'sin-mas-poblacion':
      return {
        texto: `La cuenta se queda en ${cifra(suceso.cuantas)} partículas. Se puede contar desde ${cifra(LIMITES.poblacion.minimo)} hasta ${cifra(LIMITES.poblacion.maximo)}.`,
      };
  }
}
