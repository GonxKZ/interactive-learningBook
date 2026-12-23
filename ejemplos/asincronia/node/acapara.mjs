// region: acapara
let vueltas = 0;
let sigue = true;
setTimeout(() => {
  sigue = false;
  console.log('el temporizador, por fin');
}, 0);

function otra() {
  vueltas += 1;
  if (vueltas === 1_000_000) {
    console.log(`un millón de promesas, y el temporizador ${sigue ? 'esperando' : 'ya ha pasado'}`);
    return;
  }
  Promise.resolve().then(otra);
}
otra();
// endregion
