import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia-blanda',
  nombre: 'referencia blanda',
  ingles: 'soft reference',
  variantes: ['referencias blandas', 'soft reference', 'soft references', 'SoftReference'],
  necesidad:
    'Hay miniaturas ya calculadas que conviene guardar mientras haya sitio, y que se pueden volver a calcular si hace falta.',
  definicion:
    'Referencia que el recolector respeta mientras queda memoria. Cuando falta, la borra y se lleva el objeto.',
  frontera:
    'Cuándo falta memoria lo decide la máquina virtual, y puede borrarlas antes o después de lo que convendría. Quien necesite un límite concreto tiene que ponerlo él.',
  falsosAmigos: [
    {
      palabra: 'soft link',
      idioma: 'en',
      aclaracion: 'Es un enlace simbólico, del sistema de archivos. No tiene que ver.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay recolector.' },
    cpp: { noExiste: 'No hay nadie que mire cuánta memoria queda.' },
    java: { como: '`SoftReference`.', codigo: 'var mini = new SoftReference<>(imagen);' },
    python: { noExiste: 'El módulo `weakref` solo tiene débiles.' },
    rust: { noExiste: 'No hay recolector.' },
    cuda: { noExiste: 'No hay recolector.' },
  },
  vecinos: [
    {
      termino: 'referencia-debil',
      vinculo: 'se-distingue-de',
      explicacion: 'La débil se borra en la primera recolección, sobre memoria o no.',
    },
  ],
  citas: [
    { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Reference Objects» y «Reachability»' },
  ],
});
