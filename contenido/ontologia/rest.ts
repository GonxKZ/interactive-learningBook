import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rest',
  nombre: 'REST',
  ingles: 'representational state transfer',
  variantes: [],
  necesidad:
    'Millones de clientes hablan con servidores que no conocen, a través de máquinas que no son de ninguno de los dos, y todo tiene que poder cambiar por separado.',
  definicion:
    'Estilo de arquitectura, el de la web, en el que cada petición lleva todo lo necesario para entenderla, las respuestas dicen si se pueden guardar y todos los componentes hablan de la misma manera. Así cualquiera puede ponerse en medio.',
  frontera:
    'Es un conjunto de restricciones, y no un protocolo ni un formato. Un servicio puede mandar JSON por HTTP y no cumplir casi ninguna.',
  falsosAmigos: [
    {
      palabra: 'RESTful',
      idioma: 'en',
      aclaracion:
        'Se llama así a casi cualquier servicio con direcciones y JSON. Muchos guardan la sesión en el servidor, que es lo primero que REST descarta.',
    },
    {
      palabra: 'stateless',
      idioma: 'en',
      aclaracion:
        'El servidor sí guarda datos. Lo que no guarda es por dónde iba su conversación con cada cliente.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-a-procedimiento-remoto',
      vinculo: 'alternativa-a',
      explicacion:
        'Allí cada servicio tiene sus propias funciones. Aquí todos tienen las mismas pocas operaciones sobre recursos distintos.',
    },
    {
      termino: 'cache',
      vinculo: 'presupone',
      explicacion: 'Las respuestas dicen si se pueden guardar, y por cuánto tiempo.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2000_fielding_architectural_styles_network_software_rest_thesis',
      lugar: '§5.1, pp. 95-103',
    },
  ],
});
