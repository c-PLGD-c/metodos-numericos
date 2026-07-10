"""
Módulo: Sistemas de Ecuaciones Lineales - Métodos Iterativos
Métodos: Jacobi y Gauss-Seidel
Basado en la notación del curso Métodos Numéricos - UNTELS
"""


def _es_diagonal_dominante(A):
    n = len(A)
    for i in range(n):
        suma_otros = sum(abs(A[i][j]) for j in range(n) if j != i)
        if abs(A[i][i]) <= suma_otros:
            return False
    return True


def jacobi(A, b, x0, tol=0.001, max_iter=100, criterio="absoluto"):
    """
    Método iterativo de Jacobi.
    x_i^(r+1) = (b_i - sum_{j!=i} a_ij * x_j^(r)) / a_ii

    criterio: "absoluto"  -> |x^(r+1) - x^(r)| <= tol
              "relativo"  -> |x^(r+1) - x^(r)| / |x^(r+1)| <= tol
    """
    n = len(A)
    for i in range(n):
        if A[i][i] == 0:
            raise ValueError(f"a_{i+1}{i+1} = 0. No se puede dividir entre cero (reordene el sistema).")

    dominante = _es_diagonal_dominante(A)

    x_actual = list(x0)
    iteraciones = []
    convergio = False

    for r in range(max_iter):
        x_nuevo = [0.0] * n
        for i in range(n):
            suma = sum(A[i][j] * x_actual[j] for j in range(n) if j != i)
            x_nuevo[i] = (b[i] - suma) / A[i][i]

        errores = [abs(x_nuevo[i] - x_actual[i]) for i in range(n)]
        if criterio == "relativo":
            errores_criterio = [
                abs(x_nuevo[i] - x_actual[i]) / abs(x_nuevo[i]) if x_nuevo[i] != 0 else 0
                for i in range(n)
            ]
        else:
            errores_criterio = errores

        iteraciones.append({
            "r": r + 1,
            "x": list(x_nuevo),
            "error": max(errores)
        })

        if max(errores_criterio) <= tol:
            convergio = True
            x_actual = x_nuevo
            break

        x_actual = x_nuevo

    return {
        "dominante": dominante,
        "iteraciones": iteraciones,
        "solucion": x_actual,
        "convergio": convergio
    }


def gauss_seidel(A, b, x0, tol=0.001, max_iter=100, criterio="absoluto"):
    """
    Método iterativo de Gauss-Seidel.
    x_i^(r+1) usa valores ya actualizados x_1..x_{i-1} en la MISMA iteración.
    """
    n = len(A)
    for i in range(n):
        if A[i][i] == 0:
            raise ValueError(f"a_{i+1}{i+1} = 0. No se puede dividir entre cero (reordene el sistema).")

    dominante = _es_diagonal_dominante(A)

    x = list(x0)
    iteraciones = []
    convergio = False

    for r in range(max_iter):
        x_anterior = list(x)
        for i in range(n):
            suma = 0.0
            for j in range(n):
                if j != i:
                    suma += A[i][j] * x[j]
            x[i] = (b[i] - suma) / A[i][i]

        errores = [abs(x[i] - x_anterior[i]) for i in range(n)]
        if criterio == "relativo":
            errores_criterio = [
                abs(x[i] - x_anterior[i]) / abs(x[i]) if x[i] != 0 else 0
                for i in range(n)
            ]
        else:
            errores_criterio = errores

        iteraciones.append({
            "r": r + 1,
            "x": list(x),
            "error": max(errores)
        })

        if max(errores_criterio) <= tol:
            convergio = True
            break

    return {
        "dominante": dominante,
        "iteraciones": iteraciones,
        "solucion": x,
        "convergio": convergio
    }
