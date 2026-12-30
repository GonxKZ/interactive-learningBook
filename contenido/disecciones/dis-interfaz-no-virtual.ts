import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `class Filtro {
public:
    std::string aplicar(std::string texto);
    virtual ~Filtro() = default;

private:
    virtual std::string cambiar(std::string texto) = 0;
    int usos_ = 0;
};
`;

const diseccion: Diseccion = {
  id: 'dis-interfaz-no-virtual',
  titulo: 'La pública manda y la privada cambia',
  pregunta: '¿Qué parte puede tocar una clase derivada?',
  gramatica: 'cpp',
  texto,
  seLee: 'Un Filtro se usa con aplicar, y cada clase que herede de él escribe cambiar.',
  tramos: {
    publica: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 44 }],
    destructor: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 33 }],
    privada: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 56 }],
    cuenta: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 19 }],
  },
  piezas: [
    {
      id: 'publica',
      padre: null,
      nombre: '`aplicar`',
      categoria: 'norma',
      queEs: 'La única manera de usar el filtro.',
      porQue: 'Sin `virtual`, no se puede sobrescribir. Lo que haga antes y después lo hacen todos.',
      sinElla: 'Quien llama tendría que acordarse de comprobar el texto.',
      termino: 'interfaz-no-virtual',
      cita: { recurso: CPP23, lugar: '§11.7.3' },
    },
    {
      id: 'destructor',
      padre: null,
      nombre: '`virtual ~Filtro()`',
      categoria: 'norma',
      queEs: 'La excepción a la regla.',
      porQue:
        'Se puede destruir un filtro a través de la base, y tiene que ser virtual para llegar al de verdad.',
      sinElla: 'Destruir uno por un puntero a la base sería comportamiento indefinido.',
      cita: { recurso: CPP23, lugar: '§7.6.2.9, párr. 3' },
    },
    {
      id: 'privada',
      padre: null,
      nombre: '`cambiar`',
      categoria: 'norma',
      queEs: 'El hueco que rellena cada derivada.',
      porQue: 'Es privada, y una derivada puede sobrescribirla aunque no pueda llamarla.',
      sinElla: 'Todos los filtros harían lo mismo, y habría que escribir una clase entera para cada uno.',
      detalle: ['Si la derivada necesitara llamar a la versión de la base, tendría que ser `protected`.'],
      cita: { recurso: CPP23, lugar: '§11.7.3' },
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: '`usos_`',
      categoria: 'ilustracion',
      queEs: 'Un dato que solo toca la base.',
      porQue: 'Está bien siempre, porque hay un solo sitio que lo cambia.',
      termino: 'invariante-de-clase',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'destructor',
      hacia: 'privada',
      explicacion: 'Hay `cambiar` distintos porque hay clases distintas, y hay que destruir la que sea.',
    },
    {
      tipo: 'controla',
      desde: 'publica',
      hacia: 'privada',
      explicacion: 'La llama cuando ya ha comprobado el texto.',
    },
    { tipo: 'controla', desde: 'publica', hacia: 'cuenta', explicacion: 'Suma uno en cada uso.' },
    { tipo: 'protege', desde: 'publica', hacia: 'cuenta', explicacion: 'Ninguna derivada puede saltársela.' },
  ],
  recorridos: [
    {
      id: 'un-uso',
      titulo: 'Un filtro que pasa a mayúsculas',
      pasos: [
        { pieza: 'publica', texto: 'Llega «hola». No está vacío, así que sigue.' },
        { pieza: 'privada', texto: 'La versión de la derivada devuelve «HOLA».' },
        { pieza: 'publica', texto: 'Comprueba que no haya crecido.' },
        { pieza: 'cuenta', texto: 'Un uso más.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§11.7.3' }],
};

export default diseccion;
