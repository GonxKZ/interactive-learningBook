#include <functional>
#include <future>
#include <print>
#include <tuple>

int restar(int a, int b) { return a - b; }

int main() {
    auto de_diez = std::bind_front(restar, 10);
    std::println("{}", de_diez(3));
    std::println("{}", std::apply(restar, std::tuple(10, 3)));
    std::println("{}", std::async(restar, 10, 3).get());
}
