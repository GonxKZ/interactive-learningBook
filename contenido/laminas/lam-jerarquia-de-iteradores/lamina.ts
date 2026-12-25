import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-jerarquia-de-iteradores',
  titulo: 'La escalera de los iteradores',
  pregunta: '¿Qué sabe hacer cada uno que no sepa el anterior?',
  omite: [
    'Los centinelas, que son un final de otro tipo.',
    'Los iteradores que pide la norma antigua, con nombres como *Cpp17ForwardIterator*.',
  ],
  fuentes: [{ recurso: CPP23, lugar: '§25.3.1 y §25.3.4' }],
  piezas: [
    {
      id: 'escalera',
      padre: null,
      nombre: 'La escalera',
      categoria: 'ilustracion',
      queEs: 'Cada peldaño sabe hacer lo de los anteriores y algo más.',
      porQue: 'Un algoritmo dice en qué peldaño empieza a valer, y desde ahí para arriba valen todos.',
      termino: 'categoria-de-iterador',
    },
    {
      id: 'escalera/entrada',
      padre: 'escalera',
      nombre: 'De entrada',
      categoria: 'norma',
      queEs: 'Leer con `*` y pasar al siguiente, una sola vez.',
      porQue: 'Lo que llega por el teclado o por la red no se puede volver a leer.',
      detalle: ['`std::istream_iterator`', 'Le basta a `std::find`.'],
      cita: { recurso: CPP23, lugar: '§25.3.4.9' },
    },
    {
      id: 'escalera/avance',
      padre: 'escalera',
      nombre: 'De avance',
      categoria: 'norma',
      queEs: 'Volver a recorrer lo mismo.',
      porQue: 'Una copia del iterador sigue valiendo aunque el otro avance.',
      sinElla: 'No se podría buscar el más grande, porque hay que acordarse de dónde estaba.',
      detalle: ['`std::forward_list`', 'Le basta a `std::max_element` y a `std::lower_bound`.'],
      cita: { recurso: CPP23, lugar: '§25.3.4.11' },
    },
    {
      id: 'escalera/bidireccional',
      padre: 'escalera',
      nombre: 'Bidireccional',
      categoria: 'norma',
      queEs: 'Retroceder, con `--`.',
      porQue: 'Cada nodo sabe quién va detrás y quién va delante.',
      sinElla: 'No se podría dar la vuelta a la secuencia.',
      detalle: ['`std::list`, `std::set` y `std::map`', 'Le basta a `std::reverse`.'],
      cita: { recurso: CPP23, lugar: '§25.3.4.12' },
    },
    {
      id: 'escalera/aleatorio',
      padre: 'escalera',
      nombre: 'De acceso aleatorio',
      categoria: 'norma',
      queEs: 'Saltar con `i + n` y restar con `j - i`.',
      porQue: 'Se calcula dónde está cualquiera sin pasar por los demás.',
      sinElla: 'No se podría ir a la mitad de un salto.',
      detalle: ['`std::deque`', 'Lo necesita `std::sort`.'],
      cita: { recurso: CPP23, lugar: '§25.3.4.13' },
    },
    {
      id: 'escalera/contiguo',
      padre: 'escalera',
      nombre: 'Contiguo',
      categoria: 'norma',
      queEs: 'Convertirse en un puntero corriente.',
      porQue: 'Los elementos están uno detrás de otro en la memoria.',
      sinElla: 'No se podría pasar la secuencia a una función de C.',
      detalle: ['`std::vector`, `std::array` y los arrays', 'Lo necesita `std::span`.'],
      cita: { recurso: CPP23, lugar: '§25.3.4.14' },
    },
    {
      id: 'salida',
      padre: null,
      nombre: 'De salida',
      categoria: 'norma',
      queEs: 'Solo se le puede asignar, con `*i = x`.',
      porQue: 'Va aparte. Un iterador de cualquier peldaño puede ser además de salida, si deja escribir.',
      detalle: ['`std::back_inserter`', 'Le basta como destino a `std::copy`.'],
      cita: { recurso: CPP23, lugar: '§25.3.4.10' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'escalera/entrada',
      hacia: 'escalera/avance',
      explicacion: 'Añade volver a pasar.',
    },
    {
      tipo: 'precede',
      desde: 'escalera/avance',
      hacia: 'escalera/bidireccional',
      explicacion: 'Añade `--`.',
    },
    {
      tipo: 'precede',
      desde: 'escalera/bidireccional',
      hacia: 'escalera/aleatorio',
      explicacion: 'Añade `+ n`, `- n` y `j - i`.',
    },
    {
      tipo: 'precede',
      desde: 'escalera/aleatorio',
      hacia: 'escalera/contiguo',
      explicacion: 'Añade que en memoria estén seguidos.',
    },
    {
      tipo: 'alimenta',
      desde: 'escalera',
      hacia: 'salida',
      explicacion: 'Lo que se lee de uno se escribe en el otro.',
    },
  ],
  recorridos: [
    {
      id: 'subir',
      titulo: 'De abajo arriba',
      pasos: [
        { pieza: 'escalera/entrada', texto: 'Se lee y se avanza.' },
        { pieza: 'escalera/avance', texto: 'Se puede volver a empezar.' },
        { pieza: 'escalera/bidireccional', texto: 'Se puede retroceder.' },
        { pieza: 'escalera/aleatorio', texto: 'Se puede saltar.' },
        { pieza: 'escalera/contiguo', texto: 'Es un puntero.' },
        { pieza: 'salida', texto: 'Escribir va por su cuenta.' },
      ],
    },
    {
      id: 'ordenar-una-lista',
      titulo: 'Por qué no se ordena una lista',
      pasos: [
        {
          pieza: 'escalera/aleatorio',
          texto: '`std::sort` resta dos iteradores para saber cuántos hay, y salta a la mitad.',
        },
        {
          pieza: 'escalera/bidireccional',
          texto: 'El de una lista está un peldaño más abajo. No sabe restar.',
        },
        { pieza: 'escalera/bidireccional', texto: 'El compilador se para en esa resta.' },
      ],
    },
  ],
};

export default lamina;
