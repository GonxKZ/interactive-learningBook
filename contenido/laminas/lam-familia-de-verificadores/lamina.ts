import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const prusti: Cita = {
  recurso: '10-2022-astrauskas-et-al-prusti-project-formal-verification-rust',
  lugar: '§1',
};
const aeneas: Cita = {
  recurso: '10-2022-ho-protzenko-aeneas-rust-verification-icfp22',
  lugar: '§1 y §2',
};
const oxide: Cita = { recurso: '10-2021-weiss-et-al-oxide-essence-of-rust-v4', lugar: '§1 y §3.8' };
const rustbelt: Cita = { recurso: '10-2018-jung-et-al-rustbelt-popl18', lugar: '§1.2' };
const refinedrust: Cita = { recurso: '10-2024-gaher-et-al-refinedrust-pldi24', lugar: '§1 y §6' };
const refinedc: Cita = { recurso: '10-2021-sammler-et-al-refinedc-pldi21', lugar: '§1' };
const dimsum: Cita = { recurso: '10-2023-sammler-et-al-dimsum-popl23', lugar: '§1' };
const iris: Cita = {
  recurso: '10-2018-jung-et-al-iris-from-the-ground-up-jfp18',
  lugar: '§1 y §2',
};

const paraSeguro: readonly Pieza[] = [
  {
    id: 'sin-unsafe',
    padre: null,
    nombre: 'Rust sin `unsafe`',
    categoria: 'ilustracion',
    queEs: 'Los que parten de un programa que el compilador ya ha aceptado y que no lleva `unsafe`.',
    porQue:
      'Ahí se sabe que cada dato tiene un solo camino para cambiar, y sobra casi todo lo que toca a la memoria.',
  },
  {
    id: 'prusti',
    padre: 'sin-unsafe',
    nombre: 'Prusti',
    categoria: 'implementacion',
    queEs:
      'Demuestra que no hay pánicos ni cuentas que no caben, y los contratos que se le escriban encima de cada función.',
    porQue: 'Para quien programa y no sabe de lógica. Lo de la memoria lo rellena la herramienta.',
    cita: prusti,
  },
  {
    id: 'aeneas',
    padre: 'sin-unsafe',
    nombre: 'Aeneas',
    categoria: 'implementacion',
    queEs: 'Traduce el programa a funciones puras, sin referencias. La demostración se hace sobre ellas.',
    porQue:
      'Para propiedades difíciles, que una persona demuestra en un asistente sin acordarse de la memoria.',
    cita: aeneas,
  },
  {
    id: 'oxide',
    padre: 'sin-unsafe',
    nombre: 'Oxide',
    categoria: 'implementacion',
    queEs:
      'Unas reglas escritas de qué préstamos se admiten, y la demostración de que un programa que las cumple no hace nada indebido.',
    porQue:
      'Sirve para hablar con precisión de lo que hace el comprobador de préstamos, y no para verificar programas.',
    cita: oxide,
  },
];

const paraUnsafe: readonly Pieza[] = [
  {
    id: 'con-unsafe',
    padre: null,
    nombre: 'Rust con `unsafe`',
    categoria: 'ilustracion',
    queEs: 'Los que pueden con el código de dentro de `Vec` o de `Arc`.',
    porQue: 'El compilador no comprueba esas bibliotecas, y todo lo demás se apoya en ellas.',
  },
  {
    id: 'rustbelt',
    padre: 'con-unsafe',
    nombre: 'RustBelt',
    categoria: 'implementacion',
    queEs:
      'Dice qué significa cada tipo y demuestra a mano que `Arc`, `Cell`, `Mutex` y otras bibliotecas lo respetan.',
    porQue: 'De ahí sale que un programa sin `unsafe` que las use está bien. Trabaja con un Rust reducido.',
    cita: rustbelt,
  },
  {
    id: 'refinedrust',
    padre: 'con-unsafe',
    nombre: 'RefinedRust',
    categoria: 'implementacion',
    queEs:
      'Demuestra lo que dicen unos tipos refinados sobre código de Rust sin reescribir, con punteros crudos o sin ellos.',
    porQue: 'Hace sola casi toda la demostración y la entrega escrita. Lo han probado con un `Vec`.',
    cita: refinedrust,
  },
];

const paraOtros: readonly Pieza[] = [
  {
    id: 'otros-lenguajes',
    padre: null,
    nombre: 'Otros lenguajes',
    categoria: 'ilustracion',
    queEs: 'Los que no son de Rust y han salido del mismo grupo de gente.',
    porQue: 'Un programa de Rust llama a código que no lo es.',
  },
  {
    id: 'refinedc',
    padre: 'otros-lenguajes',
    nombre: 'RefinedC',
    categoria: 'implementacion',
    queEs: 'Verifica C con tipos que dicen de quién es cada trozo de memoria y cuánto vale.',
    porQue: 'C no tiene dueños ni préstamos, así que se los ponen en las anotaciones.',
    cita: refinedc,
  },
  {
    id: 'dimsum',
    padre: 'otros-lenguajes',
    nombre: 'DimSum',
    categoria: 'implementacion',
    queEs: 'Junta demostraciones de partes escritas en lenguajes distintos.',
    porQue: 'Para llamar desde un lenguaje con bloques de memoria a ensamblador, que solo tiene números.',
    cita: dimsum,
  },
];

