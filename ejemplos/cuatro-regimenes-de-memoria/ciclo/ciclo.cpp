#include <memory>

struct Persona {
    std::shared_ptr<Persona> amiga;
    char carta[1000] = {};
};

int main() {
    auto ana = std::make_shared<Persona>();
    auto bea = std::make_shared<Persona>();
    ana->amiga = bea;
    bea->amiga = ana;
}
