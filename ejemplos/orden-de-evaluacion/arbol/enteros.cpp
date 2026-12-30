#include <print>

int a() { std::print("a "); return 2; }
int b() { std::print("b "); return 3; }
int c() { std::print("c "); return 4; }

int main() {
    int total = a() + b() * c();
    std::println("= {}", total);
}
