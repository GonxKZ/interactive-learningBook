#include <cstdio>

// region: clases
struct Nodo {
    Nodo() { preparar(); }
    virtual void presentar() const = 0;
    virtual ~Nodo() = default;

private:
    void preparar() { presentar(); }
};

struct Numero : Nodo {
    void presentar() const override { std::puts("soy un Numero"); }
};
// endregion

int main() {
    Numero dos;
}
