#include <cstdio>

int main() {
#ifdef __cpp_pp_embed
    std::printf("la macro vale %ld", __cpp_pp_embed);
#else
    std::printf("la macro no existe");
#endif
#if __has_embed("plano.txt")
    std::puts(", y plano.txt se puede meter");
#else
    std::puts(", y plano.txt no se puede meter");
#endif
}
