import { configuracionIndicadores, datosProductividad, etiquetasIndicadores } from "./JSONprod.js";

document.addEventListener('DOMContentLoaded', function () {
    // ... (definiciones de constantes para elementos del DOM como antes) ...
    const yearTabs = document.getElementById('yearTabs');
    const monthTabs = document.getElementById('monthTabs');
    const indicadorList = document.getElementById('indicadorList');
    const productividadChartContainer = d3.select("#productividadChartContainer");
    const chartContainer = d3.select("#productividadChart");

    const historicalChartMainContainer = d3.select("#historicalChartContainer");
    const historicalChartDiv = d3.select("#historicalChart");
    const historicalChartTitle = d3.select("#historicalChartTitle");
    const timeSlider = d3.select("#timeSlider"); // Es un objeto D3
    const sliderValueLabel = d3.select("#sliderValueLabel");
    const closeHistoricalChartButton = d3.select("#closeHistoricalChart");

    // NUEVOS BOTONES
    const prevButton = d3.select("#prevButton");
    const nextButton = d3.select("#nextButton");

    // ... (márgenes, ancho, alto, variables globales como antes) ...
    const margin = { top: 80, right: 140, bottom: 50, left: 200 };
    const width = 1000 - margin.left - margin.right;
    const height = 600 - margin.top - margin.bottom;

    const hMargin = { top: 50, right: 50, bottom: 70, left: 70 };
    const hWidth = 800 - hMargin.left - hMargin.right;
    const hHeight = 400 - hMargin.top - hMargin.bottom;

    let svg, xScale, yScale, tooltip;
    let selectedYear, selectedMonth, selectedIndicator = 0;

    let historicalSvg, xHistoricalScale, yHistoricalScale, historicalLine, slidingDot;
    let currentHistoricalData = [];
    const monthOrder = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];


    // --- INICIALIZACIÓN Y GRÁFICO PRINCIPAL (sin cambios significativos respecto al último JS) ---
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
            .style("font-family", "Montserrat, sans-serif")
            .style("font-size", "16px")
            .style("fill", "#2c3e50")
            .style("font-weight", "700");

        svg = svgEl.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        tooltip = d3.select("body").append("div")
            .attr("class", "chart-tooltip")
            .style("position", "absolute")
            .style("background", "rgba(44,62,80,0.95)")
            .style("color", "#fff")
            .style("padding", "10px 15px")
            .style("border-radius", "6px")
            .style("font-family", "Montserrat, sans-serif")
            .style("font-size", "13px")
            .style("pointer-events", "none")
            .style("opacity", 0)
            .style("z-index", 1000) 
            .style("box-shadow", "0 2px 5px rgba(0,0,0,0.2)");
    }

    function actualizarGrafico() {
        console.log("Actualizando gráfico principal. Año:", selectedYear, "Mes:", selectedMonth, "Indicador:", selectedIndicator);
        if (!selectedYear || !selectedMonth || !svg) { 
            console.warn("Año, mes no seleccionado o SVG no inicializado. Saliendo de actualizarGrafico.");
            if(svg) { 
                svg.selectAll("*").remove();
                svg.append("text")
                   .attr("x", width / 2)
                   .attr("y", height / 2)
                   .attr("text-anchor", "middle")
                   .style("font-family", "Montserrat, sans-serif")
                   .style("font-size", "16px")
                   .text("Seleccione año y mes para ver datos.");
            }
            return;
        }

        const año = selectedYear;
        const mes = selectedMonth;
        const idx = selectedIndicator;

        d3.select("#tituloGrafica")
            .text(etiquetasIndicadores[idx] || "Indicador de productividad");

        const datosOriginales = datosProductividad[año]?.[mes] || [];
        const datos = datosOriginales
            .map(d => ({ unidad: d.unidad, valor: (d.indicador && d.indicador[idx] !== undefined) ? d.indicador[idx] : 0 }))
            .filter(d => d.valor > 0) 
            .sort((a, b) => b.valor - a.valor);

        if (datos.length === 0) {
            svg.selectAll("*").remove();
            svg.append("text")
                .attr("x", width / 2)
                .attr("y", height / 2)
                .attr("text-anchor", "middle")
                .style("font-family", "Montserrat, sans-serif")
                .style("font-size", "16px")
                .text("No hay datos disponibles para esta selección.");
            return;
        }

        const config = configuracionIndicadores[año]?.[mes]?.[idx] || {};

        crearEscalas(datos);
        dibujarEjes(datos);
        dibujarUmbrales(config);
        dibujarBarras(datos, config, idx);
        dibujarEtiquetas(datos, config); 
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
            .domain([0, d3.max(datos, d => d.valor) * 1.1 || 10])
            .range([0, width])
            .nice();
    }

    function dibujarEjes(datos) {
        svg.selectAll(".x-axis").remove();
        svg.selectAll(".y-axis").remove();

        svg.append("g")
            .attr("class", "x-axis axis")
            .attr("transform", `translate(0,${height})`)
            .transition().duration(800)
            .call(d3.axisBottom(xScale).ticks(Math.min(10, width / 80)).tickSizeOuter(0)) 
            .selectAll("text")
                .style("font-family", "Montserrat, sans-serif")
                .style("font-size", "11px");

        svg.append("g")
            .attr("class", "y-axis axis")
            .call(d3.axisLeft(yScale).tickSize(0).tickPadding(10))
            .selectAll("text")
                .style("font-family", "Montserrat, sans-serif")
                .style("font-size", () => {
                    if (datos.length > 35) return "8px";
                    if (datos.length > 25) return "9px";
                    if (datos.length > 15) return "10px";
                    return "11px";
                })
                .call(truncarTexto, margin.left - 25);
    }

    function truncarTexto(selection, maxWidth) {
        selection.each(function() {
            const text = d3.select(this);
            let content = text.text();
            if (text.node().getComputedTextLength() <= maxWidth) return; 

            text.text(content + '...'); 
            while (text.node().getComputedTextLength() > maxWidth && content.length > 1) {
                content = content.slice(0, -1);
                text.text(content + '...');
            }
            if (content.length <=1 && text.node().getComputedTextLength() > maxWidth) {
                 text.text(content[0] + '...'); 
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
            .attr("y", d => yScale(d.unidad))
            .attr("height", yScale.bandwidth())
            .attr("width", 0)
            .style("cursor", "pointer")
            .on("mouseover", (event, d) => mostrarTooltip(event, d, idx, config)) 
            .on("mouseout", ocultarTooltip)
            .on("click", (event, d) => mostrarGraficoHistorico(d.unidad))
          .merge(bars)
            .transition().duration(800)
            .attr("y", d => yScale(d.unidad))
            .attr("height", yScale.bandwidth())
            .attr("width", d => xScale(Math.max(0, d.valor))) 
            .attr("fill", d => calcularColor(d.valor, config, idx));
    }

    function dibujarEtiquetas(datos, config) { 
        svg.selectAll(".label").remove();
        const numDecimales = config?.decimales ?? 1;

        svg.selectAll(".label")
            .data(datos)
            .join("text")
            .attr("class", "label")
            .attr("x", d => xScale(Math.max(0, d.valor)) + 5)
            .attr("y", d => yScale(d.unidad) + yScale.bandwidth() / 2)
            .attr("dy", "0.35em")
            .style("font-family", "Montserrat, sans-serif")
            .style("font-size", datos.length > 30 ? "9px" : "11px")
            .style("font-weight", "600")
            .style("fill", "#333")
            .text(d => d.valor.toFixed(numDecimales))
            .style("opacity", 0)
            .transition().duration(800).delay(200)
            .style("opacity", 1);
    }

    function calcularColor(valor, config, idx) {
        if (!config || !config.backgroundColors || config.umbralSuperior === undefined || config.umbralInferior === undefined) {
            return "#3498db";
        }
        if (idx === 0 && config.valorMinimoRojo !== undefined) {
            if (valor <= config.valorMinimoRojo || valor > config.umbralSuperior) return config.backgroundColors[0];
            if (valor > config.valorMinimoRojo && valor < config.umbralInferior) return config.backgroundColors[2];
            return config.backgroundColors[1];
        }
        if (valor > config.umbralSuperior) return config.backgroundColors[0];
        if (valor >= config.umbralInferior) return config.backgroundColors[1];
        return config.backgroundColors[2];
    }

    function dibujarUmbrales(config) {
        svg.selectAll(".umbral-superior, .umbral-inferior, .umbral-label").remove();
        if (!config) return;

        if (config.umbralSuperior != null && xScale(config.umbralSuperior) >= 0) {
            svg.append("line").attr("class", "umbral-superior").attr("x1", xScale(config.umbralSuperior)).attr("x2", xScale(config.umbralSuperior)).attr("y1", -10).attr("y2", height + 10).attr("stroke", config.colorSuperior || "#e74c3c").attr("stroke-width", 1.5).attr("stroke-dasharray", "4 3");
            svg.append("text").attr("class", "umbral-label").attr("x", xScale(config.umbralSuperior)).attr("y", -15).attr("text-anchor", "middle").style("font-family", "Montserrat, sans-serif").style("font-size", "10px").style("fill", config.colorSuperior || "#e74c3c").text(`Sup: ${config.umbralSuperior}`);
        }
        if (config.umbralInferior != null && xScale(config.umbralInferior) >= 0) {
            svg.append("line").attr("class", "umbral-inferior").attr("x1", xScale(config.umbralInferior)).attr("x2", xScale(config.umbralInferior)).attr("y1", -10).attr("y2", height + 10).attr("stroke", config.colorInferior || "#f39c12").attr("stroke-width", 1.5).attr("stroke-dasharray", "5 5");
            svg.append("text").attr("class", "umbral-label").attr("x", xScale(config.umbralInferior)).attr("y", -15).attr("text-anchor", "middle").style("font-family", "Montserrat, sans-serif").style("font-size", "10px").style("fill", config.colorInferior || "#f39c12").text(`Inf: ${config.umbralInferior}`);
        }
    }

    function dibujarLeyenda(config) {
        svg.selectAll(".leyenda-container").remove();
        if (!config || !config.backgroundColors || config.umbralSuperior === undefined || config.umbralInferior === undefined) return;

        const leyendaData = [
            { color: config.backgroundColors[0], text: `> ${config.umbralSuperior}` },
            { color: config.backgroundColors[1], text: `${config.umbralInferior} - ${config.umbralSuperior}` },
            { color: config.backgroundColors[2], text: `< ${config.umbralInferior}` }
        ];
        const legend = svg.append("g").attr("class", "leyenda-container").attr("transform", `translate(${width + 20}, 20)`);
        leyendaData.forEach((d, i) => {
            const item = legend.append("g").attr("transform", `translate(0, ${i * 25})`);
            item.append("rect").attr("width", 16).attr("height", 16).attr("fill", d.color).attr("rx", 3).attr("ry", 3).style("stroke", "#ccc").style("stroke-width", 0.5);
            item.append("text").attr("x", 22).attr("y", 12).style("font-family", "Montserrat, sans-serif").style("font-size", "11px").style("fill", "#2c3e50").text(d.text);
        });
    }

    function mostrarTooltip(event, d, idx, config) { 
        d3.select(event.currentTarget).transition().duration(150).style("opacity", 0.7);
        const numDecimales = config?.decimales ?? 1;
        tooltip.html(`
            <div style="font-weight:bold; margin-bottom:5px; border-bottom: 1px solid #555; padding-bottom:5px;">${d.unidad}</div>
            <div style="font-size:0.9em;">${etiquetasIndicadores[idx]}</div>
            Valor: <span style="font-weight:bold; font-size:1.1em;">${d.valor.toFixed(numDecimales)}</span>`)
        .style("left", `${event.pageX + 15}px`)
        .style("top", `${event.pageY - 20}px`)
        .transition().duration(150)
        .style("opacity", 0.95);
    }

    function ocultarTooltip(event) { 
        d3.select(event.currentTarget).transition().duration(150).style("opacity", 1);
        tooltip.transition().duration(150).style("opacity", 0);
    }

    function cargarAnos() {
        yearTabs.innerHTML = "";
        const years = Object.keys(datosProductividad).sort((a,b) => parseInt(b) - parseInt(a)); 
        if (years.length === 0) { console.error("No hay años en datosProductividad."); return; }

        years.forEach((año, i) => {
            const li = document.createElement("li");
            li.textContent = año;
            li.dataset.year = año;
            if (i === 0 && !selectedYear) { selectedYear = año; } 
            if (año === selectedYear) { li.classList.add("active"); }

            li.addEventListener("click", () => {
                yearTabs.querySelectorAll("li").forEach(x => x.classList.remove("active"));
                li.classList.add("active");
                selectedYear = año;
                selectedMonth = null; 
                cargarMeses();
            });
            yearTabs.appendChild(li);
        });
        if (!selectedYear) selectedYear = years[0]; 
        console.log("Años cargados. Año seleccionado inicial:", selectedYear);
        cargarMeses();
    }

    function cargarMeses() {
        monthTabs.innerHTML = "";
        if (!selectedYear || !datosProductividad[selectedYear]) {
            console.warn(`No hay datos para el año ${selectedYear} o el año no está seleccionado.`);
            selectedMonth = null; 
            cargarIndicadores(); 
            return;
        }

        const mesesObj = datosProductividad[selectedYear];
        const sortedMeses = Object.keys(mesesObj).sort((a, b) => monthOrder.indexOf(a) - monthOrder.indexOf(b));

        if (sortedMeses.length === 0) {
            console.warn(`No hay meses definidos para el año ${selectedYear}`);
            selectedMonth = null;
            cargarIndicadores();
            return;
        }
        
        if (!selectedMonth || !sortedMeses.includes(selectedMonth)) { 
             selectedMonth = sortedMeses[0];
        }

        sortedMeses.forEach((mes) => {
            const li = document.createElement("li");
            li.textContent = mes;
            li.dataset.mes = mes;
            if (mes === selectedMonth) { li.classList.add("active"); }
            li.addEventListener("click", () => {
                monthTabs.querySelectorAll("li").forEach(x => x.classList.remove("active"));
                li.classList.add("active");
                selectedMonth = mes;
                cargarIndicadores();
            });
            monthTabs.appendChild(li);
        });
        console.log("Meses cargados para", selectedYear, ". Mes seleccionado:", selectedMonth);
        cargarIndicadores();
    }

    function cargarIndicadores() {
        indicadorList.innerHTML = "";
        if (!selectedYear || !selectedMonth) {
            console.warn("No se pueden cargar indicadores sin año o mes seleccionado.");
             actualizarGrafico(); 
            return;
        }

        etiquetasIndicadores.forEach((texto, i) => {
            const li = document.createElement("li");
            li.textContent = texto;
            li.dataset.idx = i;
            if (i === selectedIndicator) { li.classList.add("active");}

            li.addEventListener("click", () => {
                indicadorList.querySelectorAll("li").forEach(x => x.classList.remove("active"));
                li.classList.add("active");
                selectedIndicator = i; 
                actualizarGrafico();
                if (historicalChartMainContainer.style("display") !== "none") {
                    cerrarGraficoHistorico(); 
                }
            });
            indicadorList.appendChild(li);
        });
        console.log("Indicadores cargados. Indicador seleccionado:", selectedIndicator);
        actualizarGrafico();
    }


    // --- FUNCIONES PARA GRÁFICO HISTÓRICO ---
    function getHistoricalData(unitName, indicatorIndex, allProdData) {
        const historicalValues = [];
        const availableYears = Object.keys(allProdData).sort((a,b) => parseInt(a) - parseInt(b));

        availableYears.forEach(year => {
            const monthsInYearData = allProdData[year];
            if (monthsInYearData) {
                monthOrder.forEach(month => { 
                    if (monthsInYearData[month]) {
                        const unitDataArray = monthsInYearData[month];
                        const unitDataObject = unitDataArray.find(u => u.unidad === unitName);
                        if (unitDataObject && unitDataObject.indicador && unitDataObject.indicador[indicatorIndex] !== undefined) {
                            historicalValues.push({
                                periodo: `${month.substring(0, 3)} ${year.slice(-2)}`, 
                                valor: unitDataObject.indicador[indicatorIndex],
                                originalIndex: historicalValues.length 
                            });
                        }
                    }
                });
            }
        });
        console.log("Datos históricos para", unitName, ":", historicalValues);
        return historicalValues;
    }

    function mostrarGraficoHistorico(unitName) {
        console.log(`Mostrando historial para ${unitName}, indicador idx: ${selectedIndicator}`);
        currentHistoricalData = getHistoricalData(unitName, selectedIndicator, datosProductividad);

        if (currentHistoricalData.length === 0) {
            alert(`No hay datos históricos disponibles para ${unitName} en el indicador "${etiquetasIndicadores[selectedIndicator]}".`);
            return;
        }

        productividadChartContainer.style("display", "none");
        historicalChartMainContainer.style("display", "block");
        historicalChartTitle.text(`Historial: ${etiquetasIndicadores[selectedIndicator]} - ${unitName}`);
        
        const maxSliderValue = currentHistoricalData.length > 0 ? currentHistoricalData.length - 1 : 0;
        timeSlider.node().min = 0; // Acceder al elemento DOM para setear min/max
        timeSlider.node().max = maxSliderValue;
        timeSlider.node().value = maxSliderValue; // Iniciar slider al final

        dibujarGraficoHistoricoD3(currentHistoricalData);
        actualizarPuntoDeslizanteYBotones(maxSliderValue); // Llamar a la nueva función
    }

    function dibujarGraficoHistoricoD3(hData) {
        historicalChartDiv.html('');
        if (hData.length === 0) {
            historicalChartDiv.append("p").text("No hay datos para graficar.").style("text-align", "center").style("padding-top", "50px");
            return;
        }

        historicalSvg = historicalChartDiv.append("svg")
            .attr("width", hWidth + hMargin.left + hMargin.right)
            .attr("height", hHeight + hMargin.top + hMargin.bottom)
            .append("g")
            .attr("transform", `translate(${hMargin.left},${hMargin.top})`);

        xHistoricalScale = d3.scalePoint()
            .domain(hData.map(d => d.periodo))
            .range([0, hWidth])
            .padding(0.5); // Ajustar padding si es necesario

        const yMin = d3.min(hData, d => d.valor);
        const yMax = d3.max(hData, d => d.valor);
        yHistoricalScale = d3.scaleLinear()
            .domain([(yMin !== undefined ? yMin * 0.9 : 0), (yMax !== undefined ? yMax * 1.1 : 10)])
            .range([hHeight, 0])
            .nice();

        historicalSvg.append("g")
            .attr("transform", `translate(0,${hHeight})`)
            .call(d3.axisBottom(xHistoricalScale).tickSizeOuter(0))
            .selectAll("text")
                .style("text-anchor", "end")
                .attr("dx", "-.8em").attr("dy", ".15em").attr("transform", "rotate(-45)")
                .style("font-size", hData.length > 15 ? "8px" : (hData.length > 10 ? "9px" : "10px"));

        historicalSvg.append("g").call(d3.axisLeft(yHistoricalScale));

        historicalLine = d3.line()
            .x(d => xHistoricalScale(d.periodo))
            .y(d => yHistoricalScale(d.valor))
            .defined(d => d.valor != null && !isNaN(d.valor))
            .curve(d3.curveMonotoneX);

        historicalSvg.append("path").datum(hData.filter(d => d.valor != null && !isNaN(d.valor)))
            .attr("fill", "none").attr("stroke", "#007bff").attr("stroke-width", 2.5).attr("d", historicalLine);

        historicalSvg.selectAll(".hist-data-point")
            .data(hData.filter(d => d.valor != null && !isNaN(d.valor)))
            .enter().append("circle").attr("class", "hist-data-point")
            .attr("cx", d => xHistoricalScale(d.periodo))
            .attr("cy", d => yHistoricalScale(d.valor))
            .attr("r", 3.5).attr("fill", "#007bff").attr("stroke", "#fff").attr("stroke-width", 1);

        slidingDot = historicalSvg.append("circle").attr("class", "sliding-dot")
            .attr("r", 6).attr("fill", "#e74c3c").attr("stroke", "#fff").attr("stroke-width", 2).style("opacity", 0);
    }

    // MODIFICADA: Actualiza punto, etiqueta del slider Y ESTADO DE BOTONES
    function actualizarPuntoDeslizanteYBotones(index) {
        if (!currentHistoricalData || currentHistoricalData.length === 0) {
            sliderValueLabel.text("N/A");
            if(slidingDot) slidingDot.style("opacity", 0);
            prevButton.attr("disabled", true); // Usar .attr para elementos D3 o .property para inputs DOM
            nextButton.attr("disabled", true);
            return;
        }

        // Validar índice
        index = Math.max(0, Math.min(index, currentHistoricalData.length - 1));
        timeSlider.node().value = index; // Sincronizar el valor del input range

        const dataPoint = currentHistoricalData[index];
        const numDecimales = configuracionIndicadores[selectedYear]?.[selectedMonth]?.[selectedIndicator]?.decimales ?? 1;

        if (dataPoint && dataPoint.valor !== null && !isNaN(dataPoint.valor)) {
            const cx = xHistoricalScale(dataPoint.periodo);
            const cy = yHistoricalScale(dataPoint.valor);
            if (cx !== undefined && cy !== undefined && !isNaN(cx) && !isNaN(cy)) {
                slidingDot.attr("cx", cx).attr("cy", cy).style("opacity", 1);
                sliderValueLabel.text(`${dataPoint.periodo}: ${dataPoint.valor.toFixed(numDecimales)}`);
            } else {
                slidingDot.style("opacity", 0);
                sliderValueLabel.text("Error pos.");
            }
        } else {
            slidingDot.style("opacity", 0);
            sliderValueLabel.text(dataPoint ? `${dataPoint.periodo}: N/D` : "N/A");
        }

        // Actualizar estado de los botones
        prevButton.attr("disabled", index === 0 ? true : null);
        nextButton.attr("disabled", index === currentHistoricalData.length - 1 ? true : null);
    }

    function cerrarGraficoHistorico() {
        historicalChartMainContainer.style("display", "none");
        productividadChartContainer.style("display", "block");
        historicalChartDiv.html('');
        currentHistoricalData = [];
    }

    // --- EVENT LISTENERS ---
    timeSlider.on("input", function() {
        actualizarPuntoDeslizanteYBotones(+this.value); // Llamar a la nueva función
    });

    closeHistoricalChartButton.on("click", cerrarGraficoHistorico);

    prevButton.on("click", function() {
        let currentIndex = +timeSlider.node().value;
        if (currentIndex > 0) {
            actualizarPuntoDeslizanteYBotones(currentIndex - 1);
        }
    });

    nextButton.on("click", function() {
        let currentIndex = +timeSlider.node().value;
        if (currentIndex < currentHistoricalData.length - 1) {
            actualizarPuntoDeslizanteYBotones(currentIndex + 1);
        }
    });

    // Inicialización
    initSVG();
    cargarAnos();
});