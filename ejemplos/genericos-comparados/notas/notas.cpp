#include <print>
#include <vector>

template <typename T>
struct Pila {
    std::vector<T> datos;
    void meter(T x) { datos.push_back(x); }
};

template <typename T>
T maximo(Pila<T> const& p) {
    T m = p.datos[0];
    for (T const& x : p.datos)
        if (x > m) m = x;
    return m;
}

int main() {
    Pila<int> notas;
    notas.meter("nueve");
    notas.meter(7);
    notas.meter(10);
    std::println("{}", maximo(notas));
}
