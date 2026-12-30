import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const c23 = (lugar: string): Cita => ({ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar });
const jls = (lugar: string): Cita => ({ recurso: '09-2026-jls27', lugar });
const ritchie = (lugar: string): Cita => ({
  recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  lugar,
});
const libroBlanco = (lugar: string): Cita => ({
  recurso: '05-1996-gosling-mcgilton-java-wp-02-simple-familiar',
  lugar,
});
const resumen = (lugar: string): Cita => ({ recurso: '09-2021-shipilev-quark-26-identity-hash-code', lugar });
const alineados = (lugar: string): Cita => ({ recurso: '09-2019-shipilev-quark-24-object-alignment', lugar });
const cambios = (lugar: string): Cita => ({ recurso: 'python-2025-registro-de-cambios-3-15-0a1', lugar });
const datos = (lugar: string): Cita => ({ recurso: '08-guide-2026-python-datamodel', lugar });
const ejecucion = (lugar: string): Cita => ({ recurso: '09-2026-python-executionmodel', lugar });

const enC: readonly Pieza[] = [
  {
    id: 'c',
    padre: null,
    nombre: 'En C',
    categoria: 'norma',
    queEs: 'Cuatro variables, y cada una tiene dentro su valor entero.',
    porQue: 'Al declararla se aparta su sitio, y ese sitio es suyo hasta que desaparece.',
    detalle: ['No hay flechas. Para tener una, hay que declarar un puntero y pedir una dirección con `&`.'],
    termino: 'almacenamiento',
  },
  {
    id: 'p-c',
    padre: 'c',
    nombre: '`p`',
    categoria: 'norma',
    queEs: 'Una partícula de ocho bytes, con `x` a 0 y `v` a 3.',
    porQue: 'La variable es la partícula. No hay otra cosa a la que ir.',
    sinElla: '`q` no habría tenido de dónde copiar.',
    termino: 'objeto',
  },
  {
    id: 'q-c',
    padre: 'c',
    nombre: '`q`',
    categoria: 'norma',
    queEs: 'Otra partícula, con `x` a 9 y `v` a 3.',
    porQue: '`struct particula q = p;` le dio al nacer el valor de `p`. El 9 llegó después y solo a esta.',
    cita: c23('§6.7.11, párr. 14'),
  },
  {
    id: 'n-c',
    padre: 'c',
    nombre: '`n`',
    categoria: 'norma',
    queEs: 'Un entero que vale 5.',
    porQue: 'Nadie ha escrito en él desde que se declaró.',
    sinElla: '`m` tendría que haber empezado con otro número.',
  },
  {
    id: 'm-c',
    padre: 'c',
    nombre: '`m`',
    categoria: 'norma',
    queEs: 'Otro entero. Empezó con el 5 de `n` y ahora vale 6.',
    porQue: '`m = 6` escribe en los bytes de `m`. Con un número y con una partícula se hace lo mismo.',
  },
];

