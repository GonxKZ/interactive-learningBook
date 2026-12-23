import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const PARENT = '07-paper-2017-sean-parent-runtime-polymorphism';

const texto = `class Dibujable {
    struct Concepto {
        virtual void pintar() const = 0;
    };
    template <typename T>
    struct Modelo final : Concepto {
        void pintar() const override { dibujar(dato); }
        T dato;
    };
    std::unique_ptr<Concepto> dentro_;
public:
    template <typename T> Dibujable(T x);
};
`;

const diseccion: Diseccion = {
  id: 'dis-concepto-y-modelo',
  titulo: 'Una caja con todo lo que lleva dentro',
  pregunta: '¿Dónde está el tipo, y dónde ya no está?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un Dibujable guarda un puntero a un Concepto, y lo que hay al otro lado es un Modelo del tipo que le hayan dado.',
  tramos: {
    concepto: [
      { linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 22 },
      { linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 41 },
    ],
    modelo: [
      { linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 26 },
      { linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 37 },
    ],
    encargo: [{ linea: 7, columna: 9, lineaFinal: 7, columnaFinal: 56 }],
    dato: [{ linea: 8, columna: 9, lineaFinal: 8, columnaFinal: 16 }],
    puntero: [{ linea: 10, columna: 5, lineaFinal: 10, columnaFinal: 39 }],
    constructor: [{ linea: 12, columna: 5, lineaFinal: 12, columnaFinal: 42 }],
  },
  piezas: [
    {
      id: 'concepto',
      padre: null,
      nombre: '`Concepto`',
      categoria: 'ilustracion',
      queEs: 'Lo que se le va a pedir a cualquier cosa que se guarde.',
      porQue: 'No menciona ningún tipo, y por eso sirve para todos.',
      sinElla: 'No habría una manera común de manejar lo de dentro.',
      cita: { recurso: PARENT, lugar: 'pág. 260' },
    },
    {
      id: 'modelo',
      padre: null,
      nombre: '`Modelo<T>`',
      categoria: 'ilustracion',
      queEs: 'Una clase por cada tipo que se guarde.',
      porQue: 'La escribe el compilador. Nadie hereda de `Concepto` a mano.',
      sinElla: 'Habría que escribir una clase para envolver cada tipo.',
      cita: { recurso: PARENT, lugar: 'pág. 260' },
    },
    {
      id: 'encargo',
      padre: null,
      nombre: '`pintar`',
      categoria: 'norma',
      queEs: 'Le pasa el encargo a la función del tipo.',
      porQue: 'Aquí `T` se sabe, y `dibujar` se busca para él.',
      sinElla: '`Modelo` sería una clase abstracta y no se podría crear.',
      detalle: ['Si el tipo no tiene ninguna función `dibujar`, el error sale aquí, al guardarlo.'],
      termino: 'despacho-dinamico',
      cita: { recurso: CPP23, lugar: '§11.7.3' },
    },
    {
      id: 'dato',
      padre: null,
      nombre: '`dato`',
      categoria: 'norma',
      queEs: 'El objeto de verdad, entero.',
      porQue: 'Es suyo. No es un puntero a algo de otro.',
      sinElla: 'No se habría guardado nada.',
    },
    {
      id: 'puntero',
      padre: null,
      nombre: '`dentro_`',
      categoria: 'norma',
      queEs: 'Lo único que hay en la caja, un puntero.',
      porQue: 'Los modelos miden distinto según lo que guarden, y la caja tiene que medir siempre lo mismo.',
      sinElla: 'No se podrían poner cajas con cosas distintas en el mismo vector.',
    },
    {
      id: 'constructor',
      padre: null,
      nombre: 'El constructor',
      categoria: 'norma',
      queEs: 'El sitio donde se olvida el tipo.',
      porQue: 'Recibe un `T`, crea un `Modelo<T>` y se queda con un puntero a `Concepto`.',
      sinElla: 'No habría manera de meter nada.',
      termino: 'borrado-de-tipos',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'constructor', hacia: 'modelo', explicacion: 'Le da el tipo y el objeto.' },
    { tipo: 'describe', desde: 'concepto', hacia: 'modelo', explicacion: 'Dice qué tiene que saber hacer.' },
    { tipo: 'alimenta', desde: 'dato', hacia: 'encargo', explicacion: 'Es lo que se dibuja.' },
    { tipo: 'apunta', desde: 'puntero', hacia: 'modelo', explicacion: 'Hay uno, y no se sabe de qué tipo.' },
    { tipo: 'necesita', desde: 'puntero', hacia: 'concepto', explicacion: 'Es lo único que conoce.' },
  ],
  recorridos: [
    {
      id: 'al-guardar',
      titulo: 'Se guarda un círculo',
      pasos: [
        { pieza: 'constructor', texto: '`T` es `Circulo`.' },
        { pieza: 'modelo', texto: 'El compilador escribe `Modelo<Circulo>`.' },
        { pieza: 'dato', texto: 'El círculo se mueve dentro.' },
        { pieza: 'puntero', texto: 'Queda un puntero a `Concepto`. Aquí ya no se sabe que era un círculo.' },
      ],
    },
    {
      id: 'al-dibujar',
      titulo: 'Se dibuja',
      pasos: [
        { pieza: 'puntero', texto: 'Se sigue el puntero.' },
        { pieza: 'concepto', texto: 'Se le pide `pintar`.' },
        { pieza: 'encargo', texto: 'La tabla del objeto lleva a esta, la de `Modelo<Circulo>`.' },
        { pieza: 'dato', texto: 'Y se dibuja el círculo.' },
      ],
    },
  ],
  fuentes: [{ recurso: PARENT, lugar: 'pág. 260' }],
};

export default diseccion;
