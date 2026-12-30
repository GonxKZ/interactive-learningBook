#include <print>

auto crea_contador() {
    int n = 0;
    return [n]() mutable { return ++n; };
}

int main() {
    auto a = crea_contador();
    a();
    a();
    auto b = a;
    std::println("a da {}, b da {}", a(), b());
    std::println("cada uno ocupa {} bytes", sizeof a);
}
