#include <string>
#include <version>

// region: escribe
#ifdef __cpp_lib_print
#include <print>
void escribe(const std::string &quien, double nota) { std::println("{:<8}{:5.2f}", quien, nota); }
#else
#include <cstdio>
void escribe(const std::string &quien, double nota) { std::printf("%-8s%5.2f\n", quien.c_str(), nota); }
#endif

int main() {
    escribe("Ana", 8.25);
    escribe("Marta", 6.5);
#ifdef __cpp_lib_print
    std::println("(con std::println)");
#else
    std::puts("(con printf)");
#endif
}
// endregion
