long suma(long n) {
  long s = 0;
  while (n) {
    s = s + n;
    n = n - 1;
  }
  return s;
}
