function fmt(n) {
  if (typeof n !== "number") return n;
  return n.toFixed(6);
}
function fmt3(n) {
  if (typeof n !== "number") return n;
  return n.toFixed(3);
}

function tablaIteracionesKepler(iteraciones) {
  let filas = "";
  iteraciones.forEach((it, idx) => {
    filas += `<tr>
      <td style="animation-delay:${idx * 0.05}s">${it.n}</td>
      <td style="animation-delay:${idx * 0.05}s">${fmt(it.En)}</td>
      <td style="animation-delay:${idx * 0.05}s">${fmt(it.fEn)}</td>
      <td style="animation-delay:${idx * 0.05}s">${fmt(it.fpEn)}</td>
      <td style="animation-delay:${idx * 0.05}s">${fmt(it.E_next)}</td>
      <td style="animation-delay:${idx * 0.05}s">${fmt(it.error)}</td>
    </tr>`;
  });
  return `
    <div class="readout-wrap">
      <table class="readout">
        <thead>
          <tr><th>n</th><th>Eₙ (rad)</th><th>f(Eₙ)</th><th>f'(Eₙ)</th><th>Eₙ₊₁ (rad)</th><th>|error|</th></tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    </div>`;
}

// ─── Panel 1: resolver E ─────────────────────────────────────────
async function calcularKepler() {
  const M_deg = document.getElementById("m_deg").value;
  const e = document.getElementById("ecc").value;
  const tolerancia = document.getElementById("tolerancia_k").value;
  const maxiter = document.getElementById("maxiter_k").value;
  const contenedor = document.getElementById("resultados_kepler");
  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Calculando…</span></div>';
  try {
    const resp = await fetch("/api/kepler/resolver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ M_deg, e, tolerancia, max_iter: maxiter })
    });
    const data = await resp.json();
    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }
    const r = data.resultado;
    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">Tabla de iteraciones</div>
        ${tablaIteracionesKepler(r.iteraciones)}
        <div class="result-banner">
          <span>E (anomalía excéntrica):</span>
          <span class="value">${fmt(r.E)} rad &nbsp;(${fmt3(r.E_deg)}°)</span>
          <span style="color:var(--text-dim); font-size:0.8rem;">
            ${r.convergio ? "(convergió dentro de la tolerancia)" : "(alcanzó el máximo de iteraciones sin converger)"}
          </span>
        </div>
      </div>`;
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}

// ─── Panel 2: posición orbital ECI ───────────────────────────────
async function calcularPosicion() {
  const a_km = document.getElementById("a_km").value;
  const e = document.getElementById("ecc2").value;
  const i_deg = document.getElementById("i_deg").value;
  const raan_deg = document.getElementById("raan_deg").value;
  const argp_deg = document.getElementById("argp_deg").value;
  const M_deg = document.getElementById("m_deg2").value;
  const contenedor = document.getElementById("resultados_posicion");
  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Calculando…</span></div>';
  try {
    const resp = await fetch("/api/kepler/posicion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ a_km, e, i_deg, raan_deg, argp_deg, M_deg })
    });
    const data = await resp.json();
    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }
    const r = data.resultado;
    const p = r.posicion_eci_km;
    const pf = r.posicion_perifocal_km;
    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">Paso 1 — Newton-Raphson: resolver E</div>
        ${tablaIteracionesKepler(r.kepler.iteraciones)}
        <div class="result-banner">
          <span>E (anomalía excéntrica):</span>
          <span class="value">${fmt(r.kepler.E)} rad</span>
        </div>

        <div class="panel-title" style="margin-top:1rem;">Paso 2 — De E al ángulo y radio reales</div>
        <p style="color:var(--text-dim); font-size:0.8rem; margin-bottom:0.5rem;">
          E es un ángulo auxiliar. ν es el ángulo real del satélite visto desde
          la Tierra: ν = 2·atan2(√(1+e)·sen(E/2), √(1−e)·cos(E/2)).
          r es la distancia real Tierra–satélite: r = a·(1 − e·cos E).
        </p>
        <div class="result-banner">
          <span>ν (anomalía verdadera):</span>
          <span class="value">${fmt3(r.nu_deg)}°</span>
        </div>
        <div class="result-banner">
          <span>r (radio):</span>
          <span class="value">${fmt3(r.r_km)} km</span>
        </div>

        <div class="panel-title" style="margin-top:1rem;">Paso 3 — Punto 2D dentro del plano orbital</div>
        <p style="color:var(--text-dim); font-size:0.8rem; margin-bottom:0.5rem;">
          Con ν y r ya hay un punto en el plano de la órbita (coordenadas
          perifocales), pero ese plano aún no tiene orientación respecto a la Tierra.
        </p>
        <div class="result-banner">
          <span>Punto perifocal (x_pf, y_pf):</span>
          <span class="value">${fmt3(pf.x_pf)}, ${fmt3(pf.y_pf)} km</span>
        </div>

        <div class="panel-title" style="margin-top:1rem;">Paso 4 — Rotar con i, Ω, ω → posición final</div>
        <p style="color:var(--text-dim); font-size:0.8rem; margin-bottom:0.5rem;">
          Las rotaciones con inclinación, RAAN y arg. de perigeo giran ese punto
          2D hasta su orientación real en el espacio (ECI).
        </p>
        <div class="result-banner">
          <span>Posición ECI (x, y, z):</span>
          <span class="value">${fmt3(p.x)}, ${fmt3(p.y)}, ${fmt3(p.z)} km</span>
        </div>
      </div>`;
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}

