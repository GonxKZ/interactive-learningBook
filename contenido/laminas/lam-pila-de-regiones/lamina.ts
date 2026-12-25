import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const kit = (lugar: string): Cita => ({
  recurso: '10-2025-tofte-birkedal-elsman-hallenberg-programming-with-regions-mlkit',
  lugar,
});
const nomicon: Cita = { recurso: '10-2026-rustonomicon-print', lugar: '«Lifetimes»' };

const elKit: readonly Pieza[] = [
  {
    id: 'kit',
    padre: null,
    nombre: 'En el ML Kit',
    categoria: 'implementacion',
    queEs: 'Un compilador de Standard ML que guarda los valores en una pila de regiones.',
    porQue: 'Libera memoria sin recolector y sin que quien programa tenga que decir cuándo.',
    cita: kit('§1.2, figura 1.1'),
  },
  {
    id: 'inferencia',
    padre: 'kit',
    nombre: 'El compilador elige la región',
    ingles: 'region inference',
    categoria: 'implementacion',
    queEs: 'Un análisis que decide en qué región va cada valor y dónde empieza y acaba cada una.',
    porQue: 'En el programa no hay casi nada escrito sobre regiones.',
    sinElla: 'Habría que escribir a mano dónde va cada valor.',
    cita: kit('§2.3'),
  },
  {
    id: 'region',
    padre: 'kit',
    nombre: 'Una región',
    ingles: 'region',
    categoria: 'implementacion',
    queEs: 'Un montón pequeño que crece según se le añaden valores.',
    porQue: 'Lo que hay dentro se libera de una vez, en un tiempo que no depende de cuánto sea.',
    sinElla: 'Cada valor se tendría que liberar por separado.',
    cita: kit('§1.2'),
  },
  {
    id: 'cima',
    padre: 'kit',
    nombre: 'La cima de la pila',
    categoria: 'implementacion',
    queEs: 'La región que se ha creado la última. Es la primera en desaparecer.',
    porQue: 'Con ese orden, lo viejo sigue ahí mientras exista algo más nuevo.',
    cita: kit('§1.2'),
  },
];

const rust: readonly Pieza[] = [
  {
    id: 'rust',
    padre: null,
    nombre: 'En Rust',
    categoria: 'norma',
    queEs: 'Un compilador que comprueba hasta dónde llega cada referencia.',
    porQue: 'Dónde está cada valor y cuándo se libera ya está decidido por sus dueños.',
    cita: nomicon,
  },
  {
    id: 'duena',
    padre: 'rust',
    nombre: 'La dueña de cada valor',
    categoria: 'norma',
    queEs:
      'La variable o el campo que lo tiene. Aquí son dos variables de `larga-fuera.rs`, el programa que no compilaba, y los números son sus líneas.',
    porQue: "El valor se destruye cuando ella desaparece, valga lo que valga cualquier `'a`.",
    sinElla: 'No se sabría cuándo destruirlo.',
    termino: 'propietario',
  },
  {
    id: 'nombre',
    padre: 'rust',
    nombre: "El nombre `'a`",
    categoria: 'norma',
    queEs: 'Un conjunto de puntos del programa. En el ejecutable no queda nada de él.',
    porQue:
      'Sirve para comparar dónde se usa una referencia con dónde vive lo que mira. Aquí se usa en la línea 12, la del trozo rosa, y `otra` se destruye en la 11.',
    termino: 'tiempo-de-vida',
    cita: nomicon,
  },
];

const lamina: Lamina = {
  id: 'lam-pila-de-regiones',
  titulo: 'Regiones que guardan y regiones que comparan',
  pregunta: 'Las dos se llaman regiones. ¿Cuál decide dónde está un valor?',
  omite: [
    'De `elimpair.sml`, el programa del manual, solo está el par. Faltan el `if` que elige entre dos y lo que se hace después con él.',
    'En el ML Kit, lo que cabe en una palabra de la máquina, como un entero, no va a ninguna región.',
    'El ML Kit puede llevar además un recolector de basura, que viene encendido si no se le dice otra cosa.',
  ],
  fuentes: [kit('§1.2, §2.3 y §3.4, figura 3.1'), nomicon],
  piezas: [...elKit, ...rust],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'inferencia',
      hacia: 'region',
      explicacion: 'Decide cuándo se crea, qué valores van dentro y cuándo se quita.',
    },
    {
      tipo: 'precede',
      desde: 'region',
      hacia: 'cima',
      explicacion: 'Las de abajo se crearon antes y se quitan después.',
    },
    {
      tipo: 'controla',
      desde: 'duena',
      hacia: 'nombre',
      explicacion: "Un `'a` no puede pasar del punto en el que la dueña desaparece. Ella no espera por él.",
    },
    {
      tipo: 'compite',
      desde: 'inferencia',
      hacia: 'duena',
      explicacion: 'En el ML Kit, el sitio de cada valor lo elige el compilador. En Rust, quien programa.',
    },
  ],
  recorridos: [
    {
      id: 'quien-decide',
      titulo: 'Quién decide',
      pasos: [
        { pieza: 'inferencia', texto: 'El compilador reparte los valores entre regiones.' },
        { pieza: 'region', texto: 'Cada región es memoria de verdad.' },
        { pieza: 'cima', texto: 'Se quitan de arriba abajo, enteras.' },
        { pieza: 'duena', texto: 'En Rust, cada valor se libera en la línea en la que desaparece su dueña.' },
        {
          pieza: 'nombre',
          texto: "Y `'a` solo compara. Llega hasta la línea 12 y `otra` acaba en la 11, así que no compila.",
        },
      ],
    },
  ],
};

export default lamina;
