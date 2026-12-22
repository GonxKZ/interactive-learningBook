import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'protocolo-mesi',
  nombre: 'protocolo MESI',
  ingles: 'MESI protocol',
  variantes: ['MESI', 'protocolo de Illinois', 'Illinois protocol'],
  necesidad:
    'Casi todos los programas leen un dato y un momento después lo escriben. Con tres estados, eso cuesta dos peticiones aunque ningún otro núcleo tenga la línea. Hacía falta apuntar que se es el único que la tiene.',
  definicion:
    'Protocolo de coherencia que pone cada línea de cada caché en uno de cuatro estados: modificada (la única copia buena, que se puede escribir), exclusiva (la única copia, igual que la memoria), compartida (solo se puede leer) o inválida.',
  frontera:
    'Los cuatro estados son los estables. Una implementación tiene además muchos estados de paso, para las líneas que están a medio conseguir. Y el nombre dice qué estados hay, no cómo viajan los mensajes: hay MESI sobre un bus y MESI con directorio.',
  falsosAmigos: [
    {
      palabra: 'exclusiva',
      idioma: 'es',
      aclaracion:
        'Una línea modificada también está en un solo núcleo. Lo que distingue al estado E es que, además, la memoria está al día.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Sus estados son los permisos que reparte la coherencia.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Cada línea lleva un solo estado, que vale para todas las variables que haya dentro.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§6.4.1, pp. 97-99, y §7.3, pp. 123-126' },
    { recurso: 'ref-papamarcos-patel-1984-illinois-mesi', lugar: 'ficha del catálogo' },
  ],
});
