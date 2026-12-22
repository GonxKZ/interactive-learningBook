import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'spectre',
  nombre: 'Spectre',
  ingles: 'Spectre',
  variantes: ['ataques Spectre', 'Spectre attacks', 'CVE-2017-5753', 'CVE-2017-5715'],
  necesidad:
    'Un programa puede comprobar bien sus límites y que el procesador, al adivinar, ejecute lo que va detrás de la comprobación antes de conocer el resultado.',
  definicion:
    'Familia de ataques que consiguen que un programa ejecute por especulación una lectura que en su orden normal no haría, y averiguan el valor leído por la huella que deja en la caché.',
  frontera:
    'El programa atacado lee datos a los que tiene derecho. Lo que se rompe es una comprobación suya, y por eso las tablas de páginas separadas no lo evitan. [[meltdown|Meltdown]] lee datos a los que el programa no tiene derecho.',
  falsosAmigos: [
    {
      palabra: 'fallo',
      idioma: 'es',
      aclaracion:
        'No hay un error en el programa atacado ni en el resultado que da el procesador. Los dos cumplen lo que prometen.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ejecucion-especulativa',
      vinculo: 'presupone',
      explicacion: 'Sin ella, la lectura no llegaría a hacerse.',
    },
    {
      termino: 'canal-lateral',
      vinculo: 'presupone',
      explicacion: 'El valor leído se tira, y solo se conoce por lo que tarda después otra lectura.',
    },
    {
      termino: 'meltdown',
      vinculo: 'se-distingue-de',
      explicacion:
        'Spectre engaña a la predicción. Meltdown aprovecha lo que se ejecuta detrás de una instrucción que falla.',
    },
  ],
  citas: [
    { recurso: 'kocher-2019-spectre', lugar: '§I.B, pág. 2' },
    { recurso: 'kocher-2019-spectre', lugar: '§III, pág. 5' },
  ],
});
