#include <concepts>
#include <print>
#include <type_traits>

template <typename T> concept E = std::integral<T>;
template <typename T> concept S = sizeof(T) <= 4;
template <typename T> concept G = std::is_signed_v<T>;

struct Primero {
    template <typename T> requires (S<T> && E<T>)
    static char elige(T) { return 'a'; }
    template <typename T> requires (E<T> && S<T>)
    static char elige(T) { return 'b'; }
};
struct Segundo {
    template <typename T> requires (E<T> && (S<T> || G<T>))
    static char elige(T) { return 'a'; }
    template <typename T> requires ((E<T> && S<T>) || G<T>)
    static char elige(T) { return 'b'; }
};
struct Tercero {
    template <typename T> requires (E<T> && !std::same_as<T, char>)
    static char elige(T) { return 'a'; }
    template <typename T> requires (!std::same_as<T, char>)
    static char elige(T) { return 'b'; }
};

template <typename Par>
void juzgar(char const* que) {
    if constexpr (requires { Par::elige(1); })
        std::println("{} gana la {}", que, Par::elige(1));
    else
        std::println("{} ambigua", que);
}

int main() {
    juzgar<Primero>("1.");
    juzgar<Segundo>("2.");
    juzgar<Tercero>("3.");
}
