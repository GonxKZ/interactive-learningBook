#include <stdint.h>
#include <stdio.h>

#define UNO 65536   /* cuántos pasos hay en una unidad: 2 elevado a 16 */

int main(void) {
    int32_t a = 3 * UNO / 2;              /* 1,5 */
    int32_t b = 9 * UNO / 4;              /* 2,25 */
    int32_t suma = a + b;
    int32_t producto = (int32_t)((int64_t)a * b / UNO);
    printf("1,5 + 2,25 son %d pasos, o sea %f\n", suma, (double)suma / UNO);
    printf("1,5 * 2,25 son %d pasos, o sea %f\n", producto, (double)producto / UNO);

    int32_t poco = UNO / 100000;          /* 0,00001 */
    printf("0,00001 son %d pasos\n", poco);
    printf("el mayor es %f\n", (double)INT32_MAX / UNO);
}
