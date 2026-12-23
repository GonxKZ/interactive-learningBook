import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const SAGAS = '16_pap_1987_garcia_molina_salem_sagas_sigmod';
const SAGA = '16_gui_2026_microsoft_cloud_pattern_saga';
const COMPENSAR = '16_gui_2026_microsoft_cloud_pattern_compensating_transaction';
const CLASES: Cita = { recurso: SAGA, lugar: '«Key concepts in the Saga pattern»' };
const MANDA: Cita = { recurso: SAGA, lugar: '«Orchestration»' };
const REGISTRO: Cita = { recurso: SAGAS, lugar: '§4, p. 5' };
const COMPENSACION: Cita = { recurso: SAGAS, lugar: '§1, p. 2' };
const CARTA: Cita = { recurso: SAGAS, lugar: '§9, p. 9' };
const SOLUCION: Cita = { recurso: COMPENSAR, lugar: '«Solution»' };

const piezas: readonly Pieza[] = [
  {
    id: 'coordinador',
    padre: null,
    nombre: 'El coordinador',
    ingles: 'orchestrator',
    categoria: 'implementacion',
    queEs: 'Pide cada paso y decide qué hacer con la respuesta.',
    porQue: 'Alguien tiene que saber por dónde va el viaje, también después de un corte.',
    termino: 'orquestacion',
    cita: MANDA,
  },
  {
    id: 'coordinador/registro',
    padre: 'coordinador',
    nombre: 'Por dónde va',
    ingles: 'saga log',
    categoria: 'implementacion',
    queEs: 'Una fila con cuántos pasos se han dado y si se va hacia delante o hacia atrás.',
    porQue: 'Se escribe después de cada paso. Al arrancar otra vez, se lee y se sigue desde ahí.',
    sinElla: 'Tras un corte quedarían un vuelo y un hotel reservados, y nadie sabría de qué viaje son.',
    cita: REGISTRO,
  },
  {
    id: 'compensables',
    padre: null,
    nombre: 'Los que se pueden compensar',
    ingles: 'compensable transactions',
    categoria: 'implementacion',
    queEs: 'Los pasos de antes del pago. Cada uno tiene otro que lo anula.',
    porQue: 'Mientras solo se hayan dado estos, el viaje se puede cancelar entero.',
    termino: 'transaccion-compensatoria',
    cita: CLASES,
  },
  {
    id: 'compensables/vuelo',
    padre: 'compensables',
    nombre: 'T1, reservar el vuelo',
    categoria: 'ilustracion',
    queEs: 'Quita un asiento libre en la base de datos de la compañía aérea, y confirma.',
    porQue: 'Desde este momento los demás ven un asiento menos, aunque el viaje no esté hecho.',
    cita: COMPENSACION,
  },
  {
    id: 'compensables/hotel',
    padre: 'compensables',
    nombre: 'T2, reservar el hotel',
    categoria: 'ilustracion',
    queEs: 'Lo mismo con una habitación, en la base de datos del hotel.',
    porQue: 'Va antes del pago porque puede que no queden habitaciones, y entonces no hay nada que cobrar.',
    cita: SOLUCION,
  },
  {
    id: 'compensaciones',
    padre: null,
    nombre: 'Las compensaciones',
    ingles: 'compensating transactions',
    categoria: 'implementacion',
    queEs: 'C2 cancela el hotel y C1 cancela el vuelo.',
    porQue:
      'Las bases de datos ya habían confirmado y no hay nada que abortar. Solo se puede hacer algo más.',
    sinElla: 'El asiento se quedaría reservado para alguien que no va a volar.',
    termino: 'transaccion-compensatoria',
    cita: COMPENSACION,
  },
  {
    id: 'pivote',
    padre: null,
    nombre: 'T3, el pago',
    ingles: 'pivot transaction',
    categoria: 'implementacion',
    queEs: 'El paso que decide. Si sale, ya no se vuelve atrás.',
    porQue:
      'Está en medio a propósito. Antes va lo que puede salir mal, y después, lo que repitiéndolo acaba saliendo.',
    termino: 'transaccion-pivote',
    cita: CLASES,
  },
  {
    id: 'reintentables',
    padre: null,
    nombre: 'Los que se repiten',
    ingles: 'retryable transactions',
    categoria: 'implementacion',
    queEs: 'Los pasos de después del pago. Si fallan, se vuelven a intentar hasta que salgan.',
    porQue: 'El dinero ya está cobrado, y el viaje tiene que terminar.',
    termino: 'operacion-idempotente',
    cita: CLASES,
  },
  {
    id: 'reintentables/billete',
    padre: 'reintentables',
    nombre: 'T4, emitir el billete',
    categoria: 'ilustracion',
    queEs: 'Pasa la reserva a billete. Solo puede fallar si el servicio no contesta.',
    porQue: 'El asiento está apartado desde T1, así que aquí nadie puede decir que no queda.',
    cita: CLASES,
  },
  {
    id: 'reintentables/correo',
    padre: 'reintentables',
    nombre: 'T5, mandar el correo',
    categoria: 'ilustracion',
    queEs: 'Lo último, porque un correo mandado no se puede recoger.',
    porQue: 'Si se mandase antes del pago, habría que mandar otro para decir que no.',
    cita: CARTA,
  },
  {
    id: 'persona',
    padre: null,
    nombre: 'Una persona',
    categoria: 'implementacion',
    queEs: 'Recibe el aviso cuando algo no sale ni repitiéndolo.',
    porQue: 'Una compensación también puede fallar, y no hay otra que la compense a ella.',
    sinElla: 'La saga se quedaría a medias para siempre, y nadie se enteraría.',
    cita: SOLUCION,
  },
];

