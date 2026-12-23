#include <print>
#include <type_traits>

int main() {
    auto a = [](int n) { return n + 1; };
    auto b = [](int n) { return n + 1; };
    std::println("{}", std::is_same_v<decltype(a), decltype(b)>);
}
