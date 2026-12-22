/** Lo que se dice de cada acción y de cada suceso de la mesa del fotograma. */
import type { Narracion } from '../../nucleo/motor.ts';
import { cifra, contar, enumerar } from '../comun/texto.ts';
import type { Barrera, Reparto } from './compilar.ts';
import { planDe } from './estado.ts';
import type { Accion, Averia, Estado, Suceso } from './estado.ts';
import { BYTES_POR_PAGINA } from './grafo.ts';
import type { Efecto, IdPase, IdRecurso } from './grafo.ts';

export const NOMBRE_DE_PASE: Readonly<Record<IdPase, string>> = {
  'mapa-de-sombras': 'Mapa de sombras',
  profundidad: 'Profundidad',
  geometria: 'Geometría',
  oclusion: 'Oclusión ambiental',
  difuminar: 'Quitar el grano',
  iluminar: 'Iluminación',
  particulas: 'Partículas',
  suavizar: 'Suavizado temporal',
  guardar: 'Guardar para mañana',
  brillos: 'Brillos',
  tono: 'Ajuste de tono',
  revisar: 'Ver las normales',
  presentar: 'Enseñar la imagen',
};

/** Como se nombran dentro de una frase, con su artículo. */
export const EL_PASE = (cual: IdPase): string => `el pase «${NOMBRE_DE_PASE[cual]}»`;

export const EL_RECURSO: Readonly<Record<IdRecurso, string>> = {
  sombras: 'el mapa de sombras',
  profundidad: 'la profundidad',
  color: 'el color de las superficies',
  normales: 'las normales',
  material: 'el material',
  oclusion: 'la oclusión con grano',
  'oclusion-suave': 'la oclusión',
  luz: 'la luz',
  suavizada: 'la luz suavizada',
  brillos: 'los brillos',
  historia: 'la historia',
  imagen: 'la imagen',
};

export const NOMBRE_DE_EFECTO: Readonly<Record<Efecto, string>> = {
  sombras: 'las sombras',
  oclusion: 'la oclusión ambiental',
  particulas: 'las partículas',
  suavizado: 'el suavizado temporal',
  brillos: 'los brillos',
  revision: 'la vista de las normales',
};

export const NOMBRE_DE_REPARTO: Readonly<Record<Reparto, string>> = {
  'sin-compartir': 'cada recurso con su memoria',
  'segun-llegan': 'compartida, según van llegando',
  'grandes-primero': 'compartida, con los grandes primero',
};

export const recursos = (cuales: readonly IdRecurso[]): string =>
  enumerar(cuales.map((uno) => EL_RECURSO[uno]));

const PAGINAS_POR_MIB = 2 ** 20 / BYTES_POR_PAGINA;

/** Páginas de 64 KiB, escritas en MiB. */
export const enMiB = (paginas: number): string => {
  const valor = paginas / PAGINAS_POR_MIB;
  return `${cifra(valor, Number.isInteger(valor) ? 0 : 1)} MiB`;
};

/** Microsegundos, escritos en milisegundos. */
export const enMs = (micros: number): string => `${cifra(micros / 1000, 1)} ms`;

const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** «al mapa», «a la luz»: la preposición con su artículo. */
export const al = (texto: string): string => (texto.startsWith('el ') ? `a${texto.slice(1)}` : `a ${texto}`);

function loQueToca(estado: Estado): string {
  const { fase, hechos, orden, fotograma } = estado;
  switch (fase) {
    case 'declarar': {
      const cual = orden[hechos];
      return cual === undefined ? 'Acabar de declarar' : `Declarar ${EL_PASE(cual)}`;
    }
    case 'descartar': {
      const descarte = planDe(estado).descartes[hechos];
      return descarte === undefined ? 'Buscar pases que nadie mire' : `Quitar ${EL_PASE(descarte.pase)}`;
    }
    case 'repartir':
      return 'Repartir la memoria y poner las barreras';
    case 'ejecutar': {
      const { pases } = planDe(estado);
      const otro = hechos === pases.length;
      const cual = pases[otro ? 0 : hechos]?.id ?? 'presentar';
      return `Mandar ${EL_PASE(cual)} a la tarjeta, en el fotograma ${cifra(fotograma + (otro ? 2 : 1))}`;
    }
    case 'acabado':
      return 'No queda nada por dibujar';
  }
}

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'seguir':
      return loQueToca(estado);
    case 'efecto':
      return `${estado.efectos.includes(accion.efecto) ? 'Quitar' : 'Poner'} ${NOMBRE_DE_EFECTO[accion.efecto]}`;
    case 'adelantar':
      return `Declarar antes ${EL_PASE(accion.pase)}`;
    case 'retrasar':
      return `Declarar después ${EL_PASE(accion.pase)}`;
    case 'repartir':
      return `Repartir la memoria: ${NOMBRE_DE_REPARTO[accion.reparto]}`;
    case 'barrera':
      return estado.sinBarreras.includes(accion.barrera)
        ? 'Volver a poner una barrera'
        : 'Quitar una barrera';
  }
}

/** Lo que tiene que pasar antes, dicho detrás de «espera». */
export function aQueEspera({ a, recurso, motivo }: Barrera): string {
  switch (motivo) {
    case 'leer':
      return `a que ${EL_PASE(a)} acabe de escribir ${EL_RECURSO[recurso]}`;
    case 'reescribir':
      return `a que ${EL_PASE(a)} deje de usar ${EL_RECURSO[recurso]} de antes`;
    case 'sitio':
      return `a que ${EL_PASE(a)} deje libre la memoria que le toca ${al(EL_RECURSO[recurso])}`;
  }
}

