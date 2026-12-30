#include <print>

bool es_par(int n) {
    std::print("miro el {}, ", n);
    return n % 2 == 0;
}

bool todos_pares(auto... n) { return (... && es_par(n)); }

int main() { std::println("{}", todos_pares(2, 4, 7, 8)); }
