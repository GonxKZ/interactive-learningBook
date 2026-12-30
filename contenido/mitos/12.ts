import { definirMito } from '#dominio/mitos/mito.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 12,
  creencia: '`std::move` mueve lo que se le da, y una variable declarada `T&&` es un rvalue.',
  porQueConvence:
    'El nombre lo dice, y en casi todos los programas acierta. Se escribe `std::move(a)`, después `a` está vacío y nadie pregunta quién lo ha vaciado. Con la variable convence el tipo, que lleva los dos `&` a la vista.',
  reto: {
    situacion:
      'La clase `Espia` avisa cuando se copia y cuando se mueve, y `lista` es un vector de espías con sitio de sobra. Se hacen dos cosas. `lista.push_back(std::move(fijo))`, donde `fijo` es una constante. Y `guardar(Espia{})`, donde `guardar` recibe `Espia&& e` y dentro hace `lista.push_back(e)`.',
    pregunta: '¿Cuántas de las dos acaban en un movimiento?',
    opciones: [
      {
        texto: 'Las dos',
        razonamiento: 'En la primera está el `std::move`, y en la segunda llega un temporal por `&&`.',
        ocurriria: { clase: 'exito', salida: { patron: 'se mueve[^]*se mueve' } },
      },
      {
        texto: 'Solo la segunda',
        razonamiento:
          'Una constante no se puede vaciar. Al temporal no lo quiere nadie más, y el parámetro lo dice en su tipo.',
        ocurriria: { clase: 'exito', salida: { patron: 'se copia[^]*se mueve' } },
      },
      {
        texto: 'Ninguna',
        razonamiento:
          'La constante no se puede vaciar, y `e` es un nombre. Dentro de `guardar` nadie ha dado permiso.',
        ocurriria: { clase: 'exito', salida: { patron: 'se copia[^]*se copia' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'mover/dos-veces', paso: 'ejecutar', archivo: 'guardar.cpp' },
  queHaPasado:
    '`std::move(fijo)` es un [[xvalue]] de tipo `const Espia`. El [[constructor-de-movimiento|constructor de movimiento]] pide uno que no sea `const`, no encaja, y el de copia sí. En `guardar`, la expresión `e` es un [[lvalue]], porque es el nombre de una variable, y `push_back` elige también la versión que copia.',
  verdad:
    '`std::move` es un molde que da permiso para mover. Mueve quien reciba el resultado, si puede. Y el tipo de una variable dice a qué se pudo ligar, mientras que su nombre es siempre un lvalue, salvo detrás de un `return` o de un `throw`.',
  dondeSeRompe:
    'Con un `const` delante, con una clase que no tiene constructor de movimiento y al pasar un parámetro `T&&` a otra función sin volver a escribir `std::move`. En los tres casos el programa compila, da el mismo resultado y copia sin avisar.',
  citas: [
    { recurso: CPP23, lugar: '§22.2.4, párr. 9' },
    { recurso: CPP23, lugar: '§7.2.1, párr. 4' },
    { recurso: '07-paper-2002-hinnant-n1377-move-semantics', lugar: '«Cast to rvalue» y «Returning A&&»' },
  ],
});
