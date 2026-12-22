#include <new>
#include <print>

struct Particula {
    int x;
    int v;
    Particula(int x, int v) : x{x}, v{v} {
        std::println("nace una en x = {}", x);
    }
    ~Particula() { std::println("muere la de x = {}", x); }
};

int main() {
    alignas(Particula) unsigned char sitio[sizeof(Particula)];
    std::println("{} bytes y ninguna partícula", sizeof sitio);

    Particula* p = new (sitio) Particula{0, 3};
    p->~Particula();

    std::println("los mismos {} bytes, otra vez sin partícula",
                 sizeof sitio);

    Particula* q = new (sitio) Particula{7, -1};
    std::println("está en el mismo sitio: {}",
                 static_cast<void*>(q) == sitio);
    q->~Particula();
}
