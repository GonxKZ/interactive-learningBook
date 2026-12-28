import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-de-operaciones',
  nombre: 'registro de operaciones',
  ingles: 'operation log',
  variantes: ['operation log'],
  necesidad: 'El maestro lo tiene todo en memoria, y si se apaga se perdería qué trozos forman cada archivo.',
  definicion:
    'Archivo en el que el maestro de GFS apunta cada cambio de los nombres y de los trozos de cada archivo antes de contestar. Está en su disco y en el de otras máquinas.',
  frontera:
    'No dice en qué máquinas está cada trozo. Eso se pregunta al arrancar. Tampoco guarda datos de los archivos.',
  falsosAmigos: [
    {
      palabra: 'registro',
      idioma: 'es',
      aclaracion:
        'El registro de los servidores que se mira cuando algo va mal guarda lo que ha pasado para que lo lea una persona. Este lo lee el maestro para volver a estar como estaba.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'es-un',
      explicacion: 'Se escribe antes de dar por hecho el cambio, y se repite al arrancar.',
    },
  ],
  citas: [{ recurso: '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp', lugar: '§2.6.3, p. 4' }],
});
