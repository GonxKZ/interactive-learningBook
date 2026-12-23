import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const libro = (lugar: string): Cita => ({
  recurso: '10-2026-the-rust-programming-language-print',
  lugar,
});
const guia: Cita = { recurso: '10-2026-rustc-dev-guide-print', lugar: '«MIR borrow check»' };

const elValor: readonly Pieza[] = [
  {
    id: 'valor',
    padre: null,
    nombre: 'El valor y su dueña',
    categoria: 'norma',
    queEs: 'La variable `notas`, dueña de un vector.',
    porQue: 'Se presta lo que es de alguien, y mientras está prestado sigue siendo suyo.',
    sinElla: 'No habría nada que prestar.',
    termino: 'propietario',
  },
  {
    id: 'usar',
    padre: 'valor',
    nombre: 'Leerlo directamente',
    categoria: 'norma',
    queEs: 'Escribir `notas.len()` en vez de ir por una referencia.',
    porQue: 'La dueña no pierde el derecho a mirar porque otros miren.',
  },
  {
    id: 'cambiar',
    padre: 'valor',
    nombre: 'Cambiarlo directamente',
    categoria: 'norma',
    queEs: 'Escribir `notas.push(10)` o `notas = vec![]`.',
    porQue: 'Es lo que puede estropear lo que alguien está mirando.',
    detalle: ['Con alguien mirando, E0502 si es un método y E0506 si es una asignación.'],
  },
  {
    id: 'mover-o-destruir',
    padre: 'valor',
    nombre: 'Moverlo o destruirlo',
    categoria: 'norma',
    queEs: 'Entregárselo a otro, o llegar a la llave.',
    porQue: 'Después de eso, en ese sitio ya no hay nada que mirar.',
    detalle: ['Moverlo estando prestado es un E0505. Que se destruya, un E0597.'],
  },
];

const losPrestamos: readonly Pieza[] = [
  {
    id: 'prestamos',
    padre: null,
    nombre: 'Los préstamos',
    categoria: 'norma',
    queEs: 'Los permisos que hay dados sobre el valor en un punto del programa.',
    porQue: 'Las dos reglas se comprueban en cada punto, mirando los que siguen en pie.',
    termino: 'prestamo',
  },
  {
    id: 'compartidos',
    padre: 'prestamos',
    nombre: 'Varios `&`',
    ingles: 'shared borrows',
    categoria: 'norma',
    queEs: 'Dos, diez o ninguno. Todos miran y ninguno cambia nada.',
    porQue: 'Si nadie cambia el valor, da igual cuántos lo lean.',
    sinElla: 'Para leer lo mismo en dos sitios habría que clonarlo.',
    cita: libro('§4.2, «The Rules of References»'),
  },
  {
    id: 'exclusivo',
    padre: 'prestamos',
    nombre: 'Un solo `&mut`',
    ingles: 'mutable borrow',
    categoria: 'norma',
    queEs: 'El permiso para cambiar. Mientras se usa, por ningún otro camino se puede ni leer.',
    porQue: 'Quien cambia el valor sabe que nadie se va a encontrar el cambio a medias.',
    sinElla: 'Solo la dueña podría cambiar nada, y habría que mover los valores de función en función.',
    detalle: ['Un segundo `&mut` es un E0499.'],
    cita: libro('§4.2, «Mutable References»'),
  },
  {
    id: 'hasta-cuando',
    padre: 'prestamos',
    nombre: 'Hasta su último uso',
    categoria: 'implementacion',
    queEs: 'Los puntos desde los que todavía se puede llegar a usar la referencia.',
    porQue: 'Las reglas solo importan mientras alguien vaya a mirar.',
    sinElla: 'Habría que contar hasta la llave, como antes de 2018.',
    termino: 'tiempo-de-vida-no-lexico',
    cita: guia,
  },
];

const lamina: Lamina = {
  id: 'lam-reglas-de-los-prestamos',
  titulo: 'Qué se puede hacer con un valor mientras está prestado',
  pregunta: 'Alguien tiene una referencia a `notas`. ¿Qué puede hacer todavía su dueña?',
  omite: [
    'Se habla de un valor entero. Dos campos distintos de una estructura se pueden prestar por separado.',
    'Hay tipos, como `Cell` y `RefCell`, que dejan cambiar lo que está compartido. Tienen su capítulo.',
    'Un `&mut` que pone el compilador al llamar a un método empieza reservado, y hasta que se usa cuenta como un `&`.',
  ],
  fuentes: [libro('§4.2, «The Rules of References»'), guia],
  piezas: [...elValor, ...losPrestamos],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'compartidos',
      hacia: 'exclusivo',
      explicacion: 'En cada punto hay de los unos o hay uno del otro. Las dos cosas a la vez dan un E0502.',
    },
    {
      tipo: 'equivale',
      desde: 'usar',
      hacia: 'compartidos',
      explicacion: 'Leer por la dueña cuenta como un `&` que dura una línea, y convive con los demás.',
    },
    {
      tipo: 'equivale',
      desde: 'cambiar',
      hacia: 'exclusivo',
      explicacion: 'Cambiar por la dueña cuenta como un `&mut`, y choca con cualquier otro.',
    },
    {
      tipo: 'invalida',
      desde: 'mover-o-destruir',
      hacia: 'compartidos',
      explicacion: 'Las referencias se quedarían mirando a donde ya no hay nada.',
    },
    {
      tipo: 'invalida',
      desde: 'mover-o-destruir',
      hacia: 'exclusivo',
      explicacion: 'Aquí igual, y además alguien podría escribir donde ya hay otra cosa.',
    },
    {
      tipo: 'controla',
      desde: 'hasta-cuando',
      hacia: 'cambiar',
      explicacion: 'En cuanto pasa el último uso de los demás, la dueña puede volver a cambiarlo.',
    },
  ],
  recorridos: [
    {
      id: 'con-gente-mirando',
      titulo: 'Con alguien mirando',
      pasos: [
        { pieza: 'compartidos', texto: 'Hay una referencia `&`, y se va a usar más abajo.' },
        { pieza: 'usar', texto: 'La dueña puede leer.' },
        { pieza: 'cambiar', texto: 'No puede cambiar nada.' },
        { pieza: 'mover-o-destruir', texto: 'Tampoco darlo ni dejar que se destruya.' },
        { pieza: 'hasta-cuando', texto: 'Después del último uso, puede hacer lo que quiera.' },
      ],
    },
    {
      id: 'con-alguien-cambiando',
      titulo: 'Con alguien cambiando',
      pasos: [
        { pieza: 'exclusivo', texto: 'Hay una referencia `&mut`, y se va a usar más abajo.' },
        { pieza: 'usar', texto: 'La dueña no puede ni leer, porque podría pillar un cambio a medias.' },
        { pieza: 'hasta-cuando', texto: 'También acaba en el último uso.' },
      ],
    },
  ],
};

export default lamina;
