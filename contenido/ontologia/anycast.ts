import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'anycast',
  nombre: 'anycast',
  ingles: 'anycast',
  variantes: [],
  necesidad:
    'Un ataque que llega desde medio mundo a una sola dirección cae entero en un solo centro de datos.',
  definicion:
    'Anunciar la misma dirección IP desde muchos sitios. Cada paquete acaba en uno de ellos, que suele ser el más cercano por donde va la red, y un ataque se reparte igual que se reparten los clientes.',
  frontera:
    'Quien decide a cuál llega es la red y no el servidor. Si a mitad de una conexión cambian las rutas, los paquetes pueden acabar en otro sitio que no sabe nada de ella.',
  falsosAmigos: [
    {
      palabra: 'multicast',
      idioma: 'en',
      aclaracion: 'Un paquete llega a muchos. Con *anycast* llega a uno de entre muchos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proxy',
      vinculo: 'se-distingue-de',
      explicacion: 'Un proxy recibe la conexión y la pasa. Aquí no hay nada en medio, solo rutas.',
    },
  ],
  citas: [
    { recurso: '16_lib_2020_google_bsrs_10_mitigating_dos_attacks', lugar: '«Defendable Architecture»' },
  ],
});
