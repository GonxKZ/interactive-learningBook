import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 5,
  creencia: 'Crear un objeto es pedir memoria, y destruirlo es liberarla.',
  porQueConvence:
    'Es lo que se ve. Se escribe `new` y aparece un objeto; se escribe `delete` y se recupera la memoria. En Java ni siquiera hay una segunda palabra, porque la memoria vuelve sola. Si dos cosas pasan siempre a la vez, parecen la misma.',
  reto: {
    situacion:
      'Un programa pide a `operator new` el sitio de una `Particula`. En esos bytes construye una partícula, la destruye, y lo repite hasta tres veces. Las tres avisan al nacer y al morir. Al final libera el sitio y escribe cuántas veces se ha pedido memoria.',
    pregunta: '¿Qué número escribe?',
    opciones: [
      {
        texto: '3',
        razonamiento: 'Han nacido tres objetos. Si crear es pedir memoria, se ha pedido tres veces.',
        ocurriria: { clase: 'exito', salida: { patron: 'peticiones de memoria: 3$' } },
      },
      {
        texto: '1',
        razonamiento:
          'La memoria se pidió antes del bucle. Dentro solo se construye y se destruye, y para eso basta con el sitio.',
        ocurriria: { clase: 'exito', salida: { patron: 'peticiones de memoria: 1$' } },
      },
      {
        texto: 'Ninguno, porque muere en la segunda vuelta',
        razonamiento:
          'Destruir la primera partícula habría liberado su memoria, y la segunda no tendría dónde ir.',
        ocurriria: { clase: 'muere-por', senal: 'SIGABRT' },
      },
    ],
  },
  contraejemplo: { ejemplo: 'construir-y-destruir/una-peticion', paso: 'ejecutar', archivo: 'tres.cpp' },
  queHaPasado:
    'Se ha pedido memoria una vez. En los mismos cuatro bytes han vivido tres partículas, una detrás de otra, y cada una ha tenido su [[constructor|constructor]] y su [[destructor|destructor]]. Entre una y la siguiente había sitio y no había ningún objeto.',
  verdad:
    'Pedir memoria, construir, destruir y liberar son cuatro operaciones. Una [[expresion-new|expresión new]] hace las dos primeras y `delete`, las otras dos.',
  dondeSeRompe:
    'Con un `int` o una `struct` de números casi no se nota, porque construir y destruir no ejecutan nada. Se nota en cuanto el tipo tiene un constructor o un destructor que hacen algo. Así trabajan `std::vector`, que tiene sitio de sobra sin objetos dentro, y las arenas, que liberan de golpe el sitio de muchos objetos sin destruir ninguno.',
  citas: [
    { recurso: CPP23, lugar: '§6.7.3, párr. 1 y 5' },
    { recurso: CPP23, lugar: '§7.6.2.8, párr. 11' },
    { recurso: CPP23, lugar: '§7.6.2.9, párr. 6 y 7' },
  ],
});