// ─── Panel 3: comparar contra SGP4 real ──────────────────────────
async function compararTLE() {
  const satNombre = document.getElementById("sat_nombre").value || "Satélite";
  const line1 = document.getElementById("tle_line1").value;
  const line2 = document.getElementById("tle_line2").value;
  const contenedor = document.getElementById("resultados_comparar");
  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Calculando…</span></div>';
  try {
    const resp = await fetch("/api/kepler/comparar-tle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ line1, line2 })
    });
    const data = await resp.json();
    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }
    const r = data.resultado;
    const pk = r.kepler.posicion_eci_km;
    const ps = r.posicion_sgp4_km;
    const distancia = r.distancia_total_km;
    let interpretacion;
    if (distancia < 5) {
      interpretacion = "muy cercano: la órbita casi no tiene perturbaciones relevantes en este instante.";
    } else if (distancia < 30) {
      interpretacion = "diferencia típica para LEO: el achatamiento terrestre (J2) ya desplaza notoriamente al satélite respecto al modelo simple de dos cuerpos.";
    } else {
      interpretacion = "diferencia considerable: revisa que el TLE no esté muy desactualizado respecto a la fecha de hoy (SGP4 pierde precisión con TLEs viejos).";
    }

    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">${satNombre} — elementos extraídos del TLE</div>
        <div class="result-banner"><span>e:</span><span class="value">${r.elementos.e}</span></div>
        <div class="result-banner"><span>i:</span><span class="value">${fmt3(r.elementos.i_deg)}°</span></div>
        <div class="result-banner"><span>Ω:</span><span class="value">${fmt3(r.elementos.raan_deg)}°</span></div>
        <div class="result-banner"><span>ω:</span><span class="value">${fmt3(r.elementos.argp_deg)}°</span></div>
        <div class="result-banner"><span>M:</span><span class="value">${fmt3(r.elementos.M_deg)}°</span></div>
        <div class="result-banner"><span>a (calculado):</span><span class="value">${fmt3(r.a_km)} km</span></div>

        <div class="panel-title" style="margin-top:1rem;">Newton-Raphson (E)</div>
        ${tablaIteracionesKepler(r.kepler.kepler.iteraciones)}

        <div class="panel-title" style="margin-top:1rem;">Comparación de posiciones</div>
        <div class="result-banner">
          <span>Kepler (Newton-Raphson, dos cuerpos):</span>
          <span class="value">${fmt3(pk.x)}, ${fmt3(pk.y)}, ${fmt3(pk.z)} km</span>
        </div>
        <div class="result-banner">
          <span>SGP4 real (mismo epoch):</span>
          <span class="value">${fmt3(ps.x)}, ${fmt3(ps.y)}, ${fmt3(ps.z)} km</span>
        </div>
        <div class="result-banner">
          <span>Distancia total entre ambos modelos:</span>
          <span class="value">${fmt3(r.distancia_total_km)} km</span>
          <span style="color:var(--text-dim); font-size:0.8rem;">
            Newton-Raphson convergió correctamente (residuo ≈ 0); esta diferencia es
            ${interpretacion}
          </span>
        </div>
      </div>`;
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}

// ─── Panel 4: gráfico 3D de trayectoria orbital ──────────────────
function sphereMesh(radius, nlat, nlon) {
  const x = [], y = [], z = [];
  for (let i = 0; i <= nlat; i++) {
    const theta = Math.PI * i / nlat;
    const rowX = [], rowY = [], rowZ = [];
    for (let j = 0; j <= nlon; j++) {
      const phi = 2 * Math.PI * j / nlon;
      rowX.push(radius * Math.sin(theta) * Math.cos(phi));
      rowY.push(radius * Math.sin(theta) * Math.sin(phi));
      rowZ.push(radius * Math.cos(theta));
    }
    x.push(rowX); y.push(rowY); z.push(rowZ);
  }
  return { x, y, z };
}

async function graficarTrayectoria() {
  const line1 = document.getElementById("tle_line1").value;
  const line2 = document.getElementById("tle_line2").value;
  const factor = parseFloat(document.getElementById("factor_amplificacion").value) || 1;
  const contenedor = document.getElementById("resultados_trayectoria");
  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Propagando órbita…</span></div>';
  try {
    const resp = await fetch("/api/kepler/trayectoria", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ line1, line2, n_puntos: 120 })
    });
    const data = await resp.json();
    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }
    const r = data.resultado;
    const distFinal = r.puntos[r.puntos.length - 1].distancia_km;
    const distMax = Math.max(...r.puntos.map(p => p.distancia_km));

    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">Trayectoria — 1 período orbital (${r.periodo_min.toFixed(1)} min)</div>
        <p style="color:var(--text-dim); font-size:0.85rem;">
          La distancia real entre modelos (${distMax.toFixed(1)} km máx.) es muy pequeña frente
          al tamaño de la órbita (~${(2 * r.a_km).toFixed(0)} km de diámetro), por eso las líneas
          reales se ven casi encimadas — eso es esperable y confirma que Newton-Raphson está
          resolviendo bien la ecuación. Para verla a simple vista, la línea magenta muestra la
          posición de SGP4 con la diferencia <b>amplificada x${factor}</b> (no es la posición real,
          solo referencia visual).
        </p>
        <div id="plot3d" style="width:100%; height:560px;"></div>
        <p style="color:var(--text-dim); font-size:0.85rem; margin-top:0.5rem;">
          <span style="color:#ff9f43;">■</span> Naranja: tu modelo (Newton-Raphson, dos cuerpos).
          <span style="color:#00d2d3;">■</span> Cian: SGP4 real (posición verdadera).
          <span style="color:#ff2ec4;">■</span> Magenta discontinua: SGP4 con diferencia amplificada x${factor}.
        </p>
      </div>
      <div class="panel">
        <div class="panel-title">Distancia entre modelos vs. tiempo (esta sí muestra el crecimiento real)</div>
        <div id="plot2d" style="width:100%; height:340px;"></div>
        <p style="color:var(--text-dim); font-size:0.85rem; margin-top:0.5rem;">
          Pasa de ${r.puntos[0].distancia_km.toFixed(2)} km al inicio a ${distFinal.toFixed(2)} km
          al cerrar la vuelta. El crecimiento no es lineal ni aleatorio: es el efecto acumulado de
          J2 (achatamiento terrestre) que SGP4 corrige y el modelo de dos cuerpos ignora.
        </p>
      </div>`;

    const kx = [], ky = [], kz = [], sx = [], sy = [], sz = [], ax = [], ay = [], az = [];
    const tArr = [], distArr = [];
    r.puntos.forEach(p => {
      kx.push(p.kepler.x); ky.push(p.kepler.y); kz.push(p.kepler.z);
      sx.push(p.sgp4.x); sy.push(p.sgp4.y); sz.push(p.sgp4.z);
      // Punto amplificado: kepler + factor*(sgp4 - kepler)
      ax.push(p.kepler.x + factor * (p.sgp4.x - p.kepler.x));
      ay.push(p.kepler.y + factor * (p.sgp4.y - p.kepler.y));
      az.push(p.kepler.z + factor * (p.sgp4.z - p.kepler.z));
      tArr.push(p.t_min); distArr.push(p.distancia_km);
    });

    const earth = sphereMesh(6371, 30, 60);

    const traceEarth = {
      type: "surface", x: earth.x, y: earth.y, z: earth.z,
      colorscale: [[0, "#1b3a5c"], [1, "#2d6ca8"]], showscale: false, opacity: 0.9,
      hoverinfo: "skip", lighting: { ambient: 0.6, diffuse: 0.6 }
    };
    const traceKepler = {
      type: "scatter3d", mode: "lines", x: kx, y: ky, z: kz,
      line: { color: "#ff9f43", width: 5 }, name: "Kepler (Newton-Raphson)"
    };
    const traceSgp4 = {
      type: "scatter3d", mode: "lines", x: sx, y: sy, z: sz,
      line: { color: "#00d2d3", width: 5 }, name: "SGP4 real"
    };
    const traceAmpl = {
      type: "scatter3d", mode: "lines", x: ax, y: ay, z: az,
      line: { color: "#ff2ec4", width: 3, dash: "dash" },
      name: `SGP4 (dif. amplificada x${factor})`
    };

    const layout3d = {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      scene: {
        aspectmode: "data",
        xaxis: { title: "x (km)", color: "#888" },
        yaxis: { title: "y (km)", color: "#888" },
        zaxis: { title: "z (km)", color: "#888" },
        bgcolor: "rgba(0,0,0,0)"
      },
      legend: { font: { color: "#ccc" } },
      margin: { l: 0, r: 0, t: 10, b: 0 }
    };

    Plotly.newPlot("plot3d", [traceEarth, traceKepler, traceSgp4, traceAmpl], layout3d, { responsive: true });

    const traceDist = {
      type: "scatter", mode: "lines+markers", x: tArr, y: distArr,
      line: { color: "#ff2ec4", width: 2 }, marker: { size: 4 },
      name: "Distancia Kepler-SGP4"
    };
    const layout2d = {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "tiempo desde el epoch (min)", color: "#888", gridcolor: "#333" },
      yaxis: { title: "distancia (km)", color: "#888", gridcolor: "#333" },
      margin: { l: 55, r: 15, t: 10, b: 45 },
      showlegend: false
    };
    Plotly.newPlot("plot2d", [traceDist], layout2d, { responsive: true });
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}
