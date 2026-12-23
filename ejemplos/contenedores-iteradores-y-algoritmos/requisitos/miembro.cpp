#include <algorithm>
#include <print>
#include <ranges>
#include <set>

long veces = 0;

struct Numero {
    int valor;
    friend bool operator==(Numero a, Numero b) {
        ++veces;
        return a.valor == b.valor;
    }
    friend bool operator<(Numero a, Numero b) {
        ++veces;
        return a.valor < b.valor;
    }
};

int main() {
    std::set<Numero> s;
    for (int n : std::views::iota(0, 1'000'000))
        s.insert(s.end(), Numero{n});

    veces = 0;
    auto uno = std::find(s.begin(), s.end(), Numero{700'000});
    std::println("std::find: {}, {} comparaciones", uno->valor, veces);

    veces = 0;
    auto otro = s.find(Numero{700'000});
    std::println("s.find:    {}, {} comparaciones", otro->valor, veces);
}
