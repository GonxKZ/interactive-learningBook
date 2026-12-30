/** Unos que buscan y uno que mete, en el mismo árbol y a la vez. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { ARRIBA_HAY_SITIO, ARRIBA_LLENO, DOS_PISOS } from './arboles.ts';
import { alternativas, iniciar, quienesTienen, reducir, siguiente } from './hilos.ts';
import type { Accion, Configuracion, Estado, Suceso } from './hilos.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-pestillos-en-cangrejo',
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
      nombre: 'quien busca una clave que está la encuentra',
      exigible: ({ protocolo }) => protocolo !== 'nada',
      seCumple: ({ hilos }) => hilos.every(({ encontrada }) => encontrada !== false),
    },
    {
      nombre: 'quien tiene una página para escribir la tiene él solo',
      seCumple: (estado) =>
        estado.arbol.paginas.every(({ id }) => {
          const cogida = quienesTienen(estado, id);
          return cogida.length <= 1 || cogida.every(({ modo }) => modo === 'leer');
        }),
    },
    {
      nombre: 'nadie se queda esperando para siempre',
      seCumple: (estado) =>
        alternativas(estado).length > 0 || estado.hilos.every(({ fase }) => fase === 'acabado'),
    },
  ],
};

const B1 = 'busca-1';
const METE = 'mete';

/** El primero que falla en el programa del capítulo. */
const SE_CUELA: Configuracion = {
  protocolo: 'nada',
  arbol: DOS_PISOS,
  buscan: [40],
  mete: 35,
  guion: [B1, METE, METE, B1, METE],
};
const CABE_ARRIBA: Configuracion = {
  protocolo: 'cangrejo',
  arbol: ARRIBA_HAY_SITIO,
  buscan: [70],
  mete: 35,
  guion: [METE, METE, METE],
};
const DOS_QUE_BUSCAN: Configuracion = {
  protocolo: 'cangrejo',
  arbol: DOS_PISOS,
  buscan: [20, 40],
  mete: 75,
  guion: [METE, METE, METE],
};

const esperas = ({ hilos }: Estado): number => hilos.reduce((suma, { esperado }) => suma + esperado, 0);
const loHaEncontrado = ({ hilos }: Estado): boolean => hilos.every(({ encontrada }) => encontrada !== false);

