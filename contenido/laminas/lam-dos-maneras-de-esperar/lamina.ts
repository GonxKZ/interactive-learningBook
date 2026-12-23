import type { Lamina } from '#dominio/anatomia/lamina.ts';

const VOLKOV = { recurso: '17-2010-volkov-lower-occupancy', lugar: 'págs. 12 a 14' };
const TURING = { recurso: '17-2026-nvidia-turing-tuning-guide-13-5', lugar: '§1.4.1.1' };
const ADA = { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 10' };

const lamina: Lamina = {
  id: 'lam-dos-maneras-de-esperar',
  titulo: 'No esperar, con más warps o con más cuentas',
  pregunta: '¿Hacen falta muchos warps para que las unidades no se paren?',
  omite: [
    'Las otras tres particiones del SM, que hacen lo mismo con sus propios warps.',
    'Las lecturas de la memoria, que tardan cien veces más que una `FFMA` y se tapan de la misma manera.',
  ],
  fuentes: [VOLKOV, TURING, ADA],
  piezas: [
    {
      id: 'planificador',
      padre: null,
      nombre: 'El planificador',
      categoria: 'implementacion',
      queEs: 'Uno de los cuatro del SM. En cada ciclo empieza una instrucción de uno de sus warps.',
      porQue: 'Mientras tenga un warp listo no se salta ningún turno.',
      sinElla: 'Un warp que espera dejaría paradas las unidades, aunque otro tuviera trabajo.',
      cita: ADA,
    },
    {
      id: 'unidades',
      padre: null,
      nombre: 'Las 32 unidades',
      categoria: 'implementacion',
      queEs: 'Hacen la misma `FFMA` para los 32 carriles de un warp.',
      porQue: 'Pueden empezar otra en cada ciclo, y tardan cuatro en acabar la primera.',
      sinElla: 'No habría dónde hacer las cuentas.',
      cifras: [
        {
          nombre: 'Lo que tarda una',
          valor: '4 ciclos',
          categoria: 'observacion',
          matiz: 'medido, encadenando miles',
        },
      ],
      cita: ADA,
    },
    {
      id: 'muchos',
      padre: null,
      nombre: 'Cuatro warps con una cadena',
      categoria: 'ilustracion',
      queEs: 'Cada hilo tiene una sola cuenta empezada, y la siguiente la necesita acabada.',
      porQue: 'Cuando el cuarto empieza la suya, la del primero ya está.',
      sinElla: 'Con uno solo de estos warps, tres de cada cuatro turnos se quedan vacíos.',
      cita: VOLKOV,
    },
    {
      id: 'muchos/warp',
      padre: 'muchos',
      nombre: 'Uno de los cuatro',
      categoria: 'ilustracion',
      queEs: '32 hilos que hacen `x = x * a + b` una y otra vez.',
      porQue: 'Empieza una `FFMA` y espera tres ciclos, que aprovechan los otros.',
    },
    {
      id: 'muchos/registros',
      padre: 'muchos',
      nombre: 'Sus registros',
      categoria: 'ilustracion',
      queEs: 'Un resultado por hilo, y aparte los índices y las direcciones de cada uno.',
      porQue: 'Son 128 hilos, así que son 128 copias de todo lo que no es el resultado.',
    },
    {
      id: 'pocos',
      padre: null,
      nombre: 'Un warp con cuatro cadenas',
      categoria: 'ilustracion',
      queEs: 'Cada hilo lleva cuatro cuentas que no se necesitan entre sí.',
      porQue: 'Un warp no se para al empezar una cuenta, sino al necesitar un resultado que no está.',
      sinElla: 'Para tapar lo mismo harían falta otros tres warps.',
      cita: VOLKOV,
    },
    {
      id: 'pocos/cadena',
      padre: 'pocos',
      nombre: 'Una de las cadenas',
      categoria: 'ilustracion',
      queEs: 'La primera, `x[0] = x[0] * a + b`. Las otras hacen lo mismo con `x[1]`, `x[2]` y `x[3]`.',
      porQue: 'Le vuelve a tocar cada cuatro ciclos, justo cuando su resultado está listo.',
    },
    {
      id: 'pocos/registros',
      padre: 'pocos',
      nombre: 'Sus registros',
      categoria: 'ilustracion',
      queEs: 'Cuatro resultados por hilo, y los índices y las direcciones de 32 hilos.',
      porQue: 'Los resultados ocupan igual que antes, y lo demás, la cuarta parte.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'planificador',
      hacia: 'muchos/warp',
      explicacion: 'Elige en cada ciclo uno que no esté esperando.',
    },
    {
      tipo: 'controla',
      desde: 'planificador',
      hacia: 'pocos/cadena',
      explicacion: 'Es siempre el mismo warp, con otra de sus cuentas.',
    },
    {
      tipo: 'alimenta',
      desde: 'muchos/registros',
      hacia: 'unidades',
      explicacion: 'De ahí salen los números de cada `FFMA`, y ahí vuelve el resultado.',
    },
    {
      tipo: 'alimenta',
      desde: 'pocos/registros',
      hacia: 'unidades',
      explicacion: 'De ahí salen los números de cada `FFMA`, y ahí vuelve el resultado.',
    },
    {
      tipo: 'espera',
      desde: 'muchos/warp',
      hacia: 'unidades',
      explicacion: 'No puede seguir hasta que pasen cuatro ciclos.',
    },
  ],
  recorridos: [
    {
      id: 'dos-maneras',
      titulo: 'Cuatro ciclos, de una manera y de la otra',
      pasos: [
        {
          pieza: 'planificador',
          texto: 'Tiene cuatro turnos por delante antes de que acabe la primera cuenta.',
        },
        { pieza: 'muchos/warp', texto: 'En el primero empieza la de un warp, que se queda esperando.' },
        { pieza: 'muchos', texto: 'En los tres siguientes, las de los otros tres. No sobra ningún turno.' },
        { pieza: 'unidades', texto: 'La primera ya ha acabado, y vuelve a tocarle a su warp.' },
        { pieza: 'pocos/cadena', texto: 'Con un solo warp, el primer turno es para la primera cadena.' },
        { pieza: 'pocos', texto: 'El warp no espera. Empieza la segunda, la tercera y la cuarta.' },
        {
          pieza: 'pocos/registros',
          texto: 'El primer resultado ya está en su registro, y la primera cadena puede seguir.',
        },
      ],
    },
  ],
};

export default lamina;
