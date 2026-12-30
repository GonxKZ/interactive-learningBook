#include <cstdio>
#include <memory>

void avisar(const char* texto) throw(int) {
    std::puts(texto);
}

int main() {
    register int vueltas = 2;
    std::auto_ptr<int> dueno(new int(vueltas));
    avisar(*dueno == 2 ? "dos" : "otra cosa");
}
