"""
Módulo: Ecuación de Kepler / Posición orbital
Método: Newton-Raphson aplicado a M = E - e*sin(E)
Aplicación: Telecomunicaciones satelitales — predicción de posición orbital
Basado en la notación del curso Métodos Numéricos - UNTELS
"""
import math
import re

MU_TIERRA = 398600.4418  # km^3/s^2 (constante gravitacional geocéntrica, WGS72)


# ────────────────────────────────────────────────────────────────
# 1) Newton-Raphson puro sobre la Ecuación de Kepler
# ────────────────────────────────────────────────────────────────
def resolver_kepler(M_deg, e, tol=1e-10, max_iter=50):
    """
    Resuelve M = E - e*sin(E) para E (anomalía excéntrica), vía Newton-Raphson.

    f(E)  = E - e*sin(E) - M
    f'(E) = 1 - e*cos(E)

    Devuelve el mismo formato que newton_raphson() en raices.py:
    iteraciones, raíz (aquí "E"), convergio.
    """
    if not (0 <= e < 1):
        raise ValueError("La excentricidad debe cumplir 0 <= e < 1 (órbita elíptica).")

    M = math.radians(M_deg)
    # Normalizar M a [-pi, pi]
    M = ((M + math.pi) % (2 * math.pi)) - math.pi

    def f(E):
        return E - e * math.sin(E) - M

    def fp(E):
        return 1 - e * math.cos(E)

    # Semilla: E0 = M funciona muy bien para e < 0.8 (caso típico de satélites)
    En = M if e < 0.8 else math.pi

    iteraciones = []
    for n in range(max_iter):
        fEn = f(En)
        fpEn = fp(En)
        if fpEn == 0:
            raise ValueError(f"f'(E_{n}) = 0. El método no puede continuar.")
        E_next = En - fEn / fpEn
        error = abs(E_next - En)
        iteraciones.append({
            "n": n,
            "En": En,
            "fEn": fEn,
            "fpEn": fpEn,
            "E_next": E_next,
            "error": error
        })
        if error <= tol:
            return {
                "M_deg": M_deg,
                "e": e,
                "iteraciones": iteraciones,
                "E": E_next,
                "E_deg": math.degrees(E_next),
                "convergio": True
            }
        En = E_next

    return {
        "M_deg": M_deg,
        "e": e,
        "iteraciones": iteraciones,
        "E": En,
        "E_deg": math.degrees(En),
        "convergio": False
    }


# ────────────────────────────────────────────────────────────────
# 2) Posición orbital ECI a partir de elementos Keplerianos
# ────────────────────────────────────────────────────────────────
def posicion_orbital(a_km, e, i_deg, raan_deg, argp_deg, M_deg, tol=1e-10, max_iter=50):
    """
    A partir de elementos Keplerianos medios calcula la posición ECI (km)
    usando el modelo de dos cuerpos (Kepler puro), resolviendo E con
    Newton-Raphson.
    """
    kepler = resolver_kepler(M_deg, e, tol=tol, max_iter=max_iter)
    E = kepler["E"]

    nu = 2 * math.atan2(
        math.sqrt(1 + e) * math.sin(E / 2),
        math.sqrt(1 - e) * math.cos(E / 2)
    )

    r = a_km * (1 - e * math.cos(E))
    x_pf = r * math.cos(nu)
    y_pf = r * math.sin(nu)

    i = math.radians(i_deg)
    raan = math.radians(raan_deg)
    argp = math.radians(argp_deg)

    cosO, sinO = math.cos(raan), math.sin(raan)
    cosI, sinI = math.cos(i), math.sin(i)
    cosW, sinW = math.cos(argp), math.sin(argp)

    r11 = cosO * cosW - sinO * sinW * cosI
    r12 = -cosO * sinW - sinO * cosW * cosI
    r21 = sinO * cosW + cosO * sinW * cosI
    r22 = -sinO * sinW + cosO * cosW * cosI
    r31 = sinW * sinI
    r32 = cosW * sinI

    x = r11 * x_pf + r12 * y_pf
    y = r21 * x_pf + r22 * y_pf
    z = r31 * x_pf + r32 * y_pf

    return {
        "kepler": kepler,
        "nu_deg": math.degrees(nu),
        "r_km": r,
        "posicion_perifocal_km": {"x_pf": x_pf, "y_pf": y_pf},
        "posicion_eci_km": {"x": x, "y": y, "z": z}
    }


def semieje_mayor_desde_movimiento_medio(n_rev_dia):
    """3ra ley de Kepler: a = (mu / n^2)^(1/3), con n en rad/s."""
    n_rad_s = n_rev_dia * 2 * math.pi / 86400
    return (MU_TIERRA / (n_rad_s ** 2)) ** (1 / 3)


