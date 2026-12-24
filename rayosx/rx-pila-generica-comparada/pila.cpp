template <typename T>
int mayores(T const* datos, int hay, T que) {
    int n = 0;
    for (int i = 0; i < hay; ++i) n += datos[i] > que;
    return n;
}
template int mayores(int const*, int, int);
template int mayores(double const*, int, double);

using Mayor = bool (*)(void const*, void const*);
int mayores(void const* const* datos, int hay, void const* que,
            Mayor mayor) {
    int n = 0;
    for (int i = 0; i < hay; ++i) n += mayor(datos[i], que);
    return n;
}
