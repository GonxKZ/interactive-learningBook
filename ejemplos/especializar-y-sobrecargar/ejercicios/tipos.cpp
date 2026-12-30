#include <print>
#include <string_view>
#include <utility>

template <typename T>
struct Tipo {
    static constexpr std::string_view es = "otra cosa";
};
template <typename T>
struct Tipo<T*> {
    static constexpr std::string_view es = "un puntero";
};
template <typename T>
struct Tipo<T const*> {
    static constexpr std::string_view es = "un puntero de solo lectura";
};
template <typename T>
struct Tipo<std::pair<T, T>> {
    static constexpr std::string_view es = "dos iguales";
};
template <>
struct Tipo<void> {
    static constexpr std::string_view es = "nada";
};

int main() {
    std::println("{}", Tipo<int**>::es);
    std::println("{}", Tipo<void*>::es);
    std::println("{}", Tipo<void const*>::es);
    std::println("{}", Tipo<std::pair<int*, int*>>::es);
    std::println("{}", Tipo<int* const>::es);
    std::println("{}", Tipo<std::pair<int, int>*>::es);
}
