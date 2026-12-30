#include <functional>
#include <print>
#include <string>

int main() {
    int n = 0;
    std::string s;
    int& r = n;
    std::function<int(int)> f = [](int x) { return x; };

    std::println("[]        {:2}", sizeof([] {}));
    std::println("[n]       {:2}", sizeof([n] { return n; }));
    std::println("[&n]      {:2}", sizeof([&n] { return n; }));
    std::println("[r]       {:2}", sizeof([r] { return r; }));
    std::println("[s]       {:2}", sizeof([s] { return s; }));
    std::println("[&n, &s]  {:2}", sizeof([&n, &s] { return n; }));
    std::println("function  {:2}", sizeof f);
}
