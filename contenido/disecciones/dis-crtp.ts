import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename D>
struct Figura {
    double doble() const {
        return 2 * static_cast<D const&>(*this).area();
    }
};
struct Cuadrado : Figura<Cuadrado> {
    double area() const { return lado * lado; }
    double lado;
};
`;

const diseccion: Diseccion = {
  id: 'dis-crtp',
  titulo: 'Una clase que se nombra a sí misma',
  pregunta: '¿Cómo puede heredar de algo que lleva su nombre dentro?',
  gramatica: 'cpp',
  texto,
  seLee: 'Un Cuadrado hereda de Figura de Cuadrado, que le da la función doble a partir de su area.',
  tramos: {
    base: [
      { linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 22 },
      { linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 16 },
    ],
    molde: [{ linea: 4, columna: 20, lineaFinal: 4, columnaFinal: 48 }],
    llamada: [{ linea: 4, columna: 48, lineaFinal: 4, columnaFinal: 55 }],
    derivada: [{ linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 35 }],
    area: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 48 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`Figura`',
      categoria: 'norma',
      queEs: 'Una plantilla que va a hacer de clase base.',
      porQue: '`D` es la clase que hereda. No se sabe cuál, y da igual.',
      termino: 'plantilla-de-clase',
    },
    {
      id: 'molde',
      padre: null,
      nombre: '`static_cast<D const&>(*this)`',
      categoria: 'norma',
      queEs: 'El mismo objeto, visto como un `D`.',
      porQue:
        'Dentro de `Figura` solo se sabe que hay un `Figura`. Quien hereda ha dicho que es un `D`, y se le cree.',
      sinElla: '`area` no existe en `Figura`, y no compilaría.',
      detalle: [
        'No se comprueba al ejecutar. Si alguien ha puesto el nombre de otra clase, es comportamiento indefinido.',
      ],
      cita: { recurso: CPP23, lugar: '§7.6.1.9, párr. 2' },
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`.area()`',
      categoria: 'norma',
      queEs: 'Una llamada corriente a `Cuadrado::area`.',
      porQue: 'El tipo ya se sabe, y el compilador puede copiarla aquí.',
      termino: 'despacho-estatico',
    },
    {
      id: 'derivada',
      padre: null,
      nombre: '`Cuadrado : Figura<Cuadrado>`',
      categoria: 'norma',
      queEs: 'La clase, con una base que lleva su nombre.',
      porQue:
        'Al llegar a los dos puntos `Cuadrado` ya está declarada, aunque sin terminar. Para nombrarla en la base basta.',
      detalle: [
        'Las funciones de `Figura` no se escriben hasta que alguien las usa, y para entonces la clase está completa.',
      ],
      termino: 'crtp',
      cita: { recurso: CPP23, lugar: '§13.9.2' },
    },
    {
      id: 'area',
      padre: null,
      nombre: '`area`',
      categoria: 'ilustracion',
      queEs: 'Lo que la base espera encontrar.',
      porQue:
        'No lleva `virtual`. Que haga falta no está escrito en ningún sitio, salvo en el cuerpo de `doble`.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'derivada', hacia: 'base', explicacion: 'Su nombre es el argumento `D`.' },
    { tipo: 'controla', desde: 'base', hacia: 'molde', explicacion: '`D` es el tipo al que se convierte.' },
    { tipo: 'alimenta', desde: 'molde', hacia: 'llamada', explicacion: 'Con ese tipo se busca `area`.' },
    { tipo: 'apunta', desde: 'llamada', hacia: 'area', explicacion: 'Es esta, y se sabe al compilar.' },
  ],
  recorridos: [
    {
      id: 'al-llamar',
      titulo: 'Un cuadrado de lado 3',
      pasos: [
        { pieza: 'derivada', texto: '`c.doble()` no está en `Cuadrado`. Se busca en su base.' },
        { pieza: 'base', texto: 'Está en `Figura<Cuadrado>`, donde `D` es `Cuadrado`.' },
        { pieza: 'molde', texto: 'El objeto se mira como `Cuadrado`.' },
        { pieza: 'area', texto: 'Da 9.' },
        { pieza: 'llamada', texto: 'Dos veces 9 son 18. No se ha leído ninguna tabla.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§13.9.2 y §7.6.1.9' }],
};

export default diseccion;