export const mesaDeLosPestillos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-pestillos-en-cangrejo',
    titulo: '¿Quién puede entrar en el árbol?',
    resumen:
      'Unos hilos buscan y otro mete una clave que obliga a partir una hoja. Tú decides quién avanza en cada momento, y ellos se guardan las páginas con pestillos.',
    representa: [
      'Los tres pasos de partir una página, que son crear la nueva, recortar la vieja y decírselo a la de arriba.',
      'Para leer una página pueden cogerla varios a la vez. Para escribir, uno solo.',
      'Quien baja en cangrejo no suelta la de arriba hasta que tiene la de abajo.',
      'Quien mete conserva las de arriba mientras la división pueda llegar hasta ellas.',
    ],
    omite: [
      'El pestillo que protege cuál es la raíz. Aquí la raíz no se parte nunca.',
      'Borrar claves y juntar páginas. Es donde dos hilos se pueden quedar esperando el uno al otro.',
      'Los pestillos cuestan aunque no haya que esperar, porque la línea de caché va de un núcleo a otro.',
    ],
    fuentes: [
      { recurso: '16_gui_2024_cmu_15445_10_indexconcurrency', lugar: '§3-§5, pp. 2-4' },
      {
        recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
        lugar: '§6.5, pp. 92-93',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'partir-una-hoja',
      titulo: 'Alguien parte la hoja mientras buscas',
      invitacion:
        'Uno busca la 40 y otro mete la 35, que cae en la misma hoja y la hoja está llena. La 40 está en el árbol todo el rato. En cada paso puedes elegir quién avanza.',
      configuracion: SE_CUELA,
      horizonte: 14,
      fotogramas: [0, 1, 3, 4],
      comparar: {
        rotulos: ['Sin pestillos', 'En cangrejo'],
        configuracion: { ...SE_CUELA, protocolo: 'cangrejo', guion: [B1, B1, B1, METE] },
      },
      prediccion: {
        pregunta: '¿Qué le contestan al que busca la 40?',
        opciones: [
          'Que está, en las dos',
          'Que no está sin pestillos, y que está con ellos',
          'Que no está, en las dos',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: sin }, { estado: conellos }]) => {
          if (loHaEncontrado(sin)) return 0;
          return loHaEncontrado(conellos) ? 1 : 2;
        },
        explicacion: ([, { estado: conellos }]) =>
          `Sin pestillos ha mirado la raíz antes de que se la avise, y ha llegado a la hoja cuando ya estaba recortada. En cangrejo tiene cogida la hoja antes de soltar la raíz, y el que mete ha tenido que esperar ${conellos.hilos.at(-1)?.esperado ?? 0} pasos.`,
      },
    },
    {
      id: 'hasta-donde-puede-llegar',
      titulo: 'Soltar la raíz, o no',
      invitacion:
        'El que mete la 35 va a partir una hoja. En una de las historias, a la página que hay encima le cabe otra clave. En la otra está llena. El que busca la 70 va por el otro lado del árbol.',
      configuracion: CABE_ARRIBA,
      horizonte: 24,
      fotogramas: [0, 3, 8, 14],
      comparar: {
        rotulos: ['Arriba cabe otra', 'Arriba está lleno'],
        configuracion: { ...CABE_ARRIBA, arbol: ARRIBA_LLENO },
      },
      prediccion: {
        pregunta: '¿Cuándo tiene que esperar más el que busca la 70?',
        opciones: ['Cuando arriba cabe otra', 'Cuando arriba está lleno', 'Lo mismo en las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: cabe }, { estado: lleno }]) => {
          const [una, otra] = [cabe.hilos[0]?.esperado ?? 0, lleno.hilos[0]?.esperado ?? 0];
          if (una === otra) return 2;
          return una > otra ? 0 : 1;
        },
        explicacion: ([{ estado: cabe }, { estado: lleno }]) =>
          `Si cabe otra espera ${cabe.hilos[0]?.esperado ?? 0} pasos, porque lo que se parta debajo se queda ahí y la raíz se suelta enseguida. Si está lleno espera ${lleno.hilos[0]?.esperado ?? 0}. Se va a partir también esa página, hay que apuntarlo en la raíz y mientras tanto no entra nadie, aunque vaya a la otra punta.`,
      },
    },
    {
      id: 'con-optimismo',
      titulo: 'Bajar como si no hubiera que partir nada',
      invitacion:
        'Dos buscan y uno mete la 75, que cabe en su hoja. En la segunda historia el que mete baja leyendo, y solo coge la hoja para escribir.',
      configuracion: DOS_QUE_BUSCAN,
      horizonte: 24,
      fotogramas: [0, 2, 4, 10],
      comparar: {
        rotulos: ['A lo seguro', 'Con optimismo'],
        configuracion: { ...DOS_QUE_BUSCAN, protocolo: 'optimista' },
      },
      prediccion: {
        pregunta: '¿En cuál de las dos se queda alguien esperando?',
        opciones: ['En ninguna', 'Solo a lo seguro', 'En las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: seguro }, { estado: optimista }]) => {
          if (esperas(optimista) > 0) return 2;
          return esperas(seguro) > 0 ? 1 : 0;
        },
        explicacion: ([{ estado: seguro }]) =>
          `A lo seguro, los dos que buscan esperan ${esperas(seguro)} pasos entre los dos, porque el que mete tiene la raíz para él. Con optimismo la lee, y para leer caben todos. Si la hoja hubiera estado llena habría tenido que empezar otra vez.`,
      },
    },
    {
      id: 'por-la-derecha',
      titulo: 'Un pestillo cada vez',
      invitacion:
        'El que busca suelta la raíz antes de coger la hoja, y en medio la parten. Cada hoja sabe hasta qué clave llega y cuál es la de su derecha.',
      configuracion: {
        ...SE_CUELA,
        protocolo: 'derecha',
        guion: [B1, B1, METE, METE, METE, METE, B1, B1, B1, B1, B1],
      },
      horizonte: 20,
      fotogramas: [0, 2, 6, 8, 10],
      prediccion: {
        pregunta: '¿Hay alguna manera de mezclarse en la que no encuentre la 40?',
        opciones: ['Sí, si parten la hoja justo cuando no tiene ningún pestillo', 'No hay ninguna'],
        segun: 'todas-las-historias',
        correcta: (finales) => (finales.every(({ estado }) => loHaEncontrado(estado)) ? 1 : 0),
        explicacion: (finales) =>
          `Ninguna. Hemos mirado los ${finales.length} finales que puede haber, y en todos la encuentra. Si llega a la A cuando ya la han recortado, ve que solo llega hasta la 30 y pasa a la de su derecha, que es donde está la 40.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tus hilos',
      invitacion:
        'Elige el árbol, lo que se mete y cómo se cogen las páginas. Después decide quién avanza, e intenta que al que busca le digan que no está.',
      configuracion: { ...DOS_QUE_BUSCAN, mete: 35, protocolo: 'nada', guion: [] },
      horizonte: 40,
      fotogramas: [0, 2, 5],
    },
  ],
};

export default registrar(mesaDeLosPestillos);
