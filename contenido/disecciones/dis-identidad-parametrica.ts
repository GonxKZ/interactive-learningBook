import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const WADLER = '08-paper-1989-wadler-theorems-for-free';

const texto = `template <class T>
T igual(T x) {
    return x;
}
`;

const diseccion: Diseccion = {
  id: 'dis-identidad-parametrica',
  titulo: 'Una función que no sabe nada de `T`',
  pregunta: '¿Qué puede devolver, aparte de `x`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Para cualquier tipo T, igual recibe un valor de tipo T y devuelve un valor de tipo T.',
  tramos: {
    parametro: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 18 }],
    retorno: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 2 }],
    nombre: [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 8 }],
    entrada: [{ linea: 2, columna: 9, lineaFinal: 2, columnaFinal: 12 }],
    cuerpo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 14 }],
  },
  piezas: [
    {
      id: 'parametro',
      padre: null,
      nombre: '`class T`',
      categoria: 'norma',
      queEs: 'El tipo que falta. En la teoría se escribe ∀T, «para todo `T`».',
      porQue: 'Dice que la función vale para cualquiera, sin pedirle nada.',
      sinElla: '`T` tendría que ser un tipo concreto, declarado en otro sitio.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'retorno',
      padre: null,
      nombre: 'La `T` de delante',
      categoria: 'norma',
      queEs: 'Lo que devuelve.',
      porQue:
        'Es la misma `T` que la del parámetro. De un valor de un tipo desconocido solo hay una manera de conseguir otro del mismo tipo, y es que te lo den.',
      sinElla: 'No se sabría qué relación hay entre lo que entra y lo que sale.',
      termino: 'parametricidad',
      cita: { recurso: WADLER, lugar: 'págs. 1 y 2' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`igual`',
      categoria: 'norma',
      queEs: 'El nombre.',
      porQue: 'Si solo se enseñara la firma, se podría adivinar.',
    },
    {
      id: 'entrada',
      padre: null,
      nombre: '`T x`',
      categoria: 'norma',
      queEs: 'El único valor de tipo `T` que hay en toda la función.',
      porQue: 'No se puede fabricar otro sin saber algo de `T`.',
      sinElla: 'No habría de dónde sacar lo que se devuelve.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: '`return x;`',
      categoria: 'norma',
      queEs: 'El único cuerpo que respeta la firma, si la función termina y no lanza nada.',
      porQue: 'No hay otra `T` a mano.',
      sinElla:
        'La función acabaría sin devolver nada, y usar lo que devuelve sería comportamiento indefinido.',
      detalle: [
        'En C++ hay trampas. `return T{};` compila, y falla al llamarla con un tipo que no se pueda crear de la nada.',
      ],
      cita: { recurso: N4950, lugar: '§8.7.4, párr. 4' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'parametro', hacia: 'retorno', explicacion: 'Es la misma `T`.' },
    { tipo: 'alimenta', desde: 'parametro', hacia: 'entrada', explicacion: 'Es la misma `T`.' },
    {
      tipo: 'necesita',
      desde: 'cuerpo',
      hacia: 'entrada',
      explicacion: 'Es lo único que se puede devolver.',
    },
    {
      tipo: 'necesita',
      desde: 'cuerpo',
      hacia: 'retorno',
      explicacion: 'Tiene que devolver algo de este tipo.',
    },
    { tipo: 'describe', desde: 'nombre', hacia: 'cuerpo', explicacion: 'Dice lo que hace.' },
  ],
  recorridos: [
    {
      id: 'buscar',
      titulo: 'Buscar otra cosa que devolver',
      pasos: [
        { pieza: 'retorno', texto: 'Hace falta un valor de tipo `T`.' },
        { pieza: 'parametro', texto: 'De `T` no se sabe nada. Ni sumar, ni comparar, ni crear uno.' },
        { pieza: 'entrada', texto: 'Solo hay uno, y se llama `x`.' },
        { pieza: 'cuerpo', texto: 'Se devuelve ese.' },
      ],
    },
  ],
  fuentes: [
    { recurso: WADLER, lugar: 'págs. 1 y 2' },
    { recurso: N4950, lugar: '§8.7.4' },
  ],
};

export default diseccion;
