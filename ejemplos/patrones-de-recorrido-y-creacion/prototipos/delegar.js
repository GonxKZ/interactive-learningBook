// region: crea
const duende = { vida: 20, mochila: [] };
const uno = Object.create(duende);
const otro = Object.create(duende);

uno.vida = 5;
uno.mochila.push('una llave');
// endregion
console.log(`uno:  vida ${uno.vida}, mochila [${uno.mochila}]`);
console.log(`otro: vida ${otro.vida}, mochila [${otro.mochila}]`);
console.log(`lo que tiene uno de suyo: ${Object.keys(uno)}`);
console.log(`lo que tiene otro de suyo: ${Object.keys(otro).length} cosas`);

// region: clase
class Mago {
  constructor() {
    this.vida = 12;
  }
  hechiza() {
    return 'puf';
  }
}
const mago = new Mago();
// endregion
console.log(`mago tiene ${Object.keys(mago)}`);
const suPrototipo = Object.getPrototypeOf(mago);
console.log(`y su prototipo, ${Object.getOwnPropertyNames(suPrototipo)}`);
Mago.prototype.hechiza = () => 'PUM';
console.log(`tras cambiar el prototipo, hechiza: ${mago.hechiza()}`);
