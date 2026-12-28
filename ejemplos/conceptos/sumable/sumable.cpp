#include <concepts>
#include <print>
#include <string>

template <typename T>
concept Sumable = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
};

int main() {
    std::println("int    {}", Sumable<int>);
    std::println("double {}", Sumable<double>);
    std::println("string {}", Sumable<std::string>);
    std::println("short  {}", Sumable<short>);
    std::println("int*   {}", Sumable<int*>);
}
