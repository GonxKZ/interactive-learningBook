// Reducido de include/__expected/expected.h, de libc++ 21.1.8.
// Licencia Apache 2.0 con la excepción de LLVM.
#include <print>
#include <string>
#include <type_traits>

template <class T>
struct expected {
    union { T valor; };
    expected(T x) : valor(std::move(x)) {}
    ~expected() {}

    constexpr expected(const expected&)
        requires(std::is_copy_constructible_v<T> && std::is_trivially_copy_constructible_v<T>)
    = default;

    constexpr expected(const expected& otro)
#ifdef SIN_NEGAR
        requires(std::is_copy_constructible_v<T>)
#else
        requires(std::is_copy_constructible_v<T> && !(std::is_trivially_copy_constructible_v<T>))
#endif
        : valor(otro.valor) { std::print("a mano "); }
};

int main() {
    expected<std::string> uno{"hola"};
    expected<std::string> dos = uno;
    expected<int> tres{3};
    expected<int> cuatro = tres;
    std::println("{} {}", dos.valor, cuatro.valor);
}
