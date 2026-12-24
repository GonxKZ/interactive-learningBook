import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rcu',
  nombre: 'RCU',
  ingles: 'read-copy update',
  variantes: ['read-copy update', 'read-copy-update', 'read, copy, update'],
  necesidad:
    'Una tabla se consulta con cada paquete que llega de la red y cambia de tarde en tarde. Con un cerrojo, todas las consultas pagan por ese cambio.',
  definicion:
    'Manera de cambiar algo que otros están leyendo sin pararlos. Se prepara una copia, se pone en el sitio del original cambiando un puntero, y el original se libera después de un [[periodo-de-gracia|periodo de gracia]].',
  frontera:
    'No pone orden entre los que cambian, que necesitan un [[cerrojo|cerrojo]] suyo. Y mientras dura el cambio hay quien lee lo viejo y quien lee lo nuevo.',
  falsosAmigos: [
    {
      palabra: 'rcu_read_lock',
      idioma: 'en',
      aclaracion: 'Tiene nombre de cerrojo y no cierra nada. Señala dónde empieza una lectura.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En el núcleo de Linux, con `rcu_read_lock`, `rcu_dereference`, `rcu_assign_pointer` y `synchronize_rcu`. Hay una biblioteca con las mismas ideas para los programas corrientes.',
    },
    cpp: {
      como: 'C++26 lo trae en `<rcu>`. Quien lee abre una región, y quien quita algo lo retira.',
      codigo: 'std::scoped_lock dentro(std::rcu_default_domain());\nlong total = vigente.load()->desayuno;',
    },
    java: {
      como: 'Hacer que una referencia `volatile` señale a un objeto nuevo es la mitad. De la otra, que es saber cuándo se borra el viejo, se ocupa el recolector.',
    },
    python: {
      como: 'Igual que en Java. Se hace que el nombre señale a un objeto nuevo, y el viejo se libera cuando lo suelta el último que lo estaba usando.',
    },
    rust: {
      como: 'Se cambia un puntero atómico, y la biblioteca estándar no dice cómo esperar para liberar el viejo. Hay que elegir entre un `Arc`, punteros de peligro o estados de reposo.',
    },
    cuda: { noExiste: 'Las bibliotecas de CUDA 13.4 no lo traen.' },
  },
  vecinos: [
    {
      termino: 'cerrojo-de-lectores-y-escritores',
      vinculo: 'alternativa-a',
      explicacion:
        'Con él, después de un cambio nadie lee lo viejo. Con RCU sí, y a cambio quien lee no escribe en ningún sitio que compartan todos.',
    },
    {
      termino: 'periodo-de-gracia',
      vinculo: 'presupone',
      explicacion: 'Es lo que hay que esperar entre quitar algo y liberarlo.',
    },
    {
      termino: 'reclamacion-por-epocas',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las maneras de saber que el periodo ha pasado.',
    },
  ],
  citas: [
    { recurso: 'linux-2026-whatis-rcu', lugar: '«RCU overview»' },
    { recurso: 'desnoyers-mckenney-2012-urcu', lugar: 'pp. 1 y 2' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.11.2' },
    { recurso: '10-2023-bos-inspiration', lugar: '«RCU»' },
  ],
});
