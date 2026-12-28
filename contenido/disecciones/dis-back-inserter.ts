import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::copy(v.begin(), v.end(), std::back_inserter(w));
`;

const diseccion: Diseccion = {
  id: 'dis-back-inserter',
  titulo: 'Copiar donde todavía no hay sitio',
  pregunta: '¿Quién hace crecer `w`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Copia todo lo de v, metiendo cada cosa al final de w.',
  tramos: {
    copiar: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    origen: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 29 }],
    destino: [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 52 }],
  },
  piezas: [
    {
      id: 'copiar',
      padre: null,
      nombre: '`std::copy`',
      categoria: 'norma',
      queEs: 'Lee uno, lo escribe y avanza los dos.',
      porQue:
        'Solo sabe hacer `*salida = *entrada`. No conoce ningún contenedor, y no puede pedirle que crezca.',
      termino: 'algoritmo-generico',
      cita: { recurso: CPP23, lugar: '§27.7.1' },
    },
    {
      id: 'origen',
      padre: null,
      nombre: '`v.begin(), v.end()`',
      categoria: 'norma',
      queEs: 'Lo que se copia.',
      porQue: 'Dos iteradores que marcan un trozo.',
      termino: 'rango-semiabierto',
    },
    {
      id: 'destino',
      padre: null,
      nombre: '`std::back_inserter(w)`',
      categoria: 'norma',
      queEs: 'Un iterador que llama a `w.push_back(x)` cuando se le asigna `x`.',
      porQue: 'Convierte escribir en añadir. El que hace crecer `w` es él.',
      sinElla: 'Con `w.begin()` se escribiría en una memoria que `w` no ha pedido.',
      detalle: [
        'Su `*` y su `++` no hacen nada.',
        'Guarda la dirección de `w`, así que `w` tiene que seguir vivo.',
      ],
      cita: { recurso: CPP23, lugar: '§25.5.2.2' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'origen', hacia: 'copiar', explicacion: 'Da los valores.' },
    { tipo: 'controla', desde: 'copiar', hacia: 'destino', explicacion: 'Le asigna cada valor.' },
  ],
  recorridos: [
    {
      id: 'con-dos',
      titulo: 'Con 5 y 3',
      pasos: [
        { pieza: 'origen', texto: 'Se lee el 5.' },
        { pieza: 'copiar', texto: 'Se asigna al destino.' },
        { pieza: 'destino', texto: 'Se convierte en `w.push_back(5)`.' },
        { pieza: 'origen', texto: 'Se lee el 3, y otra vez lo mismo.' },
        { pieza: 'destino', texto: '`w` acaba con dos elementos.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§25.5.2.2 y §27.7.1' }],
};

export default diseccion;
