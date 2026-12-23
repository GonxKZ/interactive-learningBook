#include <cstdio>

int main() {
    const char c = 'c';
    char* pc;
    const char** pcc = const_cast<const char**>(&pc);
    *pcc = &c;
    *pc = 'C';
    std::printf("%c %c\n", c, *pc);
}
