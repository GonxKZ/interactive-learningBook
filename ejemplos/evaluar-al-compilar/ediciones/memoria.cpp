constexpr int f(int n) {
    int* p = new int(n);
    int valor = *p;
    delete p;
    return valor;
}
static_assert(f(4) == 4, "");
