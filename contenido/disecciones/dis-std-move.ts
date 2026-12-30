import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `template <class T>
constexpr std::remove_reference_t<T>&& move(T&& t) noexcept {
    return static_cast<std::remove_reference_t<T>&&>(t);
}
`;

const diseccion: Diseccion = {
  id: 'dis-std-move',
  titulo: '`std::move`, entero',
  pregunta: '¿Dónde está el trozo que mueve?',
  gramatica: 'cpp',
  texto,
  seLee: 'Reciba lo que reciba, devuelve una referencia a rvalue que designa el mismo objeto.',
  tramos: {
    plantilla: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 19 }],
    funcion: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 60 }],
    'funcion/devuelve': [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 39 }],
    'funcion/parametro': [{ linea: 2, columna: 45, lineaFinal: 2, columnaFinal: 50 }],
    cuerpo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 57 }],
    'cuerpo/molde': [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 56 }],
    'cuerpo/quitar': [{ linea: 3, columna: 24, lineaFinal: 3, columnaFinal: 50 }],
    'cuerpo/nombre': [{ linea: 3, columna: 54, lineaFinal: 3, columnaFinal: 55 }],
  },
  piezas: [
    {
      id: 'plantilla',
      padre: null,
      nombre: 'Para cualquier tipo',
      categoria: 'norma',
      queEs: 'Una plantilla. `T` se deduce de lo que se le dé.',
      porQue: 'La misma función sirve para un `int`, un `std::string` o una clase tuya.',
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La primera línea',
      categoria: 'norma',
      queEs: 'Una función que se puede ejecutar al compilar y que no lanza excepciones.',
      porQue: 'No hace nada que pueda fallar.',
      cita: cpp23('§22.2.4, párr. 9'),
    },
    {
      id: 'funcion/devuelve',
      padre: 'funcion',
      nombre: 'Lo que devuelve',
      categoria: 'norma',
      queEs: 'Una referencia a rvalue, siempre.',
      porQue: 'La llamada a una función que devuelve una `T&&` es un xvalue, y de eso se trata.',
      sinElla: 'Con un solo `&`, la llamada sería un lvalue y no habría servido de nada.',
      termino: 'referencia-a-rvalue',
      cita: cpp23('§7.2.1, párr. 4.2'),
    },
    {
      id: 'funcion/parametro',
      padre: 'funcion',
      nombre: '`T&& t`',
      categoria: 'norma',
      queEs: 'Un parámetro que admite cualquier cosa, variable o temporal.',
      porQue:
        'En una plantilla, los dos `&` detrás de `T` no son una referencia a rvalue corriente. Se adaptan a lo que llegue.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Una sola línea, con un molde.',
      porQue: 'No hay nada más. No copia, no vacía y no llama a ningún constructor.',
    },
    {
      id: 'cuerpo/molde',
      padre: 'cuerpo',
      nombre: 'El molde',
      categoria: 'norma',
      queEs: 'Convierte el lvalue `t` en un xvalue del mismo objeto.',
      porQue: 'Es un cambio de categoría, que solo ve el compilador. En el ejecutable no deja nada.',
      sinElla: '`t` es un nombre, y una referencia a rvalue no se liga a un lvalue. No compilaría.',
      termino: 'xvalue',
    },
    {
      id: 'cuerpo/quitar',
      padre: 'cuerpo/molde',
      nombre: '`remove_reference_t`',
      categoria: 'norma',
      queEs: 'El tipo sin la referencia, si la llevaba.',
      porQue:
        'Al darle una variable, `T` se deduce como `Serie&`. Sin quitar ese `&`, `T&&` volvería a ser `Serie&`.',
      sinElla: 'Con una variable devolvería un lvalue, que es lo que ya había.',
    },
    {
      id: 'cuerpo/nombre',
      padre: 'cuerpo/molde',
      nombre: '`t`',
      categoria: 'norma',
      queEs: 'El nombre del parámetro. Un lvalue, como todos.',
      porQue: 'Designa el objeto que se le ha dado, y sigue siendo ese después del molde.',
      termino: 'lvalue',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'plantilla',
      hacia: 'funcion/parametro',
      explicacion: 'Al ser `T` deducido, el parámetro admite lvalues y rvalues.',
    },
    {
      tipo: 'transforma',
      desde: 'cuerpo/molde',
      hacia: 'cuerpo/nombre',
      explicacion: 'De un lvalue saca un xvalue.',
    },
    {
      tipo: 'necesita',
      desde: 'cuerpo/molde',
      hacia: 'cuerpo/quitar',
      explicacion: 'Para que salga siempre una referencia a rvalue.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuerpo/molde',
      hacia: 'funcion/devuelve',
      explicacion: 'Es lo que se devuelve.',
    },
    {
      tipo: 'describe',
      desde: 'funcion/devuelve',
      hacia: 'funcion',
      explicacion: 'Decide la categoría de la llamada.',
    },
    {
      tipo: 'alimenta',
      desde: 'funcion/parametro',
      hacia: 'cuerpo/nombre',
      explicacion: 'Es el objeto que se ha dado.',
    },
    { tipo: 'precede', desde: 'funcion', hacia: 'cuerpo', explicacion: 'Toda la función es esta línea.' },
  ],
  recorridos: [
    {
      id: 'mover-una-serie',
      titulo: 'Llamar a `std::move(a)`',
      pasos: [
        { pieza: 'funcion/parametro', texto: '`a` es una variable de tipo `Serie`, y `T` sale `Serie&`.' },
        { pieza: 'cuerpo/quitar', texto: 'Se le quita el `&` y queda `Serie`.' },
        { pieza: 'cuerpo/molde', texto: '`static_cast<Serie&&>(t)`. Un xvalue que designa a `a`.' },
        { pieza: 'funcion/devuelve', texto: 'Sale una `Serie&&`. `a` está como estaba.' },
      ],
    },
  ],
  fuentes: [
    cpp23('§22.2.4, párr. 9'),
    { recurso: '07-paper-2002-hinnant-n1377-move-semantics', lugar: '«Returning A&&»' },
  ],
};

export default diseccion;
