import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transferencia-simetrica',
  nombre: 'transferencia simétrica',
  ingles: 'symmetric transfer',
  variantes: ['transferencias simétricas', 'symmetric transfer'],
  necesidad:
    'Si cada corutina hace seguir a la siguiente con una llamada, una cadena larga acaba con la pila.',
  definicion:
    'Parar una corutina y seguir con otra directamente, sin que la primera quede en la pila esperando. En C++ se pide devolviendo el mango de la otra en `await_suspend`.',
  frontera:
    'La norma la describe y no promete que la pila no crezca. GCC 15.2 solo lo consigue a partir de `-O2`.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-de-cola',
      vinculo: 'se-implementa-con',
      explicacion: 'El compilador salta a la otra en vez de llamarla.',
    },
    {
      termino: 'esperable',
      vinculo: 'presupone',
      explicacion: 'Lo que devuelve su `await_suspend` dice con quién se sigue.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.4, párr. 5' }],
});