# ────────────────────────────────────────────────────────────────
# 3) Parseo de TLE + comparación contra SGP4 real
# ────────────────────────────────────────────────────────────────
def _parsear_tle(line1, line2):
    """Extrae los elementos medios de un TLE de 2 líneas (formato NORAD)."""
    line2 = line2.rstrip("\n")
    i_deg = float(line2[8:16])
    raan_deg = float(line2[17:25])
    e_str = line2[26:33].strip()
    e = float("0." + e_str)
    argp_deg = float(line2[34:42])
    M_deg = float(line2[43:51])
    n_rev_dia = float(line2[52:63])
    return {
        "i_deg": i_deg, "raan_deg": raan_deg, "e": e,
        "argp_deg": argp_deg, "M_deg": M_deg, "n_rev_dia": n_rev_dia
    }


def comparar_tle(line1, line2, tol=1e-10, max_iter=50):
    """
    Compara la posición calculada con Newton-Raphson (modelo de dos cuerpos
    puro, a partir de los elementos medios del TLE) contra la posición real
    de SGP4 (librería `sgp4`) evaluada en el mismo instante (epoch del TLE).
    """
    from sgp4.api import Satrec, jday

    elementos = _parsear_tle(line1, line2)
    a_km = semieje_mayor_desde_movimiento_medio(elementos["n_rev_dia"])

    kepler_result = posicion_orbital(
        a_km=a_km, e=elementos["e"], i_deg=elementos["i_deg"],
        raan_deg=elementos["raan_deg"], argp_deg=elementos["argp_deg"],
        M_deg=elementos["M_deg"], tol=tol, max_iter=max_iter
    )
    pos_kepler = kepler_result["posicion_eci_km"]

    # SGP4 real, evaluado exactamente en el epoch del TLE
    satrec = Satrec.twoline2rv(line1, line2)
    e_err, pos_sgp4, vel_sgp4 = satrec.sgp4(satrec.jdsatepoch, satrec.jdsatepochF)
    if e_err != 0:
        raise ValueError(f"SGP4 devolvió código de error {e_err}")

    dx = pos_kepler["x"] - pos_sgp4[0]
    dy = pos_kepler["y"] - pos_sgp4[1]
    dz = pos_kepler["z"] - pos_sgp4[2]
    distancia_km = math.sqrt(dx**2 + dy**2 + dz**2)

    return {
        "elementos": elementos,
        "a_km": a_km,
        "kepler": kepler_result,
        "posicion_sgp4_km": {"x": pos_sgp4[0], "y": pos_sgp4[1], "z": pos_sgp4[2]},
        "diferencia_km": {"dx": dx, "dy": dy, "dz": dz},
        "distancia_total_km": distancia_km
    }


def trayectoria_tle(line1, line2, n_puntos=100):
    """
    Propaga ambos modelos (Kepler puro con Newton-Raphson, y SGP4 real) a lo
    largo de UN período orbital completo, muestreando n_puntos igualmente
    espaciados. Sirve para graficar ambas trayectorias alrededor de la Tierra.

    Simplificación del modelo Kepleriano: a, e, i, RAAN y arg. de perigeo se
    mantienen constantes durante la órbita (dos cuerpos puro); solo M avanza
    linealmente con el tiempo. SGP4 sí corrige estos elementos por
    perturbaciones (J2, arrastre, etc.), por eso las dos trayectorias se van
    separando ligeramente incluso dentro de una sola vuelta.
    """
    from sgp4.api import Satrec

    elementos = _parsear_tle(line1, line2)
    a_km = semieje_mayor_desde_movimiento_medio(elementos["n_rev_dia"])
    n_rad_min = elementos["n_rev_dia"] * 2 * math.pi / 1440.0
    periodo_min = 1440.0 / elementos["n_rev_dia"]  # una vuelta completa

    satrec = Satrec.twoline2rv(line1, line2)
    M0 = math.radians(elementos["M_deg"])

    puntos = []
    for k in range(n_puntos + 1):
        t_min = periodo_min * k / n_puntos

        # --- Kepler puro: M avanza linealmente, resto de elementos fijos ---
        M_t_deg = math.degrees(M0 + n_rad_min * t_min)
        kep = posicion_orbital(
            a_km=a_km, e=elementos["e"], i_deg=elementos["i_deg"],
            raan_deg=elementos["raan_deg"], argp_deg=elementos["argp_deg"],
            M_deg=M_t_deg
        )
        pk = kep["posicion_eci_km"]

        # --- SGP4 real, mismo instante ---
        e_err, pos_sgp4, _vel = satrec.sgp4(
            satrec.jdsatepoch, satrec.jdsatepochF + t_min / 1440.0
        )
        if e_err != 0:
            continue

        dx = pk["x"] - pos_sgp4[0]
        dy = pk["y"] - pos_sgp4[1]
        dz = pk["z"] - pos_sgp4[2]
        dist = math.sqrt(dx**2 + dy**2 + dz**2)

        puntos.append({
            "t_min": t_min,
            "kepler": pk,
            "sgp4": {"x": pos_sgp4[0], "y": pos_sgp4[1], "z": pos_sgp4[2]},
            "distancia_km": dist
        })

    return {
        "elementos": elementos,
        "a_km": a_km,
        "periodo_min": periodo_min,
        "puntos": puntos
    }
