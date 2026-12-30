#include <print>
#include <type_traits>
#include <utility>

template <class T>
const char *como() {
    using Suelto = std::remove_reference_t<T>;
    if constexpr (std::is_lvalue_reference_v<T>) return std::is_const_v<Suelto> ? "const Cinta &" : "Cinta &";
    if constexpr (std::is_rvalue_reference_v<T>) return std::is_const_v<Suelto> ? "const Cinta &&" : "Cinta &&";
    return "Cinta";
}

// region: cinta
struct Cinta {
    int metros = 60;
    void a(this auto &&yo) { std::println("a: {}", como<decltype(yo)>()); }
    void b(this const auto &yo) { std::println("b: {}", como<decltype(yo)>()); }
    void c(this auto yo) {
        yo.metros = 0;
        std::println("c: {}", como<decltype(yo)>());
    }
};

int main() {
    Cinta una;
    const Cinta otra;
    una.a();
    otra.a();
    std::move(una).a();
    una.b();
    otra.c();
    std::println("quedan {} metros", otra.metros);
}
// endregion
