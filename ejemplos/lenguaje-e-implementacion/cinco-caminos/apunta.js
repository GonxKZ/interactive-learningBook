function suma(a, b) {
  return a + b;
}

%EnsureFeedbackVectorForFunction(suma);
suma(1, 2);
%DebugPrint(suma);
suma(2_147_483_647, 1);
%DebugPrint(suma);
