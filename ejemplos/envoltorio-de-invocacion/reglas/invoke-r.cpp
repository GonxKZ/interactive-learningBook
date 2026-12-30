#include <functional>
#include <print>

int main() {
    auto mitad = [](int n) { return n / 2.0; };
    std::println("{}", std::invoke(mitad, 7));
    std::println("{}", std::invoke_r<int>(mitad, 7));
    std::invoke_r<void>(mitad, 7);
}
