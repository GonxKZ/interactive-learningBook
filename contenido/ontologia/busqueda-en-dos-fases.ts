import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'busqueda-en-dos-fases',
  nombre: 'búsqueda en dos fases',
  ingles: 'two-phase name lookup',
  variantes: ['búsqueda de dos fases', 'two-phase lookup'],
  necesidad:
    'En una plantilla hay nombres que se pueden entender al leerla y otros que dependen de un tipo que aún no se sabe.',
  definicion:
    'La regla de C++ por la que los nombres que no dependen de los parámetros se buscan al leer la plantilla, y los que dependen, al instanciarla.',
  frontera:
    'En la segunda fase no se vuelve a buscar todo. Se añaden las funciones del espacio de nombres del argumento, y una declarada después para un `double` no aparece.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'En todas las plantillas.' },
    java: { noExiste: 'El cuerpo se comprueba entero al escribirlo.' },
    python: { noExiste: 'Los nombres se buscan al ejecutar.' },
    rust: { noExiste: 'El cuerpo se comprueba entero al escribirlo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'instanciacion', vinculo: 'presupone', explicacion: 'La segunda fase ocurre entonces.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.8.1, párr. 1' },
    { recurso: '08-spec-2026-eel-temp-res', lugar: '[temp.res.general], párr. 1' },
  ],
});
