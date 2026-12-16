/**
 * Vocabulario de máquina. Ninguna de estas palabras está prohibida: «fundamental» o «explorar» salen en
 * cualquier libro. Lo que delata al texto automático es la acumulación, así que se cuentan por párrafo.
 */
import { coincidencias, reglaPorBloque } from './buscar.ts';
import { alEmpezar, expresion, flexiones, formas } from './expresiones.ts';
import { frases, palabras } from './frases.ts';
import type { Tramo } from './lectura.ts';
import type { Regla } from './regla.ts';
import { dentroDeTermino, tramosDeTerminos } from './terminos.ts';

const ADJETIVOS = [
  'crucial',
  'fundamental',
  'esencial',
  'clave',
  'vital',
  'robusto',
  'potente',
  'sólido',
  'profundo',
  'intrincado',
  'meticuloso',
  'vibrante',
  'valioso',
  'duradero',
  'integral',
  'holístico',
  'innovador',
  'revolucionario',
  'fascinante',
  'elegante',
  'multifacético',
];

const VERBOS = [
  'destacar',
  'subrayar',
  'resaltar',
  'evidenciar',
  'potenciar',
  'fomentar',
  'impulsar',
  'aprovechar',
  'abordar',
  'adentrar',
  'sumergir',
  'profundizar',
  'explorar',
  'desentrañar',
  'navegar',
  'desbloquear',
  'orquestar',
  'empoderar',
];

const PALABRAS = expresion([
  ...ADJETIVOS.flatMap((adjetivo) => flexiones(adjetivo)),
  ...VERBOS.map((verbo) => formas(verbo)),
  'adentrarse|adentrándose|adentrarnos|adentrémonos|sumergirse|sumergiéndose|sumergirnos|sumerjámonos',
  `${formas('poner', 'pone', 'ponen', 'puso', 'pusieron', 'pondrá', 'pondrán', 'pondría', 'pondrían', 'ponga', 'pongan', 'puesto', 'puesta', 'pusiera')} de (relieve|manifiesto)`,
  'panoramas?|ecosistemas?|entramados?|tapiz|tapices|abanicos?|sinergias?|matices|complejidades|viajes?',
  '(?<=(un|este|nuestro|breve|rápido|apasionante) )recorrido|recorrido(?= por)',
]);

const ARRANQUES = alEmpezar([
  'además|asimismo|por otro lado|en este sentido|en definitiva|en última instancia|dicho esto|ahora bien',
]);

/** Los usos técnicos de algunas de esas palabras, que no cuentan. */
const USOS_TECNICOS = expresion([
  '(el|la|los|las|un|una|unos|unas|su|sus|esta|esa|cada|otra|otras|misma|nueva|cuya|de|del|por|con|sin|sobre|entre|cualquier|palabra|palabras) clave',
  'claves',
  'claves?(-| )(pública|públicas|privada|privadas|primaria|primarias|secundaria|secundarias|foránea|foráneas|de|del|valor)',
  'robust(o|a|os|as) (frente a|ante|contra)',
  '(copias?|aprendizaje|redes|red|neuronal|neuronales) profund(o|a|os|as)',
  'estado sólido',
  '(tipos?|teorema|constantes?|estado|frecuencia) fundamental(es)?',
  '(la|una|las|unas|tipos?|cálculo) integral(es)?',
  'viajes? (a (la )?memoria|de ida y vuelta|al disco|a disco|a la caché|al núcleo)',
  'ciclo vital',
  'recorridos? (en|de|del|inorden|preorden|postorden)',
  '(la|una|las|unas|de|esta|esa|su|sus|sin|con) evidencias?',
  '(la|una|las|unas|su|sus|de|del|esta|esa|cada|otra|misma|mayor|menor|gran|alta|baja|por|en|con|sin) potencias?',
  'potencias de',
]);

export interface PalabraDeMaquina extends Tramo {
  readonly palabra: string;
}

