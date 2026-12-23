#include <print>

void anunciar(int) { std::println("anunciar(int)"); }

template <typename T>
void avisar(T x) { anunciar(x); }

void anunciar(double) { std::println("anunciar(double)"); }

struct Metros { double n; };
void anunciar(Metros) { std::println("anunciar(Metros)"); }

int main() {
    anunciar(2.5);
    avisar(2.5);
    avisar(Metros{2.5});
}
