#include <vector>

struct Punto { int x, y; };

int main() {
    std::vector<Punto> camino;
    camino.emplace_back(3, 4);
}
