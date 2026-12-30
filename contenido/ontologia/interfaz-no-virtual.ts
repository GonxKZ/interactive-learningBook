import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interfaz-no-virtual',
  nombre: 'interfaz no virtual',
  ingles: 'non-virtual interface',
  variantes: ['NVI', 'interfaces no virtuales'],
  necesidad:
    'Si la función pública es también la que se sobrescribe, cada clase derivada puede olvidarse de comprobar los datos o de apuntar que se ha llamado.',
  definicion:
    'Una clase base cuyas funciones públicas no son virtuales. Hacen lo que es igual para todas y llaman a una virtual privada, que es lo único que cambia cada derivada.',
  frontera: 'La derivada puede sobrescribir una función privada de la base aunque no pueda llamarla.',
  falsosAmigos: [
    {
      palabra: 'interface',
      idioma: 'en',
      aclaracion:
        'En Java, una `interface` es una lista de métodos públicos que se sobrescriben. Es justo lo contrario.',
    },
  ],
  lenguajes: {
    c: { como: 'Una función corriente que comprueba y después llama al puntero a función.' },
    cpp: {
      como: 'Pública sin `virtual`, y virtual privada.',
      codigo: 'public: void guardar();\nprivate: virtual void escribir() = 0;',
    },
    java: { como: 'Un método `final` que llama a uno `protected abstract`.' },
    python: {
      como: 'Un método corriente que llama a otro con un guion bajo delante. Nada impide saltárselo.',
    },
    rust: { como: 'Una función genérica fuera del rasgo, que llama al método del rasgo.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'invariante-de-clase', vinculo: 'presupone', explicacion: 'Es el sitio donde se comprueba.' },
  ],
  citas: [
    { recurso: '07-paper-2001-sutter-virtuality-nvi', lugar: '«Virtual Question #1»' },
    { recurso: '07-book-2016-wikibooks-more-cpp-idioms', lugar: 'cap. 49' },
  ],
});
