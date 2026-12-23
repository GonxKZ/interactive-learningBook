#include <concepts>
#include <print>

template <class T>
concept Numero = requires(T a, T b) {
    { a * b } -> std::same_as<T>;
};

template <Numero T>
T cuadrado(T x) {
    return x * x - x;
}

int main() {
    std::println("{}", cuadrado(3));
}