const enJava: readonly Pieza[] = [
  {
    id: 'java',
    padre: null,
    nombre: 'En Java',
    categoria: 'norma',
    queEs: 'Dos variables que guardan una referencia y otras dos que guardan un número.',
    porQue: 'El tipo de la variable decide cuál de las dos cosas hay dentro.',
    cita: jls('§4.12'),
    capitulo: 'objetos-en-java',
  },
  {
    id: 'p-java',
    padre: 'java',
    nombre: '`p`',
    categoria: 'norma',
    queEs: 'Una referencia a la partícula.',
    porQue: '`Particula` es una clase, y una variable de ese tipo no puede tener dentro el objeto.',
    sinElla: 'La partícula seguiría teniendo a `q`.',
    cita: jls('§4.12.2'),
  },
  {
    id: 'q-java',
    padre: 'java',
    nombre: '`q`',
    categoria: 'norma',
    queEs: 'La misma referencia, copiada de `p`.',
    porQue: 'El igual copia lo que hay en la variable, y en `p` había una referencia.',
    detalle: ['`q.x = 9` va hasta el objeto y cambia su campo. Lo que hay en `q` no se mueve.'],
    cita: jls('§4.3.1'),
  },
  {
    id: 'objeto-java',
    padre: 'java',
    nombre: 'La partícula',
    categoria: 'norma',
    queEs: 'El único objeto que hay, con `x` a 9 y `v` a 3.',
    porQue: 'El programa tiene un solo `new`.',
    sinElla: 'Las dos referencias no llevarían a ningún sitio.',
    detalle: ['Los dos campos son de tipo `int`, así que los números están dentro del objeto.'],
  },
  {
    id: 'n-java',
    padre: 'java',
    nombre: '`n`',
    categoria: 'norma',
    queEs: 'Un `int` que vale 5, guardado en la propia variable.',
    porQue: '`int` es un tipo primitivo, y una variable de ese tipo tiene siempre dentro el número.',
    sinElla: '`m` tendría que haber empezado con otro número.',
    cita: jls('§4.12.1'),
  },
  {
    id: 'm-java',
    padre: 'java',
    nombre: '`m`',
    categoria: 'norma',
    queEs: 'Otro `int`, que ahora vale 6.',
    porQue: 'Recibió una copia del 5, y después un 6 encima. Aquí Java hace lo mismo que C.',
    cita: jls('§4.12.1'),
  },
];

const enPython: readonly Pieza[] = [
  {
    id: 'python',
    padre: null,
    nombre: 'En Python',
    categoria: 'norma',
    queEs: 'Cuatro nombres a un lado y los objetos al otro. Todos los nombres funcionan igual.',
    porQue: 'Un nombre no guarda ningún valor. Se refiere a un objeto.',
    cita: ejecucion('§4.2.1'),
  },
  {
    id: 'p-python',
    padre: 'python',
    nombre: '`p`',
    categoria: 'norma',
    queEs: 'Un nombre ligado a la partícula.',
    porQue: 'Se ligó con `p = Particula()` y nadie lo ha vuelto a ligar.',
    sinElla: 'La partícula seguiría teniendo a `q`.',
    termino: 'ligadura-de-nombre',
  },
  {
    id: 'q-python',
    padre: 'python',
    nombre: '`q`',
    categoria: 'norma',
    queEs: 'Un segundo nombre para la misma partícula.',
    porQue: '`q = p` busca el objeto de `p` y le pone otro nombre.',
    detalle: ['`p is q` da `True`.'],
    termino: 'aliasing',
  },
  {
    id: 'objeto-python',
    padre: 'python',
    nombre: 'La partícula',
    categoria: 'norma',
    queEs: 'El único objeto de tipo `Particula`. Tiene dos campos, y cada uno se refiere a otro objeto.',
    porQue: 'La clase se ha llamado una vez.',
    sinElla: '`p` y `q` no tendrían a qué referirse.',
    cita: datos('§3.1'),
  },
  {
    id: 'nueve',
    padre: 'python',
    nombre: 'El 9',
    categoria: 'norma',
    queEs: 'Un objeto de tipo `int`. Es el valor del campo `x` después de `q.x = 9`.',
    porQue: 'El 0 que había antes no se ha convertido en un 9. El campo `x` se ha ido a otro objeto.',
  },
  {
    id: 'tres',
    padre: 'python',
    nombre: 'El 3',
    categoria: 'norma',
    queEs: 'El objeto del campo `v`.',
    porQue: 'Los números también son objetos, y ningún campo los lleva dentro.',
  },
  {
    id: 'n-python',
    padre: 'python',
    nombre: '`n`',
    categoria: 'norma',
    queEs: 'Un nombre ligado al 5.',
    porQue: 'Funciona igual que `p`. Que el objeto sea un número no cambia nada.',
    sinElla: 'Nadie en este programa se referiría al 5.',
  },
  {
    id: 'm-python',
    padre: 'python',
    nombre: '`m`',
    categoria: 'norma',
    queEs: 'Un nombre del 6. Hasta la última asignación lo era del 5.',
    porQue: '`m = 6` cambia la ligadura de `m`. Al 5 no le pasa nada, y `n` lo conserva.',
    termino: 'ligadura-de-nombre',
  },
  {
    id: 'cinco',
    padre: 'python',
    nombre: 'El 5',
    categoria: 'norma',
    queEs: 'Un objeto de tipo `int` que vale 5 y no puede valer otra cosa.',
    porQue: 'Los números son inmutables, y por eso se puede compartir entre nombres sin peligro.',
    sinElla: '`n` no tendría a qué referirse.',
    cita: datos('§3.1'),
  },
  {
    id: 'seis',
    padre: 'python',
    nombre: 'El 6',
    categoria: 'norma',
    queEs: 'Otro objeto de tipo `int`.',
    porQue: 'Para que `m` valga 6 hace falta un 6. El 5 no se puede cambiar.',
    sinElla: '`m` no tendría a qué referirse.',
  },
];

