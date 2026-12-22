import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aritmetica-de-punteros',
  nombre: 'aritmética de punteros',
  ingles: 'pointer arithmetic',
  variantes: [],
  necesidad:
    'Las direcciones cuentan bytes y los programas cuentan elementos. Si para pasar al entero siguiente hubiera que sumar 4, y 8 para pasar al `double` siguiente, cambiar el tipo de un array obligaría a repasar todas las cuentas.',
  definicion:
    'Suma y resta con punteros en la que la unidad es el elemento. Sumar `n` a un puntero al elemento `i` de un array da un puntero al elemento `i + n`, y restar dos punteros del mismo array da cuántos elementos los separan.',
  frontera:
    'Solo está definida dentro de un array y hasta la posición siguiente al último elemento. Un objeto suelto cuenta como un array de uno. Salirse es comportamiento indefinido en cuanto se calcula la suma, aunque la dirección no se use.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Con `+`, `-`, `++`, `--` y los corchetes, que son una suma. La diferencia entre dos punteros es un `ptrdiff_t`.',
      codigo:
        'double v[10];\ndouble *p = v + 3;      /* 24 bytes más allá */\nptrdiff_t n = p - v;    /* 3 */',
    },
    cpp: {
      como: 'Como en C. Los iteradores de la biblioteca copian su forma, y `++it` funciona también en contenedores cuyos elementos no están seguidos.',
    },
    java: {
      noExiste:
        'Una referencia de Java no se puede sumar. Se recorre el array con un índice, y uno fuera de rango lanza `ArrayIndexOutOfBoundsException`.',
    },
    python: {
      noExiste:
        'No hay punteros. Un índice negativo es correcto y cuenta desde el final, así que `a[-1]` es el último elemento y no lo que hay antes del primero.',
    },
    rust: {
      como: 'Con `add`, `sub` y `offset` sobre punteros crudos, y hay que usarlos dentro de `unsafe`. Lo corriente es un índice comprobado o un iterador.',
      codigo: 'let a = [10, 11, 12];\nlet p = a.as_ptr();\nlet x = unsafe { *p.add(2) };   // 12',
    },
    cuda: {
      como: 'Como en C++. Cada hilo suele calcular con su número a qué elemento le toca llegar.',
    },
  },
  vecinos: [
    {
      termino: 'uno-mas-alla-del-final',
      vinculo: 'presupone',
      explicacion: 'Es el último sitio al que puede llegar una suma sin salirse de lo definido.',
    },
    {
      termino: 'conversion-de-array-a-puntero',
      vinculo: 'presupone',
      explicacion: 'Para sumar a un array hace falta un puntero, y la conversión lo fabrica.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.7, párr. 8 a 10' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.6, párr. 4 y 5' },
  ],
});
