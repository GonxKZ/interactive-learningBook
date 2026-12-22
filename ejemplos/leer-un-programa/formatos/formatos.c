// Un valor para cada formato de printf.
#include <stdio.h>

int main(void) {
  printf("%%d   escribe %d\n", -17);
  printf("%%u   escribe %u\n", 17u);
  printf("%%x   escribe %x\n", 245087u);
  printf("%%c   escribe %c\n", 'o');
  printf("%%s   escribe %s\n", "o..o");
  printf("%%f   escribe %f\n", 4.25);
  printf("%%.2f escribe %.2f\n", 4.25);
  return 0;
}
