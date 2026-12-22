#include <print>

struct Particula {
    int x = 0;
    int v;

    ~Particula() { std::println("muere en x = {}", x); }
    void mover() { x = x + v; }
};

int main() {
    Particula* p = new Particula{0, 3};
    p->mover();
    delete p;
    p = nullptr;
    std::println("fin");
}
