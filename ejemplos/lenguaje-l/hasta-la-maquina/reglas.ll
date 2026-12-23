; reglas.l traducido a LLVM IR.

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

%r.Particula = type { i64, double, double, double, double, i64 }

@g.G = internal global double zeroinitializer
@g.REBOTE = internal global double zeroinitializer

@t.0 = private unnamed_addr constant { i64, [8 x i8] } { i64 8, [8 x i8] c"gravedad" }
@t.1 = private unnamed_addr constant { i64, [5 x i8] } { i64 5, [5 x i8] c"mueve" }
@t.2 = private unnamed_addr constant { i64, [5 x i8] } { i64 5, [5 x i8] c"suelo" }

; region: G-calcula
define internal void @g.G.calcula() {
  store double 0x402399999999999A, ptr @g.G
  ret void
}
; endregion

; region: REBOTE-calcula
define internal void @g.REBOTE.calcula() {
  store double 0x3FECCCCCCCCCCCCD, ptr @g.REBOTE
  ret void
}
; endregion

; region: gravedad
define internal ptr @f.gravedad(ptr %l.entorno, ptr %p.arg, double %dt.arg) {
  %p = alloca ptr
  %dt = alloca double
  store ptr %p.arg, ptr %p
  store double %dt.arg, ptr %dt
  %1 = load ptr, ptr %p
  %2 = call ptr @l_reserva(i64 48)
  call void @llvm.memcpy.p0.p0.i64(ptr %2, ptr %1, i64 48, i1 false)
  %3 = load ptr, ptr %p
  %4 = getelementptr inbounds %r.Particula, ptr %3, i32 0, i32 4
  %5 = load double, ptr %4
  %6 = load double, ptr @g.G
  %7 = load double, ptr %dt
  %8 = fmul double %6, %7
  %9 = fsub double %5, %8
  %10 = getelementptr inbounds %r.Particula, ptr %2, i32 0, i32 4
  store double %9, ptr %10
  ret ptr %2
}
; endregion

; region: mueve
define internal ptr @f.mueve(ptr %l.entorno, ptr %p.arg, double %dt.arg) {
  %p = alloca ptr
  %dt = alloca double
  store ptr %p.arg, ptr %p
  store double %dt.arg, ptr %dt
  %1 = load ptr, ptr %p
  %2 = call ptr @l_reserva(i64 48)
  call void @llvm.memcpy.p0.p0.i64(ptr %2, ptr %1, i64 48, i1 false)
  %3 = load ptr, ptr %p
  %4 = getelementptr inbounds %r.Particula, ptr %3, i32 0, i32 1
  %5 = load double, ptr %4
  %6 = load ptr, ptr %p
  %7 = getelementptr inbounds %r.Particula, ptr %6, i32 0, i32 3
  %8 = load double, ptr %7
  %9 = load double, ptr %dt
  %10 = fmul double %8, %9
  %11 = fadd double %5, %10
  %12 = getelementptr inbounds %r.Particula, ptr %2, i32 0, i32 1
  store double %11, ptr %12
  %13 = load ptr, ptr %p
  %14 = getelementptr inbounds %r.Particula, ptr %13, i32 0, i32 2
  %15 = load double, ptr %14
  %16 = load ptr, ptr %p
  %17 = getelementptr inbounds %r.Particula, ptr %16, i32 0, i32 4
  %18 = load double, ptr %17
  %19 = load double, ptr %dt
  %20 = fmul double %18, %19
  %21 = fadd double %15, %20
  %22 = getelementptr inbounds %r.Particula, ptr %2, i32 0, i32 2
  store double %21, ptr %22
  %23 = load ptr, ptr %p
  %24 = getelementptr inbounds %r.Particula, ptr %23, i32 0, i32 5
  %25 = load i64, ptr %24
  %26 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %25, i64 1)
  %27 = extractvalue { i64, i1 } %26, 1
  br i1 %27, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %28 = extractvalue { i64, i1 } %26, 0
  %29 = getelementptr inbounds %r.Particula, ptr %2, i32 0, i32 5
  store i64 %28, ptr %29
  ret ptr %2
suma.1.no_cabe:
  call void @l_error(i32 1, i32 12, i32 22)
  unreachable
}
; endregion

; region: suelo
define internal ptr @f.suelo(ptr %l.entorno, ptr %p.arg, double %dt.arg) {
  %p = alloca ptr
  %dt = alloca double
  store ptr %p.arg, ptr %p
  store double %dt.arg, ptr %dt
  %1 = load ptr, ptr %p
  %2 = getelementptr inbounds %r.Particula, ptr %1, i32 0, i32 2
  %3 = load double, ptr %2
  %4 = load double, ptr @l_radio
  %5 = fcmp olt double %3, %4
  br i1 %5, label %si.1.cierto, label %si.1.fin
si.1.cierto:
  %6 = load ptr, ptr %p
  %7 = call ptr @l_reserva(i64 48)
  call void @llvm.memcpy.p0.p0.i64(ptr %7, ptr %6, i64 48, i1 false)
  %8 = load double, ptr @l_radio
  %9 = getelementptr inbounds %r.Particula, ptr %7, i32 0, i32 2
  store double %8, ptr %9
  %10 = load ptr, ptr %p
  %11 = getelementptr inbounds %r.Particula, ptr %10, i32 0, i32 4
  %12 = load double, ptr %11
  %13 = fneg double %12
  %14 = load double, ptr @g.REBOTE
  %15 = fmul double %13, %14
  %16 = getelementptr inbounds %r.Particula, ptr %7, i32 0, i32 4
  store double %15, ptr %16
  ret ptr %7
si.1.fin:
  %17 = load ptr, ptr %p
  ret ptr %17
}
; endregion

@l_declaraciones = constant [2 x ptr] [ptr @g.G.calcula, ptr @g.REBOTE.calcula]
@l_cuantas_declaraciones = constant i64 2
@l_principal = constant %l.entrada zeroinitializer
@l_reglas = constant [3 x %l.entrada] [%l.entrada { ptr @t.0, ptr @f.gravedad, i64 8, i32 4, i32 7 }, %l.entrada { ptr @t.1, ptr @f.mueve, i64 9, i32 8, i32 7 }, %l.entrada { ptr @t.2, ptr @f.suelo, i64 11, i32 16, i32 7 }]
@l_cuantas_reglas = constant i64 3
