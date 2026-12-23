; hola.l traducido a LLVM IR.

; Una función como valor: su código, las variables que se lleva y los niveles que ocupa.
%l.fn = type { ptr, ptr, i64 }
; Lo que el anfitrión puede llamar: nombre, código, niveles, línea y columna.
%l.entrada = type { ptr, ptr, i64, i32, i32 }

; Lo que queda para esta llamada del anfitrión.
@l_presupuesto = external global i64
@l_niveles = external global i64
; Dónde está la llamada en marcha, para las funciones nativas que llegan como valor.
@l_linea = external global i32
@l_columna = external global i32
@l_radio = external constant double
@l_lado = external constant double

@l_cierto = private unnamed_addr constant { i64, [6 x i8] } { i64 6, [6 x i8] c"cierto" }
@l_falso = private unnamed_addr constant { i64, [5 x i8] } { i64 5, [5 x i8] c"falso" }

; El resto del anfitrión está escrito en C.
declare void @l_error(i32, i32, i32) cold noreturn
declare ptr @l_reserva(i64)
declare void @l_escribe(ptr, i32, i32)
declare ptr @l_texto_e(i64)
declare ptr @l_texto_n(double)
declare ptr @l_une(ptr, ptr, i32, i32)
declare zeroext i1 @l_iguales(ptr, ptr, i32, i32)

declare { i64, i1 } @llvm.sadd.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.ssub.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.smul.with.overflow.i64(i64, i64)
declare i64 @llvm.abs.i64(i64, i1)
declare i64 @llvm.smin.i64(i64, i64)
declare i64 @llvm.smax.i64(i64, i64)
declare double @llvm.sqrt.f64(double)
declare double @llvm.floor.f64(double)
declare double @llvm.fabs.f64(double)
declare double @llvm.minimum.f64(double, double)
declare double @llvm.maximum.f64(double, double)
declare void @llvm.memcpy.p0.p0.i64(ptr, ptr, i64, i1)

; Gasta una unidad de presupuesto.
define internal void @l_gasta(i32 %linea, i32 %columna) alwaysinline {
  %1 = load i64, ptr @l_presupuesto
  %2 = icmp eq i64 %1, 0
  br i1 %2, label %agotado, label %queda
queda:
  %3 = sub i64 %1, 1
  store i64 %3, ptr @l_presupuesto
  ret void
agotado:
  call void @l_error(i32 4, i32 %linea, i32 %columna)
  unreachable
}

; Abre una llamada: gasta una unidad y ocupa los niveles de la función.
define internal void @l_abre(i64 %niveles, i32 %linea, i32 %columna) alwaysinline {
  call void @l_gasta(i32 %linea, i32 %columna)
  %1 = load i64, ptr @l_niveles
  %2 = icmp ugt i64 %niveles, %1
  br i1 %2, label %no_cabe, label %cabe
cabe:
  %3 = sub i64 %1, %niveles
  store i64 %3, ptr @l_niveles
  ret void
no_cabe:
  call void @l_error(i32 5, i32 %linea, i32 %columna)
  unreachable
}

; Lo mismo con una función que llega como valor. Las nativas ocupan 0 niveles y no gastan.
define internal void @l_abre_valor(i64 %niveles, i32 %linea, i32 %columna) alwaysinline {
  store i32 %linea, ptr @l_linea
  store i32 %columna, ptr @l_columna
  %1 = icmp eq i64 %niveles, 0
  br i1 %1, label %lista, label %propia
propia:
  call void @l_abre(i64 %niveles, i32 %linea, i32 %columna)
  br label %lista
lista:
  ret void
}

; Al volver de una llamada quedan libres sus niveles.
define internal void @l_cierra(i64 %niveles) alwaysinline {
  %1 = load i64, ptr @l_niveles
  %2 = add i64 %1, %niveles
  store i64 %2, ptr @l_niveles
  ret void
}

; De `Num` a `Ent`, quitando los decimales. Con `nan` ninguna de las dos comparaciones se cumple.
define internal i64 @l_ent(double %x, i32 %linea, i32 %columna) alwaysinline {
  %1 = fcmp oge double %x, 0xC3E0000000000000
  %2 = fcmp olt double %x, 0x43E0000000000000
  %3 = and i1 %1, %2
  br i1 %3, label %cabe, label %no_cabe
cabe:
  %4 = fptosi double %x to i64
  ret i64 %4
no_cabe:
  call void @l_error(i32 3, i32 %linea, i32 %columna)
  unreachable
}

