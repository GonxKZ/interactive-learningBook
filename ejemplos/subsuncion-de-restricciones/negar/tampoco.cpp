#include <concepts>
#include <print>
#include <string>
#include <vector>

template <typename T>
concept Uno = !std::integral<typename T::value_type>;

template <typename T>
concept DeEnteros = std::integral<typename T::value_type>;
template <typename T>
concept Otro = !DeEnteros<T>;

int main() {
    using Textos = std::vector<std::string>;
    std::println("vector<string> {:5} {:5}", Uno<Textos>, Otro<Textos>);
    std::println("vector<int>    {:5} {:5}", Uno<std::vector<int>>,
                 Otro<std::vector<int>>);
    std::println("int            {:5} {:5}", Uno<int>, Otro<int>);
}
