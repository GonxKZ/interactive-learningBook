// region: con-pendiente
long suma_hasta(long n) {
  return n == 0 ? 0 : n + suma_hasta(n - 1);
}
// endregion

// region: de-cola
long suma_y_sigue(long n, long llevo) {
  return n == 0 ? llevo : suma_y_sigue(n - 1, llevo + n);
}
// endregion
