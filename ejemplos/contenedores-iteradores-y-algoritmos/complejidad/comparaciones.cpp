#include <algorithm>
#include <cmath>
#include <numeric>
#include <print>
#include <random>
#include <utility>
#include <vector>

long comparaciones = 0;
bool menor(int a, int b) {
    ++comparaciones;
    return a < b;
}

void a_mano(int* primero, int* ultimo) {
    if (ultimo - primero < 2) return;
    int* corte = primero;
    for (int* i = primero + 1; i != ultimo; ++i)
        if (menor(*i, *primero)) std::swap(*++corte, *i);
    std::swap(*primero, *corte);
    a_mano(primero, corte);
    a_mano(corte + 1, ultimo);
}

void probar(char const* que, std::vector<int> v) {
    std::vector<int> w = v;
    comparaciones = 0;
    a_mano(v.data(), v.data() + v.size());
    std::print("{}: a mano {}", que, comparaciones);
    comparaciones = 0;
    std::sort(w.begin(), w.end(), menor);
    std::println(", std::sort {}", comparaciones);
}

int main() {
    std::vector<int> v(10'000);
    std::iota(v.begin(), v.end(), 0);
    std::println("N log N = {:.0f}", 10'000 * std::log2(10'000));
    probar("ya ordenado", v);
    std::shuffle(v.begin(), v.end(), std::mt19937{1});
    probar("barajado", v);
}
