// region: clona
const clona = (objeto) => Object.assign(Object.create(Object.getPrototypeOf(objeto)), objeto);
// endregion

// region: dos-ejes
const deTodos = {
  tarifa() { return this.ejes * 3; },
};

const coche = { __proto__: deTodos, ejes: 2 };
const camion = clona(coche);
camion.ejes = 5;
console.log(coche.tarifa(), camion.tarifa());
// endregion

// region: uno-raro
const ambulancia = clona(coche);
ambulancia.tarifa = () => 0;
console.log(coche.tarifa(), ambulancia.tarifa());
// endregion

// region: cambia-el-padre
deTodos.tarifa = function () { return this.ejes * 4; };
console.log(coche.tarifa(), camion.tarifa(), ambulancia.tarifa());
// endregion
