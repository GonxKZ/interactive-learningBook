import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proxy',
  nombre: 'Proxy',
  ingles: 'Proxy',
  variantes: ['patrón Proxy', 'apoderado', 'proxies'],
  necesidad:
    'Se quiere usar un objeto que está lejos, que cuesta mucho cargar o al que no todo el mundo puede llegar.',
  definicion:
    'Patrón que pone en lugar de un objeto otro con las mismas funciones, que decide cuándo y cómo llega la llamada al de verdad.',
  frontera:
    'Un Decorator añade algo a lo que hace el objeto, y un Proxy decide si se llega a él. Un `std::unique_ptr` es uno que se ocupa de destruirlo.',
  falsosAmigos: [
    {
      palabra: 'proxy',
      idioma: 'en',
      aclaracion:
        'Un servidor proxy pasa peticiones de red de unos a otros. Es la misma idea entre máquinas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion:
        'El artículo de 1993 cuenta tres usos, para lo que está lejos, para lo que se carga tarde y para lo protegido.',
    },
    {
      termino: 'decorator',
      vinculo: 'se-distingue-de',
      explicacion:
        'Por dentro son iguales, un objeto con un puntero a otro. Se distinguen en para qué se ponen.',
    },
  ],
  citas: [{ recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.2, p. 6' }],
});
