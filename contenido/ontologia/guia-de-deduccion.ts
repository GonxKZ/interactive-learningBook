import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'guia-de-deduccion',
  nombre: 'guía de deducción',
  ingles: 'deduction guide',
  variantes: ['guías de deducción'],
  necesidad:
    'Una pila se construye con dos iteradores, y en su constructor no aparece el tipo de los elementos.',
  definicion:
    'Una línea que dice qué clase concreta se construye cuando llegan ciertos argumentos. El compilador hace una por cada constructor, y se pueden escribir más a mano.',
  frontera:
    'No construye nada ni tiene cuerpo. Después de elegir la clase, el constructor se busca como siempre, y puede ser uno que no se parezca a la guía.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'Detrás de la clase, con una flecha.', codigo: 'Caja(char const*) -> Caja<std::string>;' },
    java: { noExiste: 'Las reglas no se pueden ampliar.' },
    python: { noExiste: 'No hay deducción al construir.' },
    rust: { noExiste: 'Se escribe una función como `from` o `new`, que devuelve el tipo que toque.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [{ termino: 'ctad', vinculo: 'parte-de', explicacion: 'Es de donde sale la respuesta.' }],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.2.3' },
    { recurso: '08-paper-2016-spertus-p0091r3-ctad', lugar: '«Explicitly specified Deduction Guides»' },
  ],
});
