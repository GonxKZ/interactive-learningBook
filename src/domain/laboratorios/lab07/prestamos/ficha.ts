import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab07/prestamos',
  titulo: 'Préstamos',
  resumen:
    'Un programa de Rust y, junto a cada línea, los préstamos que están en vigor en ella. Donde dos no pueden convivir está el error, con el mismo código que da `rustc`.',
  representa: [
    'El programa se parte en pasos sencillos, en el mismo orden que `rustc`, y los préstamos se comprueban sobre el camino que puede seguir la ejecución, con ramas y vueltas.',
    'Cada préstamo dura mientras quede por delante algún uso de quien lo lleva, aunque haya pasado de mano en mano por otras variables o por una función.',
    'El préstamo que pone el punto en `v.push(…)` se reserva primero y se hace exclusivo después.',
    'Los movimientos, también de un solo campo, y las variables que pueden llegar vacías a una línea.',
    'Las firmas con tiempos de vida, escritos o callados: qué promete la función y qué exige a quien la llama.',
  ],
  omite: [
    'Solo entiende un trozo de Rust: números, `bool`, `String`, `Vec`, `Box`, referencias y estructuras. No hay enumeraciones, `match`, cierres, rasgos ni genéricos propios.',
    'Los tipos se comprueban lo justo. Si no casan, la mesa lo dice y no da el código de `rustc`.',
    'No hace las cuentas. Si una suma de constantes se sale de su tipo, `rustc` no compila el programa y la mesa no lo avisa. Tampoco pide que haya un `main`.',
    'Los hilos y los cierres no están todavía.',
    'Si un préstamo dura demasiado por más de un motivo, o hay varios usos que chocan con lo mismo, `rustc` señala uno solo, y a veces no es el que señala la mesa. Ha pasado en 6 de los 9660 programas comparados.',
    'Las reglas de antes de 2018 son una aproximación: cada variable se da por usada hasta su llave. El `rustc` de hoy ya no las tiene y no se han podido comparar.',
  ],
  fuentes: [
    {
      recurso: '10-2017-rfc-2094-nll',
      lugar: '«Liveness», «Layer 4: Named lifetimes» y «Layer 5: How the borrow check works»',
    },
    {
      recurso: '10-2017-rfc-2025-nested-method-calls',
      lugar: '«Introducing reservations» y «When are two-phase borrows used»',
    },
  ],
};
