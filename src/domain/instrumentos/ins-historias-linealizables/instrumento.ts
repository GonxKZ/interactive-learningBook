/** Una historia de lecturas y escrituras, y la búsqueda de un orden que la explique. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { alternativas, iniciar, losDatos, losInstantes, reducir, siguiente } from './busqueda.ts';
import type { Accion, Configuracion, Estado, Suceso } from './busqueda.ts';
import { leerHistoria } from './historia.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-historias-linealizables',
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
      nombre: 'cada instante cae entre que sale la petición y llega la respuesta',
      seCumple: (estado) =>
        losInstantes(estado).every((instante, i) => {
          const operacion = estado.historia[estado.puestas[i] ?? -1];
          return operacion !== undefined && instante >= operacion.pide && instante < operacion.recibe + 1;
        }),
    },
    {
      nombre: 'cada lectura de las que ya tienen sitio ve lo último que se escribió',
      seCumple: ({ historia, puestas }) =>
        puestas.every((cual, i) => {
          const operacion = historia[cual];
          const antes = losDatos({ historia, puestas: puestas.slice(0, i) });
          return operacion?.que !== 'lee' || antes[operacion.dato] === operacion.valor;
        }),
    },
    {
      nombre: 'hay un sitio más que operaciones puestas',
      seCumple: ({ puestas, descartadas }) => descartadas.length === puestas.length + 1,
    },
  ],
};

/** Una de las de esta mesa. Están escritas a mano, y si una no se entiende es un error de aquí. */
export function conHistoria(texto: string, conReloj = true): Configuracion {
  const historia = leerHistoria(texto);
  if ('error' in historia) throw new Error(historia.error);
  return { texto, historia, conReloj };
}

const LO_NUEVO_Y_LO_VIEJO = `ana  x=1----------------
bea     x?1--
caro           x?0--`;
const SE_CRUZAN = `ana  x=1---------
bea       x?0--`;
const NO_SE_CRUZAN = `ana  x=1--
bea       x?0--`;
const NADIE_LO_ESCRIBIO = `ana  x=1----
bea  x=2----
caro x=3----
dani          x?7--`;
const TRES_PERSONAS = `ana  x=1-----------
bea     x?0--  x?1--
caro       y=1-------
dani         y?1-- x?1--`;

