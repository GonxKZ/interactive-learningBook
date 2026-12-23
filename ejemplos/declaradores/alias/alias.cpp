#include <print>
#include <type_traits>

using Puntero = int*;

int main() {
    Puntero a = nullptr, b = nullptr;
    std::println("{}", std::is_same_v<decltype(a), int*>);
    std::println("{}", std::is_same_v<decltype(b), int*>);
}