const lamina: Lamina = {
  id: 'lam-tres-modelos-de-variable',
  titulo: 'q = p en C, en Java y en Python',
  pregunta: 'Después de `q = p` y de `q.x = 9`, ¿cuántas partículas hay y quién ve el 9?',
  omite: [
    'Está dibujado el final de cada programa, con `q.x` ya cambiado y `m` valiendo 6.',
    'Los tamaños no guardan proporción. En CPython, el objeto del 5 ocupa 28 bytes, y un `int` de C, 4.',
    'El dibujo de C es el de la norma. Un compilador que optimiza puede tener estas variables en registros o quitarlas.',
    'En CPython, los nombres de una función están en su marco y los del módulo, en un diccionario. Aquí se ven igual.',
    'La segunda partícula de Java y la de Python salen donde van los números, y mientras están ellas los números no se ven.',
  ],
  fuentes: [
    c23('§6.3.2.1, §6.5.4.2, §6.5.17.2, §6.7.3.2 y §6.7.11'),
    ritchie('p. 10'),
    jls('§4.2.1, §4.3.1, §4.12, §5.1.7 y §8.4.1'),
    libroBlanco('§2.2.9'),
    resumen('«Theory» y nota 1'),
    alineados('«Theory»'),
    ejecucion('§4.2.1'),
    datos('§3.1'),
    cambios('gh-133059'),
  ],
  piezas: [...enC, ...enJava, ...enPython],
  relaciones: [
    {
      tipo: 'copia',
      desde: 'q-c',
      hacia: 'p-c',
      explicacion: 'Nació con el mismo valor. Desde entonces van por separado.',
    },
    {
      tipo: 'copia',
      desde: 'm-c',
      hacia: 'n-c',
      explicacion: 'Recibió el 5 al declararse, y luego un 6 encima.',
    },
    {
      tipo: 'apunta',
      desde: 'p-java',
      hacia: 'objeto-java',
      explicacion: 'La referencia que devolvió `new`.',
    },
    {
      tipo: 'apunta',
      desde: 'q-java',
      hacia: 'objeto-java',
      explicacion: 'Lleva al mismo objeto, y por aquí entró el 9.',
    },
    {
      tipo: 'copia',
      desde: 'q-java',
      hacia: 'p-java',
      explicacion: '`q = p` copió la referencia y dejó el objeto donde estaba.',
    },
    {
      tipo: 'copia',
      desde: 'm-java',
      hacia: 'n-java',
      explicacion: '`int m = n;` copió el número.',
    },
    {
      tipo: 'equivale',
      desde: 'n-java',
      hacia: 'n-c',
      explicacion: 'Un `int` está dentro de la variable en los dos lenguajes.',
    },
    {
      tipo: 'equivale',
      desde: 'q-python',
      hacia: 'q-java',
      explicacion: 'Con una partícula hacen lo mismo. No la copian y llevan los dos a la que había.',
    },
    {
      tipo: 'apunta',
      desde: 'p-python',
      hacia: 'objeto-python',
      explicacion: 'La ligadura que hizo `p = Particula()`.',
    },
    {
      tipo: 'apunta',
      desde: 'q-python',
      hacia: 'objeto-python',
      explicacion: 'La ligadura que hizo `q = p`.',
    },
    {
      tipo: 'apunta',
      desde: 'objeto-python',
      hacia: 'nueve',
      explicacion: 'El campo `x`. Antes de `q.x = 9` llevaba al 0.',
    },
    {
      tipo: 'apunta',
      desde: 'objeto-python',
      hacia: 'tres',
      explicacion: 'El campo `v`, que no ha cambiado.',
    },
    {
      tipo: 'apunta',
      desde: 'n-python',
      hacia: 'cinco',
      explicacion: 'La ligadura que hizo `n = 5`.',
    },
    {
      tipo: 'apunta',
      desde: 'm-python',
      hacia: 'seis',
      explicacion: 'La ligadura que hizo `m = 6`. Antes llevaba al 5, como la de `n`.',
    },
  ],
  recorridos: [
    {
      id: 'dos-particulas',
      titulo: 'En C hay dos partículas',
      pasos: [
        { pieza: 'p-c', texto: '`p` tiene sus ocho bytes, con un 0 y un 3.' },
        { pieza: 'q-c', texto: '`q = p` escribe los mismos dos números en otros ocho.' },
        { pieza: 'q-c', texto: '`q.x = 9` cae en los de `q`. Si se lee `p.x`, sigue saliendo 0.' },
      ],
    },
    {
      id: 'un-numero-en-c',
      titulo: 'En C, con un número',
      pasos: [
        { pieza: 'n-c', texto: '`int n = 5;`. El 5 está dentro de la caja.' },
        { pieza: 'm-c', texto: '`int m = n;` lo copia en otra.' },
        { pieza: 'm-c', texto: '`m = 6` escribe encima, y en `n` sigue el 5.' },
      ],
    },
    {
      id: 'c-con-un-puntero',
      titulo: 'En C, con un puntero',
      pasos: [
        { pieza: 'p-c', texto: 'Otra vez hay una sola partícula, la de `p`.' },
        { pieza: 'q-c', texto: '`q = &p` guarda en `q` dónde está. No se ha copiado ningún número.' },
        { pieza: 'p-c', texto: '`q->x = 9` va a donde dice `q` y escribe en `p`. Ahora `p.x` vale 9.' },
      ],
    },
    {
      id: 'una-en-java',
      titulo: 'En Java hay una, y dos referencias',
      pasos: [
        { pieza: 'p-java', texto: '`new` crea la partícula, y en `p` queda la referencia que lleva a ella.' },
        { pieza: 'q-java', texto: '`q = p` copia la referencia. La partícula no se ha movido.' },
        {
          pieza: 'objeto-java',
          texto: '`q.x = 9` llega hasta el objeto y cambia su campo. Por `p` se ve también el 9.',
        },
      ],
    },
    {
      id: 'java-otro-new',
      titulo: 'En Java, con otro `new`',
      pasos: [
        { pieza: 'q-java', texto: '`p` y `q` llevan a la misma.' },
        { pieza: 'objeto-java', texto: 'Un segundo `new` crea otra, con sus propios números.' },
        {
          pieza: 'q-java',
          texto: 'Al asignársela a `q` cambia lo que hay en `q`. La primera se queda con `p`.',
        },
        { pieza: 'objeto-java', texto: '`q.x = 9` cae en la segunda, y `p.x` sigue a 0.' },
      ],
    },
    {
      id: 'java-null',
      titulo: 'En Java, cuando `q` no lleva a nada',
      pasos: [
        { pieza: 'q-java', texto: '`q` lleva a la partícula.' },
        {
          pieza: 'q-java',
          texto: '`q = null` quita la referencia. La partícula no se va, porque la tiene `p`.',
        },
        {
          pieza: 'q-java',
          texto: '`q.x = 9` no tiene a dónde ir, y el programa lanza una `NullPointerException`.',
        },
      ],
    },
    {
      id: 'java-con-integer',
      titulo: 'En Java, un número en un objeto',
      pasos: [
        {
          pieza: 'n-java',
          texto: 'Con `Integer` en lugar de `int`, el 5 está en un objeto y en `n` hay una referencia.',
        },
        { pieza: 'm-java', texto: '`m = n` copia la referencia, y los dos llevan al mismo 5.' },
        { pieza: 'm-java', texto: '`m = 6` lleva `m` a otro objeto. El 5 no se ha tocado.' },
      ],
    },
    {
      id: 'una-en-python',
      titulo: 'En Python hay una, con dos nombres',
      pasos: [
        { pieza: 'p-python', texto: '`p = Particula()` crea la partícula y le ata un nombre.' },
        { pieza: 'q-python', texto: '`q = p` le ata otro.' },
        { pieza: 'objeto-python', texto: '`q.x = 9` suelta el campo `x`, que estaba atado al 0.' },
        { pieza: 'nueve', texto: 'Y lo ata al 9. Como la partícula es la misma, `p.x` también vale 9.' },
      ],
    },
    {
      id: 'python-otra-particula',
      titulo: 'En Python, `q` pasa a otra',
      pasos: [
        { pieza: 'q-python', texto: '`p` y `q` son dos nombres de la misma.' },
        {
          pieza: 'objeto-python',
          texto: '`Particula()` crea otra, y sus campos van al mismo 0 y al mismo 3.',
        },
        {
          pieza: 'q-python',
          texto: 'El nombre `q` se suelta y se ata a ella. A la primera no le ha pasado nada.',
        },
        { pieza: 'objeto-python', texto: '`q.x = 9` cambia solo la segunda.' },
      ],
    },
    {
      id: 'python-una-copia',
      titulo: 'En Python, con `copy.copy`',
      pasos: [
        { pieza: 'objeto-python', texto: 'Hay una partícula, y la tiene `p`.' },
        { pieza: 'objeto-python', texto: '`copy.copy(p)` crea otra de la misma clase, todavía sin campos.' },
        {
          pieza: 'objeto-python',
          texto: 'Le pone los mismos cordeles que tiene la primera. Hay un solo 3 para las dos.',
        },
        {
          pieza: 'objeto-python',
          texto: '`q.x = 9` mueve el campo de la copia, y el de la primera sigue en el 0.',
        },
      ],
    },
    {
      id: 'quitar-los-nombres',
      titulo: 'Quitarle los dos nombres',
      pasos: [
        { pieza: 'p-python', texto: 'La partícula tiene dos nombres.' },
        { pieza: 'objeto-python', texto: '`del p` quita uno. Por `q` se sigue llegando.' },
        { pieza: 'q-python', texto: '`del q` quita el otro, y ya no la tiene nadie.' },
        {
          pieza: 'tres',
          texto: 'CPython se la lleva en ese momento. El 3 y el 9 se quedan, porque estaban hechos de antes.',
        },
      ],
    },
    {
      id: 'un-numero-en-python',
      titulo: 'En Python, con un número',
      pasos: [
        { pieza: 'n-python', texto: '`n = 5` le ata al 5 el nombre `n`.' },
        { pieza: 'cinco', texto: '`m = n` le ata otro, igual que antes a la partícula.' },
        { pieza: 'seis', texto: 'Para `m = 6` hace falta un 6, que es otro objeto.' },
        { pieza: 'm-python', texto: '`m` se suelta del 5 y se ata al 6. `n` sigue donde estaba.' },
      ],
    },
    {
      id: 'a-un-texto',
      titulo: 'De un número a un texto',
      pasos: [
        { pieza: 'm-python', texto: '`m` está atado al 5, que es un `int`.' },
        { pieza: 'seis', texto: '`"seis"` es un objeto de otro tipo, `str`.' },
        {
          pieza: 'm-python',
          texto: '`m = "seis"` ata `m` a él. El nombre no tenía tipo, y Python no protesta.',
        },
      ],
    },
    {
      id: 'el-cinco-forzado',
      titulo: 'Escribir dentro del 5',
      pasos: [
        { pieza: 'n-python', texto: '`n` está atado al 5.' },
        { pieza: 'm-python', texto: '`m` también.' },
        {
          pieza: 'cinco',
          texto: 'Alguien escribe un 6 en los bytes del objeto. `n`, `m` y hasta `2 + 3` dan 6.',
        },
      ],
    },
  ],
};

export default lamina;
