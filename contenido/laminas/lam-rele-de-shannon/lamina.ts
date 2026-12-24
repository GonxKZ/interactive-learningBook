import type { Lamina } from '#dominio/anatomia/lamina.ts';

const shannon = (lugar: string) => ({ recurso: 'shannon-1938-relay-switching', lugar });

const lamina: Lamina = {
  id: 'lam-rele-de-shannon',
  titulo: 'Un relé con dos contactos',
  pregunta: '¿Cómo consigue la corriente de un circuito abrir y cerrar otro que no toca?',
  omite: [
    'Las medidas y las proporciones no son las de ningún relé concreto.',
    'Dibuja un contacto de cada clase. El mismo relé puede mover muchos a la vez, y Shannon cuenta con ello en sus circuitos.',
    'No dibuja el rebote: al cerrarse, la lámina golpea el contacto y puede separarse un instante antes de quedarse quieta.',
  ],
  fuentes: [shannon('pp. 471 a 473')],
  piezas: [
    {
      id: 'circuito-que-manda',
      padre: null,
      nombre: 'El circuito que manda',
      categoria: 'ilustracion',
      queEs: 'Una pila, un interruptor y la bobina, unidos por cables.',
      porQue:
        'Es donde se decide. Lo que pase aquí se nota en el otro circuito sin que haya un cable entre los dos.',
    },
    {
      id: 'bobina',
      padre: 'circuito-que-manda',
      nombre: 'Bobina',
      ingles: 'coil',
      categoria: 'ilustracion',
      queEs: 'Un cable largo enrollado muchas veces alrededor de un trozo de hierro.',
      porQue:
        'Un cable recto por el que pasa corriente ya es un imán, pero muy débil. Al enrollarlo se suman los efectos de todas las vueltas.',
      sinElla: 'Pasaría corriente y no se movería nada.',
    },
    {
      id: 'nucleo',
      padre: 'circuito-que-manda',
      nombre: 'Núcleo de hierro',
      ingles: 'core',
      categoria: 'ilustracion',
      queEs: 'La barra de hierro que hay dentro de la bobina. Es un imán mientras circula corriente.',
      porQue: 'El hierro concentra el efecto de la bobina en la punta, que es donde está la lámina.',
      sinElla: 'La bobina sola tiraría de la lámina con mucha menos fuerza.',
    },
    {
      id: 'lamina-movil',
      padre: null,
      nombre: 'Lámina móvil',
      ingles: 'armature',
      categoria: 'ilustracion',
      queEs:
        'Una tira de metal con un extremo sujeto y el otro libre. Es a la vez una pieza que se mueve y un trozo de cable.',
      porQue:
        'Une los dos circuitos sin que se toquen. La mueve el imán del primero, y por ella pasa la corriente del segundo.',
      sinElla: 'El imán no tendría nada que mover y los contactos no cambiarían nunca.',
      detalle: [
        'Tiene que moverse, y de ahí salen los defectos del relé: tarda, suena, se desgasta y no se puede hacer muy pequeño.',
      ],
    },
    {
      id: 'muelle',
      padre: null,
      nombre: 'Muelle',
      ingles: 'spring',
      categoria: 'ilustracion',
      queEs: 'Tira de la lámina hacia arriba y la separa del núcleo.',
      porQue: 'El imán solo sabe atraer. Algo tiene que devolver la lámina a su sitio cuando se apaga.',
      sinElla: 'El relé se accionaría una vez y se quedaría así.',
    },
    {
      id: 'contacto-de-reposo',
      padre: null,
      nombre: 'Contacto de reposo',
      ingles: 'break contact',
      categoria: 'ilustracion',
      queEs: 'El punto que toca la lámina cuando no pasa corriente por la bobina.',
      porQue: 'Es el NO de los circuitos de relés. Deja pasar justo cuando el relé no está accionado.',
      cifras: [
        {
          nombre: 'Lo que estorba, en reposo',
          valor: '0',
          categoria: 'ilustracion',
          matiz: 'con la convención de Shannon, en la que 0 es un camino cerrado',
          cita: shannon('p. 472'),
        },
      ],
      cita: shannon('p. 473'),
    },
    {
      id: 'contacto-de-trabajo',
      padre: null,
      nombre: 'Contacto de trabajo',
      ingles: 'make contact',
      categoria: 'ilustracion',
      queEs: 'El punto que toca la lámina cuando el imán la atrae.',
      porQue: 'Es el que sirve para accionar algo a distancia. Está abierto hasta que alguien da la orden.',
      cifras: [
        {
          nombre: 'Lo que estorba, en reposo',
          valor: '1',
          categoria: 'ilustracion',
          matiz: 'con la convención de Shannon, en la que 1 es un camino abierto',
          cita: shannon('p. 472'),
        },
      ],
      cita: shannon('p. 473'),
    },
  ],
  matices: [
    {
      id: 'lleva-corriente',
      verbo: 'alimenta',
      directa: 'lleva corriente a',
      inversa: 'recibe corriente de',
      detras: { directa: 'adonde va su corriente', inversa: 'de donde viene su corriente' },
      queSignifica: 'Por ahí pasa la carga cuando el camino está cerrado.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bobina',
      hacia: 'nucleo',
      explicacion:
        'La corriente que da vueltas por ella lo convierte en un imán, y cuando se corta deja de serlo.',
    },
    {
      tipo: 'controla',
      desde: 'nucleo',
      hacia: 'lamina-movil',
      explicacion:
        'La atrae a través del aire. Es el único paso de un circuito al otro, y no hay ningún cable en él.',
    },
    {
      tipo: 'compite',
      desde: 'muelle',
      hacia: 'nucleo',
      explicacion:
        'Tiran de la lámina hacia lados contrarios. El imán encendido puede más, y apagado no hace nada.',
    },
    {
      tipo: 'alimenta',
      matiz: 'lleva-corriente',
      desde: 'lamina-movil',
      hacia: 'contacto-de-reposo',
      explicacion: 'En reposo se tocan, y la corriente del segundo circuito sale por aquí.',
    },
    {
      tipo: 'alimenta',
      matiz: 'lleva-corriente',
      desde: 'lamina-movil',
      hacia: 'contacto-de-trabajo',
      explicacion: 'Con el relé accionado se tocan, y la corriente cambia de salida.',
    },
    {
      tipo: 'necesita',
      desde: 'lamina-movil',
      hacia: 'muelle',
      explicacion: 'Sin él, una vez bajada no volvería a subir.',
    },
  ],
  recorridos: [
    {
      id: 'accionar',
      titulo: 'Qué pasa al accionarlo',
      pasos: [
        { pieza: 'circuito-que-manda', texto: 'Alguien cierra el interruptor, o lo cierra otro relé.' },
        { pieza: 'bobina', texto: 'La corriente recorre todas las vueltas del cable.' },
        { pieza: 'nucleo', texto: 'El hierro se vuelve un imán y tira de la lámina.' },
        {
          pieza: 'lamina-movil',
          texto: 'La lámina baja venciendo al muelle y se separa del contacto de reposo.',
        },
        {
          pieza: 'contacto-de-reposo',
          texto: 'El camino que estaba cerrado se abre. Durante un momento no hay ninguno.',
        },
        { pieza: 'contacto-de-trabajo', texto: 'La lámina llega abajo y cierra el otro camino.' },
      ],
    },
    {
      id: 'soltar',
      titulo: 'Qué pasa al soltarlo',
      pasos: [
        {
          pieza: 'contacto-de-trabajo',
          texto: 'El relé está accionado. La lámina toca el contacto de abajo, y por él sale la corriente.',
        },
        { pieza: 'bobina', texto: 'Se abre el interruptor y se corta la corriente.' },
        { pieza: 'nucleo', texto: 'El hierro deja de atraer.' },
        { pieza: 'muelle', texto: 'El muelle, que llevaba todo este tiempo tirando, sube la lámina.' },
        {
          pieza: 'contacto-de-reposo',
          texto:
            'Todo queda como al principio. Un relé así no recuerda que lo han accionado. Para eso, uno de sus contactos tendría que mantener la corriente de su propia bobina.',
        },
      ],
    },
  ],
};

export default lamina;
