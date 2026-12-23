#include <print>

namespace lib {
void avisar(int) { std::println("lib::avisar(int)"); }
}

void avisar(double) { std::println("::avisar(double)"); }

namespace app {
using namespace lib;
#ifdef TAPAR
void avisar(char const*) { std::println("app::avisar"); }
#endif
void llamar() { avisar(7); }
}

int main() { app::llamar(); }
