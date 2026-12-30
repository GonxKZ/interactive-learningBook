import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const NADA = { fisicas: false, tablas: false };
const cuatroPorCuatro: Configuracion = { invitado: 4, anfitrion: 4, guarda: NADA, separadas: [] };

const delInvitado = ({ celdas, anfitrion }: Estado): number =>
  celdas.filter((columnas) => columnas[anfitrion] === 'leida').length;
const suma = ({ lecturas }: Estado): number => lecturas.reduce((total, una) => total + una, 0);

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'veinticuatro',
    titulo: 'De dónde salen veinticuatro',
    invitacion:
      'Avanza de lectura en lectura. En cada fila, fíjate en qué se lee antes de poder leer la tabla del invitado, y en qué le pasa a la última.',
    configuracion: cuatroPorCuatro,
    horizonte: 24,
    fotogramas: [0, 5, 20, 24],
    comparar: {
      rotulos: ['Dentro de una máquina virtual', 'Sin hipervisor'],
      configuracion: { ...cuatroPorCuatro, anfitrion: 0 },
    },
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántas de todas esas lecturas son de tablas del invitado?',
      opciones: ['Cuatro', 'Cinco', 'La mitad'],
      correcta: ([{ estado }]) => {
        const suyas = delInvitado(estado);
        if (2 * suyas === suma(estado)) return 2;
        return suyas <= 4 ? 0 : 1;
      },
      explicacion: ([{ estado }]) =>
        `Son ${delInvitado(estado)} de ${suma(estado)}, una por cada nivel. Las otras ${suma(estado) - delInvitado(estado)} son del hipervisor, que ha tenido que traducir ${estado.celdas.length} direcciones, las de las tablas del invitado y la del dato.`,
    },
  },
  {
    id: 'la-pagina-de-al-lado',
    titulo: 'La página de al lado',
    invitacion:
      'Se traducen dos páginas seguidas. El procesador recuerda dónde están las tablas del invitado y en qué marco está cada página «física». Mira qué filas quedan por hacer en la segunda.',
    configuracion: { ...cuatroPorCuatro, guarda: { fisicas: true, tablas: true }, separadas: [4] },
    horizonte: 60,
    fotogramas: [0, 24, 25, 30],
    comparar: {
      rotulos: ['Recuerda las dos cosas', 'No recuerda nada'],
      configuracion: { ...cuatroPorCuatro, separadas: [4] },
    },
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántas lecturas cuesta la segunda página?',
      opciones: ['Ninguna, porque está al lado', 'Cinco', 'Ocho o más'],
      correcta: ([{ estado }]) => {
        const segunda = estado.lecturas.at(-1) ?? 0;
        if (segunda === 0) return 0;
        return segunda < 8 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Cuesta ${estado.lecturas.at(-1) ?? 0}. Se sabe dónde está la última tabla del invitado y basta con leer su entrada. El dato está en otra página «física», que hay que traducir entera.`,
    },
  },
  {
    id: 'paginas-enormes-en-los-dos',
    titulo: 'Con páginas de 2 MiB en los dos lados',
    invitacion:
      'Las páginas de 2 MiB se quedan en el tercer nivel. Compara la cuadrícula cuando las usan el invitado y el hipervisor con la de siempre.',
    configuracion: { ...cuatroPorCuatro, invitado: 3, anfitrion: 3 },
    horizonte: 24,
    fotogramas: [0, 4, 15],
    comparar: { rotulos: ['Páginas de 2 MiB', 'Páginas de 4 KiB'], configuracion: cuatroPorCuatro },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántas lecturas se ahorran al quitar un nivel a cada lado?',
      opciones: ['Dos', 'Entre tres y ocho', 'Nueve o más'],
      correcta: ([enormes, corrientes]) => {
        const ahorro = suma(corrientes.estado) - suma(enormes.estado);
        if (ahorro <= 2) return 0;
        return ahorro < 9 ? 1 : 2;
      },
      explicacion: ([enormes, corrientes]) =>
        `Se pasa de ${suma(corrientes.estado)} a ${suma(enormes.estado)}, ${suma(corrientes.estado) - suma(enormes.estado)} menos. El nivel del invitado se lleva una fila entera, y el del hipervisor, una lectura en cada una de las filas que quedan.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Elige los niveles de cada lado, qué recuerda el procesador y en qué se diferencian las páginas que se traducen.',
    configuracion: { ...cuatroPorCuatro, separadas: [4] },
    horizonte: 200,
    fotogramas: [0, 24, 49],
  },
];