export const mesaDeLasHistorias: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-historias-linealizables',
    titulo: '¿Hay un orden que lo explique?',
    resumen:
      'Varias personas leen y escriben el mismo dato. Se busca un instante para cada operación que explique lo que vieron, como si hubiera una sola copia.',
    representa: [
      'La búsqueda del programa del capítulo, con su vuelta atrás y su lista de callejones sin salida.',
      'Dos operaciones que se cruzan pueden ir en cualquier orden. Si una acabó antes de que la otra empezara, solo en uno.',
      'Encontrar un orden suele ser rápido. Para decir que no lo hay se tienen que descartar todos.',
    ],
    omite: [
      'Las peticiones que se quedaron sin respuesta. El último ejercicio del capítulo trata de ellas.',
      'Una prueba de verdad mira miles de operaciones, y cada dato por separado.',
      'Que una historia salga bien no demuestra nada del sistema. Dice que esa vez no falló.',
    ],
    fuentes: [
      {
        recurso: '16_gui_2026_mit_65840_linearizability_lecture_notes',
        lugar: '«a history is linearizable if»',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'lo-nuevo-y-despues-lo-viejo',
      titulo: 'Bea ve el cambio y Caro no',
      invitacion:
        'La escritura de Ana dura mucho, y las dos lecturas se cruzan con ella. Bea lee un 1 y acaba. Caro pregunta después, y le sale un 0.',
      configuracion: conHistoria(LO_NUEVO_Y_LO_VIEJO),
      horizonte: 12,
      fotogramas: [0, 2, 4, 6],
      prediccion: {
        pregunta: '¿Hay algún orden que lo explique?',
        opciones: [
          'Sí, Caro va delante de la escritura',
          'Sí, Bea va delante de la escritura',
          'No hay ninguno',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          if (estado.hayOrden !== true) return 2;
          return estado.historia[estado.puestas[0] ?? 0]?.quien === 'Caro' ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `Ha bastado con probar ${estado.situaciones} situaciones para ver que no. Para que Caro lea un 0 tiene que ir delante de la escritura, y Bea detrás. Pero Bea ya había acabado cuando Caro preguntó. Una vez que alguien ha visto un cambio, no se puede dejar de ver.`,
      },
    },
    {
      id: 'cruzarse-o-no',
      titulo: 'Leer algo viejo, y que valga',
      invitacion:
        'En las dos historias Ana escribe un 1 y Bea lee un 0. Lo que cambia es si Ana ya tenía su respuesta cuando Bea preguntó.',
      configuracion: conHistoria(SE_CRUZAN),
      horizonte: 6,
      fotogramas: [0, 2, 4],
      comparar: { rotulos: ['Se cruzan', 'No se cruzan'], configuracion: conHistoria(NO_SE_CRUZAN) },
      prediccion: {
        pregunta: '¿En cuál puede haber contestado una sola copia?',
        opciones: ['En las dos', 'Solo si se cruzan', 'En ninguna'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: cruzan }, { estado: no }]) => {
          if (cruzan.hayOrden !== true) return 2;
          return no.hayOrden === true ? 0 : 1;
        },
        explicacion: ([{ estado: cruzan }]) =>
          `Si se cruzan, puede ir primero la operación de ${cruzan.historia[cruzan.puestas[0] ?? 0]?.quien ?? 'nadie'}, cuando en la copia todavía había un 0. Si no se cruzan, el instante de Ana ya ha pasado cuando Bea pregunta, y tenía que salirle un 1.`,
      },
    },
    {
      id: 'nadie-lo-ha-escrito',
      titulo: 'Decir que no cuesta más',
      invitacion:
        'Tres personas escriben a la vez y Dani lee un 7 que no ha escrito nadie. Se ve enseguida que no puede ser, pero el programa tiene que descartarlo todo.',
      configuracion: conHistoria(NADIE_LO_ESCRIBIO),
      horizonte: 60,
      fotogramas: [0, 4, 12],
      prediccion: {
        pregunta: '¿Cuántas situaciones distintas prueba antes de decir que no?',
        opciones: ['3', '6, una por cada orden de las escrituras', 'Más de 6'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.situaciones > 6 ? 2 : estado.situaciones === 6 ? 1 : 0),
        explicacion: ([{ estado }]) =>
          `Prueba ${estado.situaciones}. Cuentan también las que están a medias, con una o dos escrituras puestas. Se ahorra algunas porque se acuerda de los callejones: si faltan las mismas y \`x\` vale lo mismo, da igual en qué orden se llegó.`,
      },
    },
    {
      id: 'sin-mirar-el-reloj',
      titulo: 'La misma historia con otra promesa',
      invitacion:
        'Ana ya había acabado de escribir, y Bea lee un 0. En la segunda no se mira el reloj de la pared. Solo se pide que cada persona vea lo suyo en orden.',
      configuracion: conHistoria(NO_SE_CRUZAN),
      horizonte: 6,
      fotogramas: [0, 2, 3],
      comparar: {
        rotulos: ['Con el reloj', 'Sin el reloj'],
        configuracion: conHistoria(NO_SE_CRUZAN, false),
      },
    },
    {
      id: 'libre',
      titulo: 'Dibuja la tuya',
      invitacion:
        'Escribe una línea por persona, como en el capítulo, y empieza. En cada paso puedes elegir tú cuál va ahora. Prueba a alargar una barra hasta que cambie la respuesta.',
      configuracion: conHistoria(TRES_PERSONAS),
      horizonte: 150,
      fotogramas: [0, 3, 6],
    },
  ],
};

export default registrar(mesaDeLasHistorias);
