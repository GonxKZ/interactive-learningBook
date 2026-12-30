/** Las piezas que se pueden señalar en el cronograma y cómo están en cada instante. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { literal } from '#dominio/texto/marcado.ts';
import { cerradas, quien } from './cronograma.ts';
import type { Estado, FuenteViva } from './cronograma.ts';
import { ORDINARIO, unidades } from './narracion.ts';

export const PRIMER_NIVEL: readonly IdPieza[] = ['programa', 'mascara', 'controlador', 'procesador', 'pila'];

const manejadorDe = (estado: Estado, fuente: number): string =>
  `el manejador de «${literal(quien(estado, fuente).nombre)}»`;

/** Las ocho palabras de quién hay apiladas, de la primera que entró a la última. */
function interrumpidos(estado: Estado): readonly string[] {
  const { activas, fase } = estado;
  const debajo = [ORDINARIO, ...activas.map(({ fuente }) => manejadorDe(estado, fuente))];
  return fase.tipo === 'corre' ? debajo.slice(0, -1) : debajo;
}

const loQueHace = (estado: Estado): string => {
  const { fase, activas } = estado;
  if (fase.tipo === 'apila') return 'apila';
  if (fase.tipo === 'desapila') return 'desapila';
  if (fase.tipo === 'encadena') return 'pasa de un manejador a otro';
  const corre = activas.at(-1);
  return corre === undefined ? ORDINARIO : manejadorDe(estado, corre.fuente);
};

function programa(estado: Estado): PiezaViva {
  const corre = estado.activas.length === 0 && estado.fase.tipo === 'corre';
  const valor = corre ? (cerradas(estado) ? 'corre, con las interrupciones cerradas' : 'corre') : 'a medias';
  return {
    id: 'programa',
    padre: null,
    nombre: 'El programa principal',
    valor,
    explicacion: corre
      ? 'Tiene el procesador mientras nadie lo interrumpa.'
      : 'Se ha quedado entre dos instrucciones y no se entera. Seguirá por la siguiente cuando terminen los manejadores.',
    cifras: [
      { nombre: 'Ha avanzado', valor: unidades(estado.avance), categoria: 'ilustracion' },
      ...(estado.seccion === null
        ? []
        : [
            {
              nombre: 'Con las interrupciones cerradas',
              valor: unidades(estado.seccion.dura),
              categoria: 'ilustracion' as const,
            },
          ]),
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'controla',
        hacia: 'mascara',
        explicacion: 'Las cierra antes de tocar un dato compartido y las abre después.',
      },
    ],
  };
}

const mascara = (estado: Estado): PiezaViva => ({
  id: 'mascara',
  padre: null,
  nombre: 'PRIMASK',
  valor: cerradas(estado) ? '1, cerrado' : '0, abierto',
  explicacion: cerradas(estado)
    ? 'Con este bit a 1 no entra ninguna interrupción de las que se pueden configurar. Las que lleguen se quedan apuntadas.'
    : 'Con este bit a 0 entra cualquiera que sea más urgente que lo que se está ejecutando.',
  partes: [],
  relaciones: [
    { tipo: 'protege', hacia: 'programa', explicacion: 'Mientras vale 1, nadie interrumpe al programa.' },
  ],
});

const comoEsta = (estado: Estado, fuente: number, { pendienteDesde }: FuenteViva): string => {
  const lugar = estado.activas.findIndex((activa) => activa.fuente === fuente);
  if (lugar === -1)
    return pendienteDesde === null ? 'tranquila' : `espera desde el instante ${pendienteDesde}`;
  const corre = lugar === estado.activas.length - 1 && estado.fase.tipo === 'corre';
  const manejador = corre ? 'corre su manejador' : 'su manejador está a medias';
  return pendienteDesde === null
    ? manejador
    : `${manejador}, y hay otra petición apuntada desde el instante ${pendienteDesde}`;
};

