import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const MAGLEV = '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi';
const CAMINO: Cita = { recurso: MAGLEV, lugar: '§2.1, pp. 3-4' };
const REENVIO: Cita = { recurso: MAGLEV, lugar: '§3.1, p. 5' };
const ELEGIR: Cita = { recurso: MAGLEV, lugar: '§3.3 y §3.4, pp. 6-7' };
const SOBRE: Cita = {
  recurso: '16_lib_2016_google_sre_19_load_balancing_frontend',
  lugar: '«Load Balancing at the Virtual IP Address»',
};

const piezas: readonly Pieza[] = [
  {
    id: 'persona',
    padre: null,
    nombre: 'Quien pide la página',
    categoria: 'ilustracion',
    queEs: 'Un navegador en 198.51.100.7. El DNS le ha dado la dirección 203.0.113.1.',
    porQue: 'Para él hay una sola máquina al otro lado, y habla con ella toda la conexión.',
    cita: CAMINO,
  },
  {
    id: 'paquete',
    padre: null,
    nombre: 'El paquete',
    categoria: 'ilustracion',
    queEs: 'Lo que ha salido del navegador, una cabecera de IP de 20 bytes y lo que lleva dentro.',
    porQue: 'Con esas direcciones y ese contenido va a llegar a la máquina que lo va a atender.',
    cita: CAMINO,
  },
  {
    id: 'paquete/remite',
    padre: 'paquete',
    nombre: 'De quién es',
    ingles: 'source address',
    categoria: 'norma',
    queEs: 'La dirección y el puerto del navegador.',
    porQue: 'Con ella el servidor sabe a quién tiene que contestar, y no le hace falta el balanceador.',
    cita: SOBRE,
  },
  {
    id: 'paquete/destino',
    padre: 'paquete',
    nombre: 'La dirección virtual',
    ingles: 'virtual IP address',
    categoria: 'norma',
    queEs: 'La 203.0.113.1, que no es de la tarjeta de red de ninguna máquina.',
    porQue: 'Se pueden cambiar todas las máquinas de detrás y la gente sigue escribiendo a la misma.',
    termino: 'direccion-ip-virtual',
    cita: SOBRE,
  },
  {
    id: 'router',
    padre: null,
    nombre: 'El router',
    ingles: 'router',
    categoria: 'implementacion',
    queEs:
      'La entrada del centro de datos. Todas las máquinas Maglev le han dicho que la 203.0.113.1 es suya.',
    porQue:
      'Como todas están igual de cerca, elige una con un hash de las direcciones y los puertos. No sabe nada de conexiones.',
    cita: CAMINO,
  },
  {
    id: 'maglev',
    padre: null,
    nombre: 'Una máquina Maglev',
    categoria: 'implementacion',
    queEs: 'Un servidor corriente con un programa que elige a quién le toca el paquete y se lo manda.',
    porQue: 'Hay varias iguales y ninguna es la principal. Si una se cae, el router usa las que queden.',
    cita: REENVIO,
  },
  {
    id: 'maglev/conexiones',
    padre: 'maglev',
    nombre: 'La tabla de conexiones',
    ingles: 'connection table',
    categoria: 'implementacion',
    queEs: 'A qué servidor fue el último paquete con estas mismas direcciones y estos puertos.',
    porQue: 'Si cambia la lista de servidores, las conexiones que ya estaban abiertas siguen donde estaban.',
    sinElla: 'Al añadir o quitar un servidor se cortarían unas cuantas conexiones que no iban a él.',
    cita: ELEGIR,
  },
  {
    id: 'maglev/tabla',
    padre: 'maglev',
    nombre: 'La tabla de Maglev',
    ingles: 'lookup table',
    categoria: 'implementacion',
    queEs:
      'Un array de 65\u202f537 casillas con un servidor en cada una. Se mira cuando la conexión es nueva.',
    porQue: 'Todas las máquinas la llenan igual, así que cualquiera de ellas elegiría el mismo servidor.',
    sinElla: 'Si el router empezara a mandar la conexión a otra máquina, esa elegiría otro servidor.',
    termino: 'hashing-de-maglev',
    cita: ELEGIR,
  },
  {
    id: 'sobre',
    padre: null,
    nombre: 'El paquete, dentro de otro',
    ingles: 'encapsulated packet',
    categoria: 'implementacion',
    queEs: 'Lo que sale de Maglev, con 24 bytes más que lo que entró.',
    porQue: 'Así puede llegar a cualquier máquina a la que llegue la red, aunque esté en otro edificio.',
    cita: SOBRE,
  },
  {
    id: 'sobre/ip',
    padre: 'sobre',
    nombre: 'Otra cabecera de IP',
    ingles: 'outer IP header',
    categoria: 'norma',
    queEs: 'Veinte bytes. Va de la máquina Maglev a la 10.0.4.21, que sí es de una máquina.',
    porQue: 'Los routers de dentro miran esta, y no se enteran de que hay otra debajo.',
    cita: SOBRE,
  },
  {
    id: 'sobre/gre',
    padre: 'sobre',
    nombre: 'La cabecera de GRE',
    ingles: 'GRE header',
    categoria: 'norma',
    queEs: 'Cuatro bytes, 00 00 08 00. Los dos últimos dicen que lo que viene es un paquete de IPv4.',
    porQue: 'Quien lo abre tiene que saber qué hay dentro.',
    cita: SOBRE,
  },
  {
    id: 'sobre/dentro',
    padre: 'sobre',
    nombre: 'El paquete del principio',
    ingles: 'inner packet',
    categoria: 'implementacion',
    queEs: 'El que mandó el navegador, con sus dos direcciones.',
    porQue: 'Si Maglev las hubiera cambiado, el servidor no sabría a quién contestar.',
    cita: SOBRE,
  },
  {
    id: 'servidor',
    padre: null,
    nombre: 'El servidor',
    ingles: 'service endpoint',
    categoria: 'implementacion',
    queEs: 'La 10.0.4.21, una de las máquinas que tienen el programa que atiende las peticiones.',
    porQue: 'Quita lo que le han puesto delante y trata lo de dentro como si le hubiera llegado de la calle.',
    cita: CAMINO,
  },
  {
    id: 'respuesta',
    padre: null,
    nombre: 'La respuesta',
    categoria: 'implementacion',
    queEs: 'Muchos paquetes que van directos del servidor al router, y de ahí a la persona.',
    porQue: 'Casi siempre ocupa bastante más que la petición, y Maglev no tiene que verla.',
    termino: 'retorno-directo-del-servidor',
    cita: CAMINO,
  },
  {
    id: 'respuesta/remite',
    padre: 'respuesta',
    nombre: 'De parte de la dirección virtual',
    categoria: 'implementacion',
    queEs: 'El servidor pone de remite la 203.0.113.1, y no la suya.',
    porQue: 'El navegador ha escrito a esa. Lo que le llegue de otra no es de su conexión y lo tira.',
    termino: 'direccion-ip-virtual',
    cita: CAMINO,
  },
];

