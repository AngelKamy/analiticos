// js/canales_endemicos.js

import { JSONende, mapeosSemanasPorAno } from './JSONende.js'; 

//DEBUG: Verificar que mapeosSemanasPorAno se importa correctamente
console.log("MAPEOWEBS IMPORTADO INICIALMENTE:", mapeosSemanasPorAno);


document.addEventListener('DOMContentLoaded', function () {
    const diseaseTabsContainer = document.getElementById('diseaseTabs');
    const yearTabsContainer = document.getElementById('yearTabsEndemicos');
    const chartTypeSelectorVertical = document.getElementById('chartTypeSelectorVertical');
    const chartDescriptionArea = document.getElementById('chartDescriptionArea');
    const yearTabsNav = document.getElementById('yearTabsNav'); 

    const chartTitleElement = document.getElementById('chartTitleEndemicos');
    const chartSubtitleElement = document.getElementById('chartSubtitleEndemicos');
    const chartContainer = d3.select("#graficoCanalesEndemicos");
    const tooltipElement = d3.select("#tooltipCanales");

    let selectedDiseaseKey = null;
    let selectedYearForChannel = null; 
    let selectedChartType = 'canalSemanal'; 

    const margin = { top: 40, right: 30, bottom: 70, left: 50 };
    let svgWidth, svgHeight, width, height;

    const chartDescriptions = {
        canalSemanal: "Muestra el comportamiento de los casos semanales del año seleccionado en comparación con el canal endémico histórico (Q1, Mediana, Q3) construido con los 7 años previos.",
        canalMensual: "Similar al canal semanal, pero con datos agregados y calculados mensualmente. Permite observar tendencias a mediano plazo.",
        incidenciaSemanal: "Presenta el número de casos reportados cada semana para el año seleccionado, permitiendo identificar picos y valles de incidencia.",
        incidenciaMensual: "Muestra el total de casos reportados cada mes para el año seleccionado, útil para una visión general de la carga de enfermedad mensual.",
        tendenciaAnual: "Gráfico de barras que compara el total de casos anuales para la enfermedad seleccionada a lo largo de todos los años con datos disponibles."
    };

    function setChartDimensions() {
        const containerNode = chartContainer.node();
        if (!containerNode) { console.error("El contenedor del gráfico no se encontró."); return false; }
        const containerRect = containerNode.getBoundingClientRect();
        const containerWidth = containerRect.width > 0 ? containerRect.width : 600;
        svgWidth = containerWidth; 
        svgHeight = 450; 
        width = svgWidth - margin.left - margin.right;
        height = svgHeight - margin.top - margin.bottom;
        if (width < 100 || height < 100) {
            svgWidth = Math.max(svgWidth, margin.left + margin.right + 100);
            width = svgWidth - margin.left - margin.right;
            svgHeight = Math.max(svgHeight, margin.top + margin.bottom + 100);
            height = svgHeight - margin.top - margin.bottom;
        }
        return true;
    }

    function init() {
        if (!setChartDimensions()) return;
        populateDiseaseTabs();
        chartTypeSelectorVertical.querySelectorAll('ul li').forEach(item => {
            item.addEventListener('click', function() {
                chartTypeSelectorVertical.querySelector('.active')?.classList.remove('active');
                this.classList.add('active');
                selectedChartType = this.dataset.charttype;
                updateChartDescription();
                yearTabsNav.style.display = selectedChartType === 'tendenciaAnual' ? 'none' : 'flex';
                populateYearTabs(); 
            });
        });
        window.addEventListener('resize', () => { if (setChartDimensions()) drawChart(); });
        updateChartDescription(); 
    }

    function updateChartDescription() {
        chartDescriptionArea.textContent = chartDescriptions[selectedChartType] || "Seleccione un tipo de gráfica para ver su descripción.";
    }

    function populateDiseaseTabs() {
        diseaseTabsContainer.innerHTML = '';
        const diseaseKeys = Object.keys(JSONende);
        if (diseaseKeys.length === 0) { chartContainer.html("<p>No hay enfermedades configuradas en JSONende.js</p>"); return; }
        selectedDiseaseKey = diseaseKeys[0]; 
        diseaseKeys.forEach(key => {
            const li = document.createElement('li');
            li.textContent = JSONende[key]?.nombreDisplay || key; // Añadido optional chaining
            li.dataset.disease = key;
            if (key === selectedDiseaseKey) li.classList.add('active');
            li.addEventListener('click', function() {
                diseaseTabsContainer.querySelector('.active')?.classList.remove('active');
                this.classList.add('active');
                selectedDiseaseKey = this.dataset.disease;
                populateYearTabs(); 
            });
            diseaseTabsContainer.appendChild(li);
        });
        populateYearTabs(); 
    }

    function populateYearTabs() {
        yearTabsContainer.innerHTML = '';
        chartContainer.select("svg").remove(); 
        chartContainer.select("p.no-data-message").remove();

        if (!selectedDiseaseKey || !JSONende[selectedDiseaseKey] || !JSONende[selectedDiseaseKey].datosSemanales) {
            chartContainer.append("p").attr("class", "no-data-message").text("Datos semanales no disponibles para la enfermedad seleccionada.");
            return;
        }
        const allYearsWithData = Object.keys(JSONende[selectedDiseaseKey].datosSemanales).map(y => parseInt(y)).sort((a, b) => a - b); 
        let yearsToDisplay = [...allYearsWithData].sort((a,b) => b - a); 

        if (selectedChartType === 'canalSemanal' || selectedChartType === 'canalMensual') {
            const validYearsForChannel = [];
            for (let i = allYearsWithData.length - 1; i >= 0; i--) {
                const currentYearToTest = allYearsWithData[i];
                let countPreviousYears = 0;
                for (let j = 1; j <= 7; j++) { 
                    if (JSONende[selectedDiseaseKey].datosSemanales[(currentYearToTest - j).toString()]) {
                        countPreviousYears++;
                    } else { break; }
                }
                if (countPreviousYears === 7) validYearsForChannel.push(currentYearToTest);
            }
            yearsToDisplay = validYearsForChannel.sort((a,b) => b - a);
        }

        if (yearsToDisplay.length === 0) {
            let msg = `No hay años disponibles para <span class="math-inline">\{JSONende\[selectedDiseaseKey\]?\.nombreDisplay \|\| selectedDiseaseKey\} y tipo de gráfico \(</span>{selectedChartType}).`;
            if (selectedChartType === 'canalSemanal' || selectedChartType === 'canalMensual') {
                msg = `No hay años con suficientes datos históricos (7 años previos) para generar canales para ${JSONende[selectedDiseaseKey]?.nombreDisplay || selectedDiseaseKey}.`;
            }
            chartContainer.append("p").attr("class", "no-data-message").text(msg);
            selectedYearForChannel = null; 
            chartTitleElement.textContent = JSONende[selectedDiseaseKey]?.nombreDisplay || "Canal Endémico"; 
            chartSubtitleElement.textContent = "Datos insuficientes o no aplicable";
            return;
        }
        
        if (!selectedYearForChannel || !yearsToDisplay.map(y => y.toString()).includes(selectedYearForChannel)) {
            selectedYearForChannel = yearsToDisplay[0].toString(); 
        }

        yearsToDisplay.forEach(year => {
            const li = document.createElement('li');
            li.textContent = year; li.dataset.year = year.toString();
            if (year.toString() === selectedYearForChannel) li.classList.add('active');
            li.addEventListener('click', function() {
                yearTabsContainer.querySelector('.active')?.classList.remove('active'); this.classList.add('active');
                selectedYearForChannel = this.dataset.year;
                drawChart();
            });
            yearTabsContainer.appendChild(li);
        });
        drawChart(); 
    }
    
    function aggregateWeeklyToMonthly(weeklyDataForYear, yearString) {
        // console.log(`[aggregateWeeklyToMonthly] Agregando para año: ${yearString}`);
        const weekToMonthMap = mapeosSemanasPorAno[yearString]; 
        if (!weekToMonthMap) {
            console.error(`[aggregateWeeklyToMonthly] MAPEO SEMANA-MES NO ENCONTRADO para el año ${yearString}. Asegúrese de que esté definido en JSONende.js -> mapeosSemanasPorAno.`);
            return null; 
        }
        if (!weeklyDataForYear || (weeklyDataForYear.length !== 53 && weeklyDataForYear.length !== 52)) { // Aceptar 52 o 53 semanas
            console.error(`[aggregateWeeklyToMonthly] Datos semanales incompletos o con longitud no esperada para agregar en el año ${yearString}. Se esperaban 52 o 53 semanas, se recibieron ${weeklyDataForYear?.length}.`);
            return null;
        }
        const monthlyCases = Array(12).fill(0);
        for (let weekIndex = 0; weekIndex < weeklyDataForYear.length; weekIndex++) { // Iterar sobre la longitud real de los datos
            const casesInWeek = weeklyDataForYear[weekIndex];
            if (casesInWeek !== null && typeof casesInWeek === 'number' && !isNaN(casesInWeek)) {
                const epidemiologicalWeek = weekIndex + 1; 
                const month = weekToMonthMap[epidemiologicalWeek];
                if (month >= 1 && month <= 12) {
                    monthlyCases[month - 1] += casesInWeek; 
                } else if (month === undefined && epidemiologicalWeek === 53 && !weekToMonthMap[53]) {
                    // Si es la semana 53 y no está explícitamente en el mapa, podría asignarse a diciembre
                    // Esto es una heurística si el mapa no es exhaustivo para 53 semanas.
                    // console.warn(`[aggregateWeeklyToMonthly] Semana 53 no mapeada para ${yearString}, asignando a Diciembre si tiene casos.`);
                    // monthlyCases[11] += casesInWeek;
                }
            }
        }
        // console.log(`[aggregateWeeklyToMonthly] Casos mensuales calculados para ${yearString}:`, monthlyCases);
        return monthlyCases; 
    }

    function processDataForChart() {
        if (!selectedDiseaseKey || !JSONende[selectedDiseaseKey]) { console.error("ProcessData: No disease key or data in JSONende"); return null; }
        if ((selectedChartType !== 'tendenciaAnual') && !selectedYearForChannel) { console.warn("ProcessData: No year selected for non-annual chart"); return null; }

        const disease = JSONende[selectedDiseaseKey];
        if (!disease.datosSemanales) { console.error("ProcessData: No datosSemanales for selected disease"); return null; } 

        const allWeeklyData = disease.datosSemanales;
        const allYearsAvailableNum = Object.keys(allWeeklyData).map(y => parseInt(y)).sort((a, b) => a - b);
        const currentDisplayYear = parseInt(selectedYearForChannel);

        let dataPackage = {
            diseaseName: disease.nombreDisplay,
            year: selectedYearForChannel, 
            type: selectedChartType,
            numPeriods: 0, current: [], q1: [], median: [], q3: [], annualTotals: [] 
        };

        if (selectedChartType === 'canalSemanal' || selectedChartType === 'incidenciaSemanal') {
            if (isNaN(currentDisplayYear)) {console.warn("ProcessData: currentDisplayYear is NaN for weekly types"); return null;}
            dataPackage.numPeriods = 53;
            const currentCasesRaw = allWeeklyData[currentDisplayYear.toString()] || Array(dataPackage.numPeriods).fill(null);
            let lastValidIndex = currentCasesRaw.length - 1;
            while(lastValidIndex >= 0 && currentCasesRaw[lastValidIndex] === null) { lastValidIndex--; }
            dataPackage.current = currentCasesRaw.slice(0, lastValidIndex + 1);
        }
        
        if (selectedChartType === 'canalMensual' || selectedChartType === 'incidenciaMensual') {
            if (isNaN(currentDisplayYear)) {console.warn("ProcessData: currentDisplayYear is NaN for monthly types"); return null;}
            dataPackage.numPeriods = 12;
            const weeklyDataForCurrentYear = allWeeklyData[currentDisplayYear.toString()];
            if (!weeklyDataForCurrentYear) {console.warn("ProcessData: No weekly data for current year (monthly)"); return null;} 
            
            const monthlyCasesCurrent = aggregateWeeklyToMonthly(weeklyDataForCurrentYear, currentDisplayYear.toString());
            if (!monthlyCasesCurrent) {
                console.error("ProcessData: Aggregation to monthly failed for current year in processDataForChart.");
                return null;
            }
            let lastValidIndex = monthlyCasesCurrent.length - 1;
            while(lastValidIndex >= 0 && monthlyCasesCurrent[lastValidIndex] === null) { lastValidIndex--; }
            dataPackage.current = monthlyCasesCurrent.slice(0, lastValidIndex + 1);
            // Asegurarse de que si todos los meses son 0, se muestre al menos el primer mes
            if (dataPackage.current.length === 0 && monthlyCasesCurrent.length > 0 && monthlyCasesCurrent.every(m => m === 0)){
                 dataPackage.current = monthlyCasesCurrent.slice(); // Mostrar todos los meses con 0
            }
        }

        if (selectedChartType === 'canalSemanal' || selectedChartType === 'canalMensual') {
            if (isNaN(currentDisplayYear)) {console.warn("ProcessData: currentDisplayYear is NaN for channel calc"); return null;}
            const currentDisplayYearIndex = allYearsAvailableNum.indexOf(currentDisplayYear);
            if (currentDisplayYearIndex === -1) {console.warn("ProcessData: currentDisplayYearIndex not found for channel calc"); return null;}
            const historicalYearsForCalc = allYearsAvailableNum.slice(Math.max(0, currentDisplayYearIndex - 7), currentDisplayYearIndex);
            
            if (historicalYearsForCalc.length === 0 ) {
                console.warn("ProcessData: No historical years available for channel calculation.");
                return null; 
            }
            
            let periodDataForChannel;
            if (selectedChartType === 'canalSemanal') {
                periodDataForChannel = historicalYearsForCalc.map(year => allWeeklyData[year.toString()]);
            } else { // canalMensual
                periodDataForChannel = historicalYearsForCalc.map(year => {
                    const weeklyD = allWeeklyData[year.toString()];
                    return weeklyD ? aggregateWeeklyToMonthly(weeklyD, year.toString()) : null;
                }).filter(d => d !== null); 
                if(periodDataForChannel.length < historicalYearsForCalc.length){
                    console.error("ProcessData: Aggregation failed for some historical years (monthly channel).");
                    return null; 
                }
            }
            if (periodDataForChannel.some(arr => !arr || arr.length !== dataPackage.numPeriods)) {
                console.error("ProcessData: Inconsistent period data length for channel calculation after aggregation/mapping.");
                return null;
            }

            for (let i = 0; i < dataPackage.numPeriods; i++) {
                const histVals = periodDataForChannel.map(yData => yData ? yData[i] : null).filter(v => v!=null && !isNaN(v));
                if (histVals.length > 0) {
                    histVals.sort((a,b)=>a-b);
                    dataPackage.q1.push(d3.quantile(histVals, 0.25)??0);
                    dataPackage.median.push(d3.quantile(histVals, 0.5)??0);
                    dataPackage.q3.push(d3.quantile(histVals, 0.75)??0);
                } else {
                    dataPackage.q1.push(0); dataPackage.median.push(0); dataPackage.q3.push(0);
                }
            }
        }

        if (selectedChartType === 'tendenciaAnual') {
            dataPackage.annualTotals = allYearsAvailableNum.map(year => {
                const weeklyData = allWeeklyData[year.toString()];
                if (!weeklyData) return { year: year, total: 0 }; // Si un año no tiene datos semanales
                const total = weeklyData.reduce((sum, val) => sum + (typeof val === 'number' ? val : 0), 0);
                return { year: year, total: total };
            });
            dataPackage.numPeriods = dataPackage.annualTotals.length; 
        }
        // console.log("Data Package final para gráfica:", dataPackage); 
        return dataPackage;
    }

    function drawChart() {
        chartContainer.select("svg").remove(); 
        chartContainer.select("p.no-data-message").remove(); 
        
        if (!setChartDimensions()) {
            chartContainer.append("p").attr("class","no-data-message").text("Error al establecer dimensiones del gráfico."); return;
        }
        const chartData = processDataForChart();

        if (!chartData) {
            if (chartContainer.select("p.no-data-message").empty()) { 
                 chartContainer.append("p").attr("class","no-data-message").text("No hay datos disponibles para la selección actual o tipo de gráfico.");
            }
            chartTitleElement.textContent = "Canales Endémicos"; 
            chartSubtitleElement.textContent = "Seleccione opciones";
            return;
        }
        
        let mainTitle = `${chartData.diseaseName}`;
        if (selectedChartType !== 'tendenciaAnual' && chartData.year) {
            mainTitle += ` (${chartData.year})`;
        } else if (selectedChartType === 'tendenciaAnual' && chartData.annualTotals && chartData.annualTotals.length > 0) {
            mainTitle += ` (Tendencia Anual <span class="math-inline">\{chartData\.annualTotals\[0\]\.year\}\-</span>{chartData.annualTotals[chartData.annualTotals.length-1].year})`;
        } else if (selectedChartType === 'tendenciaAnual') {
            mainTitle += ` (Tendencia Anual)`;
        }


        chartTitleElement.textContent = mainTitle;
        let subtitle = "";
        switch(selectedChartType) {
            case 'canalSemanal': subtitle = `Canal Endémico Semanal - Casos por Semana Epidemiológica`; break;
            case 'canalMensual': subtitle = `Canal Endémico Mensual - Casos por Mes`; break;
            case 'incidenciaSemanal': subtitle = `Incidencia Semanal - Casos por Semana Epidemiológica`; break;
            case 'incidenciaMensual': subtitle = `Incidencia Mensual - Casos por Mes`; break;
            case 'tendenciaAnual': subtitle = `Total de Casos Acumulados por Año`; break;
        }
        chartSubtitleElement.textContent = subtitle;
        
        if (selectedChartType === 'canalSemanal') drawCanalEndemicoBase(chartData, true);
        else if (selectedChartType === 'canalMensual') drawCanalEndemicoBase(chartData, false);
        else if (selectedChartType === 'incidenciaSemanal') drawIncidencia(chartData, true);
        else if (selectedChartType === 'incidenciaMensual') drawIncidencia(chartData, false);
        else if (selectedChartType === 'tendenciaAnual') drawTendenciaAnual(chartData);
    }

    function drawCanalEndemicoBase(chartData, isWeekly) {
        const svg = chartContainer.append("svg").attr("width", svgWidth).attr("height", svgHeight).append("g").attr("transform", `translate(<span class="math-inline">\{margin\.left\},</span>{margin.top})`);
        const maxCases = Math.max(d3.max(chartData.q3) || 0, d3.max(chartData.current) || 0, 10); // Asegurar que q3 y current sean arrays
        const xScale = d3.scaleLinear().domain([1, chartData.numPeriods]).range([0, width]);
        const yScale = d3.scaleLinear().domain([0, maxCases * 1.1 || 10]).range([height, 0]).nice();

        let tickValuesForXAxis;
        if (isWeekly) {
            tickValuesForXAxis = d3.range(1, chartData.numPeriods + 1);
            if (chartData.numPeriods > 26 && width < 450) tickValuesForXAxis = tickValuesForXAxis.filter(d => d % 5 === 1 || d === chartData.numPeriods);
            else if (chartData.numPeriods > 20 && width < 700) tickValuesForXAxis = tickValuesForXAxis.filter(d => d % 2 === 1 || d === chartData.numPeriods);
        } else { tickValuesForXAxis = d3.range(1, chartData.numPeriods + 1); }
        const xAxis = d3.axisBottom(xScale).tickValues(tickValuesForXAxis).tickFormat(d3.format("d"));
        svg.append("g").attr("transform", `translate(0,${height})`).call(xAxis).selectAll("text").style("text-anchor", "end").attr("dx", "-.8em").attr("dy", ".15em").attr("transform", "rotate(-45)");
        svg.append("text").attr("text-anchor", "middle").attr("x", width / 2).attr("y", height + margin.bottom - 5).text(isWeekly ? 'Semana Epidemiológica' : 'Mes').style("font-size", "12px");
        svg.append("g").call(d3.axisLeft(yScale));
        svg.append("text").attr("text-anchor", "middle").attr("transform", "rotate(-90)").attr("y", -margin.left + 15).attr("x", -height / 2).text("Número de Casos").style("font-size", "12px");

        const areaGenerator = (y0Field, y1Field) => d3.area().x((d, i) => xScale(i + 1)).y0(d => yScale(d[y0Field])).y1(d => yScale(d[y1Field])).defined(d => d[y0Field]!=null && d[y1Field]!=null && !isNaN(d[y0Field]) && !isNaN(d[y1Field]));
        const dataForAreas = d3.range(chartData.numPeriods).map(i => ({q1: chartData.q1[i],q3: chartData.q3[i],max: maxCases*1.1||10,min: 0}));
        svg.append("path").datum(dataForAreas).attr("fill", "rgba(40, 167, 69, 0.3)").attr("d", areaGenerator('min', 'q1'));
        svg.append("path").datum(dataForAreas).attr("fill", "rgba(255, 193, 7, 0.4)").attr("d", areaGenerator('q1', 'q3'));
        svg.append("path").datum(dataForAreas).attr("fill", "rgba(220, 53, 69, 0.3)").attr("d", areaGenerator('q3', 'max'));
        
        const lineGenerator = d3.line().x((d, i) => xScale(i + 1)).y(d => yScale(d)).defined(d => d !== null && d !== undefined && !isNaN(d));
        svg.append("path").datum(chartData.q1).attr("fill", "none").attr("stroke", "#28a745").attr("stroke-width", 1.5).attr("d", lineGenerator);
        svg.append("path").datum(chartData.q3).attr("fill", "none").attr("stroke", "#dc3545").attr("stroke-width", 1.5).attr("d", lineGenerator);
        svg.append("path").datum(chartData.median).attr("fill", "none").attr("stroke", "#9b59b6").attr("stroke-width", 2).attr("stroke-dasharray", "4 4").attr("d", lineGenerator);
        
        svg.append("path").datum(chartData.current).attr("fill", "none").attr("stroke", "#85c1e9").attr("stroke-width", 3.5).attr("d", lineGenerator);
        svg.selectAll(".current-case-point").data(chartData.current).enter().filter(d => d !== null && !isNaN(d))
            .append("circle").attr("class", "current-case-point").attr("cx", (d, i) => xScale(i + 1)).attr("cy", d => yScale(d))
            .attr("r", 4).attr("fill", "#85c1e9").attr("stroke", "white").attr("stroke-width", 1.5);
        svg.selectAll(".current-case-label").data(chartData.current).enter().filter(d => d !== null && !isNaN(d))
            .append("text").attr("class", "current-case-label").attr("x", (d, i) => xScale(i + 1)).attr("y", d => yScale(d) - 10)
            .attr("text-anchor", "middle").style("font-size", "9px").style("fill", "#5dade2").style("font-weight", "bold").text(d => d.toFixed(0));
            
        const focus = svg.append("g").attr("class", "focus").style("display", "none");
        focus.append("circle").attr("r", 5).attr("fill", "#3498db").attr("stroke", "white");
        svg.append("rect").attr("class", "overlay").attr("width", width).attr("height", height).style("fill", "none").style("pointer-events", "all")
            .on("mouseover", () => { focus.style("display", null); tooltipElement.style("opacity", 0.9); })
            .on("mouseout", () => { focus.style("display", "none"); tooltipElement.style("opacity", 0); })
            .on("mousemove", mousemove);

        function mousemove(event) {
            const x0 = xScale.invert(d3.pointer(event, this)[0]);
            const i = Math.max(0, Math.min(Math.round(x0) - 1, chartData.numPeriods - 1)); 
            if (chartData.current[i] === null || chartData.current[i] === undefined || isNaN(chartData.current[i])) { focus.style("display", "none"); tooltipElement.style("opacity", 0); return; }
            focus.style("display", null); tooltipElement.style("opacity", 0.9);
            const selectedVal = chartData.current[i];
            const periodLabel = isWeekly ? 'Sem.' : 'Mes';
            focus.attr("transform", `translate(<span class="math-inline">\{xScale\(i \+ 1\)\},</span>{yScale(selectedVal)})`);
            tooltipElement.html(`<strong>${periodLabel} <span class="math-inline">\{i \+ 1\} \(</span>{chartData.year})</strong><br/>Casos: ${selectedVal}<br/><span style="color:#28a745;">Q1: ${chartData.q1[i]?.toFixed(1)||"N/A"}</span><br/><span style="color:#9b59b6;">Med: ${chartData.median[i]?.toFixed(1)||"N/A"}</span><br/><span style="color:#dc3545;">Q3: ${chartData.q3[i]?.toFixed(1)||"N/A"}</span>`)
                .style("left", (event.pageX + 15) + "px").style("top", (event.pageY - 28) + "px");
        }
    }

    function drawIncidencia(chartData, isWeekly) {
        const svg = chartContainer.append("svg").attr("width", svgWidth).attr("height", svgHeight).append("g").attr("transform", `translate(<span class="math-inline">\{margin\.left\},</span>{margin.top})`);
        const maxCases = d3.max(chartData.current, d => typeof d === 'number' ? d : 0) || 10;
        const xDomain = d3.range(1, chartData.numPeriods + 1);
        const xScale = d3.scaleBand().domain(xDomain).range([0, width]).padding(0.2);
        const yScale = d3.scaleLinear().domain([0, maxCases * 1.1 || 10]).range([height, 0]).nice();

        let tickValuesForXAxisInc;
        if (isWeekly) {
            tickValuesForXAxisInc = xScale.domain(); 
            if (chartData.numPeriods > 26 && width < 450) tickValuesForXAxisInc = tickValuesForXAxisInc.filter((d,i) => d % 5 === 1 || d === chartData.numPeriods || d === 1);
            else if (chartData.numPeriods > 20 && width < 700) tickValuesForXAxisInc = tickValuesForXAxisInc.filter((d,i) => d % 2 === 1 || d === chartData.numPeriods || d === 1);
        } else { tickValuesForXAxisInc = xScale.domain(); }

        svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(xScale).tickValues(tickValuesForXAxisInc))
        .selectAll("text").style("text-anchor", "end").attr("dx", "-.8em").attr("dy", ".15em").attr("transform", "rotate(-45)");
        svg.append("text").attr("text-anchor", "middle").attr("x", width / 2).attr("y", height + margin.bottom - 5).text(isWeekly ? 'Semana Epidemiológica' : 'Mes').style("font-size", "12px");
        svg.append("g").call(d3.axisLeft(yScale));
        svg.append("text").attr("text-anchor", "middle").attr("transform", "rotate(-90)").attr("y", -margin.left + 15).attr("x", -height / 2).text("Número de Casos").style("font-size", "12px");

        svg.selectAll(".bar")
            .data(chartData.current.map((val, idx) => ({period: idx + 1, value: val})).filter(d => d.value !== null && !isNaN(d.value)))
            .enter().append("rect")
            .attr("class", "bar")
            .attr("x", d => xScale(d.period))
            .attr("y", d => yScale(d.value))
            .attr("width", xScale.bandwidth())
            .attr("height", d => height - yScale(d.value))
            .attr("fill", "#85c1e9");
    }

    function drawTendenciaAnual(chartData) {
        const svg = chartContainer.append("svg").attr("width", svgWidth).attr("height", svgHeight).append("g").attr("transform", `translate(<span class="math-inline">\{margin\.left\},</span>{margin.top})`);
        const maxTotal = d3.max(chartData.annualTotals, d => d.total) || 10;
        const xScale = d3.scaleBand().domain(chartData.annualTotals.map(d => d.year.toString())).range([0, width]).padding(0.3);
        const yScale = d3.scaleLinear().domain([0, maxTotal * 1.1 || 10]).range([height, 0]).nice();

        svg.append("g").attr("transform", `translate(0,${height})`).call(d3.axisBottom(xScale));
        svg.append("text").attr("text-anchor", "middle").attr("x", width / 2).attr("y", height + margin.bottom - 15).text("Año").style("font-size", "12px");
        svg.append("g").call(d3.axisLeft(yScale));
        svg.append("text").attr("text-anchor", "middle").attr("transform", "rotate(-90)").attr("y", -margin.left + 15).attr("x", -height / 2).text("Total de Casos Anuales").style("font-size", "12px");

        svg.selectAll(".bar-anual")
            .data(chartData.annualTotals)
            .enter().append("rect")
            .attr("class", "bar-anual")
            .attr("x", d => xScale(d.year.toString()))
            .attr("y", d => yScale(d.total))
            .attr("width", xScale.bandwidth())
            .attr("height", d => height - yScale(d.total))
            .attr("fill", "#2c3e50"); 
        
        svg.selectAll(".bar-anual-label")
            .data(chartData.annualTotals)
            .enter().append("text")
            .attr("class", "bar-anual-label")
            .attr("x", d => xScale(d.year.toString()) + xScale.bandwidth() / 2)
            .attr("y", d => yScale(d.total) - 5)
            .attr("text-anchor", "middle").style("font-size", "10px").style("fill", "#2c3e50").text(d => d.total);
    }
    
    init();
}); 