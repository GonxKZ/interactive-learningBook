import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const SPANNER = '16_pap_2012_corbett_dean_spanner_google_osdi';
const RELOJ: Cita = { recurso: SPANNER, lugar: '§3 y tabla 1, p. 5' };
const REGLAS: Cita = { recurso: SPANNER, lugar: '§4.1.2, p. 7' };
const LECTURA: Cita = { recurso: SPANNER, lugar: '§4.1.3, p. 7, y §4.1.4, p. 7' };

const piezas: readonly Pieza[] = [
  {
    id: 'hora',
    padre: null,
    nombre: 'La hora de verdad',
    categoria: 'ilustracion',
    queEs:
      'Los milisegundos que han pasado desde que se confirma el ingreso. La ventana está en el de ahora.',
    porQue: 'Ninguna de las dos máquinas la sabe. Solo saben entre qué dos valores está.',
    sinElla: 'Con un reloj que la diera exacta bastaría con apuntarla, y no habría que esperar.',
    cita: RELOJ,
  },
  {
    id: 'primera',
    padre: null,
    nombre: 'El ingreso',
    categoria: 'ilustracion',
    queEs: 'La primera transacción, sobre una cuenta de Madrid. Se confirma allí en el milisegundo 0.',
    porQue: 'Termina antes de que empiece la otra, y su marca tiene que ser menor.',
    cita: REGLAS,
  },
  {
    id: 'primera/intervalo',
    padre: 'primera',
    nombre: 'Entre −3 y 5',
    ingles: 'TTinterval',
    categoria: 'ilustracion',
    queEs: 'Lo que contesta el reloj de Madrid cuando se le pregunta la hora. Son 8 ms de ancho.',
    porQue: 'El 0, que es la hora de verdad, está dentro. Madrid no sabe en qué punto.',
    termino: 'truetime',
    cita: RELOJ,
  },
  {
    id: 'primera/marca',
    padre: 'primera',
    nombre: 'La marca, 5',
    ingles: 'commit timestamp',
    categoria: 'implementacion',
    queEs: 'El extremo más tardío del intervalo. Es la hora que llevarán los datos.',
    porQue: 'Con cualquier hora más temprana se podría quedar por detrás de algo que ya ha terminado.',
    cita: REGLAS,
  },
  {
    id: 'primera/espera',
    padre: 'primera',
    nombre: 'La espera, 8 ms',
    ingles: 'commit wait',
    categoria: 'implementacion',
    queEs: 'Madrid mira el reloj hasta que el extremo más temprano pasa del 5.',
    porQue: 'Son dos veces el margen de error. Mientras tanto se está escribiendo en las copias.',
    sinElla:
      'Se contestaría en el 0, y quien preguntara enseguida en Bogotá podría recibir una marca menor que 5.',
    casos: [
      {
        cuando: 'Se contesta sin esperar',
        pasa: 'La otra máquina puede tener el reloj más atrasado y ponerle una marca menor a lo que ha ocurrido después.',
        recorrido: 'sin-esperar',
      },
    ],
    termino: 'espera-de-confirmacion',
    cita: REGLAS,
  },
  {
    id: 'primera/respuesta',
    padre: 'primera',
    nombre: 'Se contesta, en el 8',
    categoria: 'ilustracion',
    queEs: 'La primera vez que alguien de fuera puede saber que el ingreso está hecho.',
    porQue: 'La hora 5 ha pasado ya en todas partes, también en las máquinas que no se han enterado.',
    cita: REGLAS,
  },
  {
    id: 'llamada',
    padre: null,
    nombre: 'La llamada',
    categoria: 'ilustracion',
    queEs: 'Alguien ve en Madrid que el ingreso está hecho, coge el teléfono y lo cuenta en Bogotá.',
    porQue: 'Es lo único que une las dos transacciones, y Spanner no la ha visto.',
    cita: REGLAS,
  },
  {
    id: 'segunda',
    padre: null,
    nombre: 'La retirada',
    categoria: 'ilustracion',
    queEs:
      'La segunda transacción, sobre otra cuenta. Empieza en Bogotá en el 9, cuando la primera ya ha terminado.',
    porQue: 'Quien la hace sabe que la primera ha terminado. Spanner no.',
    cita: REGLAS,
  },
  {
    id: 'segunda/intervalo',
    padre: 'segunda',
    nombre: 'Entre 6 y 14',
    ingles: 'TTinterval',
    categoria: 'ilustracion',
    queEs: 'Lo que contesta el reloj de Bogotá, que va un milisegundo adelantado y no lo sabe.',
    porQue: 'La hora de verdad es 9, y el extremo más tardío no puede ser menor que ella.',
    termino: 'truetime',
    cita: RELOJ,
  },
  {
    id: 'segunda/marca',
    padre: 'segunda',
    nombre: 'La marca, 14',
    ingles: 'commit timestamp',
    categoria: 'implementacion',
    queEs: 'Mayor que 5 sin que las dos máquinas hayan hablado.',
    porQue: 'El 5 ya había pasado cuando empezó, y su marca es de ahora o de después.',
    termino: 'consistencia-externa',
    cita: REGLAS,
  },
  {
    id: 'lectura',
    padre: null,
    nombre: 'Quien lee a la hora 10',
    ingles: 'snapshot read',
    categoria: 'implementacion',
    queEs: 'Pide las dos cuentas tal como estaban a la hora 10, sin cerrojos.',
    porQue: 'Ve el ingreso, que es del 5, y no la retirada, que es del 14.',
    cita: LECTURA,
  },
];

