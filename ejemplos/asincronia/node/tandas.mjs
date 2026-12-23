const di = (que) => () => console.log(que);

// region: tandas
setTimeout(() => {
  console.log('temporizador 1');
  Promise.resolve().then(di('  promesa pedida en el 1')).then(di('  y la que venía detrás'));
}, 0);
setTimeout(di('temporizador 2'), 0);
// endregion
