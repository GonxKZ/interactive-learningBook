import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'anadido-atomico',
  nombre: 'añadido atómico',
  ingles: 'record append',
  variantes: ['añadir un registro', 'record append'],
  necesidad:
    'Muchos programas escriben al final del mismo archivo. Si cada uno mira cuánto mide y escribe ahí, se pisan.',
  definicion:
    'Operación de GFS en la que el programa da los datos y no dice dónde van. El sistema elige el sitio, los escribe enteros al menos una vez y devuelve dónde han quedado.',
  frontera:
    'Al menos una vez puede ser dos. Entre los registros quedan repetidos, relleno y huecos, y quien lee tiene que saber saltárselos.',
  falsosAmigos: [
    {
      palabra: 'O_APPEND',
      idioma: 'en',
      aclaracion:
        'La opción de Unix hace algo parecido con un archivo de una sola máquina, y ahí no hay repetidos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'operacion-idempotente',
      vinculo: 'se-distingue-de',
      explicacion:
        'Repetir un añadido deja dos copias. Hace falta un número en cada registro para reconocer la segunda.',
    },
  ],
  citas: [{ recurso: '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp', lugar: '§3.3, pp. 6-7' }],
});
