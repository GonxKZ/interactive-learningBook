import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const CRITICA = '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation';
const PORTS = '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb';
const CERROJOS: Cita = { recurso: CRITICA, lugar: 'tabla 2, p. 5' };
const FOTO: Cita = { recurso: CRITICA, lugar: '§4.2, p. 9' };
const MEDICOS: Cita = { recurso: PORTS, lugar: 'figura 1, p. 2' };
const SSI: Cita = { recurso: PORTS, lugar: '§3.3, pp. 4-5' };
const VIGILANTE: Cita = {
  recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
  lugar: '§6.3, p. 83',
};

const piezas: readonly Pieza[] = [
  {
    id: 'programas',
    padre: null,
    nombre: 'Los dos programas',
    categoria: 'ilustracion',
    queEs:
      'Dos personas piden librar a la vez. Cada una lee las dos filas y, si la otra está de guardia, cambia la suya.',
    porQue:
      'Son los mismos en las cuatro historias, y dan los pasos en el mismo orden. Lo único que cambia es el nivel de aislamiento.',
    cita: MEDICOS,
  },
  {
    id: 'programas/lecturas',
    padre: 'programas',
    nombre: 'Las cuatro lecturas',
    categoria: 'ilustracion',
    queEs:
      'Alba y Bruno leen las dos filas antes de que nadie escriba. Los dos ven a dos personas de guardia.',
    porQue: 'Con lo que leen aquí deciden. En los cuatro niveles leen lo mismo, y es verdad en ese momento.',
    cita: MEDICOS,
  },
  {
    id: 'programas/escrituras',
    padre: 'programas',
    nombre: 'Las dos escrituras',
    categoria: 'ilustracion',
    queEs: 'Alba quiere poner su fila a libre, y Bruno, la suya.',
    porQue: 'Son dos filas distintas. Quien solo compare lo que se escribe no ve ningún choque.',
    cita: MEDICOS,
  },
  {
    id: 'confirmada',
    padre: null,
    nombre: 'Con lectura confirmada',
    ingles: 'READ COMMITTED',
    categoria: 'implementacion',
    queEs: 'Cada lectura pide un cerrojo y lo suelta en cuanto ha leído.',
    porQue: 'Basta para no ver nada a medio confirmar, y hace esperar muy poco.',
    sinElla: 'Se podrían leer valores que después se anulan.',
    cita: CERROJOS,
  },
  {
    id: 'confirmada/cerrojos',
    padre: 'confirmada',
    nombre: 'Cerrojos que ya se han soltado',
    categoria: 'implementacion',
    queEs: 'El sitio donde estuvieron los cuatro cerrojos de lectura.',
    porQue: 'Cuando llegan las escrituras no queda ninguno puesto, así que nadie estorba a nadie.',
    cita: CERROJOS,
  },
  {
    id: 'confirmada/final',
    padre: 'confirmada',
    nombre: 'Nadie de guardia',
    categoria: 'observacion',
    queEs: 'Las dos confirman y las dos filas quedan en libre.',
    porQue: 'Ninguna manera de hacerlas de una en una acaba así.',
    termino: 'sesgo-de-escritura',
  },
  {
    id: 'repetible',
    padre: null,
    nombre: 'Con lectura repetible',
    ingles: 'REPEATABLE READ',
    categoria: 'implementacion',
    queEs: 'Los cerrojos de lectura se quedan puestos hasta el final de la transacción.',
    porQue: 'Así lo que se ha leído no puede cambiar mientras se decide con ello.',
    sinElla: 'La misma lectura, repetida, podría dar otra cosa.',
    detalle: [
      'Es la versión con cerrojos. En PostgreSQL, el nivel que se llama así es el aislamiento por instantánea y hace lo que la historia de al lado.',
    ],
    termino: 'bloqueo-en-dos-fases',
    cita: CERROJOS,
  },
  {
    id: 'repetible/cerrojos',
    padre: 'repetible',
    nombre: 'Dos cerrojos en cada fila',
    categoria: 'implementacion',
    queEs: 'Las dos transacciones tienen cerradas para leer las dos filas.',
    porQue: 'Leer a la vez está permitido. Para escribir hace falta que la otra suelte el suyo.',
    sinElla: 'Las dos escrituras pasarían, como con lectura confirmada.',
    cita: CERROJOS,
  },
  {
    id: 'repetible/espera',
    padre: 'repetible',
    nombre: 'La espera en círculo',
    ingles: 'deadlock',
    categoria: 'implementacion',
    queEs: 'Alba espera a que Bruno suelte la fila de ella, y Bruno espera a Alba.',
    porQue:
      'Ninguna soltará nada hasta acabar, y ninguna puede acabar. Alguien tiene que verlo y abortar a una.',
    termino: 'interbloqueo',
    cita: VIGILANTE,
  },
  {
    id: 'repetible/final',
    padre: 'repetible',
    nombre: 'Queda Bruno',
    categoria: 'observacion',
    queEs: 'Se aborta a Bruno y Alba libra.',
    porQue: 'Si Bruno lo intenta otra vez, leerá que solo queda él y no cambiará nada.',
  },
  {
    id: 'instantanea',
    padre: null,
    nombre: 'Con una instantánea',
    ingles: 'snapshot isolation',
    categoria: 'implementacion',
    queEs: 'Cada transacción lee de una foto hecha cuando empezó. No pone cerrojos para leer.',
    porQue: 'Nadie espera por leer, y lo leído no cambia nunca.',
    sinElla: 'Quien lee mucho pararía a quien quiere escribir.',
    termino: 'aislamiento-por-instantanea',
    cita: FOTO,
  },
  {
    id: 'instantanea/fotos',
    padre: 'instantanea',
    nombre: 'Las dos fotos',
    categoria: 'implementacion',
    queEs: 'En las dos hay dos personas de guardia, y seguirá habiéndolas aunque la otra confirme.',
    porQue: 'La foto protege de los cambios de los demás, y aquí hace que ninguna se entere del que importa.',
    cita: FOTO,
  },
  {
    id: 'instantanea/comprobacion',
    padre: 'instantanea',
    nombre: 'La comprobación al confirmar',
    ingles: 'first committer wins',
    categoria: 'implementacion',
    queEs: 'Mira si alguien ha confirmado un cambio en una fila que esta transacción también ha escrito.',
    porQue: 'Impide que dos se pisen una escritura. Aquí han escrito filas distintas y no encuentra nada.',
    sinElla: 'Dos ingresos a la vez en la misma cuenta dejarían solo uno.',
    cita: FOTO,
  },
  {
    id: 'instantanea/final',
    padre: 'instantanea',
    nombre: 'Nadie de guardia',
    categoria: 'observacion',
    queEs: 'Las dos confirman. Es el mismo final que con lectura confirmada.',
    porQue: 'En las setenta mezclas posibles de estos pasos ocurre en sesenta y ocho.',
    termino: 'sesgo-de-escritura',
  },
  {
    id: 'serializable',
    padre: null,
    nombre: 'Con serializable, sobre instantáneas',
    ingles: 'SERIALIZABLE (SSI)',
    categoria: 'implementacion',
    queEs: 'Lee de una foto, como la anterior, y además apunta quién ha leído lo que otra cambia.',
    porQue: 'Es la única información que le faltaba a la foto para ver el choque.',
    termino: 'serializacion-sobre-instantaneas',
    cita: SSI,
  },
  {
    id: 'serializable/apuntes',
    padre: 'serializable',
    nombre: 'Los apuntes de lectura',
    ingles: 'SIREAD locks',
    categoria: 'implementacion',
    queEs: 'Dicen que Alba ha leído la fila de Bruno y que Bruno ha leído la de Alba.',
    porQue:
      'No hacen esperar a nadie. Sirven para saber, cuando alguien escribe, quién había leído lo de antes.',
    sinElla:
      'La escritura de la otra pasaría sin que nadie supiera que alguien había decidido con el valor viejo.',
    cita: SSI,
  },
  {
    id: 'serializable/flechas',
    padre: 'serializable',
    nombre: 'Las dos flechas',
    ingles: 'rw-antidependencies',
    categoria: 'implementacion',
    queEs: 'Alba no ha visto lo que escribe Bruno, y Bruno no ha visto lo que escribe Alba.',
    porQue:
      'Cada flecha dice quién tendría que ir antes. Con las dos, cada una tendría que ir antes que la otra.',
    cita: { recurso: PORTS, lugar: 'figura 3, p. 4' },
  },
  {
    id: 'serializable/final',
    padre: 'serializable',
    nombre: 'Queda Bruno',
    categoria: 'observacion',
    queEs: 'La escritura de Bruno cierra el círculo y se aborta en ese momento.',
    porQue: 'Nadie ha esperado a nadie. Lo que se pierde es lo que Bruno llevaba hecho.',
  },
];

