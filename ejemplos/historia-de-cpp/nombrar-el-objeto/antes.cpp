#include <cstdio>
#include <vector>

class Notas {
    std::vector<int> notas{7, 4, 9};
public:
    int& en(std::size_t i) { return notas.at(i); }
    const int& en(std::size_t i) const { return notas.at(i); }
};

int main() {
    Notas mias;
    mias.en(1) = 5;
    const Notas& leidas = mias;
    std::printf("%d\n", leidas.en(1));
}
