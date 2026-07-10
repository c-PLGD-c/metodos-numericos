function generarGrilla() {
  const n = parseInt(document.getElementById("tamano").value);
  const grid = document.getElementById("matriz-grid");
  let html = '<div class="readout-wrap"><table class="readout" style="text-align:center">';

  html += "<thead><tr>";
  for (let j = 0; j < n; j++) html += `<th>a${j + 1}</th>`;
  html += `<th>b</th><th>x₀</th></tr></thead><tbody>`;

  for (let i = 0; i < n; i++) {
    html += "<tr>";
    for (let j = 0; j < n; j++) {
      const val = i === j ? "1" : "0";
      html += `<td><input type="number" step="any" class="cell-a" data-i="${i}" data-j="${j}" value="${val}" style="width:70px"></td>`;
    }
    html += `<td><input type="number" step="any" class="cell-b" data-i="${i}" value="0" style="width:70px"></td>`;
    html += `<td><input type="number" step="any" class="cell-x0" data-i="${i}" value="0" style="width:70px"></td>`;
    html += "</tr>";
  }
  html += "</tbody></table></div>";
  grid.innerHTML = html;
}

function leerSistema() {
  const n = parseInt(document.getElementById("tamano").value);
  const A = Array.from({ length: n }, () => Array(n).fill(0));
  const b = Array(n).fill(0);
  const x0 = Array(n).fill(0);

  document.querySelectorAll(".cell-a").forEach(inp => {
    A[parseInt(inp.dataset.i)][parseInt(inp.dataset.j)] = parseFloat(inp.value) || 0;
  });
  document.querySelectorAll(".cell-b").forEach(inp => {
    b[parseInt(inp.dataset.i)] = parseFloat(inp.value) || 0;
  });
  document.querySelectorAll(".cell-x0").forEach(inp => {
    x0[parseInt(inp.dataset.i)] = parseFloat(inp.value) || 0;
  });

  return { A, b, x0 };
}

function fmtN(n) {
  if (typeof n !== "number") return n;
  return n.toFixed(4);
}

async function calcularSEL(endpoint) {
  const { A, b, x0 } = leerSistema();
  const tolerancia = document.getElementById("tolerancia").value;
  const maxiter = document.getElementById("maxiter").value;
  const criterio = document.getElementById("criterio").value;
  const contenedor = document.getElementById("resultados");

  contenedor.innerHTML = '<div class="panel"><span style="color:var(--text-dim)">Calculando…</span></div>';

  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ A, b, x0, tolerancia, max_iter: maxiter, criterio })
    });
    const data = await resp.json();

    if (!data.ok) {
      contenedor.innerHTML = `<div class="error-banner">⚠ ${data.error}</div>`;
      return;
    }

    const r = data.resultado;
    const n = x0.length;

    let filas = "";
    r.iteraciones.forEach((it, idx) => {
      filas += `<tr>`;
      filas += `<td style="animation-delay:${idx * 0.04}s">${it.r}</td>`;
      it.x.forEach(v => {
        filas += `<td style="animation-delay:${idx * 0.04}s">${fmtN(v)}</td>`;
      });
      filas += `<td style="animation-delay:${idx * 0.04}s">${fmtN(it.error)}</td>`;
      filas += `</tr>`;
    });

    let headerCols = "";
    for (let i = 0; i < n; i++) headerCols += `<th>x${i + 1}</th>`;

    const dominanteMsg = r.dominante
      ? '<span style="color:var(--cyan)">✓ La matriz es estrictamente diagonal dominante — convergencia garantizada.</span>'
      : '<span style="color:var(--danger)">⚠ La matriz NO es estrictamente diagonal dominante — la convergencia no está garantizada.</span>';

    contenedor.innerHTML = `
      <div class="panel">
        <div class="panel-title">Diagnóstico</div>
        <p style="font-size:0.85rem">${dominanteMsg}</p>
      </div>
      <div class="panel">
        <div class="panel-title">Tabla de iteraciones</div>
        <div class="readout-wrap">
          <table class="readout">
            <thead><tr><th>r</th>${headerCols}<th>error máx.</th></tr></thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
        <div class="result-banner">
          <span>Solución aproximada:</span>
          <span class="value">[${r.solucion.map(fmtN).join(", ")}]</span>
          <span style="color:var(--text-dim); font-size:0.8rem;">
            ${r.convergio ? "(convergió dentro de la tolerancia)" : "(alcanzó el máximo de iteraciones sin converger)"}
          </span>
        </div>
      </div>`;
  } catch (e) {
    contenedor.innerHTML = `<div class="error-banner">⚠ Error de conexión con el servidor: ${e}</div>`;
  }
}
