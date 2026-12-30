import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 11,
  creencia:
    '`auto` quita el tipado estático, y `const`, `constexpr`, `consteval` y `constinit` son cuatro maneras de decir constante.',
  porQueConvence:
    'En una línea con `auto` no hay ningún tipo a la vista, igual que en Python. Y las cuatro palabras empiezan igual, se ponen en el mismo sitio y a menudo se puede cambiar una por otra sin que el compilador diga nada.',
  reto: {
    situacion:
      'Un programa empieza con `auto total = 0;`. Después recorre tres precios, 1.5, 2.5 y 3.5, y con cada uno hace `total += precio;`. Al final escribe `total`.',
    pregunta: '¿Qué escribe?',
    opciones: [
      {
        texto: '7.5',
        razonamiento: 'Si `auto` dejara la variable sin tipo, al sumarle decimales pasaría a tenerlos.',
        ocurriria: { clase: 'exito', salida: { patron: '^7\\.5$' } },
      },
      {
        texto: '7',
        razonamiento:
          'Si `total` es un `int`, se podría pensar que suma los tres precios y al final tira los decimales.',
        ocurriria: { clase: 'exito', salida: { patron: '^7$' } },
      },
      {
        texto: '6',
        razonamiento:
          '`total` es un `int` desde la primera línea, porque 0 es un `int`. Los decimales se pierden en cada vuelta, al guardar.',
        ocurriria: { clase: 'exito', salida: { patron: '^6$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'deduccion-con-auto/una-vez', paso: 'recorta', archivo: 'recorta.cpp' },
  queHaPasado:
    'El [[especificador-auto|auto]] ha puesto un `int`, y ya no se ha movido de ahí. En las tres vueltas `total` pasa por 1, 3 y 6. Con las cuatro palabras ocurre algo parecido. Cada una pide una cosa distinta y el compilador la comprueba. `const` pide que no se cambie, `constexpr` que además se sepa al compilar, `constinit` que nazca con el valor puesto, y `consteval` que una función solo la ejecute el compilador.',
  verdad:
    '`auto` deja que el compilador escriba el tipo, que es fijo y se comprueba como cualquier otro. Y las cuatro palabras contestan a preguntas distintas.',
  dondeSeRompe:
    'Lo primero se rompe al guardar algo de otro tipo, que o no compila o se convierte. Lo segundo, al cambiar una por otra. De las doce sustituciones que se pueden hacer en `partida.cpp`, nueve no compilan. Las otras tres compilan y pierden algo por el camino.',
  citas: [
    { recurso: '08-spec-2026-eel-dcl-spec-auto', lugar: 'dcl.spec.auto.general, párr. 1' },
    { recurso: CPP23, lugar: '§9.2.6, párrs. 1, 2 y 6' },
    { recurso: CPP23, lugar: '§9.2.7, párrs. 1 y 2' },
    { recurso: CPP23, lugar: '§9.2.9.2, párr. 4' },
  ],
});
