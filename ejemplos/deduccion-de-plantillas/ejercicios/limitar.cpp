#include <print>
#include <type_traits>

template <typename T>
T limitar(T valor, std::type_identity_t<T> menor, std::type_identity_t<T> mayor) {
    if (valor < menor) return menor;
    if (mayor < valor) return mayor;
    return valor;
}

int main() {
    double nota = 10.4;
    std::println("{} {}", limitar(nota, 0, 10), limitar(7, 0, 10));
}
