#include <algorithm>
#include <chrono>
#include <print>
#include <vector>

template <typename T>
struct Pila {
    std::vector<T> datos;
    void meter(T x) { datos.push_back(x); }
};

template <typename T>
[[gnu::noinline]] int mayores(Pila<T> const& p, T const& que) {
    int n = 0;
    for (T const& x : p.datos)
        if (x > que) ++n;
    return n;
}

Pila<int> llenar(long cuantos) {
    Pila<int> p;
    for (long i = 0; i < cuantos; ++i)
        p.meter(int(1000 + i * 7919 % 1'000'003));
    return p;
}
double ahora() {
    auto t = std::chrono::steady_clock::now().time_since_epoch();
    return std::chrono::duration<double>(t).count();
}

int main() {
    Pila<int> muchas = llenar(1'000'000), pocas = llenar(10'000);
    double mejor = 1, fin = ahora() + 3;
    while (ahora() < fin) {
        double antes = ahora();
        int volatile n = mayores(pocas, 500'000);
        mejor = std::min(mejor, ahora() - antes);
        (void)n;
    }
    double ocupa = muchas.datos.capacity() * sizeof(int);
    std::println("C++ {} {}", ocupa / 1e6, mejor * 1e6);
}
