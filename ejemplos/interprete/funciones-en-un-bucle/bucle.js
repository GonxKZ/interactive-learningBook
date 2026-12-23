const conLet = [];
for (let i = 0; i < 3; i++) conLet.push(() => i);
console.log(conLet.map((f) => f()));

const conVar = [];
for (var j = 0; j < 3; j++) conVar.push(() => j);
console.log(conVar.map((f) => f()));
