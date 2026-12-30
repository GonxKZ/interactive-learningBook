struct Fraccion {
    long long num, den;
};

#ifdef ENTEROS
int operator+(int a, int b);
#else
Fraccion operator+(Fraccion a, Fraccion b, Fraccion c);
#endif
