const con_var = [];
for (var i = 0; i < 3; i++) con_var.push(() => i);

const con_let = [];
for (let j = 0; j < 3; j++) con_let.push(() => j);

console.log("con var:", con_var.map((f) => f()));
console.log("con let:", con_let.map((f) => f()));
