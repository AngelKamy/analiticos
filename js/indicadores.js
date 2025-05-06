import { configuracionIndicadores, datosProductividad, etiquetasIndicadores } from "./JSONprod.js";

document.addEventListener('DOMContentLoaded', function () {
    const yearTabs = document.getElementById('yearTabs');
    const monthTabs = document.getElementById('monthTabs');
    const indicadorList = document.getElementById('indicadorList');
    const chartContainer = d3.select("#productividadChart");
    
    const margin = { top: 80, right: 140, bottom: 50, left: 200 };
    const width = 1000  - margin.left - margin.right;
    const height = 600 - margin.top - margin.bottom;
    
    let svg, xScale, yScale, tooltip;
    let selectedYear, selectedMonth, selectedIndicator = 0;

    function initSVG() {
        chartContainer.html('');
        const svgEl = chartContainer.append("svg")
            .attr("width", width + margin.left + margin.right)
            .attr("height", height + margin.top + margin.bottom)
            .style("background", "#fff")
            .style("border-radius", "10px")
            .style("box-shadow", "0 4px 8px rgba(0,0,0,0.1)");

        svgEl.append("text")
            .attr("id", "tituloGrafica")
            .attr("x", margin.left + width / 2)
            .attr("y", 30)
            .attr("text-anchor", "middle")
            .style("font-family", "Montserrat")
            .style("font-size", "16px")
            .style("fill", "#2c3e50")
            .style("font-weight", "700");

        svg = svgEl.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);
        
        tooltip = d3.select("body").append("div")
            .attr("class", "chart-tooltip")
            .style("position", "absolute")
            .style("background", "rgba(44,62,80,0.9)")
            .style("color", "#fff")
            .style("padding", "8px 12px")
            .style("border-radius", "6px")
            .style("font-family", "Montserrat")
            .style("font-size", "14px")
            .style("pointer-events", "none")
            .style("opacity", 0);
    }

    function actualizarGrafico() {
        if (!selectedYear || !selectedMonth) return;

        const año = selectedYear;
        const mes = selectedMonth;
        const idx = selectedIndicator;

        d3.select("#tituloGrafica")
            .text(etiquetasIndicadores[idx] || "Indicador de productividad");

        const datos = (datosProductividad[año]?.[mes] || [])
            .map(d => ({ unidad: d.unidad, valor: d.indicador[idx] || 0 }))
            .filter(d => d.valor > 0)
            .sort((a, b) => b.valor - a.valor);

        if (datos.length === 0) {
            svg.selectAll(".bar, .label, .x-axis, .y-axis, .umbral-superior, .umbral-inferior, .umbral-label, .leyenda-container").remove();
            return;
        }

        const config = configuracionIndicadores[año]?.[mes]?.[idx] || {};

        crearEscalas(datos);
        dibujarEjes(datos);
        dibujarUmbrales(config);
        dibujarBarras(datos, config, idx);
        dibujarEtiquetas(datos);
        dibujarLeyenda(config);
    }

    function crearEscalas(datos) {
        const padding = datos.length > 30 ? 0.05 : 
                       datos.length > 20 ? 0.1 : 
                       datos.length > 10 ? 0.15 : 0.2;

        yScale = d3.scaleBand()
            .domain(datos.map(d => d.unidad))
            .range([0, height])
            .padding(padding);

        xScale = d3.scaleLinear()
            .domain([0, d3.max(datos, d => d.valor) * 1.1])
            .range([0, width])
            .nice();
    }

    function dibujarEjes(datos) {
        svg.selectAll(".x-axis").data([null]).join(
            enter => enter.append("g")
                .attr("class", "x-axis")
                .attr("transform", `translate(0,${height})`),
            update => update
        )
        .transition().duration(800)
        .call(d3.axisBottom(xScale).ticks(6))
        .selectAll("text")
            .style("font-family", "Montserrat")
            .style("font-size", "12px");

        svg.selectAll(".y-axis").data([null]).join(
            enter => enter.append("g").attr("class", "y-axis"),
            update => update
        )
        .call(d3.axisLeft(yScale)
            .tickSize(0)
            .tickPadding(10))
        .selectAll("text")
            .style("font-family", "Montserrat")
            .style("font-size", () => {
                if (datos.length > 30) return "9px";
                if (datos.length > 20) return "10px";
                return "12px";
            })
            .call(truncarTexto, margin.left - 20);
    }

    function truncarTexto(selection, maxWidth) {
        selection.each(function() {
            const text = d3.select(this);
            const original = text.text();
            const fontSize = parseFloat(text.style("font-size"));
            const maxChars = Math.floor(maxWidth / (fontSize * 0.6));
            if (original.length > maxChars) {
                text.text(original.substring(0, maxChars - 3) + "...");
            }
        });
    }

    function dibujarBarras(datos, config, idx) {
        const bars = svg.selectAll(".bar").data(datos, d => d.unidad);

        bars.exit()
            .transition().duration(300)
            .attr("width", 0)
            .remove();

        bars.enter()
            .append("rect")
            .attr("class", "bar")
            .attr("x", 0)
            .attr("y", d => yScale(d.unidad) + yScale.bandwidth() * 0.1)
            .attr("height", yScale.bandwidth() * 0.8)
            .attr("width", 0)
            .attr("fill", d => calcularColor(d.valor, config, idx))
            .style("cursor", "pointer")
            .on("mouseover", mostrarTooltip)
            .on("mouseout", ocultarTooltip)
          .merge(bars)
            .transition().duration(800)
            .attr("y", d => yScale(d.unidad) + yScale.bandwidth() * 0.1)
            .attr("height", yScale.bandwidth() * 0.8)
            .attr("width", d => xScale(d.valor))
            .attr("fill", d => calcularColor(d.valor, config, idx));
    }

    function dibujarEtiquetas(datos) {
        svg.selectAll(".label").remove();

        svg.selectAll(".label")
            .data(datos)
            .join("text")
            .attr("class", "label")
            .attr("x", d => xScale(d.valor) + 8)
            .attr("y", d => yScale(d.unidad) + yScale.bandwidth() / 2)
            .attr("dy", "0.35em")
            .style("font-family", "Montserrat")
            .style("font-size", datos.length > 30 ? "10px" : "12px")
            .style("font-weight", "600")
            .style("fill", "#2c3e50")
            .text(d => d.valor.toFixed(1))
            .style("opacity", 0)
            .transition().duration(800)
            .style("opacity", 1);
    }

    function calcularColor(valor, config, idx) {
        if (!config?.backgroundColors) return "#e74c3c";
        if (idx === 0) {
            if (valor <= config.valorMinimoRojo || valor > config.umbralSuperior) {
                return config.backgroundColors[0];
            } else if (valor > config.valorMinimoRojo && valor < config.umbralInferior) {
                return config.backgroundColors[2];
            } else {
                return config.backgroundColors[1];
            }
        }
        if (valor > config.umbralSuperior) return config.backgroundColors[0];
        if (valor >= config.umbralInferior) return config.backgroundColors[1];
        return config.backgroundColors[2];
    }

    function dibujarUmbrales(config) {
        svg.selectAll(".umbral-superior, .umbral-inferior, .umbral-label").remove();

        if (config.umbralSuperior != null) {
            svg.append("line")
                .attr("class", "umbral-superior")
                .attr("x1", xScale(config.umbralSuperior))
                .attr("x2", xScale(config.umbralSuperior))
                .attr("y1", -10)
                .attr("y2", height + 10)
                .attr("stroke", config.colorSuperior)
                .attr("stroke-width", 2)
                .attr("stroke-dasharray", "4 2");

            svg.append("text")
                .attr("class", "umbral-label")
                .attr("x", xScale(config.umbralSuperior))
                .attr("y", -15)
                .attr("text-anchor", "middle")
                .style("font-family", "Montserrat")
                .style("font-size", "12px")
                .text(config.umbralSuperior);
        }

        if (config.umbralInferior != null) {
            svg.append("line")
                .attr("class", "umbral-inferior")
                .attr("x1", xScale(config.umbralInferior))
                .attr("x2", xScale(config.umbralInferior))
                .attr("y1", -10)
                .attr("y2", height + 10)
                .attr("stroke", config.colorInferior)
                .attr("stroke-width", 1.5)
                .attr("stroke-dasharray", "5 5");

            svg.append("text")
                .attr("class", "umbral-label")
                .attr("x", xScale(config.umbralInferior))
                .attr("y", -15)
                .attr("text-anchor", "middle")
                .style("font-family", "Montserrat")
                .style("font-size", "12px")
                .text(config.umbralInferior);
        }
    }

    function dibujarLeyenda(config) {
        svg.selectAll(".leyenda-container").remove();
        
        const leyendaData = [
            { color: config.backgroundColors[0], text: `> ${config.umbralSuperior}` },
            { color: config.backgroundColors[1], text: `${config.umbralInferior} - ${config.umbralSuperior}` },
            { color: config.backgroundColors[2], text: `< ${config.umbralInferior}` }
        ];

        const legend = svg.append("g")
            .attr("class", "leyenda-container")
            .attr("transform", `translate(${width + 30}, 20)`);

        leyendaData.forEach((d, i) => {
            legend.append("rect")
                .attr("x", 0)
                .attr("y", i * 28)
                .attr("width", 18)
                .attr("height", 18)
                .attr("fill", d.color)
                .attr("rx", 4)
                .attr("ry", 4)
                .style("stroke", "#ccc")
                .style("stroke-width", 1);

            legend.append("text")
                .attr("x", 25)
                .attr("y", i * 28 + 13)
                .style("font-family", "Montserrat")
                .style("font-size", "12px")
                .style("fill", "#2c3e50")
                .text(d.text);
        });
    }

    function mostrarTooltip(event, d) {
        d3.select(event.currentTarget)
            .transition().duration(200)
            .attr("opacity", 0.8);

        tooltip.html(`
            <strong>${d.unidad}</strong><br>
            ${etiquetasIndicadores[selectedIndicator]}<br>
            Valor: <span style="font-weight:600">${d.valor.toFixed(1)}</span>
        `)
        .style("left", `${event.pageX + 10}px`)
        .style("top", `${event.pageY - 25}px`)
        .transition().duration(200)
        .style("opacity", 0.9);
    }

    function ocultarTooltip(event) {
        d3.select(event.currentTarget)
            .transition().duration(200)
            .attr("opacity", 1);

        tooltip.transition().duration(200)
               .style("opacity", 0);
    }

    function cargarAnos() {
        yearTabs.innerHTML = "";
        Object.keys(datosProductividad).forEach((año, i) => {
            const li = document.createElement("li");
            li.textContent = año;
            li.dataset.year = año;
            if (i === 0) li.classList.add("active");
            li.addEventListener("click", () => {
                yearTabs.querySelectorAll("li").forEach(x => x.classList.remove("active"));
                li.classList.add("active");
                selectedYear = año;
                cargarMeses();
                cargarIndicadores();
                actualizarGrafico();
            });
            yearTabs.appendChild(li);
        });
        selectedYear = yearTabs.querySelector("li.active")?.dataset.year;
    }

    function cargarMeses() {
        monthTabs.innerHTML = "";
        const mesesObj = datosProductividad[selectedYear] || {};
        Object.keys(mesesObj).forEach((mes, i) => {
            const li = document.createElement("li");
            li.textContent = mes;
            li.dataset.mes = mes;
            if (i === 0) li.classList.add("active");
            li.addEventListener("click", () => {
                monthTabs.querySelectorAll("li").forEach(x => x.classList.remove("active"));
                li.classList.add("active");
                selectedMonth = mes;
                cargarIndicadores();
                actualizarGrafico();
            });
            monthTabs.appendChild(li);
        });
        selectedMonth = monthTabs.querySelector("li.active")?.dataset.mes;
    }

    function cargarIndicadores() {
        indicadorList.innerHTML = "";
        etiquetasIndicadores.forEach((texto, i) => {
            const li = document.createElement("li");
            li.textContent = texto;
            li.dataset.idx = i;
            if (i === 0) li.classList.add("active");
            li.addEventListener("click", () => {
                indicadorList.querySelectorAll("li").forEach(x => x.classList.remove("active"));
                li.classList.add("active");
                selectedIndicator = i;
                actualizarGrafico();
            });
            indicadorList.appendChild(li);
        });
        selectedIndicator = 0;
    }

    initSVG();
    cargarAnos();
    cargarMeses();
    cargarIndicadores();
    actualizarGrafico();
});
