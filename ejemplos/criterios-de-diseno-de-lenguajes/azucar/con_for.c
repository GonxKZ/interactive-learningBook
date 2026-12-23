int suma(const int *masas, int n) {
  int total = 0;
  for (int i = 0; i < n; i++) {
    total += masas[i];
  }
  return total;
}
