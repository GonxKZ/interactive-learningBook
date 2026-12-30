import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monolito-modular',
  nombre: 'monolito modular',
  ingles: 'modular monolith',
  variantes: ['monolitos modulares', 'modular monolith'],
  necesidad:
    'Un programa grande se quiere dividir en partes con fronteras claras, sin pagar por cada llamada lo que cuesta un mensaje.',
  definicion:
    'Aplicación que se compila y se publica entera, dividida por dentro en módulos que solo se usan por su cabecera.',
  frontera:
    'Nada impide saltarse una frontera, que es escribir un `#include`. Hay que vigilarlo con pruebas o con lo que ofrezca el lenguaje. Un fallo de memoria en un módulo tira todos.',
  falsosAmigos: [
    {
      palabra: 'núcleo monolítico',
      idioma: 'es',
      aclaracion: 'Es un núcleo de sistema operativo que lo lleva casi todo en el mismo espacio de memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microservicio',
      vinculo: 'alternativa-a',
      explicacion: 'Ahí cada módulo está en su proceso.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2014_lewis_fowler_microservices',
      lugar: '«Organized around Business Capabilities» y «Are Microservices the Future?»',
    },
  ],
});
