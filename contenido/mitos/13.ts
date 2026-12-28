import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 13,
  creencia: 'Un concepto comprueba que un tipo hace lo que tiene que hacer.',
  porQueConvence:
    'Se llama `std::strict_weak_order`, y si le das algo que no se puede comparar el programa no compila. Con ese nombre y ese comportamiento, lo natural es pensar que ha mirado si es un orden.',
  reto: {
    situacion:
      'Hay un vector con cuarenta sietes y un uno, y se ordena con `std::ranges::sort`. El comparador contesta con `<=`, así que dos sietes van los dos antes que el otro. `sort` pide `std::strict_weak_order`.',
    pregunta: '¿Dónde se para esto?',
    opciones: [
      {
        texto: 'No compila',
        razonamiento:
          'El comparador no es un orden débil estricto, y el concepto que lo pide lleva ese nombre.',
        ocurriria: { clase: 'no-compila', diagnostico: 'constraints not satisfied' },
      },
      {
        texto: 'Compila y ordena',
        razonamiento:
          'Dos números iguales quedan juntos en cualquier orden, así que da lo mismo `<` que `<=`.',
        ocurriria: { clase: 'exito', salida: { contiene: '1 ... 7' } },
      },
      {
        texto: 'Compila y se sale del vector',
        razonamiento:
          'El concepto solo ha mirado que el comparador se puede llamar con dos enteros. `sort` se fía de lo demás.',
        ocurriria: { clase: 'muere-por', senal: 'SIGSEGV' },
      },
    ],
  },
  contraejemplo: { ejemplo: 'conceptos/orden', paso: 'orden', archivo: 'orden.cpp' },
  queHaPasado:
    'El concepto ha preguntado si el comparador se puede llamar con dos `int` y si lo que contesta sirve de condición. Con `<=` es que sí a las dos cosas. Después, `sort` busca el primer elemento que no vaya antes que el de referencia, y como cada 7 va antes que los otros, no lo encuentra y sigue leyendo detrás del vector.',
  verdad:
    'Un [[concepto]] comprueba qué se puede escribir con un tipo y qué tipos salen. Lo que significan esas operaciones es un [[requisito-semantico|requisito semántico]], está escrito en la documentación y lo tiene que cumplir quien escribe el tipo.',
  dondeSeRompe:
    'Con un `Numero` cuya suma no sume, con un `==` que se deje un miembro, con un `<` entre números con coma cuando hay un `NaN` y con un comparador que lleve `<=`. En todos ellos el concepto contesta que sí.',
  citas: [
    { recurso: CPP23, lugar: '§18.7.7, párr. 1' },
    { recurso: CPP23, lugar: '§16.4.5.11, párrs. 1 y 2' },
    { recurso: CPP23, lugar: '§27.8.1, párrs. 3 y 4' },
  ],
});
