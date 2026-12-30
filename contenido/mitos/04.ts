import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 4,
  creencia: 'Referencia, puntero, dirección e identificador son cuatro maneras de decir lo mismo.',
  porQueConvence:
    'Las cuatro sirven para llegar a un objeto, y en el código que genera el compilador acaban casi siempre en una dirección. En la conversación se cambian unas por otras y la gente se entiende.',
  reto: {
    situacion:
      'Hay dos enteros, `casa`, que vale 10, y `visita`, que vale 20. Se declaran `int& marcador = casa;` e `int* flecha = &casa;`. Después se hace lo mismo con los dos, `marcador = visita;` y `flecha = &visita;`. Por último, `*flecha = 99;`. El programa escribe `casa`, `visita` y `marcador`.',
    pregunta: '¿Qué tres números salen?',
    opciones: [
      {
        texto: '10 99 99',
        razonamiento:
          'Si una referencia fuera un puntero, `marcador = visita;` la haría señalar a `visita`, y los dos acabarían viendo el 99.',
        ocurriria: { clase: 'exito', salida: { patron: '^10 99 99$' } },
      },
      {
        texto: '10 99 20',
        razonamiento:
          'Si `marcador` fuera una variable aparte con su propio número, se quedaría con una copia del 20 y `casa` seguiría igual.',
        ocurriria: { clase: 'exito', salida: { patron: '^10 99 20$' } },
      },
      {
        texto: '20 99 20',
        razonamiento:
          '`marcador` es otro nombre de `casa`, así que `marcador = visita;` escribe un 20 en `casa`. El puntero sí se ha movido.',
        ocurriria: { clase: 'exito', salida: { patron: '^20 99 20$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'referencias/mito', paso: 'ejecutar' },
  queHaPasado:
    'La misma línea ha hecho dos cosas distintas. `marcador = visita;` ha copiado un número en `casa`, porque una [[referencia]] se queda para siempre con el objeto que se le dio al nacer. `flecha = &visita;` ha cambiado lo que guarda el [[puntero]], y `casa` ni se ha enterado.',
  verdad:
    'Un identificador es una palabra del programa, una referencia es otro nombre para un objeto, un puntero es un objeto que guarda dónde está otro, y una dirección es el sitio.',
  dondeSeRompe:
    'Se rompe en cuanto se intenta cambiar a cuál se refiere, preguntar si hay alguno, sumarle uno o hacer un array de ellos. Con un puntero se puede todo eso y con una referencia, nada. También se rompe al revés, porque un objeto puede tener varios nombres o ninguno, y el que devuelve `new` no tiene ninguno.',
  citas: [
    { recurso: CPP23, lugar: '§9.3.4.3, párrs. 1, 4 y 5' },
    { recurso: CPP23, lugar: '§9.4.4, párr. 2' },
    { recurso: CPP23, lugar: '§6.8.4, párr. 3' },
    { recurso: CPP23, lugar: '§5.10, párr. 1' },
  ],
});
