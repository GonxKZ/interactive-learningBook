struct Animal {};
struct Perro : Animal {};
enum Palo { oros, copas };

int const k = 7;
double d = 3.9;
int n = 5;
Animal* a = new Perro;
Perro const* pc = new Perro;

int uno = (int)d;
Palo dos = (Palo)1;
int* tres = (int*)&k;
Perro* cuatro = (Perro*)a;
long cinco = (long)&n;
float* seis = (float*)&n;
Animal* siete = (Animal*)pc;
char* ocho = (char*)&k;
unsigned char nueve = (unsigned char)n;
void* diez = (void*)&n;
