import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proxy-asincrono',
  nombre: 'proxy asíncrono',
  ingles: 'async proxy',
  variantes: ['async proxy', 'valla de proxy', 'proxy fence'],
  necesidad:
    'Desde Hopper hay unidades que copian memoria por su cuenta, sin pasar por las lecturas y escrituras de los hilos. Las vallas corrientes ordenan esas lecturas y escrituras, y no lo que hacen las otras.',
  definicion:
    'El nombre que da el modelo de PTX a esa otra manera de llegar a la memoria. Las lecturas y escrituras de siempre van por el proxy genérico.',
  frontera:
    'Entre dos accesos por proxies distintos hace falta una valla de proxy, aunque sean del mismo hilo y a la misma dirección. En las tarjetas anteriores a la capacidad 9.0 los kernels no tienen estas copias.',
  falsosAmigos: [
    {
      palabra: 'proxy',
      idioma: 'en',
      aclaracion:
        'No es el servidor intermediario de una red, ni el [[proxy|patrón Proxy]] de los programas. Aquí es solo una etiqueta para el camino que sigue un acceso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'valla-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'Una valla corriente ordena accesos del mismo proxy. Para cruzar de uno a otro hay otra.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§8.6' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.3.1' },
  ],
});
