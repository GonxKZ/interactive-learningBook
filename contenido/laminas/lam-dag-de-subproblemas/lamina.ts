import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const DPV = 'dpv-2006-ch06';
const TABLA: Cita = { recurso: DPV, lugar: '§6.3, pp. 7-8' };
const DAG: Cita = { recurso: DPV, lugar: '«The underlying dag» y figura 6.5, p. 9' };
const MEMORIA: Cita = { recurso: DPV, lugar: '«On time and memory», p. 22' };
const ERICKSON = 'erickson-algorithms-2019';
const EDICION: Cita = { recurso: ERICKSON, lugar: '§3.7, pp. 111-116' };

const piezas: readonly Pieza[] = [
  {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla',
    categoria: 'ilustracion',
    queEs:
      'Una casilla por cada pareja de principios, uno de «maceta» y otro de «carpeta». Son 7 filas por 8 columnas.',
    porQue: 'Para saber la distancia entre las dos palabras enteras bastan esas 56 respuestas.',
    cita: TABLA,
  },
  {
    id: 'tabla/salida',
    padre: 'tabla',
    nombre: 'La salida',
    categoria: 'ilustracion',
    queEs: 'Ninguna letra de una palabra y ninguna de la otra. La distancia es 0.',
    porQue: 'Es la única casilla que no necesita a nadie.',
    sinElla: 'No habría por dónde empezar a rellenar.',
    cita: TABLA,
  },
  {
    id: 'tabla/arriba',
    padre: 'tabla',
    nombre: 'La fila de arriba',
    categoria: 'ilustracion',
    queEs:
      'De no tener nada a tener las primeras letras de «carpeta». Hay que ponerlas todas, y van de 1 a 7.',
    porQue: 'A cada una solo se llega desde la de su izquierda.',
    cita: TABLA,
  },
  {
    id: 'tabla/izquierda',
    padre: 'tabla',
    nombre: 'La columna de la izquierda',
    categoria: 'ilustracion',
    queEs: 'De las primeras letras de «maceta» a no tener nada. Hay que quitarlas todas, y van de 1 a 6.',
    porQue: 'A cada una solo se llega desde la de encima.',
    cita: TABLA,
  },
  {
    id: 'tabla/dentro',
    padre: 'tabla',
    nombre: 'Las de dentro',
    categoria: 'ilustracion',
    queEs:
      'Las que toman alguna letra de cada palabra. Cada una compara dos letras y lee las tres casillas que tiene encima, a la izquierda y en diagonal.',
    porQue: 'Son 42 y todas se calculan igual, así que el programa son dos bucles y una cuenta.',
    cita: TABLA,
  },
  {
    id: 'tabla/casilla',
    padre: 'tabla',
    nombre: 'La de «mac» y «carp»',
    categoria: 'ilustracion',
    queEs: 'Una de las de dentro, para mirarla de cerca. Vale 3.',
    porQue: 'Es la más corta de las tres maneras de llegar. En esta empatan dos.',
    termino: 'distancia-de-edicion',
    cita: DAG,
  },
  {
    id: 'flechas',
    padre: null,
    nombre: 'Las flechas',
    categoria: 'ilustracion',
    queEs: 'Cada una va de una casilla que hay que saber antes a la que la necesita.',
    porQue:
      'Con ellas la tabla es un mapa de calles de un solo sentido, y la distancia es el camino más corto de una esquina a la otra.',
    cita: DAG,
  },
  {
    id: 'flechas/abajo',
    padre: 'flechas',
    nombre: 'Hacia abajo',
    ingles: 'deletion',
    categoria: 'ilustracion',
    queEs: 'Quitar una letra de «maceta». Cuesta 1.',
    porQue: 'Se avanza en la primera palabra y no en la segunda.',
    cita: DAG,
  },
  {
    id: 'flechas/derecha',
    padre: 'flechas',
    nombre: 'Hacia la derecha',
    ingles: 'insertion',
    categoria: 'ilustracion',
    queEs: 'Poner una letra de «carpeta». Cuesta 1.',
    porQue: 'Se avanza en la segunda palabra y no en la primera.',
    cita: DAG,
  },
  {
    id: 'flechas/diagonal',
    padre: 'flechas',
    nombre: 'En diagonal, cambiando',
    ingles: 'substitution',
    categoria: 'ilustracion',
    queEs: 'Cambiar una letra por otra. Cuesta 1.',
    porQue: 'Se avanza en las dos a la vez.',
    cita: DAG,
  },
  {
    id: 'flechas/gratis',
    padre: 'flechas',
    nombre: 'En diagonal, sin tocar nada',
    ingles: 'match',
    categoria: 'ilustracion',
    queEs: 'Las dos letras son la misma. Cuesta 0.',
    porQue:
      'Son los atajos del mapa. A una casilla que tiene uno delante nunca le sale peor venir por él que por los lados.',
    sinElla: 'La distancia entre dos palabras iguales no sería 0.',
    cita: DAG,
  },
  {
    id: 'camino',
    padre: null,
    nombre: 'El camino',
    categoria: 'ilustracion',
    queEs:
      'Las casillas por las que se pasa cambiando la eme por una ce, poniendo una erre y cambiando la ce por una pe.',
    porQue: 'La tabla da el número, y el camino dice qué hay que hacer.',
    cita: DAG,
  },
  {
    id: 'camino/palabra',
    padre: 'camino',
    nombre: 'La palabra a medias',
    categoria: 'ilustracion',
    queEs:
      'Lo que hay escrito cuando la ficha está en una casilla, el principio de «carpeta» ya puesto y el final de «maceta» sin tocar.',
    porQue: 'Cada flecha del camino es un cambio en esta palabra.',
    cita: { recurso: ERICKSON, lugar: '§3.7, p. 111' },
  },
  {
    id: 'camino/llegada',
    padre: 'camino',
    nombre: 'La llegada',
    categoria: 'ilustracion',
    queEs: 'La casilla de las dos palabras enteras. Vale 3.',
    porQue: 'Es la pregunta del principio, y la última que se contesta.',
    cita: TABLA,
  },
];

