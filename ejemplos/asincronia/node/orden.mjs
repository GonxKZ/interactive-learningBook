setTimeout(() => console.log('el temporizador'), 0);
Promise.resolve().then(() => console.log('la promesa'));
console.log('la última línea');
