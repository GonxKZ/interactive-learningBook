async function pide(quien) {
  console.log(quien, 'pide');
  await null;
  console.log(quien, 'recibe');
}

setTimeout(() => console.log('el plazo'), 0);
pide('Ana');
pide('Luis').then(() => console.log('Luis ha acabado'));
console.log('fin del programa');
