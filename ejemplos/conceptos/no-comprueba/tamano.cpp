#include <print>

template <typename T>
concept Grande = requires { sizeof(T) > 4; };

template <typename T>
concept GrandeDeVerdad = requires { requires sizeof(T) > 4; };

int main() {
    std::println("double {} {}", Grande<double>, GrandeDeVerdad<double>);
    std::println("char   {} {}", Grande<char>, GrandeDeVerdad<char>);
}
