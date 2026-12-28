#include <print>

namespace mar {
struct Barco {};
void zarpar(Barco) { std::println("mar::zarpar(Barco)"); }
void zarpar(int) { std::println("mar::zarpar(int)"); }
}

namespace puerto {
struct Muelle : mar::Barco {};
void atracar(mar::Barco) { std::println("puerto::atracar"); }
}

void zarpar(long) { std::println("::zarpar(long)"); }

int main() {
    zarpar(mar::Barco{});
    zarpar(7);
    zarpar(puerto::Muelle{});
    mar::zarpar(7);
#ifdef QUINTA
    atracar(mar::Barco{});
#endif
}
