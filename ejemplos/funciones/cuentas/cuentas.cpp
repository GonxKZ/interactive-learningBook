#include <print>
#include <thread>

static int en_el_archivo = 0;

void entrar(const char* quien) {
    int aqui = 0;
    static int siempre = 0;
    thread_local int en_este_hilo = 0;
    ++aqui;
    ++siempre;
    ++en_este_hilo;
    ++en_el_archivo;
    std::println("{}: {} {} {} {}", quien, aqui, siempre, en_este_hilo,
                 en_el_archivo);
}

int main() {
    entrar("main");
    entrar("main");
    std::jthread otro(entrar, "otro");
}
