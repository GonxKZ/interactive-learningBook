import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MILNER = '05-1978-milner-theory-of-type-polymorphism';

const enLinea = (columna: number, columnaFinal: number) => ({
  linea: 1,
  columna,
  lineaFinal: 1,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-tipo-de-la-composicion',
  titulo: 'Leer un tipo de ML',
  pregunta: '¿Dónde están los tres parámetros, y dónde lo que se devuelve?',
  gramatica: 'txt',
  texto: "('a -> 'b) -> ('c -> 'a) -> 'c -> 'b\n",
  seLee:
    'Recibe una función de alfa en beta, luego una función de gamma en alfa y luego un gamma, y devuelve un beta.',
  tramos: {
    primera: [enLinea(1, 11)],
    'primera/entra': [enLinea(2, 4)],
    'primera/sale': [enLinea(8, 10)],
    segunda: [enLinea(15, 25)],
    'segunda/entra': [enLinea(16, 18)],
    'segunda/sale': [enLinea(22, 24)],
    flechas: [enLinea(12, 14), enLinea(26, 28), enLinea(32, 34)],
    dato: [enLinea(29, 31)],
    resultado: [enLinea(35, 37)],
  },
  piezas: [
    {
      id: 'primera',
      padre: null,
      nombre: "`('a -> 'b)`",
      categoria: 'ilustracion',
      queEs: 'El primer parámetro, que es una función.',
      porQue: 'Los paréntesis dicen que la flecha de dentro es suya.',
      sinElla: "Sin los paréntesis, `'a -> 'b -> …` serían dos parámetros corrientes, uno detrás de otro.",
    },
    {
      id: 'primera/entra',
      padre: 'primera',
      nombre: "`'a`",
      categoria: 'ilustracion',
      queEs: 'Lo que recibe la primera función. El apóstrofo indica que es una variable de tipo.',
      porQue: "Puede ser cualquier cosa, mientras sea la misma en todos los sitios donde pone `'a`.",
      termino: 'variable-de-tipo',
    },
    {
      id: 'primera/sale',
      padre: 'primera',
      nombre: "`'b`",
      categoria: 'ilustracion',
      queEs: 'Lo que devuelve la primera función.',
      porQue:
        'Tiene otra letra porque no hay ningún motivo para que sea igual que lo que recibe. Puede serlo.',
    },
    {
      id: 'segunda',
      padre: null,
      nombre: "`('c -> 'a)`",
      categoria: 'ilustracion',
      queEs: 'El segundo parámetro, otra función.',
      porQue: 'Se llama antes que la primera, aunque vaya detrás.',
      sinElla: 'La primera recibiría directamente el dato.',
    },
    {
      id: 'segunda/entra',
      padre: 'segunda',
      nombre: "`'c`",
      categoria: 'ilustracion',
      queEs: 'Lo que recibe la segunda, que será el dato.',
      porQue: 'Nadie dice qué es, y puede ser distinto de lo demás.',
    },
    {
      id: 'segunda/sale',
      padre: 'segunda',
      nombre: "`'a`",
      categoria: 'ilustracion',
      queEs: 'Lo que devuelve la segunda. Es la misma letra que recibe la primera.',
      porQue: 'En esta coincidencia está todo lo que el tipo dice sobre componer.',
      sinElla: 'Con una letra distinta, se podría poner detrás una función que no acepta lo que sale.',
    },
    {
      id: 'flechas',
      padre: null,
      nombre: 'Las flechas de fuera',
      categoria: 'ilustracion',
      queEs: 'Hay tres, una por parámetro. Se agrupan por la derecha.',
      porQue: 'Cada una dice que con lo de la izquierda sale lo de la derecha, que a veces es otra función.',
      detalle: [
        "Si se le da solo el primer parámetro, devuelve algo de tipo `('c -> 'a) -> 'c -> 'b`, que es lo que queda al tapar hasta la primera flecha.",
      ],
      termino: 'currificacion',
    },
    {
      id: 'dato',
      padre: null,
      nombre: "`'c`",
      categoria: 'ilustracion',
      queEs: 'El tercer parámetro, el dato.',
      porQue: 'Lleva la letra de lo que recibe la segunda función.',
    },
    {
      id: 'resultado',
      padre: null,
      nombre: "`'b`",
      categoria: 'ilustracion',
      queEs: 'Lo que se devuelve al tener los tres. Está detrás de la última flecha.',
      porQue: 'Es lo que da la primera función, sin tocarlo.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'dato',
      hacia: 'segunda/entra',
      explicacion: 'La misma letra, así que se le puede dar.',
    },
    {
      tipo: 'alimenta',
      desde: 'segunda/sale',
      hacia: 'primera/entra',
      explicacion: 'Lo que da una es lo que recibe la otra.',
    },
    {
      tipo: 'alimenta',
      desde: 'primera/sale',
      hacia: 'resultado',
      explicacion: 'Sale del programa tal como sale de la función.',
    },
    {
      tipo: 'precede',
      desde: 'primera',
      hacia: 'segunda',
      explicacion: 'Se dan en este orden y se llaman en el contrario.',
    },
    {
      tipo: 'describe',
      desde: 'flechas',
      hacia: 'resultado',
      explicacion: 'Lo que hay detrás de la última es lo que queda cuando ya se ha dado todo.',
    },
  ],
  recorridos: [
    {
      id: 'con-un-ejemplo',
      titulo: 'Con dos funciones concretas',
      pasos: [
        { pieza: 'dato', texto: "Pon que `'c` es un texto, el nombre de una ciudad." },
        { pieza: 'segunda', texto: "La segunda función da su número de habitantes. Entonces `'a` es `int`." },
        {
          pieza: 'primera',
          texto:
            "La primera tiene que aceptar un `int`. Por ejemplo, decir si pasa de un millón, y `'b` es `bool`.",
        },
        { pieza: 'resultado', texto: 'Con las tres cosas sale un `bool`, si la ciudad pasa del millón.' },
      ],
    },
  ],
  fuentes: [{ recurso: MILNER, lugar: '§2, pp. 351 y 352' }],
};

export default diseccion;
