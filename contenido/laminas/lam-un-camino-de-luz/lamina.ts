import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const VIDA = '15_lib_2025_shirley_black_hollasch_ray_tracing_the_rest_of_your_life';
const FIN = '15_lib_2025_shirley_black_hollasch_ray_tracing_in_one_weekend';
const PBRT: Cita = { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_system_overview', lugar: '§ 1.3.6' };
const KAJIYA: Cita = {
  recurso: '15_pap_1986_kajiya_the_rendering_equation_siggraph',
  lugar: 'pp. 148 y 149',
};
const VENTANA: Cita = { recurso: FIN, lugar: '§ Sending Rays Into the Scene' };
const MATE: Cita = { recurso: FIN, lugar: '§ True Lambertian Reflection' };
const MEZCLA: Cita = { recurso: VIDA, lugar: '§ Mixture Densities' };
const HACIA_LA_LUZ: Cita = { recurso: VIDA, lugar: '§ Getting the PDF of a Light' };

const piezas: readonly Pieza[] = [
  {
    id: 'ojo',
    padre: null,
    nombre: 'El ojo',
    categoria: 'ilustracion',
    queEs: 'Un punto a 1,9 metros del suelo. De él salen todos los caminos.',
    porQue:
      'Los que empiezan aquí sirven todos. De los que empiezan en la lámpara, casi ninguno acabaría en un sitio tan pequeño.',
    cita: PBRT,
  },
  {
    id: 'imagen',
    padre: null,
    nombre: 'La imagen',
    categoria: 'ilustracion',
    queEs: 'Una ventana delante del ojo, de 72 letras de ancho y 24 de alto.',
    porQue: 'Por cada letra se lanzan caminos, y la letra es la media de lo que traen.',
    cita: VENTANA,
  },
  {
    id: 'imagen/letra',
    padre: 'imagen',
    nombre: 'La letra de este camino',
    categoria: 'ilustracion',
    queEs: 'El rayo no pasa por el centro de la letra. Pasa por un sitio al azar dentro de ella.',
    porQue: 'Los bordes de las cosas salen suaves, porque unos caminos caen a un lado y otros al otro.',
    cita: VENTANA,
  },
  {
    id: 'camino',
    padre: null,
    nombre: 'El camino',
    ingles: 'path',
    categoria: 'implementacion',
    queEs:
      'Cinco rayos seguidos, unos veinte metros y medio en total. Cada uno sale de donde ha dado el anterior.',
    porQue: 'En cada choque sigue uno solo. Si siguieran dos, en veinte choques habría un millón.',
    termino: 'trazado-de-caminos',
    cita: KAJIYA,
  },
  {
    id: 'camino/al-suelo',
    padre: 'camino',
    nombre: 'Del ojo al suelo',
    ingles: 'camera ray',
    categoria: 'implementacion',
    queEs: 'El único que no se ha elegido a suertes, o casi. 9,2 metros.',
    porQue: 'Pasa por la letra que se está pintando, y lo que toque es lo que se ve ahí.',
    termino: 'rayo',
    cita: VENTANA,
  },
  {
    id: 'camino/a-la-pared',
    padre: 'camino',
    nombre: 'Del suelo a la pared',
    categoria: 'implementacion',
    queEs: '3,6 metros en una dirección que ha elegido el suelo con sus dados.',
    porQue:
      'Una de cada dos veces se apunta a la lámpara. Esta ha tocado la otra mitad, y por eso cuenta el doble.',
    cita: MEZCLA,
  },
  {
    id: 'camino/al-techo',
    padre: 'camino',
    nombre: 'De la pared al techo',
    categoria: 'implementacion',
    queEs: '2,1 metros. A partir de aquí queda más rojo que otra cosa.',
    porQue: 'La pared se ha quedado con casi todo el verde y el azul, y ningún choque los devuelve.',
    cita: MATE,
  },
  {
    id: 'camino/a-la-canica',
    padre: 'camino',
    nombre: 'Del techo a la canica',
    categoria: 'implementacion',
    queEs: '2,9 metros hacia abajo, hasta la canica mate.',
    porQue: 'La lámpara está en el mismo techo, y desde él no se la puede apuntar.',
    cita: MATE,
  },
  {
    id: 'camino/a-la-lampara',
    padre: 'camino',
    nombre: 'De la canica a la lámpara',
    categoria: 'implementacion',
    queEs: '2,7 metros. Se ha apuntado a un sitio cualquiera de la lámpara, y no había nada en medio.',
    porQue: 'Buscándola al azar se habría tardado muchos rebotes más.',
    termino: 'muestreo-por-importancia',
    cita: HACIA_LA_LUZ,
  },
  {
    id: 'cuarto',
    padre: null,
    nombre: 'El cuarto',
    categoria: 'ilustracion',
    queEs: 'Una caja de 7,4 metros de ancho y 4 de alto, sin ventanas y con tres canicas de dos metros.',
    porQue:
      'Como está cerrado, un rayo siempre da en algo. Si acaba es porque ha encontrado la lámpara o porque se le corta.',
    termino: 'ruleta-rusa',
    cita: PBRT,
  },
  {
    id: 'cuarto/suelo',
    padre: 'cuarto',
    nombre: 'El suelo',
    categoria: 'ilustracion',
    queEs: 'Es de un gris claro, que devuelve tres cuartas partes de la luz.',
    porQue: 'Lo que le llegue de la pared roja lo manda al ojo, y por eso junto a ella se ve teñido.',
    cita: MATE,
  },
  {
    id: 'cuarto/pared',
    padre: 'cuarto',
    nombre: 'La pared roja',
    categoria: 'ilustracion',
    queEs: 'Devuelve el 65 % del rojo, el 12 % del verde y el 10 % del azul.',
    porQue: 'Es la que le da el color a este camino, aunque la lámpara sea blanca.',
    cita: MATE,
  },
  {
    id: 'cuarto/techo',
    padre: 'cuarto',
    nombre: 'El techo',
    categoria: 'ilustracion',
    queEs: 'Del mismo gris que el suelo.',
    porQue: 'La lámpara no lo alumbra. Si no está negro es por caminos como este.',
    cita: MATE,
  },
  {
    id: 'cuarto/canica',
    padre: 'cuarto',
    nombre: 'La canica mate',
    categoria: 'ilustracion',
    queEs: 'La de la izquierda. Las otras dos son de vidrio y de metal.',
    porQue: 'De aquí sale el último rebote, el que tenía la lámpara a la vista.',
    cita: MATE,
  },
  {
    id: 'cuarto/lampara',
    padre: 'cuarto',
    nombre: 'La lámpara',
    ingles: 'area light',
    categoria: 'ilustracion',
    queEs: 'Un cuadrado de un metro pegado al techo. Es lo único que da luz.',
    porQue: 'Desde unos sitios se ve entera y desde otros a medias, y de ahí salen las sombras blandas.',
    cita: HACIA_LA_LUZ,
  },
  {
    id: 'cuentas',
    padre: null,
    nombre: 'Lo que se va apuntando',
    categoria: 'implementacion',
    queEs: 'Seis números, uno por color en `queda` y otro por color en `llega`.',
    porQue: 'Con ellos basta. No hay que guardar por dónde ha pasado el camino.',
    cita: PBRT,
  },
  {
    id: 'cuentas/queda',
    padre: 'cuentas',
    nombre: 'Lo que queda',
    ingles: 'throughput',
    categoria: 'implementacion',
    queEs: 'La parte de la luz que dejaría pasar todo lo tocado hasta ahora. Empieza en 1.',
    porQue: 'Se va multiplicando en cada choque, en lugar de volver atrás al encontrar la lámpara.',
    cita: PBRT,
  },
  {
    id: 'cuentas/llega',
    padre: 'cuentas',
    nombre: 'Lo que llega',
    categoria: 'implementacion',
    queEs: 'La luz encontrada. Es 0 hasta el último choque.',
    porQue: 'Con lo que quedaba al llegar, los 16 de la lámpara se convierten en 1,81 de rojo.',
    cita: PBRT,
  },
];

const lamina: Lamina = {
  id: 'lam-un-camino-de-luz',
  titulo: 'Un camino de luz, del ojo a la lámpara',
  pregunta: '¿De dónde sale el rojo que hay en un suelo gris, si la lámpara es blanca?',
  piezas,
  relaciones: [
    { tipo: 'alimenta', desde: 'ojo', hacia: 'camino', explicacion: 'Empieza aquí, al revés que la luz.' },
    {
      tipo: 'controla',
      desde: 'imagen/letra',
      hacia: 'camino/al-suelo',
      explicacion: 'Dice hacia dónde sale el primer rayo.',
    },
    {
      tipo: 'precede',
      desde: 'camino/al-suelo',
      hacia: 'camino/a-la-pared',
      explicacion: 'El segundo sale de donde ha dado el primero.',
    },
    {
      tipo: 'precede',
      desde: 'camino/a-la-pared',
      hacia: 'camino/al-techo',
      explicacion: 'Sale de la pared, ya sin apenas verde ni azul.',
    },
    {
      tipo: 'precede',
      desde: 'camino/al-techo',
      hacia: 'camino/a-la-canica',
      explicacion: 'Baja otra vez, hacia la canica de la izquierda.',
    },
    {
      tipo: 'precede',
      desde: 'camino/a-la-canica',
      hacia: 'camino/a-la-lampara',
      explicacion: 'Desde lo alto de la canica se ve la lámpara.',
    },
    {
      tipo: 'controla',
      desde: 'cuarto/suelo',
      hacia: 'camino/a-la-pared',
      explicacion: 'El material del suelo ha echado los dados.',
    },
    {
      tipo: 'controla',
      desde: 'cuarto/techo',
      hacia: 'camino/a-la-canica',
      explicacion: 'Solo puede mandar el rayo hacia abajo.',
    },
    {
      tipo: 'controla',
      desde: 'cuarto/canica',
      hacia: 'camino/a-la-lampara',
      explicacion: 'Le ha tocado apuntar a la lámpara, y desde donde está se ve.',
    },
    {
      tipo: 'transforma',
      desde: 'cuarto/pared',
      hacia: 'cuentas/queda',
      explicacion: 'Deja el verde en la cuarta parte y el azul en la quinta. El rojo sube.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuarto/lampara',
      hacia: 'cuentas/llega',
      explicacion: 'Pone los 16, multiplicados por lo que quede.',
    },
    {
      tipo: 'transforma',
      desde: 'cuentas/queda',
      hacia: 'cuentas/llega',
      explicacion: 'Es por lo que se multiplica la luz al encontrarla.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuentas/llega',
      hacia: 'imagen/letra',
      explicacion: 'Entra en la media de esa letra, con lo de los demás caminos.',
    },
  ],
  recorridos: [
    {
      id: 'del-ojo-a-la-lampara',
      titulo: 'Del ojo a la lámpara',
      pasos: [
        { pieza: 'imagen/letra', texto: 'El rayo sale del ojo y pasa por una letra. Queda 1 de cada color.' },
        {
          pieza: 'cuarto/suelo',
          texto: 'Da en el suelo a 9,2 metros. Se echa a suertes, y elige el material.',
        },
        {
          pieza: 'cuarto/pared',
          texto: 'Llega a la pared con 1,50 de rojo, 1,46 de verde y 1,40 de azul.',
        },
        { pieza: 'cuarto/techo', texto: 'Al techo llega con 1,95 de rojo, 0,35 de verde y 0,28 de azul.' },
        {
          pieza: 'cuarto/canica',
          texto: 'A la canica, con 2,92, 0,51 y 0,39. Ahora toca apuntar a la lámpara.',
        },
        { pieza: 'cuarto/lampara', texto: 'La encuentra a 2,7 metros. Quedaban 0,11, 0,02 y 0,01.' },
        {
          pieza: 'cuentas/llega',
          texto: 'La lámpara da 16. Al ojo llegan 1,81 de rojo, 0,27 de verde y 0,09 de azul.',
        },
      ],
    },
    {
      id: 'como-va-la-luz',
      titulo: 'Como va la luz',
      pasos: [
        { pieza: 'cuarto/lampara', texto: 'Sale blanca de un sitio cualquiera de la lámpara.' },
        { pieza: 'cuarto/canica', texto: 'Alumbra la canica, que la reparte hacia todas partes.' },
        { pieza: 'cuarto/techo', texto: 'Un poco sube al techo, que está a oscuras.' },
        {
          pieza: 'cuarto/pared',
          texto: 'Del techo baja a la pared. De lo que sale de ella, casi todo es rojo.',
        },
        { pieza: 'cuarto/suelo', texto: 'Tiñe el suelo.' },
        { pieza: 'ojo', texto: 'Y del suelo, una parte muy pequeña entra en el ojo.' },
      ],
    },
  ],
  omite: [
    'Los demás caminos. Por esa misma letra pasan otros, y casi todos dan con otra cosa.',
    'Dos paredes y casi todo el techo, que se han quitado para ver lo de dentro. El ojo está pegado a una de ellas.',
    'La canica de vidrio y la de metal, que no toca ninguno de estos cinco rayos.',
    'El dado de la ruleta rusa, que aquí no se ha tirado.',
  ],
  fuentes: [KAJIYA, PBRT, VENTANA, MATE, MEZCLA, HACIA_LA_LUZ],
};

export default lamina;
