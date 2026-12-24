import type { Lamina } from '#dominio/anatomia/lamina.ts';

const H91 = (lugar: string) => ({ recurso: 'herlihy-1991-wait-free', lugar });
const H03 = (lugar: string) => ({ recurso: 'herlihy-2003-obstruction-free', lugar });
const MS = (lugar: string) => ({ recurso: 'michael-scott-1996-queues', lugar });

const lamina: Lamina = {
  id: 'lam-garantias-de-progreso',
  titulo: 'Qué promete cada una',
  pregunta: '¿Quién acaba lo suyo si uno de los hilos se para en el peor momento?',
  omite: [
    'Cuánto se tarda. Las promesas hablan de pasos, y una estructura puede prometer más y ser más lenta.',
    'Los hilos que no están usando la estructura. Esos no estorban a nadie aunque se paren.',
  ],
  fuentes: [H03('p. 1'), H91('p. 1'), MS('p. 1')],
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
          texto: 'Se ha parado con el cerrojo cogido. Los demás dan vueltas y no acaba nadie.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'No deja nada cogido. Si queda un solo hilo en marcha, ese acaba.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'Los demás siguen, por muchos que sean, y siempre hay uno que acaba.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Los demás acaban todos. Cuando el parado vuelva, acabará también.',
        },
      ],
    },
    {
      id: 'nadie-se-para',
      titulo: 'No se para nadie y todos quieren lo mismo',
      pasos: [
        {
          pieza: 'cualquiera',
          texto: 'Con un cerrojo entran de uno en uno. Quien lo tiene acaba y lo suelta.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion',
          texto: 'Cada uno deshace lo que lleva el otro, y puede que no acabe ninguno.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos',
          texto: 'En cada vuelta gana uno. Al que pierde le toca repetir, y no se sabe cuántas veces.',
        },
        {
          pieza: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas',
          texto: 'Nadie repite sin límite. A menudo es porque los que ganan hacen también lo del que pierde.',
        },
      ],
    },
  ],
};

export default lamina;
