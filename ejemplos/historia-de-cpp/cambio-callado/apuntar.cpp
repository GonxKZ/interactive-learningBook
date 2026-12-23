#include <cstdio>

void apuntar(const char* texto) { std::printf("un texto: %s\n", texto); }
void apuntar(bool encendido) { std::printf("un bool: %d\n", encendido); }

int main() { apuntar(u8"año"); }
