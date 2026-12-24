import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-hbm',
  nombre: 'HBM',
  ingles: 'high bandwidth memory',
  variantes: ['HBM2', 'HBM3', 'HBM2e', 'memoria apilada', 'memoria HBM'],
  necesidad:
    'Hacer que cada cable vaya más deprisa tiene un límite, y en una placa no caben miles de cables.',
  definicion:
    'DRAM en pilas de chips puestos unos encima de otros, dentro del mismo paquete que la GPU. La pila y la GPU se unen por una lámina de silicio en la que caben miles de cables.',
  frontera: 'La cantidad se decide al fabricar el paquete, y no se puede ampliar después.',
  falsosAmigos: [
    {
      palabra: 'high bandwidth',
      idioma: 'en',
      aclaracion:
        'Lo alto es el caudal del conjunto. Por cada cable pasan menos bits que en una GDDR del mismo año.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'dram', vinculo: 'es-un', explicacion: 'Son chips de DRAM, colocados de otra manera.' },
    {
      termino: 'memoria-gddr',
      vinculo: 'alternativa-a',
      explicacion: 'Menos cables, cada uno mucho más rápido, y más barata.',
    },
  ],
  citas: [
    { recurso: '17-2016-nvidia-pascal-gp100-whitepaper', lugar: 'pág. 16' },
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'págs. 35 y 36' },
  ],
});
