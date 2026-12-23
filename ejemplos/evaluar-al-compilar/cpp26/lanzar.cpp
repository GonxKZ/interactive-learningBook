constexpr int dividir(int a, int b) {
    if (b == 0) throw 1;
    return a / b;
}
constexpr int probar() {
    try { return dividir(7, 0); } catch (int) { return -1; }
}
static_assert(probar() == -1);
