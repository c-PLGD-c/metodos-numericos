let chartComparacion = null;

async function calcularComparacion() {
  const { A, b, x0 } = leerSistema();
  const tolerancia = document.getElementById("tolerancia").value;
  const maxiter = document.getElementById("maxiter").value;
  const criterio = document.getElementById("criterio").value;
  const contenedor = document.getElementById("resultados");

  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Calculando…</span></div>';

  try {
    const resp = await fetch("/api/comparar-sel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ A, b, x0, tolerancia, max_iter: maxiter, criterio })
    });
    const data = await resp.json();

    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }

    const rj = data.jacobi;
    const rg = data.gauss_seidel;

    const dominanteMsg = rj.dominante
      ? '<span style="color:var(--cyan)">✓ La matriz es estrictamente diagonal dominante — convergencia garantizada para ambos métodos.</span>'
      : '<span style="color:var(--danger)">⚠ La matriz NO es estrictamente diagonal dominante — la convergencia no está garantizada.</span>';

    const resumen = (nombre, r) => `
      <div class="panel" style="flex:1; min-width:220px;">
        <div class="panel-title">${nombre}</div>
        <p style="font-size:0.85rem; color:var(--text-dim); margin:0 0 8px;">
          ${r.convergio ? `Convergió en <strong style="color:var(--text)">${r.iteraciones.length}</strong> iteraciones` : "No convergió dentro del máximo de iteraciones"}
        </p>
        <p style="font-size:0.85rem;">Solución: [${r.solucion.map(fmtN).join(", ")}]</p>
      </div>`;

    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">Diagnóstico</div>
        <p style="font-size:0.85rem">${dominanteMsg}</p>
      </div>
      <div style="display:flex; gap:16px; flex-wrap:wrap;">
        ${resumen("Jacobi", rj)}
        ${resumen("Gauss-Seidel", rg)}
      </div>
      <div class="panel">
        <div class="panel-title">Convergencia: error máximo por iteración</div>
        <canvas id="grafica-comparacion" height="280"></canvas>
      </div>`;

    dibujarComparacion(rj.iteraciones, rg.iteraciones);
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}

function dibujarComparacion(iterJacobi, iterGS) {
  const canvas = document.getElementById("grafica-comparacion");
  if (chartComparacion) chartComparacion.destroy();

  chartComparacion = new Chart(canvas, {
    type: "line",
    data: {
      datasets: [
        {
          label: "Jacobi",
          data: iterJacobi.map(it => ({ x: it.r, y: it.error })),
          borderColor: "#00D9C0",
          backgroundColor: "transparent",
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.1
        },
        {
          label: "Gauss-Seidel",
          data: iterGS.map(it => ({ x: it.r, y: it.error })),
          borderColor: "#FFB000",
          backgroundColor: "transparent",
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        x: { type: "linear", title: { display: true, text: "Iteración (r)", color: "#8B93A3" }, grid: { color: "#2A3140" }, ticks: { color: "#8B93A3" } },
        y: { type: "logarithmic", title: { display: true, text: "Error máx. (escala log)", color: "#8B93A3" }, grid: { color: "#2A3140" }, ticks: { color: "#8B93A3" } }
      },
      plugins: {
        legend: { labels: { color: "#E8EAED", font: { family: "IBM Plex Mono" } } }
      }
    }
  });
}
