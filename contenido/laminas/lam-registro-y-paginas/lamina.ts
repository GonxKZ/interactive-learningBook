import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const HELLERSTEIN = '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system';
const MOHAN = '16_pap_1992_mohan_aries_wal_transaction_recovery';
const NOTAS = '16_gui_2024_cmu_15445_20_database_logging_recovery_notes';
const POSTGRES = 'postgresql-2025-registro-18-1';
const REGLAS: Cita = { recurso: HELLERSTEIN, lugar: '§6.4, pp. 88-90' };
const IDEA: Cita = { recurso: MOHAN, lugar: '§1.1, p. 4' };
const PASADAS: Cita = { recurso: MOHAN, lugar: '§3, pp. 18-19' };
const APUNTE: Cita = { recurso: MOHAN, lugar: '§4.1, p. 20' };
const PAGINA: Cita = { recurso: MOHAN, lugar: '§4.2, p. 20' };
const TABLAS: Cita = { recurso: MOHAN, lugar: '§4.3 y §4.4, p. 21' };
const PUNTO: Cita = { recurso: MOHAN, lugar: '§5.4, p. 28' };
const GRUPO: Cita = { recurso: NOTAS, lugar: '§5, p. 5' };
const ENTERA: Cita = { recurso: POSTGRES, lugar: '«Reliability»' };

