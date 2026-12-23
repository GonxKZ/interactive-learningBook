import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propagacion-de-constantes',
  nombre: 'propagación de constantes',
  ingles: 'constant propagation',
  variantes: ['propagar constantes', 'constant propagation', 'constant folding'],
  necesidad:
    'Un programa está lleno de cuentas entre números que ya se saben, y nadie las ha escrito a propósito. Salen de los `const`, de copiar funciones dentro de otras y de las comprobaciones que nunca fallan.',
  definicion:
    'Averiguar, sin ejecutar el programa, qué variables valen siempre el mismo número, y poner el número en su lugar. La versión *condicional*, de Mark Wegman y Kenneth Zadeck, no tiene en cuenta los caminos que esos mismos números hacen imposibles.',
  frontera:
    'No las encuentra todas. Lo que da por constante lo es en todas las ejecuciones, y de lo que calla puede haber algo que también lo fuera.',
  falsosAmigos: [
    {
      palabra: 'evaluación constante',
      idioma: 'es',
      aclaracion:
        'Es la que pide el lenguaje en ciertos sitios, como el tamaño de un array o un `constexpr`. Tiene que hacerse siempre. La propagación la hace el optimizador si quiere.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'forma-ssa',
      vinculo: 'se-implementa-con',
      explicacion: 'Con un solo sitio donde se escribe cada nombre, basta con apuntar un valor por nombre.',
    },
    {
      termino: 'eliminacion-de-codigo-muerto',
      vinculo: 'se-distingue-de',
      explicacion: 'Suele ir detrás, a quitar lo que ha dejado sin uso.',
    },
  ],
  citas: [
    {
      recurso: '06-1991-wegman-zadeck-constant-propagation-conditional-branches-sccp',
      lugar: '§1, págs. 181 y 182',
    },
  ],
});
