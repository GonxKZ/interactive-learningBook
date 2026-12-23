// Las baldosas de siempre y tres más: `leaq` como multiplicación.
import {
  baldosa,
  baldosasDe as lasDeSiempre,
  type Baldosa,
} from './baldosas.ts';

// region: nueve
export const baldosasDe = (tres: number): Baldosa[] => [
  baldosa('mul(R1, 9)', 11, 'leaq (R1,R1,8), D'),
  baldosa('mul(R1, 5)', 11, 'leaq (R1,R1,4), D'),
  baldosa('mul(R1, 3)', 11, 'leaq (R1,R1,2), D'),
  ...lasDeSiempre(tres),
];
// endregion
