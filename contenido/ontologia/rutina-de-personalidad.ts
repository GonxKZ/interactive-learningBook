import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rutina-de-personalidad',
  nombre: 'rutina de personalidad',
  ingles: 'personality routine',
  variantes: ['personality routine', 'rutinas de personalidad'],
  necesidad:
    'El código que recorre la pila sirve para cualquier lenguaje, y no sabe qué es un `catch` ni un destructor.',
  definicion:
    'Función a la que se pregunta, en cada marco de llamada, si ahí se recoge una excepción o si hay algo que limpiar. Cada lenguaje pone la suya.',
  frontera:
    'La llama quien recorre la pila, y nunca el programa. Las funciones que no tienen nada que destruir ni que recoger no llevan ninguna.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'tabla-de-excepciones', vinculo: 'presupone', explicacion: 'Es lo que lee para contestar.' },
    { termino: 'desenrollado-de-pila', vinculo: 'parte-de', explicacion: 'Se la llama en cada marco.' },
  ],
  citas: [{ recurso: '06-2026-itanium-cxx-abi-exception-handling', lugar: '§1.6' }],
});