const lamina: Lamina = {
  id: 'lam-cuatro-historias',
  titulo: 'Los mismos dos médicos en cuatro niveles',
  pregunta:
    'Si los programas y el orden de los pasos son los mismos, ¿por qué unas veces queda alguien de guardia y otras no?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'programas/lecturas',
      hacia: 'programas/escrituras',
      explicacion: 'Cada escritura se decide con lo que se ha leído, y nada obliga a que siga siendo verdad.',
    },
    {
      tipo: 'precede',
      desde: 'confirmada/cerrojos',
      hacia: 'confirmada/final',
      explicacion: 'Con los cerrojos ya sueltos, las dos escrituras pasan.',
    },
    {
      tipo: 'necesita',
      desde: 'repetible/espera',
      hacia: 'repetible/cerrojos',
      explicacion: 'Se esperan porque las dos conservan los cerrojos con los que leyeron.',
    },
    {
      tipo: 'precede',
      desde: 'repetible/espera',
      hacia: 'repetible/final',
      explicacion: 'Al deshacer a una se sueltan sus cerrojos y la otra puede seguir.',
    },
    {
      tipo: 'compite',
      desde: 'instantanea/fotos',
      hacia: 'instantanea/comprobacion',
      explicacion: 'La foto esconde el cambio que importa, y la comprobación mira en otro sitio.',
    },
    {
      tipo: 'precede',
      desde: 'instantanea/comprobacion',
      hacia: 'instantanea/final',
      explicacion: 'No encuentra ninguna fila en común y deja confirmar a las dos.',
    },
    {
      tipo: 'alimenta',
      desde: 'serializable/apuntes',
      hacia: 'serializable/flechas',
      explicacion: 'Cada escritura en una fila que la otra había leído dibuja una flecha.',
    },
    {
      tipo: 'precede',
      desde: 'serializable/flechas',
      hacia: 'serializable/final',
      explicacion:
        'A cada una le llega una flecha y le sale otra, y se aborta a la que ha dibujado la segunda.',
    },
    {
      tipo: 'equivale',
      desde: 'confirmada/final',
      hacia: 'instantanea/final',
      explicacion:
        'El mismo desastre por dos caminos. En uno no se vigila lo leído y en el otro no se avisa de que ha cambiado.',
    },
  ],
  recorridos: [
    {
      id: 'una-detras-de-otra',
      titulo: 'Una detrás de otra',
      pasos: [
        { pieza: 'programas/lecturas', texto: 'Alba lee las dos filas. Hay dos personas de guardia.' },
        {
          pieza: 'programas/escrituras',
          texto: 'Se pone libre y confirma. En las cuatro columnas, su fila se queda vacía.',
        },
        {
          pieza: 'programas/lecturas',
          texto: 'Bruno empieza ahora. Lee que Alba libra y que solo queda él.',
        },
        {
          pieza: 'repetible/final',
          texto: 'No cambia nada, y queda Bruno. Los cuatro niveles acaban igual.',
        },
      ],
    },
    {
      id: 'la-que-suelta',
      titulo: 'Soltar el cerrojo en cuanto se ha leído',
      pasos: [
        {
          pieza: 'confirmada/cerrojos',
          texto: 'Alba lee las dos filas. Mientras lee cada una, tiene puesto su cerrojo.',
        },
        {
          pieza: 'confirmada/cerrojos',
          texto: 'Los de ella ya están sueltos cuando Bruno pone los suyos y lee lo mismo.',
        },
        {
          pieza: 'confirmada',
          texto: 'Alba se pone libre. Los cerrojos de Bruno también están sueltos y nadie la para.',
        },
        { pieza: 'confirmada/final', texto: 'Bruno hace lo mismo con su fila. No queda nadie.' },
      ],
    },
    {
      id: 'reservar-las-filas',
      titulo: 'Reservar las filas al leerlas',
      pasos: [
        {
          pieza: 'confirmada/cerrojos',
          texto: 'Alba lee las dos filas con cerrojos de escribir, que no admiten a nadie más.',
        },
        { pieza: 'confirmada/cerrojos', texto: 'Bruno pide las mismas filas y tiene que esperarla.' },
        { pieza: 'confirmada', texto: 'Alba se pone libre y confirma. Con eso suelta las dos.' },
        {
          pieza: 'confirmada/cerrojos',
          texto: 'Bruno las coge y lee por primera vez. Alba ya no está de guardia.',
        },
        { pieza: 'confirmada/final', texto: 'Él no cambia nada, y queda alguien.' },
      ],
    },
    {
      id: 'la-que-espera',
      titulo: 'Impedirlo esperando',
      pasos: [
        { pieza: 'repetible/cerrojos', texto: 'Alba lee las dos filas y deja puestos sus dos cerrojos.' },
        {
          pieza: 'repetible/cerrojos',
          texto: 'Bruno hace lo mismo. En cada fila hay dos cerrojos de lectura, uno de cada una.',
        },
        {
          pieza: 'repetible/espera',
          texto: 'Alba quiere escribir en su fila y tiene que esperar a que Bruno acabe.',
        },
        {
          pieza: 'repetible/espera',
          texto: 'Bruno quiere escribir en la suya y tiene que esperar a Alba. Ya no puede seguir ninguno.',
        },
        {
          pieza: 'repetible/final',
          texto: 'La base de datos aborta a Bruno, se sueltan sus cerrojos y Alba escribe.',
        },
      ],
    },
    {
      id: 'bruno-otra-vez',
      titulo: 'Bruno lo intenta otra vez',
      pasos: [
        {
          pieza: 'programas',
          texto: 'En los dos niveles que han parado a Bruno, Alba libra y a él le llega un error.',
        },
        {
          pieza: 'programas/lecturas',
          texto: 'Empieza de nuevo por el principio. Lee las dos filas y ya solo está la suya.',
        },
        { pieza: 'serializable/final', texto: 'No cambia nada, confirma y se queda de guardia.' },
      ],
    },
    {
      id: 'la-que-no-se-entera',
      titulo: 'No enterarse con una foto',
      pasos: [
        {
          pieza: 'instantanea/fotos',
          texto: 'Cada una decide con su foto, en la que hay dos personas de guardia.',
        },
        {
          pieza: 'instantanea/comprobacion',
          texto: 'Cada una cambia su fila y se guarda el cambio aparte. Nadie más lo ve todavía.',
        },
        {
          pieza: 'instantanea/comprobacion',
          texto: 'Al confirmar se compara lo que han escrito. Son dos filas distintas.',
        },
        { pieza: 'instantanea/final', texto: 'Las dos confirman y no queda nadie.' },
      ],
    },
    {
      id: 'la-misma-fila',
      titulo: 'Obligarlas a escribir en la misma fila',
      pasos: [
        {
          pieza: 'instantanea/comprobacion',
          texto: 'Se añade una fila con cuántas personas quedan. Las dos leen que son dos.',
        },
        {
          pieza: 'instantanea/comprobacion',
          texto: 'Quien libra tiene que cambiar también esa fila, así que las dos escriben en ella.',
        },
        {
          pieza: 'instantanea/comprobacion',
          texto: 'Alba confirma primero y la fila pasa a decir uno. Bruno ha escrito en la misma.',
        },
        { pieza: 'instantanea/final', texto: 'Se le aborta, y queda de guardia.' },
      ],
    },
    {
      id: 'la-que-apunta',
      titulo: 'Impedirlo apuntando',
      pasos: [
        { pieza: 'serializable/apuntes', texto: 'Las dos leen de su foto, y queda apuntado qué han leído.' },
        {
          pieza: 'serializable/flechas',
          texto: 'Alba escribe en su fila, que Bruno había leído. Él tendría que ir antes que ella.',
        },
        {
          pieza: 'serializable/flechas',
          texto: 'Bruno escribe en la suya, que había leído Alba. Ahora ella tendría que ir antes que él.',
        },
        {
          pieza: 'serializable/final',
          texto: 'No hay ningún orden que valga. Se aborta a Bruno y queda de guardia.',
        },
      ],
    },
    {
      id: 'bruno-solo-mira',
      titulo: 'Bruno solo mira quién hay',
      pasos: [
        {
          pieza: 'programas/lecturas',
          texto: 'Bruno abre la lista de guardias y no va a cambiar nada. Lee las dos filas.',
        },
        {
          pieza: 'repetible/espera',
          texto: 'En lectura repetible, Alba no puede ponerse libre hasta que él cierre su transacción.',
        },
        {
          pieza: 'serializable/flechas',
          texto: 'En las otras tres ya lo ha hecho. En serializable sale una flecha y no vuelve ninguna.',
        },
        {
          pieza: 'repetible/final',
          texto: 'Bruno acaba, y entonces escribe Alba también en lectura repetible.',
        },
      ],
    },
  ],
  omite: [
    'El bloqueo en dos fases con cerrojos también en las búsquedas. Con estas dos filas, que ya existen, hace lo mismo que la lectura repetible.',
    'Que con serializable cada transacción también apunta que ha leído su propia fila. Nadie más escribe en ella, y ese apunte no cambia nada.',
  ],
  fuentes: [CERROJOS, FOTO, MEDICOS, SSI, VIGILANTE],
};

export default lamina;
