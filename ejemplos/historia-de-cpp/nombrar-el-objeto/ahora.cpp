#include <cstdio>
#include <vector>

class Notas {
    std::vector<int> notas{7, 4, 9};
public:
    auto& en(this auto& self, std::size_t i) { return self.notas.at(i); }
};

int main() {
    Notas mias;
    mias.en(1) = 5;
    const Notas& leidas = mias;
    std::printf("%d\n", leidas.en(1));
}
