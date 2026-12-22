import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'extension-de-signo',
  nombre: 'extensión de signo',
  ingles: 'sign extension',
  variantes: ['sign extension', 'extender el signo'],
  necesidad:
    'Al pasar un número a un tipo más ancho aparecen huecos a la izquierda. Si es negativo y se rellenan con ceros, deja de ser el mismo número.',
  definicion:
    'Rellenar los [[bit|bits]] nuevos de la izquierda con copias del bit de signo. En [[complemento-a-dos]], el valor se conserva.',
  frontera:
    'Vale solo si el patrón se leía con signo. A un entero sin signo le corresponden ceros, y a eso se le llama extensión de ceros. Quien decide cuál toca es el tipo de partida.',
  falsosAmigos: [
    {
      palabra: 'char',
      idioma: 'en',
      aclaracion:
        'Al pasar un `char` a `int` puede haber extensión de signo o de ceros, porque cada plataforma decide si `char` lleva signo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La hace el compilador al convertir desde un tipo con signo. Con uno sin signo pone ceros.',
      codigo: 'signed char a = -5;   /* fb */\nint b = a;            /* fffffffb */',
    },
    cpp: { como: 'Igual que en C.' },
    java: {
      como: 'Al pasar de `byte`, `short` o `int` a un tipo más ancho se extiende el signo. Desde `char`, que no lo lleva, se ponen ceros. Con `b & 0xff` se lee un `byte` como si no llevara signo.',
    },
    python: { noExiste: 'No hay tipos de distinta anchura entre los que convertir.' },
    rust: {
      como: 'Se convierte a mano con `as`, que extiende el signo si el tipo de partida lo lleva y pone ceros si no.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'complemento-a-dos',
      vinculo: 'presupone',
      explicacion: 'Funciona porque el bit de la izquierda pesa en negativo.',
    },
    {
      termino: 'desplazamiento-de-bits',
      vinculo: 'se-distingue-de',
      explicacion:
        'El desplazamiento aritmético a la derecha también copia el signo, pero mueve los bits y cambia el valor.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.1.3, párr. 1' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§7.3.1.6' },
    { recurso: '09-2026-jls27', lugar: '§5.1.2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Numeric cast»' },
  ],
});
