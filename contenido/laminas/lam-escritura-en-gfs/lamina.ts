import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const GFS = '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp';
const PASOS: Cita = { recurso: GFS, lugar: '§3.1 y figura 2, pp. 5-6' };
const DATOS: Cita = { recurso: GFS, lugar: '§3.2, p. 6' };
const MAESTRO: Cita = { recurso: GFS, lugar: '§2.6, pp. 3-4' };
const VERSION: Cita = { recurso: GFS, lugar: '§4.5, p. 9' };

const piezas: readonly Pieza[] = [
  {
    id: 'cliente',
    padre: null,
    nombre: 'El cliente',
    ingles: 'client',
    categoria: 'implementacion',
    queEs: 'El programa que escribe, con la biblioteca de GFS dentro.',
    porQue: 'Habla con el maestro para saber a dónde ir, y con las copias para lo demás.',
    cita: PASOS,
  },
  {
    id: 'cliente/recuerda',
    padre: 'cliente',
    nombre: 'Lo que recuerda',
    categoria: 'implementacion',
    queEs: 'Qué máquina es la primaria de este trozo y cuáles son las otras dos.',
    porQue: 'Con ello puede escribir muchas veces seguidas sin volver a preguntar.',
    sinElla: 'Cada megabyte empezaría con una pregunta al maestro.',
    cita: PASOS,
  },
  {
    id: 'maestro',
    padre: null,
    nombre: 'El maestro',
    ingles: 'master',
    categoria: 'implementacion',
    queEs: 'La única máquina que sabe qué trozos tiene cada archivo y en qué máquinas están.',
    porQue: 'Por él no pasa ni un byte de los datos, y así una sola máquina da abasto.',
    sinElla:
      'Nadie sabría a qué máquinas ir. Los datos seguirían en los discos, y no se podría encontrar ningún archivo.',
    cita: MAESTRO,
  },
  {
    id: 'maestro/arrendamiento',
    padre: 'maestro',
    nombre: 'El arrendamiento',
    ingles: 'lease',
    categoria: 'implementacion',
    queEs: 'El permiso para poner orden en las escrituras de un trozo. Dura 60 segundos y se renueva.',
    porQue: 'El maestro elige una vez quién manda, y no tiene que opinar en cada escritura.',
    termino: 'arrendamiento',
    cita: PASOS,
  },
  {
    id: 'maestro/version',
    padre: 'maestro',
    nombre: 'El número de versión',
    ingles: 'chunk version number',
    categoria: 'implementacion',
    queEs: 'Sube uno cada vez que se da un arrendamiento, y las copias que están vivas lo apuntan.',
    porQue: 'La que estaba apagada se queda con el viejo, y al volver se le nota.',
    cita: VERSION,
  },
  {
    id: 'primera',
    padre: null,
    nombre: 'La copia más cercana',
    ingles: 'secondary replica',
    categoria: 'implementacion',
    queEs:
      'La primera a la que llegan los datos, porque es la que está más cerca del cliente. En el dibujo es una secundaria.',
    porQue: 'Que los datos lleguen antes a una no quiere decir que sea la que manda.',
    cita: DATOS,
  },
  {
    id: 'primera/espera',
    padre: 'primera',
    nombre: 'Los datos, en memoria',
    ingles: 'LRU buffer cache',
    categoria: 'implementacion',
    queEs: 'Un sitio donde quedan los datos hasta que alguien dice en qué orden van.',
    porQue: 'Mover un megabyte tarda, y decidir el orden es un momento. Se hacen por separado.',
    cita: PASOS,
  },
  {
    id: 'primaria',
    padre: null,
    nombre: 'La primaria',
    ingles: 'primary replica',
    categoria: 'implementacion',
    queEs: 'La copia que tiene el arrendamiento.',
    porQue: 'Las tres tienen que escribir en el mismo orden, y alguien lo tiene que decidir.',
    cita: PASOS,
  },
  {
    id: 'primaria/turno',
    padre: 'primaria',
    nombre: 'El turno',
    ingles: 'serial number',
    categoria: 'implementacion',
    queEs: 'Un número seguido para cada escritura, vengan del cliente que vengan.',
    porQue: 'Escribe ella por ese orden, y manda a las otras que hagan lo mismo.',
    sinElla: 'Con dos clientes a la vez, una copia acabaría con lo de uno y otra con lo del otro.',
    cita: PASOS,
  },
  {
    id: 'ultima',
    padre: null,
    nombre: 'La tercera copia',
    ingles: 'secondary replica',
    categoria: 'implementacion',
    queEs: 'La última de la cadena. Los datos le llegan de la primaria, y la orden de escribir, también.',
    porQue: 'Está en otro armario, y si se queda sin luz el de las otras dos, los datos siguen.',
    cita: DATOS,
  },
];

