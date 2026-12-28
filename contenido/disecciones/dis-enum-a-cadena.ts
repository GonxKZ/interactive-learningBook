import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const n5050 = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const p2996 = (lugar: string) => ({ recurso: '08-paper-2025-childers-p2996r13-reflection', lugar });

const texto = `template <typename E>
    requires std::is_enum_v<E>
constexpr std::string_view nombre(E valor) {
    template for (constexpr auto e : std::define_static_array(enumerators_of(^^E)))
        if (valor == [:e:]) return identifier_of(e);
    return "?";
}
`;

const diseccion: Diseccion = {
  id: 'dis-enum-a-cadena',
  titulo: 'De un valor a su nombre',
  pregunta: '¿Qué líneas se resuelven al compilar, y cuál tiene que esperar a que alguien traiga un estado?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para cualquier enumeración `E`, dado un valor, devuelve el nombre del primer enumerador que valga lo mismo. Si no hay ninguno, una interrogación.',
  tramos: {
    firma: [{ linea: 1, columna: 1, lineaFinal: 3, columnaFinal: 43 }],
    'firma/e': [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 21 }],
    'firma/requires': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 31 }],
    'firma/devuelve': [{ linea: 3, columna: 11, lineaFinal: 3, columnaFinal: 27 }],
    'firma/valor': [{ linea: 3, columna: 37, lineaFinal: 3, columnaFinal: 42 }],
    bucle: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 84 }],
    'bucle/lista': [{ linea: 4, columna: 63, lineaFinal: 4, columnaFinal: 82 }],
    'bucle/e': [{ linea: 4, columna: 19, lineaFinal: 4, columnaFinal: 35 }],
    comparar: [{ linea: 5, columna: 9, lineaFinal: 5, columnaFinal: 53 }],
    'comparar/valor': [{ linea: 5, columna: 22, lineaFinal: 5, columnaFinal: 27 }],
    'comparar/nombre': [{ linea: 5, columna: 36, lineaFinal: 5, columnaFinal: 52 }],
    final: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'firma',
      padre: null,
      nombre: 'La función',
      categoria: 'norma',
      queEs: 'Una plantilla que sirve para todos los `enum`.',
      porQue: 'Se escribe una vez y no hay ninguna lista que mantener.',
      cita: p2996('§3.6'),
    },
    {
      id: 'firma/e',
      padre: 'firma',
      nombre: 'El tipo',
      categoria: 'norma',
      queEs: 'El `enum` por el que se pregunta.',
      porQue: 'Lo deduce el compilador del argumento.',
    },
    {
      id: 'firma/requires',
      padre: 'firma',
      nombre: 'Solo enumeraciones',
      categoria: 'norma',
      queEs: 'Rechaza la llamada si `E` es otra cosa.',
      porQue: 'El error habla de la llamada, y no de lo que hay dentro.',
      sinElla: 'Con un `int`, el error saldría de `enumerators_of`, dentro de la función.',
    },
    {
      id: 'firma/devuelve',
      padre: 'firma',
      nombre: 'Un texto prestado',
      categoria: 'norma',
      queEs: 'Una vista de un texto que ya está en el programa.',
      porQue: 'El nombre se guarda una vez, y nadie lo copia ni lo libera.',
      cita: n5050('§21.4.6, párr. 3'),
    },
    {
      id: 'firma/valor',
      padre: 'firma',
      nombre: 'Lo que llega',
      categoria: 'norma',
      queEs: 'El estado por el que se pregunta.',
      porQue: 'Suele saberse al ejecutar. Es lo único de la función que tiene que esperar.',
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'La lista de enumeradores',
      categoria: 'norma',
      queEs: 'Una copia de la línea de abajo por cada uno.',
      porQue: 'El número de copias sale de la declaración del `enum`.',
      cita: n5050('§8.7, párr. 5'),
    },
    {
      id: 'bucle/lista',
      padre: 'bucle',
      nombre: 'Preguntar cuáles son',
      categoria: 'norma',
      queEs: 'Los enumeradores, en el orden en que se declararon.',
      porQue: 'Aquí está la lista que se escribía dos veces.',
      sinElla: 'Habría que volver a escribir los nombres.',
      cita: n5050('§21.4.11, párr. 15'),
    },
    {
      id: 'bucle/e',
      padre: 'bucle',
      nombre: 'El de esta copia',
      categoria: 'norma',
      queEs: 'El reflejo de un enumerador.',
      porQue: 'De él se sacan dos cosas, el valor y el nombre.',
    },
    {
      id: 'comparar',
      padre: null,
      nombre: 'Una pregunta',
      categoria: 'norma',
      queEs: 'Compara y, si acierta, sale de la función.',
      porQue: 'Es lo que queda en el programa, repetido.',
      cita: p2996('§3.6'),
    },
    {
      id: 'comparar/valor',
      padre: 'comparar',
      nombre: 'El enumerador, como valor',
      categoria: 'norma',
      queEs: '`Estado::andando` en la tercera copia.',
      porQue: 'Está puesto al compilar, y se compara como un número.',
      cita: n5050('§7.5.9, párr. 2.6'),
    },
    {
      id: 'comparar/nombre',
      padre: 'comparar',
      nombre: 'El enumerador, como nombre',
      categoria: 'norma',
      queEs: 'El texto `andando`.',
      porQue: 'Solo llegan al programa los nombres que se piden.',
      cita: n5050('§21.4.6, párr. 3'),
    },
    {
      id: 'final',
      padre: null,
      nombre: 'Si no es ninguno',
      categoria: 'norma',
      queEs: 'La respuesta para un valor sin nombre.',
      porQue: 'Un `enum` puede guardar números que no son de ningún enumerador, como el 77.',
      sinElla: 'La función acabaría sin devolver nada.',
    },
  ],
  fuentes: [p2996('§3.6'), n5050('§21.4.6, §21.4.11 y §8.7')],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'firma/e',
      hacia: 'bucle/lista',
      explicacion: 'Se refleja el tipo que haya llegado.',
    },
    {
      tipo: 'protege',
      desde: 'firma/requires',
      hacia: 'bucle/lista',
      explicacion: 'Solo se pregunta por los enumeradores de algo que los tiene.',
    },
    { tipo: 'alimenta', desde: 'bucle/lista', hacia: 'bucle/e', explicacion: 'Cada copia recibe uno.' },
    {
      tipo: 'necesita',
      desde: 'bucle',
      hacia: 'bucle/lista',
      explicacion: 'De ella sale cuántas copias se hacen.',
    },
    {
      tipo: 'controla',
      desde: 'bucle',
      hacia: 'comparar',
      explicacion: 'Hay tantas preguntas como enumeradores.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/e',
      hacia: 'comparar/valor',
      explicacion: 'El empalme lo convierte en una constante del `enum`.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/e',
      hacia: 'comparar/nombre',
      explicacion: 'Y la función, en un texto.',
    },
    {
      tipo: 'compite',
      desde: 'firma/valor',
      hacia: 'comparar/valor',
      explicacion: 'Lo que llega al ejecutar se compara con lo que se sabía al compilar.',
    },
    {
      tipo: 'alimenta',
      desde: 'comparar/nombre',
      hacia: 'firma/devuelve',
      explicacion: 'Es lo que recibe quien llamó.',
    },
    {
      tipo: 'precede',
      desde: 'comparar',
      hacia: 'final',
      explicacion: 'Solo se llega aquí si han fallado todas.',
    },
    {
      tipo: 'necesita',
      desde: 'firma',
      hacia: 'final',
      explicacion: 'Un `enum` admite más valores que nombres tiene.',
    },
  ],
  recorridos: [
    {
      id: 'preguntar-por-andando',
      titulo: 'Con `Estado::andando`',
      pasos: [
        { pieza: 'firma/e', texto: 'Al compilar, `E` es `Estado`.' },
        { pieza: 'bucle/lista', texto: 'Se le piden sus enumeradores, y son cinco.' },
        { pieza: 'comparar', texto: 'Se escriben cinco líneas como esta. Hasta aquí, todo al compilar.' },
        { pieza: 'firma/valor', texto: 'Al ejecutar llega un 2.' },
        { pieza: 'comparar/valor', texto: 'La tercera línea lo compara con `Estado::andando`, y acierta.' },
        { pieza: 'comparar/nombre', texto: 'El texto estaba ya preparado, y es lo que se devuelve.' },
      ],
    },
  ],
};

export default diseccion;