; Las funciones nativas, con la forma de cualquier otra, por si el programa las usa como valor.
define internal void @n.escribe(ptr %l.entorno, ptr %texto) {
  %1 = load i32, ptr @l_linea
  %2 = load i32, ptr @l_columna
  call void @l_escribe(ptr %texto, i32 %1, i32 %2)
  ret void
}
define internal double @n.raiz(ptr %l.entorno, double %x) {
  %1 = call double @llvm.sqrt.f64(double %x)
  ret double %1
}
define internal double @n.suelo(ptr %l.entorno, double %x) {
  %1 = call double @llvm.floor.f64(double %x)
  ret double %1
}
define internal double @n.num(ptr %l.entorno, i64 %n) {
  %1 = sitofp i64 %n to double
  ret double %1
}
define internal i64 @n.ent(ptr %l.entorno, double %x) {
  %1 = load i32, ptr @l_linea
  %2 = load i32, ptr @l_columna
  %3 = call i64 @l_ent(double %x, i32 %1, i32 %2)
  ret i64 %3
}

@t.0 = private unnamed_addr constant { i64, [19 x i8] } { i64 19, [19 x i8] c"suma de cuadrados: " }
@t.1 = private unnamed_addr constant { i64, [12 x i8] } { i64 12, [12 x i8] c"ra\C3\ADz de 2: " }
@t.2 = private unnamed_addr constant { i64, [9 x i8] } { i64 9, [9 x i8] c"7 / -2 = " }
@t.3 = private unnamed_addr constant { i64, [11 x i8] } { i64 11, [11 x i8] c", 7 % -2 = " }
@t.4 = private unnamed_addr constant { i64, [12 x i8] } { i64 12, [12 x i8] c"0.1 + 0.2 = " }
@t.5 = private unnamed_addr constant { i64, [12 x i8] } { i64 12, [12 x i8] c"1.0 / 0.0 = " }
@t.6 = private unnamed_addr constant { i64, [9 x i8] } { i64 9, [9 x i8] c"principal" }

; region: cuadrado
define internal i64 @f.cuadrado(ptr %l.entorno, i64 %n.arg) {
  %n = alloca i64
  store i64 %n.arg, ptr %n
  %1 = load i64, ptr %n
  %2 = load i64, ptr %n
  %3 = call { i64, i1 } @llvm.smul.with.overflow.i64(i64 %1, i64 %2)
  %4 = extractvalue { i64, i1 } %3, 1
  br i1 %4, label %mul.1.no_cabe, label %mul.1.cabe
mul.1.cabe:
  %5 = extractvalue { i64, i1 } %3, 0
  ret i64 %5
mul.1.no_cabe:
  call void @l_error(i32 1, i32 2, i32 16)
  unreachable
}
; endregion

; region: principal
define internal void @f.principal(ptr %l.entorno) {
  %suma = alloca i64
  %i.cuenta = alloca i64
  %i.limite = alloca i64
  %i = alloca i64
  store i64 0, ptr %suma
  store i64 1, ptr %i.cuenta
  store i64 11, ptr %i.limite
  br label %para.1.mira
para.1.mira:
  %1 = load i64, ptr %i.cuenta
  %2 = load i64, ptr %i.limite
  %3 = icmp slt i64 %1, %2
  br i1 %3, label %para.1.vuelta, label %para.1.fin
para.1.vuelta:
  call void @l_gasta(i32 7, i32 5)
  store i64 %1, ptr %i
  %4 = load i64, ptr %suma
  %5 = load i64, ptr %i
  call void @l_abre(i64 5, i32 8, i32 23)
  %6 = call i64 @f.cuadrado(ptr null, i64 %5)
  call void @l_cierra(i64 5)
  %7 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %4, i64 %6)
  %8 = extractvalue { i64, i1 } %7, 1
  br i1 %8, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %9 = extractvalue { i64, i1 } %7, 0
  store i64 %9, ptr %suma
  br label %para.1.paso
para.1.paso:
  %10 = load i64, ptr %i.cuenta
  %11 = add i64 %10, 1
  store i64 %11, ptr %i.cuenta
  br label %para.1.mira
