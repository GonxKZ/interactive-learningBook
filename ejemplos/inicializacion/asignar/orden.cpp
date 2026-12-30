#include <cstdio>

int puntos;

int& sitio() { std::puts("busca el sitio"); return puntos; }
int valor() { std::puts("calcula el valor"); return 5; }

int main() { sitio() = valor(); }
