// sizeof mide el tipo de lo que tiene detrás, sea un nombre o una cuenta.
#include <stdio.h>

int main(void) {
  int a[10];
  printf("sizeof a:       %zu\n", sizeof a);
  printf("sizeof (a + 0): %zu\n", sizeof (a + 0));
  printf("sizeof a[0]:    %zu\n", sizeof a[0]);
  return 0;
}
