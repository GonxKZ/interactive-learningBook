#include <print>

class Lambda {
    int a;
    int& b;

public:
    Lambda(int a_, int& b_) : a(a_), b(b_) {}
    int operator()(int x) { return a += x + b; }
};

int main() {
    int a = 1, b = 10;
    auto l = [a, &b](int x) mutable { return a += x + b; };
    Lambda m(a, b);
    std::println("{} {}", l(1), m(1));
    b = 20;
    std::println("{} {}", l(1), m(1));
    std::println("{} {}, y a sigue en {}", sizeof l, sizeof m, a);
}