export function narrarAveria(averia: Averia): string {
  switch (averia.tipo) {
    case 'a-medias': {
      const { pase, recurso, de, escrito } = averia;
      return (
        `${enMayuscula(EL_PASE(pase))} lee ${EL_RECURSO[recurso]} cuando ${EL_PASE(de)} lleva escrito el ${cifra(Math.floor(escrito * 100))} %. ` +
        'En el resto encuentra lo que hubiera antes.'
      );
    }
    case 'pisado': {
      const { pase, recurso, encima, paginas } = averia;
      return `${enMayuscula(EL_PASE(pase))} busca ${EL_RECURSO[recurso]} y en ${enMiB(paginas)} de su sitio hay ${encima.length === 1 ? 'otra cosa' : 'otras cosas'}: ${recursos(encima)}.`;
    }
    case 'pisa': {
      const { pase, recurso, lector, lee } = averia;
      return `${enMayuscula(EL_PASE(pase))} escribe ${EL_RECURSO[recurso]} mientras ${EL_PASE(lector)} todavía lee ${EL_RECURSO[lee]} en ese mismo sitio.`;
    }
  }
}

function narrarDeclarado({ pase, lee, escribe }: Extract<Suceso, { tipo: 'declarado' }>): string {
  const partes = [
    ...(lee.length === 0 ? [] : [`lee ${recursos(lee)}`]),
    ...(escribe.length === 0 ? [] : [`escribe ${recursos(escribe)}`]),
  ];
  return `${enMayuscula(EL_PASE(pase))} dice que ${partes.join(' y ')}. Todavía no se dibuja nada.`;
}

function narrarReparto({
  pico,
  minimo,
  sueltas,
  aparte,
  barreras,
}: Extract<Suceso, { tipo: 'repartida' }>): string {
  const ahorro =
    pico === sueltas
      ? `Cada recurso tiene su sitio: ${enMiB(pico)}`
      : `Los recursos que no coinciden comparten sitio: ${enMiB(pico)} en vez de ${enMiB(sueltas)}`;
  const suelo =
    pico === minimo
      ? 'No se puede bajar más, porque en el peor momento hace falta todo eso a la vez'
      : `En el peor momento hacen falta a la vez ${enMiB(minimo)}`;
  const guardado =
    aparte === 0 ? '' : ` Lo que tiene que durar hasta el fotograma siguiente va aparte: ${enMiB(aparte)}.`;
  return `${ahorro}. ${suelo}.${guardado} El grafo pone ${contar(barreras, 'barrera', 'barreras')}.`;
}

const RECOMPILAR: Readonly<Record<Accion['tipo'], (que: string) => string>> = {
  seguir: () => 'Se vuelve a compilar',
  efecto: (que) => `El fotograma va ahora ${que}`,
  adelantar: (que) => `«${que}» se declara antes`,
  retrasar: (que) => `«${que}» se declara después`,
  repartir: (que) => `Se reparte la memoria de otra manera: ${que}`,
  barrera: () => 'Cambian las barreras',
};

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'declarado':
      return { texto: narrarDeclarado(suceso), piezas: [`pase/${suceso.pase}`] };
    case 'descartado': {
      const { pase, enBalde } = suceso.descarte;
      return {
        texto: `Nadie va a leer ${recursos(enBalde)}. ${enMayuscula(EL_PASE(pase))} sobra, y se quita.`,
        piezas: [`pase/${pase}`],
      };
    }
    case 'nada-que-quitar':
      return { texto: 'Todo lo que escribe cada pase lo lee alguien. No sobra ninguno.' };
    case 'repartida':
      return { texto: narrarReparto(suceso), piezas: ['memoria'] };
    case 'ejecutado': {
      const { pase, inicio, fin, espera } = suceso;
      const porque = espera === null ? '' : ` Ha tenido que esperar ${aQueEspera(espera)}.`;
      return {
        texto: `${enMayuscula(EL_PASE(pase))} empieza a los ${enMs(inicio)} y acaba a los ${enMs(fin)}.${porque}`,
        piezas: [`pase/${pase}`],
      };
    }
    case 'averia':
      return { texto: narrarAveria(suceso.averia), piezas: [`pase/${suceso.averia.pase}`] };
    case 'fotograma': {
      const { numero, dura, averias } = suceso;
      const mal =
        averias === 0
          ? 'y sale bien'
          : `con ${contar(averias, 'lectura estropeada', 'lecturas estropeadas')} hasta ahora`;
      return {
        texto: `El fotograma ${cifra(numero + 1)} ha tardado ${enMs(dura)}, ${mal}.`,
        piezas: ['tarjeta'],
      };
    }
    case 'recompilar':
      return { texto: `${RECOMPILAR[suceso.porque](suceso.que)}. Hay que volver a compilar el grafo.` };
    case 'acabado':
      return { texto: 'Ya se han dibujado todos los fotogramas.' };
    case 'no-hay-barrera':
      return { texto: 'En este grafo no hay ninguna barrera como esa.' };
    case 'no-se-puede':
      return {
        texto:
          suceso.motivo === 'extremo'
            ? `${enMayuscula(EL_PASE(suceso.pase))} no se puede mover más hacia ese lado.`
            : `${enMayuscula(EL_PASE(suceso.pase))} no puede cambiar su turno con el de al lado: uno de los dos usa lo que escribe el otro.`,
      };
  }
}
