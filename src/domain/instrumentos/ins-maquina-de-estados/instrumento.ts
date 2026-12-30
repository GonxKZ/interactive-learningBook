/** El ratón de un editor de dibujo, y lo que cuesta guardar en qué estado está. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, NOMBRE, piezas } from './piezas.ts';
import { alternativas, elRaton, iniciar, midenEnTotal, reducir, siguiente } from './raton.ts';
import type { Accion, Configuracion, Estado, Punto, QuePasa, Suceso } from './raton.ts';

const TAMANOS = { switch: 40, objetos: 8, fijos: 64, variant: 32 } as const;

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-maquina-de-estados',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'el ratón mide siempre lo mismo, esté en el estado que esté',
      seCumple: (estado) => midenEnTotal(elRaton(estado)) === TAMANOS[estado.manera],
    },
    {
      nombre: 'los puntos que hay caben en el sitio pedido',
      seCumple: ({ vector }) => vector.puntos.length <= vector.caben,
    },
    {
      nombre: 'mientras se traza hay dos puntos por lo menos',
      seCumple: ({ situacion, vector }) => situacion !== 'trazando' || vector.puntos.length >= 2,
    },
  ],
};

/** Una vuelta por el lienzo, que mide doce por seis. */
const VUELTA: readonly Punto[] = [
  [1, 4],
  [2, 2],
  [3, 1],
  [4, 2],
  [5, 4],
  [6, 5],
  [7, 4],
  [8, 2],
  [9, 1],
  [10, 2],
  [11, 4],
  [9, 5],
  [7, 1],
  [4, 5],
  [2, 5],
].map(([x = 0, y = 0]) => ({ x, y }));

const mueve = (veces: number): readonly QuePasa[] => Array.from({ length: veces }, () => 'mueve');
const trazo = (veces: number): readonly QuePasa[] => ['pulsa', ...mueve(veces), 'suelta'];

const con = (manera: Configuracion['manera'], guion: readonly QuePasa[]): Configuracion => ({
  manera,
  camino: VUELTA,
  guion,
});
/** Un trazo, ir a otro sitio y dejar un punto. */
const UN_TRAZO_Y_UN_PUNTO: readonly QuePasa[] = [...trazo(3), 'mueve', 'pulsa', 'suelta'];
const DOS_TRAZOS: readonly QuePasa[] = [...trazo(4), 'mueve', ...trazo(4)];

const sigueEscrito = (estado: Estado): boolean =>
  elRaton(estado).campos.some(
    ({ nombre, valor, vale }) => nombre === 'puntos' && valor !== '0 puntos' && !vale,
  );

export const mesaDelRaton: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-maquina-de-estados',
    titulo: '¿Qué hace el ratón si se mueve?',
    resumen:
      'Un editor de dibujo con tres estados. Tú aprietas, mueves y sueltas, y ves qué hay en la memoria del ratón según cómo se guarde.',
    representa: [
      'Los cuatro ratones del ejemplo del capítulo. Miden lo mismo que allí y piden memoria las mismas veces.',
      'El mismo suceso hace cosas distintas según el estado en que llegue.',
      'Lo que queda escrito de un trazo anterior, y si alguien puede leerlo sin querer.',
      'El vector de puntos, que nace con sitio para dos y pide el doble cada vez que se llena.',
    ],
    omite: [
      'Cuánto tarda cada uno. Pedir memoria son decenas de nanosegundos, y para un solo ratón no se nota.',
      'Los tamaños son los de g++ en un procesador de 64 bits. Con otra biblioteca pueden cambiar.',
      'Un estado sin datos, como `quieto`, puede ser un solo objeto para todos. Aquí se crea uno cada vez.',
    ],
    fuentes: [
      { recurso: '15_lib_2014_nystrom_gpp_state', lugar: '«The State Pattern» e «Instantiated states»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'lo-que-se-queda-escrito',
      titulo: 'Un trazo, y después un punto',
      invitacion:
        'Se aprieta, se mueve tres veces y se suelta. Después, en otro sitio, se aprieta y se suelta sin mover. En cada paso puedes hacer otra cosa con el ratón.',
      configuracion: con('switch', UN_TRAZO_Y_UN_PUNTO),
      horizonte: 8,
      fotogramas: [0, 2, 5, 8],
      comparar: {
        rotulos: ['Con un `switch`', 'Con objetos'],
        configuracion: con('objetos', UN_TRAZO_Y_UN_PUNTO),
      },
      prediccion: {
        pregunta: '¿Dónde siguen escritos los puntos del primer trazo cuando ya se ha acabado todo?',
        opciones: ['En ninguno de los dos', 'Solo con el `switch`', 'En los dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: conSwitch }, { estado: conObjetos }]) => {
          if (sigueEscrito(conObjetos)) return 2;
          return sigueEscrito(conSwitch) ? 1 : 0;
        },
        explicacion: ([{ estado: conSwitch }]) =>
          `Con el \`switch\` siguen ahí los ${conSwitch.vector.puntos.length}, y se pueden leer por error estando en \`${conSwitch.situacion}\`. Con objetos, los puntos vivían dentro del estado \`trazando\`, que se destruyó al soltar.`,
      },
    },
    {
      id: 'lo-que-se-pide',
      titulo: 'El segundo trazo sale gratis, o no',
      invitacion:
        'Dos trazos iguales, de cinco puntos. En una de las historias se crea un objeto en cada cambio de estado, y en la otra los tres viven siempre dentro del ratón.',
      configuracion: con('objetos', DOS_TRAZOS),
      horizonte: 13,
      fotogramas: [0, 6, 9, 13],
      comparar: {
        rotulos: [NOMBRE.objetos, NOMBRE.fijos],
        configuracion: con('fijos', DOS_TRAZOS),
      },
      prediccion: {
        pregunta: '¿Cuántas veces piden memoria en total?',
        opciones: [
          'Las mismas',
          'El doble con un objeto por estado',
          'Cuatro veces más con un objeto por estado',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: objetos }, { estado: fijos }]) => {
          const veces = objetos.peticiones / Math.max(1, fijos.peticiones);
          if (veces >= 3) return 2;
          return veces > 1 ? 1 : 0;
        },
        explicacion: ([{ estado: objetos }, { estado: fijos }]) =>
          `Son ${objetos.peticiones} y ${fijos.peticiones}. Con objetos, cada trazo crea tres estados y un vector que vuelve a crecer desde dos. Con los tres dentro, el vector conserva el sitio del primer trazo, y el segundo no pide nada.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu ratón',
      invitacion:
        'Aprieta, mueve, suelta y pulsa Escape cuando quieras. Elige antes cómo se guarda el estado, y mira qué se queda escrito y cuándo se pide memoria.',
      configuracion: con('variant', [...trazo(3), ...trazo(5), 'mueve', 'pulsa', 'mueve', 'escape']),
      horizonte: 16,
      fotogramas: [0, 4, 9],
    },
  ],
};

export default registrar(mesaDelRaton);