const lamina: Lamina = {
  id: 'lam-camino-de-un-paquete-por-maglev',
  titulo: 'Un paquete entra por Maglev, y la respuesta sale por otro lado',
  pregunta: '¿Por qué el balanceador puede ser tan pequeño, si todo lo que se pide pasa por él?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'persona',
      hacia: 'paquete',
      explicacion: 'Lo manda a la única dirección que conoce.',
    },
    {
      tipo: 'describe',
      desde: 'paquete/remite',
      hacia: 'persona',
      explicacion: 'Es la dirección de su navegador.',
    },
    {
      tipo: 'alimenta',
      desde: 'paquete',
      hacia: 'router',
      explicacion: 'Entra en el centro de datos por aquí.',
    },
    {
      tipo: 'apunta',
      desde: 'paquete/destino',
      hacia: 'router',
      explicacion: 'La red de fuera lleva hasta él todo lo que va a esa dirección.',
    },
    {
      tipo: 'alimenta',
      desde: 'router',
      hacia: 'maglev',
      explicacion: 'Se lo pasa a una, siempre a la misma mientras no cambie la lista de máquinas.',
    },
    {
      tipo: 'precede',
      desde: 'maglev/conexiones',
      hacia: 'maglev/tabla',
      explicacion: 'Primero se mira si la conexión está apuntada. Si no lo está, se va a la tabla.',
    },
    {
      tipo: 'controla',
      desde: 'maglev/tabla',
      hacia: 'sobre/ip',
      explicacion: 'De la casilla sale el servidor, y su dirección va en la cabecera nueva.',
    },
    {
      tipo: 'transforma',
      desde: 'maglev',
      hacia: 'sobre',
      explicacion: 'Pone delante los 24 bytes y lo manda.',
    },
    {
      tipo: 'equivale',
      desde: 'sobre/dentro',
      hacia: 'paquete',
      explicacion: 'Es el mismo, con sus dos direcciones y lo que llevaba.',
    },
    {
      tipo: 'describe',
      desde: 'sobre/gre',
      hacia: 'sobre/dentro',
      explicacion: 'Dice de qué clase es lo que va detrás.',
    },
    { tipo: 'apunta', desde: 'sobre/ip', hacia: 'servidor', explicacion: 'Lleva su dirección de verdad.' },
    { tipo: 'alimenta', desde: 'sobre', hacia: 'servidor', explicacion: 'Llega por la red de dentro.' },
    { tipo: 'alimenta', desde: 'servidor', hacia: 'respuesta', explicacion: 'La prepara y la manda él.' },
    {
      tipo: 'equivale',
      desde: 'respuesta/remite',
      hacia: 'paquete/destino',
      explicacion: 'Es la misma dirección, la que había puesto el navegador.',
    },
    {
      tipo: 'alimenta',
      desde: 'respuesta',
      hacia: 'persona',
      explicacion: 'Pasa por el router, y no vuelve a pasar por Maglev.',
    },
  ],
  recorridos: [
    {
      id: 'de-ida',
      titulo: 'De ida',
      pasos: [
        { pieza: 'paquete', texto: 'Sale del navegador, para la dirección virtual.' },
        { pieza: 'router', texto: 'Llega al centro de datos, y el router elige una de las máquinas Maglev.' },
        { pieza: 'maglev/conexiones', texto: 'Maglev mira si ya conocía la conexión.' },
        { pieza: 'maglev/tabla', texto: 'Es nueva. Mira en su casilla y sale un servidor.' },
        { pieza: 'sobre/ip', texto: 'Le pone delante otra cabecera, con la dirección de ese servidor.' },
        { pieza: 'servidor', texto: 'El servidor la quita, y dentro está el paquete como salió.' },
      ],
    },
    {
      id: 'de-vuelta',
      titulo: 'De vuelta',
      pasos: [
        { pieza: 'servidor', texto: 'Sabe a quién contestar, porque el remite no se ha tocado.' },
        { pieza: 'respuesta/remite', texto: 'Firma con la dirección virtual.' },
        {
          pieza: 'persona',
          texto: 'El navegador ve una respuesta de quien esperaba. Maglev no la ha visto.',
        },
      ],
    },
    {
      id: 'ya-la-conocia',
      titulo: 'El segundo paquete',
      pasos: [
        { pieza: 'paquete', texto: 'Sale otro paquete de la misma conexión, con las mismas direcciones.' },
        {
          pieza: 'maglev/conexiones',
          texto: 'Está apuntada desde el primero, así que no hace falta mirar la otra tabla.',
        },
        { pieza: 'sobre/ip', texto: 'Va al mismo servidor que el de antes.' },
      ],
    },
    {
      id: 'se-cae-el-servidor',
      titulo: 'Se apaga el servidor a mitad',
      pasos: [
        { pieza: 'servidor', texto: 'Se apaga la 10.0.4.21, que estaba atendiendo esta conexión.' },
        {
          pieza: 'maglev/conexiones',
          texto:
            'La conexión sigue apuntada, pero ese servidor ya no contesta cuando Maglev le pregunta si está bien.',
        },
        {
          pieza: 'maglev/tabla',
          texto: 'La tabla se rellena sin él, y la casilla de esta conexión pasa a ser de la 10.0.4.24.',
        },
        {
          pieza: 'servidor',
          texto:
            'El nuevo no sabe por qué byte iban y corta la conexión. El navegador tendrá que abrir otra.',
        },
      ],
    },
    {
      id: 'falta-un-maglev',
      titulo: 'Se apaga una máquina Maglev',
      pasos: [
        { pieza: 'maglev', texto: 'Se apaga la que llevaba esta conexión.' },
        { pieza: 'router', texto: 'El router deja de contar con ella y manda el siguiente paquete a otra.' },
        { pieza: 'maglev/conexiones', texto: 'Esta otra no ha visto nunca la conexión.' },
        {
          pieza: 'maglev/tabla',
          texto:
            'Mira en su tabla, que es igual que la de la otra, y en la misma casilla está el mismo servidor.',
        },
        { pieza: 'servidor', texto: 'Le llega a quien le tenía que llegar, y sigue por donde iba.' },
      ],
    },
    {
      id: 'se-llena',
      titulo: 'Alguien llena la tabla de conexiones',
      pasos: [
        {
          pieza: 'maglev/conexiones',
          texto: 'Un ataque ha abierto conexiones hasta llenarla. Esta llega y no cabe.',
        },
        { pieza: 'maglev/tabla', texto: 'Con cada paquete suyo hay que volver a mirar la casilla.' },
        { pieza: 'sobre/ip', texto: 'Mientras no cambie la lista de servidores, siempre sale el mismo.' },
      ],
    },
    {
      id: 'sin-sobre',
      titulo: 'Cambiar la dirección en vez de envolver',
      pasos: [
        {
          pieza: 'paquete/destino',
          texto: 'Maglev borra la dirección virtual y escribe encima la del servidor.',
        },
        { pieza: 'servidor', texto: 'El paquete llega, y con 24 bytes menos.' },
        {
          pieza: 'respuesta/remite',
          texto: 'El servidor contesta con la dirección a la que le han escrito, la suya.',
        },
        {
          pieza: 'persona',
          texto: 'El navegador no ha hablado nunca con la 10.0.4.21, y tira la respuesta.',
        },
      ],
    },
    {
      id: 'vuelve-por-maglev',
      titulo: 'La respuesta, por donde vino',
      pasos: [
        { pieza: 'respuesta', texto: 'La página ya está lista en el servidor, partida en muchos paquetes.' },
        { pieza: 'maglev', texto: 'Si volvieran por Maglev, pasarían todos por aquí.' },
      ],
    },
  ],
  omite: [
    'Los aparatos que en los centros grandes hay entre el router y Maglev, que también meten un paquete dentro de otro.',
    'Las cabeceras de Ethernet, que cambian en cada salto.',
    'Las otras 65\u202f510 casillas de la tabla. Las 27 que se ven son las primeras, con lo que les toca si hay cuatro servidores.',
    'Los demás servidores y las demás máquinas Maglev, que son iguales que estas.',
  ],
  fuentes: [CAMINO, REENVIO, ELEGIR, SOBRE],
};

export default lamina;
