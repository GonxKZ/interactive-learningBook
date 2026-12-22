import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'protocolo-de-espionaje',
  nombre: 'protocolo de espionaje',
  ingles: 'snooping protocol',
  variantes: ['snooping protocol', 'snooping', 'protocolos de espionaje'],
  necesidad:
    'Las reglas de la coherencia tienen que cumplirlas entre todas las cachés, y ninguna sabe qué hay en las demás. La manera más directa es que todas oigan las peticiones de todas, y hacía falta un nombre para los protocolos que lo hacen así.',
  definicion:
    'Protocolo de coherencia en el que cada petición se anuncia a todas las cachés, que la reciben en el mismo orden y deciden cada una por su cuenta si tienen que entregar la línea, tirar su copia o no hacer nada.',
  frontera:
    'Suele dibujarse con un bus, un cable que transmite una petición cada vez, pero no lo exige: hay máquinas que anuncian las peticiones por otras redes y les ponen orden de otra manera. Lo que sí necesita es que todas las cachés vean en el mismo orden las peticiones de cada línea.',
  falsosAmigos: [
    {
      palabra: 'snooping',
      idioma: 'en',
      aclaracion:
        'En redes y en seguridad, *snooping* es leer mensajes ajenos sin permiso. Aquí las cachés escuchan porque el protocolo se lo exige.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'presupone',
      explicacion: 'Es una manera de cumplir lo que promete la coherencia.',
    },
    {
      termino: 'directorio-de-coherencia',
      vinculo: 'alternativa-a',
      explicacion:
        'El espionaje avisa a todos y acaba en dos pasos. El directorio avisa solo a los que hace falta y a veces necesita tres.',
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§6.4.3, p. 103, y §7.1, pp. 107-111' },
  ],
});