const lamina: Lamina = {
  id: 'lam-escritura-en-gfs',
  titulo: 'Una escritura con dos caminos',
  pregunta: 'Los datos y la orden de escribirlos van por sitios distintos. ¿Quién habla con quién?',
  piezas,
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'cliente',
      hacia: 'maestro',
      explicacion: 'Pregunta quién es la primaria de ese trozo y dónde están las otras copias.',
    },
    {
      tipo: 'alimenta',
      desde: 'maestro/arrendamiento',
      hacia: 'cliente/recuerda',
      explicacion: 'La respuesta. Si nadie tenía el arrendamiento, el maestro se lo da a una.',
    },
    {
      tipo: 'controla',
      desde: 'maestro/arrendamiento',
      hacia: 'primaria',
      explicacion: 'Con él, esta copia manda durante 60 segundos.',
    },
    {
      tipo: 'precede',
      desde: 'maestro/version',
      hacia: 'maestro/arrendamiento',
      explicacion: 'Antes de darlo sube el número y lo apuntan las copias vivas.',
    },
    {
      tipo: 'copia',
      desde: 'cliente',
      hacia: 'primera/espera',
      explicacion: 'Los datos salen una sola vez del cliente, hacia la máquina que tiene más cerca.',
    },
    {
      tipo: 'copia',
      desde: 'primera',
      hacia: 'primaria',
      explicacion: 'Empieza a reenviar en cuanto le llega algo, sin esperar al resto.',
    },
    {
      tipo: 'copia',
      desde: 'primaria',
      hacia: 'ultima',
      explicacion: 'El último tramo de la cadena.',
    },
    {
      tipo: 'controla',
      desde: 'cliente',
      hacia: 'primaria/turno',
      explicacion: 'Cuando las tres tienen los datos, el cliente pide a la primaria que se escriban.',
    },
    {
      tipo: 'controla',
      desde: 'primaria/turno',
      hacia: 'primera',
      explicacion: 'Escribe esto con este número.',
    },
    {
      tipo: 'controla',
      desde: 'primaria/turno',
      hacia: 'ultima',
      explicacion: 'La misma orden con el mismo número.',
    },
  ],
  recorridos: [
    {
      id: 'la-orden',
      titulo: 'La orden',
      pasos: [
        { pieza: 'cliente', texto: 'Quiere escribir un megabyte en un trozo.' },
        {
          pieza: 'maestro/arrendamiento',
          texto: 'El maestro le dice quién lo tiene y dónde están las otras dos.',
        },
        { pieza: 'cliente/recuerda', texto: 'Se lo guarda para las próximas veces.' },
        {
          pieza: 'primaria/turno',
          texto: 'Con los datos ya en las tres, pide a la primaria que escriba. Le toca el turno 41.',
        },
        { pieza: 'primera', texto: 'La primaria manda escribir el 41 a las otras dos.' },
        {
          pieza: 'ultima',
          texto: 'Las dos contestan a la primaria, y ella al cliente. Si una falla, el cliente repite.',
        },
      ],
    },
    {
      id: 'los-datos',
      titulo: 'Los datos',
      pasos: [
        { pieza: 'cliente', texto: 'Manda el megabyte una sola vez, a la copia que tiene más cerca.' },
        { pieza: 'primera/espera', texto: 'Se queda en memoria, y a la vez va saliendo hacia la siguiente.' },
        { pieza: 'primaria', texto: 'Le llega como a las demás. Que mande no la pone la primera.' },
        {
          pieza: 'ultima',
          texto: 'Cruza al otro armario una vez. Ya están los datos en las tres, y no se ha escrito nada.',
        },
      ],
    },
  ],
  omite: [
    'Los mensajes de vuelta con los que cada copia dice que tiene los datos.',
    'Las máquinas que guardan una copia del registro del maestro.',
  ],
  fuentes: [PASOS, DATOS, MAESTRO, VERSION],
};

export default lamina;
