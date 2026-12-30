// new en un sitio dado, al compilar|P2747R2|§7.7.2|__cpp_constexpr
#include <new>

constexpr int siete() {
    union {
        int x;
    };
    new (&x) int(7);
    return x;
}
static_assert(siete() == 7);

int main() {}