para.1.fin:
  %12 = load i64, ptr %suma
  %13 = call ptr @l_texto_e(i64 %12)
  %14 = call ptr @l_une(ptr @t.0, ptr %13, i32 10, i32 35)
  call void @l_escribe(ptr %14, i32 10, i32 5)
  %15 = call double @llvm.sqrt.f64(double 2.0)
  %16 = call ptr @l_texto_n(double %15)
  %17 = call ptr @l_une(ptr @t.1, ptr %16, i32 11, i32 27)
  call void @l_escribe(ptr %17, i32 11, i32 5)
  %18 = call { i64, i1 } @llvm.ssub.with.overflow.i64(i64 0, i64 2)
  %19 = extractvalue { i64, i1 } %18, 1
  br i1 %19, label %neg.1.no_cabe, label %neg.1.cabe
neg.1.cabe:
  %20 = extractvalue { i64, i1 } %18, 0
  %21 = icmp eq i64 %20, 0
  br i1 %21, label %div.1.por_cero, label %div.1.no_cero
div.1.no_cero:
  %22 = icmp eq i64 %20, -1
  %23 = icmp eq i64 7, -9223372036854775808
  %24 = and i1 %23, %22
  br i1 %24, label %div.1.no_cabe, label %div.1.cabe
div.1.cabe:
  %25 = sdiv i64 7, %20
  %26 = call ptr @l_texto_e(i64 %25)
  %27 = call ptr @l_une(ptr @t.2, ptr %26, i32 12, i32 25)
  %28 = call ptr @l_une(ptr %27, ptr @t.3, i32 12, i32 42)
  %29 = call { i64, i1 } @llvm.ssub.with.overflow.i64(i64 0, i64 2)
  %30 = extractvalue { i64, i1 } %29, 1
  br i1 %30, label %neg.2.no_cabe, label %neg.2.cabe
neg.2.cabe:
  %31 = extractvalue { i64, i1 } %29, 0
  %32 = icmp eq i64 %31, 0
  br i1 %32, label %resto.1.por_cero, label %resto.1.no_cero
resto.1.no_cero:
  %33 = icmp eq i64 %31, -1
  %34 = select i1 %33, i64 1, i64 %31
  %35 = srem i64 7, %34
  %36 = call ptr @l_texto_e(i64 %35)
  %37 = call ptr @l_une(ptr %28, ptr %36, i32 12, i32 59)
  call void @l_escribe(ptr %37, i32 12, i32 5)
  %38 = fadd double 0x3FB999999999999A, 0x3FC999999999999A
  %39 = call ptr @l_texto_n(double %38)
  %40 = call ptr @l_une(ptr @t.4, ptr %39, i32 13, i32 28)
  call void @l_escribe(ptr %40, i32 13, i32 5)
  %41 = fdiv double 1.0, 0.0
  %42 = call ptr @l_texto_n(double %41)
  %43 = call ptr @l_une(ptr @t.5, ptr %42, i32 14, i32 28)
  call void @l_escribe(ptr %43, i32 14, i32 5)
  %44 = icmp eq i64 1, 2
  %45 = xor i1 %44, true
  %46 = select i1 %45, ptr @l_cierto, ptr @l_falso
  call void @l_escribe(ptr %46, i32 15, i32 5)
  ret void
suma.1.no_cabe:
  call void @l_error(i32 1, i32 8, i32 21)
  unreachable
neg.1.no_cabe:
  call void @l_error(i32 1, i32 12, i32 38)
  unreachable
div.1.por_cero:
  call void @l_error(i32 2, i32 12, i32 36)
  unreachable
div.1.no_cabe:
  call void @l_error(i32 1, i32 12, i32 36)
  unreachable
neg.2.no_cabe:
  call void @l_error(i32 1, i32 12, i32 72)
  unreachable
resto.1.por_cero:
  call void @l_error(i32 2, i32 12, i32 70)
  unreachable
}
; endregion

@l_declaraciones = constant [0 x ptr] []
@l_cuantas_declaraciones = constant i64 0
@l_principal = constant %l.entrada { ptr @t.6, ptr @f.principal, i64 11, i32 5, i32 4 }
@l_reglas = constant [0 x %l.entrada] []
@l_cuantas_reglas = constant i64 0
