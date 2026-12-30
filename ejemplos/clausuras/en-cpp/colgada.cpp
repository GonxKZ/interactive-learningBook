#include <functional>
#include <print>

std::function<int()> crea_contador() {
    int n = 0;
    return [&n] { return ++n; };
}

int main() {
    auto suma = crea_contador();
    std::println("{}", suma());
}
