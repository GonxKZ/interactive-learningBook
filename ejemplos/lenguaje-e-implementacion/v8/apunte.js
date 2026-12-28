function suma(a, b) {
  return a + b;
}

const apunte = (cuando) => {
  console.log(cuando);
  %DebugPrint(suma);
};

%EnsureFeedbackVectorForFunction(suma);
apunte('antes de llamarla');
suma(1, 2);
apunte('después de suma(1, 2)');
suma(1.5, 2);
apunte("después de suma(1.5, 2)");
suma('a', 2);
apunte("después de suma('a', 2)");
