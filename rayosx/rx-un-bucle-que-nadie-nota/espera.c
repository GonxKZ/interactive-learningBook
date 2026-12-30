void espera(int vueltas) {
  for (int i = 0; i < vueltas; i++) {}
}

void espera_volatile(int vueltas) {
  for (volatile int j = 0; j < vueltas; j++) {}
}
