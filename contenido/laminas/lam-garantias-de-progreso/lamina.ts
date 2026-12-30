import type { Lamina } from '#dominio/anatomia/lamina.ts';

const H91 = (lugar: string) => ({ recurso: 'herlihy-1991-wait-free', lugar });
const H03 = (lugar: string) => ({ recurso: 'herlihy-2003-obstruction-free', lugar });
const MS = (lugar: string) => ({ recurso: 'michael-scott-1996-queues', lugar });
const MIT = (lugar: string) => ({ recurso: 'mit-6172-2018-lec17', lugar });
const PERF = (lugar: string) => ({ recurso: 'mckenney-2026-perfbook', lugar });

const lamina: Lamina = {
  id: 'lam-garantias-de-progreso',
  titulo: 'Qué promete cada una',
  pregunta: '¿Quién acaba lo suyo si uno de los hilos se para en el peor momento?',
  omite: [
    'Cuánto se tarda. Las promesas hablan de pasos, y una estructura puede prometer más y ser más lenta.',
    'Los hilos que no están usando la estructura. Esos no estorban a nadie aunque se paren.',
    'Las demás estructuras. En cada caja hay un solo ejemplo, el más pequeño que cumple lo suyo y nada más.',
  ],
  fuentes: [
    H03('pp. 1 y 2'),
    H91('pp. 1 y 21 a 23'),
    MS('p. 1'),
    MIT('diap. 49'),
    PERF('§14.2, p. 322 del PDF'),
  ],
  piezas: [
    {
      id: 'cualquiera',
      padre: null,
      nombre: 'Cualquier estructura',
      ingles: 'blocking',
      categoria: 'ilustracion',
      termino: 'cerrojo',
      queEs:
        'La caja de fuera. Aquí están todas, y las que solo están aquí no prometen nada si alguien se para.',
      porQue:
        'Un contador con un cerrojo vive en esta caja. Si se para quien lo tiene cogido, los demás lo esperan.',
      sinElla:
        'No tendríamos dónde poner casi todo el código que comparte algo, que usa cerrojos y funciona.',
      detalle: ['También están aquí los bucles que esperan a que otro cambie una variable.'],
      cita: MS('p. 1'),
    },
    {
      id: 'cualquiera/sin-obstruccion',
      padre: 'cualquiera',
      nombre: 'Sin obstrucción',
      ingles: 'obstruction-free',
      categoria: 'ilustracion',
      termino: 'sin-obstruccion',
      queEs: 'Un hilo acaba si los demás se quedan quietos un rato, estén donde estén.',
      porQue: 'Asegura que quien se para no deja nada cogido. A partir de aquí ya no hay cerrojos.',
      sinElla: 'Bastaría con que un hilo se parase para que no acabara ningún otro.',
      detalle: ['Si no para nadie, pueden estorbarse siempre. Por eso se le añade una espera.'],
      cita: H03('p. 1'),
    },
    {
      id: 'cualquiera/sin-obstruccion/sin-cerrojos',
      padre: 'cualquiera/sin-obstruccion',
      nombre: 'Sin cerrojos',
      ingles: 'lock-free',
      categoria: 'ilustracion',
      termino: 'sin-cerrojos',
      queEs: 'Mientras haya hilos dando pasos, alguno acaba.',
      porQue:
        'Si a uno le falla el CAS es porque a otro le ha salido bien. La pila de Treiber, la cola de Michael y Scott y la lista de Harris están en esta caja.',
      sinElla: 'Podrían estar todos trabajando y no acabar ninguno.',
      detalle: ['No dice cuál acaba. Uno puede perder siempre.'],
      cita: H03('p. 1'),
    },
    {
      id: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
      padre: 'cualquiera/sin-obstruccion/sin-cerrojos',
      nombre: 'Sin esperas',
      ingles: 'wait-free',
      categoria: 'ilustracion',
      termino: 'sin-esperas',
      queEs: 'Todos acaban, cada uno en un número finito de pasos suyos.',
      porQue:
        'Es la caja de dentro porque quien promete esto promete también lo anterior. Aquí están el anillo con uno a cada lado y la suma en una instrucción.',
      sinElla: 'No se podría asegurar un plazo a nadie en particular.',
      cita: H91('p. 1'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'cualquiera/sin-obstruccion/sin-cerrojos',
      hacia: 'cualquiera/sin-obstruccion',
      explicacion: 'Si siempre acaba alguno, también acaba uno que se queda solo.',
    },
    {
      tipo: 'necesita',
      desde: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
      hacia: 'cualquiera/sin-obstruccion/sin-cerrojos',
      explicacion: 'Si acaban todos, acaba alguno.',
    },
  ],
  recorridos: [
    {
      id: 'uno-se-para',
      titulo: 'Un hilo se para a medias',
      pasos: [
        {
          pieza: 'cualquiera',
          texto: 'A se ha parado con el cerrojo cogido. B y C esperan, y la cuenta se queda en 5.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'Se han parado A y B. C pone su nombre en el turno, suma y acaba.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'A había leído el 5 y no estorba. B ya ha sumado, y a C le toca volver a leer.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'B y C han acabado los dos, y A no había dejado nada a medias.',
        },
      ],
    },
    {
      id: 'nadie-se-para',
      titulo: 'No se para nadie y todos quieren lo mismo',
      pasos: [
        {
          pieza: 'cualquiera',
          texto: 'Con el cerrojo pasan de uno en uno. A ha acabado, B lo acaba de coger y C espera.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'Cada uno ha puesto su nombre encima del de otro. Los tres trabajan y siguen en 5.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Los tres habían leído 5. B ha sumado el primero, y A y C tienen que repetir.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Cada uno ha dado un paso y ha sumado. Van 8.',
        },
      ],
    },
    {
      id: 'con-cerrojo',
      titulo: 'Con cerrojo, de uno en uno',
      pasos: [
        { pieza: 'cualquiera', texto: 'A encuentra el cerrojo libre y lo coge.' },
        {
          pieza: 'cualquiera',
          texto: 'Llegan B y C. Está cogido, y lo único que pueden hacer es volver a mirar.',
        },
        { pieza: 'cualquiera', texto: 'A suma. Van 6.' },
        {
          pieza: 'cualquiera',
          texto: 'Lo suelta, y ya ha acabado. Quien mire antes lo coge, y esta vez es B.',
        },
      ],
    },
    {
      id: 'esperar-sin-cerrojo',
      titulo: 'Sin cerrojo también se puede esperar',
      pasos: [
        { pieza: 'cualquiera', texto: 'A avisará cuando haya sumado. B y C miran el aviso una y otra vez.' },
        {
          pieza: 'cualquiera',
          texto: 'A suma y se para antes de avisar. No hay ningún cerrojo, y B y C no pueden seguir.',
        },
        { pieza: 'cualquiera', texto: 'Ha vuelto y ha avisado. Ahora leen los dos el 6.' },
      ],
    },
    {
      id: 'se-paran-dos',
      titulo: 'Se paran dos, y el tercero acaba',
      pasos: [
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'A pone su nombre en el turno, lee el 5 y se para.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'B escribe el suyo encima, lee el mismo 5 y también se para.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto:
            'C se los encuentra a los dos a medias, y no le estorban. Pone su nombre, lee, suma y acaba. Van 6.',
        },
      ],
    },
    {
      id: 'se-quitan-el-turno',
      titulo: 'Se quitan el turno el uno al otro',
      pasos: [
        { pieza: 'cualquiera/sin-obstruccion', texto: 'A pone su nombre en el turno y lee la cuenta.' },
        { pieza: 'cualquiera/sin-obstruccion', texto: 'Antes de que sume, B pone el suyo encima.' },
        { pieza: 'cualquiera/sin-obstruccion', texto: 'A va a sumar, ve que el turno no es suyo y lo deja.' },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'Lo vuelve a poner, y ahora es B quien falla. Pueden seguir así siempre, y van 5.',
        },
        { pieza: 'cualquiera/sin-obstruccion', texto: 'Si B se queda quieto un momento, A acaba.' },
      ],
    },
    {
      id: 'los-tres-leen-lo-mismo',
      titulo: 'Los tres quieren cambiar el mismo 5',
      pasos: [
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Leen la cuenta los tres, y cada uno se guarda un 5.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'B es el primero en probar. Sigue habiendo un 5, lo cambia por un 6 y acaba.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'A y C buscan el 5 que leyeron y ya no está. Les falla a los dos.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Vuelven a leer, y ahora es A quien cambia el 6 por un 7. En cada ronda acaba uno.',
        },
      ],
    },
    {
      id: 'se-para-con-un-5',
      titulo: 'Se para con un 5 que ya no vale',
      pasos: [
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'A lee el 5 y se para. En lo que comparten no ha tocado nada.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'B y C suman sin esperarlo. Van 7, y A sigue con el 5 que leyó.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Vuelve, quiere cambiar un 5 que ya no está y falla.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Lee el 7 y pone un 8. Solo ha perdido tiempo quien se paró.',
        },
      ],
    },
    {
      id: 'uno-pierde-siempre',
      titulo: 'Uno pierde una y otra vez',
      pasos: [
        { pieza: 'cualquiera/sin-obstruccion/sin-cerrojos', texto: 'A lee el 5. Quiere cambiarlo por un 6.' },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'B, que también lo había leído, lo cambia antes.',
        },
        { pieza: 'cualquiera/sin-obstruccion/sin-cerrojos', texto: 'Ya no hay un 5, así que lo de A falla.' },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Vuelve a leer, y esta vez se le adelanta C. Van 7.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Otra vez falla. Siempre ha acabado alguien, y nunca ha sido A.',
        },
      ],
    },
    {
      id: 'de-una-vez',
      titulo: 'Los tres a la vez, con una instrucción',
      pasos: [
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Llegan los tres. Su instrucción lee, suma y guarda sin que quepa nadie en medio.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Le toca a A. Un paso, y ha acabado.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Detrás van B y C. Van 8, y no ha repetido nadie.',
        },
      ],
    },
    {
      id: 'se-para-y-no-estorba',
      titulo: 'Se para uno, y no ha dejado nada a medias',
      pasos: [
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'A se para antes de su instrucción. Después sería lo mismo, porque en medio no se puede.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'B y C suman, cada uno en un paso. Van 7.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'A vuelve, da el suyo y también ha acabado. Van 8.',
        },
      ],
    },
    {
      id: 'se-ayudan',
      titulo: 'Quien pasa hace lo del que se ha parado',
      pasos: [
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'A apunta que quiere sumar uno, donde lo vean todos, y se para.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'B venía a sumar lo suyo. Ve el apunte y hace antes lo de A.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Después suma lo suyo. Van 7.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Cuando A vuelve, ya ha acabado.',
        },
      ],
    },
    {
      id: 'vuelve-el-parado',
      titulo: 'El que se paró vuelve',
      pasos: [
        {
          pieza: 'cualquiera',
          texto: 'A tiene el cerrojo y no está. B y C llevan mirándolo todo este rato.',
        },
        { pieza: 'cualquiera', texto: 'A vuelve, suma y lo suelta. B lo coge por fin.' },
        {
          pieza: 'cualquiera',
          texto: 'B suma y le toca a C. Todos han perdido el tiempo que A estuvo fuera.',
        },
      ],
    },
  ],
};

export default lamina;
