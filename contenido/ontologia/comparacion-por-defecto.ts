import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comparacion-por-defecto',
  nombre: 'comparación por defecto',
  ingles: 'defaulted comparison',
  variantes: ['comparaciones por defecto', 'defaulted comparison', 'comparación generada'],
  necesidad:
    'Comparar dos fechas es comparar el año, luego el mes y luego el día. Escrito a mano son seis funciones casi iguales, y al añadir un miembro hay que acordarse de las seis.',
  definicion:
    'La que escribe el compilador cuando se declara `operator==` u `operator<=>` con `= default`. Compara los miembros de uno en uno, en el orden en que están declarados, hasta encontrar dos distintos.',
  frontera:
    'Solo es buena si el valor de la clase es el de todos sus miembros y se ordenan en ese orden. Con una fracción sin reducir da 1/2 distinto de 2/4. Y el compilador no la pone sin que se la pidas.',
  falsosAmigos: [
    {
      palabra: 'comparar los bytes',
      idioma: 'es',
      aclaracion:
        'No es lo mismo. Cada miembro se compara con su propio `==`, y los bytes de relleno no se miran.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No se puede comparar una `struct` con `==`. Hay que escribir una función.' },
    cpp: {
      como: 'Desde C++20, con `= default`. Pedir `<=>` trae también `==`.',
      codigo: 'auto operator<=>(const Fecha&) const = default;',
    },
    java: {
      como: 'Los `record` traen `equals` hecho. Para ordenar hay que escribir `compareTo` o un `Comparator`.',
    },
    python: { como: 'Con `@dataclass`, que pone `__eq__`, y las de orden si se pide `order=True`.' },
    rust: { como: 'Con `#[derive(PartialEq, Eq, PartialOrd, Ord)]`, en el orden de los campos.' },
    cuda: { como: 'Como en C++20.' },
  },
  vecinos: [
    {
      termino: 'categoria-de-orden',
      vinculo: 'se-implementa-con',
      explicacion: 'Con `auto`, el compilador deduce la categoría a partir de las de los miembros.',
    },
    {
      termino: 'sobrecarga-de-operadores',
      vinculo: 'es-un',
      explicacion: 'Es un operador sobrecargado cuyo cuerpo escribe el compilador.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.10.1 a §11.10.3' }],
});
