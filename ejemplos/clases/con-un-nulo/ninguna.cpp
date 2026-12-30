#include <print>

class Racion {
public:
    void servir();

private:
    int num_ = 3;
    int den_ = 4;
    int gramos_ = 250;
    bool servida_ = false;
};

void Racion::servir() { servida_ = true; }

// region: llamada
int main() {
    Racion* ninguna = nullptr;
    ninguna->servir();
    std::println("servida");
}
// endregion
