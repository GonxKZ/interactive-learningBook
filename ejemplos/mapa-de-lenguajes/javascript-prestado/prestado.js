function Particula(masa) {
  this.masa = masa;
}
Particula.prototype.acelera = function (fuerza) {
  return fuerza / this.masa;
};

var masas = [2, 4];
masas.push(8);
for (var i = 0; i < masas.length; i++) {
  var una = new Particula(masas[i]);
  console.log(una.acelera(16), 64 >>> i);
}
