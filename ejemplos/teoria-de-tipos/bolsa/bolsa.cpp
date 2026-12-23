#include <deque>
#include <print>

struct Pila {
    std::deque<int> datos;
    virtual ~Pila() = default;
    virtual void meter(int n) { datos.push_back(n); }
    virtual int sacar() {
        int n = datos.back();
        datos.pop_back();
        return n;
    }
};

struct Cola : Pila {
    int sacar() override {
        int n = datos.front();
        datos.pop_front();
        return n;
    }
};

void meter_y_quitar(Pila& p) {
    p.meter(7);
    std::println("he metido un 7 y ha salido un {}", p.sacar());
}

int main() {
    Pila pila;
    Cola cola;
    for (Pila* p : {&pila, static_cast<Pila*>(&cola)}) {
        p->meter(1);
        meter_y_quitar(*p);
    }
}
