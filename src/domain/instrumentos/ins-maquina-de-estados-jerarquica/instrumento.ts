/** El semáforo escrito con estados dentro de otros, y la misma máquina sin ellos. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { aplanar, type EstadoEscrito, type Maquina, type Transicion } from './maquina.ts';
import { describir, narrar } from './narracion.ts';
import { cuentaDeTransiciones, enUnaSolaHoja, examinar, piezas } from './piezas.ts';
import {
  hojaActiva,
  iniciar,
  reducir,
  siguiente,
  type Accion,
  type Configuracion,
  type Estado,
  type Suceso,
} from './simulacion.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-maquina-de-estados-jerarquica',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'entre evento y evento, la máquina está en un solo estado de los de más adentro',
      seCumple: enUnaSolaHoja,
      exigible: ({ fase }) => fase.tipo === 'quieta',
    },
    {
      nombre:
        'ningún evento se queda a medias: o espera en la cola, o se está tratando, o ya se ha acabado con él',
      seCumple: ({ recibidos, cola, atendidos, fase }) =>
        recibidos === cola.length + atendidos.length + (fase.tipo === 'pregunta' ? 1 : 0),
    },
  ],
};

const estado = (
  id: string,
  nombre: string,
  madre: string | null = null,
  inicial: string | null = null,
): EstadoEscrito => ({ id, nombre, madre, inicial });

const ir = (desde: string, evento: string, hacia: string): Transicion => ({ desde, evento, hacia });

const LUCES = [
  estado('verde', 'verde', 'funcionando'),
  estado('ambar', 'ámbar', 'funcionando'),
  estado('rojo', 'rojo', 'funcionando'),
];
const VUELTA = [ir('verde', 'tiempo', 'ambar'), ir('ambar', 'tiempo', 'rojo'), ir('rojo', 'tiempo', 'verde')];

const SEMAFORO: Maquina = {
  inicial: 'verde',
  estados: [estado('funcionando', 'funcionando', null, 'rojo'), ...LUCES, estado('averiado', 'averiado')],
  transiciones: [
    ...VUELTA,
    ir('funcionando', 'avería', 'averiado'),
    ir('averiado', 'reparado', 'funcionando'),
  ],
};

const CON_NOCHE: Maquina = {
  inicial: 'verde',
  estados: [
    estado('encendido', 'encendido', null, 'funcionando'),
    estado('funcionando', 'funcionando', 'encendido', 'rojo'),
    ...LUCES,
    estado('noche', 'noche', 'encendido'),
    estado('averiado', 'averiado'),
  ],
  transiciones: [
    ...VUELTA,
    ir('funcionando', 'anochece', 'noche'),
    ir('noche', 'amanece', 'funcionando'),
    ir('encendido', 'avería', 'averiado'),
    ir('averiado', 'reparado', 'encendido'),
  ],
};

const enLasDos = (maquina: Maquina, llegan: readonly string[]) =>
  ({
    configuracion: { maquina, llegan },
    comparar: {
      rotulos: ['Con estados dentro de otros', 'Sin ellos'],
      configuracion: { maquina: aplanar(maquina), llegan },
    },
  }) as const;

const dondeAcaba = (final: Estado): string =>
  final.maquina.estados.find(({ id }) => id === hojaActiva(final))?.nombre ?? '';

export const mesaDeMaquinas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-maquina-de-estados-jerarquica',
    titulo: '¿Quién sabe qué hacer con este evento?',
    resumen:
      'Un semáforo escrito con estados que contienen a otros. Por cada evento se pregunta al de más adentro, y se va subiendo hasta que alguno lo trata.',
    representa: [
      'Un evento se trata entero antes de sacar el siguiente de la cola.',
      'Al cambiar, primero se sale de los estados que se dejan, de dentro afuera, y después se entra en los nuevos, de fuera adentro.',
      'Al llegar a un estado que contiene a otros, se sigue hasta el que tenga marcado para empezar.',
      'La versión sin estados dentro de otros la calcula el propio instrumento a partir de la primera.',
    ],
    omite: [
      'Lo que se hace al entrar y al salir de cada estado, como encender una luz. Solo se ve el orden.',
      'Las condiciones. En un programa, una transición puede depender también de una variable.',
      'Que un estado puede ir a sí mismo saliendo y volviendo a entrar. Aquí se queda donde está.',
      'Los estados que están activos a la vez uno al lado del otro, que la notación de Harel también permite.',
    ],
    fuentes: [
      { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§2.3, p. 85 a 90 del PDF' },
      { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§5.2, p. 142 del PDF' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'averia',
      titulo: 'Una avería con el semáforo en verde',
      invitacion:
        'Llegan una avería, el final de un rato, el aviso de que está reparado y el final de otro rato. Fíjate en a quién se le pregunta y en qué orden se sale y se entra.',
      ...enLasDos(SEMAFORO, ['avería', 'tiempo', 'reparado', 'tiempo']),
      horizonte: 24,
      fotogramas: [0, 2, 5, 12],
      prediccion: {
        pregunta: '¿Acaban las dos versiones en la misma luz?',
        opciones: ['Sí, en verde', 'Sí, en rojo', 'No'],
        segun: 'las-dos-historias',
        correcta: ([una, otra]) => {
          if (dondeAcaba(una.estado) !== dondeAcaba(otra.estado)) return 2;
          return dondeAcaba(una.estado) === 'verde' ? 0 : 1;
        },
        explicacion: ([una, otra]) => {
          const [escritas] = cuentaDeTransiciones(una.estado.maquina);
          const [planas] = cuentaDeTransiciones(otra.estado.maquina);
          return `La primera acaba en «${dondeAcaba(una.estado)}» y la segunda, en «${dondeAcaba(otra.estado)}». Una tiene ${escritas} transiciones escritas y la otra, ${planas}, porque sin estados dentro de otros la avería hay que escribirla en cada luz.`;
        },
      },
    },
    {
      id: 'noche',
      titulo: 'Un modo nuevo para la noche',
      invitacion:
        'De noche el semáforo se queda en ámbar intermitente. El modo es un estado más, al lado de «funcionando», y los dos están dentro de «encendido».',
      ...enLasDos(CON_NOCHE, ['anochece', 'avería', 'reparado']),
      horizonte: 24,
      fotogramas: [0, 3, 8, 14],
      prediccion: {
        pregunta: '¿Quién trata en la primera versión una avería que llega de noche?',
        opciones: ['Noche', 'Funcionando', 'Encendido', 'Nadie'],
        segun: 'esta-historia',
        correcta: ([{ estado: final }]) => {
          const por = final.atendidos.find(({ evento }) => evento === 'avería')?.por ?? null;
          return por === null ? 3 : ['noche', 'funcionando', 'encendido'].indexOf(por);
        },
        explicacion: ([{ estado: final }]) => {
          const [escritas, planas] = cuentaDeTransiciones(final.maquina);
          return `«Noche» no dice nada de averías, y nadie ha tenido que acordarse de escribirlo. Sube a «encendido», que la trata igual que de día. Son ${escritas} transiciones escritas, y sin estados dentro de otros harían falta ${planas}.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Tu máquina',
      invitacion:
        'Añade estados, mételos unos dentro de otros y escribe transiciones. Manda eventos cuando quieras, también con otro a medias.',
      configuracion: { maquina: SEMAFORO, llegan: ['tiempo', 'avería', 'reparado'] },
      horizonte: 40,
      fotogramas: [0, 3, 8, 14],
    },
  ],
};

export default registrar(mesaDeMaquinas);
