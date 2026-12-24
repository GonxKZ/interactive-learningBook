import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-gddr',
  nombre: 'GDDR',
  ingles: 'graphics double data rate memory',
  variantes: ['GDDR6', 'GDDR6X', 'GDDR7', 'GDDR5', 'memoria GDDR'],
  necesidad:
    'Una GPU necesita muchos más bytes por segundo que una CPU, y en una placa solo caben unos cientos de cables hasta la memoria.',
  definicion:
    'La DRAM de las tarjetas gráficas corrientes. Va en chips sueltos alrededor de la GPU, con pocos cables, y por cada uno pasan muchísimos bits por segundo.',
  frontera:
    'Lo que da depende también de cuántos cables lleve la tarjeta. Con la misma GDDR6 hay tarjetas con el doble de caudal que otras.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dram',
      vinculo: 'es-un',
      explicacion: 'Los bits se guardan igual, en condensadores que hay que refrescar.',
    },
    {
      termino: 'memoria-hbm',
      vinculo: 'alternativa-a',
      explicacion: 'Llega a un caudal parecido o mayor con muchos más cables, más lentos.',
    },
  ],
  citas: [
    { recurso: '17-2018-nvidia-turing-whitepaper', lugar: 'pág. 12' },
    { recurso: '17-2025-nvidia-rtx-blackwell-whitepaper', lugar: 'pág. 47' },
  ],
});
