particulas: principal.o fisica.o
	gcc principal.o fisica.o -lm -o particulas

principal.o: principal.c
	gcc -std=c23 -c principal.c

fisica.o: fisica.c
	gcc -std=c23 -c fisica.c
