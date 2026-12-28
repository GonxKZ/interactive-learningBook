import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 15,
  creencia: 'Objetos, funcional, orientado a datos y ECS son etapas, y al llegar a una se dejan las otras.',
  porQueConvence:
    'Las charlas y los artículos suelen contar una mudanza, de lo que se hacía a lo que se hace ahora, y casi siempre con razón en su caso. Además cada manera trae sus palabras, y quien las usa parece estar en un bando.',
  reto: {
    situacion:
      'La pecera tiene 200 partículas de tres clases que se empujan entre ellas. Un programa lleva las chispas y el humo en las tablas de un ECS y la metralla en objetos con una función virtual. Los otros cinco llevan todas las partículas de la misma manera, cada uno la suya. Se mueven veinte fotogramas y se calcula la huella de los bits de todas.',
    pregunta: '¿Cuántos de los seis programas dan la misma huella?',
    opciones: [
      {
        texto: 'Cinco: la mezcla da otra',
        razonamiento:
          'Cada mitad mueve sus partículas en otro momento, y las de una empujan a las de la otra. Pero los empujones se calculan antes de mover a ninguna, con las posiciones de todas.',
        ocurriria: {
          clase: 'exito',
          salida: { contiene: '5 f76c99d074043a3cda03e6befadf7b290055e0b1cea53d31fe9ea2f4fa818505' },
        },
      },
      {
        texto: 'Los seis',
        razonamiento:
          'El orden en que se mueven da igual si los empujones ya están calculados, y las cuentas de cada partícula son las mismas en las dos mitades.',
        ocurriria: {
          clase: 'exito',
          salida: { contiene: '6 f76c99d074043a3cda03e6befadf7b290055e0b1cea53d31fe9ea2f4fa818505' },
        },
      },
    ],
  },
  contraejemplo: {
    ejemplo: 'cinco-arquitecturas/pecera',
    paso: 'tres-clases',
    archivo: 'mezcla.cpp',
  },
  queHaPasado:
    'El programa mezclado llama a los sistemas del ECS y después recorre sus objetos. Las dos mitades usan la misma función para rebotar, que recibe una posición y una velocidad y no sabe dónde estaban guardadas. Todas las partículas acaban con los mismos bits que en los otros cinco.',
  verdad:
    'Se puede elegir una manera para cada parte del programa. Donde hay cien mil cosas iguales se juntan los datos, donde hay una distinta de todas va bien un objeto, y las cuentas pueden ser funciones que no guardan nada.',
  dondeSeRompe:
    'En la frontera. Si algo tiene que estar en los dos lados hay que copiarlo, y si una mitad necesita lo que la otra acaba de cambiar, el orden de las llamadas pasa a importar.',
  citas: [
    { recurso: '15_lib_2018_fabian_dodbook_01_data_oriented_design', lugar: '«Data-Oriented Design»' },
    { recurso: '15_pap_2018_nikolov_oop_is_dead_long_live_dod_cppcon', lugar: 'pp. 43 y 45' },
  ],
});
