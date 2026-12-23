consteval int doble(int n) { return 2 * n; }

int (*accion)(int) = doble;

int con_dato(int n) { return doble(n); }

constexpr int desde_otra(int n) { return doble(n); }

consteval int cuadruple(int n) { return doble(doble(n)); }