function fuente(estado: Estado, lugar: number): PiezaViva | null {
  const viva = estado.fuentes[lugar];
  if (viva === undefined) return null;
  const rivales = estado.fuentes.flatMap(({ pendienteDesde }, otra) =>
    otra !== lugar && pendienteDesde !== null && viva.pendienteDesde !== null ? [otra] : [],
  );
  return {
    id: `controlador/fuente-${lugar}`,
    padre: 'controlador',
    nombre: literal(viva.nombre),
    valor: comoEsta(estado, lugar, viva),
    explicacion:
      viva.perdidas === 0
        ? 'Cuando pide paso, el controlador enciende su bit de pendiente. Se apaga cuando empieza su manejador.'
        : `Ha pedido paso ${viva.perdidas === 1 ? 'una vez' : `${viva.perdidas} veces`} con la petición anterior sin atender. De eso no queda rastro en el chip. Lo cuenta este dibujo.`,
    cifras: [
      { nombre: 'Prioridad', valor: String(viva.prioridad), categoria: 'ilustracion' },
      { nombre: 'Atendidas', valor: String(viva.atendidas), categoria: 'ilustracion' },
      { nombre: 'Perdidas', valor: String(viva.perdidas), categoria: 'ilustracion' },
      { nombre: 'Peor espera', valor: unidades(viva.peorEspera), categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: 'procesador', explicacion: 'Le pide que deje lo que hace.' },
      ...rivales.map((otra) => ({
        tipo: 'compite' as const,
        hacia: `controlador/fuente-${otra}`,
        explicacion:
          'Las dos esperan. Entra primero la de número de prioridad más bajo y, si es el mismo, la que está antes en la lista.',
      })),
    ],
  };
}

const controlador = (estado: Estado): PiezaViva => {
  const esperan = estado.fuentes.filter(({ pendienteDesde }) => pendienteDesde !== null).length;
  return {
    id: 'controlador',
    padre: null,
    nombre: 'NVIC',
    termino: 'controlador-de-interrupciones',
    valor: esperan === 0 ? 'nadie espera' : `${esperan} esperando`,
    explicacion: 'Apunta quién ha pedido paso y decide a quién se atiende antes.',
    partes: estado.fuentes.map((_, lugar) => `controlador/fuente-${lugar}`),
    relaciones: [{ tipo: 'controla', hacia: 'procesador', explicacion: 'Le dice qué manejador toca ahora.' }],
  };
};

const procesador = (estado: Estado): PiezaViva => ({
  id: 'procesador',
  padre: null,
  nombre: 'El procesador',
  valor: loQueHace(estado),
  explicacion:
    'Ejecuta una sola cosa cada vez. Para pasar del programa a un manejador guarda ocho palabras en la pila, y para volver las saca.',
  cifras: [{ nombre: 'Veces que ha apilado', valor: String(estado.apilados), categoria: 'ilustracion' }],
  partes: [],
  relaciones: [
    { tipo: 'necesita', hacia: 'pila', explicacion: 'Allí está por dónde seguir con lo que dejó a medias.' },
    ...estado.activas.slice(-1).map((activa) => ({
      tipo: 'espera' as const,
      hacia: `controlador/fuente-${activa.fuente}`,
      explicacion: 'Está dentro de su manejador, y hasta que acabe no vuelve a lo de antes.',
    })),
  ],
});

const pila = (estado: Estado): PiezaViva => {
  const marcos = interrumpidos(estado);
  return {
    id: 'pila',
    padre: null,
    nombre: 'La pila',
    termino: 'pila',
    valor: marcos.length === 0 ? 'nada apilado' : `${8 * marcos.length} palabras`,
    explicacion: 'Cada vez que se interrumpe algo, sus ocho palabras quedan aquí hasta que siga.',
    partes: marcos.map((_, lugar) => `pila/marco-${lugar}`),
    relaciones: [],
  };
};

function marco(estado: Estado, lugar: number): PiezaViva | null {
  const de = interrumpidos(estado)[lugar];
  if (de === undefined) return null;
  return {
    id: `pila/marco-${lugar}`,
    padre: 'pila',
    nombre: `Marco ${lugar + 1}`,
    valor: `de ${de}`.replace('de el', 'del'),
    explicacion: 'R0 a R3, R12, LR, PC y xPSR, tal como estaban al interrumpirlo.',
    partes: [],
    relaciones: [
      {
        tipo: 'copia',
        hacia: lugar === 0 ? 'programa' : 'procesador',
        explicacion: 'Lo que tenía en los registros.',
      },
    ],
  };
}

const LUGAR = /^(controlador\/fuente|pila\/marco)-(\d+)$/u;

function parteDe(estado: Estado, id: IdPieza): PiezaViva | null {
  const [, clase, numero] = LUGAR.exec(id) ?? [];
  if (numero === undefined) return null;
  return clase === 'pila/marco' ? marco(estado, Number(numero)) : fuente(estado, Number(numero));
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'programa':
      return programa(estado);
    case 'mascara':
      return mascara(estado);
    case 'controlador':
      return controlador(estado);
    case 'procesador':
      return procesador(estado);
    case 'pila':
      return pila(estado);
    default:
      return parteDe(estado, id);
  }
}
