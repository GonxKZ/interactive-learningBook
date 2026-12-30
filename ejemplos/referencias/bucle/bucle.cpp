#include <cstdio>
#include <vector>

class Caja {
    std::vector<int> datos_{1, 2, 3};

public:
    ~Caja() { std::puts("se vacía la caja"); }
    std::vector<int> const& datos() const { return datos_; }
};

Caja abrir() { return Caja{}; }

int main() {
    for (int dato : abrir().datos()) std::printf("%d\n", dato);
}
