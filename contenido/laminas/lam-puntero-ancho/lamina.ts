import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const referencia = (lugar: string): Cita => ({ recurso: '10-2026-the-rust-reference-print', lugar });
const efectivo: Cita = {
  recurso: '10-2024-drysdale-effective-rust-print',
  lugar: 'Item 12, «Trait Objects»',
};

const rust: readonly Pieza[] = [
  {
    id: 'puntero',
    padre: null,
    nombre: '`&dyn Forma`, 16 bytes',
    categoria: 'implementacion',
    queEs: 'Una referencia a algo que tiene área, sin decir qué es.',
    porQue: 'En una lista de `&dyn Forma` todos ocupan lo mismo, aunque apunten a tipos distintos.',
    termino: 'puntero-ancho',
    cita: referencia('«Trait objects»'),
  },
  {
    id: 'a-los-datos',
    padre: 'puntero',
    nombre: 'La dirección del dato',
    categoria: 'implementacion',
    queEs: 'Los primeros ocho bytes. Es lo mismo que llevaría un `&Cuadrado`.',
    porQue: 'La función que se llame la recibe como `self`.',
    sinElla: 'No se sabría de qué cuadrado se habla.',
  },
  {
    id: 'a-la-tabla',
    padre: 'puntero',
    nombre: 'La dirección de la tabla',
    categoria: 'implementacion',
    queEs: 'Los otros ocho. Se añaden al convertir un `&Cuadrado` en un `&dyn Forma`.',
    porQue: 'Es lo único que queda del tipo cuando ya no está escrito.',
    sinElla: 'No habría forma de saber qué función de área llamar.',
    termino: 'vtable',
  },
];

const datoYTabla: readonly Pieza[] = [
  {
    id: 'dato',
    padre: null,
    nombre: 'El dato',
    categoria: 'implementacion',
    queEs: 'Un `Cuadrado`, los ocho bytes de su lado y nada más.',
    porQue: 'Un tipo no paga nada por cumplir un rasgo. En C++ llevaría dentro la dirección de su tabla.',
  },
  {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla de `Cuadrado` como `Forma`',
    categoria: 'implementacion',
    queEs: 'Unos cuantos números en una zona de solo lectura del ejecutable.',
    porQue: 'La escribe el compilador, y la comparten todos los cuadrados.',
    cita: efectivo,
  },
  {
    id: 'borrar',
    padre: 'tabla',
    nombre: 'Cómo se destruye',
    categoria: 'implementacion',
    queEs: 'La dirección de su destructor, o un 0 si no hay nada que hacer.',
    porQue: 'Al soltar un `Box<dyn Forma>` hay que destruir algo cuyo tipo no se sabe.',
  },
  {
    id: 'medidas',
    padre: 'tabla',
    nombre: 'Tamaño y alineación',
    categoria: 'implementacion',
    queEs: 'Dos números. Para `Cuadrado`, 8 y 8.',
    porQue: 'Hacen falta para liberar la memoria, porque en Rust hay que decir cuánta era.',
  },
  {
    id: 'area',
    padre: 'tabla',
    nombre: 'La dirección de `area`',
    categoria: 'implementacion',
    queEs: 'La función que calcula el área de un cuadrado. Hay una casilla por cada método del rasgo.',
    porQue: 'La llamada salta a lo que haya aquí, a 24 bytes del principio.',
    sinElla: 'La llamada no sabría adónde ir.',
  },
];

const lamina: Lamina = {
  id: 'lam-puntero-ancho',
  titulo: 'Lo que lleva un `&dyn Forma`',
  pregunta: 'Si el cuadrado solo guarda su lado, ¿de dónde sale la función que se llama?',
  omite: [
    'El orden de las casillas es el que usa rustc 1.98. El lenguaje no lo promete.',
    'Si el rasgo pide que se cumpla otro, los métodos del otro también están en la tabla.',
  ],
  fuentes: [referencia('«Trait objects»'), efectivo],
  piezas: [...rust, ...datoYTabla],
  relaciones: [
    { tipo: 'apunta', desde: 'a-los-datos', hacia: 'dato', explicacion: 'Lleva al cuadrado.' },
    {
      tipo: 'apunta',
      desde: 'a-la-tabla',
      hacia: 'tabla',
      explicacion: 'Lleva a la tabla de su tipo. Otro cuadrado llevaría a la misma.',
    },
    {
      tipo: 'necesita',
      desde: 'area',
      hacia: 'a-los-datos',
      explicacion: 'La función recibe la dirección del dato para poder leer el lado.',
    },
    {
      tipo: 'describe',
      desde: 'medidas',
      hacia: 'dato',
      explicacion: 'Dicen cuánto ocupa y en qué direcciones puede empezar.',
    },
    {
      tipo: 'controla',
      desde: 'borrar',
      hacia: 'dato',
      explicacion: 'Es lo que se ejecuta cuando desaparece su dueño, si solo se sabe que es una `Forma`.',
    },
  ],
  recorridos: [
    {
      id: 'una-llamada',
      titulo: 'Una llamada a `area`',
      pasos: [
        { pieza: 'puntero', texto: 'Llegan dos direcciones, cada una en un registro.' },
        { pieza: 'a-la-tabla', texto: 'La segunda dice en qué tabla mirar.' },
        { pieza: 'area', texto: 'En su casilla está la función.' },
        { pieza: 'a-los-datos', texto: 'Se la llama con la primera dirección.' },
        { pieza: 'dato', texto: 'Y ella lee el lado.' },
      ],
    },
  ],
};

export default lamina;
