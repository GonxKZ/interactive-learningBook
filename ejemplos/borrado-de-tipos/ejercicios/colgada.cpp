#include <functional>
#include <print>

std::function<int()> contador() {
    int n = 7;
    auto suma = [&n] { return ++n; };
    return suma;
}

int main() {
    auto f = contador();
    std::println("{}", f());
}
