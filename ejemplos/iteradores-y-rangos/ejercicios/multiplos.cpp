#include <print>
#include <ranges>

int main() {
    using namespace std::views;
    auto primo = [](int n) {
        if (n < 2) return false;
        auto cabe = [=](int d) { return d * d <= n; };
        for (int d : iota(2) | take_while(cabe))
            if (n % d == 0) return false;
        return true;
    };
    std::println("{}", iota(100) | filter(primo) | take(5));
}
