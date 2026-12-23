import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 2,
  creencia: 'C++ contiene todo C y le añade cosas. Un programa de C es también un programa de C++.',
  porQueConvence:
    'Casi todo lo que se escribe el primer mes compila en los dos. C++ salió de C, usa sus mismas llaves, sus punteros y sus funciones, y hay cursos que lo resumen así. En las diapositivas de uno del MIT pone que, «en general», un compilador de C++ puede con el código de C.',
  reto: {
    situacion:
      'Este archivo tiene un array de 99 `int` que se llama `mesa` y, dentro de `main`, una `struct` que se llama igual. Se compila primero como C23 y después como C++23, con `-Wall -Wextra -Wpedantic`. Ninguno de los dos dice nada. Se ejecutan los dos programas, el de C y luego el de C++.',
    pregunta: '¿Qué escriben?',
    opciones: [
      {
        texto: 'Los dos 396, lo que ocupa el array',
        razonamiento:
          'Dentro de `sizeof` no pone `struct`, así que parece que solo puede referirse a la variable.',
        ocurriria: { clase: 'exito', salida: { patron: '^396\\n396$' } },
      },
      {
        texto: 'Los dos 4, lo que ocupa la `struct`',
        razonamiento:
          'Lo que se declara más adentro tapa a lo de fuera. Es la regla de casi todos los nombres.',
        ocurriria: { clase: 'exito', salida: { patron: '^4\\n4$' } },
      },
      {
        texto: 'El de C, 396, y el de C++, 4',
        razonamiento: 'Cada lenguaje entiende el nombre `mesa` a su manera.',
        ocurriria: { clase: 'exito', salida: { patron: '^396\\n4$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'c-frente-a-cpp/mesa', paso: 'uno-y-otro', archivo: 'mesa.c' },
  queHaPasado:
    'En C, los nombres que van detrás de `struct` están en una lista aparte, así que `mesa` a secas es el array, 99 por 4 bytes. En C++ la `struct` crea un tipo que se llama `mesa`, y como está más adentro tapa al array. Los dos compiladores han hecho lo que les manda su norma.',
  verdad:
    'C y C++ comparten la mayor parte de lo que se escribe a diario, y ninguno de los dos contiene al otro.',
  dondeSeRompe:
    'En pensar que lo peor que puede pasar es que no compile. Un programa puede ser correcto en los dos lenguajes y querer decir cosas distintas. La norma de C++ dedica un apartado a la lista de diferencias, y este caso es uno de los que cuenta.',
  citas: [
    { recurso: CPP23, lugar: '§C.6.7, párr. 1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.3, párr. 1' },
    { recurso: '07-course-2014-mit-6s096-lec04', lugar: 'diapositiva 18' },
  ],
});
