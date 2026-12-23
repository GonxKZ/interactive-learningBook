#include <print>

auto contador() {
    long n = 0;
    return [n]() mutable { n = n + 1; return n; };
}

int main() {
    auto a = contador();
    a();
    a();
    auto c = a;
    a();
    std::println("a: {}, c: {}", a(), c());
}
