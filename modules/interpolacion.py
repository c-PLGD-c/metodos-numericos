"""
Módulo: Interpolación Numérica
Métodos: Lagrange, Diferencias Divididas de Newton, Neville-Aitken
Basado en la notación del curso Métodos Numéricos - UNTELS
"""
import sympy as sp

x = sp.symbols('x')


def _muestrear_polinomio(poly_sympy, puntos, n_muestras=60):
    """Genera puntos (x,y) para graficar el polinomio en el rango de los datos + margen."""
    xs_datos = [p[0] for p in puntos]
    xmin, xmax = min(xs_datos), max(xs_datos)
    margen = (xmax - xmin) * 0.15 if xmax != xmin else 1
    xmin -= margen
    xmax += margen

    f_num = sp.lambdify(x, poly_sympy, 'math')
    paso = (xmax - xmin) / (n_muestras - 1)
    curva = []
    for i in range(n_muestras):
        xi = xmin + i * paso
        try:
            yi = f_num(xi)
        except Exception:
            yi = None
        curva.append({"x": xi, "y": yi})
    return curva


def lagrange(puntos, x_eval=None):
    """
    puntos: lista de [xi, yi]
    Calcula P(x) = sum_i L_i(x) * f(xi)
    """
    n = len(puntos)
    terminos = []
    poly = sp.Integer(0)

    for i in range(n):
        xi, yi = puntos[i]
        Li = sp.Integer(1)
        for j in range(n):
            if j != i:
                xj, _ = puntos[j]
                Li *= (x - xj) / (xi - xj)
        Li_exp = sp.expand(Li)
        terminos.append({
            "i": i,
            "xi": xi,
            "fi": yi,
            "Li": str(Li_exp)
        })
        poly += Li_exp * yi

    poly = sp.expand(poly)
    poly_simpl = sp.nsimplify(poly, rational=False)

    resultado = {
        "terminos": terminos,
        "polinomio": str(sp.simplify(poly)),
        "curva": _muestrear_polinomio(poly, puntos),
        "puntos": puntos
    }

    if x_eval is not None:
        resultado["evaluacion"] = float(poly.subs(x, x_eval))
        resultado["x_eval"] = x_eval

    return resultado


def diferencias_divididas(puntos, x_eval=None):
    """
    puntos: lista de [xi, yi]
    Construye la tabla de diferencias divididas y el polinomio de Newton.
    """
    n = len(puntos)
    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]

    # tabla[i][k] = diferencia dividida f[x_i, ..., x_{i+k}]
    tabla = [[None] * n for _ in range(n)]
    for i in range(n):
        tabla[i][0] = ys[i]

    for k in range(1, n):
        for i in range(n - k):
            tabla[i][k] = (tabla[i + 1][k - 1] - tabla[i][k - 1]) / (xs[i + k] - xs[i])

    coeficientes = [tabla[0][k] for k in range(n)]

    poly = sp.Integer(0)
    prod = sp.Integer(1)
    for k in range(n):
        poly += coeficientes[k] * prod
        prod *= (x - xs[k])

    poly = sp.expand(poly)

    # tabla en formato serializable (solo celdas calculadas)
    tabla_out = []
    for i in range(n):
        fila = [tabla[i][k] for k in range(n - i)]
        tabla_out.append(fila)

    resultado = {
        "tabla": tabla_out,
        "coeficientes": coeficientes,
        "polinomio": str(sp.simplify(poly)),
        "curva": _muestrear_polinomio(poly, puntos),
        "puntos": puntos
    }

    if x_eval is not None:
        resultado["evaluacion"] = float(poly.subs(x, x_eval))
        resultado["x_eval"] = x_eval

    return resultado


def neville_aitken(puntos, x_eval):
    """
    puntos: lista de [xi, yi]
    Evalúa el polinomio interpolador en x_eval mediante el esquema de Neville-Aitken.
    Devuelve la tabla triangular Q[i][j].
    """
    n = len(puntos)
    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]

    Q = [[None] * n for _ in range(n)]
    for i in range(n):
        Q[i][0] = ys[i]

    for j in range(1, n):
        for i in range(n - j):
            num = (x_eval - xs[i]) * Q[i + 1][j - 1] - (x_eval - xs[i + j]) * Q[i][j - 1]
            den = xs[i + j] - xs[i]
            Q[i][j] = num / den

    tabla_out = []
    for i in range(n):
        fila = [Q[i][k] for k in range(n - i)]
        tabla_out.append(fila)

    estimacion = Q[0][n - 1]

    # Para graficar, evaluamos Neville en varios puntos de muestreo (sin polinomio simbólico)
    xs_datos = xs
    xmin, xmax = min(xs_datos), max(xs_datos)
    margen = (xmax - xmin) * 0.15 if xmax != xmin else 1
    xmin -= margen
    xmax += margen
    n_muestras = 60
    paso = (xmax - xmin) / (n_muestras - 1)
    curva = []
    for m in range(n_muestras):
        xv = xmin + m * paso
        Qtmp = [[None] * n for _ in range(n)]
        for i in range(n):
            Qtmp[i][0] = ys[i]
        for j in range(1, n):
            for i in range(n - j):
                num = (xv - xs[i]) * Qtmp[i + 1][j - 1] - (xv - xs[i + j]) * Qtmp[i][j - 1]
                den = xs[i + j] - xs[i]
                Qtmp[i][j] = num / den
        curva.append({"x": xv, "y": Qtmp[0][n - 1]})

    return {
        "tabla": tabla_out,
        "estimacion": estimacion,
        "x_eval": x_eval,
        "curva": curva,
        "puntos": puntos
    }
