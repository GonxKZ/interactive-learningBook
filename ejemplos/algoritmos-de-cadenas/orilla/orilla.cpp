#include <immintrin.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

#include <cstdio>
#include <cstring>
#include <string_view>

// region: de-mas
// Mira 32 sitios por vuelta mientras quede alguno por mirar.
std::size_t lee_de_mas(std::string_view texto, std::string_view patron) {
    const std::size_t m = patron.size();
    const __m256i primera = _mm256_set1_epi8(patron.front());
    const __m256i ultima = _mm256_set1_epi8(patron.back());
    for (std::size_t i = 0; i + m <= texto.size(); i += 32) {
        const char* aqui = texto.data() + i;
        const __m256i a = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(aqui));
        const __m256i b = _mm256_loadu_si256(reinterpret_cast<const __m256i*>(aqui + m - 1));
        const __m256i dos = _mm256_and_si256(_mm256_cmpeq_epi8(a, primera), _mm256_cmpeq_epi8(b, ultima));
        for (auto bits = static_cast<unsigned>(_mm256_movemask_epi8(dos)); bits != 0; bits &= bits - 1) {
            const std::size_t donde = i + static_cast<std::size_t>(__builtin_ctz(bits));
            if (std::memcmp(texto.data() + donde, patron.data(), m) == 0) return donde;
        }
    }
    return std::string_view::npos;
}
// endregion

void prueba(const char* donde, std::string_view texto) {
    std::printf("%s: ", donde);
    std::fflush(stdout);
    if (fork() == 0) {
        std::printf("%s\n", lee_de_mas(texto, "patron") == texto.npos ? "no está" : "está");
        std::fflush(stdout);
        _exit(0);
    }
    int estado = 0;
    wait(&estado);
    if (WIFSIGNALED(estado)) std::printf("%s\n", strsignal(WTERMSIG(estado)));
}

int main() {
    const auto pagina = static_cast<std::size_t>(sysconf(_SC_PAGESIZE));
    char* paginas = static_cast<char*>(
        mmap(nullptr, 2 * pagina, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0));
    std::memset(paginas, 'a', 2 * pagina);
    mprotect(paginas + pagina, pagina, PROT_NONE);          // la segunda no se puede leer
    prueba("cien letras al principio de una página", {paginas, 100});
    prueba("cien letras al final de una página", {paginas + pagina - 100, 100});
}
