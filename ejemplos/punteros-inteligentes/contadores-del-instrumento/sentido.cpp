#include <memory>

#include "pedir.hpp"

struct B;
struct A;

// `a` es dueño de `b`, y `b` solo mira a `a`.
struct A {
    char nombre = 'a';
    std::shared_ptr<B> otro;
    ~A() { std::puts("muere a"); }
};
struct B {
    char nombre = 'b';
    std::weak_ptr<A> otro;
    ~B() { std::puts("muere b"); }
};

int main() {
    auto a = std::make_shared<A>();
    auto b = std::make_shared<B>();
    a->otro = b;
    b->otro = a;
    std::puts("se va la variable b");
    b.reset();
    std::puts("se va la variable a");
    a.reset();
}
