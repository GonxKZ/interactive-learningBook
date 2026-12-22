// Cómo divide C: con enteros tira los decimales; con un double, los conserva.
#include <stdio.h>

int main(void) {
  printf("17 / 4 = %d y sobran %d\n", 17 / 4, 17 % 4);
  printf("-17 / 4 = %d y sobran %d\n", -17 / 4, -17 % 4);
  printf("17.0 / 4 = %f\n", 17.0 / 4);
  printf("(double)17 / 4 = %f\n", (double)17 / 4);
  printf("(double)(17 / 4) = %f\n", (double)(17 / 4));
  printf("(int)4.75 = %d y (int)-4.75 = %d\n", (int)4.75, (int)-4.75);
  return 0;
}
