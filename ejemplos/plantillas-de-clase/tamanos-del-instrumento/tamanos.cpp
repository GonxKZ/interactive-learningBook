// Cuánto mide cada combinación de dos o tres tipos, y en qué byte empieza cada parte.
#include <cstddef>
#include <cstdint>
#include <optional>
#include <print>
#include <string>
#include <tuple>
#include <variant>

template <class... Ts> struct Struct;
template <class A> struct Struct<A> { A a; };
template <class A, class B> struct Struct<A, B> { A a; B b; };
template <class A, class B, class C> struct Struct<A, B, C> { A a; B b; C c; };

template <class T, std::size_t I>
std::size_t sitio(T const& t) {
    return reinterpret_cast<std::byte const*>(&std::get<I>(t)) - reinterpret_cast<std::byte const*>(&t);
}

template <class... Ts>
void medir(char const* nombre) {
    using S = Struct<Ts...>;
    using T = std::tuple<Ts...>;
    using V = std::variant<Ts...>;
    std::print("{} | struct {} {} |", nombre, sizeof(S), alignof(S));
    S s{};
    auto en = [&](auto const& parte) {
        std::print(" {}", reinterpret_cast<std::byte const*>(&parte) - reinterpret_cast<std::byte const*>(&s));
    };
    if constexpr (sizeof...(Ts) == 1) { auto& [a] = s; en(a); }
    else if constexpr (sizeof...(Ts) == 2) { auto& [a, b] = s; en(a); en(b); }
    else { auto& [a, b, c] = s; en(a); en(b); en(c); }
    std::print(" | tuple {} |", sizeof(T));
    [&]<std::size_t... I>(std::index_sequence<I...>) {
        T t{};
        (std::print(" {}", sitio<T, I>(t)), ...);
    }(std::index_sequence_for<Ts...>{});
    std::println(" | variant {}", sizeof(V));
}

template <class T>
void solo(char const* nombre) {
    std::println("{} | {} {} | optional {}", nombre, sizeof(T), alignof(T), sizeof(std::optional<T>));
}

using string = std::string;
#define SOLO(...) solo<__VA_ARGS__>(#__VA_ARGS__)
#define MEDIR(...) medir<__VA_ARGS__>(#__VA_ARGS__)

int main() {
    SOLO(bool); SOLO(char); SOLO(short); SOLO(int); SOLO(double); SOLO(string);
    MEDIR(char);
    MEDIR(int);
    MEDIR(char, int);
    MEDIR(int, char);
    MEDIR(int, double);
    MEDIR(char, string);
    MEDIR(bool, bool);
    MEDIR(char, int, double);
    MEDIR(double, int, char);
    MEDIR(char, double, char);
    MEDIR(double, char, char);
    MEDIR(short, char, int);
    MEDIR(int, string, bool);
}
