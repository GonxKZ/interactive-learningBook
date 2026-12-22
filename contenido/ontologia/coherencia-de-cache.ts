import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coherencia-de-cache',
  nombre: 'coherencia de caché',
  ingles: 'cache coherence',
  variantes: ['cache coherence', 'coherencia de las cachés'],
  necesidad:
    'Dos núcleos pueden tener cada uno su copia de los mismos bytes. Si uno los cambia y nadie avisa al otro, el programa calcula mal aunque no tenga ningún error. Hacía falta nombrar lo que el chip se compromete a cumplir para que las copias no se noten.',
  definicion:
    'Compromiso que cumple el hardware para cada posición de memoria: en cada momento, o un solo núcleo puede escribirla o varios pueden leerla, y cada periodo empieza con el valor que dejó el último periodo de escritura.',
  frontera:
    'Habla de una posición cada vez. No dice en qué orden ve un núcleo las escrituras de otro en dos posiciones distintas, ni cuánto tarda en verlas, ni protege una lectura y una escritura seguidas de que otro núcleo se cuele en medio. Tampoco alcanza a lo que todavía está en la cola de escrituras de un núcleo o en un registro.',
  falsosAmigos: [
    {
      palabra: 'consistencia',
      idioma: 'es',
      aclaracion:
        'Es otra cosa: la consistencia de memoria dice qué valores puede devolver cada lectura cuando un programa toca varias posiciones. Una máquina coherente puede tener un modelo de consistencia muy permisivo.',
    },
    {
      palabra: 'coherence',
      idioma: 'en',
      aclaracion:
        'Hay textos antiguos que usan *coherence* y *consistency* sin distinguirlas. En los actuales, *coherence* va posición a posición y *consistency* las abarca todas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'presupone',
      explicacion: 'Sin copias en varias cachés no hay nada que mantener de acuerdo.',
    },
    {
      termino: 'consistencia-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion:
        'La coherencia ordena las escrituras de cada posición. La consistencia dice cómo se combinan las de posiciones distintas.',
    },
    {
      termino: 'protocolo-mesi',
      vinculo: 'se-implementa-con',
      explicacion: 'Un protocolo reparte los permisos de cada línea con mensajes entre las cachés.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§2.4, pp. 12-15' },
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§3.3, pp. 21-22' },
  ],
});
