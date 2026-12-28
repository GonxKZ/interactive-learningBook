template <typename T>
T maximo(T a, T b) { return a < b ? b : a; }

template <typename T, int N>
struct Bloque { T datos[N]; };

template <typename T, int N>
T primero(Bloque<T, N> const& b) { return b.datos[0]; }

template int maximo(int, int);
template char const* maximo(char const*, char const*);
template double primero(Bloque<double, 3> const&);
