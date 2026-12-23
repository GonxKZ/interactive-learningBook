#include <print>

class PorFactor {
    int factor;

public:
    explicit PorFactor(int f) : factor(f) {}
    int operator()(int n) const { return n * factor; }
};

int main() {
    int factor = 5;
    auto a = [factor](int n) { return n * factor; };
    PorFactor b(factor);

    std::println("{} {}", a(3), b(3));
    std::println("{} {} bytes", sizeof a, sizeof b);
}
