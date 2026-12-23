import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hiperpaginacion',
  nombre: 'hiperpaginación',
  ingles: 'thrashing',
  variantes: ['thrashing', 'hiperpagina', 'hiperpaginar'],
  necesidad:
    'A veces un ordenador se arrastra sin que nadie esté calculando nada. El procesador está casi parado, el disco no descansa y ningún programa tiene la culpa por sí solo. Había que ponerle nombre a esa situación para poder reconocerla.',
  definicion:
    'Situación en la que los procesos pasan la mayor parte del tiempo esperando páginas que acaban de perder. Ocurre cuando la memoria no alcanza para los [[conjunto-de-trabajo|conjuntos de trabajo]] que están activos, y cada página que entra echa otra que hará falta enseguida.',
  frontera:
    'Tener muchos fallos de página no basta. Un programa que lee un archivo por primera vez también falla sin parar, pero avanza. Aquí se vuelven a traer páginas que ya habían estado en la memoria.',
  falsosAmigos: [
    {
      palabra: 'cache thrashing',
      idioma: 'en',
      aclaracion:
        'Es lo mismo en la caché del procesador, con líneas en vez de páginas. Lo resuelve el hardware en nanosegundos y el sistema operativo no interviene.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conjunto-de-trabajo',
      vinculo: 'presupone',
      explicacion: 'Se define comparando la memoria que hay con la suma de los conjuntos de trabajo.',
    },
    {
      termino: 'espacio-de-intercambio',
      vinculo: 'se-distingue-de',
      explicacion:
        'Usar el intercambio no es hiperpaginar. Y una máquina sin intercambio también puede hiperpaginar, con páginas de archivos.',
    },
    {
      termino: 'fallo-de-pagina',
      vinculo: 'presupone',
      explicacion: 'El tiempo se pierde en fallos mayores, uno detrás de otro.',
    },
  ],
  citas: [
    { recurso: '03-paper-1968-denning-ws-1968', lugar: 'p. 332' },
    { recurso: '03-libro-2023-ostep-22-vm-beyondphys-policy', lugar: '§22.11' },
  ],
});
