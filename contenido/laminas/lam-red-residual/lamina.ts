import type { Lamina } from '#dominio/anatomia/lamina.ts';

const mit = (lugar: string) => ({ recurso: 'mit-6046j-2015-lec13', lugar });
const dpv = (lugar: string) => ({ recurso: 'dpv-2006-ch07', lugar });
const erickson = (lugar: string) => ({ recurso: 'erickson-algorithms-2019', lugar });

const CABE_MAS = ['presa-canal', 'arco-dique', 'canal-dique', 'balsa-dique', 'balsa-villa'];
const LLEVA_ALGO = [
  'presa-arco',
  'presa-canal',
  'arco-dique',
  'arco-balsa',
  'canal-dique',
  'dique-villa',
  'balsa-villa',
];

const lamina: Lamina = {
  id: 'lam-red-residual',
  titulo: 'Lo que lleva y lo que queda',
  pregunta: '¿Cómo se sabe que por esta red no cabe ni un litro más?',
  omite: [
    'El agua no se ve correr. Un caño oscuro lleva un litro por segundo y uno claro va vacío.',
    'Los nudos están más bajos cuanto más cerca de la villa, para que se vea hacia dónde va el agua. En una red de flujo la altura no cuenta, y un tubo va hacia donde se diga.',
    'Las flechas de la red residual en las que no cabe nada no se dibujan.',
  ],
  fuentes: [mit('transparencias 3 a 16'), dpv('pp. 211 a 215'), erickson('pp. 327 a 335')],
  piezas: [
    {
      id: 'red',
      padre: null,
      nombre: 'La red, con el agua que lleva',
      ingles: 'flow network',
      categoria: 'implementacion',
      queEs: 'Seis nudos y ocho tubos. En cada tubo pone cuántos litros por segundo lleva y cuántos caben.',
      porQue: 'De la presa salen 6 litros por segundo y a la villa llegan los 6.',
      termino: 'flujo-maximo',
      cita: mit('transparencia 3'),
    },
    {
      id: 'red/presa',
      padre: 'red',
      nombre: 'Presa',
      ingles: 'source',
      categoria: 'implementacion',
      queEs: 'El nudo del que sale toda el agua.',
      porQue: 'Lo que sale de aquí es lo que vale el reparto, y desde aquí se busca por dónde mandar más.',
      cita: mit('transparencia 3'),
    },
    {
      id: 'red/arco',
      padre: 'red',
      nombre: 'Arco',
      categoria: 'implementacion',
      queEs: 'Le entran 4 litros por segundo y le salen 4, 1 hacia Dique y 3 hacia Balsa.',
      porQue: 'Puede mandar el agua por dos sitios, y de cómo la reparta depende cuánta llegue.',
    },
    {
      id: 'red/canal',
      padre: 'red',
      nombre: 'Canal',
      categoria: 'implementacion',
      queEs: 'Le entran 2 litros por segundo y le salen 2.',
      porQue: 'Es la otra salida de la presa.',
    },
    {
      id: 'red/balsa',
      padre: 'red',
      nombre: 'Balsa',
      categoria: 'implementacion',
      queEs: 'Le entran 3 litros por segundo y le salen 3, todos hacia la villa.',
      porQue: 'Por aquí puede llegar agua a la villa sin pasar por Dique.',
    },
    {
      id: 'red/dique',
      padre: 'red',
      nombre: 'Dique',
      categoria: 'implementacion',
      queEs: 'Llegan tres tubos y sale uno solo.',
      porQue: 'Por los que llegan caben 9 litros, y por el que sale, 3.',
    },
    {
      id: 'red/villa',
      padre: 'red',
      nombre: 'Villa',
      ingles: 'sink',
      categoria: 'implementacion',
      queEs: 'El nudo al que tiene que llegar el agua.',
      porQue: 'Llega lo mismo que ha salido de la presa, porque por el camino no se queda nada.',
      cita: mit('transparencia 3'),
    },
    {
      id: 'red/presa-arco',
      padre: 'red',
      nombre: 'De Presa a Arco',
      categoria: 'implementacion',
      queEs: 'Lleva 4 de 4.',
      porQue: 'Va lleno, y aun así no es el que impide que llegue más agua.',
    },
    {
      id: 'red/presa-canal',
      padre: 'red',
      nombre: 'De Presa a Canal',
      categoria: 'implementacion',
      queEs: 'Lleva 2 de 3.',
      porQue: 'Es el único por el que podría salir algo más de la presa.',
    },
    {
      id: 'red/arco-dique',
      padre: 'red',
      nombre: 'De Arco a Dique',
      categoria: 'implementacion',
      queEs: 'Lleva 1 de 4.',
      porQue: 'Llevaba 3, y se le han quitado 2 para que cupieran los de Canal.',
    },
    {
      id: 'red/arco-balsa',
      padre: 'red',
      nombre: 'De Arco a Balsa',
      categoria: 'implementacion',
      queEs: 'Lleva 3 de 3.',
      porQue: 'Es uno de los dos que van del lado de la presa al de la villa.',
    },
    {
      id: 'red/canal-dique',
      padre: 'red',
      nombre: 'De Canal a Dique',
      categoria: 'implementacion',
      queEs: 'Lleva 2 de 3.',
      porQue: 'Es lo único que sale de Canal.',
      sinElla: 'El agua que va por Canal se quedaría sin salida, y a la villa llegarían 4 litros.',
    },
    {
      id: 'red/balsa-dique',
      padre: 'red',
      nombre: 'De Balsa a Dique',
      categoria: 'implementacion',
      queEs: 'Lleva 0 de 2.',
      porQue: 'Lo que fuera por aquí volvería al lado de la presa.',
    },
    {
      id: 'red/dique-villa',
      padre: 'red',
      nombre: 'De Dique a la villa',
      categoria: 'implementacion',
      queEs: 'Lleva 3 de 3.',
      porQue: 'Es el otro de los dos que van del lado de la presa al de la villa.',
    },
    {
      id: 'red/balsa-villa',
      padre: 'red',
      nombre: 'De Balsa a la villa',
      categoria: 'implementacion',
      queEs: 'Lleva 3 de 4.',
      porQue: 'Cabe un litro más, pero a Balsa no puede llegar.',
    },
    {
      id: 'residual',
      padre: null,
      nombre: 'La red residual',
      ingles: 'residual network',
      categoria: 'implementacion',
      queEs:
        'Los mismos nudos con otras flechas. Unas dicen cuánto cabe todavía en cada tubo, y las otras, cuánto se le puede quitar.',
      porQue:
        'Un camino por estas flechas es una manera de mandar más agua, aunque para eso haya que cambiar por dónde va la que ya pasa.',
      termino: 'red-residual',
      cita: dpv('p. 214'),
    },
    {
      id: 'residual/cabe',
      padre: 'residual',
      nombre: 'Lo que todavía cabe',
      categoria: 'implementacion',
      queEs: 'Una flecha que va hacia donde va el agua, por encima de los caños vacíos.',
      porQue: 'Dice cuántos litros más se pueden mandar por ese tubo.',
      cita: mit('transparencia 14'),
    },
    {
      id: 'residual/quitar',
      padre: 'residual',
      nombre: 'Lo que se puede quitar',
      categoria: 'implementacion',
      queEs: 'Una flecha en contra del agua, por encima de los caños llenos.',
      porQue: 'Deja corregir un camino mal elegido sin empezar otra vez.',
      sinElla: 'Con los dos primeros caminos se quedaría todo en 4 litros.',
      cita: dpv('pp. 213 y 214'),
    },
    {
      id: 'corte',
      padre: null,
      nombre: 'El corte',
      ingles: 'cut',
      categoria: 'implementacion',
      queEs: 'Una manera de partir los nudos en dos grupos, con la presa en uno y la villa en el otro.',
      porQue:
        'Toda el agua que llega a la villa tiene que cruzarlo, así que no llega más de lo que cabe por él.',
      termino: 'corte-minimo',
      cita: mit('transparencias 10 a 13'),
    },
    {
      id: 'corte/presa',
      padre: 'corte',
      nombre: 'El lado de la presa',
      categoria: 'implementacion',
      queEs: 'Presa, Canal, Dique y Arco.',
      porQue: 'Son los nudos a los que se llega desde la presa por la red residual.',
      cita: dpv('p. 215'),
    },
    {
      id: 'corte/villa',
      padre: 'corte',
      nombre: 'El lado de la villa',
      categoria: 'implementacion',
      queEs: 'Balsa y la villa.',
      porQue: 'A ellos ya no se llega, y por eso no hay ningún camino más.',
      cita: dpv('p. 215'),
    },
  ],
  relaciones: [
    ...CABE_MAS.map((tubo) => ({
      tipo: 'traduce' as const,
      desde: `red/${tubo}`,
      hacia: 'residual/cabe',
      explicacion: 'Una flecha por los caños que van vacíos.',
    })),
    ...LLEVA_ALGO.map((tubo) => ({
      tipo: 'traduce' as const,
      desde: `red/${tubo}`,
      hacia: 'residual/quitar',
      explicacion: 'Una flecha al revés por los que van llenos.',
    })),
    ...['presa', 'canal', 'dique', 'arco'].map((nudo) => ({
      tipo: 'posee' as const,
      desde: 'corte/presa',
      hacia: `red/${nudo}`,
      explicacion: 'Todavía se llega a él.',
    })),
    ...['balsa', 'villa'].map((nudo) => ({
      tipo: 'posee' as const,
      desde: 'corte/villa',
      hacia: `red/${nudo}`,
      explicacion: 'Ya no se llega a él.',
    })),
    {
      tipo: 'describe',
      desde: 'corte',
      hacia: 'red/arco-balsa',
      explicacion: 'Lo cruza hacia la villa, y va lleno.',
    },
    {
      tipo: 'describe',
      desde: 'corte',
      hacia: 'red/dique-villa',
      explicacion: 'Lo cruza hacia la villa, y va lleno.',
    },
    {
      tipo: 'describe',
      desde: 'corte',
      hacia: 'red/balsa-dique',
      explicacion: 'Lo cruza al revés, y va vacío.',
    },
  ],
  recorridos: [
    {
      id: 'desde-cero',
      titulo: 'De cero a seis litros',
      pasos: [
        {
          pieza: 'red',
          texto: 'Los tubos están vacíos. Por todos cabe algo, y no hay nada que quitar.',
        },
        {
          pieza: 'red/dique-villa',
          texto:
            'El primer camino baja por Arco y por Dique. Lleva 3 litros, porque en el último tubo no caben más.',
        },
        {
          pieza: 'red/arco-balsa',
          texto: 'De la presa a Arco cabía otro litro. Se va por Balsa, y ya llegan 4.',
        },
        {
          pieza: 'red/villa',
          texto:
            'El tercero trae 2 litros por Canal. Para que quepan en Dique, 2 de los de Arco se pasan a Balsa. Llegan 6.',
        },
      ],
    },
    {
      id: 'solo-hacia-delante',
      titulo: 'Si no se pudiera quitar agua',
      pasos: [
        {
          pieza: 'red/villa',
          texto: 'Ya han ido dos caminos, y llegan 4 litros. Aquí están solo las flechas de lo que cabe.',
        },
        {
          pieza: 'red/dique',
          texto:
            'De la presa se llega a Canal, y de Canal a Dique. El único tubo que sale de Dique va lleno, así que ahí se acaba.',
        },
        {
          pieza: 'residual/quitar',
          texto:
            'Con las flechas de lo que se puede quitar, de Dique se vuelve a Arco, y desde ahí se llega a Balsa y a la villa.',
        },
      ],
    },
    {
      id: 'dos-que-cambian-de-sitio',
      titulo: 'Dos litros que cambian de sitio',
      pasos: [
        {
          pieza: 'red/dique',
          texto: 'Bajan 2 litros más por Canal. A Dique le entran 5 y solo pueden salir 3.',
        },
        {
          pieza: 'red/arco',
          texto:
            'Se le quitan 2 al tubo que viene de Arco. En Dique ya sale lo que entra, y ahora los 2 le sobran a Arco.',
        },
        {
          pieza: 'red/balsa',
          texto: 'Arco los manda a Balsa, que tiene sitio. Le entran 3 y sale 1.',
        },
        {
          pieza: 'red/villa',
          texto: 'Balsa los pasa a la villa. En todos los nudos sale lo que entra, y llegan 6.',
        },
      ],
    },
    {
      id: 'hasta-donde',
      titulo: 'Hasta dónde se llega',
      pasos: [
        {
          pieza: 'red/presa',
          texto:
            'Con los seis litros en marcha se busca otro camino. El tubo de Arco va lleno, y por ahí no se puede salir.',
        },
        {
          pieza: 'red/canal',
          texto: 'Por el de Canal cabe un litro más.',
        },
        {
          pieza: 'red/dique',
          texto: 'De Canal a Dique cabe otro. De Dique a la villa no cabe nada.',
        },
        {
          pieza: 'red/arco',
          texto:
            'De Arco a Dique baja un litro que se podría quitar, y por esa flecha se llega a Arco. El tubo de Arco a Balsa va lleno.',
        },
        {
          pieza: 'corte',
          texto:
            'No se llega a ningún nudo más. De estos cuatro a los otros dos solo van dos tubos, y los dos están llenos.',
        },
      ],
    },
    {
      id: 'por-que-basta',
      titulo: 'Por qué no pueden llegar siete',
      pasos: [
        {
          pieza: 'red/arco-balsa',
          texto:
            'Toda el agua de la villa tiene que pasar de un lado al otro. Por aquí cruzan 3 litros, que son los que caben.',
        },
        {
          pieza: 'red/dique-villa',
          texto: 'Por aquí cruzan otros 3, y tampoco cabe ninguno más.',
        },
        {
          pieza: 'red/balsa-dique',
          texto: 'Este va hacia atrás. Si llevara algo habría que restarlo, y va vacío.',
        },
        {
          pieza: 'corte',
          texto: 'Cruzan 6 y caben 6. Para que llegaran 7 tendría que pasar uno por donde no cabe.',
        },
      ],
    },
    {
      id: 'otros-cortes',
      titulo: 'Partir la red por otro sitio',
      pasos: [
        {
          pieza: 'corte',
          texto: 'Con la presa sola a un lado, cruzan sus dos tubos. Caben 4 y 3, que son 7.',
        },
        {
          pieza: 'corte',
          texto: 'Con la presa y Arco cruzan tres, y caben 3, 4 y 3. Son 10.',
        },
        {
          pieza: 'corte',
          texto:
            'Con la presa, Canal y Dique caben 4 y 3. Los otros dos tubos que pisa la cuerda vienen hacia este lado, y no cuentan.',
        },
        {
          pieza: 'corte',
          texto: 'Con todos menos la villa caben 3 y 4, y son otra vez 7.',
        },
        {
          pieza: 'corte',
          texto: 'Hay 16 maneras de partir estos seis nudos. La que menos deja pasar es esta, con 6.',
        },
      ],
    },
    {
      id: 'todos-llenos',
      titulo: 'Todos los tubos llenos',
      pasos: [
        {
          pieza: 'red/arco',
          texto: 'Se llena el tubo de Arco a Dique. A Arco le entran 4 litros y tendrían que salirle 7.',
        },
        {
          pieza: 'red/dique',
          texto: 'Se llenan los demás. A Dique le entran 9 litros, y por el tubo que sale solo caben 3.',
        },
        {
          pieza: 'red',
          texto: 'En este reparto hay tubos a medias, y en cada nudo de en medio sale lo mismo que entra.',
        },
      ],
    },
    {
      id: 'otro-reparto',
      titulo: 'Los mismos seis por otros tubos',
      pasos: [
        {
          pieza: 'red',
          texto:
            'Por Canal bajan 3, y Arco le manda a Balsa todo lo que le llega. En la villa son otra vez 6.',
        },
        {
          pieza: 'corte',
          texto:
            'Se busca otro camino y se llega a los mismos cuatro nudos. Los dos tubos que salen de ellos van llenos, igual que antes.',
        },
      ],
    },
    {
      id: 'uno-que-vuelve',
      titulo: 'Un litro que vuelve',
      pasos: [
        {
          pieza: 'red/balsa-dique',
          texto:
            'Uno de los litros que han cruzado a Balsa vuelve a Dique. Cruzan 3 y 3, se descuenta 1 y llegan 5.',
        },
        {
          pieza: 'residual/quitar',
          texto: 'Ese litro se puede quitar, y eso abre un camino de Dique a Balsa y de Balsa a la villa.',
        },
        {
          pieza: 'red/villa',
          texto: 'Con ese tubo vacío no hay nada que descontar, y llegan 6.',
        },
      ],
    },
    {
      id: 'ensanchar-en-balde',
      titulo: 'Ensanchar el de Presa a Arco',
      pasos: [
        {
          pieza: 'red/presa-arco',
          texto: 'Iba lleno, y ahora caben 6. Podrían salir 2 litros más hacia Arco.',
        },
        {
          pieza: 'corte',
          texto:
            'Desde Arco no se pueden mandar a ningún sitio nuevo. Los dos tubos que cruzan siguen llenos, y llegan 6.',
        },
      ],
    },
    {
      id: 'ensanchar-el-que-toca',
      titulo: 'Ensanchar el de Dique a la villa',
      pasos: [
        {
          pieza: 'red/dique-villa',
          texto: 'Ahora caben 4, y el camino que antes se paraba en Dique llega hasta la villa.',
        },
        {
          pieza: 'red/villa',
          texto: 'Baja un litro más por Canal y por Dique. Llegan 7.',
        },
        {
          pieza: 'corte',
          texto:
            'Con sitio para 5 siguen llegando 7. Los dos tubos que salen de la presa van llenos, y ahora es ahí donde menos cabe.',
        },
      ],
    },
    {
      id: 'dejarla-sin-agua',
      titulo: 'Dejar a la villa sin agua',
      pasos: [
        {
          pieza: 'red/dique-villa',
          texto: 'Se rompe el de Dique a la villa. Quedan los 3 litros que van por Balsa.',
        },
        {
          pieza: 'red/arco-balsa',
          texto: 'Se rompe también el de Arco a Balsa, y no llega nada. Entre los dos llevaban 6.',
        },
        {
          pieza: 'red/presa',
          texto:
            'Rompiendo los dos que salen de la presa tampoco llega nada. Entre esos caben 7, uno más que entre los otros.',
        },
      ],
    },
    {
      id: 'sin-canal',
      titulo: 'Sin el tubo de Canal a Dique',
      pasos: [
        {
          pieza: 'red/canal-dique',
          texto: 'Los 2 litros que bajaban por Canal no tienen por dónde seguir. Quedan los 4 de Arco.',
        },
        {
          pieza: 'corte',
          texto:
            'Desde la presa solo se llega a Canal, y ahí se acaba. El tubo que cruza es el de Presa a Arco, y va lleno con 4.',
        },
      ],
    },
  ],
};

export default lamina;
