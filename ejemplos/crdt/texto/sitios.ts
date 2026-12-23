// Dos personas escriben a la vez, y la posición es un número.

// region: transforma
type Mete = { readonly donde: number; readonly letra: string };

const aplica = (texto: string, { donde, letra }: Mete): string =>
  texto.slice(0, donde) + letra + texto.slice(donde);

/** Lo que hay que hacer aquí para que `llega` signifique lo que
 *  significaba allí, cuando aquí ya se ha hecho `mia`. */
const transforma = (llega: Mete, mia: Mete): Mete =>
  llega.donde > mia.donde ? { ...llega, donde: llega.donde + 1 } : llega;
// endregion

const ana: Mete = { donde: 0, letra: 'A' };
const bea: Mete = { donde: 2, letra: 'D' };

const deAna = aplica('BC', ana);
const deBea = aplica('BC', bea);
console.log(`Ana ve ${deAna}, y Bea ve ${deBea}`);
console.log('les llega lo de la otra tal cual:');
console.log(
  `  Ana ve ${aplica(deAna, bea)}, y Bea ve ${aplica(deBea, ana)}`,
);
console.log('les llega transformado:');
console.log(
  `  Ana ve ${aplica(deAna, transforma(bea, ana))}, ` +
    `y Bea ve ${aplica(deBea, transforma(ana, bea))}`,
);

const una: Mete = { donde: 1, letra: 'x' };
const otra: Mete = { donde: 1, letra: 'y' };
const primera = aplica(aplica('BC', una), transforma(otra, una));
const segunda = aplica(aplica('BC', otra), transforma(una, otra));
console.log('y si las dos escriben en el mismo sitio:');
console.log(`  una ve ${primera}, y la otra ve ${segunda}`);