const piezas: readonly Pieza[] = [
  {
    id: 'registro',
    padre: null,
    nombre: 'El registro',
    ingles: 'write-ahead log',
    categoria: 'implementacion',
    queEs:
      'Un archivo al que solo se añade por el final. Aquí tiene 17 apuntes, y del 17 no ha llegado nada al disco.',
    porQue:
      'Cuenta todo lo que ha pasado en el orden en que ha pasado. Con él se puede arreglar cualquier página.',
    sinElla: 'Después de un corte habría que creerse lo que hubiera en las páginas.',
    detalle: [
      'Los apuntes que cambian una página son de su color. En amarillo van las confirmaciones, y en blanco, el punto de control.',
    ],
    termino: 'registro-de-escritura-anticipada',
    cita: REGLAS,
  },
  {
    id: 'registro/en-el-disco',
    padre: 'registro',
    nombre: 'La parte que ya está en el disco',
    categoria: 'implementacion',
    queEs: 'Los apuntes del 1 al 16. Sobreviven a un corte de luz.',
    porQue: 'Llegan en orden. Si está el 16, están también los quince de delante.',
    sinElla: 'No habría nada que leer al arrancar.',
    cita: REGLAS,
  },
  {
    id: 'registro/comienzo',
    padre: 'registro/en-el-disco',
    nombre: 'El comienzo del archivo',
    ingles: 'master record',
    categoria: 'implementacion',
    queEs: 'Un sitio fijo donde está escrito en qué apunte empieza el último punto de control. Aquí es el 5.',
    porQue: 'Es lo primero que se lee al arrancar, cuando todavía no se sabe nada.',
    sinElla: 'No se sabría dónde está el punto de control sin leer antes el registro entero.',
    cita: PUNTO,
  },
  {
    id: 'registro/apunte',
    padre: 'registro/en-el-disco',
    nombre: 'El apunte 14',
    categoria: 'implementacion',
    queEs: 'Dice que la transacción 2 ha cambiado el saldo de Caro, en la página 1, de 130 a 160.',
    porQue: 'Lleva el valor viejo para deshacerlo y el nuevo para rehacerlo.',
    detalle: [
      'Apunta también al 11, que es el anterior de la misma transacción. Así se puede deshacer entera sin leer los de las demás.',
    ],
    cita: APUNTE,
  },
  {
    id: 'registro/confirma',
    padre: 'registro/en-el-disco',
    nombre: 'El apunte 16',
    ingles: 'commit record',
    categoria: 'implementacion',
    queEs: 'La transacción 4 confirma.',
    porQue: 'En cuanto está en el disco se puede contestar al cliente, aunque su página siga en la memoria.',
    sinElla: 'Al volver de un corte, la transacción 4 se tomaría por una que se quedó a medias.',
    cita: REGLAS,
  },
  {
    id: 'registro/punto',
    padre: 'registro/en-el-disco',
    nombre: 'El punto de control',
    ingles: 'fuzzy checkpoint',
    categoria: 'implementacion',
    queEs:
      'Los apuntes del 5 al 9. Dicen que la transacción 2 estaba a medias y que las páginas 2 y 1 estaban sucias.',
    porQue: 'Al arrancar se empieza por aquí a averiguar cómo estaba todo, y no por el apunte 1.',
    sinElla: 'Habría que leer el registro desde que se creó la base de datos.',
    termino: 'punto-de-control-difuso',
    cita: PUNTO,
  },
  {
    id: 'registro/pendiente',
    padre: 'registro',
    nombre: 'El apunte 17, que no ha llegado',
    categoria: 'implementacion',
    queEs: 'La transacción 5 le quita un euro a Ana. Está solo en la memoria.',
    porQue: 'Nadie ha confirmado nada desde el 16, así que no hay prisa por escribirlo.',
    detalle: [
      'Si la luz se va ahora desaparece, y no pasa nada, porque la página que cambia tampoco ha salido.',
    ],
  },
  {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria',
    ingles: 'buffer pool',
    categoria: 'implementacion',
    queEs: 'Sitio para dos páginas. En este momento están la 1 y la 0.',
    porQue: 'Cambiar una página aquí es muchísimo más rápido que hacerlo en el disco.',
    sinElla: 'Cada cambio esperaría al disco dos veces, una para el registro y otra para la página.',
  },
  {
    id: 'memoria/pagina-1',
    padre: 'memoria',
    nombre: 'La página 1, sucia',
    ingles: 'dirty page',
    categoria: 'implementacion',
    queEs: 'Caro tiene 160 y Dani, 95. Lleva el LSN 15.',
    porQue:
      'Tiene dentro dos cambios que el disco no tiene, uno de alguien que ha confirmado y otro de alguien que no.',
    cita: PAGINA,
  },
  {
    id: 'memoria/pagina-0',
    padre: 'memoria',
    nombre: 'La página 0, sucia',
    categoria: 'implementacion',
    queEs: 'Ana tiene 69 y Bea, 120. Lleva el LSN 17.',
    porQue: 'Si hubiera que echarla ahora, antes tendría que llegar al disco el apunte 17.',
    cita: PAGINA,
  },
  {
    id: 'memoria/tablas',
    padre: 'memoria',
    nombre: 'Las dos tablas',
    categoria: 'implementacion',
    queEs:
      'Qué transacciones están a medias, con su último apunte, y desde qué apunte está sucia cada página.',
    porQue: 'Son lo que se copia en el punto de control y lo primero que se reconstruye al arrancar.',
    sinElla: 'No se sabría a quién deshacer ni desde dónde rehacer.',
    cita: TABLAS,
  },
  {
    id: 'compuerta',
    padre: null,
    nombre: 'La comprobación antes de escribir',
    categoria: 'implementacion',
    queEs: 'Compara el LSN de la página que va a salir con el del último apunte que está en el disco.',
    porQue: 'Es la primera regla. Si el de la página es mayor, primero se escribe el registro.',
    sinElla: 'Una página podría llegar con un cambio del que no hay ningún apunte, y no se podría deshacer.',
    termino: 'numero-de-secuencia-del-registro',
    cita: REGLAS,
  },
  {
    id: 'disco',
    padre: null,
    nombre: 'Las páginas en el disco',
    categoria: 'implementacion',
    queEs: 'Las tres páginas de la base de datos, cada una como estaba la última vez que se escribió.',
    detalle: ['Entre las seis cuentas suman 570 euros, y tendría que haber 605.'],
    porQue: 'Es donde viven los datos cuando no hay nadie trabajando con ellos.',
    sinElla: 'Habría que leer el registro entero para saber un saldo.',
  },
  {
    id: 'disco/pagina-0',
    padre: 'disco',
    nombre: 'La página 0, con LSN 11',
    categoria: 'observacion',
    queEs: 'Ana tiene 70 y Bea, 120.',
    porQue: 'Lo de Bea es de la transacción 2, que no ha confirmado. Salió cuando hizo falta el sitio.',
    termino: 'robar-y-forzar',
  },
  {
    id: 'disco/pagina-1',
    padre: 'disco',
    nombre: 'La página 1, con LSN 10',
    categoria: 'observacion',
    queEs: 'Caro tiene 130 y Dani, 90.',
    porQue: 'Le faltan el 14 y el 15. El 15 es de una transacción confirmada, y habrá que rehacerlo.',
  },
  {
    id: 'disco/pagina-2',
    padre: 'disco',
    nombre: 'La página 2, con LSN 12',
    categoria: 'observacion',
    queEs: 'Eva tiene 50 y Fran, 110.',
    porQue:
      'Lleva todo lo que se le ha hecho. A Eva le faltan los 50 euros de la transacción 2, que habrá que devolver.',
  },
];

