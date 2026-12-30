#include <print>
#include <vector>

struct Particula {
    int x;
    int v;
};

int main() {
    std::vector<Particula> caja{{7, 3}};
    Particula& primera = caja[0];
    caja.push_back({20, 5});
    std::println("está en {}", primera.x);
}