const lamina: Lamina = {
  id: 'lam-espera-de-commit',
  titulo: 'Ocho milisegundos para no equivocarse de orden',
  pregunta: 'Las dos máquinas no se dicen nada. ¿Por qué la segunda marca sale mayor?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'primera/intervalo',
      hacia: 'primera/marca',
      explicacion: 'La marca es su extremo más tardío.',
    },
    {
      tipo: 'controla',
      desde: 'primera/marca',
      hacia: 'primera/espera',
      explicacion: 'Se espera hasta que el reloj asegure que esa hora ha pasado.',
    },
    {
      tipo: 'precede',
      desde: 'primera/espera',
      hacia: 'primera/respuesta',
      explicacion: 'Antes de que acabe no se contesta ni se enseñan los datos.',
    },
    {
      tipo: 'describe',
      desde: 'primera/intervalo',
      hacia: 'hora',
      explicacion: 'Dice entre qué dos valores está, y siempre acierta.',
    },
    {
      tipo: 'describe',
      desde: 'segunda/intervalo',
      hacia: 'hora',
      explicacion: 'Lo mismo, preguntándole a otro reloj.',
    },
    {
      tipo: 'precede',
      desde: 'primera/respuesta',
      hacia: 'llamada',
      explicacion: 'Hasta que no se contesta no hay nada que contar.',
    },
    {
      tipo: 'precede',
      desde: 'llamada',
      hacia: 'segunda/intervalo',
      explicacion: 'Al colgar empieza la retirada.',
    },
    {
      tipo: 'alimenta',
      desde: 'segunda/intervalo',
      hacia: 'segunda/marca',
      explicacion: 'La misma regla, con el reloj de otra máquina.',
    },
    {
      tipo: 'precede',
      desde: 'primera/marca',
      hacia: 'segunda/marca',
      explicacion: 'El orden de las marcas es el orden en que ocurrieron las cosas.',
    },
    {
      tipo: 'alimenta',
      desde: 'primera/marca',
      hacia: 'lectura',
      explicacion: 'Un 5 es menor que 10, así que el ingreso se ve.',
    },
    {
      tipo: 'precede',
      desde: 'lectura',
      hacia: 'segunda/marca',
      explicacion: 'Un 14 es mayor que 10. La retirada queda fuera aunque ya esté hecha.',
    },
    {
      tipo: 'precede',
      desde: 'primera',
      hacia: 'segunda',
      explicacion: 'Una ha terminado cuando la otra empieza.',
    },
  ],
  recorridos: [
    {
      id: 'el-orden',
      titulo: 'De una marca a la otra',
      pasos: [
        { pieza: 'primera/intervalo', texto: 'Madrid pregunta la hora, y le contestan con dos.' },
        { pieza: 'primera/marca', texto: 'Se queda con la más tardía, el 5.' },
        { pieza: 'primera/espera', texto: 'Espera hasta estar segura de que el 5 ha pasado.' },
        { pieza: 'primera/respuesta', texto: 'En el 8 contesta. Ya puede saberlo cualquiera.' },
        { pieza: 'llamada', texto: 'Quien lo ve llama a Bogotá. Las dos máquinas no se enteran.' },
        {
          pieza: 'segunda/intervalo',
          texto: 'En el 9 empieza allí otra, y se le pregunta la hora a otro reloj.',
        },
        { pieza: 'segunda/marca', texto: 'Su marca es 14. No podía salir menor que 9.' },
      ],
    },
    {
      id: 'sin-esperar',
      titulo: 'Si Madrid no esperara',
      pasos: [
        {
          pieza: 'primera',
          texto: 'Contesta en el 0, y su marca es del 5, que aún no ha llegado.',
        },
        {
          pieza: 'segunda/intervalo',
          texto:
            'En el 1 empieza la otra. Ahora el reloj de Bogotá va uno atrasado, y dice que entre −4 y 4.',
        },
        { pieza: 'segunda/marca', texto: 'Su marca es 4. Ha ocurrido después y queda delante.' },
      ],
    },
    {
      id: 'leer',
      titulo: 'Leer lo que había a la hora 10',
      pasos: [
        {
          pieza: 'lectura',
          texto: 'Un rato después, alguien pide las dos cuentas tal como estaban a la hora 10.',
        },
        { pieza: 'primera/marca', texto: 'El 5 cae antes. El ingreso se ve.' },
        { pieza: 'segunda/marca', texto: 'El 14 cae después. La retirada no se ve, aunque ya esté hecha.' },
      ],
    },
    {
      id: 'crece-el-margen',
      titulo: 'Cuando el reloj lleva rato sin ponerse en hora',
      pasos: [
        {
          pieza: 'primera/espera',
          texto: 'Recién puesto en hora, el margen es de 1 ms. La marca es 1, y se esperan 2 ms.',
        },
        {
          pieza: 'primera/espera',
          texto: 'A los quince segundos ha crecido a 4. Las mordazas se abren a 8 ms, y el canal, igual.',
        },
        {
          pieza: 'primera/espera',
          texto: 'A los veinte es de 5, y se esperan 10. Va más lento, y el orden sigue saliendo bien.',
        },
      ],
    },
    {
      id: 'a-la-vez',
      titulo: 'Si las dos están a medias a la vez',
      pasos: [
        {
          pieza: 'primera/espera',
          texto: 'Madrid ya tiene su marca, el 5, y lleva 1 ms esperando. No se lo ha dicho a nadie.',
        },
        {
          pieza: 'segunda/intervalo',
          texto: 'En Bogotá empieza la retirada, y su reloj, que va uno atrasado, dice que entre −4 y 4.',
        },
        {
          pieza: 'segunda/marca',
          texto: 'Su marca es 4 y queda delante. Está bien así, porque la otra no había terminado.',
        },
      ],
    },
    {
      id: 'se-apaga-madrid',
      titulo: 'Se apaga Madrid mientras espera',
      pasos: [
        {
          pieza: 'primera',
          texto: 'Se apaga en el 4. La marca ya había llegado a las copias, y nadie ha recibido respuesta.',
        },
        {
          pieza: 'primera/respuesta',
          texto:
            'Segundos después sigue otra copia. El 5 ha pasado hace mucho, así que contesta sin esperar.',
        },
      ],
    },
    {
      id: 'reloj-estropeado',
      titulo: 'Con un reloj que miente',
      pasos: [
        {
          pieza: 'primera/respuesta',
          texto: 'Madrid lo hace todo bien. Pone un 5, espera, y contesta en el 8.',
        },
        {
          pieza: 'segunda/intervalo',
          texto: 'El reloj de Bogotá va nueve atrasado y cree que como mucho cuatro. El 9 se queda fuera.',
        },
        {
          pieza: 'segunda/marca',
          texto: 'La retirada ha ocurrido después y lleva un 4. De nada ha servido la espera.',
        },
      ],
    },
    {
      id: 'leer-antes-de-tiempo',
      titulo: 'Pedir una hora que no ha llegado',
      pasos: [
        {
          pieza: 'lectura',
          texto: 'Piden las cuentas a la hora 10 cuando va por el 4. Aún puede confirmarse algo con un 6.',
        },
        {
          pieza: 'lectura',
          texto: 'La copia espera hasta saber que no le falta nada de antes del 10, y entonces contesta.',
        },
      ],
    },
  ],
  omite: [
    'Las copias. Cada transacción se escribe con Paxos en varias máquinas, y aquí solo se ve la que manda.',
    'Lo que tarda la segunda en confirmarse, que también tiene que esperar.',
  ],
  fuentes: [RELOJ, REGLAS, LECTURA],
};

export default lamina;