const lamina: Lamina = {
  id: 'lam-dag-de-subproblemas',
  titulo: 'La distancia entre dos palabras, dibujada como un mapa',
  pregunta: '¿Por qué calcular una distancia de edición es buscar el camino más corto?',
  piezas,
  relaciones: [
    {
      tipo: 'precede',
      desde: 'tabla/salida',
      hacia: 'tabla/arriba',
      explicacion: 'Desde aquí se va poniendo una letra detrás de otra.',
    },
    {
      tipo: 'precede',
      desde: 'tabla/salida',
      hacia: 'tabla/izquierda',
      explicacion: 'O quitándolas.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas',
      hacia: 'tabla/dentro',
      explicacion: 'A cada una le llegan tres, y se escribe lo que sale por la que menos suma.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/abajo',
      hacia: 'tabla/casilla',
      explicacion: 'Desde «ma» y «carp», que vale 3, quitando la ce. Serían 4.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/derecha',
      hacia: 'tabla/casilla',
      explicacion: 'Desde «mac» y «car», que vale 2, poniendo una pe. Son 3.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/diagonal',
      hacia: 'tabla/casilla',
      explicacion: 'Desde «ma» y «car», que vale 2, cambiando la ce por una pe. También son 3.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/gratis',
      hacia: 'camino',
      explicacion: 'Las cuatro letras que coinciden, la primera «a» y «eta», no suman nada.',
    },
    {
      tipo: 'controla',
      desde: 'flechas',
      hacia: 'camino/palabra',
      explicacion: 'Andar una flecha es quitarle una letra, ponérsela, cambiársela o dejarla como está.',
    },
    {
      tipo: 'precede',
      desde: 'tabla/casilla',
      hacia: 'camino/llegada',
      explicacion: 'Las tres letras que faltan son iguales en las dos palabras, y se llega sin pagar más.',
    },
  ],
  recorridos: [
    {
      id: 'el-mas-corto',
      titulo: 'De «maceta» a «carpeta»',
      pasos: [
        { pieza: 'tabla/salida', texto: 'No se ha tocado ninguna letra y no se ha pagado nada.' },
        { pieza: 'flechas/diagonal', texto: 'La eme pasa a ser una ce. Va 1, y se lee «caceta».' },
        { pieza: 'flechas/gratis', texto: 'La a es la misma en las dos palabras. Sigue en 1.' },
        { pieza: 'flechas/derecha', texto: 'Se pone una erre. Van 2, y se lee «carceta».' },
        { pieza: 'tabla/casilla', texto: 'La ce pasa a ser una pe. Van 3, y ya pone «carpeta».' },
        {
          pieza: 'camino/llegada',
          texto:
            'Las tres letras que faltan son iguales. Se llega por sus diagonales gratis, y en total son 3.',
        },
      ],
    },
    {
      id: 'tres-maneras',
      titulo: 'Las tres maneras de llegar a una casilla',
      pasos: [
        {
          pieza: 'tabla/casilla',
          texto:
            'A la de «mac» y «carp» se llega desde la de encima, desde la de la izquierda o desde la de la diagonal, y las tres tienen ya su número.',
        },
        {
          pieza: 'tabla/casilla',
          texto: 'La de encima vale 3, y en ella se lee «carpceta». Se quita la ce y son 4.',
        },
        {
          pieza: 'tabla/casilla',
          texto: 'La de la izquierda vale 2, con «careta». Se pone una pe y son 3, menos que antes.',
        },
        {
          pieza: 'tabla/casilla',
          texto:
            'La de la diagonal también vale 2, con «carceta». Se cambia la ce por una pe y vuelven a ser 3, así que el número se queda como está.',
        },
      ],
    },
    {
      id: 'el-otro-camino',
      titulo: 'Otro camino que también suma 3',
      pasos: [
        { pieza: 'flechas/gratis', texto: 'Hasta «caceta» no cambia nada, y va 1.' },
        {
          pieza: 'flechas/diagonal',
          texto: 'En vez de poner la erre, se cambia por ella la ce. Van 2, y se lee «careta».',
        },
        { pieza: 'flechas/derecha', texto: 'Ahora se pone la pe. Van 3, igual que antes.' },
        {
          pieza: 'camino/llegada',
          texto:
            'Lo que falta es gratis. De una esquina a la otra hay 19 825 caminos, y solo estos dos suman 3.',
        },
      ],
    },
    {
      id: 'volver',
      titulo: 'Volver para saber qué cambios son',
      pasos: [
        {
          pieza: 'camino/llegada',
          texto: 'La última vale 3, y las dos palabras acaban en a. Se vino por la diagonal, sin pagar.',
        },
        {
          pieza: 'camino',
          texto: 'Con la te y con la e pasa lo mismo. Tres casillas más atrás sigue habiendo un 3.',
        },
        {
          pieza: 'camino',
          texto:
            'La ce de «mac» y la pe de «carp» son distintas. El 3 es el 2 de la diagonal y uno más, así que se cambió una por otra.',
        },
        {
          pieza: 'camino',
          texto:
            'El 2 de «ma» y «car» no puede venir de la diagonal, que daría 3, ni de arriba, que daría 4. Viene de la izquierda, y es que se puso una erre.',
        },
        {
          pieza: 'camino',
          texto:
            'La a no se tocó y la eme se cambió por una ce. Se ha vuelto en siete pasos sin haber apuntado ninguna flecha.',
        },
      ],
    },
    {
      id: 'por-filas',
      titulo: 'Rellenar la tabla por filas',
      pasos: [
        { pieza: 'tabla/arriba', texto: 'La primera fila se escribe sin mirar nada.' },
        { pieza: 'tabla/izquierda', texto: 'El principio de cada fila, tampoco.' },
        {
          pieza: 'tabla/casilla',
          texto: 'Las demás, de izquierda a derecha. Cuando le toca a una, sus tres vecinas ya están.',
        },
        { pieza: 'camino/llegada', texto: 'La última es la respuesta.' },
      ],
    },
    {
      id: 'por-columnas',
      titulo: 'Rellenarla por columnas',
      pasos: [
        { pieza: 'tabla/izquierda', texto: 'Se empieza por la primera columna, de arriba abajo.' },
        {
          pieza: 'tabla/casilla',
          texto:
            'Hay otras casillas escritas que yendo por filas, pero entre ellas están las tres que necesita la de «mac» y «carp».',
        },
        { pieza: 'camino/llegada', texto: 'Sale el mismo 3. Lo único que se ha cambiado es el orden.' },
      ],
    },
    {
      id: 'por-diagonales',
      titulo: 'Rellenarla por diagonales',
      pasos: [
        {
          pieza: 'tabla',
          texto:
            'También se puede ir de esquina a esquina. Las casillas de cada diagonal necesitan solo las de las dos anteriores.',
        },
        {
          pieza: 'tabla',
          texto:
            'Estas siete no tienen ninguna flecha entre ellas. Se pueden calcular a la vez, o en el orden que se quiera.',
        },
        { pieza: 'tabla', texto: 'Con ellas escritas, ya se puede hacer la siguiente.' },
        {
          pieza: 'camino/llegada',
          texto: 'Hay 14 diagonales. Si cada una se hace de golpe, son 14 turnos en lugar de 56.',
        },
      ],
    },
    {
      id: 'sin-libreta',
      titulo: 'Preguntar sin apuntar las respuestas',
      pasos: [
        {
          pieza: 'camino/llegada',
          texto:
            'Los números son ahora las veces que se pregunta por cada casilla. La última necesita otras tres, y dos de ellas vuelven a pedir la de la diagonal. Van 3 veces.',
        },
        {
          pieza: 'tabla/casilla',
          texto:
            'Cuanto más atrás, más veces. Por la de «mac» y «carp» se pregunta 63, y en todas se calcula desde cero.',
        },
        {
          pieza: 'tabla/arriba',
          texto:
            'A la que solo tiene la ce le tocan 5336, y entre todas son 29 737. Para que quepan, la altura sube lo mismo cada vez que el número se dobla.',
        },
        {
          pieza: 'tabla',
          texto:
            'Si cada respuesta se apunta la primera vez, basta con calcular cada casilla una vez. Son 56.',
        },
      ],
    },
    {
      id: 'solo-dos-filas',
      titulo: 'Guardar solo dos filas',
      pasos: [
        { pieza: 'tabla', texto: 'Para escribir la fila de la eme solo hace falta la de arriba.' },
        {
          pieza: 'tabla',
          texto:
            'La siguiente mira la de la eme, y a la primera ya no la mira nadie. Se borra, y su sitio vale para otra.',
        },
        {
          pieza: 'camino/llegada',
          texto: 'Al final quedan 16 números en lugar de 56, y el 3 sale igual.',
        },
        {
          pieza: 'camino',
          texto: 'Lo que ya no se puede es volver. Al primer paso falta la fila de arriba.',
        },
      ],
    },
    {
      id: 'con-un-tope',
      titulo: 'Con un tope de tres cambios',
      pasos: [
        {
          pieza: 'tabla/arriba',
          texto:
            'Aquí se han puesto tres letras, y para acabar hay que quitar dos por lo menos. Son cinco cambios como poco.',
        },
        {
          pieza: 'tabla',
          texto:
            'Si con más de tres ya no interesa, lo que está lejos de la diagonal sobra. Se escriben 26 casillas.',
        },
        {
          pieza: 'camino/llegada',
          texto: 'Los caminos de tres cambios van todos por dentro, así que el número sale bien.',
        },
      ],
    },
    {
      id: 'una-letra-mas',
      titulo: 'Una ese al final',
      pasos: [
        {
          pieza: 'tabla',
          texto: 'Ahora se compara con «carpetas». Las 56 casillas que había siguen valiendo.',
        },
        {
          pieza: 'tabla',
          texto: 'Se añade una columna, y para escribirla basta con la de su izquierda. Son siete casillas.',
        },
        {
          pieza: 'camino/llegada',
          texto: 'La distancia es 4, los tres cambios de antes y poner la ese.',
        },
      ],
    },
    {
      id: 'dos-iguales',
      titulo: 'De «maceta» a «maceta»',
      pasos: [
        {
          pieza: 'tabla',
          texto:
            'Las dos palabras son la misma. Las diagonales gratis van seguidas y dejan una fila de ceros de esquina a esquina.',
        },
        { pieza: 'flechas/gratis', texto: 'La ficha pasa por seis y no paga nada. La distancia es 0.' },
        {
          pieza: 'tabla',
          texto: 'Si dejar una letra costara 1, como cambiarla, «maceta» estaría a 6 cambios de sí misma.',
        },
      ],
    },
    {
      id: 'cambiar-cuesta-dos',
      titulo: 'Cuando cambiar una letra cuesta 2',
      pasos: [
        {
          pieza: 'camino/llegada',
          texto:
            'Cambiar una letra cuesta ahora lo mismo que quitarla y poner otra. La última pasa de 3 a 5.',
        },
        {
          pieza: 'camino',
          texto: 'Se quita la eme y se pone la ce. Van 2, como si se hubiera cambiado una por otra.',
        },
        {
          pieza: 'camino',
          texto: 'Se quita la segunda ce y se ponen la erre y la pe. Van 5.',
        },
        {
          pieza: 'camino/llegada',
          texto:
            'Se han quitado dos letras y se han puesto tres. Las otras cuatro, a, e, t y a, están en las dos palabras en ese orden.',
        },
      ],
    },
    {
      id: 'una-que-vuelve',
      titulo: 'Una flecha hacia atrás',
      pasos: [
        {
          pieza: 'flechas',
          texto: 'Supón que para la de «ma» y «ca» hiciera falta saber antes la de «mac» y «carp».',
        },
        {
          pieza: 'tabla/casilla',
          texto:
            'La de «mac» y «carp» también necesita a la otra, dando un rodeo. De estas seis no hay ninguna que se pueda escribir la primera.',
        },
        {
          pieza: 'tabla',
          texto: 'Y sin ellas, tampoco las que vienen detrás. Se quedan 30 en blanco, y una es la última.',
        },
      ],
    },
  ],
  omite: [
    'El precio de cada flecha. Las doradas, más gruesas, son las gratis, y las de cobre cuestan 1.',
    'Lo que tarda cada orden. Por filas, por columnas y por diagonales se hacen las mismas cuentas, y en un procesador no cuestan lo mismo.',
  ],
  fuentes: [TABLA, DAG, MEMORIA, EDICION],
};

export default lamina;