/** Las palabras de máquina de un texto ya tapado, sin sus usos técnicos. */
export function palabrasDeMaquina(texto: string): PalabraDeMaquina[] {
  const tecnicos = coincidencias(USOS_TECNICOS, texto);
  const enUsoTecnico = ({ inicio, fin }: Tramo): boolean =>
    tecnicos.some((tecnico) => tecnico.inicio <= inicio && fin <= tecnico.fin);
  const arranques = frases(texto).flatMap((frase): Tramo[] => {
    const encontrado = ARRANQUES.exec(texto.slice(frase.inicio, frase.fin));
    if (encontrado === null) return [];
    const inicio = frase.inicio + encontrado.index;
    return [{ inicio, fin: inicio + encontrado[0].length }];
  });
  return [...coincidencias(PALABRAS, texto).filter((tramo) => !enUsoTecnico(tramo)), ...arranques]
    .sort((a, b) => a.inicio - b.inicio)
    .map((tramo) => ({ ...tramo, palabra: texto.slice(tramo.inicio, tramo.fin).replace(/\s+/gu, ' ') }));
}

const MINIMO = 3;
/** En un párrafo largo, las palabras tienen que estar a menos de esta distancia para contar juntas. */
const VENTANA_EN_PALABRAS = 150;

interface Situada extends PalabraDeMaquina {
  /** Cuántas palabras del bloque hay antes. */
  readonly posicion: number;
}

const juntas = (grupo: readonly Situada[]): boolean => {
  const posiciones = grupo.map(({ posicion }) => posicion);
  return Math.max(...posiciones) - Math.min(...posiciones) <= VENTANA_EN_PALABRAS;
};

/** El primer racimo de palabras en el que cada tres seguidas caben en la ventana; vacío si no hay. */
function racimo(situadas: readonly Situada[]): readonly Situada[] {
  const primera = situadas
    .slice(0, 1 - MINIMO)
    .findIndex((_, indice) => juntas(situadas.slice(indice, indice + MINIMO)));
  if (primera === -1) return [];
  let fin = primera + MINIMO;
  while (fin < situadas.length && juntas(situadas.slice(fin + 1 - MINIMO, fin + 1))) fin += 1;
  return situadas.slice(primera, fin);
}

export const vocabularioDeMaquina: Regla = reglaPorBloque(
  {
    id: 'vocabulario-de-maquina',
    gravedad: 'aviso',
    familia: 'vocabulario',
    detecta:
      'Tres o más palabras de las que abusan los textos automáticos en un mismo párrafo: «crucial», «fundamental», «abordar», «explorar», «panorama» o «además».',
    porQue:
      'Cada una por separado es corriente. Juntas, dan al párrafo un tono de folleto que el lector reconoce enseguida.',
    arreglo:
      'Cambia cada una por lo que significa en esa frase: en vez de «un paso crucial», di qué falla si te lo saltas. Los usos técnicos («clave pública», «tipos fundamentales») no cuentan.',
  },
  (bloque, contexto) => {
    const comienzos = palabras(bloque.voz).map((palabra) => palabra.inicio);
    const terminos = tramosDeTerminos(bloque.voz, contexto.terminos);
    const grupo = racimo(
      palabrasDeMaquina(bloque.voz)
        .filter((encontrada) => !dentroDeTermino(encontrada, terminos))
        .map((encontrada) => ({
          ...encontrada,
          posicion: comienzos.filter((comienzo) => comienzo < encontrada.inicio).length,
        })),
    );
    if (grupo.length === 0) return [];
    const lista = grupo.map(({ palabra }) => palabra).join(', ');
    return [
      {
        inicio: Math.min(...grupo.map(({ inicio }) => inicio)),
        fin: Math.max(...grupo.map(({ fin }) => fin)),
        mensaje: `En el mismo párrafo hay ${grupo.length} palabras de máquina: ${lista}.`,
      },
    ];
  },
);

export const VOCABULARIO: readonly Regla[] = [vocabularioDeMaquina];
