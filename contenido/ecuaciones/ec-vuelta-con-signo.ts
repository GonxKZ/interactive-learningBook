import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const resto = (dividendo: number, divisor: number): number => ((dividendo % divisor) + divisor) % divisor;

const ecuacion: Ecuacion = {
  id: 'ec-vuelta-con-signo',
  titulo: 'El número que queda después de dar la vuelta',
  tex: 'v = \\bigl((k + 2^{n-1}) \\bmod 2^n\\bigr) - 2^{n-1}',
  seLee:
    'Súmale al resultado exacto la mitad de la rueda, quédate con el resto de dividir entre la rueda entera y vuelve a quitar la mitad.',
  simbolos: [
    {
      id: 'k',
      tex: 'k',
      nombre: 'resultado exacto',
      seLee: 'ka',
      queEs: 'Lo que daría la cuenta hecha en papel, sin límite de cifras.',
      unidad: null,
      minimo: -300,
      maximo: 300,
      paso: 1,
      inicial: 128,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'anchura',
      seLee: 'ene',
      queEs: 'Cuántos bits tiene el sitio donde se guarda el resultado.',
      unidad: ['bit', 'bits'],
      minimo: 2,
      maximo: 10,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'v',
    nombre: 'lo que queda',
    seLee: 'uve',
    unidad: null,
    queEs: 'El número que se lee, con signo, en los bits que han quedado.',
  },
  calcular: ({ k = 0, n = 8 }) => {
    const mitad = 2 ** (n - 1);
    return resto(k + mitad, 2 * mitad) - mitad;
  },
  ejemplo: {
    valores: { k: 128, n: 8 },
    desarrollo: ['((128 + 2⁷) mod 2⁸) − 2⁷', '(256 mod 256) − 128', '0 − 128', '−128'],
  },
  limites:
    'Es lo que hace el procesador con los bits. En C, si la cuenta es con signo y no cabe, la norma no promete ningún resultado. El resto de esta fórmula nunca es negativo, y el `%` de C sí puede serlo.',
  cita: { recurso: 'von-neumann-1945-edvac', lugar: '§8.1' },
};

export default ecuacion;