const lamina: Lamina = {
  id: 'lam-saga-con-pivote',
  titulo: 'Un viaje en cinco pasos, con el pago en medio',
  pregunta: '¿Hasta qué paso se puede cancelar un viaje, y qué se hace si algo falla después?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'coordinador',
      hacia: 'compensables/vuelo',
      explicacion: 'Pide el primer paso y espera la respuesta.',
    },
    {
      tipo: 'alimenta',
      desde: 'coordinador/registro',
      hacia: 'coordinador',
      explicacion: 'Tras un corte le dice por qué paso seguir.',
    },
    {
      tipo: 'alimenta',
      desde: 'compensables/vuelo',
      hacia: 'compensables/hotel',
      explicacion: 'No se pide el hotel hasta que el vuelo está confirmado.',
    },
    {
      tipo: 'alimenta',
      desde: 'compensables/hotel',
      hacia: 'pivote',
      explicacion: 'Se cobra cuando ya está todo apartado.',
    },
    {
      tipo: 'alimenta',
      desde: 'pivote',
      hacia: 'compensaciones',
      explicacion: 'Si la tarjeta no tiene saldo, se cancela lo anterior, empezando por lo último.',
    },
    {
      tipo: 'protege',
      desde: 'compensaciones',
      hacia: 'compensables',
      explicacion: 'Anulan lo que hicieron. Los demás han podido verlo mientras tanto.',
    },
    {
      tipo: 'alimenta',
      desde: 'pivote',
      hacia: 'reintentables/billete',
      explicacion: 'Con el pago hecho solo se va hacia delante.',
    },
    {
      tipo: 'alimenta',
      desde: 'reintentables/billete',
      hacia: 'reintentables/correo',
      explicacion: 'El correo lleva el número del billete.',
    },
    {
      tipo: 'alimenta',
      desde: 'compensaciones',
      hacia: 'persona',
      explicacion: 'Si una compensación falla una y otra vez, se le avisa.',
    },
  ],
  recorridos: [
    {
      id: 'sale',
      titulo: 'Todo sale',
      pasos: [
        { pieza: 'compensables/vuelo', texto: 'Queda un asiento menos.' },
        { pieza: 'compensables/hotel', texto: 'Y una habitación menos.' },
        { pieza: 'pivote', texto: 'Se cobra. A partir de aquí no se vuelve.' },
        { pieza: 'reintentables/billete', texto: 'A la primera no contesta, y a la segunda sí.' },
        { pieza: 'reintentables/correo', texto: 'El viaje está hecho.' },
      ],
    },
    {
      id: 'no-paga',
      titulo: 'La tarjeta no tiene saldo',
      pasos: [
        { pieza: 'compensables/vuelo', texto: 'Queda un asiento menos.' },
        { pieza: 'compensables/hotel', texto: 'Y una habitación menos.' },
        { pieza: 'pivote', texto: 'El banco dice que no. No se ha cobrado nada.' },
        { pieza: 'coordinador/registro', texto: 'Se apunta que ahora se va hacia atrás.' },
        { pieza: 'compensaciones', texto: 'Se cancela el hotel y después el vuelo.' },
      ],
    },
    {
      id: 'corte',
      titulo: 'Se corta justo después de cobrar',
      pasos: [
        { pieza: 'pivote', texto: 'El dinero está cobrado, y el coordinador se apaga sin apuntarlo.' },
        { pieza: 'coordinador/registro', texto: 'Al volver pone que van dos pasos.' },
        {
          pieza: 'pivote',
          texto:
            'Se pide otra vez el pago, con la misma clave. El banco ve que ya lo hizo y contesta que sí.',
        },
        { pieza: 'reintentables/billete', texto: 'Y se sigue.' },
      ],
    },
  ],
  omite: [
    'Los plazos. El asiento se aparta durante un rato, y si el pago tarda más se pierde.',
    'Que un cobro se puede devolver. Aquí es el paso del que no se vuelve, porque devolverlo es otra operación, con sus propios plazos.',
  ],
  fuentes: [CLASES, MANDA, REGISTRO, COMPENSACION, CARTA, SOLUCION],
};

export default lamina;