const lamina: Lamina = {
  id: 'lam-registro-y-paginas',
  titulo: 'El registro, la memoria y el disco en el momento del corte',
  pregunta: '¿Dónde está cada cambio cuando se va la luz, y cómo se sabe cuáles le faltan a cada página?',
  piezas,
  relaciones: [
    {
      tipo: 'describe',
      desde: 'registro/apunte',
      hacia: 'memoria/pagina-1',
      explicacion: 'Cuenta un cambio que esta página ya lleva dentro, porque su LSN es mayor.',
    },
    {
      tipo: 'describe',
      desde: 'registro/pendiente',
      hacia: 'memoria/pagina-0',
      explicacion: 'Es el último cambio de esta página, y por eso su LSN es 17.',
    },
    {
      tipo: 'precede',
      desde: 'registro/en-el-disco',
      hacia: 'registro/pendiente',
      explicacion: 'Se escriben en orden. El 17 llegará después que el 16 o no llegará.',
    },
    {
      tipo: 'protege',
      desde: 'registro/confirma',
      hacia: 'memoria/pagina-1',
      explicacion: 'El ingreso de Dani solo está en la memoria, y con este apunte ya no se puede perder.',
    },
    {
      tipo: 'describe',
      desde: 'registro/comienzo',
      hacia: 'registro/punto',
      explicacion: 'Dice en qué apunte empieza el último que se terminó de hacer.',
    },
    {
      tipo: 'copia',
      desde: 'registro/punto',
      hacia: 'memoria/tablas',
      explicacion: 'Guarda cómo estaban las dos tablas cuando se hizo.',
    },
    {
      tipo: 'describe',
      desde: 'memoria/tablas',
      hacia: 'memoria/pagina-1',
      explicacion: 'Dice que esta página está sucia, y desde qué apunte.',
    },
    {
      tipo: 'controla',
      desde: 'compuerta',
      hacia: 'disco',
      explicacion: 'Ninguna página llega al disco sin pasar por esta comparación.',
    },
    {
      tipo: 'necesita',
      desde: 'compuerta',
      hacia: 'registro/en-el-disco',
      explicacion: 'Tiene que saber hasta qué apunte ha llegado.',
    },
    {
      tipo: 'copia',
      desde: 'disco/pagina-0',
      hacia: 'memoria/pagina-0',
      explicacion: 'Es como estaba antes del apunte 17.',
    },
    {
      tipo: 'copia',
      desde: 'disco/pagina-1',
      hacia: 'memoria/pagina-1',
      explicacion: 'Es como estaba antes de los apuntes 14 y 15.',
    },
    {
      tipo: 'necesita',
      desde: 'disco/pagina-1',
      hacia: 'registro/en-el-disco',
      explicacion: 'De ahí saldrán los dos cambios que le faltan.',
    },
    {
      tipo: 'necesita',
      desde: 'disco/pagina-2',
      hacia: 'registro/en-el-disco',
      explicacion: 'De ahí saldrá cuánto tenía Eva antes.',
    },
  ],
  recorridos: [
    {
      id: 'un-cambio',
      titulo: 'Quitarle un euro a Ana',
      pasos: [
        { pieza: 'memoria/pagina-0', texto: 'La página 0 acaba de subir del disco. Ana tiene 70.' },
        {
          pieza: 'registro/pendiente',
          texto: 'Antes de tocarla se escribe el apunte 17, con los 70 de ahora y los 69 que va a tener.',
        },
        {
          pieza: 'memoria/pagina-0',
          texto: 'Después se cambia el saldo, y en la página queda anotado el número del apunte.',
        },
        {
          pieza: 'memoria/tablas',
          texto: 'La transacción 5 está a medias desde ahora, y la página 0 está sucia desde el 17.',
        },
      ],
    },
    {
      id: 'cobrar-de-una-promesa',
      titulo: 'Los 5 euros de Dani',
      pasos: [
        { pieza: 'memoria/pagina-1', texto: 'El ingreso se hace en la memoria. Dani tiene 95.' },
        {
          pieza: 'registro/confirma',
          texto: 'Se apunta que la transacción 4 confirma, se espera al disco y se le contesta.',
        },
        {
          pieza: 'disco/pagina-1',
          texto: 'Un rato después se va la luz. La página no ha llegado a salir, y aquí Dani tiene 90.',
        },
        {
          pieza: 'registro/en-el-disco',
          texto: 'El LSN de la página es 10, y hay dos apuntes suyos mayores. Se rehacen el 14 y el 15.',
        },
      ],
    },
    {
      id: 'confirmar-juntas',
      titulo: 'Dos confirman y el disco escribe una vez',
      pasos: [
        {
          pieza: 'registro/confirma',
          texto: 'La 4 apunta que confirma. El disco está ocupado y le toca esperar.',
        },
        {
          pieza: 'registro/pendiente',
          texto:
            'Mientras espera, la 5 quita su euro y confirma también. Ya son cinco los apuntes sin llegar.',
        },
        {
          pieza: 'registro/confirma',
          texto: 'Cuando el disco queda libre bajan los cinco de una vez, y se contesta a las dos.',
        },
      ],
    },
    {
      id: 'sale-sin-esperar',
      titulo: 'Echar la página 2, que no tiene que esperar',
      pasos: [
        {
          pieza: 'memoria',
          texto: 'Hace falta la página 0 y no hay sitio. La que lleva más tiempo sin usarse es la 2.',
        },
        {
          pieza: 'compuerta',
          texto: 'Su LSN es 12, y el registro del disco llega hasta el 16. Puede salir.',
        },
        { pieza: 'disco/pagina-2', texto: 'Baja y ocupa el sitio de su copia vieja.' },
        {
          pieza: 'memoria/pagina-0',
          texto: 'En el hueco se pone una copia de la 0. No tiene ningún cambio, y no está en las tablas.',
        },
      ],
    },
    {
      id: 'echar-una-pagina',
      titulo: 'Echar la página 0 ahora mismo',
      pasos: [
        { pieza: 'memoria/pagina-0', texto: 'Hace falta su sitio. Está sucia y lleva el LSN 17.' },
        {
          pieza: 'compuerta',
          texto: 'En el disco solo hay registro hasta el 16, así que todavía no puede salir.',
        },
        { pieza: 'registro/pendiente', texto: 'Se escribe el apunte 17 y se espera.' },
        {
          pieza: 'disco/pagina-0',
          texto: 'Ahora sí. Ana pasa a tener 69 en el disco sin que nadie lo haya confirmado.',
        },
      ],
    },
    {
      id: 'sin-mirar',
      titulo: 'Echar la página 0 sin mirar el registro',
      pasos: [
        {
          pieza: 'memoria/pagina-0',
          texto: 'Hace falta su sitio, y esta vez no se compara nada antes de sacarla.',
        },
        {
          pieza: 'disco/pagina-0',
          texto: 'La página ya está en el disco, y el apunte 17 sigue en la memoria.',
        },
        {
          pieza: 'registro/en-el-disco',
          texto: 'Se va la luz. El registro acaba en el 16, y en él no pone que a Ana le quitaran nada.',
        },
        {
          pieza: 'memoria/pagina-0',
          texto: 'Se arregla todo lo que está apuntado. A Ana le falta un euro, y ya nadie lo puede saber.',
        },
      ],
    },
    {
      id: 'hacer-el-punto',
      titulo: 'Hacer el punto de control',
      pasos: [
        {
          pieza: 'memoria/tablas',
          texto: 'La transacción 1 acaba de confirmar. La 2 está a medias y hay dos páginas sucias.',
        },
        {
          pieza: 'registro/punto',
          texto: 'Las dos tablas se copian en el registro. Ninguna página se mueve de donde está.',
        },
        { pieza: 'registro/punto', texto: 'Se espera a que los cinco apuntes estén en el disco.' },
        {
          pieza: 'registro/comienzo',
          texto: 'Solo entonces se escribe en el comienzo del archivo que el punto está en el 5.',
        },
      ],
    },
    {
      id: 'punto-a-medias',
      titulo: 'Un corte mientras se hace el punto de control',
      pasos: [
        {
          pieza: 'registro/punto',
          texto: 'De los cinco apuntes han llegado tres. Falta el que diría que está entero.',
        },
        {
          pieza: 'registro/comienzo',
          texto: 'Aquí todavía pone que no hay ninguno, así que se lee desde el 1 y las tablas salen igual.',
        },
      ],
    },
    {
      id: 'quitar-lo-que-sobra',
      titulo: 'Los 50 euros de Eva',
      pasos: [
        { pieza: 'disco/pagina-2', texto: 'Eva tiene 50. Se los había quitado la transacción 2.' },
        {
          pieza: 'registro/punto',
          texto:
            'El punto de control dice que la 2 estaba a medias, y después no hay ningún apunte en que confirme.',
        },
        {
          pieza: 'registro/apunte',
          texto:
            'Se rehace lo que falta y se empieza a deshacer por su último apunte, el 14. Detrás van el 11 y el 2.',
        },
        {
          pieza: 'registro/apunte',
          texto:
            'Quitar un cambio también se apunta. El 17 cuenta que se deshace el 14 y que después toca el 11.',
        },
        { pieza: 'memoria/pagina-1', texto: 'Caro vuelve a tener 130, y la página se queda con el 17.' },
        {
          pieza: 'memoria',
          texto: 'Con el 18 se deshace el 11 y con el 19, el 2. Bea tiene 100, y Eva ha recuperado lo suyo.',
        },
      ],
    },
    {
      id: 'otro-corte',
      titulo: 'La luz se va otra vez mientras se arregla',
      pasos: [
        {
          pieza: 'registro/apunte',
          texto: 'Se habían deshecho el 14 y el 11. El 17 y el 18, que lo cuentan, ya están en el disco.',
        },
        {
          pieza: 'memoria/tablas',
          texto: 'Al leer otra vez el registro, el último apunte de la 2 es el 18.',
        },
        {
          pieza: 'registro/apunte',
          texto: 'El 18 lleva escrito que después toca el 2. El 14 y el 11 no se deshacen de nuevo.',
        },
        { pieza: 'memoria', texto: 'Se deshace el 2 con el 19, y Eva recupera sus 50 euros.' },
      ],
    },
    {
      id: 'apunte-a-medias',
      titulo: 'El apunte 17 llega a medias',
      pasos: [
        {
          pieza: 'registro/pendiente',
          texto: 'Estaba bajando cuando se ha ido la luz. De sus 48 bytes ha llegado la mitad.',
        },
        {
          pieza: 'compuerta',
          texto:
            'Al arrancar se comprueba la suma de cada uno. La del 17 no cuadra, y el registro acaba en el 16.',
        },
        {
          pieza: 'registro/apunte',
          texto: 'Su sitio queda libre. Lo primero que hay que apuntar, que se deshace el 14, es otro 17.',
        },
      ],
    },
    {
      id: 'pagina-a-medias',
      titulo: 'La página 0 llega a medias',
      pasos: [
        {
          pieza: 'disco/pagina-0',
          texto:
            'Estaba bajando cuando se ha ido la luz. Ha llegado su número, y los saldos son los de antes.',
        },
        {
          pieza: 'registro/pendiente',
          texto: 'Le quitaba un euro a Ana. Como la página lleva un 17, parece que ya está hecho.',
        },
        {
          pieza: 'memoria/pagina-0',
          texto:
            'La 5 no confirmó. Para deshacer el 17 se suma el euro que quitaba, y no lo había quitado nadie. Ana tiene 71.',
        },
      ],
    },
  ],
  omite: [
    'La memoria de una base de datos de verdad tiene miles o millones de páginas, y las que no están sucias son casi todas.',
    'Los demás campos de cada apunte. En el bloque solo caben su número y de qué transacción es.',
    'El apunte 20, que dice que ya está deshecho todo lo de la transacción 2.',
  ],
  fuentes: [REGLAS, IDEA, PASADAS, APUNTE, PAGINA, TABLAS, PUNTO, GRUPO, ENTERA],
};

export default lamina;
