#include <print>

namespace sonido {
    void abrir(const char* que) { std::println("suena {}", que); }
}

namespace archivos {
    void abrir(const char* que) { std::println("se lee {}", que); }

    void copiar(const char* que) { abrir(que); }
}

namespace juego::red {
    int puerto = 4000;
}

namespace red = juego::red;

int main() {
    sonido::abrir("tambor.wav");
    archivos::abrir("nivel-1.txt");
    archivos::copiar("nivel-2.txt");
    std::println("{} {}", juego::red::puerto, red::puerto);
}
