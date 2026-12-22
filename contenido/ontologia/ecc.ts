import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ecc',
  nombre: 'ECC',
  ingles: 'error-correcting code',
  variantes: [
    'código corrector de errores',
    'códigos correctores de errores',
    'memoria ECC',
    'SECDED',
    'SEC-DED',
  ],
  necesidad:
    'De vez en cuando un bit de la memoria cambia solo. Sin nada que lo note, el programa sigue adelante con un dato falso.',
  definicion:
    'Bits de más, calculados a partir de los datos, con los que se puede descubrir que alguno ha cambiado y a veces saber cuál. El habitual en la memoria de los servidores añade 8 a cada 64, corrige un bit y avisa de dos.',
  frontera:
    'Con tres bits cambiados en la misma palabra no promete nada. Tres de cada cuatro veces los toma por uno solo, cambia un cuarto bit y da el resultado por bueno.',
  falsosAmigos: [
    {
      palabra: 'ECC',
      idioma: 'en',
      aclaracion:
        'En criptografía son las siglas de *elliptic-curve cryptography*, criptografía de curva elíptica, que no tiene ninguna relación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'rowhammer',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el fallo que este código no basta para tapar.',
    },
    {
      termino: 'dram',
      vinculo: 'presupone',
      explicacion:
        'Aquí protege los datos guardados en chips de DRAM, con uno más por cada ocho. El mismo método sirve para un disco o para un mensaje.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: 'apéndice C, pp. 106-107' },
    { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§6.3 y tabla 5, p. 8' },
  ],
});
