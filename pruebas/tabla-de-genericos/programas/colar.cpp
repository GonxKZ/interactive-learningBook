#include <iostream>
#include <vector>
template <typename T>
struct Pila {
    std::vector<T> datos;
    void meter(T x) { datos.push_back(x); }
    T ultimo() { return datos.back(); }
};
int main() {
    Pila<NUMERO> p;
    p.meter(7);
    p.meter("nueve");
    std::cout << p.ultimo() + 1 << '\n';
}
