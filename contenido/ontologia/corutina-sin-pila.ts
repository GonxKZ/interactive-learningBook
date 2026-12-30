import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'corutina-sin-pila',
  nombre: 'corutina sin pila',
  ingles: 'stackless coroutine',
  variantes: ['corutinas sin pila', 'stackless', 'stackless coroutine', 'stackless coroutines'],
  necesidad:
    'Hacen falta cien mil funciones paradas a la vez y cada una solo tiene que recordar dos o tres variables. Darle una pila a cada una sería gastar miles de bytes para guardar unos pocos.',
  definicion:
    'Corutina que solo guarda por dónde va y las variables que necesita para seguir. Mientras corre usa la pila de quien la ha llamado.',
  frontera:
    'Solo se puede parar en su propio cuerpo. Si quien tiene que parar es una función auxiliar, esa función tiene que ser otra corutina, y también todas las que haya entre las dos.',
  falsosAmigos: [
    {
      palabra: 'sin pila',
      idioma: 'es',
      aclaracion: 'No quiere decir que no guarde nada. Guarda un marco, y en él no cabe otra llamada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'corutina-con-pila', vinculo: 'alternativa-a', explicacion: 'Guarda la pila entera.' },
  ],
  citas: [
    { recurso: '09-2014-wg21-n4134-nishanov-resumable-functions-v2', lugar: 'p. 3' },
    { recurso: '09-2018-wg21-p1364r0-nishanov-fibers-under-magnifying-glass', lugar: 'p. 3' },
  ],
});
