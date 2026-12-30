#include <concepts>
#include <print>

template <typename T> concept E = std::integral<T>;
template <typename T> concept C = std::floating_point<T>;
template <typename T> concept S = sizeof(T) <= 4;

struct Primero {
    template <typename T> requires (E<T> && S<T>)
    static char elige(T) { return 'a'; }
    template <typename T> requires E<T>
    static char elige(T) { return 'b'; }
};
struct Segundo {
    template <typename T> requires E<T>
    static char elige(T) { return 'a'; }
    template <typename T> requires (E<T> || C<T>)
    static char elige(T) { return 'b'; }
};
struct Tercero {
    template <typename T> requires (E<T> && S<T>)
    static char elige(T) { return 'a'; }
    template <typename T> requires (E<T> || C<T>)
    static char elige(T) { return 'b'; }
};
struct Cuarto {
    template <typename T> requires (E<T> || C<T>)
    static char elige(T) { return 'a'; }
    template <typename T> requires (C<T> || E<T>)
    static char elige(T) { return 'b'; }
};
struct Quinto {
    template <typename T> requires ((E<T> || C<T>) && S<T>)
    static char elige(T) { return 'a'; }
    template <typename T> requires E<T>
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
    juzgar<Primero>("1. E && S          E       ");
    juzgar<Segundo>("2. E               E || C  ");
    juzgar<Tercero>("3. E && S          E || C  ");
    juzgar<Cuarto>("4. E || C          C || E  ");
    juzgar<Quinto>("5. (E || C) && S   E       ");
}
