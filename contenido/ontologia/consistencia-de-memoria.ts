import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-de-memoria',
  nombre: 'modelo de consistencia de memoria',
  ingles: 'memory consistency model',
  variantes: ['memory model', 'modelo de memoria', 'consistencia de memoria', 'modelo de consistencia'],
  necesidad:
    'Con un hilo, una lectura devuelve lo último que se escribió. Con varios núcleos que ven las escrituras en momentos distintos, «lo último» deja de estar claro, y hay que escribir qué puede esperar un programa.',
  definicion:
    'Reglas que dicen qué valores puede devolver cada lectura de un programa cuando varios núcleos comparten la memoria. Para cada programa, separa los resultados permitidos de los prohibidos.',
  frontera:
    'Dice qué puede salir, no con qué frecuencia ni cómo lo consigue la máquina. Un resultado permitido puede no aparecer nunca en un procesador concreto. Y hay dos clases: el del procesador, que habla de instrucciones, y el del lenguaje, que habla de las operaciones del programa.',
  falsosAmigos: [
    {
      palabra: 'consistencia',
      idioma: 'es',
      aclaracion:
        'En las bases de datos, la consistencia es que los datos cumplan las reglas que se les han puesto. En los sistemas repartidos entre varias máquinas se acerca más a la de aquí: qué puede ver quien lee una copia.',
    },
    {
      palabra: 'modelo de memoria',
      idioma: 'es',
      aclaracion:
        'En algunos manuales antiguos de x86, *memory model* es cómo se reparten los segmentos (*small*, *large*). No tiene relación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'La coherencia va dirección a dirección. El modelo de consistencia dice cómo se combinan las de direcciones distintas.',
    },
  ],
  citas: [
    { recurso: 'riscv-2026-isa-spec', lugar: '§3.1, p. 48' },
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§3.2 y §3.3, pp. 20-22' },
  ],
});
