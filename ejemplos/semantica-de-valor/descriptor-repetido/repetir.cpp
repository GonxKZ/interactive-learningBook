#include <fcntl.h>
#include <unistd.h>

#include <fstream>
#include <print>
#include <string>

// region: leer
std::string leer(int fd, std::size_t cuantas) {
    std::string letras(cuantas, '.');
    if (read(fd, letras.data(), cuantas) < 0) return "error";
    return letras;
}
// endregion

int main() {
    std::ofstream{"letras.txt"} << "abcdefghijkl";

    // region: repetir
    const int uno = open("letras.txt", O_RDONLY);
    const int otro = dup(uno);
    std::println("son el {} y el {}", uno, otro);
    std::println("uno lee  {}", leer(uno, 3));
    std::println("otro lee {}", leer(otro, 3));
    std::println("uno lee  {}", leer(uno, 3));

    const int aparte = open("letras.txt", O_RDONLY);
    std::println("abierto aparte lee {}", leer(aparte, 3));
    // endregion

    close(uno);
    close(otro);
    close(aparte);
}
