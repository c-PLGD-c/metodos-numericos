function fmt(n) {
  if (typeof n !== "number") return n;
  return n.toFixed(6);
}

async function calcular() {
  const funcion = document.getElementById("funcion").value;
  const x0 = document.getElementById("x0").value;
  const tolerancia = document.getElementById("tolerancia").value;
  const maxiter = document.getElementById("maxiter").value;
  const contenedor = document.getElementById("resultados");

  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Calculando…</span></div>';

  try {
    const resp = await fetch("/api/newton-modificado", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ funcion, x0, tolerancia, max_iter: maxiter })
    });
    const data = await resp.json();

    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }

    const r = data.resultado;
    let filas = "";
    r.iteraciones.forEach((it, idx) => {
      filas += `<tr>
        <td style="animation-delay:${idx * 0.05}s">${it.n}</td>
        <td style="animation-delay:${idx * 0.05}s">${fmt(it.xn)}</td>
        <td style="animation-delay:${idx * 0.05}s">${fmt(it.fxn)}</td>
        <td style="animation-delay:${idx * 0.05}s">${fmt(it.fp_x0)}</td>
        <td style="animation-delay:${idx * 0.05}s">${fmt(it.x_next)}</td>
        <td style="animation-delay:${idx * 0.05}s">${fmt(it.error)}</td>
      </tr>`;
    });

    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">Tabla de iteraciones</div>
        <div class="readout-wrap">
          <table class="readout">
            <thead>
              <tr><th>n</th><th>xₙ</th><th>f(xₙ)</th><th>f'(x₀)</th><th>xₙ₊₁</th><th>|error|</th></tr>
            </thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
        <div class="result-banner">
          <span>Raíz aproximada:</span>
          <span class="value">${fmt(r.raiz)}</span>
          <span style="color:var(--text-dim); font-size:0.8rem;">
            ${r.convergio ? "(convergió dentro de la tolerancia)" : "(alcanzó el máximo de iteraciones sin converger)"}
          </span>
        </div>
      </div>`;
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}
