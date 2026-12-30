import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizacion-de-bufer-pequeno',
  nombre: 'optimización del búfer pequeño',
  ingles: 'small buffer optimization',
  variantes: ['optimización de búfer pequeño', 'SBO'],
  necesidad:
    'Una caja que puede guardar cualquier cosa tiene que pedir memoria, porque no sabe cuánto va a ocupar. Casi siempre lo que se guarda son unos pocos bytes.',
  definicion:
    'Reservar unos bytes dentro del propio objeto y guardar ahí lo que quepa. Solo se pide memoria para lo que no cabe.',
  frontera:
    'Cuánto cabe lo decide cada biblioteca, y no siempre basta con el tamaño. En la de GCC 15, a `std::function` solo le cabe lo que se puede copiar byte a byte.',
  falsosAmigos: [
    {
      palabra: 'SSO',
      idioma: 'en',
      aclaracion: '*Small string optimization*, lo mismo aplicado a los textos cortos de `std::string`.',
    },
  ],
  lenguajes: {
    c: { como: 'Una `struct` con una `union` de un array pequeño y un puntero, manejada a mano.' },
    cpp: { como: 'Lo hacen `std::function`, `std::any` y `std::string`, sin que se note desde fuera.' },
    java: { noExiste: 'Los objetos van siempre detrás de una referencia.' },
    python: { noExiste: 'Los objetos van siempre detrás de una referencia.' },
    rust: { como: 'La biblioteca estándar no lo hace. Hay bibliotecas aparte que sí.' },
    cuda: { como: 'Interesa más que en la CPU, porque en un kernel pedir memoria es caro.' },
  },
  vecinos: [
    {
      termino: 'borrado-de-tipos',
      vinculo: 'presupone',
      explicacion: 'Es lo que evita la petición de memoria de la caja.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§22.10.17.3.2, párr. 15' }],
});
