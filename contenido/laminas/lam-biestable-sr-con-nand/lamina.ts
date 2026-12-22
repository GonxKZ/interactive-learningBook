import type { Lamina } from '#dominio/anatomia/lamina.ts';

const VALVANO = { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3' };

const lamina: Lamina = {
  id: 'lam-biestable-sr-con-nand',
  titulo: 'Dos puertas NAND que se sostienen una a otra',
  pregunta: '¿Dónde está el bit en un circuito que no tiene ningún sitio donde guardarlo?',
  omite: [
    'Dibuja las puertas enteras. Dentro de cada una hay cuatro transistores, los de la lámina de la NAND.',
    'Supone que las dos tardan lo mismo. En un chip, una es siempre un poco más rápida, y eso decide quién gana si se sueltan los dos mandos a la vez.',
  ],
  fuentes: [VALVANO, { recurso: 'von-neumann-1945-edvac', lugar: '§7.5, fig. 4, p. 12' }],
  piezas: [
    {
      id: 'poner',
      padre: null,
      nombre: 'S̄, el mando de poner',
      ingles: 'set',
      categoria: 'implementacion',
      queEs: 'Un cable que casi siempre está a 1. Al bajarlo a 0, Q pasa a valer 1.',
      porQue:
        'Un anillo cerrado recuerda, pero no hay por dónde decirle qué. Este es uno de los dos sitios por los que se le puede empujar.',
      sinElla: 'La puerta de Q sería un inversor sin mando y el circuito no se podría poner a 1.',
      cita: VALVANO,
    },
    {
      id: 'quitar',
      padre: null,
      nombre: 'R̄, el mando de quitar',
      ingles: 'reset',
      categoria: 'implementacion',
      queEs: 'Otro cable que casi siempre está a 1. Al bajarlo a 0, Q pasa a valer 0.',
      porQue: 'El mando de poner no sirve para volver atrás, porque soltarlo deja el circuito como está.',
      sinElla: 'El circuito se podría poner a 1 una vez y ya no volvería a 0.',
      cita: VALVANO,
    },
    {
      id: 'puerta-q',
      padre: null,
      nombre: 'La puerta de Q',
      ingles: 'NAND gate',
      categoria: 'implementacion',
      queEs: 'Una NAND que mira S̄ y Q̄, y da Q.',
      porQue:
        'Con S̄ a 1 es un inversor de Q̄, y con S̄ a 0 da un 1 sin mirar nada más. Son los dos papeles que hacían falta.',
      sinElla: 'No quedaría anillo y Q̄ sería solo el contrario de lo que hubiera en R̄.',
      detalle: [
        'Contesta un poco después de que cambie cualquiera de sus entradas. Ese retardo es el que hace que un biestable tarde en asentarse.',
      ],
      cifras: [{ nombre: 'Transistores', valor: '4', categoria: 'implementacion', matiz: 'en CMOS' }],
      termino: 'puerta-logica',
      capitulo: 'transistores-y-puertas',
    },
    {
      id: 'puerta-q-barra',
      padre: null,
      nombre: 'La puerta de Q̄',
      ingles: 'NAND gate',
      categoria: 'implementacion',
      queEs: 'La otra NAND, que mira R̄ y Q, y da Q̄.',
      porQue:
        'Con un solo inversor el cable se quedaría a media tensión, sin bit. Con dos, dar la vuelta devuelve el valor de partida.',
      sinElla: 'Q no tendría quien la sostuviera al soltar S̄.',
      cifras: [{ nombre: 'Transistores', valor: '4', categoria: 'implementacion', matiz: 'en CMOS' }],
      termino: 'puerta-logica',
      capitulo: 'transistores-y-puertas',
    },
    {
      id: 'q',
      padre: null,
      nombre: 'Q, la salida que se lee',
      categoria: 'implementacion',
      queEs: 'El cable que sale de la primera puerta. Lo que vale es el bit guardado.',
      porQue: 'De aquí lo toma el resto del circuito.',
    },
    {
      id: 'q-barra',
      padre: null,
      nombre: 'Q̄, su contraria',
      categoria: 'implementacion',
      queEs: 'El cable que sale de la segunda puerta. Con los mandos sueltos vale lo contrario que Q.',
      porQue:
        'Hacía falta para cerrar el anillo, y además el resto del circuito la tiene ya hecha sin gastar un inversor.',
    },
    {
      id: 'vuelta-de-q',
      padre: null,
      nombre: 'El cable de vuelta de Q',
      ingles: 'feedback',
      categoria: 'implementacion',
      queEs: 'Lleva Q hasta una entrada de la puerta de enfrente.',
      porQue: 'Sin una salida que vuelva a ser entrada, el circuito contestaría solo según sus mandos.',
      sinElla: 'La puerta de Q̄ no se enteraría de lo que vale Q, y el bit se perdería al soltar el mando.',
      termino: 'realimentacion',
    },
    {
      id: 'vuelta-de-q-barra',
      padre: null,
      nombre: 'El cable de vuelta de Q̄',
      ingles: 'feedback',
      categoria: 'implementacion',
      queEs: 'Lleva Q̄ hasta una entrada de la puerta de Q.',
      porQue: 'Es la otra mitad del anillo. Los dos cables juntos son el sitio en el que está el bit.',
      sinElla: 'La puerta de Q volvería a depender solo de S̄.',
      termino: 'realimentacion',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'poner',
      hacia: 'puerta-q',
      explicacion: 'A 0 la obliga a dar un 1; a 1 la deja hacer de inversor.',
    },
    {
      tipo: 'controla',
      desde: 'quitar',
      hacia: 'puerta-q-barra',
      explicacion: 'A 0 la obliga a dar un 1, que a su vez lleva Q a 0.',
    },
    { tipo: 'alimenta', desde: 'puerta-q', hacia: 'q', explicacion: 'Es su salida.' },
    { tipo: 'alimenta', desde: 'puerta-q-barra', hacia: 'q-barra', explicacion: 'Es su salida.' },
    {
      tipo: 'alimenta',
      desde: 'q',
      hacia: 'vuelta-de-q',
      explicacion: 'El cable de vuelta sale del mismo punto que se lee.',
    },
    {
      tipo: 'alimenta',
      desde: 'vuelta-de-q',
      hacia: 'puerta-q-barra',
      explicacion: 'Le lleva lo que vale Q.',
    },
    {
      tipo: 'alimenta',
      desde: 'q-barra',
      hacia: 'vuelta-de-q-barra',
      explicacion: 'El otro cable de vuelta sale de Q̄.',
    },
    {
      tipo: 'alimenta',
      desde: 'vuelta-de-q-barra',
      hacia: 'puerta-q',
      explicacion: 'Le lleva lo que vale Q̄.',
    },
    {
      tipo: 'necesita',
      desde: 'q',
      hacia: 'vuelta-de-q-barra',
      explicacion: 'Con el mando suelto, Q solo se mantiene porque Q̄ sigue llegando a su puerta.',
    },
    {
      tipo: 'necesita',
      desde: 'q-barra',
      hacia: 'vuelta-de-q',
      explicacion: 'Y Q̄ se mantiene porque le llega Q.',
    },
  ],
  recorridos: [
    {
      id: 'poner',
      titulo: 'Poner un 1 y soltar',
      pasos: [
        { pieza: 'poner', texto: 'Q vale 0 y los dos mandos están a 1. Baja S̄ a 0.' },
        { pieza: 'puerta-q', texto: 'Con un 0 en una entrada, esta NAND da un 1 sin mirar la otra. Q sube.' },
        { pieza: 'vuelta-de-q', texto: 'El 1 llega a la puerta de enfrente.' },
        { pieza: 'puerta-q-barra', texto: 'Ahora tiene dos unos, y su salida baja a 0.' },
        {
          pieza: 'vuelta-de-q-barra',
          texto: 'Ese 0 vuelve a la primera puerta, que ya tiene dos motivos para dar un 1.',
        },
        { pieza: 'poner', texto: 'Sube S̄ a 1. Queda el otro motivo, así que Q sigue a 1.' },
      ],
    },
    {
      id: 'quitar',
      titulo: 'Quitar el 1',
      pasos: [
        { pieza: 'quitar', texto: 'Q vale 1. Baja R̄ a 0.' },
        { pieza: 'puerta-q-barra', texto: 'Q̄ sube a 1.' },
        { pieza: 'vuelta-de-q-barra', texto: 'El 1 llega a la puerta de Q.' },
        { pieza: 'puerta-q', texto: 'Con S̄ suelto y Q̄ a 1, sus dos entradas valen 1 y Q baja.' },
        { pieza: 'q', texto: 'Al subir R̄, Q se queda en 0.' },
      ],
    },
    {
      id: 'soltar-los-dos',
      titulo: 'Soltar los dos mandos a la vez',
      pasos: [
        {
          pieza: 'poner',
          texto: 'Los dos mandos están a 0 y las dos salidas valen 1. Súbelos en el mismo instante.',
        },
        { pieza: 'puerta-q', texto: 'Ve un 1 en S̄ y otro en Q̄, y empieza a bajar.' },
        { pieza: 'puerta-q-barra', texto: 'A la vez ve un 1 en R̄ y otro en Q, y también empieza a bajar.' },
        {
          pieza: 'q',
          texto:
            'La que llegue antes a 0 obliga a la otra a volver a 1. Cuál de las dos será no se puede saber mirando el dibujo.',
        },
      ],
    },
  ],
};

export default lamina;
