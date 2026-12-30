// La misma función escrita de tres maneras, con cada llamada fallando por turno. Los recursos son de mentira y avisan.
#include <print>
#include <string>
#include <vector>

std::string falla, tengo, devuelto;

bool pedir(std::string const& cual, char letra) {
    if (cual == falla) return false;
    tengo += letra;
    return true;
}
void devolver(char letra) {
    std::erase(tengo, letra);
    devuelto += letra;
}
bool usar(std::string const& cual) { return cual != falla; }
void avisar() { if (falla == "avisar") throw 1; }

// C, B y A son el cerrojo, el búfer y el archivo.
int con_goto() {
    int resultado = -1;
    if (!pedir("cerrojo", 'C')) return -1;
    if (!pedir("bufer", 'B')) goto abrir;
    if (!pedir("archivo", 'A')) goto liberar;
    avisar();
    if (!usar("escribir")) goto cerrar;
    if (!usar("sincronizar")) goto cerrar;
    resultado = 0;
cerrar:
    devolver('A');
liberar:
    devolver('B');
abrir:
    devolver('C');
    return resultado;
}

int con_returns() {
    if (!pedir("cerrojo", 'C')) return -1;
    if (!pedir("bufer", 'B')) return -1;
    if (!pedir("archivo", 'A')) return -1;
    avisar();
    if (!usar("escribir")) return -1;
    if (!usar("sincronizar")) return -1;
    devolver('A');
    devolver('B');
    devolver('C');
    return 0;
}

struct Dueno {
    char letra;
    Dueno(std::string const& cual, char l) : letra(l) { if (!pedir(cual, l)) throw 1; }
    ~Dueno() { devolver(letra); }
    Dueno(Dueno const&) = delete;
};
int con_objetos() {
    Dueno guardian{"cerrojo", 'C'};
    Dueno bufer{"bufer", 'B'};
    Dueno archivo{"archivo", 'A'};
    avisar();
    if (!usar("escribir")) throw 1;
    if (!usar("sincronizar")) throw 1;
    return 0;
}

void probar(char const* version, int (*guardar)()) {
    for (std::string cual : {"cerrojo", "bufer", "archivo", "avisar", "escribir", "sincronizar", "bien"}) {
        falla = cual;
        tengo = devuelto = "";
        try { guardar(); } catch (int) {}
        std::println("{} {}: devuelve [{}] y deja [{}]", version, cual, devuelto, tengo);
    }
}

int main() {
    probar("goto", con_goto);
    probar("returns", con_returns);
    probar("objetos", con_objetos);
}
