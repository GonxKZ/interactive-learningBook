import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'carril',
  nombre: 'carril',
  ingles: 'lane',
  variantes: ['carriles', 'lane', 'elemento de un vector'],
  necesidad:
    'En un registro de 64 bytes caben dieciséis `float`, y hace falta poder hablar del sitio de cada uno.',
  definicion:
    'Cada uno de los sitios en los que se reparte un registro vectorial. En cada sitio va un número.',
  frontera:
    'Cuántos hay depende del ancho del registro y de lo que ocupe el número. El mismo registro tiene dieciséis carriles para `float` y sesenta y cuatro para bytes. Casi todas las instrucciones suman o multiplican el carril 3 de un registro con el carril 3 del otro. Para pasar un número de un carril a otro hacen falta instrucciones distintas.',
  falsosAmigos: [
    {
      palabra: 'lane',
      idioma: 'en',
      aclaracion:
        'Los manuales de Intel llaman así también a cada trozo de 128 bits de un registro más ancho. Ahí dentro caben varios de estos carriles.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'simd', vinculo: 'presupone', explicacion: 'Sin registros anchos no hay nada que repartir.' },
    {
      termino: 'warp',
      vinculo: 'se-distingue-de',
      explicacion: 'En una GPU los carriles de un warp son hilos, y siempre hay 32.',
    },
  ],
  citas: [
    { recurso: 'gcc-2026-vector-extensions', lugar: '§7.8' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§15.1.1, pág. 385' },
  ],
});
