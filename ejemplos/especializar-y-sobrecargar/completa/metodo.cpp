#include <print>

template <typename T>
struct Casilla {
    T valor;
    bool vacia() const { return valor == T{}; }
    void mostrar() const { std::println("[{}]", valor); }
};

template <>
void Casilla<bool>::mostrar() const {
    std::println("[{}]", valor ? "x" : " ");
}

int main() {
    Casilla<int>{7}.mostrar();
    Casilla<bool>{true}.mostrar();
    std::println("{}", Casilla<bool>{true}.vacia());
}
