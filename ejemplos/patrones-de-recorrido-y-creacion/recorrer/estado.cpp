#include <deque>
#include <forward_list>
#include <map>
#include <print>
#include <ranges>
#include <vector>

int main() {
    using Mapa = std::map<int, int>;
    std::println("vector           {:2} bytes",
                 sizeof(std::vector<int>::iterator));
    std::println("map              {:2}", sizeof(Mapa::iterator));
    std::println("deque            {:2}", sizeof(std::deque<int>::iterator));
    const auto par = [](int x) { return x % 2 == 0; };
    std::vector<int> v;
    auto pares = v | std::views::filter(par);
    std::println("filter de vector {:2}", sizeof(pares.begin()));
}
