int suma(const int *masas, int n) {
  int total = 0;
  {
    int i = 0;
    while (i < n) {
      total += masas[i];
      i++;
    }
  }
  return total;
}
