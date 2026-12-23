constexpr int contar(int vueltas) {
    int n = 0;
    for (int i = 0; i < vueltas; ++i) ++n;
    return n;
}
constexpr int muchas = contar(VUELTAS);