const quienComprueba: readonly Pieza[] = [
  {
    id: 'comprueba',
    padre: null,
    nombre: 'De qué hay que fiarse',
    categoria: 'ilustracion',
    queEs: 'Quién dice al final que la demostración está bien.',
    porQue: 'Si se equivoca, lo demostrado no vale.',
  },
  {
    id: 'prestamos',
    padre: 'comprueba',
    nombre: 'El comprobador de préstamos',
    categoria: 'implementacion',
    queEs: 'El de `rustc`. Acepta o rechaza el programa antes de que empiece nadie a demostrar.',
    porQue: 'Garantiza que dos `&mut` en uso no llevan al mismo dato.',
    sinElla: 'Habría que escribir y demostrar a mano qué punteros no coinciden, como en C.',
  },
  {
    id: 'solucionador',
    padre: 'comprueba',
    nombre: 'Un solucionador',
    categoria: 'implementacion',
    queEs: 'Un programa al que se le da una fórmula y dice si hay manera de cumplirla.',
    porQue: 'Contesta solo. Cuando dice que no la hay, no deja nada que otro pueda repasar.',
    sinElla: 'Cada cuenta tendría que demostrarla una persona.',
    cita: {
      recurso: '10-2019-astrauskas-et-al-prusti-modular-verification-rust-oopsla19',
      lugar: '§7',
    },
  },
  {
    id: 'coq',
    padre: 'comprueba',
    nombre: 'Coq',
    categoria: 'implementacion',
    queEs: 'Un programa que comprueba demostraciones paso a paso, sin buscarlas.',
    porQue:
      'Es una pieza pequeña, y basta con fiarse de ella aunque la demostración la haya escrito otra herramienta.',
    sinElla: 'Habría que creerse demostraciones de miles de líneas que nadie ha leído enteras.',
    cita: iris,
  },
  {
    id: 'iris',
    padre: 'comprueba',
    nombre: 'Iris',
    categoria: 'implementacion',
    queEs: 'Una lógica de separación para programas con varios hilos, escrita dentro de Coq.',
    porQue: 'Permite decir de quién es cada cosa, también cuando es de varios.',
    sinElla: 'Cada proyecto tendría que hacerse su lógica y demostrar que no se contradice.',
    cita: iris,
  },
];

const usa = (desde: string, hacia: string, explicacion: string) =>
  ({ tipo: 'necesita', desde, hacia, explicacion }) as const;

const lamina: Lamina = {
  id: 'lam-familia-de-verificadores',
  titulo: 'Qué demuestra cada herramienta y en qué se apoya',
  pregunta: '¿Qué Rust admite cada una, qué demuestra y de quién hay que fiarse al final?',
  omite: [
    'Kani y Miri, que miran casos: todos hasta un tamaño, o los de una ejecución.',
    'Creusot, Verus, Flux y otras que hacen algo parecido a Prusti.',
  ],
  fuentes: [prusti, aeneas, oxide, rustbelt, refinedrust, refinedc, dimsum, iris],
  piezas: [...paraSeguro, ...paraUnsafe, ...paraOtros, ...quienComprueba],
  relaciones: [
    usa('prusti', 'prestamos', 'De ahí saca qué puede tocar cada función.'),
    usa('prusti', 'solucionador', 'Le pasa cada cuenta que hay que demostrar.'),
    usa(
      'aeneas',
      'prestamos',
      'Solo puede quitar las referencias si cada dato tiene un camino para cambiar.',
    ),
    {
      tipo: 'alimenta',
      desde: 'aeneas',
      hacia: 'comprueba',
      explicacion: 'Entrega funciones puras a un asistente. El de su artículo es `F*`.',
    },
    {
      tipo: 'describe',
      desde: 'oxide',
      hacia: 'prestamos',
      explicacion: 'Coincide con él en las 208 pruebas de `rustc` que cubre.',
    },
    usa('rustbelt', 'iris', 'El significado de cada tipo es una afirmación de Iris.'),
    usa('refinedrust', 'iris', 'Cada regla de sus tipos está demostrada en Iris.'),
    usa('refinedc', 'iris', 'Lo mismo, con los tipos que le pone a C.'),
    usa('dimsum', 'coq', 'Toda la demostración está hecha en Coq.'),
    usa('iris', 'coq', 'Está escrita dentro, y Coq comprueba cada paso.'),
    {
      tipo: 'precede',
      desde: 'rustbelt',
      hacia: 'refinedrust',
      explicacion: 'De él toma cómo contar los préstamos.',
    },
    {
      tipo: 'precede',
      desde: 'refinedc',
      hacia: 'refinedrust',
      explicacion: 'De él toma los tipos refinados y la manera de buscar la demostración sola.',
    },
  ],
  recorridos: [
    {
      id: 'del-que-programa-al-que-demuestra',
      titulo: 'De la que pide menos a la que pide más',
      pasos: [
        { pieza: 'prestamos', texto: 'Ya lo hace el compilador, sin pedirle nada.' },
        { pieza: 'prusti', texto: 'Hay que escribir contratos, casi en Rust.' },
        { pieza: 'aeneas', texto: 'Hay que demostrar, pero sin pensar en la memoria.' },
        {
          pieza: 'refinedrust',
          texto: 'Hay que escribir tipos refinados y demostrar lo que no le salga sola.',
        },
        {
          pieza: 'rustbelt',
          texto: 'Hay que traducir la biblioteca a un Rust reducido y demostrarla a mano.',
        },
      ],
    },
  ],
};

export default lamina;
