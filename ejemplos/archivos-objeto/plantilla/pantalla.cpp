#include "mayor.hpp"

float recorta(float x) { return mayor(x, 0.0f); }

int main() { return mayor(3, 4) == 4 && recorta(-1) == 0 ? 0 : 1; }
