template <typename F, typename T>
auto llamar(F f, T x) {
    return f(x);
}

int sumar(int a, int b) { return a + b; }
int leer() { return 7; }

int main() { return llamar(sumar, 2, 3) + llamar(leer); }
