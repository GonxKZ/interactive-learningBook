// Las mismas mil sumas, con volatile.
int main(void) {
  volatile int vueltas = 0;
  for (int i = 0; i < 1000; i++) {
    vueltas = vueltas + 1;
  }
  return 0;
}
