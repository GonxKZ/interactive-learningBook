	.globl	cadena
	.p2align 6
cadena:
	.rept	SALTOS          # repite lo de dentro SALTOS veces
	jmp	1f              # salta a la siguiente etiqueta 1
	.p2align 4              # rellena hasta el siguiente múltiplo de 16
1:
	.endr
	ret
	.section .note.GNU-stack,"",@progbits
