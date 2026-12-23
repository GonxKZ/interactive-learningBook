import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int const k = 7;
char* p = (char*)&k;
`;

const diseccion: Diseccion = {
  id: 'dis-molde-de-c',
  titulo: 'Un molde de C que hace dos cosas',
  pregunta: '¿Cuántas cosas cambia este paréntesis?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Se toma la dirección de k, que apunta a un entero constante, y se guarda como puntero a un char que se puede cambiar.',
  tramos: {
    constante: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 10 }],
    direccion: [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 20 }],
    molde: [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 18 }],
    destino: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 8 }],
  },
  piezas: [
    {
      id: 'constante',
      padre: null,
      nombre: '`const`',
      categoria: 'norma',
      queEs: '`k` no se puede cambiar.',
      porQue: 'Escribir en ella por otro camino es comportamiento indefinido.',
      sinElla: 'El molde haría una cosa menos.',
      termino: 'calificador-cv',
      cita: { recurso: CPP23, lugar: '§9.2.9.2, párr. 4' },
    },
    {
      id: 'direccion',
      padre: null,
      nombre: '`&k`',
      categoria: 'norma',
      queEs: 'Un `int const*`.',
      porQue: 'Lleva el `const` en el tipo, y así el compilador puede vigilar.',
      termino: 'puntero',
    },
    {
      id: 'molde',
      padre: null,
      nombre: '`(char*)`',
      categoria: 'norma',
      queEs: 'El molde de C.',
      porQue:
        'Prueba cinco combinaciones en orden y se queda con la primera que encaja. Aquí es la quinta, un `reinterpret_cast` seguido de un `const_cast`.',
      sinElla: 'No compilaría.',
      detalle: [
        '`const_cast` no puede cambiar `int` por `char`.',
        '`static_cast` tampoco, ni solo ni con un `const_cast` detrás.',
        '`reinterpret_cast` solo no puede quitar el `const`.',
      ],
      termino: 'molde-con-nombre',
      cita: { recurso: CPP23, lugar: '§7.6.3, párr. 4' },
    },
    {
      id: 'destino',
      padre: null,
      nombre: '`char* p`',
      categoria: 'norma',
      queEs: 'Un puntero que deja escribir.',
      porQue: 'Ya no queda en él nada de lo que se sabía de `k`.',
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'constante', hacia: 'direccion', explicacion: 'Pasa al tipo del puntero.' },
    { tipo: 'alimenta', desde: 'direccion', hacia: 'molde', explicacion: 'Es lo que se convierte.' },
    {
      tipo: 'alimenta',
      desde: 'molde',
      hacia: 'destino',
      explicacion: 'Da un puntero de otro tipo y sin `const`.',
    },
  ],
  recorridos: [
    {
      id: 'los-intentos',
      titulo: 'Lo que prueba',
      pasos: [
        { pieza: 'direccion', texto: 'Se parte de un `int const*`.' },
        {
          pieza: 'molde',
          texto:
            '`const_cast` no puede cambiar el tipo, `static_cast` no puede pasar de `int` a `char`, y `reinterpret_cast` no puede quitar el `const`. Con los dos juntos sí.',
        },
        { pieza: 'destino', texto: 'Sale un `char*`, sin ningún aviso.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.6.3, párr. 4' }],
};

export default diseccion;
