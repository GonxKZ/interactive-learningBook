constexpr int bajar(int n) { return n == 0 ? 0 : 1 + bajar(n - 1); }
constexpr int fondo = bajar(HASTA);
