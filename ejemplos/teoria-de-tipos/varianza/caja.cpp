#include <vector>

struct Animal {
    virtual ~Animal() = default;
};
struct Perro : Animal {};
struct Gato : Animal {};

void adoptar(std::vector<Animal*>& casa) {
    casa.push_back(new Gato);
}

int main() {
    std::vector<Perro*> perrera;
    adoptar(perrera);
}
