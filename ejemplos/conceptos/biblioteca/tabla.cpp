#include <concepts>
#include <functional>
#include <memory>
#include <print>
#include <string>
#include <thread>

template <typename T>
void fila(char const* nombre) {
    std::println("{:<16} {:<6} {:<6} {:<6} {:<6} {:<6}", nombre,
                 std::integral<T>, std::movable<T>, std::copyable<T>,
                 std::regular<T>, std::totally_ordered<T>);
}

int main() {
    std::println("{:<16} {:<6} {:<6} {:<6} {:<6} {:<6}", "", "entero",
                 "mueve", "copia", "regul.", "orden");
    fila<int>("int");
    fila<double>("double");
    fila<std::string>("string");
    fila<std::unique_ptr<int>>("unique_ptr<int>");
    fila<std::jthread>("jthread");
    fila<std::function<int()>>("function<int()>");
}
