import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'np-completo',
  nombre: 'NP-completo',
  ingles: 'NP-complete',
  variantes: ['NP-completos', 'NP-completa', 'NP-completas', 'NP-completitud'],
  necesidad:
    'De muchos problemas no se conoce ningún método rápido, y nadie sabe demostrar que no lo haya. Hace falta otra manera de decir que buscarlo es mala idea.',
  definicion:
    'Se dice de un problema cuya solución se comprueba en tiempo polinómico, y en el que se puede convertir cualquier otro que se compruebe así. Un método rápido para uno de ellos lo sería para todos.',
  frontera:
    'Habla del peor caso. Muchos de los que se presentan en la práctica se resuelven, y los de tamaño pequeño también. Y que no haya un método rápido se cree, pero no está demostrado.',
  falsosAmigos: [
    {
      palabra: 'NP',
      idioma: 'en',
      aclaracion: 'No son las siglas de «no polinómico». Ordenar una lista también está en NP, y es fácil.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'clase-np',
      vinculo: 'presupone',
      explicacion: 'Son los más difíciles de los que se comprueban en tiempo polinómico.',
    },
    {
      termino: 'reduccion-polinomica',
      vinculo: 'presupone',
      explicacion: 'Se demuestra convirtiendo en él otro que ya se sabe que lo es.',
    },
  ],
  citas: [{ recurso: 'dpv-2006-ch08', lugar: '«Reductions, again», pp. 13-14' }],
});
