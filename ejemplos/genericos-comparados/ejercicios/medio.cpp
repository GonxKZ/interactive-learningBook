#include <print>
#include <vector>

template <typename T>
struct Pila {
    std::vector<T> datos;
    void meter(T x) { datos.push_back(x); }
};

int main() {
    Pila<int> notas;
    notas.meter(7.5);
    std::println("{}", notas.datos[0]);
}
