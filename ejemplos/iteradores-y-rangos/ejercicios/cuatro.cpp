#include <cstdio>
#include <list>
#include <print>
#include <ranges>
#include <string>
#include <string_view>
#include <vector>

std::vector<int> leer() { return {5, 8, 2, 7}; }
std::string saludo() { return "hola a todos, y buenas tardes"; }

void crecer(std::vector<int>& v) {
    std::size_t antes = v.capacity();
    while (v.capacity() == antes) v.push_back(1);
}

int main(int, char* argumentos[]) {
    using namespace std::views;
    auto par = [](int n) { return n % 2 == 0; };
    switch (argumentos[1][0]) {
    case '1': {
        auto dos = leer() | take(2);
        std::println(stderr, "1 {}", dos);
        break;
    }
    case '2': {
        auto palabra = std::string_view(saludo()) | take(4);
        std::println(stderr, "2 {}", palabra);
        break;
    }
    case '3': {
        std::vector v = leer();
        auto dos = v | take(2);
        crecer(v);
        std::println(stderr, "3 {}", dos);
        break;
    }
    case '4': {
        std::list l{5, 8, 2, 7};
        auto pares = l | filter(par);
        std::println(stderr, "4 {}", pares);
        l.remove(8);
        std::println(stderr, "4 {}", pares);
    }
    }
}
