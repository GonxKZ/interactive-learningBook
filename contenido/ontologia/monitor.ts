import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monitor',
  nombre: 'monitor',
  ingles: 'monitor',
  variantes: ['monitores', 'monitor object'],
  necesidad:
    'Una cola la usan veinte funciones de un programa. Basta con que una se olvide de coger el cerrojo para que se rompa, y el fallo se ve en otra parte.',
  definicion:
    'Objeto que lleva dentro sus datos y el [[mutex|mutex]] que los protege. Sus métodos se ejecutan de uno en uno, y el que no puede seguir espera soltando el objeto para que entren los demás.',
  frontera:
    'Protege cada método, y no lo que se haga con dos seguidos. Preguntar si está vacía y sacar después son dos entradas, y en medio cabe otro hilo.',
  falsosAmigos: [
    {
      palabra: 'monitor',
      idioma: 'es',
      aclaracion: 'No tiene que ver con la pantalla, ni con vigilar cómo va un programa.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Hay que coger y soltar el mutex a mano en cada función.' },
    cpp: {
      como: 'Una clase con un `std::mutex` privado, que cada método coge al empezar.',
      codigo: 'void Cola::mete(int n) {\n    std::unique_lock cogido{cerrojo};\n    …\n}',
    },
    java: {
      como: 'Un método `synchronized` coge el cerrojo del objeto.',
      codigo: 'synchronized void mete(int n) { … }',
    },
    python: {
      como: 'Una clase con un `Condition`, y `with` en cada método.',
      codigo: 'def mete(self, n):\n    with self.cambio:\n        …',
    },
    rust: {
      como: 'Lo de dentro va en un `Mutex<T>`, y no se llega a ello sin cogerlo.',
      codigo: 'self.dentro.lock().unwrap().push_back(n);',
    },
    cuda: { noExiste: 'No hay métodos que se esperen unos a otros en la GPU.' },
  },
  vecinos: [
    {
      termino: 'variable-de-condicion',
      vinculo: 'se-implementa-con',
      explicacion: 'Es con lo que espera un método que no puede seguir.',
    },
    {
      termino: 'exclusion-mutua',
      vinculo: 'presupone',
      explicacion: 'Es lo que hace que no haya dos métodos a la vez.',
    },
  ],
  citas: [{ recurso: '16_pap_1999_schmidt_monitor_object_pattern', lugar: 'p. 1 y 2' }],
});
