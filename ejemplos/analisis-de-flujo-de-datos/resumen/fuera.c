int triple(int x);

int repite(int n, int x) {
  int s = 0;
  for (int i = 0; i < n; i++) s ^= triple(x) + i;
  return s;
}
